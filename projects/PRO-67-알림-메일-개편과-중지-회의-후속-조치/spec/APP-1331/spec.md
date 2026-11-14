# APP-1331 — 사용자 단위 이벤트 스트림 `GET /v1/events` — 권한 재확인 · 연결 수명 · 분석·회의 상태 힌트 원천

갱신: 2026-11-14

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1331/사용자-단위-이벤트-스트림-get-v1events-권한-재확인-연결-수명-분석회의-상태-힌트-원천)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체·외부 링크 대상·전체 편집 이력은 보존하지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

서버는 분석 변경, 회의 상태 변경 같은 사실을 이벤트로 내지만 열려 있는 web 화면에는 닿지 않는다. 노트 토픽(STOMP)에 `meeting-analysis.changed`를 발행해도 web에는 그 이벤트를 처리하는 코드가 없고, 종료 뒤에 연 노트에는 소켓이 없다. 그래서 web이 분석 흐름(3\~15초), 채팅 목록(5초), 노트 목록(10/30초)을 폴링하고 알림 개수는 폴링도 푸시도 없다. 또 힌트로 쓸 이벤트가 비어 있는 곳이 많다. 분석 변경 이벤트는 네 곳(요청 보관, 콜백 저장, 거절, 만료)에서만 나가고, 화자 분리 실패와 검토 확정은 이벤트가 없다. 트랙 C에 속하며 알림 개편(트랙 B)의 선행이 아니다. 이 이슈가 끝나면 서버가 사용자 단위로 「무엇이 바뀌었는지」만 알리는 스트림을 열고, 분석 흐름과 회의 상태(`note.changed`)의 원천이 모두 채워져 web이 그 쿼리의 폴링을 줄일 수 있다.

## 하는 것

- [ ] 인증된 사용자 단위 SSE `GET /v1/events`를 연다. 연결 직후 구독 등록이 끝난 뒤 `ready`를 보내고, 하트비트(주석 행)를 15초 안팎으로 보낸다. `id:`와 `Last-Event-ID`는 쓰지 않는다. 응답에 `X-Accel-Buffering: no`를 둔다(채팅 SSE의 `disableProxyBuffering()` 재사용)
- [ ] **(S2) 연결 수명** = `min(시작 + 약 25분 ± 지터, 인증 토큰 만료 시각)`. `ready`에 `maxAgeSec`을 싣고 서버가 정상 종료한다. 토큰이 만료된 연결을 계속 열어 두지 않는다. 배포 드레인(`LoadBalancerDrainingEvent`, 폴백으로 `ContextClosedEvent`)에서는 연결마다 0\~10초(SIGTERM 쪽 0\~2초) 난수 뒤 스스로 종료한다
- [ ] **(S1) 권한 재확인**: 서버가 열린 연결마다 허용 워크스페이스를 30\~60초마다 다시 계산하고 **보내기 전에 거른다.** 멤버십 변경 힌트(I29)는 반영을 앞당길 뿐이고 이것이 정본이다. 추방 힌트가 유실돼도 최대 한 주기 뒤에는 멈춘다
- [ ] **(S3) 조용한 실패 감지**: 하트비트는 Valkey 발행·구독이 조용히 죽은 것을 알려 주지 못한다. 구독 상실이나 연결별 큐 넘침을 감지하면 `degraded`를 보내거나 연결을 닫아 web이 원래 간격의 폴링으로 돌아가게 한다. 감지할 수 없는 유실은 안전망 폴링의 지연으로 받아들인다
- [ ] 힌트 발행기를 `core` 포트와 `infra` 어댑터로 둔다. 커밋 뒤에 유한 큐에 넣기만 하고 별도 스레드가 Valkey에 publish한다. 큐가 가득 차면 버리고 센다. 요청 스레드가 Valkey를 기다리지 않는다
- [ ] **(S6)** `api`에 인스턴스당 리스너 컨테이너 하나(`heymoa:hint:` 접두의 워크스페이스 채널·사용자 채널)와 연결 레지스트리를 두고 로컬로 팬아웃한다(노트 토픽 릴레이와 같은 방식). 연결마다 dirty 집합과 가상 스레드 하나가 대기 큐에서 잠들고, 같은 `(종류, noteId)`는 합쳐지며 집합이 상한을 넘으면 `resync` 한 건으로 대체한다. 연결마다 Valkey를 읽는 폴링 루프를 돌리지 않는다
- [ ] 사용자당·인스턴스당 연결 상한을 둔다. 인스턴스 상한 초과는 `503` + `Retry-After`, **(S5) 사용자당 상한을 넘는 새 연결은 거절한다**(그 탭은 폴링으로 돈다). 기존 연결을 쫓아내지 않는다. 값은 부하 시험 뒤에 정한다
- [ ] `note.changed {workspaceId, noteId, aspects}`의 원천을 채운다. `meeting`: 회의 시작·종료, 녹음 시작·중지(기존 이벤트를 커밋 뒤에 받는다). `analysis`: 분석 변경 이벤트 네 곳, 회의 종료 직후(`NoteMeetingEndedEvent`), 오디오 봉인, 화자 분리 완료, **새 원천**으로 화자 분리 실패와 검토 확정(흐름이 `CONFIRMED`가 되는 순간)
- [ ] 노트 이벤트에서 워크스페이스를 구하는 방식을 정한다(이벤트에 필드를 더하거나 조회한다)
- [ ] `notifications.changed`를 낼 수 있는 발행 포트를 열어 둔다. 실제 발행은 I29가 한다
- [ ] 지표를 `Metrics.globalRegistry`에 둔다: 연결 수 게이지, 닫힘 사유, 힌트 종류별 발행·배달·실패·버림, `resync` 사유. 라벨 조합마다 0을 먼저 더한다
- [ ] 리스너를 더하는 만큼 `EventListenerTimingBaselineTest`의 기준(`baseline/event-listener-timing.txt`)을 같은 PR에서 고친다

