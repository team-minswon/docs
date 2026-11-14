# APP-1312 — 메일 링크 착지 상태별 안내와 `note_opened` 출처 계측

갱신: 2026-11-14

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1312/메일-링크-착지-상태별-안내와-note-opened-출처-계측)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체·외부 링크 대상·전체 편집 이력은 보존하지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

리마인더 메일은 과거의 중지를 말하지만 사용자는 지금 할 수 있는 일을 찾는다. 링크는 알림 목록이나 노트 목록이 아니라 해당 워크스페이스의 해당 노트(`/w/{워크스페이스}/notes/{노트}`)로 가고, 도착한 시점의 상태를 보여야 한다. 또 `note_opened`는 지금 노트 목록의 행을 눌렀을 때만 나가서 메일·알림으로 노트 주소를 직접 여는 경로는 세지 못한다. 이 이슈가 끝나면 메일 링크로 열린 노트가 상태별로 맞는 안내를 보이고, 메일과 알림으로 노트가 열린 것이 한 번씩만 계측된다.

## 하는 것

- [ ] 링크로 도착한 노트의 상태별 안내를 `docs/userflow.md`의 표대로 둔다: 여전히 중지됨(자동 종료 예정 띠. 재개는 레코더 독, 종료는 상단바 「회의 종료」. 서버 응답에 자동 종료 예정 일시가 있을 때만 그 시각을 보인다), 이미 재개됨(「메일을 보낸 뒤 녹음이 다시 시작되었습니다」, 다른 사람이 녹음 중이면 내가 멈출 수 있는 것처럼 보이지 않게), 다른 멤버가 종료함(요약 탭 + 「메일을 보낸 뒤 회의가 종료되었습니다」), 자동 종료됨(트랙 A-2의 I20이 안내를 채운다. 그 전에는 일반 종료와 같이 요약 탭으로 보낸다), 분석 실패(실패 안내와 다시 시도 경로, 계속 「준비 중」으로 두지 않음), 접근 권한 없음·삭제됨(접근 불가 안내와 다른 계정·워크스페이스로 돌아가는 길), 로그인 안 됨(로그인 뒤 같은 노트·탭으로 복귀)
- [ ] 모바일 웹에서 열어도 상태 확인·이어서 녹음·종료를 할 수 있다(web의 재개는 기기를 가리지 않는다). 안내는 기기를 언급하지 않고 「이어서 녹음하거나 종료할 수 있습니다」로 쓰며 앱 설치를 먼저 요구하지 않는다
- [ ] 노트 라우트 진입에 `note_opened` 발화 지점을 새로 둔다. `source`는 메일 링크(`utm_medium=email`), 알림 모달 이동(I09가 붙이는 표식), 노트 목록 클릭으로 가른다. 한 진입에 한 번만 보내고 목록 클릭이 이미 보낸 경우 다시 보내지 않는다. 분석 도구가 주소의 쿼리를 지우기 전에 판정한다
- [ ] 로그인 복귀 경로(`returnTo`)가 새 링크 전체(쿼리 포함)에서 보존되는지 시험한다

## 안 하는 것

* 노트 상단 고정 안내 자체: I20
* 알림 행: I23. 메일 본문: I17
* 앱 설치를 선행 조건으로 만드는 것

## 완료 기준

- [ ] 위 상태 각각에서 맞는 안내가 보인다(컴포넌트 테스트와 MSW 시나리오)
- [ ] 로그인하지 않고 링크를 열면 로그인 뒤 같은 노트·탭으로 돌아온다(e2e)
- [ ] 메일 링크로 연 노트는 `note_opened{source=mail}`이 한 번만 나가고, 목록 클릭은 기존처럼 한 번만 나간다(테스트). 속성에 노트 id·이메일·이름·제목이 없다
- [ ] 모바일 폭에서 상태 확인·이어서 녹음·종료가 가능하다
- [ ] `pnpm test:run && pnpm verify`가 통과한다

---

