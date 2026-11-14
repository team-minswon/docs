# APP-1306 — 회의 시작자가 워크스페이스를 떠났거나 없으면 종료해도 자동 분석이 접수되지 않습니다

갱신: 2026-11-14

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1306/회의-시작자가-워크스페이스를-떠났거나-없으면-종료해도-자동-분석이-접수되지-않습니다)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체·외부 링크 대상·전체 편집 이력은 보존하지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

자동 분석 접수(`RequestMeetingAnalysisHandler`)는 회의 시작자(`meetingStartedById`)를 분석 요청자로 쓴다. 접수는 요청자의 권한으로 분석 원본을 읽으며 그 사람이 지금 워크스페이스의 멤버인지 검사한다(`ReadMeetingAnalysisSourceHandler`). 시작자가 워크스페이스를 나갔거나 추방됐으면 거절돼 `WorkspaceNotFoundException`이 나고, 접수 계기가 여섯 가지(종료, 오디오 봉인, 화자 분리 완료 등) 모두 같은 사슬이라 다시 불러도 계속 거절된다. 거절은 WARN 로그 한 줄뿐이라 사용자에게도 알림 규칙에도 보이지 않는다. 사람이 누르는 종료도 같고, 자동 종료에서는 아무도 보고 있지 않아 치명적이다. 요청자는 접수뿐 아니라 분석 본문에 실려 `heymoa-ai`가 서버 내부 지식을 조회할 때의 권한 문맥이므로 접수 한 곳만 고치면 분석 도중 조회가 막힌다. 운영에서 시작자가 멤버가 아닌 종료 노트 3개는 모두 분석 자동 요청이 시작되기 전의 옛 노트라 실제 사례는 아직 확인되지 않았다(2026-10-21).

## 하는 것

- [ ] 요청자 해소기(Handler)를 둔다. 후보 순서는 회의 시작자가 현재 멤버면 그 사람, 아니면 마지막으로 녹음을 시작한 세션의 시작자(멤버면), 아니면 워크스페이스 관리자 중 한 명이다(워크스페이스에는 마지막 관리자가 남는 것이 보장된다). 순서는 spec에서 확정한다
- [ ] 해소기를 접수 경로 세 곳(요청 A `request`, 요청 B `requestEnrichment`, 관계 재시도 `retryRelations`)에 모두 적용한다. 해소된 요청자가 분석 본문의 권한 문맥(`requestedBy`)에도 그대로 실린다
- [ ] 후보가 하나도 없으면 접수하지 않고 구분되는 사유로 남긴다. 이때 자동 종료는 하지 않고(I18) 리마인더 메일에는 자동 종료 예정 줄을 넣지 않는다(I17). **리마인더의 예고 판정, 자동 종료 실행 때의 재판정, 이 접수 경로가 같은 해소기를 쓴다**
- [ ] 해소는 **접수를 잡는 시점에 다시 한다**(리마인더 때 풀어 둔 값을 재사용하지 않는다). 해소된 요청자가 그 직후 워크스페이스를 떠나면 분석 접수가 실패한다. 이 실패는 따로 센다. 현재 멤버가 분석을 다시 요청하는 것이 정상 경로이고 자동으로 새 요청자를 찾아 재접수하지 않는다
- [ ] 해소된 요청자를 로그에 남긴다. 제품 사건의 사람이 실제로 누르지 않은 멤버가 될 수 있다는 점을 spec에 적는다
- [ ] 수동 재요청은 지금처럼 호출한 멤버를 요청자로 쓴다

## 안 하는 것

* 시스템 요청자(가짜 주체): 서버 내부 지식 조회 API와 `heymoa-ai` 스키마를 함께 바꿔야 해서 택하지 않는다
* 종료한 사람을 노트에 저장하는 방식, 접수 거절 사유를 화면에 알리는 것(새 계약이 필요해 후속)
* 이미 종료된 옛 노트의 소급 접수
* 자동 종료 자체: I18(트랙 A-2)

## 완료 기준

- [ ] 시작자가 멤버가 아닌 종료 노트가 요청 A·요청 B·관계 재시도 세 경로 모두에서 접수된다(테스트)
- [ ] 시작자 → 마지막 기록 세션 시작자 → 관리자 순으로 풀리고, 후보가 없으면 접수되지 않고 사유가 남는다(테스트)
- [ ] 해소된 요청자가 분석 요청 본문의 `requestedBy`에 실리고, 그 사람이 현재 멤버라 서버 내부 지식 조회의 멤버 검사를 통과한다(테스트)
- [ ] 이미 접수된 노트는 다시 접수되지 않는다(멱등)
- [ ] 해소 뒤 요청자가 떠나면 분석 접수가 실패로 남고 실패 건수가 센다. 현재 멤버의 수동 재요청은 접수된다(테스트)
- [ ] `./gradlew spotlessCheck build`가 통과한다

