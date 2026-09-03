# 연산별 근거 role 규칙 검증의 AI 이관 — 서버 검증을 저장 불변식과 상한으로 줄이고 옛 어휘를 정리한다

> apply 검증에서 AI 의 분류 방식에 속하는 규칙(연산별 인용 role 조합, RESOLVE 결과의 kind, content 변경 여부)이 사라지고, 서버는 note 범위·배치 범위·대상 revision CAS·저장 불변식·개수와 크기 상한만 본다. 같은 규칙은 heymoa-ai 의 출력 검증이 소유한다. 서버 내부 타입 이름이 APP-543 의 용어 사전으로 통일되고, pro-45 의 마이그레이션 번호가 pro-44 와 겹치지 않게 밀린다.

- 이슈: [APP-547](https://linear.app/minswon/issue/APP-547) — 선행 [APP-543](https://linear.app/minswon/issue/APP-543) · [APP-546](https://linear.app/minswon/issue/APP-546) · [APP-549](https://linear.app/minswon/issue/APP-549), 관련 [APP-542](https://linear.app/minswon/issue/APP-542)
- 프로젝트: [PRO-45 실시간 맥락 역할 경계 정리](../../prd.md) — PRD 는 docs 브랜치 `docs/pro-45/realtime-context-boundary` 에 있고 아직 main 에 없다
- 영향받는 서비스: heymoa-server · heymoa-ai (출력 검증의 소유자가 된다. 코드 변경은 ai 이슈 몫)
- 계약 변경: `contracts/specs/openapi3-server.yml` 의 `TranscriptAnalysisRunResponse.rejectionReason` — enum 이 아니라 nullable 문자열이 되고 값 집합은 계약에서 빠진다. apply 요청의 인용·결과 설명 문구가 바뀐다. 경로·필드·메시지·테이블 이름은 그대로다
- 근거 계약·ADR: `contracts/specs/openapi3-server.yml` (heymoa-server 가 원본, 빌드 생성물) · [APP-543 spec 의 이름 절](../../../PRO-33-회의-중-맥락-연결/spec/APP-543/spec.md#이름) 이 세 레포의 용어 사전 · [ADR-0001](../../../../adr/0001-tsid-external-id.md) 외부 식별자 · heymoa-server `V43__proposal_ledger.sql` 의 `ck_proposals_status` CHECK 가 RESOLVED 로 닫히는 판을 QUESTION 으로 제한한다
- 읽은 문서: docs `origin/main @ dc161ee` · PRD `origin/docs/pro-45/realtime-context-boundary @ 2a441d5` · Linear APP-547 본문과 댓글 1(546 마감이 넘긴 어휘 정리) · heymoa-server `origin/pro-45/실시간-맥락-역할-경계-정리 @ fb79c192` · heymoa-ai `origin/pro-45/실시간-맥락-역할-경계-정리 @ 5074250` 의 `reading/validation.py`·`contract/project.py`·`contract/output.py`·`contract/wire.py`

## 문제

**서버가 AI 의 분류 방식을 검증한다.** `contextclassification/domain/operation/` 의 연산 모듈 여섯(CREATE·AMEND·CORRECT·RETRACT·RESOLVE·REAFFIRM)이 각각 `CitationRule`(허용 role·필수 role 전부·필수 role 중 하나·개수 구간)·`TargetRule`(NONE·OPEN·OPEN_QUESTION)·`contentMustChange`·`results` 구간을 선언하고, `ApplyTranscriptAnalysisRunHandler` 가 그 표를 읽어 거절한다. CREATE 는 SUPPORTS 필수, CORRECT 는 SUPPORTS 와 REFUTES 둘 다, AMEND 는 SUPPORTS 나 CONDITIONS 하나, RETRACT 는 RETRACTS 만, RESOLVE 결과는 CREATE 와 같고 결과 kind 가 QUESTION 이면 거절, AMEND·CORRECT 는 content 가 같으면 거절이다. 이것은 "명제와 관계를 이력으로 저장한다"는 서버 역할이 아니라 AI 가 발화를 어떻게 분류하는가의 문제다. AI 가 분류 방식을 바꾸려면 서버 배포가 따라붙는다. PRD 는 서버 검증을 "note 범위·배치 범위·대상 revision CAS 뿐"으로 줄이는 것을 완료 기준으로 둔다.

**AI 는 같은 표를 이미 들고 있고 그 표가 데이터를 죽인다고 적어 두었다.** heymoa-ai 의 `reading/validation.py` 는 서버에서 옮긴 같은 role 표로 어긴 항목을 `INVALID_EVIDENCE_ROLE` 로 drop 하고, `contract/project.py` 는 CORRECT 가 서버를 통과하도록 REFUTES 줄로 SUPPORTS 를 **파생해 끼워 넣는다**. `contract/wire.py` 의 주석은 "연산별 role 강제가 명제 467 중 17 을 라벨 때문에 버렸다"고 실측을 남기고 있다(AI 쪽 기록이며 이 spec 이 다시 재지 않았다). 서버 규칙이 남아 있는 한 AI 는 그 표를 풀 수 없다.

**거절 사유는 이제 계약이다.** APP-549 가 run 조회 응답에 `rejectionReason` 을 실으면서 `ContextApplyRejectReason` 의 값 집합을 `ExposedEnumContractTest` 와 생성 OpenAPI 의 enum 으로 못박았다. 값은 문자열로 나가므로 지운 값으로 거절된 옛 행의 조회는 깨지지 않지만, 값을 지우는 것은 계약 변경이고 docs 미러가 같이 움직여야 한다.

**`originSequence` 가 SUPPORTS 에 기댄다.** `LedgerPlanContext.newProposal` 이 새 명제의 `origin_sequence` 를 SUPPORTS 인용의 최소 sequence 로 계산한다. SUPPORTS 필수가 사라지면 인용이 없거나 SUPPORTS 가 없는 CREATE 에서 빈 컬렉션의 최솟값을 구하다 예외로 끝난다. 이 값은 뷰어 목록 정렬 `(createdSequence, proposalId)`, `lastEvidenceSequence` 의 기본값, 분석 lane 이 AI 에 주는 `createdSequence` 가 읽는다.

**`TARGET_NOT_QUESTION` 만은 저장 불변식이다.** `proposals` 표의 `ck_proposals_status` CHECK 와 `Proposal` 엔티티의 생성 검증이 "RESOLVED 로 닫힌 판은 kind 가 QUESTION" 을 지킨다. 핸들러의 사전 검사를 빼면 RESOLVE 가 엔티티 검증의 `IllegalArgumentException` 으로 끝나 사유가 run 행에 남지 않는다.

**role 거절을 단언하는 서버 테스트는 없다.** `ApplyTranscriptAnalysisRunServiceIT` 와 DocsTest 가 확인하는 거절은 구간·대상·배치 밖 인용뿐이다(`origin/pro-45 @ fb79c192` 기준, 검색 0건).

**옛 어휘가 서버 내부에 남아 있다.** APP-543 은 경로·필드·메시지·테이블만 새 어휘로 바꿨다. 패키지 `contextclassification`, enum `ContextCandidateKind`·`ContextCandidateStatus`·`ContextCandidateOperation`·`ContextCandidateRevisionSource`·`ContextCandidateCloseReason`·`ContextEvidenceRole`·`ContextApplyRejectReason`, `ContextApplyInvalidException`·`ContextCandidateSemanticKey`, 설정 접두어 `context-classification.*`(apply·snapshot·outbox-relay), 테스트 `ContextCandidateSteps`·`ContextCandidate*AcceptanceTest`, `OpenApi3Normalizer` 의 정규화 메서드 이름이 그것이다. 이 타입 이름은 REST·asyncapi 어디에도 나가지 않는다(`ExposedEnumContractTest` 는 값만 본다). PRD 완료 기준 "서버 코드·마이그레이션·계약 미러에서 옛 어휘 검색 0건" 에 걸리는데 546·542 어디에도 배정되지 않아 546 마감이 이 이슈로 넘겼다.

**마이그레이션 번호가 pro-44 와 겹친다.** pro-45 의 `V43__proposal_ledger.sql`(543)·`V44__publish_from_ledger.sql`(546) 과 pro-44 의 `V43__drop_agent_chat_seq.sql` 이 같은 번호다. 두 브랜치를 합치면 Flyway 가 `Found more than one migration with version 43` 으로 기동을 거부한다(APP-549 마감 중 확인). pro-44 의 `V43` 은 이미 `origin/dev` 에 들어가 있어 dev 최댓값이 `V43` 이다. pro-45 는 아직 dev 에 없어 이쪽 번호가 적용된 DB 는 테스트 컨테이너뿐이다.

## 설계

### 남기는 검증과 빼는 검증

가르는 질문은 하나다. **이 규칙이 깨진 행이 원장에 들어오면 서버의 저장 구조나 읽기 구조가 깨지는가, 아니면 AI 의 분류가 이상한 것인가.** 앞이면 남기고 뒤면 뺀다.

| 사유 | 판정 | 근거 |
|---|---|---|
| 구간(`SEQUENCE_RANGE_INVALID`), 상한(`DELTA_COUNT_EXCEEDED`·`SEMANTIC_UNIT_COUNT_EXCEEDED`·`METADATA_TOO_LARGE`·`CONTENT_LENGTH_EXCEEDED`), 필드 조합(`DELTA_FIELDS_INVALID`·`OPERATION_UNKNOWN`), `CONTENT_EMPTY` | 남김 | 저장 컬럼과 읽기 구조의 한계다 |
| 대상 `TARGET_DUPLICATED`·`TARGET_UNKNOWN`·`TARGET_REVISION_MISMATCH`·`TARGET_NOT_OPEN` | 남김 | 이력의 연속성(CAS)이다 |
| `TARGET_NOT_QUESTION` | 남김 | DB CHECK `ck_proposals_status` 의 사전 검사다. 없으면 같은 위반이 사유 없는 500 으로 샌다 |
| 인용 `CITATION_COUNT_INVALID`·`CITATION_DUPLICATED`·`CITATION_SEGMENT_UNKNOWN`·`CITATION_SEQUENCE_OUT_OF_BATCH` | 남김 | 개수 상한, 인용 표의 UNIQUE, note 범위, 배치 범위다. REFERENCES 만 배치 앞을 가리킬 수 있다는 구간 규칙은 543 이 정한 그대로 둔다 |
| 결과 `RESULT_COUNT_INVALID`·`RESULT_SEMANTIC_DUPLICATE` | 남김 | 개수 상한과 "같은 후보가 둘 생기지 않는다"(543 이 원장 규칙으로 남긴 것) |
| `CITATION_ROLE_NOT_ALLOWED`·`CITATION_ROLE_MISSING` | **뺌** | 연산별 role 조합은 분류 방식이다 |
| `RESULT_KIND_QUESTION` | **뺌** | 저장 제약이 없고 AI `contract/output.py` 가 출력 문법에서 이미 막는다 |
| `CONTENT_UNCHANGED` | **뺌** | 저장 제약이 없고 AI 가 이미 drop 한다. 같은 내용의 판이 하나 더 쌓이는 것이 대가다 |

### 연산 객체의 자기 검증

role 규칙을 빼고 나면 연산 모듈이 선언하던 표는 `fields`·`target`·`results`·`citations` 네 열이고, 그것을 읽으려고 `DeltaField`·`TargetRule` enum 과 핸들러의 해석 코드가 남는다. 543 이 고른 "선언 표 + 해석기" 구조는 role 규칙이 있을 때 값어치가 있었다. 그래서 표를 없애고 **연산 객체가 스스로 검증한다** — `ProposalOperation.validate(delta, head)` 가 거절 사유를 돌려주거나 통과면 null 이다. 각 연산이 요청 모양(어느 필드가 있어야 하는가, `ProposalDelta.shapeIs`), RESOLVE 대상이 QUESTION 인가, 결과·인용 개수 상한을 직접 본다. 인용 하한은 0 이다 — "AI 가 제안한 항목은 근거를 보여 준다"는 제품 규칙은 AI 출력 검증이 지키고, 서버는 근거 없는 명제도 저장한다. 상한은 `ApplyLimits` 가 소유한다.

핸들러에는 연산과 무관한 검증만 남는다 — 대상 head 찾기와 revision CAS, metadata·content 크기, 인용의 세그먼트·배치·중복, 결과 의미 중복. 거절 사유 enum 은 domain 에 둔다. 연산 객체가 사유를 돌려주므로 domain 이 application 을 보면 안 된다. `CitationRule`·`CitationRuleViolation`·`DeltaField`·`TargetRule` 은 사라지고 `plan()` 의 원장 효과는 그대로다.

### `originSequence`

새 명제의 `origin_sequence` 는 **배치 안(`sequence ≥ fromSequence`) 인용의 최소 sequence, 그것이 없으면 `fromSequence`** 다. role 을 보지 않고 구간만 본다. REFERENCES 가 배치 앞을 가리켜도 명제가 자기 배치보다 앞에서 태어난 것으로 보이지 않고, 543 이 남긴 "판정 근거는 이 배치에서 나왔다" 와 같은 선에 선다. 지금까지의 CREATE 는 SUPPORTS 가 배치 안 최소였으므로 대부분 값이 같고, 기존 행은 건드리지 않는다. 계산 자리는 `LedgerPlanContext.newProposal` 그대로이고 `fromSequence` 를 컨텍스트가 받는다.

### 거절 사유와 계약

`ContextApplyRejectReason`(이름 정리 뒤 `TranscriptAnalysisRejectReason`) 에서 위 표의 "뺌" 넷을 지운다. 549 는 이 값 집합을 `ExposedEnumContractTest` 와 생성 OpenAPI 의 enum 으로 못박았는데, 그러면 서버가 사유를 늘리고 줄일 때마다 계약이 움직여 이 이슈의 취지(AI 가 표를 바꿔도 서버 배포가 안 따라붙게)와 어긋난다. 그래서 **값 집합을 계약에서 뺀다** — 스키마의 `rejectionReason` 은 nullable 문자열이고 "값 집합은 서버가 정하고 계약이 아니다"는 설명만 든다. `ExposedEnumContractTest` 의 고정을 풀고 docs 미러 `openapi3-server.yml` 을 갱신한다. 서버 코드는 549 때부터 문자열이라 바뀌지 않는다.

### 이름 정리

APP-543 spec 의 이름 절이 용어 사전이다. 서버 내부 타입은 그 사전에 맞춘다. 계약(경로·필드·enum 값·`AppErrorType.CONTEXT_APPLY_INVALID`)은 바뀌지 않는다.

| 지금 | 뒤 |
|---|---|
| 패키지 `contextclassification` | `proposal` |
| `ContextCandidateKind` · `ContextCandidateStatus` · `ContextCandidateCloseReason` · `ContextCandidateRevisionSource` | `ProposalKind` · `ProposalStatus` · `ProposalCloseReason` · `ProposalRevisionSource` |
| `ContextCandidateOperation` (enum) | `ProposalOperationKind` — `ProposalOperation` 인터페이스·`ProposalOperations` 등록부와 구별한다 |
| `ContextEvidenceRole` | `CitationRole` |
| `ContextApplyRejectReason` · `ContextApplyInvalidException` | `TranscriptAnalysisRejectReason` · `TranscriptAnalysisApplyInvalidException` |
| `ContextCandidateSemanticKey` | `ProposalSemanticKey` |
| 설정 접두어 `context-classification.apply` · `.snapshot` · `.outbox-relay` | `transcript-analysis.apply` · `.snapshot` · `.publish` — 546 뒤 outbox 표가 없으므로 `outbox-relay` 는 이름부터 틀렸다 |
| 테스트 `ContextCandidateSteps` · `ContextCandidateDeliveryAcceptanceTest` · `ContextCandidateRecoveryAcceptanceTest` · `OpenApi3Normalizer.normalizeContextClassificationSchemas` | `ProposalSteps` · `ProposalDeliveryAcceptanceTest` · `ProposalRecoveryAcceptanceTest` · `normalizeProposalSchemas` |

**바꾸지 않는 것**과 그 이유는 이렇다. `TranscriptAnalysisMetrics` 의 메트릭 이름(`contextclassification.apply.*`·`.publish.*`)은 프로덕션에서 이미 나가고 있어 바꾸면 그 이름으로 잡힌 대시보드·알림이 조용히 빈다. `analysis` 패키지의 `MeetingItemEvidence`·`SourceCandidate` 는 회의 항목 근거라는 다른 도메인이다. `AnalysisCandidateLedger*` 와 agentcontext 응답의 `candidateLedger` 는 분석 lane 계약 필드라 계약 변경이다. `V37__context_candidate_delivery.sql` 의 주석은 Flyway 체크섬이 동결한다. 로그 메시지의 한글 어휘는 검색 대상이 아니다.

설정 접두어는 `application.yml`·`application-test.yml` 에만 있고 `application-prod.yml`·`deploy/` 에는 없다(`origin/pro-45 @ fb79c192` 검색). 환경 변수로 덮는 자리가 없으므로 이름을 바꿔도 배포 설정은 움직이지 않는다.

### 마이그레이션 번호

pro-45 의 `V43__proposal_ledger.sql` 을 `V44`, `V44__publish_from_ledger.sql` 을 `V45` 로 옮긴다. `origin/dev` 최댓값이 pro-44 에서 들어온 `V43` 이라 그 다음 번호부터다. 파일 이름만 바뀌고 내용은 같다. 543 spec 이 남긴 "프로덕션 사본에서 V43 예행" 은 새 번호로 한다. pro-45 가 dev 로 rebase 하는 시점에 최댓값을 다시 확인하는 것은 rule `data-migration` 그대로다.

### AI 가 지키는 것

이 설계는 검증 일부를 heymoa-ai 로 넘긴다. **넘기는 것이 무엇인지 여기 적어 두고**, ai 이슈(미발행, 1.1 세션이 낸다)가 이 절을 가리킨다. 넘긴 뒤 표를 바꾸는 것은 AI 의 판단이고 서버 배포가 따라붙지 않는다.

| 연산 | 서버가 지금까지 거절하던 조합 |
|---|---|
| CREATE · REAFFIRM · RESOLVE 결과 | SUPPORTS 가 없거나, SUPPORTS·REFERENCES 밖의 role |
| AMEND | SUPPORTS·CONDITIONS 둘 다 없거나, 그 둘과 REFERENCES 밖의 role. content 가 대상과 같음 |
| CORRECT | SUPPORTS 와 REFUTES 중 하나라도 없거나, 그 둘과 REFERENCES 밖의 role. content 가 대상과 같음 |
| RETRACT | RETRACTS 밖의 role |
| RESOLVE | 결과 kind 가 QUESTION |

AI 는 이 표를 `reading/validation.py` 에 이미 들고 있고, CORRECT 를 통과시키려고 REFUTES 줄로 SUPPORTS 를 파생하는 `contract/project.py` 의 처리도 이 표 때문에 있다. 서버 규칙이 사라지면 그 파생은 지울 수 있고, 표를 풀지 유지할지는 AI 이슈가 정한다. 원장에 표와 어긋난 조합이 들어오는 것은 **서버 관점에서 정상**이다 — 그것이 사고인지는 AI 출력 검증이 답하고 서버는 저장하고 이력을 지킨다(PRD 열린 결정의 답).

서버가 role 을 **검증**하지 않는 것과 저장 처리에서 role 을 **읽는** 것은 다르다. 이력을 어떻게 잇는가(APP-542 의 "이전 판 SUPPORTS 이월") 는 서버 역할 2(이력 관리)에 속하고, 이 spec 이 막지 않는다.

### 배포 순서와 PR 구성

서버가 더 너그러워지는 변경이라 순서 제약이 없다. 서버가 먼저 나가도 옛 AI 의 요청은 그대로 통과하고, AI 는 언제든 표를 풀 수 있다. 549 처럼 계약이 서버 응답에만 있어 web 사본은 움직이지 않는다.

PR 은 하나, 커밋은 셋이다. 첫 커밋이 마이그레이션 번호, 둘째가 규칙 삭제와 `originSequence`·거절 사유·계약 미러, 셋째가 이름 정리다. squash 되더라도 리뷰는 커밋 단위로 읽는다. 이름 정리는 기계적이라 규칙 삭제와 섞이면 diff 가 이름 변경으로 뒤덮인다. APP-542 는 아직 브랜치가 없으므로 이름 정리를 기다릴 이유가 없고, 542 는 새 어휘 위에서 시작한다.

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| 인용 개수 하한을 1 로 남긴다 ("근거 필수" 제품 규칙을 서버가 지킨다) | 이슈 본문과 PRD 가 "상한만" 이라고 적었고, 하한은 role 과 마찬가지로 AI 출력이 무엇을 내야 하는가의 규칙이다. 서버가 되짚으면 같은 표가 두 곳에 남는다 |
| `TARGET_NOT_QUESTION` 도 뺀다 | DB CHECK 가 같은 것을 막으므로 규칙이 사라지지 않고 500 으로 자리만 옮긴다. 사유가 run 행에 남지 않아 549 가 연 읽기 구조가 비게 된다 |
| `RESULT_SEMANTIC_DUPLICATE` 도 뺀다 | 543 이 "같은 후보가 둘 생기는 것을 막는 원장 규칙" 으로 남기기로 했다. 이 이슈가 뒤집을 근거가 없다 |
| `originSequence` 를 항상 `fromSequence` 로 둔다 | 가장 단순하지만 한 배치 안 명제 여럿의 순서가 `proposalId`(TSID 발급 순)로만 갈려 시간순이 흐려진다 |
| `originSequence` 를 모든 인용의 최소로 둔다 | REFERENCES 가 배치 앞을 가리키면 명제가 자기 배치보다 앞에서 태어난 것으로 정렬된다 |
| 서버 spec 이 AI 에 "같은 표를 유지하라" 고 요구한다 | 규칙이 자리만 옮긴 것이 되고, AI 가 `wire.py` 에 적어 둔 대로 표를 풀 수 없다. 이 이슈의 취지가 무너진다 |
| 이름 정리를 542 병합 뒤 별도 커밋으로 미룬다 (546 마감 댓글의 제안) | 그 제안의 이유는 진행 중 브랜치와의 충돌이었는데 542 는 브랜치가 없다. 미루면 542 가 옛 어휘 위에서 작성돼 한 번 더 고친다 |
| 설정 접두어는 그대로 둔다 (배포 설정 위험) | prod·deploy 에 그 키가 없음을 확인했다. 두면 `outbox-relay` 처럼 없어진 표 이름이 설정에 남는다 |
| 규칙 표와 해석기 구조를 그대로 두고 규칙 열만 비운다 (이슈 본문·이 spec 의 초안) | role 규칙이 빠지면 표는 네 열이고 그것을 읽는 `DeltaField`·`TargetRule` 과 해석 코드만 남는다. 연산이 스스로 검증하면 enum 둘과 간접 층이 사라지고 줄 수는 같다 |
| 지운 거절 사유 넷을 응답 enum 에 남긴다 (codex 리뷰 제안) | 서버가 절대 만들지 않는 값을 계약에 광고한다. 값 집합이 계약이면 서버가 사유를 바꿀 때마다 미러가 움직이는 구조가 남는다 |
| 마이그레이션 번호는 pro-44 쪽이 민다 | pro-44 의 V43 은 이미 `origin/dev` 에 있어 밀 수 없다. pro-45 의 두 파일은 이 PR 이 어차피 만지고 되돌릴 DB 도 없다 |

## 범위 밖

- 계약의 경로·필드·메시지·테이블 이름과 role enum 값. 543 이 끝낸 그대로다.
- 연산 모듈의 `plan()` 효과와 등록부 `ProposalOperations`. 검증만 바뀐다.
- AMEND 의 이전 판 SUPPORTS 이월 — [APP-542](https://linear.app/minswon/issue/APP-542).
- heymoa-ai 의 표 변경과 CORRECT SUPPORTS 파생 제거 — ai 이슈(미발행).
- `analysis` lane 의 `candidate` 어휘와 `AppErrorType.CONTEXT_APPLY_INVALID`. 계약이다.
- heymoa-web 사본. `/internal/**` 만 바뀐다.
- pro-44 와 pro-45 가 같은 미러 파일을 덮는 문제의 정책. 이 PR 의 미러는 549 와 같이 두 브랜치를 합친 트리에서 생성한다.

## 실패와 되돌리기

**감지.** 배포 뒤 `transcript_analysis_runs.rejection_reason` 분포에서 지운 네 사유가 새로 생기지 않아야 하고, AI 쪽 `INVALID_EVIDENCE_ROLE` drop 수는 AI 가 표를 풀기 전까지 그대로여야 한다. 서버가 너그러워지는 변경이라 "거절이 늘어나는" 실패는 없다. 볼 것은 AI 가 표를 푼 뒤 원장에 어떤 조합이 쌓이는가인데, 그것은 AI 이슈의 감시 항목이다. `originSequence` 는 인용 없는 CREATE 가 들어왔을 때 예외 없이 `fromSequence` 로 저장되는지를 IT 가 고정한다.

**되돌리기.** 규칙 삭제·자기 검증·이름 정리는 코드 revert 로 끝난다. 그 사이 저장된 "표에 어긋난" 행은 남고, 되돌린 서버도 이미 있는 행은 거절하지 않는다 — 검증은 쓰기 시점뿐이다. 마이그레이션 번호 변경은 pro-45 가 dev 에 들어가기 전이라 적용된 DB 가 테스트 컨테이너뿐이고, 파일 이름만 바뀌므로 되돌리기도 이름을 되돌리는 것이다. 단 새 번호로 예행한 프로덕션 사본이 있으면 그 사본은 버린다. pro-44 의 `V43` 이 이미 `origin/dev` 에 있어 되돌릴 수 없는 방향은 반대다 — 번호를 안 밀면 pro-45 를 dev 에 합칠 수 없다.

**설정 접두어.** prod 와 deploy 에 옛 키가 없음을 확인했지만 테스트는 prod 프로파일을 한 번도 로드하지 않는다(rule `testing`). 배포 뒤 `TranscriptAnalysisApplyProperties`·`TranscriptAnalysisSnapshotProperties`·`TranscriptAnalysisPublishProperties` 가 기본값이 아닌 값으로 바인딩됐는지 기동 로그나 actuator 로 본다. 옛 키가 어디선가 남아 있으면 그 값만 조용히 기본값으로 떨어진다.

**지운 사유의 행.** 543 의 마이그레이션(`V44__proposal_ledger.sql`)이 거절·중단 run 을 전부 지우므로 프로덕션에 옛 사유의 행은 남지 않는다. 지운 네 사유로 거절된 행은 543·549 코드만 돌고 이 이슈가 아직 안 돈 서버만 만들 수 있는데, pro-45 는 한 단위로 dev 에 나가 그 구간이 없다. 그래도 생기면 응답이 문자열이라 서버는 깨지지 않고 스키마도 enum 이 아니라 소비자도 깨지지 않는다. 백필하지 않는다.

**두 프로젝트 브랜치.** 이 PR 의 계약 미러는 pro-44 를 합친 트리에서 생성하지 않으면 pro-44 의 채팅 계약을 지운다(549 에서 실제로 난 일). 미러를 올리기 전에 `contracts/README.md` 상태 칸의 출처 두 SHA 를 갱신한다.

## 열린 질문

- [ ] heymoa-ai 쪽 이슈 번호. 1.1 세션이 발행하면 이 spec 의 "AI 가 지키는 것" 절을 가리키게 하고, 이 이슈 본문의 후속 링크를 채운다.
- [ ] AI 가 표를 풀지 유지할지. 이 spec 의 결정이 아니고 AI 이슈가 답한다.

## 성공 기준

- [ ] role 조합이 넘긴 표와 어긋난 apply — CREATE 에 CONDITIONS 만, CORRECT 에 REFUTES 만, 인용 0 건, RESOLVE 결과 kind 가 QUESTION, AMEND 의 content 가 대상과 같음 — 가 거절되지 않고 원장에 저장되어 `proposal-changes` 피드로 돌아온다. IT 하나로 고정한다.
- [ ] 인용 0 건 CREATE 의 `createdSequence` 가 `fromSequence` 와 같고, 배치 앞 REFERENCES 와 배치 안 인용을 함께 단 CREATE 의 `createdSequence` 가 배치 안 인용의 최소와 같다.
- [ ] RESOLVE 대상이 QUESTION 이 아니면 지금처럼 `TARGET_NOT_QUESTION` 으로 거절되고 사유가 run 행과 조회 응답에 남는다.
- [ ] `TranscriptAnalysisRejectReason` 에 `CITATION_ROLE_NOT_ALLOWED`·`CITATION_ROLE_MISSING`·`RESULT_KIND_QUESTION`·`CONTENT_UNCHANGED` 가 없고, 생성 OpenAPI 와 docs 미러 `openapi3-server.yml` 의 `rejectionReason` 이 enum 없는 nullable 문자열이며 `ExposedEnumContractTest` 가 그 값 집합을 못박지 않는다.
- [ ] heymoa-server `src/` 에서 `ContextCandidate`·`ContextEvidence`·`ContextApply`·`contextclassification`·`context-classification` 검색이 0 건이다. 예외는 `V37` 마이그레이션 주석, `TranscriptAnalysisMetrics` 의 메트릭 이름 넷, `analysis`·`agentcontext` 의 분석 lane 계약 필드뿐이다.
- [ ] pro-45 브랜치의 마이그레이션이 `V44__proposal_ledger.sql`·`V45__publish_from_ledger.sql` 이고 `V43` 이 없다.
- [ ] `./gradlew spotlessCheck build` 와 `./gradlew clean openapi3` 가 통과하고, 미러 PR 본문에 생성 출처 두 SHA 가 적혀 있다.

---

<!--
규약
- 날짜를 쓰지 않는다. git이 안다.
- 상태·담당·진행률을 쓰지 않는다. Linear이 정본이다.
- 계약 스키마를 베끼지 않고 가리킨다. 필드 목록뿐 아니라 식별자 형식과 정규식도 마찬가지다.
  무엇이 원본이고 무엇이 미러인지는 docs contracts/README.md 의 owner·source 표가 정한다.
- 검증한 적 없는 상수·임계·버전을 확정된 값처럼 적지 않는다. 코드 심볼을 가리킨다.
- 구현 코드 블록을 쓰지 않는다. 그건 plan과 코드의 몫이다.
- 절 제목은 명사구로 쓴다. 의문문으로 달지 않는다.
- 이 파일은 docs 레포의 projects/PRO-N-<이름>/spec/APP-nnn/spec.md 에 저장한다.
-->
