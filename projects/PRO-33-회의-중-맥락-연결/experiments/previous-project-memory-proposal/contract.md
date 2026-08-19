# PRO-33 서비스 계약

갱신: 2026-08-19

상세 schema는 같은 폴더의 OpenAPI와 AsyncAPI 초안이 표현하며, 구현 전에 기존 APP-392~395 계약과 충돌 여부를 확인한다.

## 계약 표

| 방향 | 계약 | 필수 의미 |
|---|---|---|
| server → ai | 실시간 상태 델타 분석 | input·run·prompt revision, 다섯 맥락 층, 병합 segment IDs, 현재 화면, 권한 scope |
| ai → server | 상태 delta 결과 | line ID hint, kind·content·state·근거 role, 선택 value·mention, 미지 extra, parse·model 오류 |
| server → PRO-34 service | candidate delivery feed | event ID, meeting event sequence, aggregate revision, publish ID, type, payload, 권한 scope |
| web → server | 사람 confirmation | target ID·base revision, 확인·기각·미룸·수정, 선택 근거와 idempotency key |
| PRO-34 내부 | projection·억제 처리 | source publish sequence, projection revision, Notifier policy. PRO-33 사람 행동을 만들지 않음 |
| server → ai | 후처리 요청 | 종료 run, 후보 줄·전이·근거, 확정 전사 참조, 사람 수정, 실패 범위 |
| ai → server | 후처리 결과 | 추가 줄, kind 보정, 파생 값, 계약 경고, 원 run과 차이 |
| server → ai | 검색 projection revision | source ID·revision, UPSERT·DELETE, self-contained text·scope·citation metadata |
| ai → server | 검색 후보 | source ID·revision·score·citation IDs. 권한 확정 결과는 아님 |

## 실시간 분석 sequence

~~~mermaid
sequenceDiagram
    participant Record as 회의 기록
    participant Server as server
    participant AI as ai S3
    participant DB as heymoa DB
    participant Consumer as PRO-34 service

    Record->>Server: final segment
    Server->>DB: 원본·input ID 보존
    Server->>Server: 조각 병합·맥락 층 조립
    Server->>AI: run·prompt revision·화면·직전 맥락·이번 묶음
    alt 모델 결과 유효
        AI-->>Server: deltas·diff transitions
        Server->>Server: 입력 segment IDs를 전이·근거에 연결
        Server->>Server: 권한·revision·사람 수정 우선순위 검증
        Server->>DB: line·transition·evidence 원자 커밋
        Server->>DB: emitted event 기록
        Server-->>Consumer: committed meeting event sequence·publish ID
    else timeout·parse·계약 실패
        AI-->>Server: typed failure
        Server->>DB: 실패 범위·재시도 상태
        Server-->>Consumer: committed ANALYSIS_FAILED event
    end
~~~

### 요청 불변식

- final segment는 input ID와 session 안의 sequence를 가진다. sequence 빈자리를 곧바로 유실로 해석하지 않는다.
- 조각 병합 결과는 모든 source segment ID를 가진다.
- 성공 응답의 `deltaOrdinal`은 run 안에서 유일하고 transition은 같은 ordinal 하나를 참조한다. `sourceSegmentIds`는 요청에 있던 ID만 허용하며 AI가 새 ID를 만들지 않는다.
- prompt hash와 workflow revision을 run ID와 함께 보낸다.
- actor credential이나 server DB handle을 ai state에 넣지 않는다.
- 권한 밖 제목·개수·빈자리·오류를 분석 입력에 포함하지 않는다.

### 결과 불변식

- ai는 server DB primary key 생성과 transaction commit을 결정하지 않는다.
- ai의 `line_id`는 session 화면 ID이며 server의 지속 `event_id`와 자동으로 같은 이름이 아니다. 새 줄 적용 뒤 server가 대응 관계를 만든다.
- 미지 필드는 extra에 그대로 남긴다.
- malformed output은 빈 정상 결과가 아니다.
- 각 delta는 kind·content·state·evidence role의 완전한 현재값을 낸다. parser가 누락 필드를 기본값으로 채운므로 partial patch나 “미제공이면 기존 값 유지” 의미를 두지 않는다.
- server는 base revision보다 늦은 사람 수정을 자동 결과로 되돌리지 않는다.
- line·transition·evidence 커밋이 성공하기 전에 발행하지 않는다.

## event log와 service delivery feed

PRO-33은 DB의 불변 event log와 원자 snapshot을 소유한다. service delivery feed는 event log record를 PRO-34에 전달하는 파생 경계이며 event 자체나 새 정보 인프라가 아니다. PRO-34는 projection과 노출 정책을 소유한다. 실제 전달 binding은 미확인이며 이 계약은 broker를 요구하지 않는다.

~~~mermaid
sequenceDiagram
    participant Server as PRO-33 server
    participant Push as PRO-34 Push Agent
    participant Web as web

    Push->>Server: snapshot 요청
    Server-->>Push: service 권한 snapshot·cutoff event sequence
    loop cutoff 다음 feed record
        Server-->>Push: meeting event sequence·publish ID·aggregate revision
        Push->>Push: 중복 제거·projection 반영·노출 정책
        Push-->>Web: Viewer patch 또는 Notifier
    end
    Push->>Server: reconnect after cutoff or applied sequence
    Server-->>Push: 다음 sequence부터 재생