## 안 하는 것

* web의 연결·무효화·폴링 전환: I02\~I04
* `notes.changed`·`chats.changed`·`membership.changed`의 원천과 멤버십 변경에 따른 구독 재계산: I29
* `notifications.changed`의 실제 발행: I29
* `transcript`·`agendas`·`review` aspect의 원천(이름만 예약한다)
* 회의 STOMP, 채팅 SSE, 녹음 소켓의 변경. Valkey 인프라 변경
* 로그아웃 때 열린 연결을 끊는 처리(최대 수명에 맡길지 spec에서 정한다)

## 완료 기준

- [ ] 인증된 사용자가 `GET /v1/events`에 연결하면 `ready`를 먼저 받고 하트비트를 받는다. `ready` 이후에 일어난 변경은 반드시 힌트로 온다(통합 테스트)
- [ ] 분석 흐름에 영향을 주는 사실 아홉 가지(분석 요청 보관·콜백 저장·거절·만료, 오디오 봉인, 화자 분리 완료·실패, 검토 확정, 회의 종료)가 각각 같은 워크스페이스 멤버에게 `note.changed{aspects 에 analysis}`를 낸다. 한 가지라도 빠지면 실패하는 원천 목록 테스트가 있다
- [ ] 회의 시작·종료와 녹음 시작·중지가 `note.changed{aspects 에 meeting}`를 낸다. 롤백된 변경은 힌트를 내지 않는다
- [ ] 소속이 아닌 워크스페이스의 변경은 받지 않는다(테스트)
- [ ] Valkey 발행이 느리거나 실패해도 원래 요청의 지연과 성공이 영향을 받지 않고 실패·버림 카운터가 오른다. 큐가 가득 차면 버린다(Valkey 지연을 주입한 테스트)
- [ ] 서로 다른 두 구독자(인스턴스를 흉내 낸 두 컨테이너)가 같은 힌트를 각자 연결에 전달한다(테스트)
- [ ] 추방된 사용자의 연결이 멤버십 힌트가 유실돼도 재확인 주기 안에 해당 워크스페이스 힌트를 더는 받지 않는다. 토큰 만료 시각이 25분보다 앞이면 그 시각에 연결이 끝난다. 구독 상실을 주입하면 `degraded`가 나가거나 연결이 닫힌다. 사용자당 상한을 넘는 새 연결이 거절되고 기존 연결은 유지된다(테스트)
- [ ] 최대 수명 설정을 줄여 돌리면 서버가 정상 종료하고, 드레인 이벤트를 주면 연결이 난수 지연 뒤 종료한다(테스트)
- [ ] 연결을 여러 개 열어도 연결마다 Valkey 읽기 루프가 돌지 않음을 스레드 덤프로 확인해 기록한다
- [ ] `./gradlew spotlessCheck build`가 통과한다. 계약 산출물이 바뀌면 `./gradlew clean openapi3` 뒤 계약 미러 커밋 SHA를 남긴다

