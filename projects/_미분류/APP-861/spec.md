# APP-861 — server 로그 일관성 정리 — 민감정보 제거 · 레벨·스택·소음 · 키 이름·말투 · 규약 개정

갱신: 2026-10-16

[PRD](prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-861/server-로그-일관성-정리-민감정보-제거-레벨스택소음-키-이름말투-규약-개정)

Linear 삭제 검토를 위한 원문 보존이다. 상태 `Done`, 우선순위 `Medium`는 조회 당시 값이다. 원문의 완료 주장·수치·설계는 현재 구현을 재검증한 사실이 아니다(미확인). 원문은 서식과 사용자 정의 태그까지 유지하기 위해 코드 블록에 넣었다. 첨부는 링크와 메타데이터를 보존했으며 파일 자체는 내려받지 않았다.

## 이슈 본문 원문

```markdown
## 배경

heymoa-server 로그 호출 295건(info 129, warn 124, error 30, debug 11)을 전수 조사했다(조사 기록: 통합 `시간-제약/server-로그-감사-2026-10-03.md`, 기준 `harness/rules/logging.md`). 형식(선언·보간·`println`)은 대체로 규칙대로이나 정신없는 것이 넷이다. 같은 개념의 키 이름이 갈림(예외 이름 `exception`·`errorType`·`reason`, 행위자 `userId`·`actorUserId`·`adminUserId`·`by`, outbox `id`·`eventId`), 말투·종결어 혼재(명사형 약 60%·합쇼체 약 30%·해라체 약 10%, 표본 추정), 예외를 통째로 넘겨 스택이 붙는 WARN, 스케줄러·폴링 로그의 반복 억제가 제각각이다. 직접 확인된 민감정보는 `IntegrationController.kt:70`(외부 provider 의 error 문자열이 메시지에 실려 로그로 나감) 하나다.

## 하는 것

- [ ] 민감정보·예외 통째 전달 제거: `IntegrationController:70`, `ToolApprovals:53`, `SendAgentChatMessageService:53`, `PyannoteWebhookController:66`, `FlacEncoder` stderr 보간, `OAuth2AuthenticationFailureHandler:22` 두 갈래, `GlobalExceptionHandler` 의 보간한 문자열을 포맷 자리에 넘기는 `line()`
- [ ] 레벨·스택·소음 정리: 폴백이 있는 예상 WARN 의 스택 제거, 매 tick 반복되는 ERROR+스택(`TranscriptAnalysisPublishScheduler`, `SettleTimedOutMeetingAudioScheduler`)에 반복 억제 또는 레벨 정정, 구독 해제의 `sessionIds` 목록 전체를 개수로, 큐 발행 시작/완료 쌍 정리
- [ ] 키 이름·말투 표준화: 예외 `exception`(클래스 단순명), 사유 코드 `reason`(예외 메시지 금지), 행위자 `userId`, 소요 시간 `elapsedMs`, 재시도 회차 `attempt`, 개수 `count`, 스트림 레코드 `recordId`. 메시지는 `<대상> <동작> 완료/실패: key={}` 명사형으로 맞추고 서술체·대시·괄호 부연은 쓰지 않는다
- [ ] `harness/rules/logging.md` 개정: 위 규약(키 표, 어휘, 레벨표, 스케줄러 억제, 외부 호출 경계 템플릿, 예외 로그 규칙)을 추가한다
- [ ] 로그 문구를 단언하는 시험을 함께 고친다

## 안 하는 것

* **운영 대시보드가 의존하는 문구·키는 바꾸지 않는다(Grafana 읽기로 확인).** `전사 공백 기록`(키 `kind`), `전사 부착: `(키 `reason`·`disconnectedMs`), 레벨(`detected_level`)과 로거 이름(`scope_name`, 예 `com.heymoa.transcription.*`).
* `OutboundHttpLoggingInterceptor` 의 외부 호출 시작·응답 줄은 INFO 그대로 둔다(사고 재구성 정보, 시험 2개가 2줄을 단언).
* `TranscriptionStreamHandler` 로거를 5개 분할 클래스가 공유하는 것(로거 이름 유지), IP·User-Agent 로깅 정책 변경은 하지 않고 규약 문서에 현황만 적는다.
* 로깅 프레임워크·MDC 구조 변경, 새 메트릭 추가.

## 완료 기준

- [ ] `./gradlew build` 전체 통과(로컬), 로그 단언 시험은 새 키·문구로 갱신
- [ ] 위 보호 목록(문구·키·로거 이름·레벨)이 변경 전과 같음을 `git diff` 로 확인
- [ ] `git grep` 으로 로그 호출에 `reason=` 에 예외 메시지, `errorType`·`actorUserId`·`adminUserId`·`durationMs` 키, 보간 문자열이 남지 않음을 확인
- [ ] ERROR→WARN 으로 내린 곳의 목록을 PR 본문에 적는다(운영 알림 `heymoa error logs` 가 ERROR 만 보므로 알림 대상이 줄어든다)
- [ ] `logging.md` 의 새 규약이 코드의 실제 형태와 일치

## 위험과 열린 질문

* priority 는 근거 자료가 없어 `3 Medium`.
* 알림 규칙 `heymoa error logs` 는 ERROR 줄을 숫자·ID 를 `*` 로 치환한 메시지로 묶는다. ERROR 문구를 바꾸면 같은 오류가 새 알림 묶음으로 한 번 더 울릴 수 있다.
* 외부 응답 본문이 예외 메시지·스택에 실리는지는 일부 코드를 끝까지 읽지 못했다(미확인). 그런 곳은 예외 객체 대신 구조 필드만 남긴다.
* `outbox` 의 `id` 가 DB PK 인지 메시지 `eventId` 인지 확인되면 `eventId` 로 통일하고, 다르면 통일하지 않는다.

---

* 선행: 없음
* 후속: 없음
* 근거: 통합 `시간-제약/server-로그-감사-2026-10-03.md` · Grafana 알림 규칙·대시보드 읽기(heymoa error logs, 운영 개요·실시간 전사·인프라·AI 분석)
```

## 댓글 원문

조회된 댓글 없음.

## 이슈 메타데이터와 관계

```json
{
  "id": "APP-861",
  "uuid": "e3a8ade8-0d64-4194-ae49-271540d7eb72",
  "title": "server 로그 일관성 정리 — 민감정보 제거 · 레벨·스택·소음 · 키 이름·말투 · 규약 개정",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-861/server-로그-일관성-정리-민감정보-제거-레벨스택소음-키-이름말투-규약-개정",
  "gitBranchName": "feature/app-861-server-로그-일관성-정리-민감정보-제거-레벨스택소음",
  "createdAt": "2026-10-03T10:23:53.160Z",
  "updatedAt": "2026-10-03T10:47:56.693Z",
  "archivedAt": null,
  "completedAt": "2026-10-03T10:47:56.666Z",
  "startedAt": "2026-10-03T10:45:10.696Z",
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
      "id": "2f2746b7-4982-48ed-bbad-fcd32da917e6",
      "title": "[APP-861] server 로그 일관성 정리 — 민감정보 제거 · 레벨·스택 · 키 이름·말투 · 규약 개정",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/339"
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
      "startedAt": "2026-10-03T10:23:53.160Z",
      "endedAt": "2026-10-03T10:45:10.721Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-03T10:45:10.721Z",
      "endedAt": "2026-10-03T10:47:56.686Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-03T10:47:56.686Z",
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
    "blockedBy": [],
    "relatedTo": [],
    "duplicateOf": null
  }
}
```
