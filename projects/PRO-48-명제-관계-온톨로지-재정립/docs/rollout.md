# 출시와 되돌리기

갱신: 2026-10-03.

> **현재 상태** — 기준: heymoa-ai `origin/dev` @ `7e88aa35`(2026-10-03). 읽기 위임만 `origin/feat/app-605/agent-lane` @ `9d6570bf`.
>
> | 활성화 단위 | 구현 | 스위치와 기본값 | 관련 이슈 |
> |---|---|---|---|
> | 관계 생애주기 | **다르게 들어감.** 「이력만 저장 → 비교 → 회의 중 제안」 세 단계 대신 관계 흐름을 기본 켬으로 바로 냈다. 이력은 heymoa-ai DB 작업 원장에 쌓인다 | `LIVE_RELATIONS_ENABLED` 기본 **켬**, `RELATION_LEDGER` 기본 `database` | APP-775 · APP-774 · APP-816(Backlog) |
> | 읽기 위임 | **다르게 들어감.** 탐색 agent로 들어갔다 | `delegation.enabled` 켬(`profiles.yml`) | APP-764 · APP-605 |
> | 검색 전환 | 아직 구현 안 됨 | — | APP-522 |
> | 커뮤니티 | 아직 구현 안 됨 | — | — |
> | 스트림 필드 | 아직 구현 안 됨(부모 필드). `target`·`args`만 들어갔다 | — | APP-605 |
> | 온톨로지 정의 | 일부 들어감. 관계 정의가 `relations.yml`에 있다 | 정책 파일 배포 | APP-601 |

처음 설계의 활성화 단위는 검색 전환, 읽기 위임, 커뮤니티, 스트림 필드, 온톨로지 정의, 관계 생애주기의 여섯이다. [이슈 지도](issue-map.md)의 레인과 다른 구분이며 lane 수에 맞춰 플래그를 늘리지 않는다.

heymoa-ai 정책은 `src/heymoa/infrastructure/policies/`의 yml이 이미지에 들어가는 방식이다. 그래서 정책을 켜고 끄는 일도 배포다. 관계 스위치 둘은 환경 변수라 재기동으로 바뀐다(`src/heymoa/infrastructure/config/settings.py`).

lane별 구현 브랜치의 기준 revision과 채택 config·실제 run을 연결해 배포 후보를 식별한다. 실험 성공 기록만으로 다른 revision을 배포하지 않는다.

## 진입 조건

