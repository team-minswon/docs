# APP-1002 — api 이전 1 — note · proposal · analysis · workspace 컨트롤러

갱신: 2026-10-18

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1002/api-이전-1-note-proposal-analysis-workspace-컨트롤러)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 배경

REST 컨트롤러와 응답 DTO 가 도메인 패키지 안에 있어 realtime 코드와 같은 모듈이다. 도메인 묶음 단위로 옮긴다.

## 하는 것

- [ ] 위 도메인의 컨트롤러·요청·응답 DTO 를 api 모듈로 옮긴다. 응답 DTO 가 domain 타입을 직접 쓰는 것은 그대로 둔다(api→공용 의존은 허용 방향)
- [ ] 이 초안이 바꾸는 규칙 문서를 같은 PR 에서 고친다

## 안 하는 것

* 계약 변경
* 경로 재배치

## 완료 기준

- [ ] 같은 `dev` 커밋에서 이동 전·후를 각각 빌드해 `./gradlew clean openapi3` 산출물을 비교하면 차이가 없다
- [ ] api 소스에 realtime 소속 패키지 import 가 없고 `./gradlew :api:build` 가 공용 계층만으로 통과한다
- [ ] 옮긴 파일의 내용이 바뀌지 않는다(`git diff -M --stat` 에서 이름 변경만 보이고, 내용이 바뀐 줄은 가시성·빌드 설정·규칙 문서뿐이며 이유가 적혀 있다)
- [ ] 기준선 대조(`docs/qa.md`)를 통과한다

## 위험과 열린 질문

병행 중인 내부 REST 작업과 같은 파일을 이동하므로 착수 조건(병행 브랜치와의 충돌 범위 확인)을 닫은 뒤 병합한다. 프로젝트 브랜치를 `origin/dev` 에 다시 맞추고, 병행 브랜치와 겹치는 파일을 다시 세고, 먼저 병합될 순서를 확인하고, 충돌을 푼 뒤 전체 `./gradlew spotlessCheck build` 를 통과시킨다.

---

* 선행: <issue id="b032e49a-ab65-4676-8c7c-46e78d7bf483" href="https://linear.app/minswon/issue/APP-982/api-모듈-이전-응답-봉투-전역-예외-핸들러-보안-체인-인증-컨트롤러">APP-982</issue>
* 후속: <issue id="26187e37-3933-42c5-b635-b3de905ac5aa" href="https://linear.app/minswon/issue/APP-1003/api-모듈-이전-2-sse-나머지-컨트롤러-조립-모듈-정리">APP-1003</issue>
* PRD: docs `projects/PRO-57-하나의-boot-안에서-ws와-api-경계-분리/prd.md`

