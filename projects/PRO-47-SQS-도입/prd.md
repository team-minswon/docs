# PRO-47 SQS 도입

> **무엇을 바꾸는가**: server 가 ai 에게 무거운 일을 맡기는 **같은 일 다섯 갈래가 배선도 다섯 가지**라 재배포·전송 실패가 각각 다른 모양으로 새고, 에이전트 채팅은 답의 정본이 **TTL 600초짜리 Valkey 스트림**이다 → 다섯이 큐 한 쌍으로 합쳐지고, 답은 DB 에 남는다

- 닿는 곳: `heymoa-server` · `heymoa-ai`. **web 은 할 일이 없다**
- 계약 변경: **공개 REST 는 안 바뀐다.** 바뀌는 것은 server↔ai 내부 경계뿐 — 요청 본문의 `callbackUrl` 과 `/internal/v1/callbacks/…` 가 없어진다. 계약 미러(`contracts/specs/openapi3-ai.yml`) 갱신은 [구현 후](../../contracts/README.md)
- 관계: **[PRO-34](../PRO-34-회의-결과-확정과-프로젝트-연결/prd.md) 뒤에 선다.** 이 프로젝트가 바꿀 계기 코드가 PRO-34 브랜치에만 있다(아래 「기준」)
- 판정 근거: 「일을 넘기는 자리」 — 기능 21 전수 판정 · 유실 지도 · 큐 규격 · 비용. 로컬 `heymoa/개선방안/index.html`, 발행본 <https://claude.ai/code/artifact/aa4df11e-2822-4d73-be7f-7d952f4fb026>

## 기준

| | 확인한 것 | 2026-09-14 |
|---|---|---|
| server `origin/main` | `analysis_jobs` 테이블 · `AnalysisWatchdogScheduler` 가 **아직 살아 있다** | `5a707584` |
| server `origin/pro-34/회의-결과-확정과-프로젝트-연결` | main 보다 **6 커밋 앞**. APP-563 이 **분석 워치독만** 지우고 `RequestMeetingAnalysisOnMeetingSettled` 로 계기를 바꿨다. `analysis_jobs` 표와 도메인은 살아 있다 | `e345775a` |
| ai `origin/dev` | `infrastructure/workers/` 에 워커 루프가 이미 둘(`live_dispatch` · `proposal_changes`) | `f4ab8e89` |
| web `origin/dev` = `origin/main` | — | `95d01d0` |

**pro-34 가 main 으로 가기 전에는 시작할 수 없다.** 이 프로젝트가 걷어낼 배선(AFTER_COMMIT 리스너 둘 · `analysisDispatchExecutor` · `callbackUrl`)이 pro-34 에서 방금 다시 쓰였고, main 위에서 고치면 같은 자리를 두 번 고친다.

## 왜 지금

같은 문장으로 적히는 일이 다섯이다 — **「server 가 ai 에게 무거운 일을 맡기고, 결과를 나중에 받아 저장한다.」** 회의 분석·개념 요약·확정 뒤 재점검·에이전트 채팅 턴·도구 승인 재개. 그런데 배선은 다섯 가지다.

| 기능 | 나가는 길 | 돌아오는 길 | 지금 무엇이 새나 |
|---|---|---|---|
| 회의 분석 · 요약 | 행 → POST + 본문에 `callbackUrl` | HTTP 콜백 | 전송 실패 시 WARN 한 줄. 30분 「분석 중」 뒤 실패 |
| 프로젝트 개념 요약 | 같은 모양 | HTTP 콜백 | **계기가 없다** — 부르는 곳이 테스트뿐 |
| 확정 뒤 재점검 · 관계 연결 | 없음 | 없음 | APP-569 가 지금 만드는 중 |
| 에이전트 채팅 턴 | POST (동기 202) | Valkey 스트림 → 1초 워치독 정산 | **스트림이 답의 정본.** TTL 600초 |
| 도구 승인 재개 | POST (동기) | 위와 같음 | 사람 대기가 서버 요청 안에 들어온다 |

배선이 다섯이니 **고칠 곳도 다섯 군데다.** 회의 분석에 아웃박스를 붙여도 개념 요약과 채팅은 그대로 남는다.

그리고 잃으면 안 되는 일이 **JVM 힙**에 쌓여 있다. `invitationEmailExecutor`(core 1 · max 2 · queue 100)와 `analysisDispatchExecutor`(core=max 2 · queue 100) 둘 다 기본 거부 정책이고, 재배포가 큐를 안 기다린다. 초대 메일 쪽 코드에는 `// ponytail: 재시도 없음 — 재초대가 복구 경로` 가 적혀 있다.

**회의 종료 → 요약 스물세 단계에서 신호가 사라질 수 있는 자리가 열일곱**이고, 그중 여덟은 자동으로 아무도 안 줍는다(종점이 「사람이 재요청」). 전수는 판정 근거 문서 02 장.