~~~

- publish ID는 event 식별자이고, 별도 `meetingEventSequence`가 회의 event log의 단조 순서를 제공한다.
- snapshot은 같은 transaction 경계에서 `cutoffEventSequence`를 고정한다. service consumer는 snapshot을 적용한 뒤 `cutoffEventSequence + 1`부터 재생한다.
- event는 `previousEventSequence`를 포함해 gap을 판정하며 같은 sequence를 두 번 적용하지 않는다.
- meeting-global sequence는 모든 위치를 받는 권한 있는 service feed에만 쓴다. 사용자 전달 cursor로 쓰지 않는다.
- 알 수 없는 `MAY_IGNORE` event는 projection을 바꾸지 않아도 service cursor를 전진한다. gap이면 이후 적용을 멈추고 snapshot을 다시 받는다.
- aggregate revision은 같은 line 상태의 낙관적 동시성 기준이다.
- severity는 의미 힌트다. PRO-34가 사용자 설정과 억제 정책으로 실제 표면을 정한다.
- suppressed event는 원 transition을 삭제하지 않는다.
- PRO-34는 발행 payload만으로 권한 밖 원문을 복구할 수 없어야 한다.

## 재처리와 멱등성

| 경계 | 중복 판정 키 | 허용하는 변화 | 절대 되돌리지 않는 것 |
|---|---|---|---|
| 전사 수락 | session ID·input ID | 같은 segment의 재전송 | 저장된 확정 전사 |
| live AI 실행 | run ID·input ID·prompt hash·model revision·workflow revision | 다른 run의 새 출력 | 이전 run과 실행 계보 |
| live delta 적용 | run ID·input ID·delta ordinal | 새 줄 또는 현재 base에 대한 수정 | 더 최신 revision·사람 수정 |
| live 변화 event | run ID·input ID·delta ordinal·event type | 원인 키로 event ID·meeting event sequence를 한 번 할당 | 커밋된 발행 순서 |
| 분석 실패 event | run ID·input ID·failure code | 같은 실패 재기록 | 이미 할당한 event sequence |
| 후처리 변경 event | post run ID·node·line diff ordinal·event type | addition·kind·derived 변경을 각각 한 번 발행 | 실시간 줄·사람 수정 |
| source 삭제 event | source ID·source revision | 같은 tombstone 재전파 | 더 높은 tombstone revision |
| 권한 회수 event | subject ID·access revision | 같은 회수 재전파 | 더 높은 access revision |
| 회의 종료 event | meeting ID·end revision | 같은 종료 재전파 | 이미 커밋한 종료 |
| post AI 실행 | post run ID·source snapshot revision·prompt hash·model revision·workflow revision | 새 post run의 차이 | 원 live·post run 계보 |
| post diff 적용 | post run ID·node·line diff ordinal | 계약을 통과한 addition·kind·derived diff | 기존 live 줄·사람 수정 |
| 사람 행동 | actor·idempotency key | 같은 응답 재반환 | 한 번 기록한 confirmation |
| 승인 항목 | confirmation ID·effect type | 같은 effect 재확인 | 기존 승인 현재 상태 |
| 검색 투영 | source ID·source revision | 높은 revision UPSERT·DELETE | 더 높은 tombstone |

상태를 바꾸거나 AI run을 생성하는 요청은 정규화한 payload hash를 중복 키와 함께 저장한다. 같은 키·같은 hash는 기존 결과를 반환하고, 같은 키·다른 hash는 `IDEMPOTENCY_CONFLICT`로 거부한다. 순수 retrieval 조회는 query ID로 관측하지만 멱등 쓰기 원장을 만들지 않는다. 같은 입력을 다른 prompt나 model revision으로 다시 실행한 결과는 새 run이며, server가 base revision과 사람 수정 여부를 검사해 적용한다.

## 후처리 계약

~~~mermaid
sequenceDiagram
    participant Server as server
    participant AI as ai post
    participant Web as 최종 검토

    Server->>AI: 종료 run·줄·전이·근거·전사 참조
    AI->>AI: regress → rekind → derive → check
    AI-->>Server: additions·rekind map·derived map·warnings
    Server->>Server: 실시간 run과 차이·실패 범위 저장
    Server-->>Web: 회의 기록 후보·근거
~~~

