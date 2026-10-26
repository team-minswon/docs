# 종료 안내 말풍선의 화살표 · 버튼 순서 · 위치와 요약 탭 안내 디자인

- 이슈: [APP-1175](https://linear.app/minswon/issue/APP-1175)
- 프로젝트: [PRO-64 회의 종료 유도](../../prd.md)
- 영향받는 서비스: heymoa-web
- 계약 변경: 없음

## 무엇이 문제인가

APP-1172 의 안내가 사용자 확인에서 아쉬웠다. 화살표가 안 보였고(카운트다운 막대를 자르려고 건 `overflow-hidden` 이 화살표도 잘랐다), 버튼 순서가 의도와 달랐고, 헤더 하단선에 붙어 겹쳐 보였고, 종료 전 요약 탭의 세로 목록이 설정 화면처럼 보였다.

## 이렇게 만들었다

- 막대만 안쪽 래퍼에서 자르고 화살표는 바깥에 둔다. 순서는 나중에 → 지금 종료 → 다시 보지 않기. 헤더에서 조금 내려서 띄운다. 진입 · 퇴장에 애니메이션을 준다(`prefers-reduced-motion` 존중).
- 요약 탭은 큰 제목 아래 세 단계를 가로 카드(번호 · 아이콘)로, 참여자 안내는 한 줄로, 종료 버튼은 카드 아래에 둔다. 데스크톱 폭에서 가로, 좁으면 세로.


---

## Linear 원문 보존 (2026-10-26)


출처: [APP-1175](https://linear.app/minswon/issue/APP-1175/회의-종료-안내-말풍선의-화살표버튼-순서위치와-종료-전-요약-탭-안내-디자인을-다듬습니다). 조회 당시 상태는 Done다. 아래 원문은 과거 기록이며 현재 구현을 검증한 사실이 아니다. 코드 블록 안의 상대 경로와 링크는 원문 그대로 보존했다.


### 이슈 본문


```markdown
## 현상

<issue id="7d44f426-b246-4ca2-a41c-c04e7f02007c" href="https://linear.app/minswon/issue/APP-1172/회의를-중지한-뒤-종료로-이어지지-않습니다-종료-안내-말풍선과-종료-전-요약-탭-안내가-없습니다">APP-1172</issue> 로 들어간 안내가 사용자 확인에서 아쉬웠습니다.

* 말풍선: 화살표가 안 보입니다(카운트다운 막대를 자르려고 건 `overflow-hidden` 이 화살표도 자릅니다). 버튼 순서가 「다시 보지 않기 · 나중에 · 지금 종료」인데 「나중에 · 지금 종료 · 다시 보지 않기」여야 합니다. 헤더 하단선에 붙어 겹쳐 보입니다
* 종료 전 요약 탭: 세로 목록이 설정 화면 같아 안내처럼 안 읽힙니다

## 할 일

* 말풍선: 화살표가 보이게(막대만 안쪽 래퍼에서 자름), 순서를 「나중에 → 지금 종료 → 다시 보지 않기」로, 헤더에서 조금 내려서 띄웁니다
* 종료 전 요약 탭: 큰 제목 아래 세 단계를 가로 카드(번호·구슬 아이콘)로, 참여자 안내는 한 줄로, 종료 버튼은 카드 아래에 둡니다. 데스크톱 폭에서 가로, 좁으면 세로

## 하는 일 아닌 것

문구·동작 변경.
```


### 조회 당시 메타데이터와 관계


```json
{
  "id": "APP-1175",
  "uuid": "07047450-45ef-4eae-b85e-a52f7eb04064",
  "title": "회의 종료 안내 말풍선의 화살표·버튼 순서·위치와 종료 전 요약 탭 안내 디자인을 다듬습니다",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1175/회의-종료-안내-말풍선의-화살표버튼-순서위치와-종료-전-요약-탭-안내-디자인을-다듬습니다",
  "gitBranchName": "feature/app-1175-회의-종료-안내-말풍선의-화살표버튼-순서위치와-종료",
  "createdAt": "2026-10-18T03:47:39.838Z",
  "updatedAt": "2026-10-19T09:48:34.076Z",
  "archivedAt": null,
  "completedAt": "2026-10-18T03:51:10.090Z",
  "startedAt": "2026-10-18T03:47:39.898Z",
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
      "startedAt": "2026-10-18T03:47:39.838Z",
      "endedAt": "2026-10-18T03:51:10.109Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-18T03:51:10.109Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "project": "[PRO-64] 회의 종료 유도",
  "projectId": "9c6b5649-e0c0-4e25-8eaf-cf4924acad46",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "f09e9835-8f5f-4b1f-8fce-05bfd7f1139c",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1172",
        "title": "회의를 중지한 뒤 종료로 이어지지 않습니다 — 종료 안내 말풍선과 종료 전 요약 탭 안내가 없습니다"
      },
      {
        "id": "APP-1261",
        "title": "중지 안내 말풍선에서 회의를 종료해도 요약 탭으로 이동하지 않습니다"
      }
    ],
    "duplicateOf": null
  },
  "projectSnapshot": {
    "id": "P-APP-72",
    "uuid": "9c6b5649-e0c0-4e25-8eaf-cf4924acad46",
    "name": "[PRO-64] 회의 종료 유도",
    "status": {
      "id": "cc05a1f2-ffbc-4963-ab6d-6ed84107ae61",
      "name": "Completed",
      "type": "completed"
    },
    "completedAt": "2026-10-23T09:49:16.117Z",
    "url": "https://linear.app/minswon/project/pro-64-회의-종료-유도-1dd7cbd7a421"
  }
}
```


### 댓글



#### 43657881-29e7-41f2-97a7-7e546521e834


```json
{
  "id": "43657881-29e7-41f2-97a7-7e546521e834",
  "attachments": [],
  "createdAt": "2026-10-18T03:51:08.685Z",
  "updatedAt": "2026-10-18T03:51:08.670Z",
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
머지: dev (local squash)

**된 것**
- 말풍선: 화살표 표시(overflow-hidden 제거, 막대만 안쪽 래퍼에서 자름), 순서 「나중에 → 지금 종료 → 다시 보지 않기」, 헤더에서 18px 내려 띄움, 구분선 추가
- 진입·퇴장 애니메이션(버튼 쪽에서 펴지고 접힘, 감소된 모션 존중)
- 종료 전 요약 탭: 26px light 제목 + 번호·구슬 아이콘 카드 3장(차례로 올라옴), 참여자 안내는 한 줄, 종료 버튼은 카드 아래
- MSW 화면(Playwright)으로 말풍선·요약 탭 확인, 전체 테스트 2533개 통과

**안 된 것**
- 말풍선은 상태 전이를 흉내 낼 수 없어 마운트 시 강제로 띄워 확인

**설계와 달라진 것**
- 없습니다
```