## 시나리오

회의가 끝나고 요약이 도는 중에 server 배포가 나간다. 지금은 분석 요청이 executor 큐와 함께 사라져 사용자가 「분석 중」을 30분 보다가 실패를 만나고 직접 재요청한다. 뒤에는 요청이 큐에 있으므로 새 인스턴스가 이어 받는다.

에이전트가 답하는 중에 사용자가 탭을 닫는다. 지금은 정산하는 손이 1초 워치독 하나뿐이고 그 워치독이 스레드 둘을 화자 분리 조립과 나눠 쓴다 — 조립이 스레드를 몇 분 물면 정산이 밀리고, 밀린 채 600초가 지나면 **답이 없어진다.** 뒤에는 ai 가 완성본을 큐로 보내므로 답이 DB 에 남는다.

## 흐름

```
server ──enqueue──> heymoa-ai-task.fifo ──> ai 워커
                                              │ 실행
server <──consume── heymoa-ai-result.fifo <──┘ 완성본 또는 s3ref

server ──enqueue──> heymoa-outbound ──> server 워커 (메일 발송)
```

본문에는 **식별자만** 싣는다(claim-check). 입력·자격 증명·전사 원문은 전부 행에 있고 받는 쪽이 스스로 읽는다 — 메시지에 실린 비밀은 DLQ 와 로그에 남는다. 예외는 `ai-result` 의 완성본 하나이고, 256KB 를 넘으면 S3 에 올리고 `s3ref` 만 싣는다.

## 하는 것

대상은 넷이다. **하나씩 나가고, 앞이 뒤를 막지 않는다.**

| 순 | 이슈 | 저장소 | 왜 이 순서인가 |
|---|---|---|---|
| **0** | 바닥 — 큐 4 + DLQ 4 · 태스크 롤 IAM · `spring-cloud-aws-starter-sqs` · `OutboxSource` 규약과 poller 하나 · 리스너 규약 · 전용 스레드 풀 · 통합 테스트 방식(**보류**) | server | 나머지 전부가 이것 위에 선다 |
| **1** | **멤버 초대 메일 발송** | server | 가장 작다. 외부 SaaS 하나 · ai 무관 · 실패해도 제품이 안 멈춘다. **배선을 증명하는 자리** |
| **2** | **화자 분리 — 조립 · 제출** | server | server 단독. 얻는 것이 내구성이 아니라 **즉시성과 스레드 풀 격리**다(아래) |
| **3** | **에이전트 채팅 완료 메시지** | server · ai | ai 는 「끝났다」를 보내기만 한다. **지금 제일 위험한 것**(답이 600초 스트림에만 있다)이 없어진다 |
| **4** | **회의 분석 · 요약** | server · ai | **ai 가 컨슈머가 된다.** 여기부터가 아키텍처 전환이고, `callbackUrl` · 인터널 콜백이 사라진다 |

**3 이 4 보다 앞이다** — 채팅 완료는 ai 가 메시지를 **보내기만** 하고, 회의 분석은 ai 가 **받아야** 한다. 공사 규모가 한 단계 다르다.

4 가 서면 같은 큐에 `kind` 만 더해서 따라오는 것들이 있다 — **프로젝트 개념 요약**(지금 계기가 없다) · **도구 승인 재개** · **확정 뒤 재점검·관계 연결**(APP-569 가 만드는 중). 이슈를 따로 세우되 4 의 배선을 그대로 쓴다.

### 1 · 멤버 초대 메일 — 토큰이 걸린다

`InvitationEmailListener` 가 `AFTER_COMMIT` 에서 `invitationEmailExecutor`(core 1 · max 2 · queue 100 · 기본 거부)로 넘긴다. 종료 시 10초 안에 못 비우면 버린다. 주석에 `// ponytail: 재시도 없음 — 가입자는 인앱 알림이 남고, 재초대가 복구 경로` 가 적혀 있다.

**claim-check 를 그대로 못 쓴다.** 메일 본문의 `acceptUrl` 에 **평문 토큰**이 실리는데 DB 에는 SHA-256 digest 만 남긴다. 아웃박스 행에 토큰을 넣으면 평문이 DB 에 남고, 큐에 실으면 DLQ 와 로그에 남는다.

→ **워커가 발송 직전에 토큰을 발급하고 digest 를 쓴다.** 큐에는 `{invitationId}` 만. 재시도하면 새 토큰이 나가고 앞 링크는 무효가 된다 — 마지막 메일만 유효한 것이 오히려 옳다.

### 2 · 화자 분리 — 큐가 주는 것은 내구성이 아니다

`diarization_jobs` 가 이미 lease(15분)로 죽은 서버의 잡을 줍는다. 큐를 얹어서 얻는 것은 둘이다.

