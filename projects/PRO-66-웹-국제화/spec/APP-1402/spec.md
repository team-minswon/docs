# APP-1402 — 로그인 동의 안내 줄을 없애 체크 전후 높이를 같게 하기

갱신: 2026-11-11

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1402/로그인-동의-안내-줄을-없애-체크-전후-높이를-같게-하기)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 그대로 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체는 내려받지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

<issue id="b2e23653-8acb-417a-a42f-496baef31ebf" label="APP-1277" href="https://linear.app/minswon/issue/APP-1277/로그인-창-개인정보처리방침이용약관-동의-체크박스" /> 로그인 동의 체크박스 아래 「동의해야 로그인할 수 있습니다」 줄이 체크 전에만 보여서, 체크하면 줄이 사라지고 로그인 모달 높이가 바뀐다.

## 할 일

* 상시 안내 줄을 없앤다. 체크 전 Google 버튼은 비활성처럼 보이기만 한다(`aria-disabled`, 실제 `disabled` 아님 — 클릭을 받는다).
* 체크하지 않은 채 버튼을 누르면 높이 변화 없이 체크박스를 짧게 강조한다(테두리 색 + 가벼운 흔들림, `prefers-reduced-motion` 이면 색만).
* 스크린리더에는 시각적으로 숨긴 문장을 `aria-describedby`·`aria-live` 로 알린다.
* 같은 부품을 쓰는 로그인 카드(워크스페이스 로그인 카드)와 다시 동의 화면(`/auth/callback` ask)도 같이.

## 확인

* 1440·1024 렌더에서 체크 전후 모달 높이가 같다.
* vitest·e2e(login-consent) 기대값 갱신.
```

### Linear 댓글 원문

#### 댓글 ccffa07f-44d6-497c-98fa-a6405ebf96eb

```json
{
  "id": "ccffa07f-44d6-497c-98fa-a6405ebf96eb",
  "attachments": [],
  "createdAt": "2026-10-23T02:34:11.827Z",
  "updatedAt": "2026-10-23T02:34:11.793Z",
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
완료 — web dev `cdfc1a0a` → `origin/main` 1587f605 push, Vercel success.

- 안내 줄 제거, Google 버튼은 `aria-disabled`(클릭 받음). 체크 전 클릭 → 체크박스로 초점 + 빨간 테두리·흔들림(reduced-motion 이면 색만), sr-only 설명(`aria-describedby`)·`role=status` 로 알림. 로그인 창·워크스페이스 로그인 카드·다시 동의 화면 공통.
- 1440·1024 실측: 창 offsetHeight 407 → 체크 전 클릭 후 407 → 체크 후 407.
- 게이트: test:run 3104 통과·lint(기존 경고 1)·typecheck·build·oauth e2e 24 통과. 전체 e2e 는 단독 재실행에서 `help-dialog-overlay-scrollbar.spec.ts`(알림 목록 막대 1440·1024)만 실패 — 변경 전 dev(1e197734)에서도 같은 실패라 이 이슈와 무관.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1402",
  "uuid": "7672b162-7684-490d-9f1f-36f7d622c80d",
  "title": "로그인 동의 안내 줄을 없애 체크 전후 높이를 같게 하기",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1402/로그인-동의-안내-줄을-없애-체크-전후-높이를-같게-하기",
  "gitBranchName": "feature/app-1402-로그인-동의-안내-줄을-없애-체크-전후",
  "createdAt": "2026-10-23T02:10:33.932Z",
  "updatedAt": "2026-10-23T02:34:08.293Z",
  "archivedAt": null,
  "completedAt": "2026-10-23T02:34:08.271Z",
  "startedAt": "2026-10-23T02:10:34.081Z",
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
      "startedAt": "2026-10-23T02:10:33.932Z",
      "endedAt": "2026-10-23T02:34:08.289Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-23T02:34:08.289Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "project": "[PRO-66] 웹 국제화(한국어·영어)",
  "projectId": "94d17c06-84c4-46a3-bd66-4574ae54d52a",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "41437c18-1da5-4b1c-8206-958bf0fc96c5",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [],
    "duplicateOf": null
  }
}
```
