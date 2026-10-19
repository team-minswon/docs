# APP-990 — 외부 어댑터의 infra 모듈 이전

갱신: 2026-10-18

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-990/외부-어댑터의-infra-모듈-이전)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 배경

S3, SQS, SES, ai, ECS, pyannote, ffmpeg 같은 외부 연동 어댑터가 도메인 패키지 안에 섞여 있다. api 와 realtime 이 모두 쓰는 것과 한쪽만 쓰는 것을 나눠야 하고, 두 모듈은 공용 계층만 의존하므로 둘이 직접 import 하는 공용 구성은 외부 어댑터 모듈이 아니라 공용 계층에 있어야 한다.

## 하는 것

- [ ] <issue id="80111786-ade6-40e4-a146-76c0ad187934" href="https://linear.app/minswon/issue/APP-993/realtime-소속-판정과-공용-커널-목록">APP-993</issue> 의 판정과 import 그래프에 따라 두 모듈 이상이 쓰는 어댑터(예: S3 오디오 저장소)는 외부 어댑터 모듈로, 한 모듈만 쓰는 것은 그 모듈로 옮긴다. 외부 어댑터가 아니어도 <issue id="b501cd5f-b7f0-42c5-8339-b358e80a5678" href="https://linear.app/minswon/issue/APP-980/presentation-의-infra-직접-의존-정리-모듈-경계를-넘는-것만-끊기">APP-980</issue> 의 분류표에서 api 소속으로 표시된 `infra` 파일(예: presentation 만 쓰는 `auth/infra/DesktopLoginAdmission`, 보안 체인이 쓰는 `agentdelegation/infra/oauth` 의 인가 저장소·토큰 생성기)은 같은 기준으로 api 모듈로 옮긴다. <issue id="13f059a2-e9a2-41b3-965b-4a0404f6ccfe" href="https://linear.app/minswon/issue/APP-1002/api-모듈-이전-1-note-proposal-analysis-workspace-컨트롤러와-dto">APP-1002</issue>·<issue id="26187e37-3933-42c5-b635-b3de905ac5aa" href="https://linear.app/minswon/issue/APP-1003/api-모듈-이전-2-sse-나머지-컨트롤러-조립-모듈-정리">APP-1003</issue>·<issue id="b032e49a-ab65-4676-8c7c-46e78d7bf483" href="https://linear.app/minswon/issue/APP-982/api-모듈-이전-응답-봉투-전역-예외-핸들러-보안-체인-인증-컨트롤러">APP-982</issue>·<issue id="10122ce4-2ec0-4dcb-b5fe-604491b8f840" href="https://linear.app/minswon/issue/APP-987/api-모듈-이전-mcp-oauth-인가-서버-에이전트-위임-컨트롤러">APP-987</issue> 이 컨트롤러와 보안 체인을 api 로 옮길 때 이 파일이 조립 모듈에 남아 있으면 api 가 조립 모듈을 import 하게 된다. realtime 소속은 <issue id="a18b9d02-2e70-4897-85d3-d5b46e497606" href="https://linear.app/minswon/issue/APP-995/노트-토픽의-realtime-모듈-이전">APP-995</issue>·<issue id="2f76b342-8acb-4804-ab2e-bc0c33fce984" href="https://linear.app/minswon/issue/APP-1001/전사-stomp스케줄러soniox-클라이언트의-realtime-모듈-이전">APP-1001</issue> 이 옮긴다
- [ ] api·realtime 이 직접 import 하는 공용 구성(아웃바운드 HTTP 로깅 등)은 공용 계층에 둔다
- [ ] realtime 만 쓰는 Soniox 클라이언트와 ECS 메타데이터 클라이언트는 옮기지 않는다(<issue id="2f76b342-8acb-4804-ab2e-bc0c33fce984" href="https://linear.app/minswon/issue/APP-1001/전사-stomp스케줄러soniox-클라이언트의-realtime-모듈-이전">APP-1001</issue> 이 realtime 으로 옮긴다). 드레인 신호의 소비자는 api 와 realtime 에 있지만 ECS 조회를 쓰는 곳은 realtime(전사 스트림 계층·드레인 스케줄러)뿐이다(<issue id="6e53ff26-4c0c-42ee-b1ea-1551f58c836f" href="https://linear.app/minswon/issue/APP-966/드레인-신호-타입의-공용-위치-api-sse-realtime-노트-구독이-공유하는-신호">APP-966</issue>)
- [ ] 이 초안이 바꾸는 규칙 문서를 같은 PR 에서 고친다