- **즉시성** — 1분 폴링이 즉시가 된다
- **스레드 풀 격리** — 지금 조립(ffmpeg, 최대 20분)이 `taskScheduler` 2 스레드를 물어 keepalive(8초)를 굶기고, Soniox 상한(20초)에 걸려 **남의 회의 녹음을 끊는다.** SQS 리스너는 자기 컨테이너·자기 executor 에서 도니까 이 굶김이 사라진다

**ECS 서비스를 새로 만들지 않는다.** 조립을 프로세스 밖으로 빼는 것과 스레드 풀을 가르는 것은 다른 일이고, 여기서 필요한 것은 후자다.

메시지는 **kick 만**이다 — 워커가 집으면 lease 를 걸고 메시지를 지운 뒤 전용 executor 에서 실행한다. 실행 중 죽으면 lease 만료를 1분 poller 가 줍는다. 지금과 같은 복구 경로다. visibility 를 조립 길이(20분)에 맞추면 죽은 워커의 메시지가 그만큼 묶인다.

제출은 중복이 곧 **중복 과금**이라 `DedupId` 와 조건부 UPDATE 를 둘 다 건다. 「응답을 받았는데 `provider_job_id` 를 쓰기 전에 죽는다」는 자리는 **큐가 안 고친다** — 행이 고친다.

### 3 · 에이전트 채팅 완료 메시지

지금 답의 정본이 Valkey 스트림이다. TTL 600초 · `MAXLEN 20,000` · 정산하는 손은 1초 워치독 하나이고 그 워치독이 `taskScheduler` 2 스레드를 조립과 나눠 쓴다. 조립이 스레드를 몇 분 물면 정산이 밀리고, 밀린 채 600초가 지나면 **답이 없어진다.**

ai 가 턴을 끝낼 때 완성본을 `heymoa-ai-result` 로 보낸다. server 가 소비해 정산하면 **DB 가 정본이 되고**, 스트림은 순수 뷰로 내려간다 — TTL 과 MAXLEN 이 더는 데이터 위험이 아니다. 1초 워치독은 백스톱 1분으로 내린다.

### 4 · 회의 분석 · 요약

`analysisDispatchExecutor`(core=max 2 · queue 100 · 기본 거부)가 없어지고, 요청이 `heymoa-ai-task` 로 간다. ai 가 컨슈머가 된다 — `infrastructure/workers/` 에 워커 루프가 이미 둘 있어 낯선 모양은 아니다.

돌아오는 길도 큐다. 요청 본문의 `callbackUrl`, 인터널 콜백 엔드포인트, 그 엔드포인트를 지키던 신뢰 출처 목록과 인터널 토큰이 **함께 사라진다** — IAM 이 대신한다.

## 아웃박스 — 공통 표를 만들지 않는다

**이 저장소가 오늘 아침 배포에서 정확히 반대 방향으로 옮겼다.** `V45__publish_from_ledger.sql` 의 첫 줄이 「노트 토픽 발행 표시를 outbox 표에서 원장 run 행으로 옮긴다」이고 마지막 줄이 `DROP TABLE context_outbox_events` 다. 이유도 적혀 있다 — 「run 완료와 그 run 의 변경 행이 한 트랜잭션이라 발행 단위가 run 이고, 그래서 `proposal_changes` 에는 표시를 두지 않는다」.

**행 하나가 메시지 하나면 별도 표는 순수 중복이다.** SQS 쪽도 셋이 1:1 이다 — 초대 1건 = 메일 1통, 분석 요청 1건 = 메시지 1개, 채팅 턴 1개 = 결과 1개. 화자 분리만 1:N(조립 kick · 제출 kick)인데 그건 `stage` 가 이미 가른다.

### 책임은 셋으로 가른다 — 표가 셋이라는 뜻은 아니다

| | 무엇을 보장하나 | 어디에 |
|---|---|---|
| **발행** | SQS 까지 갔다 | 도메인 행의 **발행 표시 열** + **poller 하나** |
| **수신·실행** | 컨슈머가 받아서 끝냈다 | SQS visibility · `maxReceiveCount` · DLQ |
| **작업 상태** | 그 일이 어디까지 갔다 | 도메인 job 표 |

**job 이 메시지 전달 책임을 지지 않는다.** 예전 구조는 `job(PENDING)` → 스케줄러가 조회 → **직접 실행**이었다. 이제 job 은 상태만 들고 발행은 poller 가, 전달은 SQS 가, 실행은 컨슈머가 맡는다. 바뀌는 것은 **책임**이지 표 수가 아니다.

### 공통 표가 사는 유일한 이유, 그리고 그걸 더 싸게 사는 법

