# 임시 참여자 행 정리와 연동 후보의 얼굴

> 갱신: 2026-10-18

- 이슈: [APP-1210](https://linear.app/minswon/issue/APP-1210) · 같이 [APP-1206](../APP-1206/spec.md)
- 영향받는 서비스: **heymoa-web**
- 계약 변경: 없음

## 무엇을 바꾸나

- APP-1203 의 행 안 편집을 걷어 낸다(편집하면 행이 57→69px 로 바뀌고 버튼이 입력과 어긋났다)
- 행 끝 「⋯」 메뉴: 이름 변경 · 계정과 연동 · 삭제(구분선 뒤, 파괴 색). 목록이 낡았을 때는 연동·삭제만 비활성
- 이름 변경은 멤버와 같은 대화상자. 입력 상한 30자(서버 임시 참여자 상한 100 은 기존 데이터 때문에 그대로)
- 연동 대화상자의 멤버 후보에 아바타(사진, 없으면 기본 얼굴)와 표시 이름, hover `--el-surface-strong`·포커스 `--el-hairline`. 확인 단계에서도 두 사람을 얼굴로 보인다

---

## Linear 원문 보존 (2026-10-22)

갱신: 2026-10-22

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1210/임시-참여자-이름을-고치면-행이-찌그러지고-연동-후보에-얼굴이-없습니다)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 현상

* 설정 › 임시 참여자 행에서 이름을 고치면 입력란(h-8)이 이름 줄 자리에 들어가 「회의록 N개」 줄이 눌리고 행 높이가 바뀝니다. 저장·취소 버튼이 입력란과 세로 정렬이 맞지 않습니다(<issue id="01e0059c-7982-4cbd-a03d-0e474a616fac" href="https://linear.app/minswon/issue/APP-1203/임시-참여자-이름을-고치는-중에-저장취소-방법이-보이지-않습니다">APP-1203</issue> 인라인 편집).
* 행마다 이름 변경·연동·삭제 버튼이 늘어서 좁은 폭에서 과밀하고, 되돌릴 수 없는 삭제가 한 번의 클릭 거리에 있습니다.
* 「계정과 연동」 대화상자의 멤버 후보에 아바타가 없고, 선택·hover 색이 회색 목록 규칙과 다릅니다.

## 할 일

* 이름 변경을 멤버 행과 같은 대화상자 방식으로 바꾸고 인라인 편집을 걷어 냅니다(레이아웃 이동 0).
* 행 관리 동작을 행 끝 메뉴로 모읍니다.
* 연동 후보·확인 단계에 아바타와 표시 이름. 입력 상한 30자(서버 임시 참여자 상한 100은 기존 데이터 때문에 그대로).
```

### Linear 댓글 원문

#### 댓글 b7b8df11-db4e-4603-9050-8076cd45165d

```json
{
  "id": "b7b8df11-db4e-4603-9050-8076cd45165d",
  "attachments": [],
  "createdAt": "2026-10-18T09:47:14.919Z",
  "updatedAt": "2026-10-18T09:47:14.639Z",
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
머지: heymoa-web dev·main `24c84b86`

**된 것**
- APP-1203 행 안 편집을 걷어 내고 행 끝 「⋯」 메뉴(이름 변경 · 계정과 연동 · 삭제)로. 이름 변경은 멤버와 같은 대화상자. 편집 전·중·후 행 높이 57px 그대로(전: 57→69)
- 연동 후보 목록에 아바타·표시 이름, hover `--el-surface-strong`·포커스 `--el-hairline`, 확인 단계에 「임시 참여자 → 계정」 두 얼굴
- 연동 미리보기의 「되돌릴 수 없습니다」 색이 정의 안 된 토큰(`--el-danger`)이라 안 나오던 것을 `--el-error` 로
- 입력 상한 30자(서버 임시 참여자 상한 100 은 기존 데이터 때문에 그대로)

**안 된 것**
- 없습니다

**설계와 달라진 것**
- 없습니다
```

#### 댓글 5d47da30-e0e1-4cf3-944c-23e27c700522

```json
{
  "id": "5d47da30-e0e1-4cf3-944c-23e27c700522",
  "attachments": [],
  "createdAt": "2026-10-18T08:51:52.819Z",
  "updatedAt": "2026-10-18T08:51:52.790Z",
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
착수합니다. APP-1206(멤버 이름 변경)과 같은 규칙(행 끝 메뉴 → 이름 변경 대화상자)으로 임시 참여자 행을 다시 정리하고, 연동 후보 목록에 아바타·표시 이름·회색 목록 상태색을 붙입니다. 같은 로컬 `pro-41/화자-지정의-대상과-범위` 에 따로 커밋합니다. plan 은 쓰지 않습니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1210",
  "uuid": "5286573f-c896-4ff4-ab7d-4398316a660e",
  "title": "임시 참여자 이름을 고치면 행이 찌그러지고 연동 후보에 얼굴이 없습니다",
  "priority": {
    "value": 2,
    "name": "High"
  },
  "url": "https://linear.app/minswon/issue/APP-1210/임시-참여자-이름을-고치면-행이-찌그러지고-연동-후보에-얼굴이-없습니다",
  "gitBranchName": "feature/app-1210-임시-참여자-이름을-고치면-행이-찌그러지고-연동",
  "createdAt": "2026-10-18T08:51:42.268Z",
  "updatedAt": "2026-10-18T09:47:22.382Z",
  "archivedAt": null,
  "completedAt": "2026-10-18T09:47:22.328Z",
  "startedAt": "2026-10-18T08:51:42.362Z",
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
      "startedAt": "2026-10-18T08:51:42.268Z",
      "endedAt": "2026-10-18T09:47:22.364Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-18T09:47:22.364Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "project": "[PRO-41] 화자 지정의 대상과 범위",
  "projectId": "16be3760-7c07-45f3-8dbf-a46f6445f8ad",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "f09e9835-8f5f-4b1f-8fce-05bfd7f1139c",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1206",
        "title": "설정 멤버 목록에서 멤버 이름을 바꿀 수 없습니다"
      },
      {
        "id": "APP-1203",
        "title": "임시 참여자 이름을 고치는 중에 저장·취소 방법이 보이지 않습니다"
      },
      {
        "id": "APP-1215",
        "title": "「더 보기」 버튼이 누르면 폭이 바뀌고 무엇을 하는 버튼인지 안 읽힙니다"
      }
    ],
    "duplicateOf": null
  }
}
```
