# APP-1003 — api 이전 2 — SSE · 나머지 컨트롤러 · 조립 모듈 정리

갱신: 2026-10-18

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1003/api-이전-2-sse-나머지-컨트롤러-조립-모듈-정리)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 배경

채팅 SSE 와 나머지 도메인의 컨트롤러·DTO 가 조립 모듈에 있다. 공용 보안 체인은 <issue id="b032e49a-ab65-4676-8c7c-46e78d7bf483" href="https://linear.app/minswon/issue/APP-982/api-모듈-이전-응답-봉투-전역-예외-핸들러-보안-체인-인증-컨트롤러">APP-982</issue>, MCP·OAuth 는 <issue id="10122ce4-2ec0-4dcb-b5fe-604491b8f840" href="https://linear.app/minswon/issue/APP-987/api-모듈-이전-mcp-oauth-인가-서버-에이전트-위임-컨트롤러">APP-987</issue>, 큐 소비자·스케줄러는 <issue id="c8ba8596-2332-4cfd-afe9-97206bab7c5d" href="https://linear.app/minswon/issue/APP-998/api-모듈-이전-큐-소비자-스케줄러realtime-소속-제외">APP-998</issue> 가 먼저 옮겼다.

## 하는 것

- [ ] PRD 가 정한 api 소속 중 남은 것(채팅 SSE 와 스트림 펌프, agentchat·agentcontext·integration·diarization·notification·project·user 와 전사 REST 의 컨트롤러·DTO)을 api 모듈로 옮긴다
- [ ] 이동이 끝난 조립 모듈에 `Application` 과 설정·리소스만 남는지 확인한다
- [ ] 이 초안이 바꾸는 규칙 문서를 같은 PR 에서 고친다

## 안 하는 것

* 계약 변경
* 보안 체인·MCP·OAuth·스케줄러·소비자 이동(<issue id="b032e49a-ab65-4676-8c7c-46e78d7bf483" href="https://linear.app/minswon/issue/APP-982/api-모듈-이전-응답-봉투-전역-예외-핸들러-보안-체인-인증-컨트롤러">APP-982</issue>, <issue id="10122ce4-2ec0-4dcb-b5fe-604491b8f840" href="https://linear.app/minswon/issue/APP-987/api-모듈-이전-mcp-oauth-인가-서버-에이전트-위임-컨트롤러">APP-987</issue>, <issue id="c8ba8596-2332-4cfd-afe9-97206bab7c5d" href="https://linear.app/minswon/issue/APP-998/api-모듈-이전-큐-소비자-스케줄러realtime-소속-제외">APP-998</issue>)

## 완료 기준

- [ ] 같은 `dev` 커밋에서 이동 전·후를 각각 빌드해 `./gradlew clean openapi3` 산출물과 `asyncapi.yml` 을 비교하면 차이가 없다
- [ ] 조립 모듈 `src/main/kotlin` 에 `presentation`·`domain`·`application` 아래 소스가 없고 `Application` 과 설정 클래스만 있다
- [ ] api 모듈에서 realtime 모듈 클래스를, realtime 모듈에서 api 모듈 클래스를 일부러 import 하면 `./gradlew build` 가 컴파일 오류로 실패한다(모든 클래스가 이동한 상태의 Q5 재확인, PRD 핵심 기준)
- [ ] 옮긴 파일의 내용이 바뀌지 않는다(`git diff -M --stat` 에서 이름 변경만 보이고, 내용이 바뀐 줄은 가시성·빌드 설정·규칙 문서뿐이며 이유가 적혀 있다)
- [ ] 기준선 대조(`docs/qa.md`)를 통과한다

## 위험과 열린 질문

병행 중인 내부 REST 작업과 같은 파일을 이동하므로 착수 조건(병행 브랜치와의 충돌 범위 확인)을 닫은 뒤 병합한다. 프로젝트 브랜치를 `origin/dev` 에 다시 맞추고, 병행 브랜치와 겹치는 파일을 다시 세고, 먼저 병합될 순서를 확인하고, 충돌을 푼 뒤 전체 `./gradlew spotlessCheck build` 를 통과시킨다.

---