| 조건 | 대상 | 상태 (2026-10-03) |
|---|---|---|
| heymoa-ai `pro-34` 내용이 `dev`에 있다 | 읽기 위임, 관계 확장, 커뮤니티 | 충족으로 봄. `GraphRetriever`·`ProjectCandidates`가 dev에 있다 |
| 한국어 판정 셋의 판정용 질의가 있고 현행 기준선을 쟀다 | 검색 전환 | 미확인 |
| 도구를 쓴 턴의 지연 분포 기준선을 분리 전에 남겼다 | 읽기 위임 | 미확인. 위임 ADR은 첫 글자 지연 p95 실측 3.7초를 근거로 5초 기준을 뒀다(heymoa-ai `docs/decisions/2026-10-01-chat-delegates-to-explorers.md`) |
| 권한 시나리오 [qa.md](qa.md) `Q4` 통과 | 읽기 위임 | 미확인 |
| `graspologic-native`가 배포 이미지에서 import된다 | 커뮤니티 | 아직 구현 안 됨 |
| `asyncapi-web-server.yml`에 새 선택 필드 합의 | 스트림 필드 | 미확인 |
| heymoa-server가 새 설명·효과 필드를 받는다 | 온톨로지 정의 | 미확인 |
| ~~heymoa-server가 관계 사건을 멱등 저장하고 두 끝점 판을 검증하며 이력을 조회한다~~ | 관계 생애주기 | **폐기 — 이력을 heymoa-ai DB에 두어 server 선배포 없이 켰다.** server 쪽은 APP-606·APP-816(Backlog) |
| heymoa-ai 작업 원장이 회의별 잠금·길이 대조로 겹친 쓰기를 막는다 | 관계 생애주기 | 충족. 원장 통합 테스트 24 passed(APP-775 결과, 2026-10-01) |
| 사람 판단 덮어쓰기·같은 근거 재제안·재확인 관계 사용을 0건으로 잡는 검증과 관측 | 관계 생애주기 | 규칙은 코드에 있다([state.md](state.md#접기-규칙)). 운영 관측 0건 확인은 미확인 |
| [observability.md](observability.md)의 신호가 대시보드에 보인다 | 전체 | 미확인. 관계 흐름 지표는 `observability/live_relations.py`에 있다 |

## 순서

### 처음 설계와 실제

```mermaid
flowchart LR
    subgraph PLAN["처음 설계 · 관계 생애주기"]
        P1["회의 중 제안은 끈 채<br/>server 에 이력만 저장"] --> P2["회의 뒤 RELATIONS 와<br/>회의 끝 재판정 비교"] --> P3["회의 중 관계 제안 켬"]
    end
    subgraph REAL["실제 · 2026-09-28 ~ 10-02"]
        R0["APP-600<br/>관계 코드 dev 착륙 · 스위치 꺼짐"] --> R1["APP-775 #206<br/>cycle 밖 관계 흐름"]
        R1 --> R2["APP-775 #218<br/>heymoa-ai DB 작업 원장"]
        R2 --> R3["APP-774 #222<br/>LIVE_RELATIONS_ENABLED 기본 켬"]
        R3 --> R4["APP-775 #226<br/>게이트 하나로 통합 300/20"]
        R2 --> R5["APP-815<br/>회의 뒤 RELATIONS 가 원장 이어받기"]
        R2 -.-> R6["APP-816 Backlog<br/>server 원장 이전"]
    end
```

- 처음 설계의 「비교 기간」(회의 뒤 `RELATIONS`와 회의 끝 재판정을 함께 돌려 비교)을 거쳤다는 기록은 찾지 못했다. 미확인이다.
- 관계 흐름을 켜고 짝 검사에서 cycle 간격을 관계를 끈 조건과 비교하는 일은 APP-775 「남은 것」에 남아 있다.
- 게이트 통합 순서는 Linear APP-775 본문과 heymoa-ai ADR(`2026-09-29-live-batch-gate-without-relations.md` 2026-10-02 갱신)에서 확인했다. dev 정책은 게이트 하나다(`live-lane.md` 「정책과 스위치」).

### 나머지 단위 (처음 설계)

```mermaid
flowchart LR
    subgraph SEARCH["검색 전환 · 아직 구현 안 됨"]
        S_BASE["기준선"] --> S_EXP["E1 · E2 판정"] --> S_MIG["색인 백필 · 검산"] --> S_ON["정책 전환"]
    end
    subgraph AGENT["읽기 위임 · 다르게 들어감"]
        A_ON["탐색 agent<br/>delegation.enabled"] --> A_FIELD["스트림 부모 필드 발행"] --> A_WEB["web 해석"]
    end
    subgraph COMM["커뮤니티 · 아직 구현 안 됨"]
        C_IMG["이미지에 휠"] --> C_OFF["플래그 꺼진 채 배포"] --> C_ONE["하한 넘은 프로젝트만 켬"]
    end
    subgraph ONTO["온톨로지 정의 · 일부 들어감"]
        O_RECV["양쪽 수신 준비<br/>server→AI 요청은 AI 수신 먼저<br/>AI→server 결과는 server 수신 먼저"] --> O_AI["방향별 새 필드 · 정의 발신"] --> O_WEB["web 검토 표시"]
    end
    S_ON -->|"중단 기준"| S_BACK["정책 되돌리기"]
    A_ON -->|"중단 기준"| A_BACK["delegation.enabled 끄기<br/>직결로"]
    C_ONE -->|"중단 기준"| C_BACK["플래그 끄기"]
    O_AI -->|"중단 기준"| O_BACK["옛 정의로"]
```

독립 작업은 병렬로 진행하되 계약 수신 준비와 lane 통합 검증을 마친 뒤 활성화한다. `knowledge` 탐색은 커뮤니티가 없어도 승인 지식 조회만으로 동작한다.

## 단계별 판정

| 단계 | 대상 | 확인할 지표 | 확대 조건 | 중단 조건 | 상태 |
|---|---|---|---|---|---|
| 관계 흐름 켬 | 운영 전체(기본 켬) | `relation_flow.duration`·`relation_flow.failure`·`relation_flow.skipped`·`relation_arrival`·`relation_judge_failure`(`observability/live_relations.py`) | 흐름 실패가 운영 지표에 보이지 않고 명제 수가 급변하지 않음 | 관계 흐름 실패·명제 수 급변(`settings.py`의 `live_relations_enabled` 설명) | 켬 |
| 작업 원장 쓰기 | 운영 전체 | 이력 충돌(`RelationLedgerConflictError`)·흐름 실패{stage} | 겹친 쓰기가 길이 검사에서 막힘 | 이력 유실·중복 | 들어감 |
| 회의 뒤 이어받기 | 운영 전체 | 이어받은 수·바꾼 수·새로 만든 수, 원장 읽기 실패 | 원장 읽기 실패 시 기존과 같은 결과 | 회의 뒤 분석 시간 증가 | 들어감(APP-815). 지표 이름은 미확인 |
| ~~관계 이력 저장 (server)~~ | — | — | — | — | **폐기 — 이력이 heymoa-ai DB에 있다** |
| ~~회의 끝 재판정 비교~~ | — | — | — | — | **폐기 — 회의 끝 재판정 대신 회의 뒤 이어받기**. 비교 실행 여부는 미확인 |
| server 원장 전환 | 진행 중 회의 없음 | 이관 뒤 회의별 현재 관계 일치 | 이관 두 번에 server 사건 수 같음 | 불일치 | 아직 구현 안 됨(APP-816) |
| 검색 정책 전환 | 운영 전체 | 판정 셋 Recall@10·MRR@10, 레인별 기여, 임베딩 호출 실패율, 검색 p95 | 판정 셋에서 현행보다 떨어지지 않음 | 판정 셋 하락, 레인 실패율 급증, p95 허용치 초과(허용치 미확인) | 아직 구현 안 됨 |
| 탐색 위임 | 운영 전체 | 첫 글자 지연(TTFT) p95, 거짓 부재, `dropped_findings` 비율 | TTFT p95 5초 이내, 거짓 부재가 직결보다 늘지 않음 | TTFT p95 5초 초과, 거짓 부재 증가, 권한 밖 노출 1건 | 다르게 들어감. 기준은 heymoa-ai ADR `2026-10-01-chat-delegates-to-explorers.md` |
| 스트림 필드 발행 | 운영 전체 | server TOOL 행 수 변화, `unknown` 도구 이름 기록, web 오류 | 짝 검사 통과, `unknown` 증가 없음 | `unknown` 증가, 스트림 종료 실패 | 아직 구현 안 됨 |
| web 단계 해석 | web 배포 | 위임 묶음 표시 오류 | 기존 카드 무결 | 카드 누락·중복 | 미확인 |
| 커뮤니티 켜기 | 하한을 넘은 프로젝트 | 계산 시간, 실패율, 크기 상한 초과 비율, 확정 흐름 지연 | 계산이 확정을 늦추지 않음 | 확정 흐름 지연, 반복 실패 | 아직 구현 안 됨 |
| 새 정의 버전 | 운영 전체 | 분석 영역 실패율, 스키마 거절 수, 관계 드롭 수, 사람 라벨 정밀도 | 실패율이 기준선 수준, 정밀도 기준 충족(목표 미확인) | 영역 실패율 급증, 스키마 거절 급증 | 미확인 |

하한과 허용치는 기준선을 잰 뒤 정한다. 근거 없는 숫자를 미리 적지 않는다. 위 5초·3.7초는 heymoa-ai ADR에 적힌 사용자 결정·실측 값이다.

## 되돌리기

| 대상 | 코드 | 설정 | 데이터 | 상태 |
|---|---|---|---|---|
| 관계 흐름 | 남긴다 | `LIVE_RELATIONS_ENABLED=false`. 흐름을 세우지 않는다. 게이트는 바뀌지 않는다 | 작업 원장은 그대로 둔다. 회의 뒤 `RELATIONS`는 원장이 비면 처음부터 만든다 | 들어감 |
| 관계 원장 위치 | 남긴다 | `RELATION_LEDGER`를 `database`↔`server`로 바꾼다. 진행 중인 회의가 없을 때만 바꾼다 | 바꾸면 회의별 이력 길이가 어긋난다. 이관 도구는 APP-816 | 스위치는 들어감. 이관은 아직 |
| 요약이 회의 뒤 관계 읽기 | 남긴다 | `MEETING_SUMMARY_RELATIONS_ENABLED`는 요약이 같은 run의 `RELATIONS` 결과를 읽는 스위치다. 기본 꺼짐(켜고 끈 요약 품질 차이가 없었다, `settings.py`) | 없음 | 들어감 |
| 검색 전환 | 새 레인 구현은 남겨도 된다 | `TranscriptSearchPolicy.lanes`와 임베딩 정책을 이전 값으로 배포 | 옛 칼럼을 지우기 전이면 그대로. 지운 뒤면 옛 모델로 재임베딩([migration.md](migration.md)) | 아직 구현 안 됨 |
| 읽기 위임 | 되돌리지 않아도 된다 | `delegation.enabled`를 끈다. 탐색 도구가 오케스트레이터에 직결된다 | 없음 | 다르게 들어감 |
| 스트림 필드 | 발행 코드를 끄거나 되돌린다 | 없음 | 이미 저장된 정산 행은 그대로 둔다 | 아직 구현 안 됨 |
| 커뮤니티 | 남겨도 된다 | 프로젝트 플래그 끄기 | 파생 행은 남아도 조회하지 않는다. 지울지는 미확인 | 아직 구현 안 됨 |
| 온톨로지 정의 | 정책 파일을 이전 내용으로 | heymoa-ai 배포 | 새 버전으로 저장된 관계는 새 정의로 계속 읽는다 | 일부 들어감 |

- 권한 밖 노출이 확인되면 다른 판정을 기다리지 않고 위임을 끈다. 원인을 고친 뒤 [qa.md](qa.md) `Q4`를 다시 통과해야 다시 켠다.
- 되돌린 뒤에는 되돌린 이유와 기준선 대비 수치를 실험 기록이나 이슈에 남긴다. 같은 변경을 다시 켤 때 비교 기준이 된다.
