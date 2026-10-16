# APP-1099 — 회의를 종료하자마자 요약 탭에 분석 요청 버튼이 잠깐 눌리게 보입니다

갱신: 2026-10-16

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1099/회의를-종료하자마자-요약-탭에-분석-요청-버튼이-잠깐-눌리게-보입니다)

Linear 삭제 검토를 위한 원문 보존이다. 상태 `Done`, 우선순위 `Medium`는 조회 당시 값이다. 원문의 완료 주장·수치·설계는 현재 구현을 재검증한 사실이 아니다(미확인). 원문은 서식과 사용자 정의 태그까지 유지하기 위해 코드 블록에 넣었다. 첨부는 링크와 메타데이터를 보존했으며 파일 자체는 내려받지 않았다.

## 이슈 본문 원문

```markdown
## 배경

회의를 종료하면 web 은 바로 요약 탭으로 넘어가 흐름 상태(`GET /v1/notes/{noteId}/analyses/flow`)를 조회합니다. server 는 분석 자동 요청을 종료 커밋 뒤 별도 executor 에서 만들기 때문에(`RequestMeetingAnalysisOnMeetingSettled`), 그 사이 조회는 `NOT_REQUESTED` 를 받습니다. `FlowNotice` 는 `NOT_REQUESTED` 이면 「분석 요청」 버튼을 보여 주므로, 다음 폴링(3초)에서 `ANALYZING` 을 받을 때까지 버튼이 눌리는 상태로 보입니다.

2026-10-14 20:48 노트 `0RXE85PJWBMSX` 에서 재현됐습니다. 종료 20:48:25, 자동 요청 생성 20:48:25.164 이었습니다.

버튼은 자동 요청이 거절돼 `NOT_REQUESTED` 에 머무는 경우를 위한 것이라 없애지 않습니다. 문구도 「오래 걸리면 직접 요청할 수 있습니다」입니다.

## 하는 것

- [ ] `FlowNotice` 가 `NOT_REQUESTED` 를 처음 본 뒤 일정 시간은 버튼 없이 기다림 표시만 하고, 그동안 상태가 안 바뀌면 그때 버튼을 보입니다
- [ ] 기다림은 화면이 상태를 처음 본 시각부터 잽니다. 브라우저 시계와 server 의 `meetingEndedAt` 을 비교하지 않습니다

## 안 하는 것

* server 흐름 상태에서 「곧 자동 요청될 상태」와 「요청 없음」을 가르는 것. 후속 server 이슈로 보냅니다

## 완료 기준

- [ ] 종료 직후 `NOT_REQUESTED` 에서는 버튼이 보이지 않고, 기다린 뒤에도 `NOT_REQUESTED` 면 보임 (vitest, 가짜 타이머)
- [ ] `ANALYSIS_FAILED` 의 「다시 분석」은 지금처럼 바로 보임
- [ ] `pnpm test:run && pnpm lint && pnpm typecheck && pnpm build && pnpm test:e2e` 통과

우선순위는 기능이 막히지는 않고 몇 초간 헷갈리는 화면이라 3 Medium 입니다.

---

* 선행: 없음
* 후속: server 흐름 상태 이슈
```

## 댓글 원문

### 댓글 ad5d057d-9e4c-4f95-9dff-81fa112023fc

```json
{
  "id": "ad5d057d-9e4c-4f95-9dff-81fa112023fc",
  "attachments": [],
  "createdAt": "2026-10-14T12:05:07.294Z",
  "updatedAt": "2026-10-14T12:05:07.252Z",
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
머지: https://github.com/team-minswon/heymoa-web/commit/64ac41a (dev 로컬 squash → main ff)

**된 것**
- `FlowNotice` 가 회의별로 `NOT_REQUESTED` 를 처음 본 시각부터 10초(`REQUEST_GRACE_MS`) 동안 「분석 요청」을 숨깁니다. 그 뒤에도 `NOT_REQUESTED` 면 버튼이 나옵니다. `ANALYSIS_FAILED` 의 「다시 분석」은 바로 나옵니다.
- 처음 본 시각은 모듈 맵에 회의별로 둡니다. 탭을 오가 재마운트돼도, 상태가 오가도 처음 본 시각을 유지하고, 회의가 바뀌면 그 회의 기준으로 새로 잽니다.
- 검증: vitest 2330 · lint · typecheck · build · e2e 95 통과. `flow-notice.test.tsx` 7건(직후 숨김·9,999ms·만료·재마운트·회의 변경·상태 왕복·실패 즉시)

**codex 리뷰 (gpt-6.1-sol, 1회차)**
- P2 회의 변경 시 이전 유예 승계 → 채택, 회의별 시각
- P2 재마운트마다 유예 재시작 → 채택, 모듈 맵
- P2 상태 왕복이 유예 연장 → 채택, 처음 본 시각 유지
- P3 수명 경계 테스트 없음 → 채택, 4건 추가

**안 된 것**
- server 쪽 상태 구분은 APP-1100 으로 남겼습니다. 거기서 새 상태가 생기면 이 10초 숨김은 걷어 낼 수 있습니다.
- 운영 화면에서 종료 → 요약 탭을 직접 다시 재현해 보지는 않았습니다.

**설계와 달라진 것**
- 없습니다
```

## 이슈 메타데이터와 관계

```json
{
  "id": "APP-1099",
  "uuid": "9a792462-1db8-450e-a7a1-06f4acf125a5",
  "title": "회의를 종료하자마자 요약 탭에 분석 요청 버튼이 잠깐 눌리게 보입니다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1099/회의를-종료하자마자-요약-탭에-분석-요청-버튼이-잠깐-눌리게-보입니다",
  "gitBranchName": "feature/app-1099-회의를-종료하자마자-요약-탭에-분석-요청-버튼이",
  "createdAt": "2026-10-14T11:58:08.818Z",
  "updatedAt": "2026-10-15T05:42:26.992Z",
  "archivedAt": null,
  "completedAt": "2026-10-14T12:05:01.465Z",
  "startedAt": "2026-10-14T11:58:08.902Z",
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
      "startedAt": "2026-10-14T11:58:08.818Z",
      "endedAt": "2026-10-14T12:05:01.487Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-14T12:05:01.487Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "f09e9835-8f5f-4b1f-8fce-05bfd7f1139c",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1103",
        "title": "회의 종료 직후 요약 탭의 분석 요청 임시 숨김 제거"
      },
      {
        "id": "APP-1098",
        "title": "회의 종료 확인창의 참여자 지정 안내"
      },
      {
        "id": "APP-1100",
        "title": "회의 종료 직후 분석 흐름 상태가 자동 요청 전에 NOT_REQUESTED 로 보입니다 (server)"
      }
    ],
    "duplicateOf": null
  }
}
```