* 선행: <issue id="13f059a2-e9a2-41b3-965b-4a0404f6ccfe" href="https://linear.app/minswon/issue/APP-1002/api-모듈-이전-1-note-proposal-analysis-workspace-컨트롤러와-dto">APP-1002</issue>, <issue id="10122ce4-2ec0-4dcb-b5fe-604491b8f840" href="https://linear.app/minswon/issue/APP-987/api-모듈-이전-mcp-oauth-인가-서버-에이전트-위임-컨트롤러">APP-987</issue>, <issue id="c8ba8596-2332-4cfd-afe9-97206bab7c5d" href="https://linear.app/minswon/issue/APP-998/api-모듈-이전-큐-소비자-스케줄러realtime-소속-제외">APP-998</issue>, <issue id="764bfd4a-6283-40bd-844e-80fbda138272" href="https://linear.app/minswon/issue/APP-989/영속-구현의-영속-모듈-이전">APP-989</issue>
* 후속: <issue id="34a8f2ea-6311-462a-94f8-3aa0240d8b07" href="https://linear.app/minswon/issue/APP-955/테스트-지원-코드-분리-문서-응답-빌더-엔티티-저장-준비-컨테이너-초기화-stomp-목-서버">APP-955</issue>, <issue id="1ae7fcd1-8840-4e03-ad46-c99dc516574a" href="https://linear.app/minswon/issue/APP-965/테스트-이동-2-api-모듈-계약-생성-집계">APP-965</issue>, <issue id="8dc33aa9-a63a-4763-a537-df356903d358" href="https://linear.app/minswon/issue/APP-979/팀-구현-규칙-반영-모듈-구조-의존-방향-새-코드의-위치-테스트-배치">APP-979</issue>
* PRD: docs `projects/PRO-57-하나의-boot-안에서-ws와-api-경계-분리/prd.md`

