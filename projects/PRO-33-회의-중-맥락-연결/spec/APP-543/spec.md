# apply 계약 축소 — renderedLineMap 제거와 evidence·anchor 의 segmentId 직접 참조

> 끝나면 heymoa-ai 는 모델에게 무엇을 어떻게 보여줬든 근거를 segmentId 로만 보내고, 서버는 그 세그먼트가 이 note 의 것이고 배치 안인지 밖인지만 본다. 인출한 옛 발화도 같은 길로 근거가 되어 실시간 뷰어의 전사 → 맥락 연결이 창 밖 발화에서도 이어진다.

- 이슈: [APP-543](https://linear.app/minswon/issue/APP-543) — related [APP-538](https://linear.app/minswon/issue/APP-538) · [APP-542](https://linear.app/minswon/issue/APP-542)
- 프로젝트: [PRO-33 실시간 회의 맥락 분류](../../prd.md)
- 영향받는 서비스: heymoa-server · heymoa-ai
- 계약 변경: `contracts/specs/openapi3-server.yml` 의 `PUT /internal/v1/notes/{noteId}/classification-runs/{runKey}` 요청 본문, `GET /internal/v1/notes/{noteId}/context-candidate-operations` 응답의 evidence·anchor 링크
- 근거 계약·ADR: [ADR-0001](../../../../adr/0001-tsid-external-id.md) · [ADR-0006](../../../../adr/0006-db-row-as-queue.md) · [APP-452 spec](../APP-452/spec.md) 의 operation 별 evidence role 표 · [APP-453 spec](../APP-453/spec.md) 의 멱등 apply 와 snapshotKey
- 읽은 문서: docs `origin/main @ 4317be0`

## 문제

실시간 뷰어와 맥락 연결은 후보의 근거 링크(`context_candidate_evidence.segment_id`)로 전사 세그먼트와 맥락 후보를 잇는다. 지금 모델이 근거로 가리킬 수 있는 줄은 apply 요청의 `renderedLineMap` 에 실린 것뿐이고, 그 표는 서버가 스냅샷의 창(`WINDOW`)과 배치(`BATCH`)와 정확히 같은지 대조한다. 선별(shortlist)이 인출해 온 기존 후보의 원래 발화는 그 두 구간 밖에 있어 표에 실을 수 없고, 그 발화를 새 판정의 근거로 남길 길이 없다. 전사 → 맥락 연결이 거기서 끊긴다.

원래 문제는 APP-538 이 잰 것이다 — 정정을 일으킨 발화 60건 중 42건이 대상 후보의 다듬은 내용보다 그 후보의 원래 근거 원문과 더 닮아 있었다. 모델이 원문을 보고 그것을 근거로 가리킬 수 있어야 한다.

줄 맵이 서버에서 하는 일을 코드로 확인했다.

- 줄 번호는 모델이 프롬프트를 읽고 답할 때만 쓰인다. 원장은 `segment_id` 로 저장하고 피드도 `segmentId` 로 돌려준다. 줄 번호·source·offset·해시는 저장은 되지만 heymoa-web·asyncapi 노트 토픽·outbox 어디서도 읽히지 않는다.
- 서버의 줄 맵 검증(`ContextApplyValidator.validateLines`)이 지키는 것은 "ai 가 렌더한 글자와 줄 번호 → segmentId 매핑이 DB 세그먼트와 같다"이다. 이는 ai 렌더와 후처리의 정확성 검사이지 원장 불변식이 아니다.
- 확정 세그먼트의 본문은 서버에서 바뀌지 않는다. `TranscriptSegment.text` 는 생성 시 정규화되는 불변 프로퍼티이고 런타임 갱신 경로가 없다. 화자 재지정은 `speakerLabel` 만 덮는다. 따라서 해시 교차 검증이 잡을 "서버와 ai 사이의 본문 갈림"은 서버 쪽에서 생기지 않는다.
- ai 가 본문과 함께 보내는 `rawDeltaCount`·`semanticUnitCount`·`partialInvalid`·`rawDeltaSaturated`·`semanticUnitSaturated` 는 전부 deltas·drops 에서 계산된다. 서버는 그 값이 본문과 맞는지 검증만 하고, 포화 플래그 둘을 run 행에 저장해 뷰어 응답과 outbox 로 낸다.
- `shortlist` 는 ai 가 모델에게 보여준 후보 목록이다. 모델은 후보를 그 안의 지역 번호(ordinal)로 가리키고 ai 가 candidateId 로 되돌린다. 서버는 그 목록으로 "대상이 모델이 본 후보인가"를 다시 검사할 뿐 저장하지 않으며, `channel` 과 `shortlistVersion` 은 검증 밖 어디서도 읽히지 않는다. 줄 맵과 같은 구조 — ai 자신의 번호 → 식별자 매핑을 서버가 되짚는 것이다. 대상 후보의 원장 불변식(스냅샷 head 에 있는가, revision 이 그대로인가, OPEN 인가)은 shortlist 없이 지켜진다.
- `modelVersion`·`promptVersion`·`tokenizerVersion` 은 비어 있지 않은지만 보고 저장하지 않는다. `runStartedAt`·`runCompletedAt` 은 형식만 보고 저장하지 않는다. `drops[].rawDelta` 는 필수이지만 읽지 않는다. 셋 다 run 행(`context_classification_runs`)에 자리가 없다.
- `contextFromSequence` 가 빠진 요청을 옛 ai 로 보고 서버가 창 범위를 추정하는 분기가 남아 있다. ai 는 스냅샷을 받을 때 이 값을 이미 계산해 두므로 apply 에 실을 수 있다.

이 판단의 결과로 apply 거절 사유 61개 중 줄 맵 관련 12개, 파생 필드 관련 4개, shortlist·버전·시각 관련 9개가 존재 이유를 잃는다. 개수는 `ContextApplyRejectReason` 이 정본이다.

## 설계

### 요청 계약

`ApplyRunRequest` 에서 `renderedLineMap` 을 없앤다. delta 의 evidence 항목과 `contextAnchors` 항목은 `line` 대신 `segmentId` 를 가리킨다. evidence 는 `segmentId` 와 `role` 둘이고 anchor 는 `segmentId` 하나다. RESOLVE 의 result 안 evidence·anchor 도 같다.

파생 필드 다섯 개를 요청에서 없앤다. 서버가 deltas·drops 에서 delta 수, 의미 단위 수, 부분 무효 여부, 포화 플래그 둘을 계산해 지금과 같은 자리(run 행, 뷰어 응답, outbox)에 낸다. 계산 규칙은 지금 validator 가 대조하던 식 그대로이고 `ApplyContextClassificationRunHandler` 가 소유한다.

서버가 저장하지도 판정에 쓰지도 않는 필드를 함께 없앤다 — `shortlist`·`shortlistVersion`, `modelVersion`·`promptVersion`·`tokenizerVersion`, `runStartedAt`·`runCompletedAt`, `drops[].rawDelta`. `drops` 는 `outputOrdinal` 과 `reason` 만 남는다. 모델·프롬프트 버전의 출처가 필요하면 ai 의 Langfuse trace 가 runKey 로 갖고 있고, 시각은 서버의 `created_at`·`applied_at` 이 갖는다.

`contextFromSequence` 는 필수 nullable 필드가 된다 — 창이 없을 때(`fromSequence` 가 1)만 null 이다. 빠진 요청을 옛 ai 로 보고 창 범위를 추정하던 분기(`LEGACY_CONTEXT_SEGMENTS` 와 그 지표)를 지운다.

남는 것은 그대로다 — `payloadHash`·`snapshotKey`·`runKey` 의 멱등과 정합성(APP-453), `fromSequence`·`toSequence`·`contextFromSequence` 의 스냅샷 재구성, 대상 revision CAS, `drops` 의 ordinal 과 사유, operation 별 evidence role 규칙과 개수 상한(APP-452 표).

### 서버 검증

줄 맵 검증이 세그먼트 검증으로 바뀐다. 요청에 나온 모든 `segmentId` 를 note 범위에서 한 번에 조회해 sequence 를 얻고, 다음만 본다.

| 무엇 | 규칙 |
|---|---|
| 모든 evidence·anchor | 이 note 의 세그먼트여야 한다. 없으면 거절 |
| `SUPPORTS`·`REFUTES`·`CONDITIONS`·`RETRACTS` | sequence 가 `[fromSequence, toSequence]` 안이어야 한다 — "이 revision 의 판정 근거는 이 run 이 실제 분석한 배치에서 나왔다" 는 불변식은 그대로다 |
| `REFERENCES` | sequence 가 `toSequence` 이하면 된다. 배치 안이든 그 앞 어디든 좋다 |
| anchor | sequence 가 `fromSequence` 앞이어야 한다 |

`createdSequence` 와 `lastEvidenceSequence` 의 계산(APP-452)은 sequence 를 조회 결과에서 읽는 것만 다르고 규칙은 같다. anchor 는 여전히 `lastEvidenceSequence` 에 안 들어간다.

대상 후보 검사는 shortlist 대조 없이 스냅샷 head 대조만 남는다 — head 에 있는가, `expectedTargetRevision` 이 head 의 revision 과 같은가, OPEN 인가, 같은 run 안에서 대상이 겹치지 않는가.

거절 사유 식별자는 새 규칙에 맞춰 이름을 바꾸거나 지운다. 줄 번호·순서·해시·offset 을 말하는 사유, 파생 필드 불일치 사유, shortlist·버전·시각 형식 사유가 사라지고, "세그먼트가 이 note 에 없다"·"근거 sequence 가 배치 밖이다"·"anchor sequence 가 배치 앞이 아니다"가 남는다. 상한(delta 7·의미 단위 7)은 서버 계산값에 그대로 건다.

### 저장

`context_candidate_evidence` 와 `context_candidate_anchors` 에서 `line_no`·`line_source`·`start_offset`·`end_offset`·`rendered_text_hash` 컬럼을 지운다. 식별과 유일성은 이미 `(candidate_revision_id, segment_id[, evidence_role])` 이라 바뀌지 않는다. 저장 단계가 줄 맵을 다시 보던 검사(`STORE_` 접두어의 줄·source 사유)는 볼 대상이 없어져 함께 사라진다. 모르는 세그먼트는 FK 가 막는다.

### 피드와 outbox

`GET .../context-candidate-operations` 응답과 outbox 메시지의 evidence·anchor 링크에서 `source`·`line`·`startOffset`·`endOffset`·`renderedTextHash` 가 빠진다. 남는 것은 링크 id, 후보와 revision, `segmentId`, `sequence`, evidence 의 `role` 이다. outbox 를 읽는 `ContextOperationSnapshotValidator` 는 role 별 source 집합 검사를 지우고 개수·identity 중복 검사만 남긴다. 배치 범위 검사는 apply 에서 이미 끝난 뒤라 여기서 되풀이하지 않는다.

뷰어 응답(`ContextCandidateEvidenceResponse`)은 원래 offset·해시를 내지 않아 바뀌지 않는다. heymoa-web 미러는 `/internal/**` 를 제외하므로 web 코드 생성에 영향이 없다.

### ai 가 지키는 것

이 설계는 검증 일부를 heymoa-ai 로 넘긴다. 서버 spec 이 그 경계를 적어 두고 ai 후속 이슈(APP-538 에 예약, 이 이슈가 내려온 뒤 발행)가 같은 문장을 가리킨다.

- 줄 번호 ↔ segmentId 변환은 ai 의 렌더 전후 처리다. 렌더한 문자열이 세그먼트 원문과 같은지는 ai 가 후처리 시점에 스스로 단언한다. 서버는 더 이상 대조하지 않는다.
- 번호 공간을 구간별로 갈라, 배치 밖 줄을 `SUPPORTS` 류로 가리키는 것이 출력 문법에서 불가능해야 한다. 서버 검증은 사후 거절이라 걸리면 delta 가 죽고, 그 경로가 과거 드롭 최다였다.
- ai 사본(`transcript_units`)은 지금 세그먼트 단위 본문을 들고 있지 않고 배치를 개행으로 이은 덩어리만 있다. 되쪼개기는 "본문에 개행이 없다"는 아무도 강제하지 않는 가정 위에 선다. 그래서 ai 는 배치를 기록하는 시점에 세그먼트 단위 본문(`id`·`sequence`·`text`)을 함께 남기고, 인출한 옛 발화는 그 기록에서 렌더한다. 서버에 세그먼트를 id 로 당기는 API 는 만들지 않는다.

### 배포 순서

서버가 먼저 나가고 ai 가 바로 따라온다. 새 서버는 옛 ai 의 요청(줄 맵과 `line` 기반 evidence)을 거절하고, 옛 서버는 새 ai 의 요청(`segmentId` 기반)을 거절한다. 두 배포 사이에는 실시간 분류 apply 가 전부 거절되지만 전사 저장과 회의 진행에는 영향이 없다(PRD "AI 실패가 전사 저장·회의 진행·종료를 막지 않는다").

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| `RenderedLine.source` 에 세 번째 값(`RECALL`)을 더해 창 밖 발화를 싣는다 | 줄 맵 층을 그대로 두고 값 하나와 검증 분기, 스냅샷 로더의 추가 조회, enum 계약 테스트, ai 의 라벨링을 더하는 것이다. 줄 맵이 원장 불변식이 아니라는 것을 확인한 뒤에는 층 위에 값을 얹을 이유가 없었다 |
| `WINDOW` 의 뜻을 "배치 앞의 아무 줄"로 넓히고 창 꼬리 일치 검사를 지운다 | enum 은 안 바뀌지만 줄 맵과 해시·offset 검증이 남는다. 없앨 수 있는 층을 절반만 없앤다 |
| evidence 에 `segmentId` 와 함께 `renderedTextHash` 한 필드를 남겨 서버가 sha256 한 번을 비교한다 | 이 검사가 잡는 갈림은 "확정 뒤 세그먼트 본문이 서버와 ai 사이에서 달라지는 것"인데 서버 본문은 불변이라 서버 쪽에서는 그 갈림이 생기지 않는다. 남는 경우는 ai 사본이 원본과 어긋난 것이고 그건 ai 사본 파이프라인이 지킬 자리다. 필드 하나와 거절 사유 하나를 남길 이유가 없었다 |
| 파생 필드 다섯 개는 그대로 두고 줄 맵만 뺀다 | 같은 PR 에서 계약을 여는데 본문에서 계산되는 값을 요청에 남길 이유가 없다. 처음에는 다음 프로젝트로 미루기로 했다가 계약을 어차피 열게 되면서 같이 뺀다 |
| `shortlist` 와 버전·시각 필드는 두고 줄 맵과 파생 필드만 뺀다 | shortlist 는 줄 맵과 같은 구조(ai 의 지역 번호 매핑을 서버가 되짚음)이고 버전·시각은 저장조차 안 된다. 같은 이유로 같은 PR 에서 뺀다 |
| 버전 셋을 run 행에 저장해 남긴다 | 지금 읽는 소비자가 없다. 필요해지면 ai 의 Langfuse trace 가 runKey 로 이미 갖고 있어 서버가 한 벌 더 들 이유가 없다 |
| 옛 ai 요청도 받도록 서버가 두 모양을 한동안 다 받는다 | 옛 모양의 evidence 는 `line` 만 있어 서버가 `segmentId` 로 바꾸려면 줄 맵을 계속 받아야 한다. 없애려는 층을 호환을 위해 남기는 것이라 하지 않는다. 대신 배포를 붙여서 한다 |

## 범위 밖

- ai 쪽 렌더·전후 처리·번호 공간 분리·세그먼트 단위 본문 기록. ai 후속 이슈가 받는다.
- `AMEND` 시 이전 `SUPPORTS` 이월. APP-542 가 받는다. 그 이슈가 옮기는 행에도 이번에 지운 컬럼이 없어야 하므로 이 이슈가 먼저다.
- 모델에게 후보의 원래 발화를 보여주는 렌더. APP-538 이 받고 계약과 무관하다.
- `REFERENCES` 개수 상한과 operation 별 role 규칙의 변경. APP-452 표 그대로다.
- 뷰어 응답(public)과 asyncapi 노트 토픽. 바뀌는 것이 없다.
- APP-452 spec 의 `renderedLineMap` 절과 `CONTEXT_EVIDENCE_LINK`·`CONTEXT_ANCHOR_LINK` 의 줄·offset·해시 필드 서술은 이 spec 이 대체한다. 그 문서의 정정은 `finalizing-an-issue` 가 docs 동기화에서 처리한다.

## 실패와 되돌리기

**감지.** 거절은 지금처럼 422 `CONTEXT_APPLY_INVALID` 로 나가고 사유가 `context_classification_runs.rejection_reason` 과 WARN 로그에 남는다(APP-507). 배포 뒤 볼 것은 두 가지다 — 새 사유("세그먼트가 이 note 에 없다", "근거 sequence 가 배치 밖")가 정상 흐름에서 나오는지, 그리고 두 배포 사이의 거절이 ai 배포 뒤 멈추는지.

**두 배포 사이.** 서버와 ai 가 서로의 요청을 거절하는 구간이 있다. 길이는 두 배포의 간격이고 그동안 실시간 분류가 멈춘다. 전사와 회의는 영향이 없고, ai 는 다음 cycle 에 새 스냅샷으로 다시 시도하므로 밀린 배치가 유실되지는 않는다. 이 구간을 받아들이기로 했다 — 호환 계층을 두면 없애려는 줄 맵을 남겨야 한다.

**outbox 의 옛 행.** 배포 시점에 아직 릴레이되지 않은 outbox 행은 옛 모양(줄·source·offset·해시 필드 포함)이다. 읽는 쪽이 필드 집합을 정확히 맞추므로(`json.exact`) 새 코드가 옛 행을 영구 격리할 수 있다. 읽는 쪽은 옛 필드 집합도 받아 그 필드를 버린다. 릴레이가 끝나면 옛 행은 남지 않는다.

이것을 이번만의 예외로 두지 않는다. 저장된 JSON(outbox 메시지, run 행의 result, candidate id 목록)을 읽는 쪽은 자기가 쓰는 필드만 읽고 모르는 필드는 버린다. 그래야 이후 계약 어휘를 바꿀 때(후보·근거·run 의 이름을 바꾸는 논의가 있다) "새 이름으로 쓰고 한동안 둘 다 읽는다"로 끝나고, 옛 행이 격리되지 않는다. 이름 대응표나 별칭 층은 미리 만들지 않는다.

**되돌릴 수 없는 것.** 컬럼 삭제다. 지운 값은 어떤 소비자도 읽지 않아 버린다. 마이그레이션 SQL 주석에 그렇게 적는다. 코드를 되돌리면 옛 apply 는 다시 받지만 지운 컬럼은 돌아오지 않으므로, 되돌리기는 마이그레이션 전에만 온전하다.

## 열린 질문

- [ ] 없습니다

## 성공 기준

- [ ] 배치보다 앞선 sequence 의 세그먼트를 `REFERENCES` 로 가리킨 apply 가 적용되고, 그 링크가 `context-candidate-operations` 피드에 `segmentId`·`sequence`·`role` 로 돌아온다.
- [ ] 배치 밖 세그먼트를 `SUPPORTS` 로 가리키거나 다른 note 의 세그먼트를 가리킨 apply 는 거절되고 사유가 run 행에 남는다.
- [ ] 파생 필드 없는 요청이 적용되고 run 행의 포화 플래그가 deltas·drops 에서 계산한 값과 같다.
- [ ] shortlist·버전·시각·`rawDelta` 없는 요청이 적용되고, `contextFromSequence` 가 빠진 요청은 거절된다.
- [ ] `ExposedEnumContractTest` 에 `ContextLineSource`·`ContextShortlistChannel` 항목이 없고, `ContextApplyRejectReason` 에 줄·순서·해시·offset·파생 필드·shortlist·버전·시각을 말하는 값이 없다.
- [ ] `./gradlew clean openapi3` 결과가 docs `contracts/specs/openapi3-server.yml` 에 옮겨져 apply 요청과 피드 응답의 스키마가 이 spec 과 같다.
- [ ] 옛 모양의 outbox 행이 새 릴레이에서 격리되지 않고 소비된다.
