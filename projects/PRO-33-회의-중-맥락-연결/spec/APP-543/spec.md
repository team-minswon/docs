# apply 계약 축소 — 줄 맵·shortlist·해시·파생 필드 제거와 evidence 의 segmentId 직접 참조

> 끝나면 heymoa-ai 는 모델에게 무엇을 어떻게 보여줬든 근거를 segmentId 로만 보내고, 서버는 그 세그먼트가 이 note 의 것이고 배치 안인지 밖인지만 본다. 인출한 옛 발화도 같은 길로 근거가 되어 실시간 뷰어의 전사 → 맥락 연결이 창 밖 발화에서도 이어진다. apply 요청은 최상위 네 필드가 되고, 서버는 저장하지도 판정에 쓰지도 않던 것을 받지도 계산하지도 않는다.

- 이슈: [APP-543](https://linear.app/minswon/issue/APP-543) — related [APP-538](https://linear.app/minswon/issue/APP-538) · [APP-542](https://linear.app/minswon/issue/APP-542)
- 프로젝트: [PRO-33 실시간 회의 맥락 분류](../../prd.md)
- 영향받는 서비스: heymoa-server · heymoa-ai
- 계약 변경: `contracts/specs/openapi3-server.yml` — apply·run 조회·스냅샷·후보 피드·뷰어 public 경로와 필드 이름, `asyncapi.yml` 의 노트 토픽 메시지 이름과 필드 이름 (아래 "이름" 절)
- 근거 계약·ADR: [ADR-0001](../../../../adr/0001-tsid-external-id.md) · [ADR-0006](../../../../adr/0006-db-row-as-queue.md) · [APP-452 spec](../APP-452/spec.md) 의 operation 별 evidence role 표 · [APP-453 spec](../APP-453/spec.md) 의 runKey 멱등 규칙
- 읽은 문서: docs `origin/main @ 4317be0`

## 문제

실시간 뷰어와 맥락 연결은 후보의 근거 링크(`context_candidate_evidence.segment_id`)로 전사 세그먼트와 맥락 후보를 잇는다. 지금 모델이 근거로 가리킬 수 있는 줄은 apply 요청의 `renderedLineMap` 에 실린 것뿐이고, 그 표는 서버가 스냅샷의 창(`WINDOW`)과 배치(`BATCH`)와 정확히 같은지 대조한다. 선별(shortlist)이 인출해 온 기존 후보의 원래 발화는 그 두 구간 밖에 있어 표에 실을 수 없고, 그 발화를 새 판정의 근거로 남길 길이 없다. 전사 → 맥락 연결이 거기서 끊긴다.

원래 문제는 APP-538 이 잰 것이다 — 정정을 일으킨 발화 60건 중 42건이 대상 후보의 다듬은 내용보다 그 후보의 원래 근거 원문과 더 닮아 있었다. 모델이 원문을 보고 그것을 근거로 가리킬 수 있어야 한다.

세 번째 source 값을 더하기 전에 줄 맵이 서버에서 하는 일을 코드로 확인했고, 같은 눈으로 apply 요청과 저장소 전체를 봤다.

**줄 맵.** 줄 번호는 모델이 프롬프트를 읽고 답할 때만 쓰인다. 원장은 `segment_id` 로 저장하고 피드도 `segmentId` 로 돌려준다. 줄 번호·source·offset·해시는 저장은 되지만 heymoa-web·asyncapi 노트 토픽·피드 응답 어디서도 읽히지 않는다. 서버의 줄 맵 검증(`ContextApplyValidator.validateLines`)이 지키는 것은 "ai 가 렌더한 글자와 줄 번호 → segmentId 매핑이 DB 세그먼트와 같다"이다. 이는 ai 렌더와 후처리의 정확성 검사이지 원장 불변식이 아니다. 확정 세그먼트의 본문은 서버에서 바뀌지 않는다 — `TranscriptSegment.text` 는 생성 시 정규화되는 불변 프로퍼티이고 런타임 갱신 경로가 없으며 화자 재지정은 `speakerLabel` 만 덮는다. 따라서 해시 교차 검증이 잡을 "서버와 ai 사이의 본문 갈림"은 서버 쪽에서 생기지 않는다.

**ai 자신의 매핑을 서버가 되짚는 필드.** `shortlist` 는 ai 가 모델에게 보여준 후보 목록이다. 모델은 후보를 그 안의 지역 번호(ordinal)로 가리키고 ai 가 candidateId 로 되돌린다. 서버는 그 목록으로 "대상이 모델이 본 후보인가"를 다시 검사할 뿐 저장하지 않으며, `channel` 과 `shortlistVersion` 은 검증 밖 어디서도 읽히지 않는다. 대상 후보의 원장 불변식(스냅샷 head 에 있는가, revision 이 그대로인가, OPEN 인가)은 shortlist 없이 지켜진다. 스냅샷 응답의 `candidates[].ordinal` 은 이 대조를 위해 서버가 매겨 주던 번호다.

**서버가 본문에서 계산할 수 있는 필드.** `rawDeltaCount`·`semanticUnitCount`·`partialInvalid`·`rawDeltaSaturated`·`semanticUnitSaturated` 는 전부 deltas·drops 에서 계산된다. 서버는 그 값이 본문과 맞는지 검증만 하고 포화 플래그 둘을 run 행에 저장해 뷰어 응답과 outbox 로 낸다. `payloadHash` 는 서버가 본문을 JCS 로 정규화해 계산하는 값을 클라이언트가 한 번 더 보내고 같은지 비교하는 것이다.

**배열 순서를 다시 적는 필드.** `deltas[].outputOrdinal`·`drops[].outputOrdinal`·`results[].resultOrdinal` 은 배열 안의 위치를 ai 가 한 번 더 적은 것이다. 서버는 그것으로 "0..n-1 이 빠짐없이 있는가"를 검사하고 `(run_id, output_ordinal)` 좌표에 쓴다. 좌표는 배열 인덱스로 같은 값이 나오고, 버린 delta 가 출력의 몇 번째였는지는 아무도 읽지 않는다(`context_run_drops` 는 쓰기 전용이다).

**서버가 저장하지 않는 필드.** `modelVersion`·`promptVersion`·`tokenizerVersion` 은 비어 있지 않은지만 보고, `runStartedAt`·`runCompletedAt` 은 형식만 보며, `drops[].rawDelta` 는 필수이지만 읽지 않는다. 셋 다 run 행에 자리가 없다. `contextAnchors` 는 ai 가 보내고 서버가 `context_candidate_anchors` 에 저장해 outbox 로 내지만 web·ai·뷰어 응답 어디서도 읽지 않는다. ai 쪽 모델 출력 스키마에는 anchors 가 아예 없어 항상 빈 배열로 온다.

**멱등 밖의 계산.** 멱등에 필요한 최소는 runKey 로 run 행을 잡는 2단계와 note 락, 대상 revision CAS 다. 그 밖에서 서버가 하는 계산이 넷 있다.

- 본문 JCS 정규화와 해시(`ApplyRunPayloadCodec`). 파싱 두 번, NFC 재귀, 외부 라이브러리, 실패 사유 다섯 개가 든다. 해시가 지키는 것은 "같은 runKey 에 다른 본문이 오면 409"인데, ai 가 runKey 를 주기마다 TSID 로 새로 만들어 같은 runKey 에 다른 본문이 올 길이 없다.
- `snapshotKey` 재계산(`ContextSnapshotKeyCalculator`). 재료에 창·배치 세그먼트 본문이 들어 있어 apply 마다 창 전체를 읽는다. 키가 잡는 것은 "ai 가 스냅샷을 읽은 뒤 apply 까지 사이에 후보 집합이 바뀐 것"인데, 대상 후보의 낡음은 delta 마다 있는 `expectedTargetRevision` CAS 가 잡고, 후보 집합이 바뀌려면 다른 쓰기 주체가 있어야 한다. 지금 후보를 쓰는 곳은 ai 의 apply 하나뿐이고 note 단위로 직렬화된다. public 엔드포인트는 전부 GET 이다.
- content 상한을 코드포인트와 토큰 수 둘로 건다(`ContextCandidateContentValidator`). 토큰 예산은 ai 가 자기 토크나이저로 세고, 서버의 토크나이저 의존은 이 한 줄 때문이다.
- outbox 릴레이가 자기가 쓴 행을 다시 검증한다(`ContextOperationSnapshotValidator`). 전이·근거 개수·의미 중복을 apply validator 가 이미 지켰는데 읽을 때 또 보고 어긋나면 영구 격리한다. 쓴 쪽과 읽는 쪽이 같은 서버라 잡는 것은 서버 자신의 버그뿐이고, 대신 "validator 와 decoder 가 같은 기준"이라는 결합을 만든다.

**쓰기만 하는 저장소.** 테이블별로 읽는 곳을 세었다. `context_operation_revision_links`(연산 → FROM·TO revision)와 `context_run_drops` 는 insert 만 되고 읽는 곳이 없다. revision 행이 이미 run_id·output_ordinal 을 들고 있고, drop 수는 run 행에 있다. run 행의 `terminal_body`·`terminal_http_status`·`terminal_error_code`·`candidate_ids_json` 은 재시도 replay 용 캐시인데 status·applied_at 컬럼과 "이 run 이 만든 revision" 조회로 다시 만들 수 있다.

**같은 값이 두 곳에 있는 컬럼.** 읽는 쿼리 전부(스냅샷·뷰어·피드·outbox 릴레이·저장 CAS)를 컬럼 단위로 대조했다.

- `context_candidates` 는 현재 revision 의 복사본이다. kind·status·close_reason·last_evidence_sequence·ai_semantic_revision_count 가 revision 행과 같고, 읽는 쿼리 전부가 이미 revision 과 JOIN 한다. 남는 고유값은 "현재 revision 이 몇 번인가"뿐인데 그것은 `MAX(revision_no)` 다.
- revision 행의 `origin`·`actor_type`·`actor_id`·`source_run_key` 는 outbox JSON 에만 실리고 asyncapi 메시지·피드·뷰어 어디도 내지 않는다. `source_run_key` 는 `run_id` 와 같은 run 을 가리키고, `revision_source` 가 AI/HUMAN 을 이미 말한다. `workspace_id`·`project_id`·`note_id` 는 note 를 프로젝트 사이에서 옮기는 API 가 없어 note JOIN 으로 나온다. `created_sequence` 는 후보마다 상수다. `ai_semantic_revision_count` 는 모든 revise 가 +1 하므로 항상 `revision_no - 1` 이다. `operation` 은 `proposal_changes` 가 (run_id, output_ordinal) 로 들고 있고 뷰어·피드가 이미 거기서 읽는다.
- `context_resolutions`·`context_resolution_results` 는 "같은 (run_id, output_ordinal) 을 가진 revision 들" 로 나온다. kind 가 QUESTION 이고 닫힌 것이 질문, 나머지가 결과다. `result_ordinal` 은 외부 어디에도 나가지 않고 `created_revision_no` 는 항상 1 이다.
- run 행의 `applied_count`·`applied_semantic_unit_count` 는 run_id 로 operation_events·revision 을 세면 나온다.
- `context_outbox_events` 와 `context_classification_batch_outbox_events` 는 `output_ordinal` 유무만 다르고 릴레이가 이미 둘을 합쳐 정렬한다.
- append-only 행의 `updated_at` 은 갱신되지 않는다.

이 판단의 결과로 apply 거절 사유 61개 가운데 줄 맵·파생 필드·shortlist·버전·시각·해시·anchor·낡음을 말하는 것이 존재 이유를 잃고 30개 안쪽이 남는다. 개수는 `ContextApplyRejectReason` 이 정본이다.

## 설계

### 요청 계약

`ApplyRunRequest` 의 최상위는 `fromSequence`·`toSequence`·`deltas`·`drops` 넷이다.

- delta 의 evidence 항목은 `line` 대신 `segmentId` 를 가리키고, `segmentId` 와 `role` 둘로 이루어진다. RESOLVE 의 result 안 evidence 도 같다.
- `deltas[].outputOrdinal`·`results[].resultOrdinal` 을 없앤다. 배열 순서가 곧 순서이고 서버는 그 순서로 간선(`proposal_changes`)을 넣는다. `drops` 는 사유 문자열의 배열이 된다 — `drops[].outputOrdinal` 도 없다.
- `renderedLineMap`·`contextAnchors`·`shortlist`·`shortlistVersion`·`payloadHash`·`snapshotKey`·`contextFromSequence`·`modelVersion`·`promptVersion`·`tokenizerVersion`·`runStartedAt`·`runCompletedAt`·`rawDeltaCount`·`semanticUnitCount`·`partialInvalid`·`rawDeltaSaturated`·`semanticUnitSaturated` 를 없앤다.
- 파생 값(delta 수, 의미 단위 수, 부분 무효, 포화 플래그 둘)은 저장하지 않고 조회 시점에 변경 수·drop 수에서 계산한다. 계산은 `TranscriptAnalysisRunQueryDao` 한 곳이 하고 run 응답·뷰어·run 이벤트가 같이 쓴다.
- 모델이 문맥 줄을 남기고 싶으면 `REFERENCES` 로 가리킨다. anchor 와의 구분은 없어진다.
- `deltas[].metadata`·`deltas[].proposalMetadata`·`citations[].metadata` 를 선택 JSON 객체로 받는다(기본 `{}`). 각각 판정(명제 → 명제 관계)·명제의 판·근거(전사 → 명제 관계)에 그대로 저장된다. 서버는 요청 경계에서 JSON 객체인지만 보고(아니면 400) 그 뒤로는 문자열로 나른다 — 엔티티·프로젝션·응답 어디에도 파싱한 자리가 없어 "해석하지 않는다"가 타입으로 보장된다. 크기 상한은 설정 `context-classification.apply.metadata-max-size` 다. jsonb 가 공백을 정규화하므로 ai 가 되읽은 값을 보낸 문자열과 그대로 비교하면 안 되고 파싱해서 비교한다. 무엇을 넣을지는 ai 가 정한다 — 모델·프롬프트 버전, 확신도, 선별 채널, 그리고 루브릭 점수처럼 실험 중에만 붙였다 떼는 평가 정보가 여기 들어가면 서버 컬럼을 늘릴 일이 없다. 서버는 색인하지도 검증하지도 않으므로, 어떤 키가 조회 조건이 되는 날에는 그 키만 컬럼으로 승격한다. 헌장의 "추가 맥락을 저장하는 방식은 AI 가 정한다"가 이 자리다.
- 모델·프롬프트 버전의 출처가 필요하면 ai 의 Langfuse trace 가 runKey 로 갖고 있고, 시각은 서버의 `created_at`·`completed_at` 이 갖는다.

남는 규칙은 그대로다 — runKey 멱등(APP-453), 대상 revision CAS, operation 별 evidence role 규칙과 개수 상한(APP-452 표), `drops` 의 사유 집합. 연산별 규칙(필드·대상·content·results·인용)과 원장 효과는 서버의 `domain/operation/` 에 연산 하나당 모듈 하나로 등록되어 있고(`ProposalOperations`), 핸들러에는 연산 분기가 없다. 연산을 더하거나 빼는 것은 모듈 하나와 등록 한 줄이며, 뺀 연산의 옛 행은 `operation` 문자열 그대로 읽힌다. 모르는 `operation` 은 422 `OPERATION_UNKNOWN` 이고, 연산에 안 맞는 필드 조합은 422 `DELTA_FIELDS_INVALID` 다. 부분 무효는 `drops` 가 비어 있지 않은가, 포화는 `deltas` 길이 + `drops` 길이가 상한인가와 `drops` 에 `SEMANTIC_UNIT_LIMIT` 이 있는가로 그대로 계산된다.

### 응답 계약

- apply 응답과 `GET .../classification-runs/{runKey}` 에서 `payloadHash`·`conflictingPayloadHash` 가 빠진다. 같은 runKey 의 재전송은 본문과 무관하게 run 행의 결과를 돌려준다. 409 conflict 경로가 없어진다.
- `GET .../classification-snapshot` 에서 `snapshotKey` 와 `candidates[].ordinal` 이 빠진다. 모델에게 보여줄 번호는 ai 가 매긴다.
- 후보 operation 피드에 `metadata` 가 더해진다(revision·evidence·operation 행에 각각). ai 가 자기 metadata 를 되읽는 길이다. 뷰어 public 응답과 asyncapi 는 필드 이름만 §이름 표대로 바뀌고 구조는 같다. 피드 커서는 `proposal_changes.id` 의 십진 문자열이고 소비자는 불투명 문자열로 다룬다(APP-497 결정 그대로).

### 이름

서버 내부만이 아니라 계약도 같은 어휘로 바꾼다. ai 는 이 이슈로 요청 조립을 어차피 다시 쓰고, web 은 public 후보 계약을 아직 한 곳도 쓰지 않아 미러만 옮기면 된다. 옛 경로·옛 필드는 남기지 않는다.

| 지금 | 뒤 | 소비자 |
|---|---|---|
| `GET /internal/v1/notes/transcript-cursors` | 그대로 | ai |
| `GET .../{noteId}/classification-snapshot` | `.../{noteId}/transcript-analysis-snapshot` | ai |
| `PUT`·`GET .../{noteId}/classification-runs/{runKey}` | `.../{noteId}/transcript-analysis-runs/{runId}` | ai |
| `GET .../{noteId}/context-candidate-operations` | `.../{noteId}/proposal-changes` | ai |
| `GET /v1/notes/{noteId}/context-candidates` (와 `/{id}/revisions`) | `/v1/notes/{noteId}/proposals` (와 `/{proposalId}/revisions`) | web |
| asyncapi `ContextCandidateChanged` · `ContextClassificationBatchApplied` | `ProposalChanged` · `TranscriptAnalysisRunApplied` | web |

| 필드 (지금) | 뒤 | 어디 |
|---|---|---|
| `candidateId` | `proposalId` | 요청·응답·피드·asyncapi 전부 |
| `targetCandidateId` | `targetProposalId` | apply 요청. 요청에서는 대상이고 원장에서 `source_*` 가 된다 |
| `evidence[]` | `citations[]` | 요청·피드·뷰어·asyncapi. 원소는 `{segmentId, role, metadata}` |
| `resolvesCandidateId` | `resolvesProposalId` | 뷰어·asyncapi |
| `candidates[]` (스냅샷) | `proposals[]` | 스냅샷 응답 |
| `runKey` | `runId` | 경로·응답 |
| `appliedRanges[]` | `runs[]` | 뷰어 |
| `deltas`·`drops`·`operation`·`kind`·`content`·`revision`·`expectedTargetRevision`·enum 값·거절 사유 이름 | 그대로 | AI 출력 어휘와 값은 손대지 않는다 |

이 표가 곧 용어 사전이다. [APP-547](https://linear.app/minswon/issue/APP-547) 에 남는 것은 연산별 role 규칙 검증의 AI 이관과 ai 쪽 내부 어휘뿐이다.

### 서버 검증

줄 맵 검증이 세그먼트 검증으로 바뀐다. 요청에 나온 모든 `segmentId` 를 note 범위에서 한 번에 조회해 sequence 를 얻고, 다음만 본다.

| 무엇 | 규칙 |
|---|---|
| 모든 evidence | 이 note 의 세그먼트여야 한다. 없으면 거절 |
| `SUPPORTS`·`REFUTES`·`CONDITIONS`·`RETRACTS` | sequence 가 `[fromSequence, toSequence]` 안이어야 한다 — "이 revision 의 판정 근거는 이 run 이 실제 분석한 배치에서 나왔다"는 불변식은 그대로다 |
| `REFERENCES` | sequence 가 `toSequence` 이하면 된다. 배치 안이든 그 앞 어디든 좋다 |

배치 구간은 `[fromSequence, toSequence]` 의 세그먼트가 이 note 에 그 개수만큼 있어야 한다. 없는 구간을 받아들이면 run 이 적용된 뒤 `runs` 와 run 이벤트에서 경계 세그먼트를 못 찾아 조용히 빠진다. 뒤집힌 구간은 run 행을 만들기 전에 거절한다(run 행이 남지 않는다).

대상 후보 검사는 shortlist 대조 없이 head 대조만 남는다 — head(OPEN·CLOSED 전부)에 있는가, OPEN 인가, `expectedTargetRevision` 이 head 의 revision 과 같은가, 같은 run 안에서 대상이 겹치지 않는가. 닫힌 명제는 `TARGET_NOT_OPEN`, 없는 명제는 `TARGET_UNKNOWN` 으로 갈라 기록한다. apply 가 다시 읽는 것은 이 head 목록과 인용한 세그먼트의 sequence, 구간의 세그먼트 수뿐이다. 세그먼트 본문은 읽지 않는다.

`createdSequence` 와 `lastEvidenceSequence` 의 계산(APP-452)은 sequence 를 조회 결과에서 읽는 것만 다르고 규칙은 같다. anchor 가 없어지므로 "anchor 는 `lastEvidenceSequence` 에 안 들어간다"는 예외도 없어진다.

content 상한은 코드포인트 하나만 남긴다(`ProposalContentValidator`). RESOLVE 결과의 의미 중복 검사(`ContextCandidateSemanticKey`)는 같은 후보가 둘 생기는 것을 막는 규칙이라 남긴다. 검증은 별도 validator 클래스가 아니라 `ApplyTranscriptAnalysisRunHandler` 안에 있다 — 다른 도메인이 검증을 서비스·엔티티 안에 두는 것과 같다.

거절 사유 식별자는 새 규칙에 맞춰 이름을 바꾸거나 지운다. 줄 번호·순서·해시·offset, 파생 필드 불일치, shortlist·버전·시각 형식, 본문 해시, anchor, 스냅샷 낡음, ordinal 연속성을 말하는 사유가 사라진다. 남는 집합은 서버 `ContextApplyRejectReason` 이 정본이다 — 구간·상한·metadata 크기·연산·필드 조합, 대상(중복·없음·판 불일치·닫힘·질문 아님), content, 인용(개수·role 허용·role 필수·중복·세그먼트 없음·배치 밖), RESOLVE 결과(개수·QUESTION·의미 중복). 상한(delta 7·의미 단위 7)은 서버 계산값에 그대로 건다.

### 저장

테이블은 다섯이 남고(원장 넷 + outbox 하나), 이 이슈가 다시 만드는 네 표는 최종 어휘로 이름 짓는다. 같은 표를 [APP-547](https://linear.app/minswon/issue/APP-547) 에서 또 rename 하지 않기 위해서다. 저장은 JPA 엔티티(`Proposal`·`ProposalChange`·`ProposalCitation`·`TranscriptAnalysisRun`)와 Spring Data 로, 조회는 Querydsl 로 한다 — 이 레포의 다른 도메인과 같은 모양이다. 옛 패키지처럼 SQL 문자열을 두지 않는다.

이름 규칙 — 엔티티는 복수 명사, 관계는 뜻을 가진 명사(`proposal_citations`·`proposal_relations`), 변경 이력은 `<entity>_changes`, 엔티티 PK 는 `id`, FK 는 `<테이블 단수>_id`, 출처는 `origin_*`, 관계의 출발점은 `source_*`, 구간은 `start_`·`end_`, 시각은 `*_at`, 전사 좌표는 `*_sequence`. 저장 원칙은 셋 — 같은 값은 한 곳에만, 다른 컬럼에서 계산되는 값은 저장하지 않는다, 바뀌지 않는 값은 복사해도 되지만 바뀌는 값은 복사하지 않는다. 엔티티 표는 이 레포의 다른 표처럼 TSID `id` 를 PK 로 두고 자연키는 UNIQUE 로 걸며 `created_at`·`updated_at` 을 갖는다(`AuditableEntity`) — 구현하면서 "다른 표에 따른다"로 정했다. TSID 는 `VARCHAR(13)` 이다.

**`transcript_analysis_runs`** — apply 요청 한 건의 종점. 옛 `context_classification_runs`. 9 컬럼(아래 + `updated_at`).

| 컬럼 | null | 뜻 |
|---|---|---|
| `id` TSID | ✕ | PK. 계약의 runKey — ai 가 시도마다 발급한 값을 그대로 쓴다 |
| `note_id` TSID | ✕ | FK notes CASCADE |
| `start_sequence` · `end_sequence` | ✕ | 이 run 이 판정한 전사 구간. 요청값을 시작 시점에 넣어 거절된 run 도 구간을 남긴다. 구간이 없던 옛 run(거절·중단·전부 drop)은 V43 이 지운다 |
| `drop_reasons` TEXT[] | ✕ | 요청의 `drops` 그대로. 기본 `{}` |
| `rejection_reason` | ○ | 거절이면 사유 식별자 (APP-507) |
| `created_at` · `completed_at` | ✕ · ○ | 도착과 종료. 적용이든 거절이든 끝나면 `completed_at` |

status·applied 수·포화 플래그·drop 수는 저장하지 않는다. status 는 `completed_at`·`rejection_reason`·변경 수·drop 수의 CASE 이고, 포화는 `변경 수 + array_length(drop_reasons) = 7` 과 `의미 단위 = 7 OR 'SEMANTIC_UNIT_LIMIT' = ANY(drop_reasons)` 다. 이 계산은 조회 DAO 한 곳(또는 뷰 하나)에 두고 뷰어·run 응답·배치 outbox 가 같이 쓴다.

**`proposal_changes`** — 판정 하나 = 명제에 일어난 변경 하나. 옛 `context_operation_events`. 9 컬럼(아래 + `updated_at`).

| 컬럼 | null | 뜻 |
|---|---|---|
| `id` BIGINT | ✕ | PK. DEFAULT nextval. 변경 id 이자 피드 커서. ai 내부 피드에만 나가므로 TSID 규칙 밖이다 |
| `note_id` TSID | ✕ | FK notes CASCADE. runs 의 사본 — 피드 조회 `(note_id, id)` 인덱스를 위해 |
| `run_id` TSID | ✕ | FK transcript_analysis_runs CASCADE |
| `operation` | ✕ | CREATE · AMEND · CORRECT · RETRACT · RESOLVE · REAFFIRM. 변경의 종류. 연산 이름은 여기 한 곳에만 |
| `source_proposal_id` TSID | ○ | 변경 전 명제. CREATE 는 null |
| `source_revision` | ○ | 변경 전 판. 요청의 `expectedTargetRevision` |
| `metadata` JSONB | ✕ | 요청 `deltas[].metadata`. 기본 `{}`. 서버는 해석하지 않는다 |
| `created_at` | ✕ | |

`output_ordinal` 은 저장하지 않는다. 같은 run 의 변경은 요청 `deltas` 순서대로 insert 되어 `id` 가 그 순서다. 변경의 결과는 컬럼이 아니라 "이 변경을 `origin_change_id` 로 단 proposals 행들"이다 — CREATE 는 첫 판 하나, AMEND·CORRECT 는 다음 판 하나, RETRACT 는 닫힌 판 하나, RESOLVE 는 닫힌 판 하나와 첫 판 1~3개, REAFFIRM 은 도착 판 없이 proposal_citations 행만. 이 표가 따로 있어야 하는 이유는 REAFFIRM 이다 — 판을 만들지 않는 판정이 피드에서 사라지면 안 된다.

**`proposals`** — 명제의 매 판. 옛 `context_candidates` 를 지우고 `context_candidate_revisions` 를 이 이름으로 바꾼다. 12 컬럼(아래 + `id`·`updated_at`).

| 컬럼 | null | 뜻 |
|---|---|---|
| `id` TSID | ✕ | PK. 옛 revision 행의 id 그대로. 밖에 나가지 않는다 |
| `proposal_id` TSID | ✕ | 명제의 외부 id(계약의 proposalId). 첫 판에서 발급. `(proposal_id, revision)` UNIQUE |
| `revision` BIGINT | ✕ | 1 부터. `(proposal_id, revision)` 이 곧 낙관적 잠금 |
| `origin_change_id` BIGINT | ✕ | FK proposal_changes CASCADE. 이 판을 만든 변경 |
| `kind` | ✕ | 바뀌지 않아 판마다 복사 |
| `status` · `close_reason` | ✕ · ○ | OPEN · CLOSED / RETRACTED · RESOLVED. 지금의 CHECK 조합 셋 유지 |
| `content` | ✕ | 이 판의 문장. NFC |
| `origin_sequence` | ✕ | 명제가 태어난 전사 줄. 바뀌지 않아 판마다 복사 |
| `metadata` JSONB | ✕ | 요청 `deltas[].proposalMetadata`. 기본 `{}` |
| `created_at` | ✕ | |

UPDATE 가 없는 표다. 고치면 다음 판을 INSERT 하고, `expectedTargetRevision + 1` 이 이미 있으면 UNIQUE 가 막는다 — 핸들러가 head 와 대조해 422 를 내고 제약은 마지막 방어다. head 는 "더 높은 판이 없는 행"(`NOT EXISTS`)을 `proposal_changes` 로 note 에 묶어 고른다(`ProposalQueryDao.findHeads`). 응답 필드는 전부 계산한다 — `revisionSource` 는 변경의 run 유무, `operation` 은 변경, `lastEvidenceSequence` 는 이 판 이하 proposal_citations 의 max(segments.sequence) (REAFFIRM 이 올리는 값이라 저장하면 UPDATE 가 생긴다), `aiSemanticRevisionCount` 는 `revision − 1`, `resolvesProposalId` 는 첫 판이고 변경이 RESOLVE 면 `source_proposal_id`.

**`proposal_citations`** — 명제가 전사 줄을 인용한 것(근거). 옛 `context_candidate_evidence`. 9 컬럼(아래 + `id`·`updated_at`).

| 컬럼 | null | 뜻 |
|---|---|---|
| `id` TSID | ✕ | PK. 옛 evidence 행의 id 그대로 |
| `proposal_id` · `revision` | ✕ | FK (proposal_id, revision) → proposals CASCADE. `(proposal_id, revision, transcript_segment_id, role)` UNIQUE |
| `transcript_segment_id` TSID | ✕ | FK transcript_segments CASCADE — 안 걸면 후보가 생긴 회의를 못 지운다 |
| `role` | ✕ | SUPPORTS · REFUTES · CONDITIONS · RETRACTS · REFERENCES |
| `origin_change_id` BIGINT | ✕ | FK proposal_changes CASCADE. 이 근거를 더한 변경. 판을 만든 변경과 다를 수 있다(REAFFIRM) |
| `metadata` JSONB | ✕ | 요청 `citations[].metadata`. 기본 `{}` |
| `created_at` | ✕ | |

UNIQUE 가 곧 유일성이고 재시도·REAFFIRM 의 같은 근거는 있으면 넣지 않는다(노트 락 아래라 exists 검사로 충분하다). 피드의 addedCitations 는 `(origin_change_id)` 인덱스로 좁힌다.

**`context_outbox_events`** — "아직 안 보냈다"는 표시만 남긴다. 컬럼은 `id`·`note_id`·`run_id`·`change_id`(nullable, run 이 끝났다는 행은 null)·`published_at`·`failed_at`·`failure_code`·`created_at`·`updated_at` 이다. payload·type·event_version 은 지우고, batch outbox 표는 `change_id` 가 null 인 행으로 이 표에 합쳐 지운다. 릴레이는 `change_id` 로 원장을 읽어 그 변경이 만든 판(변경 시점까지의 인용만)을 `ProposalChanged` 로, run 행은 구간을 `TranscriptAnalysisRunApplied` 로 투영한다. 옛 격리 행(`failed_at`)은 다시 보내지 않도록 남겨 두고 새로 쓰지는 않는다 — 투영이 실패하면 tick 이 실패하고 다음 tick 에 다시 시도한다. 인스턴스 간 직렬화는 `PostgresAdvisoryRelayLease` 한 클래스에 있는 advisory lock 이고, 미발행 행 집기는 Hibernate 의 `SKIP LOCKED` 힌트다. 처음에는 payload 제거와 표 병합을 [APP-546](https://linear.app/minswon/issue/APP-546) 에 두려 했으나 옛 payload 조립을 새 표에 맞춰 다시 쓰는 것이 곧 버릴 코드라 여기서 했다. 546 에 남는 것은 커밋 직후 발행과 표 제거다.

**지우는 테이블.** 옛 `context_candidates`, `context_candidate_anchors`, `context_operation_revision_links`, `context_run_drops`, `context_resolutions`, `context_resolution_results`, `context_classification_batch_outbox_events`(병합). 이름이 바뀌는 표는 넷(runs·events·revisions·evidence).

**마이그레이션 순서**는 plan 이 정한다. 원칙은 "옛 candidates 삭제 → 네 표 rename → proposal_changes 재구성(id PK, source 채우기) → proposals·proposal_citations 의 FK 를 origin_change_id 로 → 컬럼 rename·삭제 → 나머지 테이블 삭제"이고, 지우는 값은 어떤 소비자도 읽지 않아 백필 없이 버린다. 옛 행의 `origin_change_id` 는 `(run_id, output_ordinal)` 로 proposal_changes 를 찾아 채운다.

| | 전 | 후 |
|---|---|---|
| 테이블 | 12 | 5 (APP-546 뒤 4) |
| 컬럼 | 129 | 39 + outbox 9 (metadata 셋 포함) |
| 내부 전용 TSID | 8 | 2 (`proposals.id`·`proposal_citations.id`, 다른 표와 같은 모양을 위해) + outbox `id` |
| UPDATE 가 나가는 표 | 3 | 2 (runs 완료·거절, outbox 발행) |

저장 단계가 줄 맵을 다시 보던 검사(`STORE_` 접두어의 줄·source·anchor 사유)는 볼 대상이 없어져 사라진다. 모르는 세그먼트는 FK 가 막는다.

### ai 가 지키는 것

이 설계는 검증 일부를 heymoa-ai 로 넘긴다. 서버 spec 이 그 경계를 적어 두고 ai 후속 이슈(APP-538 에 예약, 이 이슈가 내려온 뒤 발행)가 같은 문장을 가리킨다.

- 줄 번호 ↔ segmentId 변환과 후보 지역 번호 ↔ candidateId 변환은 ai 의 렌더 전후 처리다. 렌더한 문자열이 세그먼트 원문과 같은지는 ai 가 후처리 시점에 스스로 단언한다. 서버는 더 이상 대조하지 않는다.
- 번호 공간을 구간별로 갈라, 배치 밖 줄을 `SUPPORTS` 류로 가리키는 것이 출력 문법에서 불가능해야 한다. 서버 검증은 사후 거절이라 걸리면 delta 가 죽고, 그 경로가 과거 드롭 최다였다.
- ai 사본(`transcript_units`)은 지금 세그먼트 단위 본문을 들고 있지 않고 배치를 개행으로 이은 덩어리만 있다. 되쪼개기는 "본문에 개행이 없다"는 아무도 강제하지 않는 가정 위에 선다. 그래서 ai 는 배치를 기록하는 시점에 세그먼트 단위 본문(`id`·`sequence`·`text`)을 함께 남기고, 인출한 옛 발화는 그 기록에서 렌더한다. 서버에 세그먼트를 id 로 당기는 API 는 만들지 않는다.
- runKey 는 시도마다 새로 발급되고, 본문이 만들어진 뒤의 재전송은 저장한 바이트를 그대로 보낸다. 본문을 만들기 전에 실패한 시도의 재시도는 서버에 닿은 적이 없어 충돌 대상이 없다. 이 셋이 "같은 runKey 에 다른 본문은 오지 않는다"의 근거이고, 해시가 사라지면 이 근거는 코드가 아니라 ai 의 키 발급·재전송 테스트가 지킨다. ai 의 해시 계산·저장·비교는 없어진다.

### 배포 순서

서버가 먼저 나가고 ai 가 바로 따라온다. 새 서버는 옛 ai 의 요청(줄 맵과 `line` 기반 evidence)을 거절하고, 옛 서버는 새 ai 의 요청(`segmentId` 기반, 필수 필드 누락)을 거절한다. 두 배포 사이에는 실시간 분류 apply 가 전부 거절되지만 전사 저장과 회의 진행에는 영향이 없다(PRD "AI 실패가 전사 저장·회의 진행·종료를 막지 않는다").

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| 명제 → 명제 표를 `proposal_proposal_links` 로 부른다 | 같은 엔티티 위의 자기 관계라 `<from>_<to>_links` 가 억지고, 행의 본질은 관계보다 "한 번의 변경"이다. CREATE·REAFFIRM 까지 `changes` 한 단어가 덮는다 |
| `RenderedLine.source` 에 세 번째 값(`RECALL`)을 더해 창 밖 발화를 싣는다 | 줄 맵 층을 그대로 두고 값 하나와 검증 분기, 스냅샷 로더의 추가 조회, enum 계약 테스트, ai 의 라벨링을 더하는 것이다. 줄 맵이 원장 불변식이 아니라는 것을 확인한 뒤에는 층 위에 값을 얹을 이유가 없었다 |
| `WINDOW` 의 뜻을 "배치 앞의 아무 줄"로 넓히고 창 꼬리 일치 검사를 지운다 | enum 은 안 바뀌지만 줄 맵과 해시·offset 검증이 남는다. 없앨 수 있는 층을 절반만 없앤다 |
| evidence 에 `segmentId` 와 함께 `renderedTextHash` 한 필드를 남겨 서버가 sha256 한 번을 비교한다 | 이 검사가 잡는 갈림은 "확정 뒤 세그먼트 본문이 서버와 ai 사이에서 달라지는 것"인데 서버 본문은 불변이라 서버 쪽에서는 그 갈림이 생기지 않는다. 남는 경우는 ai 사본이 원본과 어긋난 것이고 그건 ai 사본 파이프라인이 지킬 자리다 |
| 파생 필드 다섯 개는 그대로 두고 줄 맵만 뺀다 | 같은 PR 에서 계약을 여는데 본문에서 계산되는 값을 요청에 남길 이유가 없다. 처음에는 다음 프로젝트로 미루기로 했다가 계약을 어차피 열게 되면서 같이 뺀다 |
| `shortlist` 와 버전·시각 필드는 두고 줄 맵과 파생 필드만 뺀다 | shortlist 는 줄 맵과 같은 구조(ai 의 지역 번호 매핑을 서버가 되짚음)이고 버전·시각은 저장조차 안 된다. 같은 이유로 같은 PR 에서 뺀다 |
| 버전 셋을 run 행에 저장해 남긴다 | 지금 읽는 소비자가 없다. 필요해지면 ai 의 Langfuse trace 가 runKey 로 이미 갖고 있어 서버가 한 벌 더 들 이유가 없다 |
| `contextAnchors` 를 남기고 `REFERENCES` 와의 구분을 유지한다 | 구분을 읽는 소비자가 없고 ai 는 이미 빈 배열만 보낸다. 저장·outbox·검증·`lastEvidenceSequence` 예외까지 anchor 만을 위한 코드가 한 축인데 아무도 안 쓴다 |
| 본문 해시를 원문 바이트의 sha256 으로 바꿔 남긴다 | JCS 는 빠지지만 해시가 지키는 "같은 runKey 다른 본문"이 TSID runKey 아래서는 생길 수 없다. 생길 수 없는 사고를 위해 컬럼·응답 필드·409 경로를 든다 |
| `snapshotKey` 를 재료만 줄여(본문 제외) 남긴다 | 두 번째 쓰기 주체가 없는 동안 잡을 것이 없다. PRO-34 의 사람 검토가 후보를 쓰기 시작하는 시점에 그 이슈가 다시 넣는다 |
| outbox 릴레이의 재검증을 남긴다 | 쓴 쪽과 읽는 쪽이 같은 서버다. 자기 버그를 잡으려고 영구 격리 경로와 "두 검증기가 같은 기준"이라는 결합을 든다 |
| revision 을 없애고 candidates 한 행에 `revised`·`revised_by` 만 둔다 | 현재 상태만 남고 이력이 사라진다. PRD 가 실시간 결과와 회의 후 재분류를 별도 revision 으로 보존하고 그 차이를 남기라 하며, PRO-34 가 revision 을 입력으로 받는다 |
| candidates 를 "현재 revision 포인터" 5 컬럼으로 줄여 남긴다 | 포인터가 주는 것은 `MAX(revision_no)` 와 행 락뿐이다. 앞은 조회 하나이고 뒤는 note 락과 unique 제약이 대신한다 |
| 후보 단위 불변값(note_id·kind·created_sequence)을 첫 판에만 두고 나머지 판은 비운다 | 저장은 줄지만 head 를 읽는 모든 쿼리가 첫 판을 한 번 더 JOIN 해야 한다. 바뀌지 않는 값의 복사는 낡을 수 없어 비용이 없다 |
| `origin`·`actor_*` 를 PRO-34 를 위해 미리 남긴다 | 지금은 AI 상수다. 사람 편집 경로가 생기는 이슈가 필요한 컬럼을 그때 더하는 것이 상수를 저장해 두는 것보다 싸다 |
| `outputOrdinal`·`resultOrdinal` 을 두어 ai 가 순서를 선언하게 한다 | 배열이 이미 순서다. 선언을 받으면 "연속인가"를 검사해야 하고 어긋날 길만 하나 더 생긴다. 버린 delta 의 위치는 읽는 곳이 없다 |
| run·판·근거에 내부 TSID `id` 를 둔다 | 외부에 나가는 식별자는 runKey·proposal_id(계약의 candidateId)·segment_id 뿐이고 셋은 이미 있다. 내부 id 는 자연키(run 의 id = runKey, (proposal_id, revision), 네 컬럼 근거 키)가 대신하고 FK 가 뜻을 그대로 드러낸다 |
| run 의 status·포화 플래그·applied 수를 컬럼으로 둔다 | 전부 completed_at·rejection_reason·drop_reasons·간선 수에서 CASE 로 나온다. 저장하면 세 곳(뷰어·응답·outbox)이 같은 값을 따로 계산해 둔 것과 같아진다 |
| `last_evidence_sequence` 를 판에 저장한다 | REAFFIRM 이 올리는 값이라 저장하면 candidates 에 UPDATE 가 남는다. evidence·segments JOIN 으로 읽는다 |
| metadata 없이 두고 필요한 값(프롬프트 버전 등)이 생길 때 컬럼을 더한다 | 그 값은 전부 ai 가 정하는 것이라 컬럼마다 계약·마이그레이션이 한 번씩 든다. JSONB 하나면 서버가 해석하지 않는 채로 받고, 분석은 `->>` 로 한다 |
| 옛 ai 요청도 받도록 서버가 두 모양을 한동안 다 받는다 | 옛 모양의 evidence 는 `line` 만 있어 서버가 `segmentId` 로 바꾸려면 줄 맵을 계속 받아야 한다. 없애려는 층을 호환을 위해 남기는 것이라 하지 않는다. 대신 배포를 붙여서 한다 |

## 범위 밖

- ai 쪽 렌더·전후 처리·번호 공간 분리·세그먼트 단위 본문 기록·해시 제거. ai 후속 이슈가 받는다.
- `AMEND` 시 이전 `SUPPORTS` 이월. APP-542 가 받는다. 그 이슈가 옮기는 행에도 이번에 지운 컬럼이 없어야 하므로 이 이슈가 먼저다.
- 모델에게 후보의 원래 발화를 보여주는 렌더. APP-538 이 받고 계약과 무관하다.
- `REFERENCES` 개수 상한과 operation 별 role 규칙의 변경. APP-452 표 그대로다.
- 사람 편집 경로와 그때 필요한 actor 컬럼, 낡음 감지. PRO-34 가 받는다.
- operation 별 role 규칙 검증의 AI 이관. [APP-547](https://linear.app/minswon/issue/APP-547). 계약과 서버 이름은 이 이슈가 끝낸다.
- 명제 ↔ 명제 의미 관계 표 `proposal_relations`(`source_proposal_id`·`target_proposal_id`·`type`·`origin_change_id`·`metadata`, RESOLVES 가 첫 type, 회의 후 분석이 다른 type 을 더함). 마감(2026-09-05) 안에 543 을 더 키우지 않기로 했다. `resolvesProposalId` 는 이번엔 변경 표에서 계산하고, 그 표가 생길 때 거기서 읽는다. 별도 이슈로 낸다.
- outbox 테이블 제거와 커밋 직후 발행. [APP-546](https://linear.app/minswon/issue/APP-546). payload 제거와 batch outbox 병합은 이 이슈가 했다(§저장).
- 스냅샷 창 상한(`context-classification.snapshot.*`)·metadata 크기·릴레이 배치 크기의 값 자체. 설정으로 뺐고 값은 `application.yml` 이 정본이다.
- 뷰어 public 응답, 후보 operation 피드, asyncapi 노트 토픽. 바뀌는 것이 없다.
- APP-452 spec 의 `renderedLineMap` 절, `contextAnchors` 열, `CONTEXT_EVIDENCE_LINK`·`CONTEXT_ANCHOR_LINK` 서술과 APP-453 spec 의 payloadHash·snapshotKey 서술은 이 spec 이 대체한다. 그 문서의 정정은 `finalizing-an-issue` 가 docs 동기화에서 처리한다.

## 실패와 되돌리기

**감지.** 거절은 지금처럼 422 `CONTEXT_APPLY_INVALID` 로 나가고 사유가 `transcript_analysis_runs.rejection_reason` 과 WARN 로그에 남는다(APP-507). 배포 뒤 볼 것은 두 가지다 — 새 사유("세그먼트가 이 note 에 없다", "근거 sequence 가 배치 밖")가 정상 흐름에서 나오는지, 그리고 두 배포 사이의 거절이 ai 배포 뒤 멈추는지.

**두 배포 사이.** 서버와 ai 가 서로의 요청을 거절하는 구간이 있다. 길이는 두 배포의 간격이고 그동안 실시간 분류가 멈춘다. 전사와 회의는 영향이 없고, ai 는 다음 cycle 에 새 스냅샷으로 다시 시도하므로 밀린 배치가 유실되지는 않는다. 이 구간을 받아들이기로 했다 — 호환 계층을 두면 없애려는 줄 맵을 남겨야 한다.

**같은 runKey 의 다른 본문.** 해시가 없어지므로 같은 runKey 로 다른 본문이 오면 첫 결과가 그대로 돌아간다. runKey 는 ai 가 주기마다 새 TSID 로 만들어 이 경우가 생기려면 ai 의 키 생성이 깨져야 한다. 그 사고는 이 계약이 아니라 ai 의 키 생성 테스트가 지킨다.

**outbox 의 옛 행.** 배포 시점에 아직 릴레이되지 않은 outbox 행은 V43 이 `change_id` 를 채워 두므로 새 릴레이가 원장에서 투영해 내보낸다. payload 는 읽지 않는다. 옛 격리 행(`failed_at`)은 그대로 두어 다시 보내지 않는다.

**릴레이 검증 제거.** 서버 자신의 저장 버그로 깨진 이벤트가 그대로 web 에 나갈 수 있다. 그 버그는 apply 검증과 저장 테스트가 잡는 자리이고, 릴레이에서 한 번 더 잡아 격리하는 것보다 나가는 편이 더 빨리 드러난다. 투영이 예외를 던지면 격리하지 않고 tick 이 실패한 채 ERROR 로그를 남기고 다음 tick 에 다시 시도한다.

**되돌릴 수 없는 것.** 컬럼 삭제, 테이블 삭제·병합, 그리고 구간 없는 옛 run(거절·중단·전부 drop)과 근거를 못 넣은 빈 REAFFIRM 행의 삭제다. 지운 값은 어떤 소비자도 읽지 않고 거절 이력은 남길 값이 아니라고 정해 버린다. 마이그레이션 SQL 주석에 그렇게 적는다. 코드를 되돌리면 옛 apply 는 다시 받지만 지운 컬럼과 테이블은 돌아오지 않으므로, 되돌리기는 마이그레이션 전에만 온전하다. 이름 변경과 FK 재지정은 값을 잃지 않아 되돌릴 수 있다. V43 은 V1~V42 위에 합성 데이터(적용·거절·중단 run, 여섯 연산, 옛 outbox)를 넣고 돌려 backfill 경로를 확인했고, 프로덕션 표에 일부 데이터가 있으므로 배포 전에 사본에서 한 번 돌려 보는 것이 남아 있다.

**두 번째 쓰기 주체.** `snapshotKey` 가 없어지므로 ai 가 스냅샷을 읽은 뒤 apply 까지 사이에 다른 주체가 후보를 만들거나 닫아도 서버가 알아채지 못한다. CREATE 는 대상이 없어 CAS 밖이라, 그런 주체가 있으면 낡은 스냅샷의 CREATE 가 중복 후보를 만든다. v1 에는 그런 주체가 없다 — public 엔드포인트는 전부 GET 이고 APP-539 가 "사람이 후보를 직접 철회하는 경로는 만들지 않는다"고 못박았다. PRO-34 가 사람 검토로 후보를 쓰기 시작할 때 그 이슈가 낡음 감지를 다시 넣는다. 그때까지 대상 후보의 낡음은 `expectedTargetRevision` CAS 가 잡는다.

## 열린 질문

- [ ] 없습니다

## 성공 기준

- [ ] 배치보다 앞선 sequence 의 세그먼트를 `REFERENCES` 로 가리킨 apply 가 적용되고, 그 링크가 `context-candidate-operations` 피드에 `segmentId`·`sequence`·`role` 로 돌아온다.
- [ ] 배치 밖 세그먼트를 `SUPPORTS` 로 가리키거나 다른 note 의 세그먼트를 가리킨 apply 는 거절되고 사유가 run 행에 남는다.
- [ ] 최상위가 `fromSequence`·`toSequence`·`deltas`·`drops` 뿐이고 delta·result·drop 에 ordinal 이 없는 요청이 적용되며, 같은 run 의 관계가 `deltas` 순서대로 id 를 받으며 run 응답의 포화 플래그가 deltas·drops 에서 계산한 값과 같다.
- [ ] 같은 runKey 로 재전송하면 본문과 무관하게 첫 결과가 돌아온다. 거절된 run 의 재전송은 같은 사유의 422 다.
- [ ] 스냅샷 응답에 `snapshotKey` 와 `candidates[].ordinal` 이 없고, run 응답에 `payloadHash`·`conflictingPayloadHash` 가 없다.
- [ ] apply 가 세그먼트 본문을 읽지 않는다 — apply 경로의 조회에 `text` 열이 없다.
- [ ] `ExposedEnumContractTest` 에 `ContextLineSource`·`ContextShortlistChannel` 항목이 없고, `ContextApplyRejectReason` 에 줄·순서·해시·offset·파생 필드·shortlist·버전·시각·anchor·낡음을 말하는 값이 없다.
- [ ] 빌드 의존성에서 JCS canonicalizer 와 jtokkit 이 빠진다.
- [ ] 마이그레이션 뒤 테이블이 `context_candidates`·`proposal_citations`·`proposal_changes`·`transcript_analysis_runs`·`context_outbox_events`·`context_classification_batch_outbox_events` 여섯이고, 뷰어 public 응답·피드·asyncapi 메시지·스냅샷 응답의 필드가 마이그레이션 전과 같다.
- [ ] `context_candidates` 와 `proposal_citations` 에 UPDATE 문이 없다.
- [ ] 같은 후보에 `expectedTargetRevision` 이 낡은 delta 를 넣으면 거절되고, 같은 (proposal_id, revision) 을 두 번 insert 하는 경로가 없다.
- [ ] `./gradlew clean openapi3` 결과가 docs `contracts/specs/openapi3-server.yml` 에 옮겨져 apply 요청·응답과 스냅샷 응답의 스키마가 이 spec 과 같다.
- [ ] 옛 모양의 outbox 행이 새 릴레이에서 격리되지 않고 소비된다.
