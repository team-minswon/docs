# APP-951 — core 이동 1 — workspace · user · outbox · notification · auth · integration

갱신: 2026-10-18

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-951/core-이동-1-workspace-user-outbox-notification-auth-integration)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 배경

도메인 모델과 유스케이스(application)가 아직 조립 모듈에 있어 api 와 realtime 이 공용 계층만 의존할 수 없다. 도메인 층 순서의 아래부터 옮긴다. realtime 이 import 하는 공용 파일(커널)은 <issue id="b10d0e88-f084-498c-bd5a-a4947dcaaeb4" href="https://linear.app/minswon/issue/APP-973/공용-계층-이동-0-realtime-이-쓰는-커널노트-전사-워크스페이스-멤버십-공통-타입">APP-973</issue> 이 먼저 옮겼으므로 여기서는 나머지를 옮긴다.

## 하는 것

- [ ] `common` 중 <issue id="b10d0e88-f084-498c-bd5a-a4947dcaaeb4" href="https://linear.app/minswon/issue/APP-973/공용-계층-이동-0-realtime-이-쓰는-커널노트-전사-워크스페이스-멤버십-공통-타입">APP-973</issue> 이 옮기지 않은 공용 계층 소속(<issue id="5e63624d-1223-45ff-98b6-f64e453499d8" href="https://linear.app/minswon/issue/APP-988/common-해체-1-순수-타입-이동">APP-988</issue>·<issue id="8e93db0f-83dd-40e8-b322-5327c3c55d02" href="https://linear.app/minswon/issue/APP-986/common-해체-2-api-공용-설정의-소속-정리">APP-986</issue> 이 정한 예외 기반 타입·불변식·정규화, `DbConstraint`·`afterCommit`, 엔티티가 상속하는 감사 필드 기반 타입, 공용 설정 타입)을 먼저 옮긴다. 아래 도메인의 엔티티·유스케이스가 이것을 import 한다
- [ ] 아래 도메인(workspace · user · outbox · notification · auth · integration)의 `domain`·`application` 아래 도메인 모델·유스케이스·포트·이벤트 타입·예외를 공용 계층으로 옮긴다(<issue id="b10d0e88-f084-498c-bd5a-a4947dcaaeb4" href="https://linear.app/minswon/issue/APP-973/공용-계층-이동-0-realtime-이-쓰는-커널노트-전사-워크스페이스-멤버십-공통-타입">APP-973</issue> 이 옮긴 워크스페이스 멤버십 파일은 이미 공용 계층에 있다). 엔티티는 JPA 어노테이션을 가진 채 임시로 함께 간다. `presentation`·`infra` 는 조립 모듈에 남긴다
- [ ] 이 초안이 바꾸는 규칙 문서를 같은 PR 에서 고친다

## 안 하는 것

* 영속 구현 이동(영속 컷)

## 완료 기준

- [ ] `./gradlew :core:build` 가 조립 모듈 클래스 없이 단독으로 통과한다
- [ ] 새 JPA 엔티티를 공용 계층에 추가하면 <issue id="5bd3b775-41d3-4852-969e-a7e8efe9a79c" href="https://linear.app/minswon/issue/APP-964/경계-규칙-테스트-도메인-후방-import-순환-임시-규칙">APP-964</issue> 의 임시 규칙 테스트가 실패한다
- [ ] 옮긴 파일의 내용이 바뀌지 않는다(`git diff -M --stat` 에서 이름 변경만 보이고, 내용이 바뀐 줄은 가시성·빌드 설정·규칙 문서뿐이며 이유가 적혀 있다)
- [ ] 기준선 대조(`docs/qa.md`)를 통과한다

## 위험과 열린 질문

대량 이름 변경이다. 파일 내용이 바뀌지 않으므로 리뷰는 `git diff -M --stat` 으로 한다. 한 PR 이 감당 안 되면 도메인 묶음으로 나누되 아래 도메인이 위 도메인을 import 하지 않는 순서를 따른다. 병행 브랜치가 같은 도메인의 파일을 바꾸고 있으면 착수 조건(병행 브랜치와의 충돌 범위 확인)을 닫은 뒤 병합한다. 프로젝트 브랜치를 `origin/dev` 에 다시 맞추고, 병행 브랜치와 겹치는 파일을 다시 세고, 먼저 병합될 순서를 확인하고, 충돌을 푼 뒤 전체 `./gradlew spotlessCheck build` 를 통과시킨다.

---

