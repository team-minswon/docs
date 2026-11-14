# APP-1446 — 「내 에이전트」 진행 줄의 「생각하는 중」 중복과 「맨 아래로」 버튼 위치 되돌리기, 질문 고정 위치 검증

갱신: 2026-11-14

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1446/내-에이전트-진행-줄의-생각하는-중-중복과-맨-아래로-버튼-위치-되돌리기-질문-고정-위치-검증)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체·외부 링크 대상·전체 편집 이력은 보존하지 않았다.

### Linear 이슈 본문 원문

```markdown
## 증상

* 진행 줄이 「생각 중 · 4초 >」 아래에 「생각하는 중」을 한 번 더 적는다. 하는 일 문장이 없을 때 쓰는 대체 문구가 머리줄과 같은 말을 되풀이한다.
* 패널 개편(<issue id="d52b506f-f22e-4d4e-8025-f3473da69970" label="APP-1436" href="https://linear.app/minswon/issue/APP-1436/내-에이전트-패널-화면-개편-머리글진행-줄기록빈-상태멘션-web" />)에서 채팅의 「맨 아래로」(↓) 버튼을 오른쪽 아래로 옮겼다. 개편 전처럼 가로 가운데로 되돌린다.
* 보낸 질문이 스크롤 맨 위에 붙지 않는다는 보고가 있었다(레일 모드, 날짜 구분선 위로 이전 내용이 보임).

## 원인

* `components/chat/chain-of-thought.tsx`의 `currentStep`은 문장이 없으면 text를 「생각하는 중」으로 채웠고, `Disclosure`는 그 값을 `CurrentLine`으로 그대로 그렸다.
* `ScrollToBottomButton`의 `placement="end"`는 채팅에서만 썼다.

## 수정

* 문장이 없으면 text를 비우고 두 번째 줄을 그리지 않는다(늦어짐 안내는 그대로 보인다). 화면 읽기 알림은 줄과 따로 유지한다.
* `placement` 옵션을 지우고, 채팅도 다른 화면처럼 가운데에 둔다.
* 질문 고정: 목 서버로 be39bf20과 개편 후를 플로팅·레일·390px 시트, 구분선이 있을 때와 없을 때, 연속 질문, 위로 올린 뒤 보내기, reduced-motion에서 비교했다. 두 버전 모두 턴의 위 끝이 뷰포트 위 끝(0px)에, 구분선이 24px에 섰다. 재현하지 못했다. 회귀를 막는 e2e 단언은 추가했다. 실서버에서 재현할 조건이 더 필요하다.

## 완료 조건

- [ ] 문장 없는 진행 상태에서 「생각 중 · N초」 한 줄만 보인다
- [ ] 「맨 아래로」가 스크롤 영역의 가로 가운데에 선다
- [ ] e2e `agent-panel.spec`에서 고정 위치(0px, 구분선 24px)와 버튼 가운데 위치를 단언한다
```

### Linear 댓글 원문

조회된 댓글 없음.

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1446",
  "uuid": "e4b6f94d-9a96-4a0a-ad1e-e059dc99cba8",
  "title": "「내 에이전트」 진행 줄의 「생각하는 중」 중복과 「맨 아래로」 버튼 위치 되돌리기, 질문 고정 위치 검증",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1446/내-에이전트-진행-줄의-생각하는-중-중복과-맨-아래로-버튼-위치-되돌리기-질문-고정-위치-검증",
  "gitBranchName": "feature/app-1446-「내-에이전트」-진행-줄의-「생각하는",
  "createdAt": "2026-10-24T17:09:56.460Z",
  "updatedAt": "2026-10-24T17:32:13.038Z",
  "archivedAt": null,
  "completedAt": "2026-10-24T17:32:13.020Z",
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
      "startedAt": "2026-10-24T17:09:56.460Z",
      "endedAt": "2026-10-24T17:32:13.031Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-24T17:32:13.031Z",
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
        "id": "APP-1436",
        "title": "「내 에이전트」 패널 화면 개편 — 머리글·진행 줄·기록·빈 상태·멘션 (web)"
      }
    ],
    "duplicateOf": null
  }
}
```

### 선정 당시 프로젝트·상위 이슈

```json
{
  "id": "APP-1446",
  "uuid": "e4b6f94d-9a96-4a0a-ad1e-e059dc99cba8",
  "title": "「내 에이전트」 진행 줄의 「생각하는 중」 중복과 「맨 아래로」 버튼 위치 되돌리기, 질문 고정 위치 검증",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "status": "Done",
  "statusType": "completed",
  "project": null,
  "projectId": null,
  "parentId": null,
  "createdAt": "2026-10-24T17:09:56.460Z",
  "updatedAt": "2026-10-24T17:32:13.038Z",
  "url": "https://linear.app/minswon/issue/APP-1446/내-에이전트-진행-줄의-생각하는-중-중복과-맨-아래로-버튼-위치-되돌리기-질문-고정-위치-검증"
}
```
