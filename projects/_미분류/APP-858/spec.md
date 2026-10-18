# APP-858 — 배포로 멈춘 채팅 답에 「다시 보내 주세요」 문구 — SERVICE_RESTARTING 실패 코드 계약 · 생성 타입 · 화면 문구

갱신: 2026-10-18

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-858/배포로-멈춘-채팅-답에-다시-보내-주세요-문구-service-restarting-실패-코드-계약-생성-타입-화면-문구)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 배경

server 가 새 실패 코드 `SERVICE_RESTARTING` 을 내려 주기 시작하면(server 이슈 <issue id="ebc657ec-07a2-4890-9ecb-c079218527ce" href="https://linear.app/minswon/issue/APP-857/ai-가-알린-서비스-재시작-실패를-server-가-구분해-정산-service-restarting-코드-error-코드-파싱">APP-857</issue>) web 은 이 코드를 모르고 기본 문구(「응답 생성에 실패했습니다. 잠시 후 다시 시도해 주세요.」)로 접는다. 배포로 멈춘 턴이라는 것과 다시 보내면 된다는 것을 알려 주는 문구가 필요하다.

## 하는 것

- [ ] `TURN_FAILURE_MESSAGES.SERVICE_RESTARTING` = 「서버가 업데이트되어 응답이 멈췄습니다. 다시 보내 주세요.」(`lib/chat/stream-protocol.ts`), `retryable` 은 server 응답을 따른다
- [ ] 계약 반영: web 루트 `openapi3.yml` 의 두 응답 절(활성·마지막 턴 `failureCode`)과 `asyncapi.yml` 실패 코드 enum 에 값 추가. Orval 입력이 web 루트 `openapi3.yml` 이라 docs 미러만 고치면 생성 타입이 바뀌지 않는다
- [ ] 생성 타입(`lib/api/generated/models/agentChatMessagesResponseData*FailureCode.ts` 둘) 재생성
- [ ] 히스토리 GET 의 `lastTurn.failureCode` 도 같은 문구로 보인다
- [ ] 모르는 코드는 기본 문구로 접힌다(무회귀 시험)

## 안 하는 것

* 자동 재전송: 승인된 외부 쓰기가 두 번 나가는 것을 막는 불변식을 유지한다.
* 에러 배너 디자인 변경, SSE 재연결 프레임.
* docs 계약 미러(`openapi3-server.yml`·`asyncapi-web-server.yml`)는 finalize 에서 동기화한다.

## 완료 기준

- [ ] `stream-protocol` 단위 시험: `SERVICE_RESTARTING` → 새 문구, 모르는 코드 → 기본 문구
- [ ] 생성 타입 재생성 결과가 계약 yml 과 일치(재생성 뒤 diff 없음)
- [ ] 로컬 환경에서 Playwright 로 실패 턴을 만들어 새 문구가 보이는 것을 확인(운영 시험 없음)
- [ ] `pnpm` 의 lint·타입·시험 전체 통과(로컬)

## 위험과 열린 질문

* priority 는 근거 자료가 없어 `3 Medium`.
* web 은 server 선행 배포(<issue id="ebc657ec-07a2-4890-9ecb-c079218527ce" href="https://linear.app/minswon/issue/APP-857/ai-가-알린-서비스-재시작-실패를-server-가-구분해-정산-service-restarting-코드-error-코드-파싱">APP-857</issue>)가 끝난 뒤에 올린다. 순서가 뒤바뀌어도 모르는 코드는 기본 문구로 접혀 안전하다.

---

* 선행: <issue id="ebc657ec-07a2-4890-9ecb-c079218527ce" href="https://linear.app/minswon/issue/APP-857/ai-가-알린-서비스-재시작-실패를-server-가-구분해-정산-service-restarting-코드-error-코드-파싱">APP-857</issue>
* 후속: 없음
* 계획: 통합 `시간-제약/계획/02-채팅쪽-서버-web.md`
```

### Linear 댓글 원문

조회된 댓글 없음.

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-858",
  "uuid": "13e7b09e-39c9-40e9-854a-4a0233deacf3",
  "title": "배포로 멈춘 채팅 답에 「다시 보내 주세요」 문구 — SERVICE_RESTARTING 실패 코드 계약 · 생성 타입 · 화면 문구",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-858/배포로-멈춘-채팅-답에-다시-보내-주세요-문구-service-restarting-실패-코드-계약-생성-타입-화면-문구",
  "gitBranchName": "feature/app-858-배포로-멈춘-채팅-답에-「다시-보내-주세요」-문구",
  "createdAt": "2026-10-03T08:44:58.290Z",
  "updatedAt": "2026-10-03T09:37:00.317Z",
  "archivedAt": null,
  "completedAt": "2026-10-03T09:37:00.284Z",
  "startedAt": "2026-10-03T09:33:58.552Z",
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
  "attachments": [
    {
      "id": "a7048090-3a7d-4fab-8dbf-ae715b69c763",
      "title": "[APP-858] 서비스 재시작 실패 코드 SERVICE_RESTARTING 문구 · 계약 · 생성 타입",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-web/pull/1"
    }
  ],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "1a84957b-42f3-41b0-a825-cb56849ce7b3",
        "name": "Backlog",
        "type": "backlog"
      },
      "startedAt": "2026-10-03T08:44:58.290Z",
      "endedAt": "2026-10-03T09:33:58.577Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-03T09:33:58.577Z",
      "endedAt": "2026-10-03T09:37:00.302Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-03T09:37:00.302Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "김민수",
  "assigneeId": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "f7d3137b-2703-4c4e-bee9-dcf68d952b97",
  "relations": {
    "blocks": [],
    "blockedBy": [
      {
        "id": "APP-857",
        "title": "AI 가 알린 「서비스 재시작」 실패를 server 가 구분해 정산 — SERVICE_RESTARTING 코드 · error 코드 파싱 · 읽기 폴백"
      }
    ],
    "relatedTo": [
      {
        "id": "APP-750",
        "title": "배포할 때 채팅 답이 「끊겼습니다」로 잘못 멈추고, 노트 화면은 알림 없이 멈춥니다"
      }
    ],
    "duplicateOf": null
  }
}
```
