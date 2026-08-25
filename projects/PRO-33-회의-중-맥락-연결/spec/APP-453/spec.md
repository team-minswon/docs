# heymoa-ai 가 만든 맥락 후보 결과를 heymoa-server 가 정본으로 커밋하고, 커밋된 의미 변화만 outbox 로 남긴다

- 이슈: [APP-453](https://linear.app/minswon/issue/APP-453) — 선행 [APP-451](https://linear.app/minswon/issue/APP-451) · [APP-452](https://linear.app/minswon/issue/APP-452)
- 프로젝트: [PRO-33 실시간 회의 맥락 분류](../../prd.md)
- 영향받는 서비스: heymoa-server
- 계약 변경: heymoa-server 내부 API 세 개 신설. **APP-451 이 확정한 조회 계약 두 개는 바뀌지 않는다**
- 읽은 문서: docs `origin/main @ 25a152e`

## 무엇이 문제인가

회의 중 맥락 후보를 담을 정본이 heymoa-server 에 없다. heymoa-ai 가 분류 결과를 만들어도
그것을 받아 적을 자리가 없어서, 같은 결과가 다시 오면 후보가 중복되고 늦게 도착한 결과가
최신 후보를 덮는다. 어떤 전사와 어떤 분석 실행 때문에 후보가 바뀌었는지도 설명할 수 없다.

### 확인한 사실

| 무엇 | 값 | 어떻게 확인했나 |
|---|---|---|
| outbox 패턴 | 레포에 없다 | `src/` 전체에서 `outbox` 무매치 |
| 회의 종료의 락 | `EndMeetingService` 가 `NoteAccessHandler.requireNoteMemberForUpdate` 로 Note 행 `PESSIMISTIC_WRITE` 를 잡은 트랜잭션 안에서 세션 정리·종료·`AnalysisJob` 생성·`NoteMeetingEndedEvent` 발행을 전부 한다 | 코드 |
| 같은 방향 락 중첩 선례 | `NoteSharedChatLockHandler` 가 Note 락 다음에 챗 행 락 | 코드 |
| 전사 순서 | `transcript_segments` 에 `uk_transcript_segments_note_sequence UNIQUE (note_id, sequence)` | `V25` |
| 화자 라벨 갱신 경로 | `MapSpeakersToSegmentsHandler.map` 이 Note 락 **없이** 기존 segment 의 `speaker_label` 을 덮는다. 부르는 쪽은 pyannote webhook 과 워치독 | 코드 |
| internal 인증 | `InternalTokenAuthenticationFilter` 가 `/internal/**` 전 경로에서 `X-Internal-Token` 을 이미 강제한다 | 코드 |
| internal 엔드포인트 문서화 선례 | `InternalAgentContextControllerDocsTest` | 코드 |
| 최장 단일 발화 | 2,045자 · 131초 | server `longestUtteranceMs` 로그. **표본 1건이라 하한으로만 유효하다** |

### 짐작

아래는 잰 적이 없다. 값을 정하는 데는 썼지만 사실로 쌓으면 안 된다.

- 실시간 분류 lane 의 왕복 시간 — 그 lane 이 아직 없다
- 회의 하나가 만드는 후보 수와 revision 빈도
- outbox 행이 쌓이는 속도

## 이렇게 만든다

설계를 세 보조 문서로 나눠 그렸다. 이 절은 결정과 근거를 적고, 자세한 구조는 그쪽을 본다.

| 문서 | 무엇 |
|---|---|
| [`docs/domain-erd.md`](docs/domain-erd.md) | 엔티티와 관계, 컬럼, 제약과 인덱스, 어느 트랜잭션이 어느 테이블을 쓰나, 마이그레이션 주의 |
| [`docs/workflow.md`](docs/workflow.md) | 전체 경로와 소유 경계, snapshot 의 일관된 읽기, apply 의 두 단계와 락, run 상태 기계, 복구 결정, REAFFIRM, resolution, outbox |
| [`docs/openapi.yaml`](docs/openapi.yaml) | 세 엔드포인트의 검토용 REST 계약 제안. 정본은 구현 뒤 `./gradlew clean openapi3` 가 만든다 |

### 조회는 세 단계로 나뉘고 각 단계의 소유가 다르다

| 표면 | 소유 | 무엇을 답하나 |
|---|---|---|
| `GET /internal/v1/transcript-updates` | APP-451 | 어느 note 에 변화가 있나 |
| `GET /internal/v1/notes/{noteId}/transcript-segments` | APP-451 | 그 note 의 미처리 확정 전사를 page 로 |
| `GET /internal/v1/notes/{noteId}/context-classification/snapshot` | **APP-453** | heymoa-ai 가 고른 batch 를 후보 material 과 함께 하나의 일관된 분석 입력으로 고정 |

배치 범위와 워터마크는 heymoa-ai 가 소유한다. snapshot 은 `noteId` 를 요구하므로 discovery 를
대체할 수 없고, `toSequence` 를 요구하므로 segments 조회도 대체할 수 없다. 세 표면은 서로를
대체하지 않는다.

### snapshot 은 하나의 일관된 읽기다

`afterSequence` 와 `toSequence` 로 지정된 batch, 그 batch 바로 앞의 이전 문맥 구간, 열린
후보의 현재 head, 그리고 이 셋에서 결정적으로 계산한 `snapshotKey` 를 함께 돌려준다.
`meetingEnded` · `boundarySequence` · `maxSequence` 도 같이 실린다.

응답 하나가 하나의 일관된 view 라는 것만 계약으로 고정하고 구현 방식은 server 가 고른다.
단일 CTE 를 먼저 검토하고, Querydsl 조립이 과하면 이 조회 전용으로 `REPEATABLE READ` 를
쓴다. **여러 `READ COMMITTED` SELECT 를 조합하는 방식은 쓰지 않는다** — 문장마다 스냅샷이
달라 혼합 상태가 나온다.

이전 문맥 구간의 범위는 heymoa-ai 가 정해서 보낸다. tokenizer 와 모델별 상한을 그쪽이
소유하기 때문이다. server 는 그 범위가 batch 바로 앞의 **연속** 구간인지와 전송 안전 상한
두 개를 검증한다.

Apply body는 snapshot GET에 쓴 원 범위의 `contextFromSequence`를 required nullable로 다시
싣는다. `null`은 이전 문맥 없음을 명시한다. APP-452의 300-token renderer는 원
snapshot window의 contiguous suffix만 모델에 보여 줄 수 있으므로, server는 `renderedLineMap`의
최소 WINDOW sequence로 원 snapshot 범위를 역산하지 않는다. BATCH line은 snapshot batch
전체와 exact하고 full offset이어야 한다. WINDOW line은 snapshot context의 비어 있지 않은
contiguous suffix이며, 가장 오래된 선택 segment만 원문 끝까지의 suffix offset을 허용한다.

배포 전환 기간에 old APP-466 body가 `contextFromSequence`를 생략하면 server는 오직
`fromSequence == 1 ? null : max(1, fromSequence - 40)`을 원 범위로 쓴다. 명시 `null`과
생략을 구분하고 omission을 계측한다. omission 관측이 0이 된 뒤 fallback을 제거하고
required nullable schema를 접수에서 강제한다. legacy body의 `payloadHash`는 field가 wire에서 빠진
원문을 그대로 hash하며, 파생 fallback 값을 canonical body에 삽입하지 않는다.

| 상한 | 값 | 무엇을 막나 |
|---|---|---|
| segment 수 | 40 | 응답 건수 |
| NFC 정규화 후 code point 합계 | 20,000 | 응답 크기. 발화 하나가 2,045자인 사례가 있어 건수만으로는 크기가 안 묶인다 |

두 값은 토큰 상한을 환산한 것이 아니라 DB·응답 크기를 막는 전송 안전 상한이다. v1 계약
상수로 두고, 바꾸면 snapshot schema contract version 을 올린다. 상한을 넘거나 중간
`sequence` 가 비면 apply 단계와 구분되는 `CONTEXT_SNAPSHOT_RANGE_INVALID` 로 거절한다.

`snapshotKey` 에 넣는 것과 빼는 것을 명시한다.

| 넣는다 | 뺀다 |
|---|---|
| `schemaVersion` · `noteId` · `afterSequence` · `toSequence` | `maxSequence` |
| batch segment 의 의미 내용 | `toSequence` 를 넘는 segment |
| 요청한 이전 문맥 범위와 반환된 원문·순서·offset | `runKey` · outbox 상태 · 생성 수정 시각 |
| 반환한 후보 head 집합 전체와 ordinal mapping, 결정적 순서 | `speakerLabel` |
| | `meetingEnded` · `boundarySequence` |

`toSequence` 뒤에 새 전사가 쌓이는 것은 현재 snapshot 을 무효로 만들지 않는다. 후보 material
변경만 무효로 만든다. 위 목록이 그 성질을 만든다.

**회의 종료는 무효로 만들지 않는다 (2026-08-25 정정).** 초안은 `meetingEnded` ·
`boundarySequence` 를 재료에 넣었는데, 그러면 **모든 회의의 마지막 배치가 읽기와 적용 사이에
확정적으로 stale** 이 된다. 회의 종료는 전사를 한 글자도 바꾸지 않으므로(종료 뒤 `sequence` 는
늘어날 수 없다) 그때의 판정은 여전히 유효한데 그것을 버리는 셈이었다. heymoa-ai 실측이
classify p95 5.33초 · max 6.93초이고 재시도 예산이 0이라, 결정과 액션이 제일 몰리는 종료 직전
배치가 통째로 사라진다.

둘은 **응답에는 그대로 싣는다** — 소비자가 마감을 알아야 하기 때문이고, 정합성 판단에는 쓰지
않는다. `maxSequence` 가 같은 이유로 이미 빠져 있었으므로 같은 판단을 넓힌 것이다.
`snapshotKey` 값은 소비자에게 불투명하므로(받아서 되돌려주기만 한다) 계약 모양은 바뀌지 않는다.

후보 head 에는 분류와 낙관적 동시성에 필요한 현재 값만 싣는다 — `candidateId`,
snapshot 범위의 `ordinal`, 현재 `revisionNo`, `kind`, `status`, `closeReason`, 정규화된 현재
내용, `createdSequence`, `lastEvidenceSequence`, `aiSemanticRevisionCount`. revision 이력,
과거 payload, evidence 목록은 싣지 않는다.

`speakerLabel` 은 v1 snapshot 응답에도 싣지 않는다. 실시간 분류의 입력이 아니고, 응답에
있으면 material 인지 아닌지가 모호해진다.

### apply 는 두 단계 트랜잭션이다

```mermaid
sequenceDiagram
    participant AI as heymoa-ai
    participant S as heymoa-server
    participant DB as PostgreSQL

    AI->>S: PUT .../runs/{runKey}
    S->>DB: tx1 INSERT run(runKey, noteId, payloadHash, IN_PROGRESS)<br/>ON CONFLICT DO NOTHING · COMMIT
    Note over S,DB: conflict 면 기존 행의 noteId·payloadHash 를 exact compare
    S->>DB: apply tx · SELECT note FOR UPDATE
    S->>DB: SELECT run FOR UPDATE
    S->>S: snapshotKey · payloadHash 재계산 · 전제 검증
    S->>DB: candidate · revision · evidence · anchor · resolution<br/>· outbox · terminal run 을 한 트랜잭션으로
    S-->>AI: status
```

**전역 락 순서는 Note 행 → runKey 행이다.** `EndMeetingService` 가 Note 행만 잡고 끝나므로
반대 방향 대기 변이 생기지 않고, `NoteSharedChatLockHandler` 가 같은 방향 선례다. runKey 를
잡은 뒤 Note 를 요구하는 경로는 어떤 이유로도 만들지 않으며 리뷰 항목으로 둔다. recovery
GET 은 runKey 행만 잡고 Note 락을 잡지 않으므로 전역 순서의 부분집합이다. tx1 도 runKey 행만
만들고 Note 를 요구하지 않아 규칙을 어기지 않는다.

run 행을 두 단계로 나누는 이유는 recovery GET 의 404 를 모호하지 않게 하기 위해서다. 단일
트랜잭션이면 GET 이 미커밋 행을 못 보므로 "아직 안 왔다" 와 "영영 없다" 가 같은 코드로 나오고,
heymoa-ai 는 모델을 다시 부를지 판단할 수 없다. 두 단계면 GET 이 `RUN_NOT_FOUND` ·
`IN_PROGRESS` · terminal 셋을 구분해 답한다.

프로세스가 죽어 `IN_PROGRESS` 가 남아도 lease 가 필요 없다. 같은 runKey 와 같은
`payloadHash` 의 재전송이 그 행 락을 잡고 완주한다. 다만 `IN_PROGRESS` 가 스스로 작업을
재개하지는 않으므로, **heymoa-ai 가 같은 key 와 hash 로 재전송하는 복구 규칙이 계약에
필수다.**

거절되면 business row 는 전체 0건이다. 부분 구제를 하지 않는다.

### runKey 는 server 가 해석하지 않는 멱등키다

heymoa-ai 가 발급하고 server 는 받은 문자열을 그대로 비교한다. 파싱·정규화·재발급을 하지
않는다. 형식만 `^[A-Za-z0-9_-]{1,64}$` 로 검증한다. 저장에서는 전역 unique 로 두고 `noteId` 를
함께 보존해, 같은 runKey 를 다른 note 에 재사용하면 계약 오류로 드러낸다.

TSID 규칙의 예외다. 이 레포는 URL 경로와 응답의 **식별자**를 canonical TSID 로 못박는데,
runKey 는 리소스 식별자가 아니라 요청의 멱등키다. APP-467 이 조이는 strict TSID 검증의
대상에서 제외한다.

재시도 규칙을 양쪽에서 다르게 적는다.

- **server 의 MUST**: 같은 runKey 와 같은 `payloadHash` 의 재전송을 언제든 멱등하게 받는다.
  `IN_PROGRESS` 면 이어서 완주하고, terminal 이면 최초 응답의 HTTP status 와 code, body 를
  결정적으로 replay 한다. terminal 을 이미 받은 뒤의 재전송도 계약 오류로 만들지 않는다.
  replay 여부를 나타내는 필드는 두지 않는다.
- **heymoa-ai 의 SHOULD**: 결과 불명이거나 `IN_PROGRESS` 복구일 때만 같은 key 와 hash 를
  재전송한다.
- payload 가 바뀌는 새 시도는 **반드시 새 runKey** 다. `REJECTED_STALE` 뒤에는 새 snapshot 을
  조회해 새 `snapshotKey` · 새 `payloadHash` · 새 runKey 로, `REJECTED_INVALID` 뒤에는 원인을
  고친 새 payload 와 새 runKey 로 간다. terminal run 의 payload 는 바꿀 수 없어서, 기존 runKey 에
  바뀐 payload 를 보내면 언제나 `CONTEXT_RUN_KEY_PAYLOAD_MISMATCH` 다.

`payloadHash` 의 대상은 canonical PUT JSON body 전체에서 `payloadHash` 필드만 뺀 값이다.
경로 변수와 헤더, 전송 메타데이터는 뺀다. 부분집합을 두지 않는다 — 빠지는 필드가 있으면
같은 runKey 와 같은 hash 로 의미가 다른 재시도가 통과한다.

Apply wire `schemaVersion` 은 정수 `1`이다. object key 와 모든 string value를 NFC로 정규화한 뒤
RFC 8785 JCS UTF-8 bytes를 만들고 SHA-256 lower-case hex를 계산한다. timestamp는 UTC
`YYYY-MM-DDTHH:mm:ss.SSSZ`만 받는다. 원문 중복 key, NFC 뒤 key 충돌, non-finite/non-JCS number,
잘못된 timestamp는 fail-closed한다. Python/Kotlin은
[`docs/payload-hash-v1.yml`](docs/payload-hash-v1.yml)을 같은 golden 정본으로 쓴다.
`contextFromSequence`의 숫자, 명시 `null`, legacy field omission을 서로 다른 golden으로
고정한다.

### 저장 모델

엔티티와 관계는 [`docs/domain-erd.md`](docs/domain-erd.md) 에 있다. 요약하면 후보의 현재
상태를 담는 행, 의미 변경마다 남는 revision, 그 revision 을 근거 짓는 evidence, 대명사와
생략을 푸는 데 쓴 context anchor, 질문 후보를 닫으면서 만든 결과 후보를 잇는 resolution,
분석 실행 하나의 terminal 결과를 담는 run, 그리고 outbox 다.

세 개념이 서로 다르다는 것이 이 모델의 핵심이다.

- **evidence** 는 그 revision 의 내용을 근거 짓는 batch 전사 앵커다.
- **context anchor** 는 답을 해석하는 데 쓴 이전 문맥의 앵커다. evidence 가 아니고
  `lastEvidenceSequence` 계산에서도 뺀다.
- **resolution** 은 질문과 답의 관계다. 열린 질문 후보의 revision 을 닫아 만든 `RESOLVED`
  revision 하나와, 같은 연산에서 새로 만든 결과 후보 revision 들을 잇는다. 한 apply 안에서
  전부 성공하거나 전부 없다.

식별자는 전부 TSID `VARCHAR(13)` 이고 server 가 발급한다. heymoa-ai 의 `ordinal` 은 모델 출력의
지역 식별자라 저장 identity 나 변경 대상이 되지 않는다. 변경 대상은 `candidateId` 와
`expectedTargetRevision` 이다. 다만 snapshot 응답의 ordinal ↔ candidateId mapping 은 재현
자료이므로 `snapshotKey` material 에는 들어간다.

새 도메인 `com.heymoa.contextclassification` 을 연다. 후보와 revision 은 AI 를 향한 조회
표면이 아니라 정본 데이터라, APP-451 의 조회 표면이 들어간 `agentcontext` 와 성격이 다르다.

### REAFFIRM 은 revision 을 만들지 않는다

같은 후보를 새 전사가 다시 확인한 결과다. 이때 새 revision 행도 outbox 도 만들지 않고
`aiSemanticRevisionCount` 도 올리지 않는다. 현재 head revision 에 evidence 만 덧붙인다.
다만 REAFFIRM 자체의 `(runKey, outputOrdinal)` operation event는 저장한다. 새 evidence와 context
anchor는 이 composite identity를 참조해, 같은 run 안의 어느 output이 근거를 추가했는지 DB만으로
되짚을 수 있어야 한다.

evidence 가 붙으면 `lastEvidenceSequence` 가 전진하고, 그 값이 후보 head 필드라서 다음
`snapshotKey` 가 달라진다. 정상 동작이다.

evidence 의 unique 는 `(candidateRevisionId, segmentId, evidenceRole)` 이다. 후보 전역으로
잡으면, revision 1 을 고쳐 revision 2 가 된 뒤 같은 segment 가 revision 2 도 근거 지을 때 그
provenance 를 남길 수 없다.

같은 head revision 에 같은 segment 가 다시 오면 conflict 를 no-op 으로 흡수하고 `APPLIED` 다.
기존과 신규가 섞이면 신규만 덧붙이고 `APPLIED`, 전부 중복이면 `lastEvidenceSequence` 도 안
바뀌는 `APPLIED` no-op 이다.

닫힌 후보는 세 계층으로 갈린다.

| 어디서 걸리나 | 결과 |
|---|---|
| classifier 가 snapshot 상 `CLOSED` 인 후보를 골랐다 | `CLOSED_TARGET` drop. 다른 유효 delta 유무에 따라 `PARTIAL_RECORDED` 또는 `REJECTED_OUTPUT` |
| apply 의 resolved delta 에 들어왔고 **참조한 snapshot 에서도 이미 닫혀 있었다** | 불변식 위반. 요청 전체 `REJECTED_INVALID` |
| snapshot 에서는 열려 있었는데 apply 시점에 닫혔다 | `REJECTED_STALE` |

닫힌 후보에 REAFFIRM evidence 를 붙이는 연산 자체는 허용하지 않는다.

### 결과와 HTTP

| status | HTTP | code |
|---|---|---|
| `APPLIED` | 200 | — |
| `PARTIAL_RECORDED` | 200 | — |
| `REJECTED_OUTPUT` | 200 | — |
| `IN_PROGRESS` (recovery GET) | 200 | — |
| `RUN_NOT_FOUND` | 404 | `CONTEXT_RUN_NOT_FOUND` |
| `REJECTED_STALE` | 409 | `CONTEXT_SNAPSHOT_STALE` |
| 같은 runKey 에 다른 `payloadHash` | 409 | `CONTEXT_RUN_KEY_PAYLOAD_MISMATCH` |
| 다른 note 의 runKey 재사용 | 409 | `CONTEXT_RUN_KEY_NOTE_MISMATCH` |
| `REJECTED_INVALID` | 422 | `CONTEXT_APPLY_INVALID` |
| snapshot 요청 범위 위반 | 422 | `CONTEXT_SNAPSHOT_RANGE_INVALID` |

200 셋은 모델 출력에 대한 terminal 의미 결과다. 4xx 는 요청이나 그 전제가 틀린 것이다.
`REJECTED_STALE` 과 `REJECTED_INVALID` 도 run 에는 terminal 로 기록하되, HTTP 에서는 각각
깨진 전제와 잘못된 apply 요청을 나타낸다. mismatch 두 개는 기존 run 의 상태를 바꾸지 않는다.

`PARTIAL_RECORDED` 는 계약상 적용 가능한 delta 가 하나 이상 있고 classifier drop 도 하나
이상인 경우다. 적용 가능한 것과 그로 생긴 후보·revision·evidence·anchor·resolution·outbox 를
저장하고, drop 은 감사용으로 `outputOrdinal` 과 사유만 남긴다. drop 의 원본 delta 는 server
정본에 저장하지 않는다. 정상적으로 비어 있는 출력은 `APPLIED`, 전부 drop 은
`REJECTED_OUTPUT`, 일부만 적용된 경우가 `PARTIAL_RECORDED` 다.

`AppErrorType` 에 위 code 를 더한다. 이 enum 이 HTTP status 를 함께 들고 있어서, 새 code 를
여기 넣는 것이 곧 계약 고정이다. 기존 `NOT_FOUND` · `BAD_REQUEST` 로 뭉개지 않는다.

### outbox 는 저장과 발행을 나눈다

의미 있는 committed 변화만 outbox 행이 된다. 새 후보와 기존 후보의 내용 수정이 그것이고,
REAFFIRM 은 아니다. 행은 apply 트랜잭션 안에서 만들어지고 불변이다.

발행은 별도 스케줄러가 커밋된 행을 읽어서 한다. 새 broker 를 만들지 않고 기존
`ApplicationEventPublisher` 를 쓴다 — `EndMeetingService` 가 `NoteMeetingEndedEvent` 로 이미
쓰는 방식이다. 발행이 실패해도 커밋된 후보를 되돌리지 않고 같은 행을 다시 시도한다.
소비자는 아직 없다. APP-458 · APP-459 · APP-460 이 붙는다.

### 인증

`/internal/v1/**` 이라 `InternalTokenAuthenticationFilter` 가 경로 단위로 이미 검사한다.
컨트롤러에 검증을 더하지 않는다.

## 무엇을 포기했나

| 대안 | 왜 안 골랐나 |
|---|---|
| snapshot 이 APP-451 의 `transcript-segments` 를 대체한다 | heymoa-ai 가 snapshot 을 부르기 전에 `toSequence` 를 정할 입력이 없어진다. 그러면 server 가 배치 범위를 고르게 되어 "server 는 묶지 않고 워터마크는 ai 가 소유한다" 는 결정과 충돌한다 |
| runKey 를 canonical TSID 로 강제한다 | server 가 해석할 이유가 없는 값이고, 강제하면 heymoa-ai 가 payloadHash 파생 키를 못 쓰고 발급기를 따로 붙여야 한다. opaque + exact compare 로 충분하다 |
| REAFFIRM 에 `EVIDENCE_ONLY` revision kind 를 둔다 | `revisionNo` 가 `expectedTargetRevision` 의 비교 단위라, 의미 없는 증가를 섞으면 한 값이 의미 변경 카운터와 낙관적 락 카운터를 겸한다. revision 대신 operation event를 만들고 evidence·anchor가 `(runId, outputOrdinal)`을 참조하면 provenance가 완전하다 |
| evidence unique 를 `(candidateId, segmentId)` 로 둔다 | 후보를 고쳐 새 revision 이 된 뒤 같은 segment 가 그 revision 도 근거 지을 때 provenance 를 못 남긴다 |
| apply 를 단일 트랜잭션으로 두고 recovery GET 은 404 로 답한다 | "아직 커밋 안 됐다" 와 "영영 없다" 가 같은 코드로 나온다. heymoa-ai 가 모델을 다시 부를지 판단할 수 없다 |
| 락 순서를 runKey 행 → Note 행으로 둔다 | `EndMeetingService` 가 Note 행을 먼저 잡으므로 반대 방향을 만들면 순환이 생긴다 |
| snapshot 을 여러 `READ COMMITTED` SELECT 로 조립한다 | 문장마다 스냅샷이 달라 batch 와 후보 head 가 서로 다른 시점을 가리키는 혼합 상태가 나온다 |
| server 가 이전 문맥 구간 크기를 정책으로 고정한다 | tokenizer 와 모델별 상한을 heymoa-ai 가 소유한다. server 가 고르면 모델이 바뀔 때마다 server 를 고치게 된다 |
| `speakerLabel` 을 `snapshotKey` material 에 넣는다 | `MapSpeakersToSegmentsHandler` 가 Note 락 밖에서 그 값을 덮으므로, material 로 삼으면 이번 범위를 넘는 fencing 규칙을 새로 만들어야 한다 |
| `IN_PROGRESS` 에 lease 를 붙인다 | 같은 key 와 hash 의 재전송이 그 행 락을 잡고 완주하므로 만료 관리가 없어도 복구된다 |
| 새 broker 나 알림 채널을 도입한다 | PRD 가 금지하고 소비자가 아직 없다. 기존 `ApplicationEventPublisher` 로 충분하다 |
| 검토용 `docs/openapi.yaml` 을 구현 정본으로 취급한다 | 이 파일은 APP-452 apply schema v1을 담지만, 정본은 server 구현 뒤 DocsTest가 생성한 OpenAPI다 |

## 범위 밖

- 후보와 revision 의 화면 조회, 실시간 전달 — [APP-459](https://linear.app/minswon/issue/APP-459)
- 회의 종료 후 전체 전사 재분류와 차이 산출 — [APP-458](https://linear.app/minswon/issue/APP-458)
- 후보 분류와 수정 판정 자체 — [APP-452](https://linear.app/minswon/issue/APP-452)
- 충돌 판정, 사용자 검토와 승인 상태, 프로젝트 기억 — PRO-34
- outbox 소비자. 이번에는 행을 만들고 발행까지만 하고 받는 쪽을 만들지 않는다
- 실시간 분류가 화자를 입력으로 쓰게 되는 경우의 `sourceRevision` 과 fencing. 그때 별도로
  계약한다

## 어떻게 실패하나

| 실패 | 감지 | 되돌리는 비용 |
|---|---|---|
| apply 가 부분 저장으로 끝난다 | 한 트랜잭션이라 구조적으로 안 생긴다. 거절이면 business row 0건 | — |
| 같은 결과가 후보를 늘린다 | runKey unique 와 terminal replay 가 막는다. run 별 status 분포를 지표로 본다 | 중복 후보를 지우는 일회성 정리 |
| 늦게 도착한 결과가 최신 revision 을 덮는다 | `snapshotKey` 비교가 `REJECTED_STALE` 로 막는다. 그 비율을 지표로 본다 | 덮인 뒤에는 못 되돌린다. 그래서 CAS 를 apply 트랜잭션 안에서 다시 계산한다 |
| 같은 runKey 에 다른 payload 가 통과한다 | `payloadHash` exact compare 가 fail-closed 로 막는다 | 통과하면 못 되돌린다. hash 대상에서 필드를 빼지 않는 이유다 |
| outbox 행이 쌓이기만 하고 발행이 안 된다 | 미발행 행 수와 최고 지연을 지표로 본다 | 발행만 재개하면 된다. 행이 불변이라 유실이 없다 |
| 같은 event 가 두 번 발행된다 | outbox 행 id 가 멱등 키다. 소비자가 아직 없어 지금은 영향이 없다 | 소비자가 붙기 전에 멱등 소비 규칙을 APP-458·459·460 에서 정한다 |
| `IN_PROGRESS` 행이 남아 회의가 막힌다 | 오래된 `IN_PROGRESS` 건수를 지표로 본다 | heymoa-ai 가 같은 key·hash 를 재전송하면 완주한다. 재전송이 없으면 그 batch 만 빠지고 APP-458 이 회수한다 |
| 화자 분리가 snapshot 을 무효로 만들지 않아 회의 후 경로가 낡은 값을 본다 | 지금은 감지하지 않는다. `speakerLabel` 이 v1 material 이 아니라고 계약에 적어 둔다 | 회의 후 재분류가 전체를 다시 보므로 실시간 결과에는 영향이 없다. **수용한 위험이다** |
| 저장·발행 장애가 전사 저장과 회의 종료를 막는다 | apply 는 별도 트랜잭션이고 조회는 부작용이 없다. Note 락을 잡는 시간이 길어지면 회의 종료가 대기할 수 있어 apply 트랜잭션의 소요 시간을 지표로 본다 | 락 보유 시간이 문제가 되면 검증을 락 밖으로 빼고 락 안에서 재확인만 한다 |

`deploy/` 아래와 `application-prod.yml`, `logback-spring.xml` 은 어떤 도구도 검사하지 않는다.
이번 변경이 그 파일을 건드리면 배포 뒤 무엇을 보고 확인할지를 구현 PR 의 Impact 에 적는다.

## 열린 질문

- [ ] APP-451 의 조회 계약·인터페이스 PR #156이 부모 브랜치에 병합되어야 한다. DAO 구현은 이 PR의
      선행 조건에 넣지 않는다

## 다 됐다고 판단하는 기준

- [ ] 후보 하나에서 근거가 된 전사 segment, 그것을 만든 분석 run, 모든 revision 을 조회로
      되짚을 수 있다
- [ ] 같은 runKey 와 같은 `payloadHash` 를 두 번 보내면 후보·revision·outbox 수가 한 번
      보냈을 때와 같고, 두 번째 응답의 HTTP status 와 code, body 가 첫 번째와 같다
- [ ] 같은 runKey 에 다른 `payloadHash` 를 보내면 409 `CONTEXT_RUN_KEY_PAYLOAD_MISMATCH` 이고
      기존 run 의 상태가 바뀌지 않는다
- [ ] 다른 note 의 runKey 를 재사용하면 409 `CONTEXT_RUN_KEY_NOTE_MISMATCH` 다
- [ ] 낡은 `snapshotKey` 로 apply 하면 409 `CONTEXT_SNAPSHOT_STALE` 이고 business row 가 0건이다
- [ ] `toSequence` 뒤에 새 전사가 쌓인 것만으로는 apply 가 거절되지 않는다
- [ ] 회의 종료와 apply 를 동시에 실행해도 `REJECTED_STALE` 이거나 정상 적용이고, 둘 다
      아닌 상태가 남지 않는다
- [ ] 내용이 바뀌지 않은 REAFFIRM 에서는 새 revision 과 outbox 행이 생기지 않고
      `lastEvidenceSequence` 만 전진한다. 같은 segment 가 다시 오면 그마저도 안 바뀐다
- [ ] REAFFIRM도 `(runKey, outputOrdinal)` operation event가 남고, 신규 evidence·anchor가 그
      composite identity를 참조한다
- [ ] apply 트랜잭션을 실패시키면 outbox 행이 남지 않고 부분 결과도 없다
- [ ] 발행만 실패시킨 뒤 재개하면 저장은 유지되고 같은 outbox 행이 중복 없이 나간다
- [ ] 최초 PUT 이 커밋되기 전 recovery GET 은 `IN_PROGRESS` 를 답하고, 그 뒤 같은 key 와
      hash 의 PUT 이 완주한다
- [ ] snapshot 요청이 batch 바로 앞의 연속 구간이 아니거나 상한을 넘으면 422
      `CONTEXT_SNAPSHOT_RANGE_INVALID` 다
- [ ] heymoa-ai 를 중단한 상태에서도 전사가 저장·표시되고 회의가 정상 종료된다
