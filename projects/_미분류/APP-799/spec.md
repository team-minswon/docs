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

---

## Linear 원문 보존 (2026-10-18)

갱신: 2026-10-18

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-799/server-테스트에-겹치는-it-케이스와-큰-지원-코드가-남아-있다-2차)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 무엇을 바꾸는가

[APP-793](<https://linear.app/minswon/issue/APP-793>)·[APP-798](<https://linear.app/minswon/issue/APP-798>)에서 보류하거나 뒤로 미룬 **테스트 코드만의** 정리다. 운영 코드(`src/main`)는 건드리지 않는다.

* `EndMeetingServiceIT`에서 `Note.endBlock` 단위 테스트가 이미 지키는 순수 분기(종료됨·시작 전) 케이스를, 같은 회귀를 지키는 것이 확인될 때만 줄인다
* `OpenApi3Normalizer`(src/test 지원 코드, 956줄)를 스키마 정규화·디스크립터 메타 등으로 나누고, 그 뒤 `OpenApi3NormalizerTest`(731줄)를 따라 쪼갠다
* `PublishTranscriptAnalysisRunServiceIT`가 `@TestPropertySource` 하나로 만드는 컨텍스트 한 벌을, 스케줄러 IT·인수 테스트가 깨지지 않는 방식으로 합칠 수 있는지 판정하고 가능하면 합친다
* 커밋별 실측(기준 약 134\~144초, 노이즈 약 10초)에서 근거가 나오는 속도 개선만 한다. 근거가 없으면 하지 않는다

## 하지 않는 것

* `ReadMeetingAnalysisFlowHandlerIT`·`ToolApprovalsIT` 파싱 케이스는 지금 구조로는 단위로 못 내린다 — 건드리지 않는다.
* `CI_TESTS`는 건드리지 않는다.

## 다 됐다고 판단하는 기준

- [ ] 줄이는 IT 케이스마다 같은 회귀를 지키는 단위 테스트 위치를 PR에 적었다
- [ ] 분리 전후 테스트 이름 집합이 같다
- [ ] 속도 개선은 전후 실측을 PR에 적었고, 노이즈 안이면 하지 않았다
- [ ] `./gradlew spotlessCheck build` 통과
```

### Linear 댓글 원문

#### 댓글 df096cce-7899-4526-9df0-1a357c97c7e0

```json
{
  "id": "df096cce-7899-4526-9df0-1a357c97c7e0",
  "attachments": [],
  "createdAt": "2026-10-01T06:40:59.505Z",
  "updatedAt": "2026-10-01T06:40:59.443Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "710679e1-4518-4a46-b9c3-db2a9006bf78",
    "name": "김민수"
  },
  "onBehalfOf": null
}
```

```markdown
PR: https://github.com/team-minswon/heymoa-server/pull/318 (병합 9f9ca27f) · docs: `projects/_미분류/APP-799/spec.md`

**된 것**
- `OpenApi3Normalizer`(956줄)를 오케스트레이터 186줄 + 6개 파일로 분리. `openapi3.yml` 은 분리 전후 17,259줄이 **바이트 단위로 같음**(`diff -q`). `refSchema`·`schemaRef` 는 같은 노드라 하나로 합침
- `OpenApi3NormalizerTest`(731줄)를 5개 클래스로 분리. 케이스 12개의 이름 집합이 전후 같음
- `EndMeetingServiceIT` 두 건 정리(`이미 종료된 회의는 거부한다`, `녹음 중인 회의는 다른 멤버도 종료할 수 없다`) — `NoteEndBlockTest`·동시 종료 IT·`EndMeetingServiceSealIT:235` 가 같은 회귀를 지킴
- 컨테이너 병렬 기동과 Postgres 튜닝을 되돌림 — 커밋별 실측에서 효과 없음
- `spotlessCheck build` 2,387건 실패 0, codex 적대적 리뷰 처리

**안 된 것**
- **속도 이득은 없음.** 139초 → 129초(약 7%)지만 같은 코드의 반복 편차가 약 10초. 컨테이너 튜닝만 뺀 상태가 133초 vs 134.5초(−1.5초). 표는 APP-793 spec
- `PublishTranscriptAnalysisRunServiceIT` 컨텍스트 합치기는 **하지 않기로 확정**: 이 IT 는 apply 뒤 '발행 전' 상태를 전제하고, kick 을 켠 채 성립시키려면 운영 코드 훅이나 새 컨텍스트 키가 필요하며 반대편 kick 전제 테스트 4곳도 묶여 있음
- 머지 시점에 PR 의 CI 체크는 대기 중이었음(CI 테스트는 끄기로 한 결정)

**설계와 달라진 것**
- 없습니다. 속도 개선은 "근거가 있을 때만" 이라는 기준대로 하지 않았습니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-799",
  "uuid": "dda1b80e-087b-43a2-8c88-cffd0294347c",
  "title": "server 테스트에 겹치는 IT 케이스와 큰 지원 코드가 남아 있다 (2차)",
  "priority": {
    "value": 4,
    "name": "Low"
  },
  "url": "https://linear.app/minswon/issue/APP-799/server-테스트에-겹치는-it-케이스와-큰-지원-코드가-남아-있다-2차",
  "gitBranchName": "feature/app-799-server-테스트에-겹치는-it-케이스와-큰-지원-코드가-남아",
  "createdAt": "2026-10-01T06:08:47.957Z",
  "updatedAt": "2026-10-01T06:40:02.273Z",
  "archivedAt": null,
  "completedAt": "2026-10-01T06:40:02.256Z",
  "startedAt": "2026-10-01T06:19:46.386Z",
  "canceledAt": null,
  "dueDate": null,
  "slaStartedAt": null,
  "slaMediumRiskAt": null,
  "slaHighRiskAt": null,
  "slaBreachesAt": null,
  "status": "Done",
  "statusType": "completed",
  "labels": [
    "heymoa-server",
    "Improvement"
  ],
  "attachments": [
    {
      "id": "71cc3bc2-d4d4-4ece-a4bb-25162785fbfa",
      "title": "[APP-799] OpenApi3Normalizer 분리와 겹치는 종료 IT 정리, 효과 없는 컨테이너 튜닝 되돌림",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/318"
    }
  ],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-10-01T06:08:47.957Z",
      "endedAt": "2026-10-01T06:19:46.398Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-01T06:19:46.398Z",
      "endedAt": "2026-10-01T06:40:02.269Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-01T06:40:02.269Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "f7d3137b-2703-4c4e-bee9-dcf68d952b97",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-798",
        "title": "서비스 다섯 곳의 순수 판단이 DB 호출과 한 클래스에 섞여 있어 단위로 검증하지 못한다"
      },
      {
        "id": "APP-793",
        "title": "server 테스트 스위트에 중복 케이스·고정 대기·분열 컨텍스트가 남아 있다"
      }
    ],
    "duplicateOf": null
  }
}
```