- 요청은 source snapshot revision, 전이·근거 참조, 사람 수정, 실패 범위, prompt·model·workflow revision을 포함한다.
- regress는 새 줄만 추가한다. 기존 line ID를 수정하면 계약 위반이다.
- rekind는 kind만 제안하고 content·state·evidence를 바꾸지 않는다.
- derive는 rekind 뒤에 실행한다.
- check 경고가 있는 run은 정상 완료로 표시하지 않는다.
- 결과는 line별 before/after diff와 네 node 각각의 `APPLIED`·`SKIPPED`·`FAILED`를 한 번씩 포함한다. 전체 계약 위반은 저장 가능한 정상 결과와 구분한다.
- `diffOrdinal`은 한 post run 안에서 유일하다. 지식 효과 제안은 저장된 post diff ID를 선택적으로 참조하고 별도 proposal run의 `proposalOrdinal`로 안정적으로 연결한다. AI는 server proposal ID를 만들지 않는다.
- 후처리 결과를 과거 실시간 화면에 소급 반영하지 않는다.
- 채택한 후처리 diff는 `POST_LINE_ADDED`·`POST_KIND_CORRECTED`·`POST_DERIVED_VALUE_SET` event로 같은 transaction의 meeting event log에 기록한다. snapshot의 postprocessDiffs와 cutoff가 같은 상태를 덩는다.
- 미구현·보류 node가 있으면 실행한 단계와 생략한 단계를 응답에 명시한다.

## confirmation과 승인 항목

~~~mermaid
sequenceDiagram
    participant Web as web
    participant Server as server
    participant DB as heymoa DB
    participant AI as ai projection

    Web->>Server: verdict·target·base revision·evidence
    Server->>Server: actor 권한·최신 revision 확인
    Server->>DB: human confirmation 기록
    alt 승인 항목 반영 가능
        Server->>DB: 승인 지식 그래프에 원자 반영
        Server-->>AI: projection UPSERT revision
    else 충돌·부분 실패
        Server-->>Web: 충돌 또는 재시도 가능 실패
    end
~~~

- 한 요청은 사람 행동 한 번이다. 파생된 효과를 여러 사람 행동처럼 세지 않는다.
- base revision이 낡으면 자동 merge하지 않고 최신 값과 차이를 반환한다.
- approval 효과가 일부 실패하면 기존 승인 현재 상태를 유지한다.
- 같은 confirmation ID 재시도는 이미 적용된 결과를 반환한다.
- 승인 지식 그래프가 승인 회의 지식의 단일 정본이다. 기존 `meeting_items` 읽기 경로는 별도 정본을 유지하지 않고 이 그래프를 소비하도록 이관한다.

## 검색 projection 계약

- UPSERT와 DELETE는 source별 단조 revision을 가진다.
- payload는 DB 간 join 없이 검색·필터·citation 조립에 필요한 text와 scope를 포함한다.
- 후보 line과 승인 knowledge item은 같은 검색 계열에 섞지 않는다.
- 늦은 UPSERT가 DELETE revision을 되돌리지 못한다.
- projection lag이 있어도 server 구조화 현재 상태가 우선한다.
- ai 검색 후보 반환 뒤 server가 현재 권한과 삭제 상태를 다시 확인한다.
- ai는 `pg_trgm`과 `pgvector`를 병렬 실행하고 `source_id`별 `keyword_rank?`, `vector_rank?`, `rrf_score`를 반환한다.
- RRF는 `1 / (k + rank)`의 lane별 합으로 계산하며 서로 다른 점수 척도를 직접 합산하지 않는다.
- 한 lane이 실패하면 나머지 lane 결과와 `KEYWORD_DEGRADED` 또는 `VECTOR_DEGRADED`를 반환한다. 두 lane 모두 실패하면 빈 정상 결과가 아니라 오류다.
- 승인 계보·현재 결정·할 일 상태는 RRF로 판정하지 않고 server 구조화 조회로 답한다.

## 오류 분류

| 오류 | 의미 | 재시도 |
|---|---|---|
| INVALID_SCOPE | 권한·회의 범위 불일치 | 권한 변경 전 재시도하지 않음 |
| STALE_REVISION | base revision이 최신이 아님 | 최신 snapshot 확인 뒤 재시도 |
| MODEL_TIMEOUT | 모델 호출 timeout | 같은 input·run 정책 안에서 제한 재시도 |
| MALFORMED_OUTPUT | parse할 수 없는 model output | 빈 결과로 바꾸지 않고 실패 |
| CONTRACT_VIOLATION | workflow 위반 | 해당 run 격리 후 구현 수정 |
| STORAGE_CONFLICT | uniqueness·동시성 충돌 | idempotency 결과 확인 |
| IDEMPOTENCY_CONFLICT | 같은 멱등 키에 다른 payload | 적용하지 않고 원 요청 식별자 확인 |
| PROJECTION_LAG | ai 투영이 source보다 뒤처짐 | 구조화 결과 우선, background catch-up |
| DELETED_SOURCE | source가 삭제 중이거나 삭제됨 | 결과에서 즉시 제외 |

## 혼합 버전 배포

1. 소비자가 새 필드와 event type을 무시할 수 있게 한다.
2. server 저장 schema와 idempotency guard를 먼저 배포한다.
3. ai가 새 delta 계약을 발행한다.
4. PRO-34가 새 발행 type을 projection에 반영한다.
5. confirmation과 검색 projection을 별도 gate로 연다.
6. 기존 경로와 새 경로가 같은 정본을 쓰는 것을 확인한 뒤 구 경로를 제거한다.

되돌림은 새 발행을 먼저 멈추고 소비자를 이전 계약으로 돌린다. 원 전사, 이미 기록한 transition, 사람 행동과 삭제 tombstone은 지우지 않는다.
