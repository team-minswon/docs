# APP-1303 — 알림 설정 저장소와 정책 표 (서버)

갱신: 2026-10-26


---

## Linear 원문 보존 (2026-10-26)


출처: [APP-1303](https://linear.app/minswon/issue/APP-1303/알림-설정-저장소와-정책-표-서버). 조회 당시 상태는 Done다. 아래 원문은 과거 기록이며 현재 구현을 검증한 사실이 아니다. 코드 블록 안의 상대 경로와 링크는 원문 그대로 보존했다.


### 이슈 본문


```markdown
## 배경

서버에는 사용자 설정 저장소가 없다. `users`에 설정 열이 없고 `/v1/users/me`는 조회만 한다. 그래서 어떤 알림을 어떤 채널로 받을지 고를 수도, 발송 직전에 확인할 수도 없다. 트랙 A의 리마인더 메일과 자동 종료 안내 메일은 사용자가 끌 수 있어야 하고(수신거부, I13), 그 선택을 발송 직전에 읽을 곳이 필요하다. 이 이슈는 **서버 저장소와 확인 포트만** 만든다. 설정 화면은 트랙 B(I10)가 만든다. 이 이슈가 끝나면 서버가 종류·채널별 선택과 「알림 모두 끄기」·「메일 모두 끄기」를 저장하고, 리마인더 소비자(I17)와 자동 종료 안내 소비자(I30), 수신거부(I13)가 같은 저장소를 읽고 쓴다.

## 하는 것

- [ ] `notification_settings(user_id, mute_all, mute_email, unsubscribe_token_version)`와 `notification_preferences(user_id, type, channel, enabled)`를 더한다. 행이 없으면 정책 표의 기본값이다. `unsubscribe_token_version`은 수신거부 링크를 사용자 단위로 한꺼번에 무효화하는 값이다(I13). 행이 없으면 0이다
- [ ] 정책 표를 둔다: 종류별 카테고리, 성격(「처리 필요」·「알려 줌」), 기본 채널, 필수 여부, 메일 종류. 이 이슈에서 등록하는 종류는 `WORKSPACE_INVITATION`(필수), `MEETING_PAUSED_REMINDER`(선택, 메일만), `MEETING_AUTO_ENDED`(선택, 메일만, 자동 종료 안내 메일)다. **마지막 둘은 하나의 설정 항목을 공유한다**: 정책 표에서 같은 설정 키(`MEETING_PAUSED_REMINDER`의 메일 선택)를 가리키므로 사용자는 「중지된 회의 메일」 하나를 켜고 끈다. 수신거부 링크(I13)도 이 항목을 끈다 새 종류는 표에 한 줄을 더하면 되고 DB 제약을 건드리지 않는다
- [ ] **기본값 규칙**: 앞으로 더하는 선택 알림 종류는 웹 켜짐·메일 꺼짐이 기본이다. 중지된 회의 메일(리마인더와 자동 종료 안내)은 켜짐이 기본인 **유일한 명시 예외**다(앱을 떠난 사람에게 알리는 것이 목적이기 때문이다). 이미 나간 종류의 기본값은 바꾸지 않는다. 이 규칙을 정책 표 테스트가 고정한다
- [ ] 유효 설정 계산: 웹은 `필수 또는 (종류의 웹 선택 그리고 mute_all 아님)`, 메일은 `필수 또는 (종류의 메일 선택 그리고 mute_all 아님 그리고 mute_email 아님)`이다. 전체 끄기는 종류별 값을 지우지 않고 가려서 풀면 이전 선택이 돌아온다
- [ ] 발송 직전 확인용 포트를 둔다(`core`). 리마인더 소비자(I17)와 자동 종료 안내 소비자(I30)가 쓰고, 트랙 B의 디스패처(I07)가 같은 포트를 쓴다
- [ ] API: `GET /v1/notification-settings`(유효 설정, 잠금·제공 여부 포함), `PUT /v1/notification-settings`(두 전체 끄기), `PUT /v1/notification-settings/items`(종류·채널 하나), `DELETE /v1/notification-settings`(기본값으로 되돌리기, 멱등). 사용자 id를 경로로 받지 않는다. 화면은 트랙 B에서 붙는다
- [ ] 필수 종류에 대한 변경 요청은 거절한다. 제공하지 않는 채널(예: 리마인더의 웹, 분석 완료 알림의 메일)의 변경도 거절한다
- [ ] 계약 산출물을 갱신한다: `./gradlew clean openapi3`

## 안 하는 것

* 설정 화면: I10(트랙 B)
* 메일 안의 수신거부: I13. 알림 행을 만드는 디스패처: I07(트랙 B)
* 워크스페이스별 재정의, 메일 받는 주소 변경, 방해 금지 시간

## 완료 기준

- [ ] 종류×채널×(전체 끄기·메일 끄기)의 모든 조합에 대해 유효 설정이 위 식과 같다(표 테스트)
- [ ] 정책 표 테스트: 중지된 회의 메일(리마인더·자동 종료 안내)만 기본 켜짐이고, 그 밖의 선택 종류(가짜 종류 포함)의 기본값은 웹 켜짐·메일 꺼짐이다
- [ ] 알림 모두 끄기를 켰다 풀면 종류별 선택이 그대로 돌아온다(테스트)
- [ ] 기본값으로 되돌리기를 두 번 불러도 결과가 같고 필수 알림은 영향이 없다(테스트)
- [ ] 필수 종류나 제공하지 않는 채널의 변경 요청은 거절된다(테스트)
- [ ] 정책 표에 새 종류를 더해도 기존 사용자의 설정 행을 백필하지 않는다(테스트)
- [ ] `./gradlew spotlessCheck build`가 통과한다. 계약 미러 커밋 SHA를 남긴다

---

* 선행: 없음
* 후속: <issue id="4d3f04b0-7b06-4962-a10d-7af35938a96e" href="https://linear.app/minswon/issue/APP-1338/알림-디스패처-정책-표-기반-웹-알림메일-접수와-초대-알림-이전">APP-1338</issue> (PRO-67-I07), <issue id="dc630e71-10e8-4257-9e39-191c5eb3efdb" href="https://linear.app/minswon/issue/APP-1341/설정-계정-알림-탭과-메일-푸터용-리다이렉트-라우트">APP-1341</issue> (PRO-67-I10), <issue id="b5a60d6b-1cbf-412d-a483-384070eb27aa" href="https://linear.app/minswon/issue/APP-1311/%EB%A9%94%EC%9D%BC-%EC%88%98%EC%8B%A0%EA%B1%B0%EB%B6%80-%EC%84%9C%EB%AA%85-%ED%86%A0%ED%81%B0-list-unsubscribe-%EC%9B%90%ED%81%B4%EB%A6%AD-%ED%97%A4%EB%8D%94">APP-1311</issue> (PRO-67-I13), <issue id="964f20ce-d088-4061-957c-c2a9bec9c9e6" href="https://linear.app/minswon/issue/APP-1315/%EC%A4%91%EC%A7%80-%ED%9A%8C%EC%9D%98-%EB%A6%AC%EB%A7%88%EC%9D%B8%EB%8D%94-%EB%A9%94%EC%9D%BC-%EC%A0%91%EC%88%98-%EC%86%8C%EB%B9%84-%EC%9E%AC%ED%99%95%EC%9D%B8-%ED%95%98%EB%A3%A8-%EC%83%81%ED%95%9C-%EC%9D%B4%EC%9B%94-%EC%9E%90%EB%8F%99-%EC%A2%85%EB%A3%8C-%EC%98%88%EC%A0%95-%EC%A4%84">APP-1315</issue> (PRO-67-I17)
* 트랙(마일스톤): A-1 · 중지 회의 리마인더
* PRD: docs `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/prd.md`
* 프로젝트 문서: `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/erd.md`, `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/contract.md`, `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/userflow.md`(알림 설정), `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/migration.md`(트랙 A 순서)

Source: PRO-67-I08 · docs `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/issues/PRO-67-I08-server-notification-settings.md` @ `38bb1549`
```


### 조회 당시 메타데이터와 관계


```json
{
  "id": "APP-1303",
  "uuid": "4449beeb-8ab1-44f0-93bd-69c0f66764dc",
  "title": "알림 설정 저장소와 정책 표 (서버)",
  "projectMilestone": {
    "id": "c357c8bf-9162-4c59-9692-ebac4a16ddab",
    "name": "A-1 · 중지 회의 리마인더"
  },
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1303/알림-설정-저장소와-정책-표-서버",
  "gitBranchName": "feature/app-1303-알림-설정-저장소와-정책-표-서버",
  "createdAt": "2026-10-21T15:39:17.083Z",
  "updatedAt": "2026-10-22T02:47:32.641Z",
  "archivedAt": null,
  "completedAt": "2026-10-21T16:30:28.070Z",
  "startedAt": "2026-10-21T15:54:12.474Z",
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
    "Feature"
  ],
  "attachments": [
    {
      "id": "1268665b-7896-4473-9968-5670b7e97397",
      "title": "[APP-1303·1306·1307·1308] server 계약 미러와 PRO-67 A-1 구현 결과",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/249"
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
      "startedAt": "2026-10-21T15:39:17.083Z",
      "endedAt": "2026-10-21T15:54:12.504Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-21T15:54:12.504Z",
      "endedAt": "2026-10-21T16:30:28.091Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-21T16:30:28.091Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "project": "[PRO-67] 알림·메일 개편과 중지 회의 후속 조치",
  "projectId": "e674d366-83d9-404f-84d9-c9182df53b11",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "41437c18-1da5-4b1c-8206-958bf0fc96c5",
  "relations": {
    "blocks": [
      {
        "id": "APP-1341",
        "title": "설정 > 계정 > 알림 탭과 메일 푸터용 리다이렉트 라우트"
      },
      {
        "id": "APP-1338",
        "title": "알림 디스패처 — 정책 표 기반 웹 알림·메일 접수와 초대 알림 이전"
      },
      {
        "id": "APP-1315",
        "title": "중지 회의 리마인더 메일 — 접수 · 소비 재확인 · 하루 상한 이월 · 자동 종료 예정 줄"
      },
      {
        "id": "APP-1311",
        "title": "메일 수신거부 — 서명 토큰 · `List-Unsubscribe` 원클릭 헤더"
      }
    ],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1353",
        "title": "「모두 끄기」가 웹 알림만 끄는 것으로 읽히는데 메일까지 꺼진다"
      },
      {
        "id": "APP-1306",
        "title": "회의 시작자가 워크스페이스를 떠났거나 없으면 종료해도 자동 분석이 접수되지 않습니다"
      }
    ],
    "duplicateOf": null
  },
  "projectSnapshot": {
    "id": "P-APP-75",
    "uuid": "e674d366-83d9-404f-84d9-c9182df53b11",
    "name": "[PRO-67] 알림·메일 개편과 중지 회의 후속 조치",
    "status": {
      "id": "ec53fb0d-6101-4681-a6dc-d6b80eb59fba",
      "name": "Backlog",
      "type": "backlog"
    },
    "completedAt": null,
    "url": "https://linear.app/minswon/project/pro-67-알림메일-개편과-중지-회의-후속-조치-1a88112faf34"
  }
}
```


### 댓글



#### 603bdc1c-9089-498b-92df-219c51e74ab9


```json
{
  "id": "603bdc1c-9089-498b-92df-219c51e74ab9",
  "attachments": [],
  "createdAt": "2026-10-21T16:30:23.470Z",
  "updatedAt": "2026-10-21T16:30:23.207Z",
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
머지: https://github.com/team-minswon/heymoa-server/commit/ccafb1ed (dev, PR #495). 운영 배포 전입니다. 계약 미러 docs#249(`e12106e9`).
안 된 것: web 계약 사본 갱신과 orval 재생성(트랙 B 화면 이슈에서).
```


#### 0cf20d59-8f3e-4ec7-abe1-01b753a77d4c


```json
{
  "id": "0cf20d59-8f3e-4ec7-abe1-01b753a77d4c",
  "attachments": [],
  "createdAt": "2026-10-21T16:26:36.556Z",
  "updatedAt": "2026-10-21T16:26:36.503Z",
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
PR을 열었습니다(병합 전): https://github.com/team-minswon/heymoa-server/pull/495

**된 것**
- `notification_settings`·`notification_preferences`, 정책 표(초대 필수 / 리마인더·자동 종료 안내는 메일만이고 한 설정 공유, 기본 켜짐 예외), 유효 설정 계산, 발송 직전 확인 포트 `NotificationSettingsHandler.receives`
- API: `GET·PUT·DELETE /v1/notification-settings`, `PUT /v1/notification-settings/items`. 응답 `{muteAll, muteEmail, items:[{type, required, channels:[{channel, provided, enabled, effective}]}]}`
- 표 테스트(전 조합·가짜 종류 기본값), 끄기 해제 시 복원, 되돌리기 멱등·필수 무영향, 거절, 백필 없음 — 단위·IT·DocsTest
- `clean openapi3` 150경로(+2). docs 미러는 브랜치 `docs/pro-67/a1-server`에 반영해 두었고 아직 커밋·push 전입니다

**설계와 달라진 것(③)**
- contract.md 에 응답 모양·오류 코드가 없어 위 모양으로 정했고, 거절은 새 코드 없이 400 `BAD_REQUEST`입니다
- 기본값과 같은 선택도 행으로 저장합니다(erd는 「다르게 고른 것만」)
- 되돌리기는 설정 행을 지우지 않고 두 끄기만 false로 바꿉니다. 지우면 `unsubscribe_token_version`이 0으로 돌아가 무효화한 수신거부 링크가 살아납니다

**안 된 것**
- 리마인더·자동 종료 안내의 메일 종류 연결(I17·I30), 토큰 번호의 도메인 사용(I13), web 사본·`pnpm orval`
```


#### c35006f9-3951-4007-af5e-7587b7b0586e


```json
{
  "id": "c35006f9-3951-4007-af5e-7587b7b0586e",
  "attachments": [],
  "createdAt": "2026-10-21T15:54:32.753Z",
  "updatedAt": "2026-10-21T15:54:32.710Z",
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

- `docs/erd.md`·`contract.md`를 정본으로 `notification_settings`·`notification_preferences` 마이그레이션, 정책 표(코드), 유효 설정 계산, 발송 직전 확인 포트(`core`), API 네 개 순서로 갑니다.
- 유효 설정 계산과 정책 표 기본값 규칙은 단위 표 테스트로, API는 DocsTest·ApiTest로 봅니다. `clean openapi3` 산출물은 만들되 docs 미러는 로컬 커밋까지만 하고 push는 확인 뒤에 합니다.
- 트랙 A-1 서버 이슈들과 한 브랜치·PR 하나로 모읍니다(`feature/app-1306-pro-67-track-a1`).
```
