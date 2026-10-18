# APP-963 — core 이동 3 — analysis · project · agent 도메인

갱신: 2026-10-18

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-963/core-이동-3-analysis-project-agent-도메인)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 배경

분석·프로젝트·에이전트 도메인은 층 순서의 위쪽이다. 검토본 확정 경계가 정해진 뒤 옮긴다.

## 하는 것

- [ ] 남은 도메인을 같은 방식으로 공용 계층으로 옮긴다
- [ ] 이 초안이 바꾸는 규칙 문서를 같은 PR 에서 고친다

## 안 하는 것

* 영속 구현 이동

## 완료 기준

- [ ] 조립 모듈에 `domain/` 이 남지 않고 `application/` 에는 realtime 소속 파일(<issue id="2f76b342-8acb-4804-ab2e-bc0c33fce984" href="https://linear.app/minswon/issue/APP-1001/전사-stomp스케줄러soniox-클라이언트의-realtime-모듈-이전">APP-1001</issue> 이 이미 옮겼으면 없다)만 남는다
- [ ] <issue id="5bd3b775-41d3-4852-969e-a7e8efe9a79c" href="https://linear.app/minswon/issue/APP-964/경계-규칙-테스트-도메인-후방-import-순환-임시-규칙">APP-964</issue> 의 허용 목록에서 도메인 간 항목이 모두 빠진 상태로 규칙 테스트가 통과한다
- [ ] `./gradlew :core:build` 가 조립 모듈 클래스 없이 단독으로 통과한다
- [ ] 옮긴 파일의 내용이 바뀌지 않는다(`git diff -M --stat` 에서 이름 변경만 보이고, 내용이 바뀐 줄은 가시성·빌드 설정·규칙 문서뿐이며 이유가 적혀 있다)
- [ ] 기준선 대조(`docs/qa.md`)를 통과한다

## 위험과 열린 질문

대상 도메인의 `domain`·`application` 파일 수(`find src/main/kotlin/com/heymoa/{analysis,project,agentchat,agentcontext,agentdelegation}/{domain,application} -name '*.kt' | wc -l`)가 `docs/architecture.md` 가 정한 한 회차 100\~250파일 목표를 넘으면 도메인 묶음으로 나눠 여러 PR 로 올린다. 병행 브랜치가 건드리는 도메인이 있으면 그 도메인을 따로 떼어, 그 브랜치가 병합된 뒤에 올리는 묶음으로 둔다(착수 직전에 squash 를 아는 점검으로 센다). 나누는 순서는 아래 도메인이 위 도메인을 import 하지 않게 한다. 병행 브랜치가 같은 도메인의 파일을 바꾸고 있으면 착수 조건(병행 브랜치와의 충돌 범위 확인)을 닫은 뒤 병합한다. 프로젝트 브랜치를 `origin/dev` 에 다시 맞추고, 병행 브랜치와 겹치는 파일을 다시 세고, 먼저 병합될 순서를 확인하고, 충돌을 푼 뒤 전체 `./gradlew spotlessCheck build` 를 통과시킨다.

---

* 선행: <issue id="0d272b51-c88c-4a3c-81d8-3cf5f66b2559" href="https://linear.app/minswon/issue/APP-958/공용-계층-이동-2-note-proposal-diarization-transcriptionrealtime-소속-제외">APP-958</issue>, <issue id="974f0c61-3b0e-4c76-a374-bc49e851c799" href="https://linear.app/minswon/issue/APP-952/분석의-프로젝트-후방-의존-해소-읽기-포트-만료-정리-검토본-확정-경계">APP-952</issue>
* 후속: <issue id="764bfd4a-6283-40bd-844e-80fbda138272" href="https://linear.app/minswon/issue/APP-989/영속-구현의-영속-모듈-이전">APP-989</issue>, <issue id="a56f7bb8-cea2-4762-bc5f-be719ee6a157" href="https://linear.app/minswon/issue/APP-990/외부-어댑터의-모듈-이전">APP-990</issue>, <issue id="b032e49a-ab65-4676-8c7c-46e78d7bf483" href="https://linear.app/minswon/issue/APP-982/api-모듈-이전-응답-봉투-전역-예외-핸들러-보안-체인-인증-컨트롤러">APP-982</issue>
* PRD: docs `projects/PRO-57-하나의-boot-안에서-ws와-api-경계-분리/prd.md`