공통 아웃박스가 주는 것은 **poller 쿼리가 하나가 되는 것** 하나다. 대가는 행이 두 배 · 정리 잡 · `aggregate_id` 가 여러 표를 가리켜 FK 를 못 거는 것이다.

**쿼리 하나는 표가 아니라 코드로 산다.**

```kotlin
interface OutboxSource {
    val queue: QueueName
    fun pending(limit: Int): List<OutboxRecord>   // id · groupId · dedupId · body
    fun markPublished(ids: List<String>)
}
```

poller 는 `List<OutboxSource>` 를 주입받아 순회한다. 도메인이 늘면 **빈 하나**가 늘고 표도 정리 잡도 안 는다. **합칠 것은 표가 아니라 코드다.**

**되돌리는 조건**: 발행할 것에 대응하는 행이 없는 경우. 삭제 뒤 S3 정리가 그렇다 — 행을 지운 뒤라 표시를 둘 자리가 없다. 그때 A 부류용 표 하나를 만든다.

## job 표 — 유지하고 열 둘을 더한다

| 표 | 유지 | 더할 것 | 왜 |
|---|---|---|---|
| `workspace_invitations` | 상태 넷 그대로 | `email_queued_at` | **발송 여부를 적을 자리가 아예 없다.** `status` 는 초대의 생애(`PENDING`·`ACCEPTED`·`DECLINED`·`CANCELED`)지 메일의 생애가 아니다. 한 번 보내면 끝이라 **job 표는 안 만든다** |
| `diarization_jobs` | `stage` · `outcome` · lease · 산출물 전부 | `queued_at` · `publish_attempts` | 지금 `stage='READY'` 하나에 「발행 안 함」과 「발행했는데 워커가 아직 안 집음」이 뭉친다 |
| `analysis_jobs` | `status` 그대로 | `queued_at` · `publish_attempts` | 회의 분석의 job 표다. **APP-563 이 지운 것은 워치독뿐**이고 표와 도메인은 살아 있다 |
| `meeting_analysis_requests` · `project_analysis_requests` | 그대로 | 없음 | 요청·콜백 **원문 보관소**지 상태 표가 아니다. `run_id` · `callback_body` 가 파생 상태를 만든다 |
| `agent_chat_turns` | `status` · `updated_at`(마지막 진전 시각) 그대로 | 없음 | 큐가 나르는 것은 **결과**지 요청이 아니다. 워치독 주기만 1초 → 1분 |

**실행 재시도 횟수는 열로 두지 않는다.** SQS 가 `ApproximateReceiveCount` 로 세고 `maxReceiveCount` 3 에서 DLQ 로 보낸다. `publish_attempts` 는 **발행** 재시도이고, 둘을 한 열에 섞으면 「발행이 계속 실패하는 것」과 「일이 계속 실패하는 것」이 구별 안 된다.

## poller — 하나

발행 백스톱은 **`@Scheduled` 하나**다. 도메인이 넷이어도 스레드는 하나이고, 도메인이 늘어도 `OutboxSource` 빈만 는다.

| 노브 | 값 | 왜 그 값인가 |
|---|---|---|
| 정상 경로 | **커밋 직후 발행**(AFTER_COMMIT) | poller 를 기다리면 초대 메일이 분 단위로 늦는다 |
| 백스톱 주기 | **1분** | 즉시 경로가 있으니 자주 돌 이유가 없다. `TranscriptAnalysisPublishScheduler` 의 「5초 + 커밋 kick」과 같은 모양이고 주기만 다르다 |
| 유예 | **30초** | 즉시 경로와 겹치지 않게 `created_at < now - 30s` 만 집는다 |
| 배치 | **100** | 기존 발행 스위퍼와 같은 값 |
| 잠금 | `FOR UPDATE SKIP LOCKED` | advisory lock 하나면 한 인스턴스만 돌아 처리량이 반이 된다. 발행 순서는 `MessageGroupId` 가 잡는다 |
| 발행 실패 | `publish_attempts++` · 표시 안 함 → 다음 tick | **상한을 두지 않는다.** 멈추면 SQS 가 복구돼도 사람이 깨워야 한다. `publish_attempts >= 5` 면 경고 로그 + 메트릭 |
| 스레드 | **전용 풀** | `taskScheduler` 에 넣지 않는다 |

같은 `aggregate_id` 에 미발행 행이 둘 이상 쌓이면 `SKIP LOCKED` 가 순서를 뒤집을 수 있다. 그런 경우가 실제로 생기는지는 **미측정**이고, 생기면 `aggregate_id` 단위 advisory lock 이 답이다.

### 실행 백스톱은 도메인별로 남는다

컨슈머가 메시지를 짧게 물고 지운 뒤 죽으면 SQS 가 못 잡는다. 그 그물은 도메인이 각자 든다.