* 선행: <issue id="4d53b952-449d-4696-b450-92ad38279a96" href="https://linear.app/minswon/issue/APP-1000/빈-모듈-선언-의존-방향-설정-querydslksp-수직-절편">APP-1000</issue>, <issue id="70ad4c94-aa39-4ca2-a9f7-d49d429ba07e" href="https://linear.app/minswon/issue/APP-974/application-의-설정-타입-직접-의존-끊기-properties-실행기-이름-상수">APP-974</issue>, <issue id="bede7c1a-c857-4f4c-b285-69f3dffb8823" href="https://linear.app/minswon/issue/APP-957/초대-알림-이벤트화-인증-연동-접점-정리">APP-957</issue>, <issue id="8e93db0f-83dd-40e8-b322-5327c3c55d02" href="https://linear.app/minswon/issue/APP-986/common-해체-2-api-공용-설정의-소속-정리">APP-986</issue>, <issue id="393db1cc-2e97-4e8c-8ed9-98e97f5ed0dc" href="https://linear.app/minswon/issue/APP-967/후방-의존-해소-전사-조회의-화자-분리-합성-임시-참여자-연동">APP-967</issue>, <issue id="ce7b4f58-cc3b-4764-ae94-c7cf8b4ef426" href="https://linear.app/minswon/issue/APP-972/application-의-지표수명주기-로그-보조-직접-의존-끊기">APP-972</issue>, <issue id="823a6b9a-71c2-4520-ad06-7ddd99919b03" href="https://linear.app/minswon/issue/APP-977/application-의-외부-클라이언트-직접-의존-끊기-ai-화자-분리-도구-연동-채팅-스트림-인증-흐름-포트">APP-977</issue>, <issue id="b10d0e88-f084-498c-bd5a-a4947dcaaeb4" href="https://linear.app/minswon/issue/APP-973/공용-계층-이동-0-realtime-이-쓰는-커널노트-전사-워크스페이스-멤버십-공통-타입">APP-973</issue>
* 후속: <issue id="0d272b51-c88c-4a3c-81d8-3cf5f66b2559" href="https://linear.app/minswon/issue/APP-958/공용-계층-이동-2-note-proposal-diarization-transcriptionrealtime-소속-제외">APP-958</issue>
* PRD: docs `projects/PRO-57-하나의-boot-안에서-ws와-api-경계-분리/prd.md`

