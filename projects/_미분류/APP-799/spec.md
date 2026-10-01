# OpenApi3Normalizer 분리와 효과 없는 컨테이너 튜닝 되돌림

> 테스트 지원 코드 `OpenApi3Normalizer`(956줄)와 그 테스트(731줄)를 책임별로 나누고, 겹치는 종료 IT 두 건을 줄였다. APP-793에서 넣은 컨테이너 병렬 기동과 Postgres 튜닝은 커밋별 실측에서 효과가 없어 되돌렸다.

- 이슈: [APP-799](https://linear.app/minswon/issue/APP-799) (1차: [APP-793](../APP-793/spec.md))
- PR: [heymoa-server#318](https://github.com/team-minswon/heymoa-server/pull/318)
- 프로젝트: 없음 (`_미분류`)
- 영향받는 서비스: heymoa-server (테스트 코드만)
- 계약 변경: 없음 — `openapi3.yml` 은 분리 전후 17,259줄이 바이트 단위로 같다
- 읽은 문서: server `dev @ 45455f59`

## 한 것

| 항목 | 내용 |
|---|---|
| `OpenApi3Normalizer` 분리 | 오케스트레이터 186줄 + `OpenApiSchemaBuilders`, `ProposalSchemaNormalizer`, `AnalysisCandidateLedgerSchemas`, `ErrorEnvelopeNormalizer`, `OperationNormalizer`, `DescriptorMetadataApplier`. `main`·`normalize` 시그니처와 `build.gradle.kts` 의 `normalizeOpenApi3` mainClass 는 그대로. `refSchema` 와 `schemaRef` 는 같은 노드를 만들어 하나로 합쳤다 |
| `OpenApi3NormalizerTest` 분리 | 5개 클래스(ContractGuards, OperationSecurity, DescriptorMetadata, ErrorEnvelope, CandidateLedger). 케이스 12개의 이름 집합이 전후 같다 |
| `EndMeetingServiceIT` 두 건 | `이미 종료된 회의는 거부한다`(동시 종료 케이스가 같은 매핑을 거침, 분기는 `NoteEndBlockTest`), `녹음 중인 회의는 다른 멤버도 종료할 수 없다`(가드가 사용자를 보지 않음, `EndMeetingServiceSealIT:235` 가 같은 의도를 지킴) |
| 컨테이너 튜닝 되돌림 | Postgres·Valkey 병렬 기동(`support/TestContainers.kt`)과 `fsync=off`·tmpfs 를 제거 |

## 하지 않기로 확정한 것 — 컨텍스트 한 벌 합치기

`PublishTranscriptAnalysisRunServiceIT` 가 `@TestPropertySource(kick=false)` 로 만드는 별도 컨텍스트는 합칠 현실적 방법이 없다.

- 이 IT 는 apply 뒤 '발행 전' 상태(게이지 `PUBLISH_PENDING`, apply 사이 이벤트)를 전제한다. kick 이 켜지면 스케줄러가 커밋 직후 발행해 그 상태가 사라진다.
- 켠 채 성립시키려면 운영 코드의 테스트 전용 훅이나 새 컨텍스트 키(`@MockkBean`)가 필요하다. 후자는 컨텍스트 수가 줄지 않는다.
- 반대편 kick 전제 테스트 4곳(`TranscriptAnalysisPublishSchedulerIT`, `ProposalSteps`, `MeetingAnalysisSourceQueryDaoIT`, `TranscriptAnalysisPublishDrainExtension`)도 서로 다른 방식으로 kick 에 묶여 있다.

## 속도 — 확인하지 못했다

커밋별 실측은 [APP-793](../APP-793/spec.md) 의 표에 있다. 컨테이너 튜닝만 뺀 상태가 133초, 넣은 상태가 134.5초로 −1.5초이고 같은 코드의 반복 편차는 약 10초라 효과를 확인하지 못했다. 효과 없는 코드를 남기지 않으려고 되돌렸다. 이 작업을 속도 개선이라고 쓰지 않는다.

## 되돌리는 신호

- 분리한 `OpenApi3Normalizer` 파일 중 어느 쪽에 새 스키마를 넣을지 매번 헷갈리면, 오케스트레이터가 부르는 단계 표를 `OpenApi3Normalizer.kt` 상단에 적는다.
- `openapi3.yml` 이 바뀌어야 하는 변경은 이 분리와 별개로 하고, 분리 전후 `diff -q` 를 안전망으로 쓴다.
