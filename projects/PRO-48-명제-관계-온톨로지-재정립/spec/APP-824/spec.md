# 실시간 관계 판정의 소급과 겹침 처리

갱신: 2026-10-07

> 실시간 관계를 처음 켠 배포 직후 끝난 회의까지 소급 판정하고 두 태스크가 같은 회의를 겹쳐 처리하던 사고를, 진행 중인 회의만 집고 판정 전에 회의 임대를 잡는 것으로 막은 기록이다. 고친 코드는 APP-775 의 #227 이고, 이 이슈는 10-06 운영 지표로 완료 기준을 확인해 닫았다.

- 이슈: APP-824 (Linear Done, 2026-10-06) — 관련 APP-775(관계 흐름 분리) · APP-774(#222 기본 켬) · APP-815 · APP-823 · APP-922
- 프로젝트: [PRO-48 명제·관계 온톨로지 재정립](../../prd.md)
- 영향받는 서비스: heymoa-ai
- 계약 변경: 없음
- 근거: heymoa-ai PR #227(`80aa56ed`, APP-775 로 병합 2026-10-02) · 마이그레이션 `0025_relation_leases.py`

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-10-07, 250건 한도 정리).

- **배경.** 실시간 관계는 회의 중 새 명제가 도착하면 기존 명제와 어떤 관계인지 Jev(OpenRouter 판정 API)에 물어 잇는 기능이다. 결과는 heymoa-ai DB 의 관계 원장(`relation_events`)에 쌓았다. 10-02 01:00 KST 배포(`9d792bfd`)로 이 기능이 처음 기본 켬이 됐다(#222 `LIVE_RELATIONS_ENABLED`).
- **증상(배포 직후 20분).** Jev 판정이 3,598번 나갔고(`relation_arrival{outcome=answered}`), 판정을 기다리는 명제가 40,721건 쌓였고(`deferred`), 원장 충돌(`RelationLedgerConflictError`)로 버려진 흐름이 205번이었다.
- **원인 둘.**
  1. 끝난 회의까지 소급했다. 관계가 꺼져 있던 동안 만든 모든 명제가 「아직 판정 안 됨」 상태라, 판정 대상을 찾는 폴링(`find_unjudged_notes`)이 이미 끝난 회의까지 집었다. 의도하지 않은 비용이다.
  2. 두 태스크가 같은 회의를 겹쳐 처리했다. ECS 태스크 둘이 같은 회의를 같은 순간에 집으면 원장에는 한쪽만 덧붙고 다른 쪽의 Jev 판정은 충돌로 버려진다. 버려진 쪽은 판정 기록(`record_judged_propositions`)을 남기기 전에 끝나서 같은 명제를 다음에 또 묻는다.

```mermaid
sequenceDiagram
    participant A as 태스크 A
    participant B as 태스크 B
    participant L as 관계 원장
    A->>L: 이력 길이 n 읽기
    B->>L: 이력 길이 n 읽기
    A->>A: Jev 판정 N번
    B->>B: Jev 판정 N번
    A->>L: n 위치에 덧붙임 성공
    B->>L: n 위치에 덧붙임 충돌
    Note over B: 판정 N번을 버리고 다음에 또 물음
```

- **고친 방식(#227).**
  - 폴링과 신호 모두 진행 중인 회의만 처리한다(`boundary_sequence IS NULL`, `meeting_ended`).
  - 판정 전에 회의 임대를 잡아 한 태스크만 돌린다. 임대는 `live_context_progress` 행의 칼럼(`relation_lease_owner`·`relation_lease_expires_at`, 마이그레이션 `0025`)에 조건부 UPDATE 로 잡고, 판정 동안 연결을 쥐지 않는다. 세션 advisory lock 대신 행 임대를 쓴 이유는 APP-766 과 같다. 지금 코드에서는 이 몫이 회의 담당(`RelationClaimRepository`)이고 같은 칼럼을 쓴다.
  - 충돌이 나면 이력을 다시 읽어 한 번 더 덧붙이고, 같은 반응은 다시 쓰지 않는다.
  - 임대에 막히거나 실패한 흐름의 끝점 변화는 보류했다가 다음 tick 에 다시 띄우고, 변화마다 lane `delivery_limit` 상한을 둔다.
  - 지표는 `relation_flow.skipped{running|leased|ended|exhausted}` 다.
  - Codex 리뷰 5회차까지 P1 4·P2 4 를 고쳤다.
  - 배포 때 마이그레이션 `0025` 가 돌고, 실시간 관계는 APP-601 뒤까지 꺼 두기로 해서 운영 시크릿 `LIVE_RELATIONS_ENABLED=false` 로 껐다.
- **이슈가 정한 방향과 그 뒤.** 관계 흐름은 진행 중인 회의만 집고, 끝난 회의의 관계는 회의 뒤 관계 분석(APP-815)이 판정한다고 정했다. 이 방향은 나중에 바뀌었다. APP-922(#255, 10-06)가 회의 뒤 다듬기를 지우면서, 판정 안 된 열린 명제가 남은 끝난 회의도 실시간 흐름이 끝까지 판정하게 했다([APP-922 spec](../APP-922/spec.md) §4 「회의 끝 남은 도착분」).
- **하지 않은 것.** 같은 명제 쌍에 관계가 여러 개 붙는 문제는 APP-823 으로 보냈다([APP-823 spec](../APP-823/spec.md)). 이미 쌓인 끝난 회의 명제의 판정 상태 정리는 회의 뒤 관계 분석이 원장을 이어받을 때(APP-815) 다루기로 했다.
- **운영 확인(2026-10-06 14:16 KST, 최근 48시간).** 이슈는 운영 지표로 완료 기준을 확인해 닫았다.

  | 완료 기준 | 최근 48시간 운영 |
  |---|---|
  | 판정 대기가 진행 중 회의 몫으로만 남음 | `relation_arrival{outcome=deferred}` 0건 |
  | `RelationLedgerConflictError` 0건 | `relation_flow_failure` 0건 |
  | Jev 호출 수가 진행 중 회의 도착 수 이하 | 판정한 도착 459건, 도착 하나에 판정 한 번 |
  | 겹침 방지 작동 | 다른 태스크가 잡고 있어 건너뜀(`relation_flow_skipped{reason=leased}`) 32번 |

  `relation_question` 은 판정 호출 수가 아니라 도착마다 붙은 후보 수의 합이다(도착 하나에 약 18개).
- **운영 스위치.** 위 수치는 그 48시간에 운영에서 관계 흐름이 돌았다는 뜻이다. #227 때 운영 시크릿으로 끈 뒤 언제 다시 켰는지는 이슈에 없다(미확인).
