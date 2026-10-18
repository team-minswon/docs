# APP-857 — AI 가 알린 「서비스 재시작」 실패를 server 가 구분해 정산 — SERVICE_RESTARTING 코드 · error 코드 파싱 · 읽기 폴백

갱신: 2026-10-18

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-857/ai-가-알린-서비스-재시작-실패를-server-가-구분해-정산-service-restarting-코드-error-코드-파싱)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 배경

배포로 ai 가 종료될 때 도는 채팅 턴을 멈추면 ai 는 `error` 프레임(`code=SERVICE_RESTARTING`)을 쓴다(ai 쪽 이슈 참고). server 는 지금 `AgentChatEventParser` 가 `error` 프레임을 payload 없는 `AgentChatEvent.Other` 로 만들고, `TurnFrames.outcomeOf` 가 모든 `error` 를 `UPSTREAM_ERROR` 로 굳힌다. 그래서 「배포로 멈췄으니 다시 보내면 된다」는 정보가 화면과 지표에 닿지 못하고, `agentchat.relay.finished{outcome=upstream_error}` 에 진짜 장애와 배포 중단이 섞인다.

## 하는 것

- [ ] `TurnFailureCode.SERVICE_RESTARTING(retryable=true)` 추가(KDoc: 배포·재시작으로 ai 가 도는 턴을 멈췄고 같은 요청을 다시 보내도 된다)
- [ ] `AgentChatEventParser` 가 `error` 프레임의 `code` 를 형식 검증해 `AgentChatEvent.Error(code)` 로 싣는다. 잘못된 JSON·타입·모르는 코드는 기존처럼 `UPSTREAM_ERROR` 로 정산한다
- [ ] `TurnFrames.outcomeOf` 가 `Error` 의 code 가 `SERVICE_RESTARTING` 이면 `FAILED + SERVICE_RESTARTING` 으로 정산한다. ai 코드 문자열은 입력이고 enum 은 server 가 정한다는 원칙을 유지한다
- [ ] 지표 `agentchat.relay.finished` 의 `outcome` 에 `service_restarting` 추가
- [ ] 롤백 호환: 새 값을 DB 에 쓰는 변경보다 먼저, 모르는 `failureCode` 값을 읽는 경로가 `UPSTREAM_ERROR` 로 폴백하게 한다(구 server 로 롤백해도 읽기가 깨지지 않게). 폴백 변경을 먼저 배포할 수 있게 PR 을 나눈다
- [ ] 계약 접점: `ExposedEnumContractTest` 허용 목록, `openapi3-server.yml` 활성·마지막 턴 `failureCode` enum(docs 미러는 finalize 에서 동기화)

## 안 하는 것

* DB 마이그레이션: `failure_code` 컬럼에 코드값 CHECK 가 없다(V34).
* ai 프레임 생산(ai 이슈), web 문구·생성 타입(web 이슈).
* ai 사망 감지 단축(워치독 STALE 5분 조정), SSE `reconnect` 프레임, 자동 재전송.

## 완료 기준

- [ ] `TurnFramesTest`·파서 시험: `error(code=SERVICE_RESTARTING)` → `FAILED/SERVICE_RESTARTING`, 기존 `error` → `UPSTREAM_ERROR`, 잘못된 JSON·타입·모르는 코드 → `UPSTREAM_ERROR`
- [ ] 정산 통합 시험: 코드가 저장되고 활성·마지막 턴 조회 응답의 `failureCode` 로 나간다
- [ ] 사용자 중지 ↔ ai 의 `error` 도착 순서 양쪽에서 DB 최종 상태가 `CANCELLED`, SSE terminal 이 하나
- [ ] 모르는 `failureCode` 행을 읽어도 응답이 실패하지 않는다(폴백)
- [ ] `ExposedEnumContractTest` 통과, 전체 `./gradlew build` 통과(로컬)

## 위험과 열린 질문

* priority 는 근거 자료가 없어 `3 Medium`. 배포 때마다 120초를 넘긴 턴만 영향받는다.
* 롤백 폴백을 먼저 낸 뒤 새 코드를 쓰는 변경을 배포한다(두 번 배포).

---

* 선행: 없음
* 후속: web 이슈(문구·계약·생성 타입)
* 계획: 통합 `시간-제약/계획/02-채팅쪽-서버-web.md`
```

### Linear 댓글 원문

조회된 댓글 없음.

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-857",
  "uuid": "ebc657ec-07a2-4890-9ecb-c079218527ce",
  "title": "AI 가 알린 「서비스 재시작」 실패를 server 가 구분해 정산 — SERVICE_RESTARTING 코드 · error 코드 파싱 · 읽기 폴백",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-857/ai-가-알린-서비스-재시작-실패를-server-가-구분해-정산-service-restarting-코드-error-코드-파싱",
  "gitBranchName": "feature/app-857-ai-가-알린-「서비스-재시작」-실패를-server-가-구분해",
  "createdAt": "2026-10-03T08:44:44.914Z",
  "updatedAt": "2026-10-03T09:36:49.811Z",
  "archivedAt": null,
  "completedAt": "2026-10-03T09:36:49.763Z",
  "startedAt": "2026-10-03T09:33:39.395Z",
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
      "id": "29613418-98a3-490a-a0c6-5732e595af49",
      "title": "[APP-857] 서비스 재시작 실패 코드 SERVICE_RESTARTING 정산 · 모르는 실패 코드 읽기 폴백",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/338"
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
      "startedAt": "2026-10-03T08:44:44.914Z",
      "endedAt": "2026-10-03T09:33:39.419Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-03T09:33:39.419Z",
      "endedAt": "2026-10-03T09:36:49.801Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-03T09:36:49.801Z",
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
    "blocks": [
      {
        "id": "APP-858",
        "title": "배포로 멈춘 채팅 답에 「다시 보내 주세요」 문구 — SERVICE_RESTARTING 실패 코드 계약 · 생성 타입 · 화면 문구"
      }
    ],
    "blockedBy": [],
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
