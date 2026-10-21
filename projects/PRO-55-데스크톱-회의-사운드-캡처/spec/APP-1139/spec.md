# APP-1139 — 첫 구글 로그인(가입) 직후 새 노트 만들기가 되지 않고 앱을 다시 켜야 됩니다

갱신: 2026-10-22

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1139/첫-구글-로그인가입-직후-새-노트-만들기가-되지-않고-앱을-다시-켜야-됩니다)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 현상

처음 구글로 로그인(가입)한 사람이 「새 노트」를 누르고 「만들기」를 눌렀는데 만들어지지 않았다고 합니다. 앱을 껐다 켜거나 나갔다 다시 들어오면 됩니다. 브라우저에서 났는지 데스크톱 앱에서 났는지는 아직 모릅니다.

## 지금까지 확인한 것

* 운영 server 로그에는 그 시도의 실패가 남지 않았습니다. 가입 직후 사용자 `0RX06Q3WYSMZV`(2026-10-12, 브라우저 구글 확인 → Electron 세션 발급)는 로그인 뒤 2시간 동안 프로젝트·노트 생성 기록이 없고 로그아웃으로 끝납니다. 같은 기간 브라우저로 가입한 사용자 둘은 가입 7초\~수 분 안에 프로젝트와 노트를 만들었습니다
* 그래서 요청이 server 에 닿기 전에 화면에서 막히는 쪽을 먼저 봅니다. 가입자는 server 가 개인 워크스페이스를 만들어 주지만 프로젝트는 0개이고, 「새 노트」는 프로젝트 만들기 → 회의 만들기 두 창으로 이어집니다

## 하는 것

* 첫 로그인 직후 상태(프로젝트 0개)에서 두 창을 재현해 어디서 멈추는지 찾습니다
* 원인을 고치고 시험을 더합니다

## 안 하는 것