## 안 하는 것

* 어댑터 동작 변경
* realtime 전용 어댑터(Soniox·ECS 메타데이터 클라이언트) 이동
* api·realtime 이 외부 어댑터 모듈을 의존하게 하는 일

## 완료 기준

- [ ] 외부 어댑터를 검증하는 기존 통합 테스트(에뮬레이터, 목 서버)가 컴파일되고 통과한다. `internal` 생성자를 쓰는 `S3AudioObjectStoreIT` 는 <issue id="4d53b952-449d-4696-b450-92ad38279a96" href="https://linear.app/minswon/issue/APP-1000/빈-모듈-선언-의존-방향-설정-querydslksp-수직-절편">APP-1000</issue> 방침대로 처리한다
- [ ] `./gradlew :api:dependencies`·`:realtime:dependencies` 에 외부 어댑터·영속 모듈이 나타나지 않는다
- [ ] `./gradlew :core:build` 가 외부 어댑터 모듈 없이 통과한다
- [ ] 옮긴 파일의 내용이 바뀌지 않는다(`git diff -M --stat` 에서 이름 변경만 보이고, 내용이 바뀐 줄은 가시성·빌드 설정·규칙 문서뿐이며 이유가 적혀 있다)
- [ ] <issue id="b501cd5f-b7f0-42c5-8339-b358e80a5678" href="https://linear.app/minswon/issue/APP-980/presentation-의-infra-직접-의존-정리-모듈-경계를-넘는-것만-끊기">APP-980</issue> 의 분류표에서 api 소속으로 표시된 `infra` 파일이 조립 모듈에 남아 있지 않다(표와 `rg` 대조 기록이 이슈 계획 폴더에 있다)
- [ ] 기준선 대조(`docs/qa.md`)를 통과한다

---

* 선행: <issue id="e047f677-7e03-4f14-8d78-a7b45906750b" href="https://linear.app/minswon/issue/APP-963/공용-계층-이동-3-analysis-project-agentchat-agentcontext-agentdelegation">APP-963</issue>, <issue id="b501cd5f-b7f0-42c5-8339-b358e80a5678" href="https://linear.app/minswon/issue/APP-980/presentation-의-infra-직접-의존-정리-모듈-경계를-넘는-것만-끊기">APP-980</issue>, <issue id="70ad4c94-aa39-4ca2-a9f7-d49d429ba07e" href="https://linear.app/minswon/issue/APP-974/application-의-설정-타입-직접-의존-끊기-properties-실행기-이름-상수">APP-974</issue>, <issue id="823a6b9a-71c2-4520-ad06-7ddd99919b03" href="https://linear.app/minswon/issue/APP-977/application-의-외부-클라이언트-직접-의존-끊기-ai-화자-분리-도구-연동-채팅-스트림-인증-흐름-포트">APP-977</issue>, <issue id="80111786-ade6-40e4-a146-76c0ad187934" href="https://linear.app/minswon/issue/APP-993/realtime-소속-판정과-공용-커널-목록">APP-993</issue>
* 후속: <issue id="b032e49a-ab65-4676-8c7c-46e78d7bf483" href="https://linear.app/minswon/issue/APP-982/api-모듈-이전-응답-봉투-전역-예외-핸들러-보안-체인-인증-컨트롤러">APP-982</issue>
* PRD: docs `projects/PRO-57-하나의-boot-안에서-ws와-api-경계-분리/prd.md`

