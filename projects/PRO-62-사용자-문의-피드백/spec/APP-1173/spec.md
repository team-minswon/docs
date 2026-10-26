# 사이드바에서 열리는 문의·피드백 창 (메일 방식 1차)

- 이슈: [APP-1173](https://linear.app/minswon/issue/APP-1173) — 후속 [APP-1176](https://linear.app/minswon/issue/APP-1176)
- 프로젝트: [PRO-62 사용자 문의·피드백](../../prd.md)
- 영향받는 서비스: heymoa-web
- 계약 변경: 없음

## 무엇이 문제인가

서비스 안에서 팀에 문의를 보낼 길이 없다. 푸터의 문의 메일은 랜딩에만 있다.

## 이렇게 만들었다

사이드바 「사용 가이드」 아래에 「문의·피드백」 항목과 창을 두었다. 분류와 내용(1,500자)을 받고 `mailto:` 미리 채움 · 내용 복사 · 주소 복사로 보냈다. 주소는 `lib/site.ts` 의 `contactEmail` 한 곳이다.

**이 방식은 APP-1174 · APP-1177 이 서버 접수로 대체했다.** 데스크톱 앱이 `mailto:` 를 못 열어 복사로만 보낼 수 있었고 접수 · 답 추적이 안 됐다. 메일 관련 코드(미리 채움 링크 · 복사 버튼)는 APP-1177 에서 제거했다.


---

## Linear 원문 보존 (2026-10-26)


출처: [APP-1173](https://linear.app/minswon/issue/APP-1173/서비스-안에서-문의피드백을-보낼-수-없습니다-사이드바에서-열리는-문의-창이-필요합니다). 조회 당시 상태는 Done다. 아래 원문은 과거 기록이며 현재 구현을 검증한 사실이 아니다. 코드 블록 안의 상대 경로와 링크는 원문 그대로 보존했다.


### 이슈 본문


```markdown
## 현상

사용 중 겪은 문제나 제안을 팀에 전할 길이 서비스 안에 없습니다. 푸터의 문의 메일(`team.minswon@gmail.com`)은 랜딩에만 있고, 워크스페이스 화면에서는 어디에도 없습니다. 데스크톱 앱은 `http(s)` 밖의 주소를 외부로 열지 않아 `mailto:` 링크가 동작하지 않습니다(`apps/desktop/src/policy.ts` 의 `externalUrl`).

## 할 일 (이번 이슈 = web 1차)

* 사이드바 「사용 가이드」 아래에 「문의·피드백」 항목을 둡니다
* 누르면 창이 열립니다: 분류(문의·버그·제안), 내용(최대 1500자), 현재 화면 경로와 환경 요약이 같이 담긴다는 안내
* 1차 전송 수단: **메일 앱으로 보내기**(`mailto:` 미리 채움) + **내용 복사** + 주소 복사. 데스크톱 앱처럼 메일 앱이 안 열리는 곳에서는 복사로 보낼 수 있습니다
* 주소는 `lib/site.ts` 의 `contactEmail` 한 곳을 씁니다

## 후속 (별도 이슈)

* server 가 SES 로 직접 보내는 `POST /v1/feedback`(횟수 제한 포함)을 만들면 이 창의 전송 수단만 바꿉니다

## 하는 일 아닌 것

서버 변경, 첨부 파일, 회의 내용 자동 첨부(개인정보).
```


### 조회 당시 메타데이터와 관계


```json
{
  "id": "APP-1173",
  "uuid": "74192702-2a38-4760-bc58-eabd8a76aa8e",
  "title": "서비스 안에서 문의·피드백을 보낼 수 없습니다 — 사이드바에서 열리는 문의 창이 필요합니다",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1173/서비스-안에서-문의피드백을-보낼-수-없습니다-사이드바에서-열리는-문의-창이-필요합니다",
  "gitBranchName": "feature/app-1173-서비스-안에서-문의피드백을-보낼-수-없습니다",
  "createdAt": "2026-10-18T03:44:51.128Z",
  "updatedAt": "2026-10-18T07:42:28.448Z",
  "archivedAt": null,
  "completedAt": "2026-10-18T03:47:25.787Z",
  "startedAt": "2026-10-18T03:44:51.187Z",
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
    "Feature"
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
      "startedAt": "2026-10-18T03:44:51.128Z",
      "endedAt": "2026-10-18T03:47:25.808Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-18T03:47:25.808Z",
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
        "id": "APP-1176",
        "title": "문의·피드백 분류를 장애·오류, 사용 문의, 기능 제안, 기타로 넓힙니다"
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



#### 514ee334-34cf-475d-8429-db58053fe6d5


```json
{
  "id": "514ee334-34cf-475d-8429-db58053fe6d5",
  "attachments": [],
  "createdAt": "2026-10-18T03:47:24.329Z",
  "updatedAt": "2026-10-18T03:47:24.288Z",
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
머지: dev (local squash, main 은 아직)

**된 것**
- 사이드바 「사용 가이드」 아래 「문의·피드백」 → 창: 분류(문의·버그·제안), 내용(1500자), 메일 앱으로 보내기(mailto 미리 채움), 내용 복사, 주소 복사
- 주소는 `lib/site.ts` contactEmail 한 곳, 화면 경로는 쿼리를 뺀 경로만, 회의 내용은 싣지 않음
- 전체 테스트 2533개 통과

**안 된 것**
- 화면(MSW)에서 열어 보는 확인은 아직 못 함(단위 테스트로만 확인)
- 데스크톱 앱에서는 mailto 가 안 열려 복사로만 보낼 수 있음 → 서버 전송은 APP-1174

**설계와 달라진 것**
- 없습니다
```