| 백스톱 | 대기 조건 | 지금 | 뒤 |
|---|---|---|---|
| 화자 분리 진행 | `stage='READY' OR (ASSEMBLING AND lease_expires_at < now)` | 1분 (`DiarizationScheduler`) | **그대로** |
| 화자 분리 회수 | `stage='SUBMITTED' AND submitted_at < now-10m` | 1분 (같은 클래스) | **그대로** |
| 채팅 정산 | `status='IN_PROGRESS'` | **1초** | **1분** — 정산 트리거가 큐로 오면 1초일 이유가 없다 |
| 분석 실행 | `status` 가 진행 중인데 진전이 없다 | **없다** — APP-563 이 워치독을 지웠다 | **새로 · 5분** |
| 노트 토픽 발행 | `published_at IS NULL` | 5초 + 커밋 kick | **그대로** — 이 프로젝트가 안 건드린다 |

### 스레드 풀을 가른다

`taskScheduler` 가 `poolSize = 2` 인데 `@Scheduled` 가 **일곱** 물려 있다. keepalive 는 8초마다 돌아야 하고 조립은 몇 분을 무는데 같은 두 스레드를 쓴다 — 그것이 Soniox 상한(20초)에 걸려 남의 회의 녹음을 끊었다. 위 표대로면 아홉이 된다.

- 지연에 민감한 것(keepalive)은 **전용 풀**로 뺀다
- 아웃박스 poller 도 **전용 풀**
- 나머지 백스톱은 공용 풀에 두고 `poolSize` 를 늘린다
- SQS 리스너는 스케줄러 풀을 **아예 안 쓴다** — 자기 컨테이너·자기 executor 다

**큐를 넣지 않아도 고쳐야 하는 자리이고, 큐를 넣으면 반드시 같이 해야 하는 자리다.**

## 큐 규격 — 종류 · DLQ · 옵션

### 큐 넷

| 큐 | 종류 | 싣는 것 | GroupId | DedupId | visibility |
|---|---|---|---|---|---|
| `heymoa-ai-task.fifo` | **FIFO** | 분석 · 요약 · 채팅 턴 · 승인 재개 · 개념 요약 — `{ kind, requestId }` | `noteId` · `projectId` · `chatId` | `requestId` | 5분 |
| `heymoa-ai-result.fifo` | **FIFO** | 위의 결과 — `{ kind, requestId, 결과 \| s3ref }` | 같은 값 | `requestId` | 30초 |
| `heymoa-media.fifo` | **FIFO** | 조립 kick · 제출 kick — `{ kind, jobId }` | `noteId` | `jobId:stage` | 2분 |
| `heymoa-outbound` | Standard | 초대 메일 — `{ kind, id }` | — | — | 2분 |

이름에 환경 접두어를 붙이지 않는다 — ECS 서비스가 `heymoa-server` · `heymoa-ai` 로 이미 그 관례다.

### 왜 그 종류인가

| | 이유 |
|---|---|
| `ai-task` · `ai-result` 가 FIFO | 같은 노트·대화에 대한 일이 **동시에 두 개 돌면 안 된다.** 지금 `pg_advisory_lock` 이 스레드를 잠가서 하는 일을 `MessageGroupId` 가 잠그지 않고 한다 |
| `media` 가 FIFO | 같은 노트를 두 번 조립하면 **과금이 두 배**고 먼저 보낸 잡의 결과를 영영 못 받는다. GroupId 가 동시 실행을, DedupId 가 5분 창을 막는다 |
| `outbound` 가 Standard | 초대 메일은 순서도 그룹도 필요 없다. **싸고 처리량 제한이 없다** |
| 넷으로 가른 이유 | 성격이 섞이면 **몇 분짜리 조립·LLM 뒤에 메일이 줄을 선다.** 이미 코드가 같은 이유로 executor 를 갈라 놨다 |

### DLQ 넷

| 본 큐 | DLQ | 제약 |
|---|---|---|
| `heymoa-ai-task.fifo` | `heymoa-ai-task-dlq.fifo` | **FIFO 큐의 DLQ 는 FIFO 여야 한다** — 이름이 `.fifo` 로 끝나지 않으면 `RedrivePolicy` 를 못 건다 |
| `heymoa-ai-result.fifo` | `heymoa-ai-result-dlq.fifo` | 〃 |
| `heymoa-media.fifo` | `heymoa-media-dlq.fifo` | 〃 |
| `heymoa-outbound` | `heymoa-outbound-dlq` | Standard 는 Standard DLQ |

- **만드는 순서**: DLQ 를 먼저 만들고 그 ARN 을 본 큐의 `RedrivePolicy` 에 넣는다
- **알람**: DLQ 의 `ApproximateNumberOfMessagesVisible >= 1`. 「나중에 보자」가 아니라 「지금 봐라」다
- **재처리**: DLQ redrive(`StartMessageMoveTask`). 원문이 아니라 식별자만 실려 있으므로 재처리해도 **행이 정본**이다
- **보존**: 14일 (SQS 최댓값). 주말을 두 번 넘긴다