## 위험과 열린 질문

* 해소 방식(A 해소기, B 종료한 사람 저장, C 요청자가 있을 때만 자동 종료, D 시스템 요청자)은 PRD의 열린 결정이다. 이 초안은 변경이 가장 작은 A를 전제로 쓴다.

---

* 선행: 없음
* 후속: <issue id="964f20ce-d088-4061-957c-c2a9bec9c9e6" label="APP-1315" href="https://linear.app/minswon/issue/APP-1315/중지-회의-리마인더-메일-접수-소비-재확인-하루-상한-이월-자동-종료-예정-줄" /> (PRO-67-I17), <issue id="daa0a213-0831-4282-9e9a-605ce36483f0" label="APP-1316" href="https://linear.app/minswon/issue/APP-1316/중지-회의-자동-종료-실행-마감-대기-완충-분석-요청자-재판정" /> (PRO-67-I18)
* 트랙(마일스톤): A-1 · 중지 회의 리마인더
* PRD: docs `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/prd.md`
* 프로젝트 문서: `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/architecture.md`(C), `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/state.md`(분석 요청자 조건), `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/risks.md`

Source: PRO-67-I15 · docs `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/issues/PRO-67-I15-server-analysis-requester.md` @ `38bb1549`
```

### Linear 댓글 원문

#### 댓글 ad60f26c-5195-4b91-bb61-8072076d798d

```json
{
  "id": "ad60f26c-5195-4b91-bb61-8072076d798d",
  "attachments": [],
  "createdAt": "2026-10-21T16:30:16.531Z",
  "updatedAt": "2026-10-21T16:30:16.444Z",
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
머지: https://github.com/team-minswon/heymoa-server/commit/ccafb1ed (dev, PR #495). 운영 배포 전입니다.

사용자 결정(2026-10-22): 분석 요청자는 (A) 해소기로 확정. 순서는 시작자 → 마지막 녹음 세션 시작자 → 가장 먼저 들어온 관리자이고 모두 현재 멤버여야 합니다.
된 것·안 된 것은 위 구현 댓글과 같습니다. 계약 미러는 docs#249(`e12106e9`).
```

#### 댓글 e3431958-cc29-4248-940a-8a1ce4cbbbdf

```json
{
  "id": "e3431958-cc29-4248-940a-8a1ce4cbbbdf",
  "attachments": [],
  "createdAt": "2026-10-21T16:26:23.519Z",
  "updatedAt": "2026-10-21T16:26:23.403Z",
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
PR을 열었습니다(병합 전): https://github.com/team-minswon/heymoa-server/pull/495

**된 것**
- 해소기 `ResolveMeetingAnalysisRequesterHandler`: 회의 시작자 → 녹음을 시작한 마지막 세션의 시작자 → 가장 먼저 들어온 관리자 순서이고, 모두 지금 멤버여야 합니다. 요청 A·요청 B·관계 재시도 세 경로가 접수 때마다 다시 풀고 본문 `requestedBy`에 싣습니다(IT로 세 경로와 순서 확인)
- 후보가 없으면 `NO_REQUESTER`로 건너뜁니다. 풀린 뒤 떠나 거절되면 `analysis.request.requester_left`로 세고 거절은 그대로 올립니다(단위 테스트). 수동 재요청은 부른 멤버를 씁니다(IT)

**설계와 달라진 것**
- 해소기를 `analysis`가 아니라 `note.application`에 뒀습니다. 후속 행 시험 모드(APP-1307)와 이후 리마인더 예고·자동 종료 재판정이 같은 해소기를 써야 하는데, note → analysis 는 후방 import라서입니다
- PRD 열린 결정은 (A)로 진행했습니다. 사람의 확정이 필요합니다

**안 된 것**
- docs `state.md`의 구현 메모는 docs 브랜치 `docs/pro-67/a1-server`에 써 두었고 아직 커밋 전입니다
```

#### 댓글 a18820ad-0b12-492e-a950-524047d299b3

```json
{
  "id": "a18820ad-0b12-492e-a950-524047d299b3",
  "attachments": [],
  "createdAt": "2026-10-21T15:54:26.670Z",
  "updatedAt": "2026-10-21T15:54:26.628Z",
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
착수합니다.

- PRD 열린 결정 「분석 요청자를 어떻게 풀지」는 초안이 전제한 (A) 해소기로 진행합니다. 순서는 회의 시작자(현재 멤버) → 마지막 기록 세션 시작자(현재 멤버) → 워크스페이스 관리자 한 명입니다. 다른 안으로 정하시면 되돌리겠습니다.
- `RequestMeetingAnalysisHandler`의 접수 경로 세 곳(`request`·`requestEnrichment`·`retryRelations`)부터 읽고, 해소기 하나를 둔 뒤 세 곳에 적용하고 `requestedBy`까지 이어지는지 테스트로 봅니다.
- 트랙 A-1 서버 이슈(APP-1303·1304·1307·1308·1310)와 한 브랜치(`feature/app-1306-pro-67-track-a1`)·PR 하나로 모읍니다. 이슈마다 커밋을 나눕니다.
- 순서가 파일 몇 곳 안에서 끝나므로 plan 파일은 쓰지 않습니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1306",
  "uuid": "a629acb2-4d3e-4d75-8fdd-9e54776b33f9",
  "title": "회의 시작자가 워크스페이스를 떠났거나 없으면 종료해도 자동 분석이 접수되지 않습니다",
  "projectMilestone": {
    "id": "c357c8bf-9162-4c59-9692-ebac4a16ddab",
    "name": "A-1 · 중지 회의 리마인더"
  },
  "priority": {
    "value": 2,
    "name": "High"
  },
  "url": "https://linear.app/minswon/issue/APP-1306/회의-시작자가-워크스페이스를-떠났거나-없으면-종료해도-자동-분석이-접수되지-않습니다",
  "gitBranchName": "feature/app-1306-회의-시작자가-워크스페이스를-떠났거나",
  "createdAt": "2026-10-21T15:40:22.558Z",
  "updatedAt": "2026-10-21T16:30:35.948Z",
  "archivedAt": null,
  "completedAt": "2026-10-21T16:30:35.921Z",
  "startedAt": "2026-10-21T15:54:07.241Z",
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
    "Bug"
  ],
  "attachments": [
    {
      "id": "29dac8c5-89cc-4e04-8cd9-68cffc941ade",
      "title": "[APP-1306] PRO-67 트랙 A-1 서버 — 분석 요청자 해소 · 중지 후속 행 · 알림 설정 · 메일 레이아웃 · 중지 필터 · 제품 사건",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/495"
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
      "startedAt": "2026-10-21T15:40:22.558Z",
      "endedAt": "2026-10-21T15:54:07.261Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-21T15:54:07.261Z",
      "endedAt": "2026-10-21T16:30:35.941Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-21T16:30:35.941Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "project": "[PRO-67] 알림·메일 개편과 중지 회의 후속 조치",
  "projectId": "e674d366-83d9-404f-84d9-c9182df53b11",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "41437c18-1da5-4b1c-8206-958bf0fc96c5",
  "relations": {
    "blocks": [
      {
        "id": "APP-1316",
        "title": "중지 회의 자동 종료 실행 — 마감 대기 · 완충 · 분석 요청자 재판정"
      }
    ],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1307",
        "title": "중지 회의 후속 행 — 후보 스캔 · 영업일 기한 · 시험 모드 · DB 운영 플래그"
      }
    ],
    "duplicateOf": null
  }
}
```

### 선정 당시 프로젝트·상위 이슈

```json
{
  "id": "APP-1306",
  "uuid": "a629acb2-4d3e-4d75-8fdd-9e54776b33f9",
  "title": "회의 시작자가 워크스페이스를 떠났거나 없으면 종료해도 자동 분석이 접수되지 않습니다",
  "priority": {
    "value": 2,
    "name": "High"
  },
  "status": "Done",
  "statusType": "completed",
  "project": "[PRO-67] 알림·메일 개편과 중지 회의 후속 조치",
  "projectId": "e674d366-83d9-404f-84d9-c9182df53b11",
  "parentId": null,
  "createdAt": "2026-10-21T15:40:22.558Z",
  "updatedAt": "2026-10-21T16:30:35.948Z",
  "url": "https://linear.app/minswon/issue/APP-1306/회의-시작자가-워크스페이스를-떠났거나-없으면-종료해도-자동-분석이-접수되지-않습니다"
}
```
