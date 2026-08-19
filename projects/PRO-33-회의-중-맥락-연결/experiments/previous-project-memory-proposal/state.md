# PRO-33 상태와 전이

갱신: 2026-08-19

회의, 분석 run, 후보 줄, 사람 행동과 검색 투영의 상태를 하나로 합치지 않는다.

## 분석 run

~~~mermaid
stateDiagram-v2
    [*] --> RECEIVED
    RECEIVED --> CONTEXT_BUILT
    CONTEXT_BUILT --> MODEL_CALLED
    MODEL_CALLED --> PARSED
    PARSED --> APPLIED
    APPLIED --> PUBLISHED
    MODEL_CALLED --> FAILED: timeout
    PARSED --> FAILED: malformed·contract violation
    APPLIED --> FAILED: storage conflict
    FAILED --> RECEIVED: 같은 input 정책으로 재시도
~~~

| 상태 | 의미 |
|---|---|
| RECEIVED | 원 전사와 input ID를 server가 보존 |
| CONTEXT_BUILT | 고정 prompt·세션 머리와 동적 화면·직전·이번 발화를 조립 |
| MODEL_CALLED | ai 호출을 시작 |
| PARSED | delta를 읽고 미지 필드를 보존 |
| APPLIED | server가 line·transition·evidence를 원자 반영 |
| PUBLISHED | 발행 원장 기록 완료 |
| FAILED | 실패 단계·범위·재시도 가능성을 기록 |

FAILED를 빈 정상 결과로 바꾸지 않는다. PUBLISHED는 승인 지식이 됐다는 뜻이 아니다.

## 후보 줄 형성 상태

| 상태 | 의미 | 자동 역행 |
|---|---|---|
| PROPOSED | 아직 합의로 볼 수 없는 제안·관찰 | 불가 |
| CONDITIONED | 조건·범위·대안이 붙은 진행 중 줄 | 불가 |
| AGREED | 회의 중 합의로 보이는 줄 | 사람 승인 아님 |
| WITHDRAWN | 명시적 철회 근거가 있는 줄 | 철회 근거가 있을 때만 |

줄의 상태는 code diff가 만든 transition으로 바뀐다. kind·state·severity는 줄의 정체가 아니다. current row와 transition fold가 다르면 transition 이력이 우선한다.

## 사람 행동

~~~mermaid
stateDiagram-v2
    [*] --> UNREVIEWED
    UNREVIEWED --> CONFIRMED
    UNREVIEWED --> REJECTED
    UNREVIEWED --> DEFERRED
    UNREVIEWED --> EDITED
    DEFERRED --> CONFIRMED
    DEFERRED --> REJECTED
    DEFERRED --> EDITED
~~~

사람 행동은 후보의 lifecycle 전이가 아니라 별도 confirmation row다. 같은 target을 다시 판단하면 앞 행을 덮지 않고 새 행위를 남긴다. base revision 충돌은 자동 병합하지 않는다.

## 회의와 후처리

| 상태 | 의미 |
|---|---|
| LIVE | 새 final segment를 받음 |
| CLOSING | 새 입력을 닫고 수락 범위를 고정 |
| POST_PENDING | 후처리를 아직 시작하지 않음 |
| POST_RUNNING | 실행한 node와 생략한 node를 추적 |
| REVIEW_READY | 회의 기록 후보와 근거를 검토 가능 |
| PARTIAL | 실패·계약 경고가 남음 |
| CLOSED | 회의 종료. 미검토 후보가 승인됐다는 뜻은 아님 |

후처리 실패가 LIVE 화면을 과거로 되돌리지 않는다. 재실행은 새 run으로 남고 원 run과 차이를 보존한다.

## 검색 투영

| 상태 | 의미 |
|---|---|
| QUEUED | source revision 수신 |
| APPLIED | 같은 revision이 검색 가능 |
| LAGGING | server revision보다 뒤처짐 |
| TOMBSTONED | 삭제 revision 적용, 결과 제외 |
| FAILED | 원인과 마지막 정상 revision 기록 |

늦은 UPSERT는 더 높은 DELETE revision을 되돌리지 못한다. LAGGING일 때 server 구조화 현재 상태가 우선한다.

## 승인 revision과 지식 현재성

~~~mermaid
stateDiagram-v2
    [*] --> PENDING: confirmation 저장
    PENDING --> APPLIED: revision·노드·관계·근거·outbox 전체 commit
    PENDING --> FAILED: graph transaction rollback 후 실패 기록
    FAILED --> APPLIED: 같은 confirmation으로 멱등 재시도
~~~

`PENDING·FAILED·APPLIED`는 confirmation의 `processing_state`다. `APPROVAL_REVISION`은 graph transaction이 완료된 행만 존재한다. `FAILED`는 일부 노드를 남기지 않고 이전 승인 revision을 유지한다. 개별 지식 항목은 `CURRENT`, `SUPERSEDED`, `RETRACTED`를 가지며 결정의 현재성은 `DecisionResolution`을 fold해 구한다.

## retrieval 실행 상태

| 상태 | 의미 |
|---|---|
| `COMPLETE` | keyword·vector lane 모두 성공하고 RRF 완료 |
| `KEYWORD_DEGRADED` | keyword lane 실패, vector 결과로 축소 반환 |
| `VECTOR_DEGRADED` | vector lane 실패, keyword 결과로 축소 반환 |
| `FAILED` | 두 lane 모두 실패. 빈 정상 결과로 표시하지 않음 |