### 옵션

| 노브 | 값 | 왜 그 값인가 |
|---|---|---|
| 롱 폴링 (`ReceiveMessageWaitTimeSeconds`) | **20초** | SQS 최댓값. 빈 수신 과금을 최소로 누른다 |
| 배치 수신 | **1** | 메시지 하나가 일 하나다. 10개를 받아 놓고 하나에서 죽으면 나머지 아홉이 visibility 만료를 기다린다 |
| `maxReceiveCount` | **3** | 일시 장애는 2회 안에 회복된다. 3회면 사람이 볼 문제다 |
| 메시지 보존 (본 큐) | **4일** (기본) | 백스톱이 5분 안에 다시 넣는다. 길게 잡을 이유가 없다 |
| `ContentBasedDeduplication` | **끈다** | 본문이 `{kind, requestId}` 라 같은 일의 재요청과 진짜 중복을 본문으로 못 가른다. **DedupId 를 명시**한다 |
| `FifoThroughputLimit` | **`perQueue`** (기본) | `perMessageGroupId` 는 고처리량용이고 이 규모에 필요 없다 |
| 서버측 암호화 | **SSE-SQS** (기본) | KMS 키를 소유할 이유가 없다. 어차피 본문에 비밀을 안 싣는다 |
| 리스너 규약 | 받자마자 전용 executor 로 넘기고 즉시 반환 | 리스너 스레드에서 무거운 일을 하면 visibility 가 만료되며 같은 일이 두 번 돈다 |
| 멱등 | **큐가 아니라 행이 보장한다** | FIFO `DedupId` 는 5분 창이고 Standard 는 중복이 정상이다. 받는 쪽은 항상 조건부 UPDATE 를 통과한다 — 이 코드베이스는 이미 그렇게 돼 있다 |
| 메시지 본문 | **식별자만**(claim-check). 자격 증명 금지 | 메시지에 실린 비밀은 DLQ 14일과 로그에 남는다. 예외는 `ai-result` 의 완성본 하나이고 256KB 를 넘으면 S3 |

## 통합 테스트 — **보류**

> 🟡 **정하지 않았다.** 아래는 후보 비교까지다. 첫 이슈를 쓸 때 결정한다.

후보는 ElasticMQ 를 `GenericContainer` 로 띄우는 쪽이다. LocalStack 이 아닌 이유는 — 그쪽의 강점은 S3·SES 까지 한 번에 되는 것인데 이 저장소는 둘 다 테스트 더블로 가리고 있어(`RecordingInvitationEmailSender` · S3 스텁) 남는 요구가 SQS 하나다. 이미지가 수십 MB 대 수백 MB 이고 기동이 1~2초 대 십수 초다.

Testcontainers 모듈이 없는 것이 오히려 맞다 — **`ValkeyContainerInitializer` 가 정확히 같은 방식**이라 새 의존성이 0 이다. initializer 는 `AbstractIntegrationTest` 의 `initializers` 에 넣는다. 개별 검사에서 `@Import` 하면 컨텍스트 캐시 키가 갈라져 컨텍스트가 한 벌씩 더 뜬다 — 그 파일 주석에 실측이 적혀 있다.

이 길로 가면 컨테이너는 **항상 뜬다.** 스위트가 시작할 때 하나 떠서 전 통합 검사가 공유한다 — Postgres·Valkey 와 같다. 목으로 대신하지 않는다. 값은 스위트 기동 +1~2초다.

### 큐 위에서만 확인되는 검사 셋 — 이건 꼭 쓴다

| 무엇을 보나 | 목으로 되나 |
|---|---|
| FIFO `MessageGroupId` 가 같은 그룹을 **직렬화**하나 | **안 된다** |
| visibility 만료 뒤 **재배달**되나 | **안 된다** |
| `maxReceiveCount` 3 뒤 **DLQ** 로 가나 | **안 된다** |

**값만 흉내 내고 재배달·직렬화를 지우면 큐를 산 이유가 검사에서 사라진다.**

나머지는 원래 Spring 컨텍스트를 안 띄우는 단위 검사라 컨테이너와 무관하다 — 아웃박스 행이 비즈니스 커밋과 같은 트랜잭션에 생기나(Postgres 만), poller 가 `published_at` 을 찍나(발행 포트를 더블로), 컨슈머 핸들러가 조건부 UPDATE 를 통과하나(핸들러 직접 호출).

### 손이 가는 자리 넷