Source: PRO-57-I28 · docs `projects/PRO-57-하나의-boot-안에서-ws와-api-경계-분리/docs/issues/PRO-57-I28-external-adapters-module.md` @ `cf3a2a9`
```

### Linear 댓글 원문

#### 댓글 f091df71-3329-4b6d-88e3-02694c98de0c

```json
{
  "id": "f091df71-3329-4b6d-88e3-02694c98de0c",
  "attachments": [],
  "createdAt": "2026-10-07T18:57:30.558Z",
  "updatedAt": "2026-10-07T18:57:30.475Z",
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
PR: https://github.com/team-minswon/heymoa-server/pull/398 (프로젝트 브랜치에 squash 병합 `53426b3d`)

**된 것** (파일 57건 rename)
- **api 51개**: ai 클라이언트·Redis 스트림·SQS·SES·pyannote·ffmpeg·JWT·연동 클라이언트·OAuth 인가 저장소 6개·실행기/스케줄러 설정·수명주기 로그·메일 발신. APP-980 분류표에서 api 소속으로 표시된 8개 파일은 모두 포함됐고 조립에 하나도 남지 않았습니다(표와 `rg` 대조는 plan)
- **infra 1개**: `S3AudioObjectStore` — realtime 의 `DurableAudioWriter`·`AudioStoreWarmup` 과 REST·화자 분리가 함께 써서 infra 모듈로 갔습니다
- **core 5개**: 아웃바운드 HTTP 로깅 4개 + `MdcTaskDecorator` — api 소속 `OAuth2LoginHttpClientConfig` 가 직접 import 하므로 공용 계층에 뒀습니다
- 빌드 설정: `api`·`infra` 의 `build.gradle.kts` 에 의존을 선언(전부 루트가 이미 쓰던 것). `core` 에는 `spring-boot-restclient` 만 추가(`RestClientCustomizer` 가 이 아티팩트에 있음). 내용이 바뀐 파일은 `S3AudioObjectStore` 의 생성자 `internal` 을 공개로 연 한 줄뿐이며 APP-1000 plan 의 되돌릴 목록에도 적었습니다
- `common-ownership.txt` 는 `common/infra/http/*` 4줄의 소속만 api → shared 로 고쳤고, `architecture.md`·`AGENTS.md` 모듈 절 갱신. 근거·증거: `docs/issues/APP-990-external-adapters-to-infra-module/plan.md`
- **완료 기준**: `:api`·`:realtime`·`:infra` 의 runtimeClasspath 에 `project :core` 만 있고 infra·persistence 모듈은 없음 / `:core:build` 통과 / 계약 해시 팁과 동일(openapi3 `2f7b0792…`·asyncapi `56b8892c…`) / kover 에 infra·api·core 클래스(루트 kover 선언 보완 불필요) / 실행 jar 에 `api.jar`·`infra.jar` / `docker build` 통과 / 임시 PostgreSQL·Redis 컨테이너로 단일 jar 기동 `/actuator/health` UP(SQS 리스너 자동 시작만 끔, 컨테이너는 삭제)
- 프로젝트 브랜치 head(`d842eca3`, APP-989·1001 병합 후) 위로 rebase 한 뒤 `clean spotlessCheck build` 전체 통과(테스트 3024건, 실패 0)
- **테스트 목록**: 감소·개명 0건. 늘어난 것은 `ModuleBoundaryRuleTest` 의 `it` 2건(core 모듈에 있는 타입 import 는 세지 않는 규칙, `같은-모듈-내(api)` 표시한 대상이 실제로 api 모듈에 있는지 확인). 기존 단언은 안 바꿨습니다. 리스너·인벤토리는 팁과 동일(스캔 순서 변화 없음)
- 허용 목록 삭제 0줄. `presentation-infra-imports.txt` 의 13줄 표시가 이동 뒤에도 유효합니다

**안 된 것**
- 로그 키·lab·ECS 기동은 확인하지 못했습니다(APP-996 과 같은 한계)

**설계와 달라진 것**
1. **SQS·SES·ai 는 infra 가 아니라 api 로 갔습니다.** 이슈와 `architecture.md` 도식은 이 셋을 infra 의 예로 들었지만 import 그래프로는 api 만 씁니다. 이슈의 규칙(한 모듈만 쓰는 어댑터는 그 모듈로)을 따랐고 그 결과 **infra 모듈은 파일 하나(S3)**입니다. docs repo 도식의 문구는 이 PR 밖이라 고치지 않았습니다 — 프로젝트 마무리에서 docs 와 함께 맞춥니다
2. **어댑터가 아닌 것도 api 로 보냈습니다**: 수명주기 로그·실행기·스케줄러 설정·`DiarizationAssemblyConfig`. 조립에 남기면 후속 이슈(I32 등)에서 api 가 조립을 import 하게 되기 때문입니다

**남은 위험**
- 충돌 가능 파일: `AGENTS.md`, `architecture.md` 모듈 절 문단, `ModuleBoundaryRuleTest`(APP-989·1001 과 충돌해 둘 다 살려 풀었고 I32·I33 이 같은 문단을 또 고칠 수 있음)
- 초대 메일 템플릿(`templates/email`)은 루트 리소스에 남았습니다. api 를 따로 띄우는 단계에서 같이 옮겨야 합니다
- 조립에 남은 `infra` 는 `ClockConfig`·`SchedulingConfig` 둘뿐이고 둘 다 assembly 분류입니다
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-990",
  "uuid": "a56f7bb8-cea2-4762-bc5f-be719ee6a157",
  "title": "외부 어댑터의 infra 모듈 이전",
  "projectMilestone": {
    "id": "fd0c75e1-b1b8-405d-bc39-cf85ae22c4a7",
    "name": "2단계 · 모듈 컷과 이전"
  },
  "priority": {
    "value": 2,
    "name": "High"
  },
  "url": "https://linear.app/minswon/issue/APP-990/외부-어댑터의-infra-모듈-이전",
  "gitBranchName": "feature/app-990-외부-어댑터의-infra-모듈-이전",
  "createdAt": "2026-10-07T11:07:00.978Z",
  "updatedAt": "2026-10-07T19:32:03.516Z",
  "archivedAt": null,
  "completedAt": "2026-10-07T18:57:16.706Z",
  "startedAt": "2026-10-07T17:53:38.022Z",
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
      "id": "2b9d657b-51db-4e17-9303-4e335d838985",
      "title": "[APP-990] 외부 어댑터의 infra 모듈 이전",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/398"
    }
  ],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "1a84957b-42f3-41b0-a825-cb56849ce7b3",
        "name": "Backlog",
        "type": "backlog"
      },
      "startedAt": "2026-10-07T11:07:00.978Z",
      "endedAt": "2026-10-07T11:30:45.912Z"
    },
    {
      "state": {
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-10-07T11:30:45.912Z",
      "endedAt": "2026-10-07T17:53:38.035Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-07T17:53:38.035Z",
      "endedAt": "2026-10-07T18:57:16.745Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-07T18:57:16.745Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "project": "[PRO-57] 하나의 boot 안에서 ws와 api 경계 분리",
  "projectId": "290c4b47-a059-48b5-8dfa-151068bf8133",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "696183c3-d16d-46db-be01-647f95ad40f6",
  "relations": {
    "blocks": [],
    "blockedBy": [
      {
        "id": "APP-993",
        "title": "realtime 소속 판정과 커널 목록"
      },
      {
        "id": "APP-963",
        "title": "core 이동 3 — analysis · project · agent 도메인"
      }
    ],
    "relatedTo": [
      {
        "id": "APP-996",
        "title": "루트 프로젝트를 조립 모듈로 고정 — Docker 복사 일반화 · 롤백 리허설"
      },
      {
        "id": "APP-1003",
        "title": "api 이전 2 — SSE · 나머지 컨트롤러 · 조립 모듈 정리"
      },
      {
        "id": "APP-995",
        "title": "노트 토픽의 realtime 이전"
      },
      {
        "id": "APP-1001",
        "title": "전사 STOMP·스케줄러·Soniox 의 realtime 이전 (M1)"
      },
      {
        "id": "APP-1002",
        "title": "api 이전 1 — note · proposal · analysis · workspace 컨트롤러"
      },
      {
        "id": "APP-989",
        "title": "영속 구현의 persistence 모듈 이전"
      }
    ],
    "duplicateOf": null
  }
}
```
