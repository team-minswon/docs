# APP-958 — core 이동 2 — note · proposal · diarization · transcription

갱신: 2026-10-18

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-958/core-이동-2-note-proposal-diarization-transcription)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 배경

회의·전사·화자 분리·제안 도메인은 서로 얽혀 있어 앞 단계의 후방 의존 해소가 끝나야 옮길 수 있다. realtime 이 import 하는 공용 파일(커널)은 <issue id="b10d0e88-f084-498c-bd5a-a4947dcaaeb4" href="https://linear.app/minswon/issue/APP-973/공용-계층-이동-0-realtime-이-쓰는-커널노트-전사-워크스페이스-멤버십-공통-타입">APP-973</issue> 이 먼저 옮겼으므로 여기서는 나머지를 옮긴다. transcription 의 application 에는 WebSocket 스트림 런타임이 섞여 있어, <issue id="80111786-ade6-40e4-a146-76c0ad187934" href="https://linear.app/minswon/issue/APP-993/realtime-소속-판정과-공용-커널-목록">APP-993</issue> 가 realtime 소속으로 판정한 파일은 여기서 옮기지 않고 조립 모듈에 둔다(공용 계층에 갔다가 <issue id="2f76b342-8acb-4804-ab2e-bc0c33fce984" href="https://linear.app/minswon/issue/APP-1001/전사-stomp스케줄러soniox-클라이언트의-realtime-모듈-이전">APP-1001</issue> 에서 다시 옮기는 이중 이동을 피한다).

## 하는 것

- [ ] 아래 도메인에서 <issue id="b10d0e88-f084-498c-bd5a-a4947dcaaeb4" href="https://linear.app/minswon/issue/APP-973/공용-계층-이동-0-realtime-이-쓰는-커널노트-전사-워크스페이스-멤버십-공통-타입">APP-973</issue> 이 옮기지 않은 파일을 같은 방식으로 공용 계층으로 옮긴다. transcription 은 <issue id="80111786-ade6-40e4-a146-76c0ad187934" href="https://linear.app/minswon/issue/APP-993/realtime-소속-판정과-공용-커널-목록">APP-993</issue> 의 realtime 소속 목록에 없는 파일 중 <issue id="b10d0e88-f084-498c-bd5a-a4947dcaaeb4" href="https://linear.app/minswon/issue/APP-973/공용-계층-이동-0-realtime-이-쓰는-커널노트-전사-워크스페이스-멤버십-공통-타입">APP-973</issue> 이 옮기지 않은 것만 옮긴다
- [ ] 회의 생애주기 경계(노트와 세션의 한 유스케이스 트랜잭션 경계)는 같은 위치에 둔다
- [ ] 이 초안이 바꾸는 규칙 문서를 같은 PR 에서 고친다

## 안 하는 것

* 영속 구현 이동
* realtime 소속 파일 이동(<issue id="a18b9d02-2e70-4897-85d3-d5b46e497606" href="https://linear.app/minswon/issue/APP-995/노트-토픽의-realtime-모듈-이전">APP-995</issue>, <issue id="2f76b342-8acb-4804-ab2e-bc0c33fce984" href="https://linear.app/minswon/issue/APP-1001/전사-stomp스케줄러soniox-클라이언트의-realtime-모듈-이전">APP-1001</issue>)

## 완료 기준

- [ ] <issue id="bb30e34a-ffb1-4a4b-a295-62fe5172e3f3" href="https://linear.app/minswon/issue/APP-971/영속-동작-고정-테스트-전사-세션-전사-발화-노트">APP-971</issue> 의 동작 테스트가 이동 전후 같은 결과를 낸다
- [ ] `./gradlew :core:build` 가 조립 모듈 클래스 없이 단독으로 통과한다
- [ ] 옮긴 파일의 내용이 바뀌지 않는다(`git diff -M --stat` 에서 이름 변경만 보이고, 내용이 바뀐 줄은 가시성·빌드 설정·규칙 문서뿐이며 이유가 적혀 있다)
- [ ] 기준선 대조(`docs/qa.md`)를 통과한다

## 위험과 열린 질문

