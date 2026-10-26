# APP-1362 — 로그만으로 노트 생애주기·사용자 흐름을 끊김 없이 뽑을 수 없다 — noteId·userId 가 메시지 본문에만 있고 실시간 전사 줄엔 noteId 가 없다

갱신: 2026-10-26


---

## Linear 원문 보존 (2026-10-26)


출처: [APP-1362](https://linear.app/minswon/issue/APP-1362/로그만으로-노트-생애주기사용자-흐름을-끊김-없이-뽑을-수-없다-noteiduserid-가-메시지-본문에만-있고-실시간-전사). 조회 당시 상태는 Done다. 아래 원문은 과거 기록이며 현재 구현을 검증한 사실이 아니다. 코드 블록 안의 상대 경로와 링크는 원문 그대로 보존했다.


### 이슈 본문


```markdown
## 현상 (운영 Loki 실측, 10-22)

* OTel 자바 에이전트의 logback appender 가 MDC 를 전부 structured metadata 로 싣는다(`OTEL_INSTRUMENTATION_LOGBACK_APPENDER_EXPERIMENTAL_CAPTURE_MDC_ATTRIBUTES=*`). 요청 경로 줄에는 `trace_id`·`span_id`·`requestId` 가 이미 붙고, Loki derived field 로 로그 → Tempo 이동도 된다.
* 그런데 MDC 에는 `requestId`·`clientIp`·`userAgent` 뿐이라 `noteId`·`userId`·`workspaceId` 는 **메시지 본문에** `key=` **로 적힌 줄에서만** 찾힌다. 같은 요청의 외부 호출(`OutboundHttpLoggingInterceptor`)·예외 응답(`GlobalExceptionHandler`) 줄은 노트로 못 묶는다.
* 실시간 전사(WebSocket) 줄은 trace·requestId 가 없고, 세션 생애 줄(`전사 세션 완료`·`전사 세션 봉인`·`전사 부착 종료 완료` 등)은 `sessionId` 만 있어 노트 타임라인이 끊긴다.
* 화자 분리 콜백 `화자 분리 완료`, 합본 조립 줄들은 `jobId` 만 있다.
* 큐 소비자(SQS)는 `eventId`·`eventType` 만 있다.

## 할 일

* 요청: 인증 사용자 `userId`, 경로 변수 `noteId`·`workspaceId` 를 MDC 에 싣고 요청 끝에 지운다
* 큐 소비자·전사 세션·화자 분리 처리에서 대상 `noteId`(·`userId`·`workspaceId`) 를 MDC 에 싣고 끝나면 되돌린다
* 시험: 채워지고, 끝나면 비워지고, 다른 요청으로 새지 않는다
* 조회법(LogQL)과 남은 공백을 PR 본문에 적는다

로그 메시지 문구·키는 바꾸지 않는다(대시보드·알림 의존).
```


### 조회 당시 메타데이터와 관계


```json
{
  "id": "APP-1362",
  "uuid": "a1f3f49e-c7c2-4374-8bf0-0877cb939606",
  "title": "로그만으로 노트 생애주기·사용자 흐름을 끊김 없이 뽑을 수 없다 — noteId·userId 가 메시지 본문에만 있고 실시간 전사 줄엔 noteId 가 없다",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1362/로그만으로-노트-생애주기사용자-흐름을-끊김-없이-뽑을-수-없다-noteiduserid-가-메시지-본문에만-있고-실시간-전사",
  "gitBranchName": "feature/app-1362-로그만으로-노트-생애주기사용자-흐름을-끊김-없이",
  "createdAt": "2026-10-22T06:11:29.223Z",
  "updatedAt": "2026-10-22T06:54:38.749Z",
  "archivedAt": null,
  "completedAt": "2026-10-22T06:34:02.474Z",
  "startedAt": "2026-10-22T06:11:29.282Z",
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
      "id": "cfe80d57-55b0-411b-bbf2-edbc9fff3e44",
      "title": "[APP-1362] 노트·사용자 식별자를 MDC 에 실어 로그 타임라인 잇기",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/515"
    }
  ],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-22T06:11:29.223Z",
      "endedAt": "2026-10-22T06:34:02.498Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-22T06:34:02.498Z",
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
    "relatedTo": [],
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



#### 7084b0a5-f4f6-430f-b7da-f223f0b71276


```json
{
  "id": "7084b0a5-f4f6-430f-b7da-f223f0b71276",
  "attachments": [],
  "createdAt": "2026-10-22T06:54:38.784Z",
  "updatedAt": "2026-10-22T06:54:38.749Z",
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
PR: https://github.com/team-minswon/heymoa-server/pull/515

**된 것**
- dev 병합(`516e3365`) 뒤 운영 배포 완료: task-definition `heymoa-server:131`, 태스크 2개 실행, 롤아웃 COMPLETED. 배포 뒤 server ERROR 로그 0줄.

**안 된 것**
- 새 로그 맥락(`noteId`·`userId`·`workspaceId`)이 Loki에서 대시보드 「노트 라이프사이클」·「사용자 흐름」 쿼리에 실제로 잡히는지는 운영 트래픽이 쌓인 뒤 확인합니다.

**설계와 달라진 것**
- 없습니다.
```


#### 01b27cba-a728-4ac8-8cda-3e4f5ec43f05


```json
{
  "id": "01b27cba-a728-4ac8-8cda-3e4f5ec43f05",
  "attachments": [],
  "createdAt": "2026-10-22T06:33:23.868Z",
  "updatedAt": "2026-10-22T06:33:23.837Z",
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
PR: https://github.com/team-minswon/heymoa-server/pull/515 (CI 통과, 병합·배포 전)

plan 없이 갔습니다. 공용 헬퍼 하나와 진입점 몇 곳을 감싸는 작업이라 순서가 걸리지 않았습니다.

**된 것**
- `withLogContext` 헬퍼, REST `LogContextInterceptor`(userId·noteId·workspaceId), 큐 소비자, 화자 분리 조립·결과 수신, 전사 세션 생애에서 MDC 에 noteId 를 싣습니다. 확인은 단위 시험과 실제 MVC 체인 ApiTest 로 했습니다
- 메시지 문구·키·레벨은 바꾸지 않았습니다

**안 된 것**
- 실시간 전사·STOMP·스케줄러 경로는 스팬이 없어 trace_id 가 비어 있습니다. SonioxBranch 같은 하위 가상 스레드 줄에는 아직 noteId 가 없습니다
- Tempo 에서 로그로 가는 연결(`tracesToLogsV2`)은 Grafana 데이터소스 설정 몫이라 이 PR 에서 하지 않았습니다

**설계와 달라진 것**
- 결과 수신 메서드를 쪼개면 `EventListenerTimingBaselineTest` 의 발행 지점 기준이 깨져서, 메서드를 쪼개지 않고 `MDC.put` 을 하고 워치독 쪽에서 감싸는 방식으로 바꿨습니다
```
