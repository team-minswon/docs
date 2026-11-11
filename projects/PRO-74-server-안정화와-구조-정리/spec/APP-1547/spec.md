# APP-1547 — 실시간 소켓을 연결 티켓으로 여는 클라이언트

갱신: 2026-11-11

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1547/실시간-소켓을-연결-티켓으로-여는-클라이언트)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 그대로 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체는 내려받지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

녹음 소켓(`lib/transcription/socket.ts`)과 노트 토픽 소켓(`lib/notes/note-topic-client.ts`)은 접근 토큰 쿠키로 `/ws/transcriptions` 에 붙습니다. 쿠키가 만료되면 핸드셰이크가 실패해서, <issue id="a9c6fe82-f565-410f-b743-7498506903f5" label="APP-1543" href="https://linear.app/minswon/issue/APP-1543/30분-넘은-녹음이-끊기면-접근-토큰-만료로-재부착에-실패할-수-있습니다" /> 이 연결 전 토큰 갱신을 따로 넣었습니다. <issue id="1d698ee9-eb33-4b2e-8781-c5bd4c993728" label="APP-1546" href="https://linear.app/minswon/issue/APP-1546/실시간-소켓-연결-티켓-발급과-핸드셰이크-검사" /> 이 연결 티켓을 열면 web 은 연결할 때마다 티켓을 받아 붙고, 만료된 접근 토큰은 티켓 요청의 일반 401 갱신 경로가 처리합니다.

## 하는 것

- [ ] 두 소켓이 매 연결 시도 직전(`beforeConnect`) `POST /v1/realtime/tickets` 로 티켓을 받아 `?ticket=` 를 붙임
- [ ] 티켓 요청이 401 이면 기존 fetcher 갱신 경로로 갱신하고, 갱신 토큰까지 죽었으면 세션 게이트를 엶
- [ ] <issue id="a9c6fe82-f565-410f-b743-7498506903f5" label="APP-1543" href="https://linear.app/minswon/issue/APP-1543/30분-넘은-녹음이-끊기면-접근-토큰-만료로-재부착에-실패할-수-있습니다" /> 의 `refresh-before-reconnect` 를 티켓 요청으로 대체
- [ ] 티켓 요청이 실패해도 재연결 루프가 멈추지 않음

## 안 하는 것

* 쿠키 연결 경로를 서버에서 지우는 일 — 별도 이슈
* 소켓 프로토콜·메시지 변경

## 완료 기준

- [ ] 단위 시험: 연결 시도마다 새 티켓으로 주소를 만듦, 티켓 실패 시 재시도, 세션 만료 시 게이트
- [ ] 로컬 server(<issue id="1d698ee9-eb33-4b2e-8781-c5bd4c993728" label="APP-1546" href="https://linear.app/minswon/issue/APP-1546/실시간-소켓-연결-티켓-발급과-핸드셰이크-검사" />)와 붙여 녹음 시작·재부착·노트 구독이 됨
- [ ] `pnpm test:run && pnpm verify` 통과

---

* 선행: <issue id="1d698ee9-eb33-4b2e-8781-c5bd4c993728" label="APP-1546" href="https://linear.app/minswon/issue/APP-1546/실시간-소켓-연결-티켓-발급과-핸드셰이크-검사" />
* 후속: 없음
```

### Linear 댓글 원문

#### 댓글 06cc3012-3686-4a13-9b9b-534c35e61f26

```json
{
  "id": "06cc3012-3686-4a13-9b9b-534c35e61f26",
  "attachments": [],
  "createdAt": "2026-11-10T13:17:23.311Z",
  "updatedAt": "2026-11-10T13:17:23.255Z",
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
머지: heymoa-web dev·main `27796343`, Vercel Production 배포 success.

**된 것**
- 녹음 소켓과 노트 소켓이 연결을 시도할 때마다 티켓을 받아 붙습니다.
- 티켓 요청이 401 이 아닌 이유로 실패하거나 시한을 넘기면 쿠키로 붙습니다.
- 다시 로그인해야 하면 세션 게이트를 엽니다. 녹음 소켓은 이때 소켓을 열지 않습니다.
- APP-1543 의 `refresh-before-reconnect` 는 지웠습니다.
- 확인한 시험: `pnpm test:run` 3,559개, lint·typecheck·build, e2e 300개 통과.

**안 된 것**
- 운영에서 직접 시험하지 않았습니다. 실제 동작은 다음 녹음 때 server 지표로 확인합니다.
- 목(MSW)에 티켓 핸들러가 없어, 목 모드에서는 티켓 없이 붙습니다.
- ④ e2e `agent-panel.spec.ts:132` 가 전체 병렬 실행에서만 한 번 실패했습니다. 단독(`--workers=1`)으로는 통과했고, 티켓과 관계없는 파일입니다.

**설계와 달라진 것**
- Codex 리뷰 P2 를 반영했습니다. fetcher 의 시한이 401 뒤 갱신 대기에는 걸리지 않아서, 갱신을 포함한 전체에 상한을 씌웠습니다.
- 노트 소켓은 재로그인이 필요해도 쿠키로 계속 재시도합니다. APP-1543 때와 같은 동작입니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1547",
  "uuid": "51d2e73d-28dd-4ac6-a4fd-7af9f08c6b86",
  "title": "실시간 소켓을 연결 티켓으로 여는 클라이언트",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1547/실시간-소켓을-연결-티켓으로-여는-클라이언트",
  "gitBranchName": "feature/app-1547-실시간-소켓을-연결-티켓으로-여는",
  "createdAt": "2026-11-10T12:38:45.776Z",
  "updatedAt": "2026-11-10T13:17:25.939Z",
  "archivedAt": null,
  "completedAt": "2026-11-10T13:17:25.918Z",
  "startedAt": "2026-11-10T13:16:11.931Z",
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
        "id": "1a84957b-42f3-41b0-a825-cb56849ce7b3",
        "name": "Backlog",
        "type": "backlog"
      },
      "startedAt": "2026-11-10T12:38:45.776Z",
      "endedAt": "2026-11-10T13:16:11.938Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-11-10T13:16:11.938Z",
      "endedAt": "2026-11-10T13:17:25.934Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-11-10T13:17:25.934Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "project": "[PRO-74] heymoa-server 안정화와 구조 정리",
  "projectId": "63dda584-7312-4924-8fb1-2b6b856ca125",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "a0895d69-f625-433c-ac35-3d79516c0bb5",
  "relations": {
    "blocks": [],
    "blockedBy": [
      {
        "id": "APP-1546",
        "title": "실시간 소켓 연결 티켓 발급과 핸드셰이크 검사"
      }
    ],
    "relatedTo": [
      {
        "id": "APP-1543",
        "title": "30분 넘은 녹음이 끊기면 접근 토큰 만료로 재부착에 실패할 수 있습니다"
      }
    ],
    "duplicateOf": null
  }
}
```
