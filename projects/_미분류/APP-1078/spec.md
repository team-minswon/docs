# APP-1078 — 데스크톱 앱에서 브라우저 로그인을 취소한 뒤 다시 로그인하지 못하는 문제

갱신: 2026-10-16

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1078/데스크톱-앱에서-브라우저-로그인을-취소한-뒤-다시-로그인하지-못하는-문제)

Linear 삭제 검토를 위한 원문 보존이다. 상태 `Done`, 우선순위 `No priority`는 조회 당시 값이다. 원문의 완료 주장·수치·설계는 현재 구현을 재검증한 사실이 아니다(미확인). 원문은 서식과 사용자 정의 태그까지 유지하기 위해 코드 블록에 넣었다. 첨부는 링크와 메타데이터를 보존했으며 파일 자체는 내려받지 않았다.

## 이슈 본문 원문

```markdown
## 제품 결과

데스크톱 앱에서 Google 로그인을 시작했다가 브라우저에서 그만두더라도, 로그인 창을 닫고 다시 「Google 로그인」을 누르면 바로 새 로그인이 시작됩니다. 앱을 껐다 켜지 않아도 됩니다.

## 재현

1. 데스크톱 앱(Mac)에서 「Google 로그인」을 누릅니다. 크롬에 Google 계정 선택 화면이 열립니다.
2. 원하는 계정이 아니어서 크롬 탭을 닫거나, 「HeyMoa을(를) 여시겠습니까?」 대화상자에서 「취소」를 누릅니다.
3. 앱의 로그인 버튼이 계속 돌아갑니다(스피너).
4. 로그인 창의 X로 닫고 다시 「Google 로그인」을 누르면 「로그인하지 못했습니다. 다시 시도해 주세요.」 토스트가 뜨고 로그인이 시작되지 않습니다.
5. 앱을 종료했다가 다시 켜면 로그인됩니다. 코드상으로는 첫 시도 뒤 5분이 지나도 풀립니다.

## 왜 필요한가

데스크톱 로그인은 앱 main 프로세스의 `DesktopAuthBroker`(`apps/desktop/src/auth.ts`)가 한 번에 한 건만 들고 있습니다. 브라우저에서 그만두면 앱으로 돌아오는 콜백이 오지 않으므로, 진행 중인 건은 `AUTH_TIMEOUT_MS`(5분)가 지날 때까지 남아 있습니다.

웹 쪽 `GoogleLoginButton`(`components/auth/google-login-button.tsx`)은 `beginLogin()` 결과만 기다리고, 로그인 창을 닫을 때 `cancelAuth()`를 부르지 않습니다. preload에 `cancelAuth`와 IPC `heymoa:auth-cancel`은 이미 있지만 렌더러에서 호출하는 곳이 없습니다. 그래서 다시 누르면 broker가 `{ status: "error", reason: "busy" }`를 돌려주고, 버튼은 이를 일반 실패 토스트로 보여 줍니다.

## 하는 것

- [ ] 로그인 창(모달)을 닫거나 로그인 버튼이 사라질 때, 진행 중인 데스크톱 로그인을 `cancelAuth()`로 취소
- [ ] 진행 중인 로그인이 있는 상태에서 다시 누르면 이전 건을 취소하고 새로 시작하거나, 최소한 `busy`를 일반 실패와 구분해 처리
- [ ] 브라우저에서 돌아오지 않은 채 기다리는 동안 사용자가 그만둘 수 있는 방법(취소 동작) 확인

## 안 하는 것

* 서버 `/v1/auth/desktop/*` 계약 변경. 앱에서 버린 state는 서버에서 쓰이지 않고 만료됩니다.
* 브라우저 탭이 닫힌 것을 앱이 감지하는 기능. 웹 페이지 밖의 일이라 알 수 없습니다.
* 외부 연동(Linear·GitHub) 연결 흐름. 같은 broker를 쓰므로 동작이 같이 바뀌는지만 확인합니다.

## 완료 기준

- [ ] 재현 2단계 뒤 X로 닫고 다시 「Google 로그인」을 누르면 브라우저 로그인이 새로 열리고, 끝까지 진행하면 로그인됩니다(앱 재시작 없이).
- [ ] 첫 시도의 늦은 콜백이 도착해도 새 시도의 결과를 덮어쓰지 않습니다.
- [ ] `google-login-button.test.tsx`와 `apps/desktop/test/auth.test.cjs`에 취소 뒤 재시도 경우를 추가하고 `pnpm test:run && pnpm verify`가 통과합니다.

## 의존 관계

* 선행: 없음
* 후속: 없음

## 관련 문서

* 데스크톱 로그인 도입: <issue id="2161846b-78b7-4286-b0c6-f60553ca4b81" href="https://linear.app/minswon/issue/APP-893/데스크톱-앱에서-로그인외부-연동회의-녹음-사용하기-웹">APP-893</issue>(웹), <issue id="d0cd4c3a-e408-46c4-a536-c2ca1e16f8d0" href="https://linear.app/minswon/issue/APP-891/브라우저-로그인-결과를-데스크톱-앱-세션으로-연결하기-서버">APP-891</issue>(서버)

설계: docs `projects/_미분류/APP-1078/spec.md` (<pull-request id="f16098f9-eef0-4037-bf12-b3b1d7a416b1" href="https://linear.app/minswon/review/app-1078-데스크톱-로그인-취소-뒤-재시도-기록-80f00ef3fbda">team-minswon/docs#213</pull-request>)
```

## 댓글 원문

### 댓글 792d8403-3d90-44c2-8fd5-670da9310fc6

```json
{
  "id": "792d8403-3d90-44c2-8fd5-670da9310fc6",
  "attachments": [],
  "createdAt": "2026-10-12T08:02:11.022Z",
  "updatedAt": "2026-10-12T08:02:42.227Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "9fc83db1-4485-4e07-8473-a56682c5e20e",
    "name": "한지원"
  },
  "onBehalfOf": null
}
```

```markdown
머지: [3934e2f](https://github.com/team-minswon/heymoa-web/commit/3934e2f) (dev·main)

**된 것**
- 로그인을 기다리는 중에 로그인 모달을 닫으면(버튼 언마운트) 웹이 앱에 `cancelAuth()` 를 보내 앱의 로그인 자리를 풉니다. 다음 「Google 로그인」은 새 브라우저 로그인을 엽니다. `google-login-button.test.tsx` 에 대기 중 언마운트 → 취소 1회, 대기 없음 → 호출 없음 두 경우를 더했고, 고치기 전 코드에서 첫 경우가 실패하는 것을 먼저 확인했습니다.
- 앱 broker 쪽은 바꾸지 않고 `auth.test.cjs` 에 취소 뒤 재시도 경우를 더했습니다. 옛 state 의 늦은 콜백은 거절되고 새 시도만 성공합니다.
- 검증: `pnpm test:run` 2,288개, lint·typecheck·build, `pnpm test:e2e` 94개, `apps/desktop` 테스트 118개 모두 통과. codex 리뷰(gpt-6.1-sol) 지적 없음.
- 앱 재설치는 필요 없습니다. 웹만 바뀌었고 `cancelAuth` 는 `beginLogin` 과 같은 커밋(PRO-55 `a5f355e`)에 들어가 있습니다. main 배포 뒤 앱을 한 번 다시 켜면 새 웹을 받습니다.

**안 된 것**
- 실제 데스크톱 앱에서 재현 순서를 눌러 본 확인은 아직 없습니다.
- 모달을 연 채 기다리면 버튼은 계속 돕니다(그만두는 방법은 X).
- 설정 화면 Linear·GitHub 연동도 같은 broker 라 브라우저에서 그만두면 연결 버튼이 최대 5분 돕니다. 이 이슈 범위 밖입니다.
- 하는 것 2번(재클릭 시 이전 건 취소, `busy` 구분)은 하지 않았습니다. 모달을 닫아야만 다시 누를 수 있어서 1번으로 재현이 풀립니다.

**설계와 달라진 것**
- 없습니다. 설계 기록은 docs `projects/_미분류/APP-1078/spec.md` (docs#213) 입니다.
```

### 댓글 b7aed9d2-1b12-465e-ba06-9a9ed97dd3c3

```json
{
  "id": "b7aed9d2-1b12-465e-ba06-9a9ed97dd3c3",
  "attachments": [],
  "createdAt": "2026-10-12T07:57:52.387Z",
  "updatedAt": "2026-10-12T07:57:52.363Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "9fc83db1-4485-4e07-8473-a56682c5e20e",
    "name": "한지원"
  },
  "onBehalfOf": null
}
```

```markdown
착수합니다. 웹 `GoogleLoginButton` 이 로그인 모달이 닫힐 때 앱에 이미 있는 `cancelAuth()` 를 부르지 않는 것이 원인이라, 버튼이 대기 중에 언마운트되면 취소를 보내는 것부터 고칩니다.

순서: 버튼 테스트(대기 중 언마운트 → 취소 1회) → 수정 → 앱 broker 테스트(취소 뒤 재시도, 늦은 옛 콜백 무시) → 전체 게이트 → codex 리뷰 → dev 머지. 웹만 바꾸므로 앱 재설치는 필요 없습니다. 설계 기록은 docs `projects/_미분류/APP-1078/spec.md` 에 있습니다.
```

## 이슈 메타데이터와 관계

```json
{
  "id": "APP-1078",
  "uuid": "ac3bde3a-fe14-40b3-84cd-3b7eaa536b7c",
  "title": "데스크톱 앱에서 브라우저 로그인을 취소한 뒤 다시 로그인하지 못하는 문제",
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "url": "https://linear.app/minswon/issue/APP-1078/데스크톱-앱에서-브라우저-로그인을-취소한-뒤-다시-로그인하지-못하는-문제",
  "gitBranchName": "feature/app-1078-데스크톱-앱에서-브라우저-로그인을-취소한-뒤-다시",
  "createdAt": "2026-10-12T07:41:53.841Z",
  "updatedAt": "2026-10-12T08:02:09.694Z",
  "archivedAt": null,
  "completedAt": "2026-10-12T07:56:58.208Z",
  "startedAt": "2026-10-12T07:55:48.540Z",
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
  "attachments": [
    {
      "id": "dfbba648-c062-43d3-8364-1b84581e074b",
      "title": "[APP-1078] 데스크톱 로그인 취소 뒤 재시도 기록",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/213"
    }
  ],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-10-12T07:41:53.841Z",
      "endedAt": "2026-10-12T07:55:48.562Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-12T07:55:48.562Z",
      "endedAt": "2026-10-12T07:56:58.208Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-12T07:56:58.208Z",
      "endedAt": "2026-10-12T07:57:13.555Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-12T07:57:13.555Z",
      "endedAt": "2026-10-12T08:02:09.687Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-12T08:02:09.687Z",
      "endedAt": null
    }
  ],
  "createdBy": "한지원",
  "createdById": "9fc83db1-4485-4e07-8473-a56682c5e20e",
  "assignee": "한지원",
  "assigneeId": "9fc83db1-4485-4e07-8473-a56682c5e20e",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "f09e9835-8f5f-4b1f-8fce-05bfd7f1139c",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-891",
        "title": "브라우저 로그인 결과를 데스크톱 앱 세션으로 연결하기 (서버)"
      },
      {
        "id": "APP-893",
        "title": "데스크톱 앱에서 로그인·외부 연동·회의 녹음 사용하기 (웹)"
      }
    ],
    "duplicateOf": null
  }
}
```
