# 출력이 전부 버려진 구간을 읽힌 구간으로 본다

> 실시간 분류가 한 배치의 후보를 전부 자기 검증에서 버리면(`REJECTED_OUTPUT`) 회의 분석 준비 검사가 그 구간을 「복구가 필요한 구멍」으로 보고 회의 분석이 영구히 실패한다. 부분 반영과 같은 사건이므로 같은 기준으로 읽힌 구간에 넣는다.

- 이슈: [APP-637](https://linear.app/minswon/issue/APP-637) — [APP-631](https://linear.app/minswon/issue/APP-631)의 후속
- 프로젝트: 없음 (`_미분류`). 준비 검사는 [PRO-34](../../PRO-34-회의-결과-확정과-프로젝트-연결/prd.md) [APP-463 spec](../../PRO-34-회의-결과-확정과-프로젝트-연결/spec/APP-463/spec.md) 이 정했다
- 영향받는 서비스: heymoa-ai
- 계약 변경: 없음. 준비 실패 코드·문구는 그대로이고 실패하는 경우가 하나 줄어든다
- 근거 계약·ADR: 없음
- 읽은 문서: docs `origin/main @ 060d15e`, [APP-631 spec](../../PRO-34-회의-결과-확정과-프로젝트-연결/spec/APP-631/spec.md), [APP-635 spec](../APP-635/spec.md)

## 문제

노트 `0RMCME3Z1D0ZZ` 의 실시간 실행 `0RMCMXT118HEA`(발화 16–19) 는 모델이 후보 1개를 냈고 ai 자기 검증이 그 1개를 `INVALID_EVIDENCE_ROLE` 로 버려 남은 변경이 0개였다. server 는 「적용 0 + drop 있음」을 `REJECTED_OUTPUT` 으로 기록했고(정상 200), ai lane 은 시도를 `ABANDONED` 로 닫고 watermark 를 앞으로 옮겼다.

준비 검사 `meeting_readiness.py` `_apply_failure` 는 읽힌 구간을 `APPLIED`·`PARTIAL_RECORDED` + `PROCESSED` 로만 세고, 나머지 구간은 뒤의 읽힌 구간이 다시 덮어야 한다고 요구한다. lane 은 지나간 구간을 다시 덮지 않으므로 `REJECTED_OUTPUT` 이 한 번이라도 있는 회의는 회의 분석이 결정적으로 실패한다(「거절된 구간의 후속 복구가 같은 읽기에 없습니다」). APP-631 이 PARTIAL 은 넓혔지만 이 경우는 빼놓았다. 최근 14일 종료 회의 11건 중 1건.

## 설계

`PARTIAL_RECORDED` 와 `REJECTED_OUTPUT` 은 같은 사건이다.

| | PARTIAL_RECORDED | REJECTED_OUTPUT |
|---|---|---|
| 모델이 구간을 읽었나 | 예 | 예 |
| 버린 것 | 후보 일부 (ai 자기 검증) | 후보 전부 (ai 자기 검증) |
| server 응답 | 200 | 200 |
| lane | PROCESSED, 전진 | ABANDONED, 전진 |
| 버려진 것의 성격 | 잘못된 후보 | 잘못된 후보 |

버려진 것은 그 구간의 전사가 아니라 잘못된 후보이고, 종료 분석은 전사 전체를 다시 읽는다. 둘을 가르는 것은 생존자가 1개냐 0개냐뿐이라 PARTIAL 을 통과시키면서 REJECTED_OUTPUT 을 막을 근거가 없다.

`_apply_failure` 의 읽힌 구간 조건에 `REJECTED_OUTPUT` + `ABANDONED` 조합을 더한다. `APPLIED`·`PARTIAL_RECORDED` 는 `PROCESSED` 와 짝인 조건을 그대로 둔다 — 반영 상태와 시도 상태가 짝이 맞지 않는 조합은 여전히 읽힌 구간이 아니다.

`REJECTED_INVALID`·`REJECTED_STALE`(server 가 payload 자체를 거절) 은 유효했을 수 있는 출력이 통째로 사라진 것이라 지금처럼 실패로 둔다.

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| 거절·부분 구간을 다시 돌리는 복구 lane | APP-631 이 같은 이유로 접었다. 새 기능이고, 버려진 것이 잘못된 후보라 다시 돌려도 같은 결과일 가능성이 크다 |
| server 가 REJECTED_OUTPUT 을 PARTIAL_RECORDED 로 합침 | web 이 거절된 실행을 구간 목록에서 빼는 근거(`REJECTED_OUTPUT` 은 `runs` 에 안 온다)를 잃는다. 판단 주체는 ai 준비 검사다 |
| REJECTED_INVALID·STALE 도 통과 | 그건 계약·경합 실패라 내용이 실제로 사라졌다. 실패로 남기는 것이 맞다 |

## 범위 밖

- 거절 구간의 재분류.
- 준비 실패 문구 변경.

## 이어진 검사 (APP-688)

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-09-29, 250건 한도 정리).

- 이 어긋남을 pair 검사가 못 잡은 까닭: 가짜 모델이 늘 온전한 출력만 내서 부분 반영 run 이 한 번도 생기지 않았다. 실제 모델은 운영에서 run 의 3.9% 에서 항목을 버린다. server 의 자동 요청 판정과 ai 준비 검사(`meeting_readiness._READ_PAIRS`)가 같은 규칙을 따로 들고 있다가 [APP-687](https://linear.app/minswon/issue/APP-687) 에서 어긋났다.
- [APP-688](https://linear.app/minswon/issue/APP-688) 이 가짜 모델에 발화 트리거 `DROP_WORD`(「흘려」)를 넣었다. batch 에 그 말이 있으면 없는 줄을 근거로 든 항목을 하나 더 내고, ai 가 그것만 버려 run 이 `PARTIAL_RECORDED` 가 된다. 전역 `/configure` 는 안 써 다른 회의에 번지지 않는다. pair `analyse` 에 발화 인자를 더했다(기본값 그대로).
- pair 검사 하나가 부분 반영 run 이 생겼는지(전제), 흐름이 `REVIEWABLE` 인지, 세 영역이 `SUCCEEDED` 인지 본다. 수정 전 server 이미지로는 `('t', 'NOT_REQUESTED', '')` 로 실패했고, APP-687 이 반영된 server(`bcf96df0`)로는 pair 전체 28 passed.
- `REJECTED_OUTPUT` 트리거는 안 넣었다 — 같은 판정 셋이라 하나로 어긋남을 잡는다.
- 반영: heymoa-ai [#173](https://github.com/team-minswon/heymoa-ai/pull/173) `60354388`.
