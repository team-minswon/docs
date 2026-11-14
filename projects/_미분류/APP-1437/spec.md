# APP-1437 — 화자 띠에서 짧은 발화(맞장구)가 사라지고 눌러도 그 발화로 가지 않음

갱신: 2026-11-14

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1437/화자-띠에서-짧은-발화맞장구가-사라지고-눌러도-그-발화로-가지-않음)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체·외부 링크 대상·전체 편집 이력은 보존하지 않았다.

### Linear 이슈 본문 원문

```markdown
## 증상

약 1시간 길이의 끝난 회의에서 스크립트 탭 화자 도크를 보면, 김민수가 58:36에 「네.」(1초 남짓)라고 말했는데 김민수 줄의 띠 그 자리에 아무 표시가 없다. 띠를 눌러도 그 발화로 가지 않는다.

## 원인

<issue id="ac6de96f-19cd-469a-9244-857315e2e7ac" label="APP-1429" href="https://linear.app/minswon/issue/APP-1429/화자-도크패널-띠의-막대를-눌러도-그-발화가-아니라-몇-분-뒤-발화로-가는-문제" />에서 띠를 이동 대상(`jumpTargets`, 1.5초 이상 발화)만으로 그리도록 바꿨다. 그래서 1.5초 미만 발화는 띠에서도 빠지고 띠 클릭 후보에서도 빠졌다. 1.5초 규칙은 원래 <issue id="77b44ecb-81aa-4793-9b11-acf51bfe832c" label="APP-1163" href="https://linear.app/minswon/issue/APP-1163/화자-패널에서-그-사람의-다음-발화로-차례로-이동해-누구인지-알아보고-지정하게-합니다" />에서 「다음 발화로」 버튼이 누구인지 알아볼 단서가 없는 맞장구를 건너뛰게 하려고 넣은 것이다.

## 수정

* `SpeakerStat`에 `utterances`(모든 발화)와 `stepTargets`(1.5초 이상, 이전·다음 버튼용)를 둔다.
* 띠 그리기, 띠 클릭(`jumpIndexAt`), 도크의 말하는 중 판정은 `utterances` 하나만 쓴다.
* 말한 칸에는 최소 높이 `TIMELINE_MIN_VISIBLE`을 준다. 길이 0인 발화도 시작 칸에 표시한다.
* 이전·다음 버튼과 패널의 「다음 발화로」는 <issue id="77b44ecb-81aa-4793-9b11-acf51bfe832c" label="APP-1163" href="https://linear.app/minswon/issue/APP-1163/화자-패널에서-그-사람의-다음-발화로-차례로-이동해-누구인지-알아보고-지정하게-합니다" /> 의도대로 계속 맞장구를 건너뛴다.

## 완료 조건

- [ ] 1시간 회의 끝부분의 1초 발화가 띠에 보이고, 누르면 그 발화로 간다
- [ ] lint·typecheck·test:run·build 통과
```

### Linear 댓글 원문

조회된 댓글 없음.

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1437",
  "uuid": "56695747-55a4-48fd-897b-fb72e3f4b1a2",
  "title": "화자 띠에서 짧은 발화(맞장구)가 사라지고 눌러도 그 발화로 가지 않음",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1437/화자-띠에서-짧은-발화맞장구가-사라지고-눌러도-그-발화로-가지-않음",
  "gitBranchName": "feature/app-1437-화자-띠에서-짧은-발화맞장구가-사라지고",
  "createdAt": "2026-10-24T15:17:40.942Z",
  "updatedAt": "2026-10-24T16:34:42.901Z",
  "archivedAt": null,
  "completedAt": "2026-10-24T16:22:09.062Z",
  "startedAt": null,
  "canceledAt": null,
  "dueDate": null,
  "slaStartedAt": null,
  "slaMediumRiskAt": null,
  "slaHighRiskAt": null,
  "slaBreachesAt": null,
  "status": "Done",
  "statusType": "completed",
  "labels": [
    "heymoa-web",
    "Bug"
  ],
  "attachments": [],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "1a84957b-42f3-41b0-a825-cb56849ce7b3",
        "name": "Backlog",
        "type": "backlog"
      },
      "startedAt": "2026-10-24T15:17:40.942Z",
      "endedAt": "2026-10-24T16:22:09.069Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-24T16:22:09.069Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "41437c18-1da5-4b1c-8206-958bf0fc96c5",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1439",
        "title": "화자 도크 ◀ ▶가 짧은 발화를 건너뛰고 큰 덩어리로만 이동"
      }
    ],
    "duplicateOf": null
  }
}
```

### 선정 당시 프로젝트·상위 이슈

```json
{
  "id": "APP-1437",
  "uuid": "56695747-55a4-48fd-897b-fb72e3f4b1a2",
  "title": "화자 띠에서 짧은 발화(맞장구)가 사라지고 눌러도 그 발화로 가지 않음",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "status": "Done",
  "statusType": "completed",
  "project": null,
  "projectId": null,
  "parentId": null,
  "createdAt": "2026-10-24T15:17:40.942Z",
  "updatedAt": "2026-10-24T16:34:42.901Z",
  "url": "https://linear.app/minswon/issue/APP-1437/화자-띠에서-짧은-발화맞장구가-사라지고-눌러도-그-발화로-가지-않음"
}
```