## 위험과 열린 질문

* 인스턴스당 감당할 연결 수와 연결당 메모리, ALB의 HTTP/2 사용 여부, `api.heymoa.app` 앞 프록시 유무, Fargate 컨테이너의 열린 파일 한도는 확인하지 못했다(`미확인`). 착수 때 읽기 전용 확인과 부하 시험 방법을 spec에 적는다.
* 힌트 포트·타입이 속할 도메인과 이벤트→힌트 변환 리스너의 모듈은 경계 규칙 테스트의 허용 목록과 맞춰 spec이 정한다.

---

* 선행: 없음
* 후속: <issue id="4def5b6b-0a7e-46bd-a681-9e427637ee94" label="APP-1335" href="https://linear.app/minswon/issue/APP-1335/web-이벤트-스트림-provider-힌트별-쿼리-무효화-숨은-탭-모으기-폴링-복귀" /> (PRO-67-I02), <issue id="b5fa57b8-96e2-49c2-bb18-67eb3c495876" label="APP-1343" href="https://linear.app/minswon/issue/APP-1343/노트-목록-채팅-알림-멤버십-힌트-원천과-구독-재계산" /> (PRO-67-I29)
* 트랙(마일스톤): C · 이벤트 스트림
* PRD: docs `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/prd.md`
* 프로젝트 문서: `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/architecture.md`(A. 서버 변경이 화면에 닿는 경로), `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/contract.md`(스트림 `GET /v1/events`), `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/observability.md`, `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/security.md`, `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/risks.md`