대상 도메인의 `domain`·`application` 파일 수(`find src/main/kotlin/com/heymoa/{note,proposal,transcription,diarization}/{domain,application} -name '*.kt' | wc -l`, transcription 은 <issue id="80111786-ade6-40e4-a146-76c0ad187934" href="https://linear.app/minswon/issue/APP-993/realtime-소속-판정과-공용-커널-목록">APP-993</issue> 의 realtime 소속 파일과 <issue id="b10d0e88-f084-498c-bd5a-a4947dcaaeb4" href="https://linear.app/minswon/issue/APP-973/공용-계층-이동-0-realtime-이-쓰는-커널노트-전사-워크스페이스-멤버십-공통-타입">APP-973</issue> 이 옮긴 파일을 뺀 값)가 `docs/architecture.md` 가 정한 한 회차 100\~250파일 목표를 넘으면 도메인 묶음으로 나눠 여러 PR 로 올린다. 나누는 순서는 아래 도메인이 위 도메인을 import 하지 않게 한다. 병행 브랜치가 같은 도메인의 파일을 바꾸고 있으면 착수 조건(병행 브랜치와의 충돌 범위 확인)을 닫은 뒤 병합한다. 프로젝트 브랜치를 `origin/dev` 에 다시 맞추고, 병행 브랜치와 겹치는 파일을 다시 세고, 먼저 병합될 순서를 확인하고, 충돌을 푼 뒤 전체 `./gradlew spotlessCheck build` 를 통과시킨다.

---

* 선행: <issue id="077f66c4-1f78-43c0-822d-2e2fafc2da0c" href="https://linear.app/minswon/issue/APP-951/공용-계층-이동-1-workspace-user-outbox-notification-auth-integration">APP-951</issue>, <issue id="d4dc7a19-8fd7-44ae-9c5a-e10052c6aa9e" href="https://linear.app/minswon/issue/APP-943/노트전사의-후방-의존-해소-삭제-기여자-오디오-저장소-트래픽-분류">APP-943</issue>, <issue id="5ad3ba7b-9af0-402b-a27f-cdcd2673213c" href="https://linear.app/minswon/issue/APP-947/회의-생애주기-경계-노트-녹음-세션-회의-종료-유스케이스">APP-947</issue>, <issue id="2a9eeacc-ece4-4f01-a22d-28716661f282" href="https://linear.app/minswon/issue/APP-984/이벤트-타입의-공용-위치-이동">APP-984</issue>, <issue id="6e53ff26-4c0c-42ee-b1ea-1551f58c836f" href="https://linear.app/minswon/issue/APP-966/드레인-신호-타입의-공용-위치-api-sse-realtime-노트-구독이-공유하는-신호">APP-966</issue>, <issue id="80111786-ade6-40e4-a146-76c0ad187934" href="https://linear.app/minswon/issue/APP-993/realtime-소속-판정과-공용-커널-목록">APP-993</issue>
* 후속: <issue id="e047f677-7e03-4f14-8d78-a7b45906750b" href="https://linear.app/minswon/issue/APP-963/공용-계층-이동-3-analysis-project-agentchat-agentcontext-agentdelegation">APP-963</issue>
* PRD: docs `projects/PRO-57-하나의-boot-안에서-ws와-api-경계-분리/prd.md`