데스크톱 인증 흐름 자체, server 변경.
```

### Linear 댓글 원문

#### 댓글 e4ff25e1-9682-44e8-a4ed-dc8ea26cad20

```json
{
  "id": "e4ff25e1-9682-44e8-a4ed-dc8ea26cad20",
  "attachments": [],
  "createdAt": "2026-10-16T14:20:32.784Z",
  "updatedAt": "2026-10-16T14:20:32.764Z",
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
머지: 2907b7a (dev, 로컬 squash)

**원인에 대해 새로 알게 된 것** (Tempo 요청 이력 + PostHog 이벤트, 박동우 님 18:34~18:40 KST)
- 18:36:23 `OPTIONS /v1/projects/…/notes`(노트 생성 직전 사전 확인)가 200으로 도착했는데 뒤따르는 `POST` 는 server 에 오지 않았고, `meeting_created` 이벤트도 없습니다. 화면 코드가 요청을 실제로 보냈다는 뜻이라 「프로젝트 없음으로 조용히 return」 같은 화면 로직은 배제됩니다
- 18:36:00 이후 18:39:01 까지 앱의 폴링 요청(에이전트 챗·노트 목록)이 server 에 한 건도 오지 않았습니다. 앱을 다시 켠 18:39:00(`$pageview /`) 뒤 18:39:11 에 같은 요청이 성공했습니다
- 요청 중 연결이 끊겼는지, 앱이 취소했는지는 앱 쪽 로그가 없어 못 갈랐습니다. 두 번의 사전 확인이 같은 IP 쌍(`.147`/`.243`)이라 IP 변경만으로 설명되지는 않습니다
- **만들기 창은 요청이 도는 동안 닫기·취소를 잠그고 요청에는 시한이 없습니다.** 응답이 안 오면 창에서 못 나와 앱을 껐다 켜야 합니다. 원인이 연결 끊김이든 앱 취소든 사용자가 겪는 증상은 이것입니다

**된 것**
- `apiFetch` 에 `timeoutMs` 를 더했습니다. 시한이 지나거나 헤더만 오고 본문이 멈추면 `REQUEST_TIMEOUT` 오류(408)로 끝내고, 호출부가 직접 취소한 것은 그대로 올립니다
- 노트 만들기와 프로젝트 만들기에 20초 시한을 줬습니다. 시한이 지나면 오류 토스트가 뜨고 창이 풀려 다시 누를 수 있습니다
- 시험 4개(시한 초과·본문 정지·정상 응답에 타이머 없음·호출부 취소), vitest 2464개, lint·typecheck·build, smoke·deep-links e2e 65개 통과, codex 리뷰 P2 한 건(본문 정지) 반영 뒤 지적 없음

**안 된 것**
- **끊긴 원인은 확정하지 못했습니다.** 이 수정은 증상(창 잠김·앱 재시작 필요) 방어입니다. 재발하면 이번에 뜨는 오류 토스트로 시한 초과인지 다른 오류인지부터 나뉩니다
- 같은 날 녹음 시작이 `AUDIO_CAPTURE_FAILED` 로 세 번 실패하고 앱 재시작 뒤 성공했습니다(18:39:20~18:40:10). 이 이슈와 별개로 보이는 데스크톱 첫 실행 문제라 따로 다뤄야 합니다
- 웹은 `main` 푸시로 배포되므로 `dev` 에만 들어가 있습니다. 데스크톱 앱은 원격 웹을 불러오니 `main` 에 올라가야 반영됩니다

**설계와 달라진 것**
없습니다.
```

#### 댓글 5d8f4f5a-5173-47ec-a3ce-bc91f97a314d

```json
{
  "id": "5d8f4f5a-5173-47ec-a3ce-bc91f97a314d",
  "attachments": [],
  "createdAt": "2026-10-16T13:58:59.807Z",
  "updatedAt": "2026-10-16T13:58:59.765Z",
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
**원인은 아직 못 찾았습니다. 코드는 바꾸지 않았습니다.** 운영 로그·트레이스로 좁힌 것을 남깁니다.

**확인한 것**
- 박동우 님(`0R758Y7BNNCZJ`, 2026-10-16 18:34 KST 데스크톱 앱 0.1.0 첫 로그인)의 트레이스(Tempo)를 시간순으로 봤습니다
  - 18:34:46 `desktop/exchange` 로그인 → 18:35:05 에이전트 챗 생성은 성공
  - **18:35~18:39 사이에 노트 생성 요청(`OPTIONS`·`POST /v1/projects/…/notes`)이 server 에 한 건도 오지 않았습니다.** 거절된 요청도 없습니다(`GlobalExceptionHandler` 4xx 0건)
  - 18:39:01 에 `GET /projects`·`GET /notes` 가 처음 나가고(앱을 다시 켠 시각으로 보입니다), 18:39:10 `OPTIONS`, 18:39:11 `POST` 노트 생성이 성공했습니다
- 가입 직후 사용자 `0RX06Q3WYSMZV`(10-12, 데스크톱 beta.1)도 로그인 뒤 2시간 동안 프로젝트·노트 요청이 없었고, 브라우저로 가입한 사용자 둘은 몇 초~몇 분 안에 노트를 만들었습니다
- 즉 **실패는 server 가 아니라 화면(데스크톱 앱 쪽)에서 요청을 보내기 전에 생깁니다.** 로그인은 `window.location.href = /auth/callback` 하드 이동이라 세션 게이트(모듈 상태) 잔존은 아니고, 이 시간대 `/projects`·`/notes` 목록 조회가 처음 앱을 켠 뒤 4분 넘게 안 나간 것이 눈에 띕니다

**못 정한 것**
- 「새 노트」→ 이름 입력 → 「만들기」 중 어디서 막혔는지, 토스트나 비활성 버튼이 보였는지 모릅니다. 코드상 요청 없이 조용히 끝나는 자리는 `NewMeetingDialog` 의 `if (!target) return` 과 만들기 버튼 `disabled={!trimmed || !target}`, `useCreateMeeting` 의 `if (!targetProjectId) return false` 입니다
- 로컬에서 재현하려 했으나 이 레포의 목 환경에서는 데스크톱 첫 로그인 상태를 만들 수 없었습니다

**필요한 것**
- 박동우 님에게: 「새 노트」를 누른 뒤 무엇이 보였는지(창이 안 뜸 / 창은 뜨는데 만들기가 안 눌림 / 눌렀는데 아무 반응 없음 / 오류 토스트), 그때 화면 왼쪽 프로젝트 목록과 노트 목록이 비어 있었는지
- 그 답이 오면 해당 자리를 고치고 시험을 더합니다
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1139",
  "uuid": "25f2ad4c-337d-48c8-aeb0-9ad4c196d600",
  "title": "첫 구글 로그인(가입) 직후 새 노트 만들기가 되지 않고 앱을 다시 켜야 됩니다",
  "priority": {
    "value": 2,
    "name": "High"
  },
  "url": "https://linear.app/minswon/issue/APP-1139/첫-구글-로그인가입-직후-새-노트-만들기가-되지-않고-앱을-다시-켜야-됩니다",
  "gitBranchName": "feature/app-1139-첫-구글-로그인가입-직후-새-노트-만들기가-되지-않고",
  "createdAt": "2026-10-16T13:53:54.418Z",
  "updatedAt": "2026-10-16T14:31:03.960Z",
  "archivedAt": null,
  "completedAt": "2026-10-16T14:20:34.255Z",
  "startedAt": "2026-10-16T13:53:54.576Z",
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
  "attachments": [],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-16T13:53:54.418Z",
      "endedAt": "2026-10-16T14:20:34.273Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-16T14:20:34.273Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "project": "[PRO-55] 데스크톱 회의 사운드 캡처",
  "projectId": "2778ac3d-e4fa-477a-96c3-2212e9685eb7",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "f09e9835-8f5f-4b1f-8fce-05bfd7f1139c",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1148",
        "title": "데스크톱 첫 녹음 실패 뒤 권한 설정과 재실행 방법을 알 수 없습니다"
      }
    ],
    "duplicateOf": null
  }
}
```
