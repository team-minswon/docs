# APP-1620 — 계약 점검 후속 — STOMP 계약을 합본에서 분리, 같은 모양 스키마 통합, 안 쓰는 공개 API 3개 삭제

갱신: 2026-11-14

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1620/계약-점검-후속-stomp-계약을-합본에서-분리-같은-모양-스키마-통합-안-쓰는-공개-api-3개-삭제)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체·외부 링크 대상·전체 편집 이력은 보존하지 않았다.

### Linear 이슈 본문 원문

```markdown
2026-11-14 계약 점검(<issue id="14353045-717d-495c-baff-e3ec504c32cb" label="APP-1618" href="https://linear.app/minswon/issue/APP-1618/계약-문서가-실제와-어긋남-연결-티켓-빠진-stomp-미러-이벤트-스트림-계약-없음-문의운영자-오류-응답-누락-절차-문서" />)에서 결정이 필요하다고 남긴 세 가지를 처리합니다.

## 1. STOMP 계약을 합본에서 떼기

docs `contracts/specs/asyncapi-web-server.yml` 은 STOMP 구간(server `asyncapi.yml` 미러)과 SSE 구간(docs 원본)이 한 파일에 섞여 있습니다. 그래서 미러가 server 원본과 같은지를 `diff` 로 확인할 수 없었고, <issue id="1d698ee9-eb33-4b2e-8781-c5bd4c993728" label="APP-1546" href="https://linear.app/minswon/issue/APP-1546/실시간-소켓-연결-티켓-발급과-핸드셰이크-검사" /> 의 연결 티켓 누락이 4일 동안 드러나지 않았습니다.

* docs 에 `asyncapi-web-server-stomp.yml` 을 새로 두고, server `asyncapi.yml` 을 바이트 그대로 복사합니다.
* `asyncapi-web-server.yml` 에는 SSE 두 구간(agent 채팅, `/v1/events`)만 남깁니다. `asyncapi-server-ai.yml` 의 `$ref` 대상은 그대로입니다.
* web 사본도 두 파일(`asyncapi-stomp.yml`, `asyncapi.yml`)로 나눕니다. pr-flow 의 미러 확인 명령에 asyncapi diff 를 더합니다.

## 2. 같은 모양 스키마 통합

* `StartTranscriptionSessionResponse` 를 `TranscriptionSessionResponse` 로 합칩니다. 구조가 같고, web 목이 `as unknown as` 로 둘을 오갑니다.
* 여러 자리에 인라인으로 반복되는 담당자 객체를 이름 있는 스키마 하나(`$ref`)로 올립니다.
* 남기는 것: `RunId`(heymoa-ai 멱등 키라는 다른 뜻을 설명으로 담고 있음), `LogoutResponse`/`RefreshTokensResponse`(서로 다른 operation 의 `{message}` 봉투이고 변환하는 코드가 없음).

## 3. 안 쓰는 공개 operation 3개 삭제

web·데스크톱·heymoa-ai 어디에서도 부르지 않고, web 이력에서도 쓴 적이 없습니다.

* `PUT /v1/notes/{noteId}/speakers`(`assignNoteSpeakers`): 공개 경로만 지웁니다. 서비스는 내부 에이전트 경로가 계속 씁니다.
* `GET /v1/notes/{noteId}/transcript/segments`(`getTranscriptSegmentsAfter`): 경로·서비스·DTO 를 지웁니다.
* `GET /v1/notes/{noteId}/relations`(`getNoteRelations`): 경로·서비스·DTO 를 지웁니다.

런타임 변경이라 server 배포가 필요합니다.
```

### Linear 댓글 원문

#### 댓글 fc359f94-139b-4c5e-9d11-5496cc244b13

