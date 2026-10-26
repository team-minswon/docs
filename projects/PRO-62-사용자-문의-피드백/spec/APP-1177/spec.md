# 문의 창이 서버로 보내고 내 문의와 새 답변 표시를 보인다

- 이슈: [APP-1177](https://linear.app/minswon/issue/APP-1177)
- 프로젝트: [PRO-62 사용자 문의·피드백](../../prd.md)
- 영향받는 서비스: heymoa-web
- 계약 변경: 없음(APP-1174 의 계약을 소비)

## 무엇이 문제인가

문의 창이 메일에 기대어 데스크톱에서 열리지 않고, 보낸 뒤 답을 받을 길이 없다.

## 이렇게 만들었다

- **보내기 탭**: 분류 타일 2×2(선 아이콘 · 한 줄 설명), 내용(1,200자 + 화면 경로 · 환경 꼬리가 합쳐 서버 한도 1,500자 안), 글자 수, 취소 · 보내기. 한도 초과(429)는 서버 문구가 토스트로 나온다. 보낸 뒤 「내 문의」로 옮기고 토스트는 두 줄로 나눈다(제목 + 설명).
- **내 문의 탭**: 보낸 문의 카드(분류 · 시각 · 상태 칩 · 내용), 답이 있으면 회색 답변 말풍선. 보낼 때 붙인 화면 · 환경 꼬리는 보내는 사람에게 다시 보이지 않는다. 로딩 · 실패 · 빈 상태를 구분한다(APP-1180).
- **두 탭의 높이를 고정한다.** 내 문의가 비어 창이 줄어들면 불편하다는 요청이었다.
- **디자인**: 흰 배경에 선택한 타일만 연한 회색. 그라데이션 아이콘은 쓰지 않는다.
- **사이드바 숫자**: 「문의·피드백」 옆에 새 답변 수. 「내 문의」를 열어 보는 순간 사라진다. 본 시각은 이 브라우저에만 기억한다(`heymoa:u:{userId}:feedback-seen`, PRO-63).
- 메일 관련 코드(미리 채움 링크 · 복사)를 제거했다.

## 시험

- 단위: 보내기 호출, 내 문의의 답 · 꼬리 숨김 · 새 답변 숫자 해제, 로딩 · 실패, 사이드바와 창의 읽음 상태 공유.
- 목 서버에서 보내기 → 내 문의 왕복(Playwright).


---

## Linear 원문 보존 (2026-10-26)


출처: [APP-1177](https://linear.app/minswon/issue/APP-1177/문의피드백이-메일-앱에-의존해-보낼-수-없고-보낸-문의와-답변을-볼-수-없습니다). 조회 당시 상태는 Done다. 아래 원문은 과거 기록이며 현재 구현을 검증한 사실이 아니다. 코드 블록 안의 상대 경로와 링크는 원문 그대로 보존했다.


### 이슈 본문


```markdown
## 현상

문의 창이 mailto 에 기대어 데스크톱 앱에서는 열리지 않고, 보낸 뒤 답을 받을 길이 없습니다. 서버가 접수·조회 API(<issue id="44fa98e1-625a-4da7-bf6b-906c22f25a28" href="https://linear.app/minswon/issue/APP-1174/사용자-문의피드백을-서버가-접수저장하고-slack-알림과-내-문의-조회를-제공하는-api가-없습니다">APP-1174</issue>)를 갖췄습니다.

## 할 일

* 문의 창을 `POST /v1/feedbacks` 로 보내게 바꿉니다. 분류 타일 2x2(아이콘·한 줄 설명), 글자 수 표시, 한도 초과(429) 안내
* 「보내기 / 내 문의」 두 탭. 내 문의는 보낸 문의와 상태(접수됨·답변 완료), 운영자 답변 말풍선을 보여 줍니다
* 사이드바 「문의·피드백」에 아직 안 본 답변 수를 조용한 숫자로 표시합니다
* 계약 미러(`openapi3.yml`)와 MSW 목을 맞춥니다

## 하는 일 아닌 것

관리자 화면, Slack 스레드 답장. 답변은 운영자가 DB 에 직접 넣습니다.
```


### 조회 당시 메타데이터와 관계


```json
{
  "id": "APP-1177",
  "uuid": "62ad3a2d-d5ae-48d5-b18f-734e37fdbbd4",
  "title": "문의·피드백이 메일 앱에 의존해 보낼 수 없고, 보낸 문의와 답변을 볼 수 없습니다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1177/문의피드백이-메일-앱에-의존해-보낼-수-없고-보낸-문의와-답변을-볼-수-없습니다",
  "gitBranchName": "feature/app-1177-문의피드백이-메일-앱에-의존해-보낼-수-없고-보낸",
  "createdAt": "2026-10-18T04:37:43.262Z",
  "updatedAt": "2026-10-21T14:00:14.687Z",
  "archivedAt": null,
  "completedAt": "2026-10-18T04:46:38.471Z",
  "startedAt": "2026-10-18T04:37:43.332Z",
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
      "startedAt": "2026-10-18T04:37:43.262Z",
      "endedAt": "2026-10-18T04:46:38.490Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-18T04:46:38.490Z",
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
        "id": "APP-1292",
        "title": "문의·피드백 창의 보내기 버튼 아래 여백이 없습니다"
      },
      {
        "id": "APP-1275",
        "title": "회의 종료 직후 회의 기록 경험을 묻는 의견 창"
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



#### be8289aa-e111-4ea3-a440-f6069c66da9e


```json
{
  "id": "be8289aa-e111-4ea3-a440-f6069c66da9e",
  "attachments": [],
  "createdAt": "2026-10-18T04:46:36.306Z",
  "updatedAt": "2026-10-18T04:46:36.286Z",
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
머지: dev 에 squash, main 을 ff 해 Vercel 배포를 시작했습니다.

**된 것**
- 문의 창이 `POST /v1/feedbacks` 로 보냅니다. 분류 타일 2x2(선 아이콘·한 줄 설명), 글자 수(1200자, 화면·환경 꼬리 포함 서버 1500자 안), 한도 초과 시 서버 문구 토스트
- 「보내기 / 내 문의」 탭. 내 문의는 상태 칩(접수됨·답변 완료)과 운영자 답변 말풍선, 빈 상태
- 사이드바 「문의·피드백」에 새 답변 수 숫자(본 시각은 브라우저 localStorage)
- 계약 미러·orval·MSW 목 반영. 목에서 Playwright 로 보내기→내 문의 왕복 확인
- vitest 2534·lint·typecheck·build 통과

**안 된 것**
- `pnpm test:e2e` 중 `smoke.spec.ts` 「assigns a workspace member who is not yet a participant…」 1건이 dev 에서도 이미 실패합니다(화자 후보를 참여자로 한정한 이전 변경과 어긋남, 이 이슈와 무관). 나머지 110건 통과
- 운영 실제 접수는 배포 뒤 한 건 보내 봐야 확인됩니다

**설계와 달라진 것**
- 상태 열(RECEIVED/ANSWERED)을 두지 않고 `answer` 유무로 가릅니다
- Slack 알림에 보낸 사람 이름과 본문이 실립니다(요청에 따라 logging 규칙의 예외 한 줄)
```