Source: PRO-67-I01 · docs `projects/PRO-67-알림-메일-개편과-중지-회의-후속-조치/docs/issues/PRO-67-I01-server-user-event-stream.md` @ `1b02d393`
```

### Linear 댓글 원문

#### 댓글 7df6c26e-6b70-4f16-a43d-98ce29b80480

```json
{
  "id": "7df6c26e-6b70-4f16-a43d-98ce29b80480",
  "attachments": [],
  "createdAt": "2026-10-22T04:18:53.518Z",
  "updatedAt": "2026-10-22T04:18:53.480Z",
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
**운영 활성화**: 2026-10-22 13:11:46 KST, APP-1354(PR #511, `545431f9`) 로 taskdef 에 `USER_EVENT_STREAM_ENABLED=true` → 운영 td:127 2/2 COMPLETED. `/v1/events` 무인증 401. 첫 7분 지표·로그 이상 없음(연결 최대 1, 거절·버림·발행 실패·degraded 0).

**끄는 방법**: env 를 뺀 taskdef 로 재배포(`gh workflow run deploy.yml --ref dev -f sha=<40자>`, 급하면 직전 `351807a8f20c056e4e83d2848be56726a3809e35`), 롤링 약 6분. web 은 404 를 받고 폴링으로 돌아간다.
```

#### 댓글 0fa414fc-7d6f-4fad-82cb-51ec24a1bfdb

```json
{
  "id": "0fa414fc-7d6f-4fad-82cb-51ec24a1bfdb",
  "attachments": [],
  "createdAt": "2026-10-22T01:00:16.589Z",
  "updatedAt": "2026-10-22T01:00:16.547Z",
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
머지: https://github.com/team-minswon/heymoa-server/commit/b2758673 (dev, PR #505). 계약 미러 docs#261(154경로, B·C 합친 생성물).

**된 것**
- `GET /v1/events` 사용자 이벤트 스트림(수명 25분·토큰 만료, 드레인, 30~60초 권한 재확인, 구독 끊김 `degraded`, 비동기 발행, 연결 상한, `note.changed` 원천 13개). `user-event-stream.enabled` 기본 false 라 배포만으로는 404·구독/발행 없음

**안 된 것**
- 운영 활성화(web provider I02 와 함께 켬), 부하 시험

**설계와 달라진 것**
- 사용자당 연결 상한 초과는 503 대신 429(기존 연결 유지)
- 노트의 워크스페이스는 이벤트 필드를 늘리지 않고 커밋 뒤 조회로 구함
```

#### 댓글 0706c292-6de0-4a3b-b551-9bbd6b2e89a2

```json
{
  "id": "0706c292-6de0-4a3b-b551-9bbd6b2e89a2",
  "attachments": [],
  "createdAt": "2026-10-22T00:18:55.831Z",
  "updatedAt": "2026-10-22T00:18:55.794Z",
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
PR: https://github.com/team-minswon/heymoa-server/pull/505 (미병합) · 계약 미러: https://github.com/team-minswon/docs/pull/261 (docs `bb2a5a4c`, 미병합)

**된 것**
- `GET /v1/events` SSE: ready(`v`·`connectionId`·`serverTime`·`maxAgeSec`) → 하트비트 15초, `id:` 없음, `X-Accel-Buffering: no`
- 수명 `min(25분 ± 2분, 액세스 토큰 만료)`, 드레인(ALB 0~10초 / 종료 0~2초 난수) 뒤 스스로 종료, 허용 워크스페이스 30~60초 재확인 후 보내기 직전 거름, Valkey Pub/Sub 끊김 시 `degraded`, 대기 넘침 시 `resync`
- 힌트 포트·타입 `shared`, 리스너 core `eventstream`, Valkey 발행기 infra(스레드 1·유한 큐·가득 차면 버리고 셈), 구독 컨테이너·레지스트리 api
- `note.changed` 원천 13개(분석 9 + meeting 4). 새 이벤트 `DiarizationFailedEvent`·`MeetingReviewConfirmedEvent`
- 사용자당 상한 429 / 인스턴스 상한 503 + Retry-After, `events.*` 지표(0 선등록), 기준선 갱신
- **기본 꺼짐**(`user-event-stream.enabled=false`): 경로 404, 구독·발행·조회 없음
- `./gradlew spotlessCheck build` 통과, `clean openapi3` 152경로. 완료 기준 시험(ApiTest 5·IT 10, 스레드 덤프 확인 포함)은 PR 본문에 적었습니다

**안 된 것**
- `asyncapi-web-server.yml` SSE 이벤트 수기 원본, web 사본·orval
- 상한·수명 값의 부하 시험, ALB/프록시/파일 한도 확인(미확인)
- 로그아웃 시 연결 끊기(토큰 만료 수명에 맡김)
- taskdef 환경 변수(켜는 일)는 이 PR 밖

**설계와 달라진 것**
- 워크스페이스는 이벤트 필드 추가 대신 커밋 뒤 리스너에서 노트→프로젝트 조회로 구합니다
- 사용자당 상한은 인스턴스마다 셉니다
- 구독 끊김은 그 순간 열린 연결에만 `degraded` 를 보내고, 끊긴 동안 새로 붙은 연결의 틈은 안전망 폴링에 맡깁니다
- 넘침은 `degraded` 가 아니라 `resync{overflow}` 로 알립니다
```

#### 댓글 ae5188da-9f9d-44c9-8a8c-b417da6b9137

```json
{
  "id": "ae5188da-9f9d-44c9-8a8c-b417da6b9137",
  "attachments": [],
  "createdAt": "2026-10-21T23:44:30.665Z",
  "updatedAt": "2026-10-21T23:44:30.636Z",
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
착수합니다. 트랙 독립 출시 원칙에 따라 트랙 B와 다른 브랜치·PR(`feature/app-1331-user-event-stream`, origin/dev `e4f335a0`)로 갑니다.

순서: ① `core` 힌트 포트·타입과 `infra` 비동기 Valkey 발행기(유한 큐, 가득 차면 버리고 셈) → ② `api` 인스턴스당 구독자·연결 레지스트리·`GET /v1/events`(ready·하트비트·수명·드레인·상한) → ③ 권한 재확인 주기·구독 상실 감지(`degraded`) → ④ `note.changed` 원천(회의·녹음·분석 아홉 가지, 화자 분리 실패·검토 확정 새 원천) → ⑤ 지표·리스너 기준 목록·테스트 → ⑥ 계약 미러.

APP-1343(I29)은 선행 APP-1337·1338이 아직 Done이 아니고 이 PR 안에서 풀리지 않아 이번 묶음에서 뺍니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1331",
  "uuid": "a98b0e30-c7d5-4572-8a4c-ea7e3dddf3dd",
  "title": "사용자 단위 이벤트 스트림 `GET /v1/events` — 권한 재확인 · 연결 수명 · 분석·회의 상태 힌트 원천",
  "projectMilestone": {
    "id": "2eb9a569-e14e-4a9b-9349-637e3bb3709d",
    "name": "C · 이벤트 스트림"
  },
  "priority": {
    "value": 2,
    "name": "High"
  },
  "url": "https://linear.app/minswon/issue/APP-1331/사용자-단위-이벤트-스트림-get-v1events-권한-재확인-연결-수명-분석회의-상태-힌트-원천",
  "gitBranchName": "feature/app-1331-사용자-단위-이벤트-스트림-get-v1events",
  "createdAt": "2026-10-21T23:35:51.616Z",
  "updatedAt": "2026-10-22T04:18:53.480Z",
  "archivedAt": null,
  "completedAt": "2026-10-22T01:00:09.044Z",
  "startedAt": "2026-10-21T23:44:11.132Z",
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
      "id": "bc40dbe5-6d4b-41db-9119-a01df7e35185",
      "title": "[APP-1331] 사용자 단위 이벤트 스트림 GET /v1/events",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/505"
    },
    {
      "id": "d21b9411-bdd1-4f1e-9322-9b1cb72c0fc8",
      "title": "[APP-1331] 계약 미러: 사용자 단위 이벤트 스트림 GET /v1/events",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/261"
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
      "startedAt": "2026-10-21T23:35:51.616Z",
      "endedAt": "2026-10-21T23:44:11.150Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-21T23:44:11.150Z",
      "endedAt": "2026-10-22T01:00:09.098Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-22T01:00:09.098Z",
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
        "id": "APP-1343",
        "title": "노트 목록 · 채팅 · 알림 · 멤버십 힌트 원천과 구독 재계산"
      },
      {
        "id": "APP-1335",
        "title": "web 이벤트 스트림 provider — 힌트별 쿼리 무효화 · 숨은 탭 모으기 · 폴링 복귀"
      }
    ],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1337",
        "title": "알림 읽기 모델 전환 — 원본 조인 제거 · 서버 필터 · 기준 시각 모두 읽음 · 개수 조회"
      }
    ],
    "duplicateOf": null
  }
}
```

### 선정 당시 프로젝트·상위 이슈

```json
{
  "id": "APP-1331",
  "uuid": "a98b0e30-c7d5-4572-8a4c-ea7e3dddf3dd",
  "title": "사용자 단위 이벤트 스트림 `GET /v1/events` — 권한 재확인 · 연결 수명 · 분석·회의 상태 힌트 원천",
  "priority": {
    "value": 2,
    "name": "High"
  },
  "status": "Done",
  "statusType": "completed",
  "project": "[PRO-67] 알림·메일 개편과 중지 회의 후속 조치",
  "projectId": "e674d366-83d9-404f-84d9-c9182df53b11",
  "parentId": null,
  "createdAt": "2026-10-21T23:35:51.616Z",
  "updatedAt": "2026-10-22T04:18:53.480Z",
  "url": "https://linear.app/minswon/issue/APP-1331/사용자-단위-이벤트-스트림-get-v1events-권한-재확인-연결-수명-분석회의-상태-힌트-원천"
}
```