| | |
|---|---|
| 큐 생성 | 리스너는 큐가 없으면 못 뜬다. 컨테이너 `init` 에서 SDK 로 만든다 — **DLQ 를 먼저** 만들고 그 ARN 을 `RedrivePolicy` 에 넣어 본 큐를 만든다 |
| 검사 사이 격리 | `PostgresDataCleanupExtension` 옆에 purge 확장 하나. 실제 SQS 의 `PurgeQueue` 60초 제한이 ElasticMQ 엔 없다 |
| 비동기 | 리스너가 컨텍스트와 함께 뜨므로 검사가 비동기가 된다. Awaitility 는 `spring-boot-starter-test` 로 이미 들어와 있고 쓰고 있다 |
| visibility 검사 | 5분 만료를 기다릴 수 없다. `visibility=2s` 짜리 전용 큐를 하나 더 만들어 재배달만 본다 |

### ElasticMQ 가 못 보는 것

- **IAM 을 안 본다.** 권한 오류는 검사가 못 잡는다 (LocalStack 무료판도 같다). 스테이징 배포가 그 자리다
- **`DedupId` 5분 창**은 검사에서 못 기다린다 — **미확인**으로 남긴다
- **Extended Client(S3 claim-check)** 는 S3 가 없어 여기서 못 돈다. 기존 S3 더블과 붙여 따로 본다

## 안 하는 것

### 큐가 아닌 것 — 판정이 끝났다

| 뺀 것 | 왜 |
|---|---|
| **DB 큐를 큐로 대체하기** | `diarization_jobs` · `transcript_analysis_runs` · `agent_chat_turns` 는 **상태 머신이지 작업 목록이 아니다.** 큐는 그 위에 얹는 kick 이고 테이블은 백스톱으로 남는다 |
| 노트 토픽 팬아웃 | SQS 는 분배지 팬아웃이 아니다. Pub/Sub 그대로 |
| 토큰 델타 스트리밍 | 초당 수십 개 연속 데이터. Valkey 스트림 그대로 — 단계 3 뒤에는 **순수 뷰**가 되어 잃어도 된다 |
| 채팅 중지 | **실행 중인 그 프로세스**에 닿아야 한다. 큐에 넣으면 노는 워커가 받는다. `heymoa:turn:{turnId}:cancel` 키 그대로 |
| 회의 결과 확정 | 원자성이 요구사항이다 |
| 실시간 맥락 분석 배정 | 주기 배치가 본질이고 지연 예산이 초 단위다 |

### 이번에 안 하는 것

| 뺀 것 | 왜 · 언제 |
|---|---|
| **조립을 별도 ECS 서비스로 빼기** | 여기서 필요한 것은 프로세스 분리가 아니라 **스레드 풀 격리**다. 서비스를 늘리면 배포·비용·관측이 같이 는다. CPU 경합이 실제로 재어지면 그때 |
| 삭제 뒤 S3 음성 정리 | 지금 **아예 안 하는 기능**이다 — 행만 지우고 객체는 수명주기에 미뤄 뒀다. 기능이 생길 때 `heymoa-outbound` 에 얹는다 |
| 푸시 · 메일 알림 | 기능이 없다. 인앱 알림은 DB 쓰기뿐이라 큐가 아니다 |
| 큐 깊이로 오토스케일링 | 배압을 **관측**하는 것까지가 이번. 태스크 수를 움직이는 것은 이중화 과제 쪽이다 |
| 백스톱 제거 | **지우지 않는다.** 큐가 사는 것은 「즉시」이지 「확실히」가 아니다. 유실되지 않는다는 가정은 배포·권한·리전 장애 앞에서 깨진다 |
| web 변경 | 공개 REST 가 안 바뀐다. 분석 흐름 상태 화면(APP-464)은 이 프로젝트 밖이다 |

### 사지 않는 것 — 다시 꺼내지 않는다

| 후보 | 기각 이유 |
|---|---|
| CDC (Debezium · DMS) | `rds.logical_replication` 이 정적 파라미터라 재부팅이 필요하고, 컨슈머가 멈춰 replication slot 이 안 밀리면 WAL 이 쌓여 **RDS 가 선다.** 큐 하나 아끼려고 DB 를 세울 위험을 산다 |
| LISTEN / NOTIFY | 내구성이 없다(구독자가 없으면 사라진다) · 페이로드 8,000바이트 · 인스턴스마다 전용 커넥션 상시 점유. 백스톱이 어차피 필요하다 |
| Kafka · MSK | 보존·재생·파티션 순서가 필요한 규모가 아니다. 교차점이 초당 30 메시지인데 예상은 그 1/80 지점이다 |
| Amazon MQ | 브로커 인스턴스를 소유하게 된다. 이중화하면 지금 인프라 전체보다 비싸진다 |
| 잡 페이로드를 메시지에 싣기 | 256KB 상한 · DLQ 에 남는 원문 · 재시도 때 낡은 입력. **행이 정본**이면 셋 다 없다 |
| job 테이블을 `jobs(kind, subject_id, stage, …)` 하나로 합치기 | `kind` 마다 stage 집합·외부 식별자·산출물이 달라 CHECK·FK·partial index 를 못 건다. DB 가 지켜 주던 것이 전부 앱 코드로 내려간다 |
| **공통 아웃박스 표** | 이 저장소가 `V45__publish_from_ledger.sql` 에서 정확히 그것을 걷어냈다 — 「발행 표시를 outbox 표에서 원장 run 행으로」 + `DROP TABLE context_outbox_events`. 행이 두 배가 되고 정리 잡이 생기고 FK 를 못 건다. 얻는 것(쿼리 하나)은 `OutboxSource` 인터페이스로 더 싸게 산다 |
| ai 쪽에 발행 표시를 두기 | 채팅 완료는 ai 가 발행자인데 Python·LangGraph 에 그 장치를 세울 값이 없다. server 의 백스톱 워치독이 그물이고 이미 있다 |