Source: PRO-57-I33 · docs `projects/PRO-57-하나의-boot-안에서-ws와-api-경계-분리/docs/issues/PRO-57-I33-api-move-2.md` @ `cf3a2a9`
```

### Linear 댓글 원문

#### 댓글 c8d5d746-70bd-4378-baed-c28fb1db8257

```json
{
  "id": "c8d5d746-70bd-4378-baed-c28fb1db8257",
  "attachments": [],
  "createdAt": "2026-10-07T20:20:41.008Z",
  "updatedAt": "2026-10-07T20:20:40.953Z",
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
PR: https://github.com/team-minswon/heymoa-server/pull/403 (프로젝트 브랜치에 squash 병합 `450b100e`) — **api↔realtime 최종 컴파일 차단 성립(PRD 핵심 기준 Q5 재확인)**

**된 것**
- 조립 모듈의 `presentation/api` **63개**와 `workspace/application/InvitationEmailConsumer.kt` 1개, 합 **64개**를 `git mv` 로 `api/src/main/kotlin/<같은 경로>` 에 옮겼습니다(내용 변경 없이 rename 만, 250개 미만이라 한 커밋): 채팅 SSE 와 스트림 펌프 `AgentChatStreamPump`, agentcontext·diarization·integration·notification·project·user 와 전사 REST 의 컨트롤러·DTO
- **조립 모듈의 `src/main/kotlin` 에는 `Application`·`ClockConfig`·`SchedulingConfig` 셋만 남았습니다**(`presentation`·`domain`·`application` 아래 소스 없음)
- `InvitationEmailConsumer`: SES 예외를 직접 잡아 core 로 못 가므로 api 로 보냈습니다. 경로를 `workspace/application` 으로 둬도 규칙 테스트(`ModuleBoundaryRuleTest`·`BoundaryRuleTest`·`PackageLayoutTest`·CommonOwnership)가 통과해 경로는 바꾸지 않았습니다
- **루트 `build.gradle.kts`**: `implementation(project(":api"))` 를 `runtimeOnly(project(":api"))` + `testImplementation(project(":api"))` 로 바꿨습니다. 조립 main 이 api 를 import 하지 않아 그대로 컴파일됩니다
- `architecture.md` 모듈 절·표와 `AGENTS.md` 경로 표 갱신, `docs/issues/APP-1003-api-sse-remaining-assembly-cleanup/` 에 `plan.md`·`compile-block.sh`
- **최종 컴파일 차단(양방향, 임시 import 후 원복)**: api→realtime · realtime→api · 조립 main→api · 조립 main→realtime **네 방향 모두 `Unresolved reference`** 로 막히고, 되돌리면 통과(`compile-block.sh`)
- **모듈 의존(오케스트레이터가 `gradlew dependencies --configuration` 으로 직접 확인)**: `:api`·`:realtime`·`:infra`·`:persistence` 의 runtimeClasspath 에 프로젝트 의존은 `:core` 하나뿐 / 루트 compileClasspath 의 프로젝트 의존은 `core`·`infra`·`persistence`(api·realtime 없음) / 루트 runtimeClasspath 에는 `api`·`core`·`infra`·`persistence`·`realtime`
- **단일 jar 기동(오케스트레이터가 직접 확인)**: `docker build -f deploy/app/Dockerfile .` 통과(44초) 후 임시 PostgreSQL 16·Valkey 8 과 `local` 프로필로 기동 — `/actuator/health` UP(기동 약 10초), WebSocket 쿠키 없이 401 · 쿠키 있으면 101 · STOMP `CONNECTED`, 무인증 `/v1/users/me`·`/internal/x`·`/mcp` 401, 로그 ERROR/Exception 0줄, Flyway 81건 검증. 임시 컨테이너·이미지는 삭제
- `bootJar` 에 `api.jar`·`realtime.jar`·`core.jar`·`persistence.jar`·`infra.jar` 모두 포함
- 계약 해시 동일(openapi3 `2f7b0792…`·asyncapi `56b8892c…`, `contract.sh`), 테스트 목록에서 사라진 이름 0건·실패·건너뜀 0건, 허용 목록 삭제·추가 0줄. 리스너·인벤토리 차이는 형제 이슈 것뿐이고 이번에 옮긴 컨트롤러·펌프·소비자의 줄은 변화 없음
- 프로젝트 브랜치 head(`47d37faf`) 위에서 `clean spotlessCheck build` 전체 통과(3분 30초)

**안 된 것**
- kover 리포트를 따로 열어보지 않았습니다(루트 kover 선언이 이미 모든 모듈을 포함, APP-990·982 에서 api 클래스 집계 확인)
- 에이전트의 `:api:dependencies` 확인이 zsh 변수 확장 오류로 실행되지 않았고 위 의존 확인으로 대체했습니다
- `templates/email/invitation.html`·`ValidationMessages.properties` 는 조립 모듈 `src/main/resources` 에 그대로 남겼습니다(이슈 범위 밖). api 를 따로 띄우는 단계에서 같이 옮겨야 합니다

**설계와 달라진 것**
- 없습니다

**남은 위험**
- 충돌 가능 파일: `architecture.md` 모듈 절, `AGENTS.md` 경로 표, 루트 `build.gradle.kts`
- 이 이슈로 2단계(모듈 컷과 이전)의 코드 이동이 끝났습니다. 남은 것은 3단계(테스트 이동·영속 분리·팀 규칙·최종 점검)이고, 그중 최종 점검(I47·I59)에서 교차 기동 헬스 줄·lab 의 OAuth 흐름·로그 키를 다시 확인합니다
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1003",
  "uuid": "26187e37-3933-42c5-b635-b3de905ac5aa",
  "title": "api 이전 2 — SSE · 나머지 컨트롤러 · 조립 모듈 정리",
  "projectMilestone": {
    "id": "fd0c75e1-b1b8-405d-bc39-cf85ae22c4a7",
    "name": "2단계 · 모듈 컷과 이전"
  },
  "priority": {
    "value": 2,
    "name": "High"
  },
  "url": "https://linear.app/minswon/issue/APP-1003/api-이전-2-sse-나머지-컨트롤러-조립-모듈-정리",
  "gitBranchName": "feature/app-1003-api-이전-2-sse-나머지-컨트롤러-조립-모듈-정리",
  "createdAt": "2026-10-07T11:07:37.218Z",
  "updatedAt": "2026-10-07T20:20:20.417Z",
  "archivedAt": null,
  "completedAt": "2026-10-07T20:20:20.372Z",
  "startedAt": "2026-10-07T19:56:51.664Z",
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
      "id": "ccfc2084-a732-45e5-8228-e86f470460cb",
      "title": "[APP-1003] api 이전 2 — SSE · 나머지 컨트롤러 · 조립 모듈 정리",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/403"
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
      "startedAt": "2026-10-07T11:07:37.218Z",
      "endedAt": "2026-10-07T11:30:48.994Z"
    },
    {
      "state": {
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-10-07T11:30:48.994Z",
      "endedAt": "2026-10-07T19:56:51.681Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-07T19:56:51.681Z",
      "endedAt": "2026-10-07T20:20:20.401Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-07T20:20:20.401Z",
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
    "blocks": [
      {
        "id": "APP-979",
        "title": "팀 구현 규칙 반영 — 모듈 구조 · 의존 방향 · 새 코드 위치"
      }
    ],
    "blockedBy": [
      {
        "id": "APP-1002",
        "title": "api 이전 1 — note · proposal · analysis · workspace 컨트롤러"
      },
      {
        "id": "APP-989",
        "title": "영속 구현의 persistence 모듈 이전"
      }
    ],
    "relatedTo": [
      {
        "id": "APP-1001",
        "title": "전사 STOMP·스케줄러·Soniox 의 realtime 이전 (M1)"
      },
      {
        "id": "APP-990",
        "title": "외부 어댑터의 infra 모듈 이전"
      }
    ],
    "duplicateOf": null
  }
}
```
