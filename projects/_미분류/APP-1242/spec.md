# APP-1242 — 사용 가이드 본문에서 꼭 알아야 할 문구가 일반 문장에 묻혀 눈에 띄지 않습니다

갱신: 2026-10-22

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1242/사용-가이드-본문에서-꼭-알아야-할-문구가-일반-문장에-묻혀-눈에-띄지-않습니다)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 현상

사용 가이드 본문에서 되돌릴 수 없는 동작, 꼭 지킬 순서, 한도·제한 숫자 같은 핵심 문구가 일반 문장과 같은 모양이라 훑어 읽을 때 놓칩니다.

## 하는 것

* 핵심 문구에 형광펜 효과를 넣습니다. 한 컴포넌트(`Key`, `<mark>`)와 한 곳의 색 토큰으로 정의합니다.
* 화면에 들어올 때 한 번 왼쪽에서 오른쪽으로 칠해지고(이미 보이면 즉시 칠해진 상태), 서버가 그린 HTML 에서는 이미 칠해진 상태이며 움직임 줄이기에서는 처음부터 칠해진 상태입니다.
* 검색 일치 하이라이트와 색·모양을 구분합니다.
* 페이지당 대개 2\~4곳, 한 문단에 하나까지만 씁니다. 본문 문구는 바꾸지 않습니다.

## 안 하는 것

* 단계 문장 전체·제목 칠하기, 본문 문구 수정, 새 색 만들기.

## 완료 기준

* 1440 에서 칠해지는 중간 프레임과 완료 모습 캡처, 대비 AA, 단위·e2e·게이트 통과.
```

### Linear 댓글 원문

#### 댓글 c956a4fa-d461-4d68-8423-a8243eaceac0

```json
{
  "id": "c956a4fa-d461-4d68-8423-a8243eaceac0",
  "attachments": [],
  "createdAt": "2026-10-18T14:27:07.986Z",
  "updatedAt": "2026-10-18T14:27:07.948Z",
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
## 완료 (⑤)
머지: dev·main f922c5f4, 연하게 조정 696b2ba9.

**된 것**
- `<Key>`(`<mark>`) 한 컴포넌트 + `.help-key` 한 곳의 스타일. 색은 `--help-key`(주황 계열 `--el-warning-strong` 16%)로 한 곳에서만 바꿉니다. 보라 링크·버튼과 겹치지 않고 흰 바탕에서 가장 잘 읽혀 주황을 골랐습니다.
- 기능 12쪽·상황 12쪽의 핵심 문구(되돌릴 수 없는 일·순서·한도 숫자)에 칠했고, 본문 글은 바뀌지 않았음을 전체 텍스트 비교로 확인했습니다.
- 화면 아래에 있던 것만 들어올 때 왼쪽→오른쪽 600ms 로 한 번 칠해집니다. 프리렌더 HTML 에서 칠해진 상태이고 움직임 줄이기에서도 처음부터 칠해져 있습니다. 검색 하이라이트(노랑+밑줄)와 구분됩니다.

**안 된 것**
- 일부 상황 페이지 단계는 `ReactNode`로 넓혀 JSON-LD 는 `textOf`로 뽑습니다(글은 동일).
```

#### 댓글 65e04069-43d3-4c7c-a997-3a7917ef6a87

```json
{
  "id": "65e04069-43d3-4c7c-a997-3a7917ef6a87",
  "attachments": [],
  "createdAt": "2026-10-18T14:25:49.677Z",
  "updatedAt": "2026-10-18T14:25:49.660Z",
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
## 연하게 조정
사용자 피드백(「연한 형광펜으로 하자」)에 따라 형광펜을 더 옅게 바꿨습니다. 색과 높이는 `app/globals.css` 한 곳(`--help-key`, `.help-key`)에서만 지정합니다.

- 틴트: `--el-warning-strong` 30% → 16%
- 칠하는 높이: 글자 아래 58% → 50%
- 글자색은 그대로라 대비는 변함 없습니다(본문 `--el-body` 위, 틴트가 옅어져 더 높아짐).
- 1440 전·후 캡처로 확인했고 칠해지는 움직임·검색 하이라이트 구분은 그대로입니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1242",
  "uuid": "ac041a6a-caab-416d-93e6-df294ebb17db",
  "title": "사용 가이드 본문에서 꼭 알아야 할 문구가 일반 문장에 묻혀 눈에 띄지 않습니다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1242/사용-가이드-본문에서-꼭-알아야-할-문구가-일반-문장에-묻혀-눈에-띄지-않습니다",
  "gitBranchName": "feature/app-1242-사용-가이드-본문에서-꼭-알아야-할-문구가-일반",
  "createdAt": "2026-10-18T14:09:40.461Z",
  "updatedAt": "2026-10-18T14:27:16.562Z",
  "archivedAt": null,
  "completedAt": "2026-10-18T14:27:16.536Z",
  "startedAt": "2026-10-18T14:09:40.526Z",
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
    "Improvement"
  ],
  "attachments": [],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-18T14:09:40.461Z",
      "endedAt": "2026-10-18T14:27:16.555Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-18T14:27:16.555Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "f09e9835-8f5f-4b1f-8fce-05bfd7f1139c",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [],
    "duplicateOf": null
  }
}
```