Source: PRO-57-I24 · docs `projects/PRO-57-하나의-boot-안에서-ws와-api-경계-분리/docs/issues/PRO-57-I24-core-cut-lower.md` @ `cf3a2a9`
```

### Linear 댓글 원문

#### 댓글 b1610852-b13d-4511-ab99-ac60f7748bac

```json
{
  "id": "b1610852-b13d-4511-ab99-ac60f7748bac",
  "attachments": [],
  "createdAt": "2026-10-07T17:12:08.054Z",
  "updatedAt": "2026-10-07T17:12:07.986Z",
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
PR: https://github.com/team-minswon/heymoa-server/pull/392 (프로젝트 브랜치에 squash 병합 `5d2b875a`)

**된 것**
- **180개 파일**(`shared` 잔여 24개 + workspace·user·outbox·notification·auth·integration 의 `domain`·`application` 156개)을 `git mv` 로 `core/src/main/kotlin/<같은 경로>` 에 옮겼습니다. 패키지·내용 불변, 179건이 순수 rename(400개 기준에 걸리지 않아 쪼개지 않음). `git diff -M --numstat` 에서 내용이 바뀐 이동 파일은 0건
- 이슈의 「`common` 중 공용 계층 소속을 먼저 옮긴다」는 APP-986 이 이미 `common` 을 `shared` 로 정리해 둔 상태라 `common` 에는 옮길 파일이 없었고, `shared` 잔여분 이동으로 대체됐습니다
- 조립 모듈에 남긴 파일 1건: `workspace/application/InvitationEmailConsumer.kt` — SES 예외(`AwsServiceException`·`SdkException`)를 직접 잡아 core 로 가면 AWS SDK 를 core 에 선언해야 합니다. 포트로 풀지 않고 조립에 두었고 이유를 plan 에 적었습니다(core 로 가려면 포트가 먼저 필요)
- `core/build.gradle.kts` 에 `jackson-databind`(tools.jackson)·`starter-validation`·`spring-security-oauth2-jose`·`spring-web` 을 직접 선언했습니다(조립 모듈이 이미 같은 버전으로 쓰던 의존, 새 의존성 아님). `DesktopBrowserAuthHandler.kt`(조립)는 다른 모듈의 공개 프로퍼티가 스마트 캐스트되지 않아 `workspaceId`·`provider` 를 지역 변수로 받게 고쳤습니다(동작 동일)
- `architecture.md`·`AGENTS.md` 의 모듈 절·경로 표 갱신, plan: `docs/issues/APP-951-core-move-1-workspace-user-outbox-notification-auth-integration/plan.md`
- **완료 기준**: `:core:build` 가 조립 모듈 클래스 없이 단독 통과(컴파일러가 알려 준 조립 의존 파일은 `InvitationEmailConsumer` 하나) / `core-infra-imports.txt` 에 새로 걸린 줄 없음(`AuditableEntity` 한 줄 그대로) / `ContextInventoryIT`·`EventListenerTimingBaselineTest`·`RealtimeOwnershipRuleTest`·`common-ownership.txt` 분류표 규칙 테스트 통과 / kover 는 루트의 `kover(project(":core"))` 로 옮긴 클래스가 집계에 포함 / `docker build -f deploy/app/Dockerfile .` 통과
- 프로젝트 브랜치 head(`bc9eb312`, APP-995 병합 후) 위로 rebase(`architecture.md` 모듈 절 충돌 하나를 두 문장 합쳐 해소)한 뒤 `clean spotlessCheck build` 전체 통과(3분 46초)
- **기준선 대조**: 계약 해시 동일(openapi3 `2f7b0792…`·asyncapi `56b8892c…`, 이동 직전 커밋과 이동 후를 `contract.sh` 로 각각 빌드해 맞댐). 테스트 목록 3028건이 이동 직전 커밋과 동일(감소·개명 0건. 기준선 파일과 직접 맞대면 보이는 19건은 APP-972 가 옮긴 `*MetricsTest` 3개 클래스). 리스너 66줄·인벤토리도 이동 직전과 동일
- 허용 목록 삭제 0줄·추가 0줄(파일 위치만 바뀌고 import 는 그대로라 `backward-imports.txt` 가 읽는 간선도 같음)

**안 된 것**
- 새 엔티티를 공용 계층에 추가하면 규칙이 실패한다는 확인은 APP-973 이 한 것이라 이번에는 새로 시험하지 않았습니다
- 첫 rebase 후 빌드는 KSP 증분 캐시(`Number of loaded files in snapshots differs`)로 8초 만에 실패했고 `kspCaches` 를 지우고 `clean` 빌드로 통과했습니다(코드 문제 아님)

**설계와 달라진 것**
- `common` 선행 이동이 `shared` 잔여분 이동으로 대체됐고 `InvitationEmailConsumer` 는 대상(`application`)인데도 조립에 남겼습니다

**남은 위험**
- core 가 이제 `spring-web`·`oauth2-jose`·`validation` 을 봅니다. `application` 이 `JwtDecoder`·`UriComponentsBuilder` 를 직접 쓰는 것은 후속에서 포트나 Result 로 풀 후보이고 현재 규칙은 막지 않습니다
- 충돌 가능 파일: `architecture.md` 모듈 절, `AGENTS.md` 경로 표, `core/build.gradle.kts`, 이동한 여섯 도메인의 `domain`·`application` 파일을 수정하는 브랜치(새 경로는 `core/src/main/kotlin/…`)
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-951",
  "uuid": "077f66c4-1f78-43c0-822d-2e2fafc2da0c",
  "title": "core 이동 1 — workspace · user · outbox · notification · auth · integration",
  "projectMilestone": {
    "id": "fd0c75e1-b1b8-405d-bc39-cf85ae22c4a7",
    "name": "2단계 · 모듈 컷과 이전"
  },
  "priority": {
    "value": 2,
    "name": "High"
  },
  "url": "https://linear.app/minswon/issue/APP-951/core-이동-1-workspace-user-outbox-notification-auth-integration",
  "gitBranchName": "feature/app-951-core-이동-1-workspace-user-outbox-notification-auth",
  "createdAt": "2026-10-07T11:06:01.927Z",
  "updatedAt": "2026-10-07T17:53:19.635Z",
  "archivedAt": null,
  "completedAt": "2026-10-07T17:11:53.241Z",
  "startedAt": "2026-10-07T16:43:43.068Z",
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
      "id": "819a9069-6077-4291-83f9-6e8d2e387e89",
      "title": "[APP-951] core 이동 1 — workspace · user · outbox · notification · auth · integration",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/392"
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
      "startedAt": "2026-10-07T11:06:01.927Z",
      "endedAt": "2026-10-07T11:30:43.791Z"
    },
    {
      "state": {
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-10-07T11:30:43.791Z",
      "endedAt": "2026-10-07T16:43:43.092Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-07T16:43:43.092Z",
      "endedAt": "2026-10-07T17:11:53.354Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-07T17:11:53.354Z",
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
        "id": "APP-958",
        "title": "core 이동 2 — note · proposal · diarization · transcription"
      }
    ],
    "blockedBy": [
      {
        "id": "APP-973",
        "title": "core 이동 0 — realtime 이 쓰는 커널"
      }
    ],
    "relatedTo": [
      {
        "id": "APP-964",
        "title": "경계 규칙 테스트 — 후방 import · 순환 · 새 엔티티 금지"
      },
      {
        "id": "APP-963",
        "title": "core 이동 3 — analysis · project · agent 도메인"
      },
      {
        "id": "APP-995",
        "title": "노트 토픽의 realtime 이전"
      },
      {
        "id": "APP-993",
        "title": "realtime 소속 판정과 커널 목록"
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