Source: PRO-57-I32 · docs `projects/PRO-57-하나의-boot-안에서-ws와-api-경계-분리/docs/issues/PRO-57-I32-api-move-1.md` @ `cf3a2a9`
```

### Linear 댓글 원문

#### 댓글 be917dfb-d96b-4946-9cfb-9ce635d3c4be

```json
{
  "id": "be917dfb-d96b-4946-9cfb-9ce635d3c4be",
  "attachments": [],
  "createdAt": "2026-10-07T19:49:29.086Z",
  "updatedAt": "2026-10-07T19:49:28.894Z",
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
PR: https://github.com/team-minswon/heymoa-server/pull/401 (프로젝트 브랜치에 squash 병합 `025e808f`)

**된 것**
- note·proposal·analysis·workspace 의 `presentation/api` **93개**(컨트롤러와 요청·응답 DTO)를 `git mv` 로 `api/src/main/kotlin/<같은 경로>` 에 옮겼습니다. 파일 내용·패키지 불변, 250개를 넘지 않아 한 커밋
- `harness/rules/architecture.md`·`AGENTS.md` 에 소속 문장을 한 문장씩 추가했고 `api/build.gradle.kts` 는 건드리지 않았습니다. 기록은 `docs/issues/APP-1002-api-controllers-note-proposal-analysis-workspace/plan.md`
- 스케줄러는 APP-998 이 먼저 api 로 옮겼습니다(이슈 본문은 조립에 남는 것으로 되어 있었으나 plan 문구만 맞춤)
- **의존 닫힘**: 이동 묶음의 고유 import 237개 중 조립 모듈에 남은 파일을 가리키는 것은 0건이고, core·realtime·persistence·infra 에서 이동 묶음을 import 하는 곳도 0건입니다. `:api:compileKotlin` 이 core 만으로 통과
- **이동 전·후 비교**(이동 전은 `375cb2c6` 을 별도 워크트리에서 같은 방식으로 빌드한 값, 워크트리는 삭제): 테스트 목록 3024건 diff 없음(감소·개명 0) / 리스너 66줄 동일 / 인벤토리 1473줄 동일 / `contract.sh` 로 만든 `clean openapi3` 산출물 차이 없음(openapi3 `2f7b0792…a7f276`·asyncapi `56b8892c…b0a53`)
- `ModuleBoundaryRuleTest`·`CommonOwnershipRuleTest`·`BoundaryRuleTest`·`PackageLayoutTest`·`RealtimeOwnershipRuleTest` 가 전체 빌드 안에서 통과. DocsTest: `AbstractWebTest` 와 `@MockkBean(types)` 목록은 바꾸지 않았고 슬라이스 시험도 그대로 통과
- kover 리포트에 `WorkspaceController` 등 api 클래스가 포함, 실행 jar 의 `BOOT-INF/lib/api.jar` 에 4개 도메인 컨트롤러 6개 클래스, `docker build` 통과
- 프로젝트 브랜치 head(`698390ba`, APP-998 병합 후) 위로 rebase 한 뒤 `spotlessCheck build` 전체 통과
- 허용 목록 삭제·추가 0줄

**안 된 것**
- 단일 jar 를 따로 띄워 health UP 을 확인하지는 않았습니다. 전체 빌드 안의 `@SpringBootTest`(`ContextInventoryIT`와 인수 테스트)가 같은 클래스패스로 전체 컨텍스트를 올려 통과했습니다
- 테스트 파일은 이동하지 않아 조립 test 에 남아 있습니다(I34 이후)

**설계와 달라진 것**
- 없습니다

**남은 위험**
- `architecture.md` 모듈 절(한 줄짜리 거대 문단)과 `AGENTS.md` 경로 표 한 줄을 APP-987 이 같이 고칩니다. rebase 에서 `architecture.md` 가 한 번 충돌해 HEAD 쪽 문단을 두고 APP-1002 문장을 APP-982 문장 뒤에 다시 붙여 풀었으며, APP-987 이 이 줄을 고치면 같은 방식으로 합쳐야 합니다
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1002",
  "uuid": "13f059a2-e9a2-41b3-965b-4a0404f6ccfe",
  "title": "api 이전 1 — note · proposal · analysis · workspace 컨트롤러",
  "projectMilestone": {
    "id": "fd0c75e1-b1b8-405d-bc39-cf85ae22c4a7",
    "name": "2단계 · 모듈 컷과 이전"
  },
  "priority": {
    "value": 2,
    "name": "High"
  },
  "url": "https://linear.app/minswon/issue/APP-1002/api-이전-1-note-proposal-analysis-workspace-컨트롤러",
  "gitBranchName": "feature/app-1002-api-이전-1-note-proposal-analysis-workspace-컨트롤러",
  "createdAt": "2026-10-07T11:07:30.311Z",
  "updatedAt": "2026-10-07T19:49:30.369Z",
  "archivedAt": null,
  "completedAt": "2026-10-07T19:49:30.343Z",
  "startedAt": "2026-10-07T19:18:09.827Z",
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
      "id": "c6e51189-c0f0-4feb-939f-3ff664ab6891",
      "title": "[APP-1002] api 이전 1 — note · proposal · analysis · workspace 컨트롤러",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/401"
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
      "startedAt": "2026-10-07T11:07:30.311Z",
      "endedAt": "2026-10-07T11:30:46.087Z"
    },
    {
      "state": {
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-10-07T11:30:46.087Z",
      "endedAt": "2026-10-07T19:18:09.846Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-07T19:18:09.846Z",
      "endedAt": "2026-10-07T19:49:30.363Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-07T19:49:30.363Z",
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
        "id": "APP-1003",
        "title": "api 이전 2 — SSE · 나머지 컨트롤러 · 조립 모듈 정리"
      }
    ],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-990",
        "title": "외부 어댑터의 infra 모듈 이전"
      }
    ],
    "duplicateOf": null
  }
}
```
