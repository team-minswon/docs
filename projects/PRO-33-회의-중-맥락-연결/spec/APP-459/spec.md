# heymoa-server가 후보 revision과 적용 범위를 REST 정본으로 열고 기존 Note topic에 같은 변경을 전달한다

갱신: 2026-08-28

- 이슈: [APP-459](https://linear.app/minswon/issue/APP-459) — 선행 [APP-453](https://linear.app/minswon/issue/APP-453) · 소비 [APP-454](https://linear.app/minswon/issue/APP-454) · 연계 [APP-458](https://linear.app/minswon/issue/APP-458)
- 프로젝트: [PRO-33 실시간 회의 맥락 분류](../../prd.md)
- 영향받는 서비스: heymoa-server · heymoa-web · heymoa-ai
- 구현 상태: heymoa-server `dev @ 11d2ea01`에 병합
- 계약 변경: public REST endpoint 둘과 기존 Note topic message 둘. 정본은 [OpenAPI](../../../../contracts/specs/openapi3-server.yml)와 [AsyncAPI](../../../../contracts/specs/asyncapi-web-server.yml)다

## 무엇이 문제인가

APP-453이 후보와 revision·근거를 저장해도 사용자가 읽는 public 표면이 없다. 현재 Note 화면은 전사와
회의 lifecycle만 REST와 `/topic/notes/{noteId}`에서 받고, candidate ledger를 조회하거나 새 revision을
받을 수 없다.

WebSocket만 추가하면 재연결 전에 놓친 변경을 복구하지 못한다. 반대로 REST만 추가하면 회의 중 의미 있는
변경을 화면이 늦게 발견한다. 두 표면이 서로 다른 DTO를 사용하면 같은 후보가 목록과 실시간 event에서
다르게 보인다.

APP-459 구현은 APP-453 저장 모델을 다음 계약으로 정리한 뒤 public 표면을 열었다.

| 계약 | 확정한 값 | 구현 결과 |
|---|---|---|
| 상태 | `OPEN | CLOSED`와 `closeReason` 행렬 | `status=RESOLVED`를 생산한다 |
| content | NFC, 500 code points 이하, `o200k_base` 512 tokens 이하 | 500 code points만 검사하고 정규화 전 값을 저장한다 |
| revision snapshot | 상태·scope·origin·count를 revision마다 불변 보존 | revision table이 content와 임의 `operation` 중심이다 |
| outbox | operation마다 self-contained immutable payload 하나 | `(candidateId, revisionNo)` locator를 저장한 뒤 원장을 다시 읽는다 |
| RESOLVE | operation/outbox 하나와 result 1~3개 | result를 일반 CREATE 경로로 기록해 operation 의미가 갈린다 |
| run 범위 | apply 범위와 saturation flag를 보존 | run table에 네 값이 없다 |

기존 relay는 `ORDER BY occurred_at, id`로 읽고 STOMP broker는
`setPreservePublishOrder(true)`를 켠다. 그러나 relay가 Spring event를 등록한 뒤 `published_at`을 기록하고
실제 STOMP send는 AFTER_COMMIT에서 실행된다. send 실패를 로그로 끝내므로 transport-level
at-least-once가 아니다.

## 이렇게 만든다

REST snapshot을 정본으로 두고 WebSocket을 빠른 알림으로 쓴다.

```mermaid
flowchart LR
    A["APP-452 apply"] --> B["APP-453<br/>revision snapshot + immutable outbox"]
    B --> C["APP-459 REST projection"]
    B --> D["APP-459 Note topic relay"]
    C --> W["APP-454 viewer"]
    D -. "best effort" .-> W
    W -->|"reconnect · revision gap"| C
```

### APP-453 선행조건

APP-459 public 표면은 APP-453의 `V31`·`V32`와 APP-459의 `V37` 위에서 다음 계약을 지킨다.

- 저장할 content를 NFC로 정규화한 뒤 1~500 Unicode code points와
  `tiktoken:0.13.0:o200k_base` 512-token 제한을 함께 강제한다
- AI와 server가 511/512/513-token 경계 golden을 같은 결과로 센다
- candidate head와 각 revision snapshot에 `kind`, `status`, `closeReason`, origin·actor·scope,
  sequence, `aiSemanticRevisionCount`를 저장한다
- `OPEN/null`, `CLOSED/RETRACTED`, `QUESTION+CLOSED/RESOLVED`만 DB와 OpenAPI `oneOf`에서 허용한다
- operation event와 revision snapshot을 분리한다. status나 count를 operation 또는 revision 번호에서 유도하지 않는다
- operation마다 APP-452 self-contained immutable outbox payload 하나를 같은 transaction에 저장한다
- successful run에 `fromSequence`, `toSequence`, 두 saturation flag를 저장한다

RESOLVE delta 하나는 result 수와 무관하게 `appliedOperationCount=1`이고 operation event와 outbox도 각각
한 건이다. Question의 open/closed revision만 operation의 FROM/TO link에 연결한다. 결과 revision 1~3개의
유일한 operation 계보는 `RESOLUTION_RESULT → RESOLUTION → OPERATION_EVENT(RESOLVE)`다.

| 대상 revision | public operation | status | closeReason | `aiSemanticRevisionCount` |
|---|---|---|---|---:|
| 닫힌 Question | `RESOLVE` | `CLOSED` | `RESOLVED` | 저장 snapshot 값 |
| 결과 revision 1 | `RESOLVE` | `OPEN` | `null` | `0` |

### REST 정본

두 endpoint 모두 현재 사용자에 대해 `NoteAccessHandler.requireNoteMember`와 같은 membership을 강제한다.
노트가 없거나 현재 멤버가 아니면 후보·근거의 존재와 개수를 구분하지 못하게 404 계열 응답을 반환한다.

```text
GET /v1/notes/{noteId}/context-candidates
GET /v1/notes/{noteId}/context-candidates/{candidateId}/revisions
```

목록은 OPEN/CLOSED head를 모두 반환한다. 철회와 해결로 candidate identity를 삭제하지 않는다. 기본 정렬은
`(createdSequence, candidateId)` 오름차순이고 pagination은 두지 않는다. 화면의 목록 개수는 응답의
`candidates.length`와 같다.

history는 revision을 오름차순으로 반환한다. evidence는 `(sequence, segmentId, role)` 오름차순이다.
nullable field를 생략하지 않고 JSON `null`로 보낸다. 목록 head의 `lastEvidenceSequence`는 후보
전체의 최신 근거 순서이고, history item의 같은 필드는 해당 revision 시점의 값이다. 같은 이름을
공유하지만 의미가 다르므로 OpenAPI 설명과 소비 모델을 분리한다.

`operation`은 operation 계보에서 읽고, `kind`, `status`, `closeReason`,
`aiSemanticRevisionCount`는 저장된 revision snapshot에서 읽는다. REAFFIRM은 새 revision을 만들지 않고
현재 revision의 evidence와 head의 `lastEvidenceSequence`를 보강한다. history 재조회는 그 보강된 근거를
반환하지만 operation과 revision 번호는 바뀌지 않는다.

`revisionSource`는 v1에서 `LIVE`만 허용하고 APP-459 producer도 `LIVE`만 생산한다. APP-458의
후처리 producer는 아직 구현되지 않았으므로 미리 예약하지 않는다. 실제 producer 이슈가 생기면 web parser가 새 값을
먼저 수용한 뒤 `POSTPROCESS`를 additive change로 추가한다.

목록 snapshot의 `appliedRanges`는 `APPLIED | PARTIAL_RECORDED` run을 모두 반환한다. 정상 empty output도
`APPLIED`이므로 포함한다. `REJECTED_OUTPUT`과 apply 전 실패는 포함하지 않는다. 각 range는 sequence와
회의 축 ms 좌표, 두 saturation flag, `appliedAt`을 함께 가진다.

range 집합의 내부 구멍은 server에 성공 apply가 없는 범위다. 이 값은 읽은 범위 안에서 AI가 의미를
놓쳤는지 설명하지 않는다. 두 saturation flag는 원인을 wire에서 보존하고, UI는 하나라도 true이면
`이 구간에 항목이 더 있을 수 있어요`라는 가능성 문구로 접을 수 있다.

### Note topic 전달

새 broker나 destination을 만들지 않고 기존 `/topic/notes/{noteId}`에 message 둘을 추가한다.

- `context.candidate.changed`는 REST와 같은 candidate schema를 싣는다
- `context.classification.batch.applied`는 REST와 같은 applied range schema를 싣는다

internal outbox 한 건이 RESOLVE Question과 result 여러 개를 포함하므로 candidate message는
`changeOrdinal`을 가진다. 일반 operation은 0이다. RESOLVE는 Question이 0이고 result가
`resultOrdinal + 1`이다. 같은 operation에서 모든 message는 outbox TSID인 `eventId`를 공유하고,
`(eventId, changeOrdinal)`이 public message 식별자다. web의 candidate state dedup key는 계속
`(candidateId, revision)`이다.

candidate change가 없거나 saturation flag가 둘 다 false여도 successful run마다 batch message를 보낸다.
이 message는 처리 시각과 REAFFIRM 수렴 신호다. `REJECTED_OUTPUT`에는 `batch.applied`를 보내지 않는다.
web은 batch를 `eventId`로 dedupe하고 candidate snapshot을 invalidate한다.

APP-452 operation outbox는 `(runKey, outputOrdinal)` operation event와 1:1이므로 normal empty에도 필요한
batch message를 그 table에 pseudo operation으로 넣지 않는다. APP-459는 successful run당 한 건인
batch delivery outbox를 별도로 두고 apply transaction의 모든 operation outbox 뒤에 저장한다.
relay는 operation outbox와 batch delivery outbox의 pending head를 합쳐 `(occurredAt, eventId)`로 정렬한다.
batch row를 위해 operation event나 `appliedOperationCount`를 만들지 않는다.

relay는 outbox를 `(occurredAt, id)` 순으로 읽고 RESOLVE 안에서는 `changeOrdinal` 순서로 보낸다. 기존
`setPreservePublishOrder(true)`를 유지한다. WebSocket은 best-effort다. STOMP send 유실은 REST snapshot,
reconnect catch-up, revision gap refetch로 복구한다. durable replay cursor는 만들지 않는다.

outbox payload decode나 표시 metadata projection이 결정적으로 실패하면 해당 row를 `failedAt`과 안전한
failure code로 격리하고 다음 row를 계속 처리한다. payload 원문이나 transcript text를 오류 컬럼과 로그에
남기지 않는다. AFTER_COMMIT STOMP send 실패는 row를 되살릴 수 없으므로 noteId·event type·eventId만
로그로 남기고 REST recovery에 맡긴다.

### 호환성과 활성화 경계

heymoa-web의 Note topic parser는 strict object다. server가 새 message type을 먼저 보내도 기존 parser는
그 type만 버리고 기존 전사/lifecycle message는 계속 처리한다. 필드 추가는 같은 type 전체를 버리므로
APP-459 schema가 확정된 뒤에는 server 단독으로 field를 추가하지 않는다.

구현이 병합된 현재 의존 순서는 다음과 같다.

1. APP-453 선행 결함과 immutable outbox를 수정한다
2. APP-459 OpenAPI·AsyncAPI 계약을 docs와 web에 미러하고 새 type을 이해하는 web parser를 먼저 배포한다
3. server REST와 topic relay를 배포한다
4. web이 임시 Zod/MSW를 generated contract로 교체한다

V31·V32·V37은 현재 server `dev`의 연속 마이그레이션이다. 실제 운영 적용 여부는 코드만으로 확인하지 못했다.

## 무엇을 포기했나

| 대안 | 왜 안 골랐나 |
|---|---|
| WebSocket replay cursor를 만든다 | 기존 simple broker가 replay를 제공하지 않고 REST snapshot으로 같은 상태를 복구할 수 있다. 별도 durable log는 새 broker와 운영 경계를 만든다 |
| candidate event만 보내고 batch event를 생략한다 | 정상 empty와 REAFFIRM에는 candidate revision이 없어 갱신 시각과 근거 보강을 알릴 신호가 사라진다 |
| saturation이 true인 range만 REST로 반환한다 | 재연결 뒤 successful coverage의 구멍을 복구할 수 없다. 정상 empty도 읽은 범위라는 사실을 잃는다 |
| `REJECTED_OUTPUT`도 `batch.applied`로 보낸다 | APP-466에서는 `ABANDONED`다. 적용 실패를 정상 갱신으로 표시하게 된다 |
| outbox locator를 relay 때 hydrate한다 | REAFFIRM이 같은 revision의 evidence를 보강해 과거 event 내용이 relay 시점에 따라 달라진다. APP-452의 self-contained immutable 계약도 깬다 |
| RESOLVE result를 CREATE operation으로 만든다 | delta·operation·outbox가 result 수만큼 늘고 `RESOLUTION_RESULT`와 operation lineage가 중복된다 |
| status와 count를 operation·revision 번호에서 계산한다 | 같은 RESOLVE가 closed Question과 open result를 함께 만들고, 향후 HUMAN revision은 revision만 올릴 수 있어 계산식이 성립하지 않는다 |
| transport at-least-once를 선언한다 | 현재 AFTER_COMMIT STOMP send 성공을 outbox가 관측하지 못한다. 보장하지 못하는 전달 수준을 계약으로 쓰지 않는다 |
| 생산자 없이 `POSTPROCESS`를 미리 예약한다 | 실제로 생산하지 않는 상태를 public 계약에 넣으면 가능한 상태만 넓고 검증 근거가 없다. producer 이슈에서 web-first additive change로 연다 |
| 후보 목록을 OPEN만 반환한다 | 해결된 Question과 철회 근거를 되짚을 표면이 사라지고 화면 개수와 실제 목록이 어긋난다 |

## 범위 밖

- 후보 분류와 delta 판정 — APP-452
- 실시간 batch 조율·watermark·ABANDONED 판단 — APP-466
- 회의 후 재분류와 `ADDED | MODIFIED | UNCHANGED` 비교 DTO — APP-458
- 사람 숨기기·편집·고정·수정 제안과 PRO-34 검토 UI
- WebSocket durable replay와 새 broker
- 서버 pagination과 `totalCount`. 도입할 때 목록 응답을 함께 versioning한다
- AI recall 보장. `appliedRanges`는 읽은 범위만 말한다

## 어떻게 실패하나

| 실패 | 감지 | 되돌리는 비용 |
|---|---|---|
| 512-token 초과 content를 저장해 다음 AI snapshot 전체가 실패 | APP-453 write validator와 AI/server golden boundary test가 배포 전에 막는다 | APP-459을 열기 전 `V31`과 저장 구현을 수정한다. 배포 뒤라면 부적합 row를 고치기 전 분류가 계속 막힌다 |
| REST head와 history가 같은 revision에 다른 status를 반환 | RESOLVE Question/result 관통 IT와 schema `oneOf` test가 잡는다 | projection 계산을 제거하고 snapshot 값을 읽는다 |
| malformed outbox 한 건이 뒤 전달을 영구 차단 | row를 `failedAt`으로 격리하고 eventId·failure code를 경보한다 | 해당 row의 실시간 알림은 버리고 REST로 복구한다. 원장 데이터는 건드리지 않는다 |
| STOMP send가 AFTER_COMMIT에서 실패 | noteId·eventId·type만 경고 로그에 남는다. published row는 재시도되지 않는다 | REST catch-up으로 복구한다. transport retry를 원하면 별도 delivery 설계가 필요하다 |
| event가 중복·역순으로 도착 | web이 candidate `(candidateId, revision)`과 batch `eventId`로 dedupe하고 gap을 감지한다 | snapshot refetch 한 번이다 |
| 권한을 잃은 사용자가 snapshot을 재조회 | membership 검사가 404 계열로 실패하고 Note topic revalidation이 구독을 끊는다 | 캐시를 폐기한다. 후보 존재와 개수는 응답하지 않는다 |
| APP-458이 새 diff field를 같은 message type에 server-first로 추가 | strict parser가 message 전체를 버린다 | versioned message 또는 web-first 배포가 필요하다. `revisionSource` 외 diff field는 APP-458 spec에서 정한다 |

원장 migration이 되돌릴 수 없는 경계다. 현재 `dev`에는 V31·V32·V37이 함께 있으며,
운영 적용 뒤 schema를 바꾸려면 기존 데이터 호환과 복구 계획이 필요하다. APP-459 REST·relay 기능을
끄더라도 원장 값은 남는다.

## 열린 질문

없습니다.

## 다 됐다고 판단하는 기준

- [ ] Note 멤버는 OPEN/CLOSED candidate head 전체와 revision history·근거를 조회하고, 비멤버는 존재와 개수를 알 수 없다
- [ ] REST head와 history, WebSocket candidate가 같은 required field와 상태 행렬을 사용한다
- [ ] content의 NFC·500 code points·512-token 경계를 APP-453 write와 AI/server golden에서 함께 강제한다
- [ ] RESOLVE 하나가 operation/outbox 한 건만 만들고 Question은 `RESOLVE/CLOSED/RESOLVED`, result는 `RESOLVE/OPEN/null`로 조회된다
- [ ] normal empty를 포함한 `APPLIED | PARTIAL_RECORDED` 범위만 `appliedRanges`와 batch event에 나타난다
- [ ] event 중복·역순·유실·reconnect 뒤 web이 REST snapshot과 같은 최신 상태로 수렴한다
- [ ] malformed outbox row가 뒤 row를 막지 않고 본문·전사 text 없이 실패가 감지된다
- [ ] 기존 전사·회의 lifecycle topic message와 회의 종료 흐름은 AI·relay 실패에도 계속 동작한다