## 비용

**큐 4 + DLQ 4 · 월 약 $0.02.** 과금 단위는 API 요청이고, 큐가 비어 있어도 나가는 **빈 수신**이 고정비다.

| 항목 | 계산 | 월 요청 |
|---|---|---|
| 빈 수신 — server | 큐 3 × 태스크 2 × 3회/분 | 777,600 |
| 빈 수신 — ai | 큐 1 × 태스크 2 × 3회/분 | 259,200 |
| 실제 메시지 | 건당 send+receive+delete 3요청 | **미측정** |
| 합 | | **1,036,800** |

무료 구간이 월 100만이라 **3.7만 건 초과**, FIFO $0.5/M 기준 **월 $0.02** 다. 큐를 셋으로 줄이면 무료 안(78만)이지만, 초대 메일과 조립을 한 큐에 섞으면 **몇 분짜리 조립 뒤에 메일이 줄을 선다** — 이미 코드가 같은 이유로 executor 를 갈라 놨다. $0.02 로 살 수 있는 격리다.

실제 메시지 건수는 **미측정**이다(회의·채팅 볼륨을 안 쟀다). AWS ap-northeast-2 공개 요금표 정가 기준 — Cost Explorer·Pricing API 는 SCP 로 막혀 있다.

## 다 됐다고 판단하는 기준

| 기준 | 어떻게 확인하나 |
|---|---|
| 초대 메일이 **재배포를 견딘다** | 발송 직전에 태스크를 내리고, 새 태스크가 그 메일을 보낸다 |
| 답이 흐르는 중 탭을 닫고 **10분 뒤** 돌아와도 답이 있다 | 스트림 TTL(600초) 밖. 지금은 없어진다 |
| 회의 분석 요청이 **재배포를 견딘다** | 요청 직후 server 재시작 → 새 인스턴스가 이어 받는다 |
| ai 태스크가 도중에 죽어도 **같은 일이 다시 돈다** | visibility 만료 → 재배달. 3회 실패면 DLQ |
| `callbackUrl` 을 쓰는 코드가 **0** | grep. 인터널 콜백 엔드포인트도 같이 |
| `analysisDispatchExecutor` · `invitationEmailExecutor` 가 **없다** | grep |
| 같은 초대 메일이 **두 번 안 나간다** | 아웃박스 행의 `published_at` 조건부 UPDATE |
| 조립이 몇 분 돌아도 **keepalive 가 안 굶는다** | 조립 중 `transcription.soniox.keepalive` 로그 간격. 지금은 8초를 넘긴다 |
| 같은 요청이 **두 번 과금되지 않는다** | 조건부 UPDATE 가 두 번째를 떨군다 |
| 큐가 죽어도 **앱이 뜬다** | 큐 권한을 뺀 채 기동. 헬스는 살고 해당 기능만 실패 |
| 백스톱이 **살아 있다** | 큐 발행을 막아도 5분 안에 행이 처리된다 |

## 안 잰 것

- 회의·채팅의 실제 메시지 건수. 위 비용 계산의 「실제 메시지」 칸
- 큐를 거치며 늘어나는 지연. 지금 HTTP 직접 호출 대비
- ai 워커의 동시 처리량과 `MessageGroupId` 당 직렬화가 만드는 대기

## 이슈

아직 없다. 위 「하는 것」의 0~4 를 각각 이슈로 만들고, 4 가 서면 개념 요약 · 승인 재개 · 확정 뒤 재점검을 뒤에 붙인다.

**첫 이슈는 1(멤버 초대 메일)이다.** 0 의 바닥 중 초대 메일에 필요한 만큼(큐 하나 · DLQ 하나 · IAM · 발행 규약 · 리스너 규약 · `outbox_messages` · LocalStack)을 같이 세운다 — 쓰지 않을 큐를 미리 만들지 않는다.
