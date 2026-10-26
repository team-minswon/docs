# 문의 답변 읽음을 서버가 기억한다

- 이슈: [APP-1213](https://linear.app/minswon/issue/APP-1213) (web 짝: [APP-1214](https://linear.app/minswon/issue/APP-1214))
- 프로젝트: [PRO-62 사용자 문의·피드백](../../prd.md)
- 영향받는 서비스: heymoa-server · heymoa-web
- 계약 변경: 있음 — `GET /v1/feedbacks` 항목에 `answerSeen`, `POST /v1/feedbacks/answers/seen`(204) 신설

## 무엇이 문제인가

「새 답변」 숫자(사이드바 「문의·피드백 1」, 창의 「내 문의 1」)를 web 이 브라우저 localStorage 의 「본 답변 시각」으로 셌다. 운영 사이트·미리보기 주소·데스크톱 앱·다른 브라우저마다 저장소가 달라, 한 곳에서 읽은 답변이 다른 곳에서 다시 1 로 떴다.

## 이렇게 만들었다

- **저장**: `feedbacks.answer_seen_at`(nullable timestamptz). 기존 행은 null(= 안 읽음) 그대로 둔다 — 아직 실제 사용자가 없어 옛 브라우저 기록을 옮기지 않는다. 운영자가 DB 로 `answer`·`answered_at` 을 넣는 방식과 `ck_feedbacks_answer` 제약은 그대로다.
- **판정**: `answerSeen = answered_at 이 있고 answer_seen_at >= answered_at`. 운영자가 답을 고치며 `answered_at` 을 늦추면 다시 새 답변이 된다. 답이 없으면 false.
- **조회**: `GET /v1/feedbacks` 항목에 `answerSeen: boolean`(필수, null 아님). 새 답변 수 = `answer` 가 있고 `answerSeen` 이 false 인 항목 수.
- **읽음 처리**: `POST /v1/feedbacks/answers/seen`, 본문 없음, 204. 내 문의 중 답변이 있고 안 읽은 것을 한 번에 읽음으로 한다. 이미 읽은 것은 건드리지 않아 멱등이고, 남의 문의는 `user_id` 조건으로 바뀌지 않는다.
  - 경로: 대상이 문의 하나가 아니라 내 답변 전체라 `{feedbackId}` 를 두지 않았고, 상태 전이를 마지막 세그먼트에 적는 기존 관례(`…/cancel`·`…/resolve`)를 따라 `answers/seen` 이다.
  - 읽음 시각은 **DB 시계**(`now()`)로 적는다. 운영자도 DB 에서 `answered_at` 을 넣으니 같은 시계끼리 비교된다 — 앱 시계가 앞서 미래 시각이 적히면 그 사이 고친 답변이 읽음으로 남는다.
- **로그**: 바뀐 행이 있을 때만 `문의 답변 읽음 처리: userId, count`. 문의 본문·이름은 싣지 않는다.

## 일부러 안 한 것

- 「이 시각까지 답변된 것만」(`until`)·문의 id 목록 인자. 사용자가 단순한 「전부 읽음」으로 정했다. 그래서 「내 문의」 탭이 받아 둔 목록(최대 60초 묵음)보다 늦게 도착한 답변이 탭을 연 순간 함께 읽음이 될 수 있다. 최신 50건 밖의 옛 문의도 같이 읽음이 된다.
- 옛 localStorage 값의 서버 이전. 지금까지 쓴 사람이 요청자뿐이라 web 은 옛 키를 지우기만 한다.

## 시험

- 도메인 단위: 답 없음·안 읽음·읽음·읽은 뒤 고침.
- 영속 통합(실제 DB): 내 것만·답 있는 것만 바뀜, 다시 불러도 0건, `now()` 로 답을 고치면 다시 안 읽음 → 다시 읽음, 미래 `answered_at` 을 읽음 시각으로 끌어오지 않음.
- 문서화 시험: 조회 응답의 `answerSeen` true/false, 읽음 처리 204.

## 배포 순서

server 를 먼저 배포한다. web(APP-1214)은 `answerSeen` 이 없는 옛 응답이면 숫자를 그리지 않으므로, server 배포 전까지 운영에서는 새 답변 숫자가 보이지 않는다.


---

## Linear 원문 보존 (2026-10-26)


출처: [APP-1213](https://linear.app/minswon/issue/APP-1213/문의-답변을-읽었는지-서버가-몰라-기기주소마다-새-답변-숫자가-다시-뜹니다). 조회 당시 상태는 Done다. 아래 원문은 과거 기록이며 현재 구현을 검증한 사실이 아니다. 코드 블록 안의 상대 경로와 링크는 원문 그대로 보존했다.


### 이슈 본문


```markdown
## 현상

「새 답변」 숫자(사이드바 「문의·피드백 1」, 창의 「내 문의 1」)의 읽음 여부를 web 이 브라우저 localStorage 에만 적어, 운영 사이트·미리보기 주소·데스크톱 앱·다른 브라우저마다 읽은 답변이 다시 1 로 뜹니다. 서버는 읽음을 모릅니다.

## 할 일

* `feedbacks.answer_seen_at` (nullable timestamptz) 추가. 읽음 판정은 `answer_seen_at >= answered_at` (운영자가 답변을 고쳐 `answered_at` 이 늦어지면 다시 새 답변)
* `GET /v1/feedbacks` 항목에 `answerSeen: boolean` (답변 없으면 false)
* 읽음 처리 엔드포인트 (본인 것만, 멱등, 204). 본인 것 중 답 있는 미읽음 전부를 읽음 (옛 localStorage 값은 옮기지 않음 — 요청자 결정)
* 운영자가 DB 로 답을 넣는 방식은 그대로
```


### 조회 당시 메타데이터와 관계


```json
{
  "id": "APP-1213",
  "uuid": "80cf06bc-ef40-4223-a8e6-2de33d942b9e",
  "title": "문의 답변을 읽었는지 서버가 몰라 기기·주소마다 새 답변 숫자가 다시 뜹니다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1213/문의-답변을-읽었는지-서버가-몰라-기기주소마다-새-답변-숫자가-다시-뜹니다",
  "gitBranchName": "feature/app-1213-문의-답변을-읽었는지-서버가-몰라-기기주소마다-새",
  "createdAt": "2026-10-18T09:25:13.966Z",
  "updatedAt": "2026-10-18T10:18:27.620Z",
  "archivedAt": null,
  "completedAt": "2026-10-18T10:17:59.006Z",
  "startedAt": "2026-10-18T09:25:14.024Z",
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
    "Improvement"
  ],
  "attachments": [
    {
      "id": "374ab039-2e59-4a5e-a85d-0668b07c50ee",
      "title": "[APP-1213] 문의 답변을 읽었는지 서버가 기억합니다",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/479"
    }
  ],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-18T09:25:13.966Z",
      "endedAt": "2026-10-18T10:17:59.024Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-18T10:17:59.024Z",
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
    "blocks": [
      {
        "id": "APP-1214",
        "title": "문의 새 답변 숫자를 브라우저마다 따로 기억해 다른 기기·주소에서 읽은 답변이 다시 1 로 뜹니다"
      }
    ],
    "blockedBy": [],
    "relatedTo": [],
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



#### bc10c0a3-0b0c-4c98-8fb3-ce6da47e1f09


```json
{
  "id": "bc10c0a3-0b0c-4c98-8fb3-ce6da47e1f09",
  "attachments": [],
  "createdAt": "2026-10-18T10:18:16.961Z",
  "updatedAt": "2026-10-18T10:18:16.928Z",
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
PR: https://github.com/team-minswon/heymoa-server/pull/479 (dev `21f245642`)

**된 것**
- `feedbacks.answer_seen_at` 추가(`V20261018_1825`, 열 추가만·기존 행 null).
- `GET /v1/feedbacks` 항목에 `answerSeen: boolean` — `answered_at` 이 있고 `answer_seen_at >= answered_at` 일 때 true. 답을 고쳐 `answered_at` 이 늦어지면 다시 false.
- `POST /v1/feedbacks/answers/seen`(본문 없음, 204): 내 문의 중 답 있는 미읽음을 한 번에 읽음. 멱등이고 남의 문의는 안 바뀝니다. 읽음 시각은 DB `now()`.
- 실제 Postgres 통합 시험(범위·멱등·답 고침·미래 시각), 도메인·서비스 단위 시험, 문서화 시험. `spotlessCheck build` 통과(rebase 뒤 재실행). codex 3회 — P2 두 건(앱 시계, 미래 시각 끌어오기) 반영.
- docs 미러·스펙: docs `86c68619` 로컬 커밋(push 전).

**안 된 것**
- 배포는 하지 않았습니다. web(APP-1214)보다 먼저 배포해야 합니다.

**설계와 달라진 것**
- 착수 댓글의 `answeredUntil` 인자는 요청자 결정으로 빼고 「전부 읽음」으로 단순화했습니다. 그래서 받아 둔 목록보다 늦게 도착한 답변이 탭을 연 순간 함께 읽음이 될 수 있습니다.
```


#### d0b4cf98-a0d0-4e41-8c06-eeed85d8a843


```json
{
  "id": "d0b4cf98-a0d0-4e41-8c06-eeed85d8a843",
  "attachments": [],
  "createdAt": "2026-10-18T09:25:29.169Z",
  "updatedAt": "2026-10-18T09:25:29.150Z",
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
- `feedbacks.answer_seen_at` 마이그레이션 → 도메인·엔티티 → `answerSeen` 응답 필드 순으로 갑니다.
- 읽음 처리는 `POST /v1/feedbacks/answers/seen` 에 `answeredUntil`(이 시각까지 답변된 것만)을 받는 쪽으로 설계합니다. 탭을 연 순간 화면에 없던 늦은 답변까지 읽음이 되는 경합과, 옛 localStorage 값 옮기기(옛 값 이후 답변은 미읽음 유지)를 같은 인자 하나로 막기 위해서입니다.
- DocsTest·서비스 단위 시험·영속 IT 를 더하고 `spotlessCheck build` 로 확인합니다.
```