* 선행: <issue id="6d716a7e-890b-4529-81ce-6ef9d75c59db" label="APP-1309" href="https://linear.app/minswon/issue/APP-1309/%EB%A9%94%EC%9D%BC-%EC%9C%A0%EC%9E%85-web-%EC%82%AC%EA%B1%B4%EA%B3%BC-%EA%B0%9C%EC%9D%B8%EC%A0%95%EB%B3%B4-%EC%B2%98%EB%A6%AC%EB%B0%A9%EC%B9%A8-%EA%B0%9C%EC%A0%95-%EC%B4%88%EC%95%88" /> (PRO-67-I25)
* 후속: <issue id="7fa61c61-8954-4a13-9629-21c62d391d0a" label="APP-1340" href="https://linear.app/minswon/issue/APP-1340/사이드바-알림-모달-초대-처리-서버-필터-60초-개수-폴링" /> (PRO-67-I09)
* 트랙(마일스톤): A-1 · 중지 회의 리마인더
* PRD: docs `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/prd.md`
* 프로젝트 문서: `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/userflow.md`(중단과 복구: 메일 링크로 도착한 사람), `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/observability.md`

Source: PRO-67-I21 · docs `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/issues/PRO-67-I21-web-mail-landing.md` @ `98bd48cb`
```

### Linear 댓글 원문

#### 댓글 c7411cd0-3988-4727-9017-4ae28c7dfc01

```json
{
  "id": "c7411cd0-3988-4727-9017-4ae28c7dfc01",
  "attachments": [],
  "createdAt": "2026-10-21T18:09:02.786Z",
  "updatedAt": "2026-10-21T18:09:02.737Z",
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
머지: web 로컬 `dev` 771f7e89 (APP 커밋 a7bcec25, `pro-67/paused-landing` 의 merge commit). push 하지 않았고 운영에는 아직 없습니다.

**된 것**
- 노트 라우트 진입이 메일 링크(`utm_medium=email`, 페이지가 서버에서 받은 주소로 판정)면 `note_opened{source=mail, view, workspace_id}` 를 노트마다 한 번 보냅니다. 목록 클릭은 행이 이미 `source=list` 로 보내고 진입은 세지 않아 겹치지 않습니다 (`note-view.test.tsx`)
- 상단 띠: 여전히 중지면 「(N일째) 중지 상태입니다. 이어서 녹음하거나 종료할 수 있습니다.」, 그새 재개면 「메일을 보낸 뒤 녹음이 다시 시작되었습니다.」, 끝났으면 요약 탭으로 보내고 「메일을 보낸 뒤 회의가 종료되었습니다.」. 도착 뒤 상태가 바뀌면 거둡니다. 다른 사람이 녹음 중일 때는 기존 독·「회의 종료」 잠금이 그대로입니다
- 분석 실패: 요약 탭의 기존 실패 안내·「다시 분석」으로 갑니다
- 지운 노트: 「다시 시도」 대신 「이 회의를 열 수 없습니다 · 노트 목록으로」
- 남의 워크스페이스 링크: 홈으로 보낸 뒤 「이 워크스페이스의 회의를 열 수 없습니다」 토스트 + 「다른 계정으로 로그인」
- 로그인 안 됨: 인증 쿠키 없이 `/w/**` 를 열면 예전엔 「워크스페이스를 불러오지 못했습니다 · 다시 시도」만 섰습니다(실제 재현). 이제 로그인 카드가 서고, 돌아올 자리는 누르는 순간의 주소라 탭·UTM 쿼리째입니다
- e2e `mail-landing.spec.ts`(중지·종료·지운 노트), auth 묶음 `mail-link-return.spec.ts`(로그인 카드), `paths.test.ts`(returnTo 쿼리 보존). 게이트 5종 통과, 1440·1024 렌더로 띠·알림 줄바꿈 확인

**안 된 것**
- 자동 종료 예정 시각과 「자동 종료됨」 안내: 노트 응답 필드(APP-1317) 전이라 그리지 않습니다(그동안 일반 종료처럼 요약 탭). APP-1319 몫입니다
- 알림 모달 이동 표식(`source=notification`)은 I09 가 붙일 때 같은 자리에 더합니다
- 로그인 뒤 실제 OAuth 왕복은 auth e2e 환경에 인가 입구가 없어 버튼까지만 봤고, 복귀 주소는 단위 시험으로 봤습니다
- 띠·착지는 MSW 목으로만 확인했습니다. 메일 발송(server APP-1315)은 아직 없습니다

**설계와 달라진 것**
- 종료 확인 창의 자동 종료 경고 줄은 docs 98bd48cb 에서 빠져 넣지 않았습니다
- 로그인 카드는 이슈에 없던 고침입니다 — 「로그인 뒤 같은 노트·탭으로」를 시험하다 로그인 길 자체가 없다는 걸 찾았습니다
```

#### 댓글 7cd2806b-4da3-4406-931a-5c9c958642fa

```json
{
  "id": "7cd2806b-4da3-4406-931a-5c9c958642fa",
  "attachments": [],
  "createdAt": "2026-10-21T17:24:12.388Z",
  "updatedAt": "2026-10-21T17:24:12.341Z",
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
착수합니다. 브랜치는 `pro-67/paused-landing`(APP-1313 과 같이 모읍니다).

1. 노트 라우트 진입에 `note_opened` 발화 지점(`source=mail|notification|list`, 진입당 한 번, 목록 클릭이 이미 보냈으면 생략)
2. 메일 링크(`utm_medium=email`)로 도착했을 때 상태별 안내 — 여전히 중지됨·이미 재개됨·다른 멤버가 종료함·분석 실패·접근 불가
3. 로그인 복귀(`returnTo`)가 쿼리까지 보존되는지 e2e

자동 종료 예정 시각과 「자동 종료됨」 안내는 서버 필드(APP-1317)가 아직 없어 이번에는 그리지 않습니다(그때까지는 일반 종료와 같이 요약 탭).
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1312",
  "uuid": "190dbd7b-1c72-4418-b053-3708c6af7e35",
  "title": "메일 링크 착지 상태별 안내와 `note_opened` 출처 계측",
  "projectMilestone": {
    "id": "c357c8bf-9162-4c59-9692-ebac4a16ddab",
    "name": "A-1 · 중지 회의 리마인더"
  },
  "priority": {
    "value": 2,
    "name": "High"
  },
  "url": "https://linear.app/minswon/issue/APP-1312/메일-링크-착지-상태별-안내와-note-opened-출처-계측",
  "gitBranchName": "feature/app-1312-메일-링크-착지-상태별-안내와",
  "createdAt": "2026-10-21T15:42:12.410Z",
  "updatedAt": "2026-10-21T23:40:56.472Z",
  "archivedAt": null,
  "completedAt": "2026-10-21T18:09:05.850Z",
  "startedAt": "2026-10-21T17:24:08.596Z",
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
      "startedAt": "2026-10-21T15:42:12.410Z",
      "endedAt": "2026-10-21T17:24:08.620Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-21T17:24:08.620Z",
      "endedAt": "2026-10-21T18:09:05.869Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-21T18:09:05.869Z",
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
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1319",
        "title": "노트 상단의 자동 종료 예정 · 자동 종료됨 안내"
      },
      {
        "id": "APP-1317",
        "title": "노트 응답의 자동 종료 예정 일시 · 종료 주체 · 사유"
      }
    ],
    "duplicateOf": null
  }
}
```

### 선정 당시 프로젝트·상위 이슈

```json
{
  "id": "APP-1312",
  "uuid": "190dbd7b-1c72-4418-b053-3708c6af7e35",
  "title": "메일 링크 착지 상태별 안내와 `note_opened` 출처 계측",
  "priority": {
    "value": 2,
    "name": "High"
  },
  "status": "Done",
  "statusType": "completed",
  "project": "[PRO-67] 알림·메일 개편과 중지 회의 후속 조치",
  "projectId": "e674d366-83d9-404f-84d9-c9182df53b11",
  "parentId": null,
  "createdAt": "2026-10-21T15:42:12.410Z",
  "updatedAt": "2026-10-21T23:40:56.472Z",
  "url": "https://linear.app/minswon/issue/APP-1312/메일-링크-착지-상태별-안내와-note-opened-출처-계측"
}
```