```json
{
  "id": "fc359f94-139b-4c5e-9d11-5496cc244b13",
  "attachments": [],
  "createdAt": "2026-11-14T12:54:32.542Z",
  "updatedAt": "2026-11-14T12:54:32.491Z",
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
PR: https://github.com/team-minswon/heymoa-server/pull/573 (dev `7d116040`, 2026-11-14 운영 배포) · docs https://github.com/team-minswon/docs/pull/333 (`8e5474fb`) · web `05b3c258`(운영 반영)

**된 것**
- docs 에 `asyncapi-web-server-stomp.yml` 을 두고 server `asyncapi.yml` 의 바이트 사본으로 만들었습니다. `diff` 가 비어 있습니다. `asyncapi-web-server.yml` 은 SSE 두 구간만 남기고 6.0.0 으로 올렸습니다. web 사본도 `asyncapi-stomp.yml`·`asyncapi.yml` 두 개로 나눴고, pr-flow·README 에 미러 확인 `diff` 명령을 적었습니다.
- 세션 시작 응답을 `TranscriptionSessionResponse` 로 합쳤고, 응답의 담당 객체 28곳을 공유 스키마 `Assignee` 로 올렸습니다(`SharedSchemaHoister`, 자리마다 모양이 다르면 생성을 멈춤). web 의 생성 타입도 `Assignee` 하나가 됐습니다.
- 공개 경로 3개(`PUT …/speakers`, `GET …/transcript/segments`, `GET …/relations`)를 지웠습니다. 177 → 174경로, web 사본 114 → 111경로.
- 검증: server `spotlessCheck build` 2473 시험 통과, web 단위 3950·브라우저 312/11/27 통과, asyncapi 세 파일 validate 통과. 배포 뒤 15분 ERROR 0건.

**안 된 것**
- 요청 쪽 담당 객체와 회의 검토의 `taskChange.assignee.value` 는 키 구성이 달라 공유 스키마로 올리지 않았습니다.
- 참여자·결제 시도·`maskedCard`·승인 카드처럼 반복되는 다른 인라인 모양은 이번에 올리지 않았습니다. 같은 장치(`DocsAttribute.SCHEMA_REF`)로 올릴 수 있습니다.

**설계와 달라진 것**
- `RunId`(heymoa-ai 멱등 키라는 다른 뜻을 설명으로 가짐)와 `LogoutResponse`/`RefreshTokensResponse`(서로 다른 operation 의 봉투)는 합치지 않고 그대로 뒀습니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1620",
  "uuid": "fd5fa6cc-a76e-44f1-a1d4-ebe4f61fba30",
  "title": "계약 점검 후속 — STOMP 계약을 합본에서 분리, 같은 모양 스키마 통합, 안 쓰는 공개 API 3개 삭제",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1620/계약-점검-후속-stomp-계약을-합본에서-분리-같은-모양-스키마-통합-안-쓰는-공개-api-3개-삭제",
  "gitBranchName": "feature/app-1620-계약-점검-후속-stomp-계약을",
  "createdAt": "2026-11-14T12:01:39.775Z",
  "updatedAt": "2026-11-14T12:54:32.491Z",
  "archivedAt": null,
  "completedAt": "2026-11-14T12:19:36.932Z",
  "startedAt": "2026-11-14T12:01:39.843Z",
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
      "id": "1ead47cf-a20c-410d-adc1-f6b78b725eea",
      "title": "[APP-1620] 안 쓰는 공개 API 3개 삭제, 같은 모양 응답 스키마 통합",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/573"
    },
    {
      "id": "ff477fe7-0b4b-4714-96b9-b4655cf8b09c",
      "title": "[APP-1620] STOMP 계약을 server 사본 파일로 떼기, 안 쓰는 공개 API 3개 삭제 반영",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/333"
    }
  ],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-11-14T12:01:39.775Z",
      "endedAt": "2026-11-14T12:19:36.943Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-11-14T12:19:36.943Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "a0895d69-f625-433c-ac35-3d79516c0bb5",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1618",
        "title": "계약 문서가 실제와 어긋남 — 연결 티켓 빠진 STOMP 미러, 이벤트 스트림 계약 없음, 문의·운영자 오류 응답 누락, 절차 문서 불일치"
      }
    ],
    "duplicateOf": null
  }
}
```

### 선정 당시 프로젝트·상위 이슈

```json
{
  "id": "APP-1620",
  "uuid": "fd5fa6cc-a76e-44f1-a1d4-ebe4f61fba30",
  "title": "계약 점검 후속 — STOMP 계약을 합본에서 분리, 같은 모양 스키마 통합, 안 쓰는 공개 API 3개 삭제",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "status": "Done",
  "statusType": "completed",
  "project": null,
  "projectId": null,
  "parentId": null,
  "createdAt": "2026-11-14T12:01:39.775Z",
  "updatedAt": "2026-11-14T12:54:32.491Z",
  "url": "https://linear.app/minswon/issue/APP-1620/계약-점검-후속-stomp-계약을-합본에서-분리-같은-모양-스키마-통합-안-쓰는-공개-api-3개-삭제"
}
```
