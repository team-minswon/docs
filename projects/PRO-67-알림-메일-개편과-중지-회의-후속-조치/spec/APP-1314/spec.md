# APP-1314 — 수신거부 확인·완료 화면

갱신: 2026-10-26


---

## Linear 원문 보존 (2026-10-26)


출처: [APP-1314](https://linear.app/minswon/issue/APP-1314/수신거부-확인완료-화면). 조회 당시 상태는 Done다. 아래 원문은 과거 기록이며 현재 구현을 검증한 사실이 아니다. 코드 블록 안의 상대 경로와 링크는 원문 그대로 보존했다.


### 이슈 본문


```markdown
## 배경

선택 메일의 푸터 링크(`https://heymoa.app/unsubscribe?t=…`)가 가리킬 화면이 web에 없다. 링크를 여는 것은 아무것도 바꾸면 안 되고(메일 보안 검사기가 먼저 열 수 있다), 확인 버튼을 눌러야 설정이 바뀐다. 로그인하지 않은 사람이 쓰는 화면이다. 주소의 토큰은 분석 도구의 페이지뷰(GA4의 기본 페이지뷰가 쿼리를 싣는다)와 `Referer`로 새기 쉬우므로 화면 자체를 새는 경로가 없게 만든다. 이 이슈가 끝나면 확인 화면과 완료 화면이 있고, 실패와 이미 해제된 경우가 구분되며, 토큰이 분석 도구와 캐시로 새지 않는다.

## 하는 것

- [ ] 로그인이 필요 없는 `/unsubscribe` 화면을 둔다. 열면 `GET /v1/mail/unsubscribe`로 종류와 상태를 읽어 제목 「중지된 회의 메일을 받지 않을까요?」, 본문 「{가린 이메일} 계정으로 오는 아래 두 메일을 더 이상 보내지 않습니다. · 회의를 중지한 다음 영업일에 보내는 안내 · 자동 종료했을 때 보내는 안내 / 메일을 꺼도 중지된 회의는 일정대로 자동 종료됩니다. 초대 등 다른 메일은 그대로 받습니다.」, 버튼 「취소」·「메일 끄기」를 보인다. 자동 종료 고지 줄은 자동 종료 실행이 켜진 뒤에만 보인다. 모달이 아니라 브라우저에서 열리는 독립 페이지(빈 배경 위 카드 하나)다. 아무것도 바꾸지 않는다. 이메일 주소는 서버가 가려서 준 값을 그대로 보인다
- [ ] **이 경로에는 분석 스크립트(GA4·PostHog 기본 페이지뷰)를 싣지 않는다.** 마케팅 면과 제품 화면의 전역 분석 초기화에서 이 경로를 제외하고, 토큰 쿼리가 어떤 분석 사건에도 실리지 않음을 확인한다
- [ ] 응답 헤더 `Cache-Control: no-store`와 `Referrer-Policy: no-referrer`를 이 경로에 붙이고 `noindex`를 둔다. 주소의 토큰을 쿼리 대신 프래그먼트(`#t=`)로 둘지 spec에서 정한다(요청 로그와 `Referer`로 새지 않는 이점이 있으나 메일 링크 형식과 맞물린다)
- [ ] 버튼을 누르면 `POST`한다. 저장된 뒤에만 완료를 표시한다. 완료 화면은 제목 「중지된 회의 메일을 껐습니다」와 「다시 켜기」(로그인 필요), 「알림 설정 열기」(로그인 필요)만 보인다. 다른 메일과 자동 종료 일정에 관한 고지는 확인 화면이 맡는다
- [ ] 유효하지 않은 링크, 이미 해제됨, 실패를 구분해 안내한다
- [ ] 로그인 복귀 허용 경로(`normalizeReturnTo`)에 `/unsubscribe`가 없으므로, 완료 화면의 「다시 켜기」·「알림 설정 열기」가 로그인 뒤 돌아올 수 있게 허용 경로를 정리한다. 「알림 설정 열기」는 설정 탭이 생기는 트랙 B 뒤에 동작한다(그 전에는 숨기거나 「다시 켜기」만 둔다)

## 안 하는 것

* 토큰 발급·검증·헤더: I13
* 설정 화면: I10
* 다른 종류의 메일 일괄 해제, 광고성 메일의 수신 동의

## 완료 기준

- [ ] 링크를 열기만 하면 서버 설정이 바뀌지 않는다(GET만 호출됨을 네트워크 로그로 확인)
- [ ] 버튼을 누르면 POST가 한 번 나가고 성공 응답 뒤에만 완료 문구가 보인다. 실패하면 완료를 보이지 않는다(테스트)
- [ ] 유효하지 않은 링크·이미 해제됨·실패가 서로 다른 문구로 보인다(테스트)
- [ ] 로그인하지 않은 상태에서 열린다
- [ ] 이 경로의 응답 헤더에 `Cache-Control: no-store`와 `Referrer-Policy: no-referrer`가 있고, 분석 스크립트가 로드되지 않으며 PostHog·GA4 어느 쪽에도 토큰이 남지 않는다(네트워크 확인과 테스트)
- [ ] `pnpm test:run && pnpm verify`가 통과한다

---

* 선행: <issue id="b5a60d6b-1cbf-412d-a483-384070eb27aa" href="https://linear.app/minswon/issue/APP-1311/메일-수신거부-서명-토큰-list-unsubscribe-원클릭-헤더">APP-1311</issue> (PRO-67-I13)
* 후속: 없음
* 트랙(마일스톤): A-1 · 중지 회의 리마인더
* PRD: docs `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/prd.md`
* 프로젝트 문서: `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/userflow.md`(수신거부), `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/contract.md`(수신거부), `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/security.md`

Source: PRO-67-I14 · docs `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/issues/PRO-67-I14-web-unsubscribe-page.md` @ `98bd48cb`
```


### 조회 당시 메타데이터와 관계


```json
{
  "id": "APP-1314",
  "uuid": "0a88abc8-7da8-41b8-98fd-b60e65f202ef",
  "title": "수신거부 확인·완료 화면",
  "projectMilestone": {
    "id": "c357c8bf-9162-4c59-9692-ebac4a16ddab",
    "name": "A-1 · 중지 회의 리마인더"
  },
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1314/수신거부-확인완료-화면",
  "gitBranchName": "feature/app-1314-수신거부-확인완료-화면",
  "createdAt": "2026-10-21T15:42:45.037Z",
  "updatedAt": "2026-10-21T18:40:03.099Z",
  "archivedAt": null,
  "completedAt": "2026-10-21T18:40:02.354Z",
  "startedAt": "2026-10-21T18:21:48.319Z",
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
        "id": "1a84957b-42f3-41b0-a825-cb56849ce7b3",
        "name": "Backlog",
        "type": "backlog"
      },
      "startedAt": "2026-10-21T15:42:45.037Z",
      "endedAt": "2026-10-21T18:21:48.394Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-21T18:21:48.394Z",
      "endedAt": "2026-10-21T18:40:02.961Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-21T18:40:02.961Z",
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
    "blocks": [],
    "blockedBy": [
      {
        "id": "APP-1311",
        "title": "메일 수신거부 — 서명 토큰 · `List-Unsubscribe` 원클릭 헤더"
      }
    ],
    "relatedTo": [
      {
        "id": "APP-1319",
        "title": "노트 상단의 자동 종료 예정 · 자동 종료됨 안내"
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



#### cf4ee000-0835-4eab-bece-419c89bba992


```json
{
  "id": "cf4ee000-0835-4eab-bece-419c89bba992",
  "attachments": [],
  "createdAt": "2026-10-21T18:39:53.872Z",
  "updatedAt": "2026-10-21T18:39:53.842Z",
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
머지: 로컬 dev `468f48a7`(PRO-67 merge commit) · 이슈 커밋 `5f47cee1`. **아직 push 하지 않았고 운영에 나가지 않았습니다**(server 배포 뒤 감독이 올립니다).

**된 것**
- `/unsubscribe` 독립 페이지(빈 배경 위 카드). 열면 GET 만, 「메일 끄기」를 눌러야 POST 한 번, 저장 응답 뒤에만 「중지된 회의 메일을 껐습니다」. 실패는 전역 토스트, 확인 화면 유지 (vitest + e2e `unsubscribe.spec.ts` 의 요청 기록으로 확인)
- 유효하지 않은 링크 · 이미 꺼짐 · 확인 실패(다시 시도) 세 문구, 토큰 없는 주소는 요청 없이 무효
- 「다시 켜기」: 로그인했으면 `PUT /v1/notification-settings/items`(MEETING_PAUSED_REMINDER·EMAIL·on), 아니면 로그인 뒤 같은 링크로 복귀(`normalizeReturnTo` 에 `/unsubscribe` 추가)
- 분석 없는 별도 루트 레이아웃 `app/(mail)`. `next start` + `VERCEL_ENV=production` 에서 `/invite` 에는 GA·PostHog 가 실리고 `/unsubscribe` 에는 없음을 확인. 응답 헤더 `Cache-Control: no-store`·`Referrer-Policy: no-referrer`(next start 확인), noindex·meta referrer
- 1440·1024 렌더로 줄바꿈·왼쪽 기준선·버튼 오른쪽 정렬 확인
- 게이트 5종 통과(e2e 전체 실행에서 `deep-links.spec.ts:144`, `meeting-review.spec.ts:147` 두 건이 병렬에서만 흔들리고 `--workers=1` 단독 통과)

**안 된 것**
- 자동 종료 고지 줄(「메일을 꺼도 중지된 회의는 일정대로 자동 종료됩니다.」): GET 응답에 실행 여부가 없어 상수 `AUTO_END_ANNOUNCED=false` 로 뺐습니다. `auto_end_execute` 를 켜는 배포에서 true 로 바꾸거나 서버가 판정을 응답에 실어야 합니다
- 「알림 설정 열기」: 설정 탭(I10, 트랙 B) 전이라 두지 않았습니다
- 토큰은 계약대로 쿼리(`?t=`)이고 프래그먼트로 옮기지 않았습니다 — 서버 메일 링크가 이미 쿼리 형식입니다. Vercel 요청 로그에는 남습니다

**설계와 달라진 것**
- 다시 켜기는 로그인하지 않은 사람이 로그인한 뒤 「이미 꺼져 있습니다」 화면에서 한 번 더 누릅니다(자동으로 켜지 않음)
```


#### ee9e2e19-1fcc-405f-a992-2231e5bfe6c5


```json
{
  "id": "ee9e2e19-1fcc-405f-a992-2231e5bfe6c5",
  "attachments": [],
  "createdAt": "2026-10-21T18:21:51.372Z",
  "updatedAt": "2026-10-21T18:21:51.342Z",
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
착수합니다. 브랜치 `pro-67/unsub-autoend`(로컬 dev 에서, APP-1319 와 같이 묶음).

1. docs origin/main `288d3191` 계약 미러를 `scripts/sync-openapi.mjs` 로 옮기고 `pnpm orval`
2. `/unsubscribe` 를 분석 스크립트가 없는 별도 루트 레이아웃에 두고 `Cache-Control: no-store`·`Referrer-Policy: no-referrer`·noindex 를 붙입니다
3. 확인(GET)·완료(POST)·이미 해제됨·유효하지 않은 링크·실패 화면, 로그인 복귀 허용 경로에 `/unsubscribe` 추가
4. 자동 종료 고지 줄은 GET 응답에 판정 값이 없어 어떻게 가를지 확인합니다
```
