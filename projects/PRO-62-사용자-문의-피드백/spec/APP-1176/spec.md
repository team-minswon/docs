# 문의 분류를 장애·오류 / 사용 문의 / 기능 제안 / 기타로 넓힌다

- 이슈: [APP-1176](https://linear.app/minswon/issue/APP-1176)
- 프로젝트: [PRO-62 사용자 문의·피드백](../../prd.md)
- 영향받는 서비스: heymoa-web
- 계약 변경: 없음(이후 APP-1174 가 같은 네 값을 서버 계약으로 고정)

## 무엇이 문제인가

분류가 문의 · 버그 · 제안 셋이라 받는 쪽이 장애 제보와 사용 질문을 제목만으로 가를 수 없다.

## 이렇게 만들었다

분류를 장애·오류 · 사용 문의 · 기능 제안 · 기타로 바꿨다. 장애·오류를 고르면 안내 문구가 「언제 · 어느 화면에서 · 무엇이 안 됐는지」를 적으라고 바뀐다. 서버 계약에서는 `INCIDENT` · `QUESTION` · `SUGGESTION` · `OTHER` 이고 값 집합은 `ExposedEnumContractTest` 가 고정한다.


---

## Linear 원문 보존 (2026-10-26)


출처: [APP-1176](https://linear.app/minswon/issue/APP-1176/문의피드백-분류를-장애오류-사용-문의-기능-제안-기타로-넓힙니다). 조회 당시 상태는 Done다. 아래 원문은 과거 기록이며 현재 구현을 검증한 사실이 아니다. 코드 블록 안의 상대 경로와 링크는 원문 그대로 보존했다.


### 이슈 본문


```markdown
## 현상

<issue id="74192702-2a38-4760-bc58-eabd8a76aa8e" href="https://linear.app/minswon/issue/APP-1173/서비스-안에서-문의피드백을-보낼-수-없습니다-사이드바에서-열리는-문의-창이-필요합니다">APP-1173</issue> 의 분류가 문의·버그·제안 셋이라, 받는 쪽이 장애 제보와 사용 질문을 메일 제목만으로 가를 수 없습니다.

## 할 일

* 분류를 「장애·오류」「사용 문의」「기능 제안」「기타」로 바꿉니다. 메일 제목과 본문 머리에 분류가 그대로 실립니다
* 장애·오류를 고르면 안내 문구를 바꿉니다: 언제·어디서(화면)·무엇이 안 됐는지를 적으면 빨리 고칠 수 있다

## 하는 일 아닌 것

서버 전송(<issue id="44fa98e1-625a-4da7-bf6b-906c22f25a28" href="https://linear.app/minswon/issue/APP-1174/사용자-문의피드백을-서버가-메일로-받아-팀에-전달하는-api가-없습니다">APP-1174</issue>).
```


### 조회 당시 메타데이터와 관계


```json
{
  "id": "APP-1176",
  "uuid": "82a29f68-7002-4f6c-8a9e-259c88cbe493",
  "title": "문의·피드백 분류를 장애·오류, 사용 문의, 기능 제안, 기타로 넓힙니다",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1176/문의피드백-분류를-장애오류-사용-문의-기능-제안-기타로-넓힙니다",
  "gitBranchName": "feature/app-1176-문의피드백-분류를-장애오류-사용-문의-기능-제안",
  "createdAt": "2026-10-18T03:51:18.317Z",
  "updatedAt": "2026-10-18T07:42:32.009Z",
  "archivedAt": null,
  "completedAt": "2026-10-18T03:52:39.030Z",
  "startedAt": "2026-10-18T03:51:18.777Z",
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
      "startedAt": "2026-10-18T03:51:18.317Z",
      "endedAt": "2026-10-18T03:52:39.053Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-18T03:52:39.053Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "project": "[PRO-62] 사용자 문의·피드백",
  "projectId": "1065e30e-d40e-4e52-90a4-216c00611b6c",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "f09e9835-8f5f-4b1f-8fce-05bfd7f1139c",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1174",
        "title": "사용자 문의·피드백을 서버가 접수·저장하고 Slack 알림과 내 문의 조회를 제공하는 API가 없습니다"
      },
      {
        "id": "APP-1173",
        "title": "서비스 안에서 문의·피드백을 보낼 수 없습니다 — 사이드바에서 열리는 문의 창이 필요합니다"
      }
    ],
    "duplicateOf": null
  },
  "projectSnapshot": {
    "id": "P-APP-70",
    "uuid": "1065e30e-d40e-4e52-90a4-216c00611b6c",
    "name": "[PRO-62] 사용자 문의·피드백",
    "status": {
      "id": "cc05a1f2-ffbc-4963-ab6d-6ed84107ae61",
      "name": "Completed",
      "type": "completed"
    },
    "completedAt": "2026-10-23T09:49:19.120Z",
    "url": "https://linear.app/minswon/project/pro-62-사용자-문의피드백-3485bfa067b9"
  }
}
```


### 댓글



#### 0d709e22-a68c-4c78-85be-a598328b0a8c


```json
{
  "id": "0d709e22-a68c-4c78-85be-a598328b0a8c",
  "attachments": [],
  "createdAt": "2026-10-18T03:52:37.606Z",
  "updatedAt": "2026-10-18T03:52:37.586Z",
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
머지: dev (local squash) → main ff 푸시(Vercel 배포)

**된 것**
- 분류를 「장애·오류」「사용 문의」「기능 제안」「기타」로 변경, 분류별 입력 안내 문구, 메일 제목·본문 머리에 분류 포함(장애·오류는 「장애 제보」)
- 전체 테스트 2533개 통과

**안 된 것**
- 서버 전송은 APP-1174 (메일은 계속 팀 주소로 가고, 보내는 주체만 서버로 바뀜)

**설계와 달라진 것**
- 없습니다
```