Source: PRO-57-I25 · docs `projects/PRO-57-하나의-boot-안에서-ws와-api-경계-분리/docs/issues/PRO-57-I25-core-cut-middle.md` @ `cf3a2a9`
```

### Linear 댓글 원문

#### 댓글 21b10262-a697-4135-8e6a-0fe78a561dad

```json
{
  "id": "21b10262-a697-4135-8e6a-0fe78a561dad",
  "attachments": [],
  "createdAt": "2026-10-07T17:29:25.324Z",
  "updatedAt": "2026-10-07T17:29:25.269Z",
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
PR: https://github.com/team-minswon/heymoa-server/pull/393 (프로젝트 브랜치에 squash 병합 `77daf750`)

**된 것**
- note·transcription·diarization·proposal 의 `domain`·`application` **206파일**을 `git mv` 로 `core/src/main/kotlin/<같은 경로>` 에 옮겼습니다. 전부 순수 rename, 패키지·내용 불변. 이동 전에 센 대상은 note 49·transcription 16·diarization 50·proposal 91개(`realtime-owned.txt` 에 있는 파일과 이미 core 인 파일은 뺌). 250개 이하라 묶음으로 나누지 않았습니다
- APP-1001 이 realtime 으로 옮기는 realtime 소속 파일은 건드리지 않았습니다. 옮긴 파일 중에 그 파일들을 import 하는 것이 없어 컴파일이 한 번에 통과했습니다
- 회의 생애주기 경계(노트·세션 한 단위, `BoundaryRuleTest` 의 `UNITS`)는 같은 위치(core)에 있습니다
- `core/build.gradle.kts` 에 의존 2개를 직접 선언했습니다: `jackson-module-kotlin`(`AppendRelationEventsService`)·`resilience4j-spring-boot4`(`AssemblyFailure`·`RecoverStaleDiarizationJobsService` 의 `CallNotPermittedException`). 둘 다 조립 모듈이 이미 같은 버전으로 쓰던 것입니다. 외부 SDK 가 아닌 라이브러리 예외 타입은 포트로 풀지 않고 의존 선언으로 처리했습니다
- `architecture.md`·`AGENTS.md` 모듈 절 갱신, plan: `docs/issues/APP-958-core-move-2-note-proposal-diarization-transcription/plan.md`
- **완료 기준**: `:core:build` 단독 통과 / APP-971 동작 테스트(`TranscriptionPersistenceBehaviorIT` 등) 동일 결과 / 내용이 바뀐 파일은 `core/build.gradle.kts`·`AGENTS.md`·`architecture.md` 셋뿐이고 rename 206건 / `ContextInventoryIT` 인벤토리 바이트 동일, 리스너 66줄 동일 / `RealtimeOwnershipRuleTest`·`BoundaryRuleTest`·common-ownership 규칙 통과 / `docker build -f deploy/app/Dockerfile .` 통과
- 프로젝트 브랜치 head(`5d2b875a`) 위에서 전체 `spotlessCheck build` 통과(3분 53초, kover 포함)
- **기준선 대조**: 계약 해시 이동 전후 동일·기준선과도 동일(openapi3 `2f7b0792…`·asyncapi `56b8892c…`). 테스트 목록은 이동 직전 커밋을 같은 방법으로 돌린 값과 3028건 동일(감소·개명·실패 0건)
- 허용 목록 삭제·추가 0줄. 조립에 남긴 파일 없음(`core-infra-imports.txt` 에 새로 걸린 줄 없음, `AuditableEntity` 한 줄 그대로)

**안 된 것**
- 에이전트의 마지막 전체 빌드는 rebase 전 상태였지만 프로젝트 브랜치가 그사이 움직이지 않아(`5d2b875a` 그대로) 같은 기준입니다

**설계와 달라진 것**
- 없습니다. 「infra 를 부르는 application 파일은 조립에 남김」에 해당하는 파일이 이번 도메인에는 없었습니다

**남은 위험**
- APP-1001 과 겹칠 수 있는 파일: `architecture.md`(모듈 절)·`AGENTS.md`(경로 표)·`core/build.gradle.kts`·`realtime-owned.txt`(양쪽이 서로 다른 줄을 지운 충돌은 둘 다 지운 것이 정답)
- 병행 브랜치가 이동 대상 파일의 내용을 고쳤다면 rename 감지로 대개 자동 병합됩니다. 새 경로는 `core/src/main/kotlin/…`
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-958",
  "uuid": "0d272b51-c88c-4a3c-81d8-3cf5f66b2559",
  "title": "core 이동 2 — note · proposal · diarization · transcription",
  "projectMilestone": {
    "id": "fd0c75e1-b1b8-405d-bc39-cf85ae22c4a7",
    "name": "2단계 · 모듈 컷과 이전"
  },
  "priority": {
    "value": 2,
    "name": "High"
  },
  "url": "https://linear.app/minswon/issue/APP-958/core-이동-2-note-proposal-diarization-transcription",
  "gitBranchName": "feature/app-958-core-이동-2-note-proposal-diarization-transcription",
  "createdAt": "2026-10-07T11:06:09.206Z",
  "updatedAt": "2026-10-07T17:29:14.952Z",
  "archivedAt": null,
  "completedAt": "2026-10-07T17:29:14.901Z",
  "startedAt": "2026-10-07T17:12:24.727Z",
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
      "id": "b669f1d6-fa05-491e-886b-bd47278f4335",
      "title": "[APP-958] core 이동 2 — note · proposal · diarization · transcription",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/393"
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
      "startedAt": "2026-10-07T11:06:09.206Z",
      "endedAt": "2026-10-07T11:30:42.130Z"
    },
    {
      "state": {
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-10-07T11:30:42.130Z",
      "endedAt": "2026-10-07T17:12:24.748Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-07T17:12:24.748Z",
      "endedAt": "2026-10-07T17:29:14.930Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-07T17:29:14.930Z",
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
        "id": "APP-963",
        "title": "core 이동 3 — analysis · project · agent 도메인"
      }
    ],
    "blockedBy": [
      {
        "id": "APP-993",
        "title": "realtime 소속 판정과 커널 목록"
      },
      {
        "id": "APP-951",
        "title": "core 이동 1 — workspace · user · outbox · notification · auth · integration"
      }
    ],
    "relatedTo": [
      {
        "id": "APP-995",
        "title": "노트 토픽의 realtime 이전"
      },
      {
        "id": "APP-1001",
        "title": "전사 STOMP·스케줄러·Soniox 의 realtime 이전 (M1)"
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