Source: PRO-57-I26 · docs `projects/PRO-57-하나의-boot-안에서-ws와-api-경계-분리/docs/issues/PRO-57-I26-core-cut-upper.md` @ `cf3a2a9`
```

### Linear 댓글 원문

#### 댓글 a08cd388-02bb-436e-b121-2ffc81ff2666

```json
{
  "id": "a08cd388-02bb-436e-b121-2ffc81ff2666",
  "attachments": [],
  "createdAt": "2026-10-07T17:53:19.239Z",
  "updatedAt": "2026-10-07T17:53:19.079Z",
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
PR: https://github.com/team-minswon/heymoa-server/pull/394 (3-1, squash 병합 `eea59094`) · https://github.com/team-minswon/heymoa-server/pull/395 (3-2, squash 병합 `afa68c87`)

**된 것**
- 대상 **342파일**(realtime 소속 0, 조립에 남긴 파일 0)이 한 회차 목표 250 을 넘어 층 순서(`LAYER_ORDER` 아래 → 위)대로 둘로 나눴습니다. 전부 `git mv`, 패키지·내용 불변:
  - 3-1 `analysis · project` 217파일(analysis 107·project 110)
  - 3-2 `agentchat · agentcontext · agentdelegation` 125파일(agentchat 77·agentcontext 12·agentdelegation 36)
- 내용을 바꾼 곳: `analysis/infra/ai/MeetingAnalysisPayloadFactory.kt`(3-1) — 모듈이 갈려 스마트 캐스트가 막혀 `val diarization = facts.diarization` 로 받게 고침(동작 동일) / `AGENTS.md`·`harness/rules/architecture.md` 모듈 절 / `docs/issues/APP-963-core-move-3-analysis-project-agent/plan.md`. `core/build.gradle.kts` 는 건드리지 않았습니다(새 라이브러리 요구 없음)
- **완료 기준**: 커밋마다 전체 `spotlessCheck build` 통과(3-1 3분 23초·3-2 3분 48초, kover 포함), `:core:build` 단독 통과(3-1 에서 확인, 3-2 는 전체 빌드에 포함). 조립 모듈의 `domain/` 에는 transcription 의 realtime 소속 2개(`UtteranceAccumulator`·`StreamClock`)만, `application/` 에는 transcription 17개(realtime 소속)와 `workspace/application/InvitationEmailConsumer.kt`(APP-951 에서 남긴 SES 예외 소비자)만 남았습니다
- **기준선 대조**(직전 `77daf750` 을 별도 워크트리에서 같은 방법으로 빌드해 맞댐): 계약 해시 동일(openapi3 `2f7b0792…a7f276`·asyncapi `56b8892c…b0a53`) / 테스트 목록 3028건 동일(감소·개명·실패 0) / 리스너 목록 동일
- 허용 목록 삭제·추가 0줄. `backward-imports.txt` 는 q-join 11줄만 남았고 영속 구현을 옮기는 I27(APP-989)에서 해소됩니다. `core-infra-imports.txt` 에 새로 걸린 줄 없음

**안 된 것**
- **인벤토리 두 줄의 순서가 달라졌습니다(기준선 불일치)**: `TranscriptAnalysisRunCompletedEvent` 의 같은 order(`2147483647` = `LOWEST_PRECEDENCE`) `AFTER_COMMIT` 리스너 둘의 호출 순서 #1·#2 가 바뀌었습니다. 해당 리스너는 `RequestMeetingAnalysisOnMeetingSettled`(core 로 이동)와 `TranscriptAnalysisPublishScheduler`(조립에 남음)이고, core 모듈 클래스가 조립 모듈보다 나중에 스캔되기 때문입니다. 둘은 서로의 결과를 읽지 않고 각자 executor 에 일을 넘기기만 해 동작은 같다고 판단했습니다. `@Order` 를 더하면 내용 변경이 생기고 `order=` 값도 달라져 하지 않았습니다. 이 순서를 `@Order` 로 고정할지는 모듈 컷 마무리(I33~I47) 때 결정합니다 — 완료 기준의 「인벤토리 동일」은 이 두 줄만큼 어긋납니다
- docker build 는 이 이슈에서 따로 돌리지 않았습니다(APP-951·958 에서 같은 방식으로 통과)

**설계와 달라진 것**
- 없습니다 (250 초과라 둘로 나눈 것은 이슈가 허용한 방식)

**남은 위험**
- 충돌 가능 파일: `architecture.md` 모듈 절, `AGENTS.md` 경로 표(APP-1001). 병행 브랜치가 이동 대상 파일을 고쳤다면 rename 감지로 대개 자동 병합되며 새 경로는 `core/src/main/kotlin/…`

※ PR 이 둘이라 Linear 에는 첨부가 둘 붙습니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-963",
  "uuid": "e047f677-7e03-4f14-8d78-a7b45906750b",
  "title": "core 이동 3 — analysis · project · agent 도메인",
  "projectMilestone": {
    "id": "fd0c75e1-b1b8-405d-bc39-cf85ae22c4a7",
    "name": "2단계 · 모듈 컷과 이전"
  },
  "priority": {
    "value": 2,
    "name": "High"
  },
  "url": "https://linear.app/minswon/issue/APP-963/core-이동-3-analysis-project-agent-도메인",
  "gitBranchName": "feature/app-963-core-이동-3-analysis-project-agent-도메인",
  "createdAt": "2026-10-07T11:06:15.445Z",
  "updatedAt": "2026-10-07T19:32:03.516Z",
  "archivedAt": null,
  "completedAt": "2026-10-07T17:52:53.442Z",
  "startedAt": "2026-10-07T17:29:34.426Z",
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
      "id": "c836bf82-230d-420f-a9d3-86080298931e",
      "title": "[APP-963] core 이동 3-2 — agentchat · agentcontext · agentdelegation",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/395"
    },
    {
      "id": "5b5f6639-07de-45de-82cb-e168c7942d3c",
      "title": "[APP-963] core 이동 3-1 — analysis · project",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/394"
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
      "startedAt": "2026-10-07T11:06:15.445Z",
      "endedAt": "2026-10-07T11:31:05.149Z"
    },
    {
      "state": {
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-10-07T11:31:05.149Z",
      "endedAt": "2026-10-07T17:29:34.451Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-07T17:29:34.451Z",
      "endedAt": "2026-10-07T17:52:53.463Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-07T17:52:53.463Z",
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
        "id": "APP-990",
        "title": "외부 어댑터의 infra 모듈 이전"
      },
      {
        "id": "APP-989",
        "title": "영속 구현의 persistence 모듈 이전"
      }
    ],
    "blockedBy": [
      {
        "id": "APP-958",
        "title": "core 이동 2 — note · proposal · diarization · transcription"
      }
    ],
    "relatedTo": [
      {
        "id": "APP-951",
        "title": "core 이동 1 — workspace · user · outbox · notification · auth · integration"
      },
      {
        "id": "APP-1001",
        "title": "전사 STOMP·스케줄러·Soniox 의 realtime 이전 (M1)"
      },
      {
        "id": "APP-964",
        "title": "경계 규칙 테스트 — 후방 import · 순환 · 새 엔티티 금지"
      },
      {
        "id": "APP-993",
        "title": "realtime 소속 판정과 커널 목록"
      },
      {
        "id": "APP-973",
        "title": "core 이동 0 — realtime 이 쓰는 커널"
      }
    ],
    "duplicateOf": null
  }
}
```
