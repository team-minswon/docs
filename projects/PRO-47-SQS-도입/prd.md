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
| server `origin/pro-34/회의-결과-확정과-프로젝트-연결` | main 보다 **6 커밋 앞**. APP-563 이 잡 테이블·워치독·디스패처를 지우고 `RequestMeetingAnalysisOnMeetingSettled` 로 계기를 바꿨다 | `e345775a` |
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
| **0** | 바닥 — 큐 4 + DLQ 4 · 태스크 롤 IAM · `spring-cloud-aws-starter-sqs` · 발행 규약 · 리스너 규약 · 전용 스레드 풀 · 통합테스트용 SQS 컨테이너 | server | 나머지 전부가 이것 위에 선다 |
| **1** | **멤버 초대 메일 발송** | server | 가장 작다. 외부 SaaS 하나 · ai 무관 · 실패해도 제품이 안 멈춘다. **배선을 증명하는 자리** |
| **2** | **화자 분리 — 조립 · 제출** | server | server 단독. 얻는 것이 내구성이 아니라 **즉시성과 스레드 풀 격리**다(아래) |
| **3** | **에이전트 채팅 완료 메시지** | server · ai | ai 는 「끝났다」를 보내기만 한다. **지금 제일 위험한 것**(답이 600초 스트림에만 있다)이 없어진다 |
| **4** | **회의 분석 · 요약** | server · ai | **ai 가 컨슈머가 된다.** 여기부터가 아키텍처 전환이고, `callbackUrl` · 인터널 콜백이 사라진다 |

3 과 4 를 사용자 나열과 뒤집었다 — 채팅 완료는 ai 가 메시지를 **보내기만** 하고, 회의 분석은 ai 가 **받아야** 한다. 공사 규모가 한 단계 다르다.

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

## 아웃박스와 job — 책임을 셋으로 가른다

지금 배선을 지우고 **처음부터 짠다고 놓고** 판정했다.

| | 무엇을 보장하나 | 어디에 |
|---|---|---|
| **아웃박스** | SQS 까지 **발행**됐다 | `outbox_messages` 한 테이블 |
| **SQS** | 컨슈머가 **받아서 끝냈다** | visibility timeout · `maxReceiveCount` · DLQ |
| **job** | 그 일이 **어디까지 갔다** | 도메인별 테이블 |

**job 이 메시지 전달 책임을 지지 않는다.** 예전 구조는 `job(PENDING)` → 스케줄러가 조회 → 직접 실행이었다. 이제 job 은 작업 상태만 들고, 발행은 아웃박스가, 전달은 SQS 가 맡는다.

```text
회의 종료
  ↓  같은 트랜잭션
analysis_run 생성 (status=PENDING)  +  outbox_messages 생성 (MEETING_SUMMARY_REQUESTED, aggregate_id=runId)
  ↓
아웃박스 poller → SQS 발행 → published_at 찍음
  ↓
컨슈머 수신 → status=RUNNING → 처리 → SUCCEEDED / FAILED
```

### job 이 필요한 것과 아닌 것

| 대상 | job | 왜 |
|---|---|---|
| **초대 메일** | **없다** | 한 번 보내면 끝난다. 상태를 보여 줄 화면도 재처리할 중간 산출물도 없다 |
| 화자 분리 | **있다** | 업체가 24시간 뒤 webhook 으로 돌아오고, 20분짜리 조립 산출물을 들어야 재시도가 싸고, 사용자가 진행을 조회한다 |
| 회의 분석 | **있다** | ai 왕복. 대기 중 / 처리 중 / 완료 / 실패를 화면이 읽는다 |
| 채팅 턴 | **있다** | ai 왕복 + 사람 승인 대기 |

### 아웃박스는 하나, job 은 도메인별

아웃박스는 **전역 테이블 하나**다. `MEMBER_INVITED` · `MEETING_SUMMARY_REQUESTED` · `DIARIZATION_REQUESTED` 가 같은 테이블에 `event_type` 만 다르게 들어간다. 그래야 **poller 도 하나**다 — 지금 `taskScheduler` 가 `poolSize = 2` 인데 `@Scheduled` 가 일곱 물려 사고를 냈다(아래 「스레드 풀을 가른다」). poller 를 안 늘리는 것 자체가 값이다.

job 은 **합치지 않는다.** `kind` 마다 stage 집합·외부 식별자·산출물이 달라, 합치면 CHECK·FK·partial index 로 DB 가 지켜 주던 것이 전부 앱 코드로 내려간다. **합칠 것은 테이블이 아니라 코드다** — lease 획득·갱신, 조건부 UPDATE, 컨슈머 골격.

```text
outbox_messages                          diarization_jobs
  id                                       stage · outcome
  event_type                               merged_s3_key · merged_samples · merged_resampled
  aggregate_id   ← MessageGroupId 로 쓴다  provider_job_id · submitted_at
  payload        ← 식별자만, 비밀 금지     lease_owner · lease_expires_at · failure_reason
  created_at
  published_at   ← NULL 이 「미발행」     analysis_runs · agent_chat_turns
  attempts                                 status · attempt_count · error · 시각 셋
```

`CREATE INDEX ... ON outbox_messages (created_at) WHERE published_at IS NULL` — poller 가 타는 자리다.

### 이 구조에서 놓치기 쉬운 것 넷

| | |
|---|---|
| **아웃박스는 server 쪽 발행에만 둔다** | 채팅 완료는 **ai 가 발행자**다. Python·LangGraph 쪽에 아웃박스를 세울 값이 없고, 거기는 server 의 백스톱 워치독이 그물이다 — 이미 있다 |
| **lease 는 그대로 남는다** | 아웃박스는 「발행」을 보장하지 「실행 중 사망」을 못 잡는다. 조립처럼 워커가 메시지를 지우고 20분을 도는 경우엔 SQS 도 못 잡는다. `lease_expires_at` 이 그 그물이고 아웃박스가 대체하지 않는다 |
| **`attempts` 는 두 개다** | 아웃박스의 것은 **발행** 재시도, job 의 `attempt_count` 는 **실행** 재시도. 섞으면 「발행이 계속 실패하는 것」과 「일이 계속 실패하는 것」을 못 가른다 |
| **정리 잡이 필요하다** | `published_at IS NOT NULL AND created_at < now - 30d` 삭제. job 행은 어차피 남기니 없던 문제다 |

`payload` 에는 **식별자만** 넣는다. 초대 메일의 평문 토큰은 여기 들어가면 안 된다 — 워커가 발송 직전에 발급한다(위 「1 · 멤버 초대 메일」). `destination` 같은 열은 두지 않는다. `event_type` → 큐 매핑은 코드에 있고, 같은 이벤트를 다른 큐로 보낼 일이 없다.

**관측은 `published_at IS NULL` 하나로 정확해진다.** job 상태만 훑으면 「발행이 실패한 것」과 「컨슈머가 밀린 것」이 한 상태에 뭉치는데, 아웃박스는 그 둘을 가른다.

## poller 와 스케줄러 풀

그물이 둘로 갈린다. **발행 백스톱은 아웃박스 poller 하나**가 전부 맡고, **실행 백스톱**은 도메인마다 자기 것이다 — 컨슈머가 메시지를 짧게 물고 지운 뒤 죽는 경우는 SQS 의 visibility 가 못 잡는다.

**새로 만들 것은 둘뿐이다.**

| poller | 대기 조건 | 지금 | 뒤 | 왜 |
|---|---|---|---|---|
| 화자 분리 진행 | `stage='READY' OR (ASSEMBLING AND lease_expires_at < now)` | 1분 (`DiarizationScheduler`) | **그대로** | 큐가 즉시성을 주고 이건 백스톱으로 남는다 |
| 화자 분리 회수 | `stage='SUBMITTED' AND submitted_at < now-10m` | 1분 (같은 클래스) | **그대로** | 큐가 아니라 타임아웃 스캔이다 |
| 채팅 정산 | `status='IN_PROGRESS'` | **1초** | **1분** | 정산 트리거가 큐로 오면 1초일 이유가 없다 |
| 분석 실행 백스톱 | `status='RUNNING' AND started_at < now-Xm` | **없다** — APP-563 이 지웠다 | **새로 · 5분** | 컨슈머가 ai 에 넘기고 메시지를 지운 뒤 결과가 안 오는 경우. SQS 는 이미 못 잡는다 |
| **아웃박스 발행** | `outbox_messages.published_at IS NULL` | **없다** | **새로 · 5분** | **발행 백스톱은 이 하나뿐이다.** 도메인이 늘어도 poller 는 안 는다 |
| 노트 토픽 발행 | `published_at IS NULL` | 5초 + 커밋 kick | **그대로** | 이 프로젝트가 안 건드린다 |

### 스레드 풀을 가른다

`taskScheduler` 가 `poolSize = 2` 인데 `@Scheduled` 가 **일곱** 물려 있다. keepalive 는 8초마다 돌아야 하고 조립은 몇 분을 무는데 같은 두 스레드를 쓴다 — 그것이 Soniox 상한(20초)에 걸려 남의 회의 녹음을 끊었다. 위 표대로면 아홉이 된다.

- 지연에 민감한 것(keepalive)은 **전용 풀**로 뺀다
- 백스톱들은 공용 풀에 두고 `poolSize` 를 늘린다
- SQS 리스너는 스케줄러 풀을 **아예 안 쓴다** — 자기 컨테이너·자기 executor 다

**큐를 넣지 않아도 고쳐야 하는 자리이고, 큐를 넣으면 반드시 같이 해야 하는 자리다.**

## 큐 규격

| 큐 | 종류 | 싣는 것 | GroupId | visibility | DLQ |
|---|---|---|---|---|---|
| `heymoa-ai-task.fifo` | **FIFO** | 분석 · 요약 · 채팅 턴 · 승인 재개 · 개념 요약 — `{ kind, requestId }` | `noteId` · `projectId` · `chatId` | 5분 | ✅ |
| `heymoa-ai-result.fifo` | **FIFO** | 위의 결과 — `{ kind, requestId, 결과 \| s3ref }` | 같은 값 | 30초 | ✅ |
| `heymoa-media.fifo` | **FIFO** | 조립 kick · 제출 kick — `{ kind, jobId }` | `noteId` | 2분 | ✅ |
| `heymoa-outbound` | Standard | 초대 메일 — `{ kind, id }` | — | 2분 | ✅ |

### 종류를 가르는 기준

| | FIFO 를 고른 이유 |
|---|---|
| `ai-task` · `ai-result` | 같은 노트·대화에 대한 일이 **동시에 두 개 돌면 안 된다.** 지금은 `pg_advisory_lock` 이 스레드를 잠가서 하는 일을 `MessageGroupId` 가 잠그지 않고 한다 |
| `media` | 같은 노트를 두 번 조립하면 **과금이 두 배**고 먼저 보낸 잡의 결과를 영영 못 받는다. `DedupId` 가 5분 창을 막고 GroupId 가 동시 실행을 막는다 |
| `outbound` | 초대 메일은 순서도 그룹도 필요 없다. **Standard 가 싸고 처리량 제한이 없다** |

### 옵션

| 노브 | 값 | 왜 그 값인가 |
|---|---|---|
| 롱 폴링 | **20초** | SQS 최댓값. 빈 수신 과금을 최소로 누른다 |
| 배치 수신 | **1** | 메시지 하나가 일 하나다. 10개를 받아 놓고 하나에서 죽으면 나머지 아홉이 visibility 만료를 기다린다 |
| `maxReceiveCount` | **3** | 일시 장애는 2회 안에 회복된다. 3회면 사람이 볼 문제다 |
| DLQ 보존 | **14일** | SQS 최댓값. 주말을 두 번 넘긴다 |
| DLQ 알람 | **1건이라도 들어오면** | DLQ 는 「나중에 보자」가 아니라 「지금 봐라」다 |
| 아웃박스 배치 | **100** | 기존 발행 스위퍼와 같은 값. 밀리면 로그에서 눈에 띈다 |
| 발행 위치 | 잃어도 되면 **AFTER_COMMIT**, 잃으면 안 되면 **아웃박스 행 → poller** | 트랜잭션 안에서 보내는 선택지는 없다. 행이 정본이면 큐 발행이 실패해도 백스톱이 줍는다 |
| 멱등 | **큐가 아니라 행이 보장한다** | FIFO `DedupId` 는 5분 창이고 Standard 는 중복이 정상이다. 받는 쪽은 항상 조건부 UPDATE 를 통과한다 — 이 코드베이스는 이미 그렇게 돼 있다 |
| 리스너 규약 | 받자마자 전용 executor 로 넘기고 즉시 반환 | 리스너 스레드에서 무거운 일을 하면 visibility 가 만료되며 같은 일이 두 번 돈다 |
| 메시지 본문 | **식별자만**(claim-check). 자격 증명 금지 | 메시지에 실린 비밀은 DLQ 14일과 로그에 남는다. 예외는 `ai-result` 의 완성본 하나이고 256KB 를 넘으면 S3 |

## 통합 테스트

**ElasticMQ 를 `GenericContainer` 로 띄운다.** LocalStack 이 아니다 — 그쪽의 강점은 S3·SES 까지 한 번에 되는 것인데 이 저장소는 둘 다 테스트 더블로 가리고 있어(`RecordingInvitationEmailSender` · S3 스텁) 남는 요구가 SQS 하나다. 이미지가 수십 MB 대 수백 MB 이고 기동이 1~2초 대 십수 초다.

Testcontainers 모듈이 없는 것이 오히려 맞다 — **`ValkeyContainerInitializer` 가 정확히 같은 방식**이라 새 의존성이 0 이다. initializer 는 `AbstractIntegrationTest` 의 `initializers` 에 넣는다. 개별 검사에서 `@Import` 하면 컨텍스트 캐시 키가 갈라져 컨텍스트가 한 벌씩 더 뜬다 — 그 파일 주석에 실측이 적혀 있다.

컨테이너는 **항상 뜬다.** 스위트가 시작할 때 하나 떠서 전 통합 검사가 공유한다 — Postgres·Valkey 와 같다. 켜고 끄는 선택지가 아니고 **목으로 대신하지 않는다.** 값은 스위트 기동 +1~2초다.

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
| ai 쪽에도 아웃박스를 두기 | 채팅 완료는 ai 가 발행자인데 Python·LangGraph 에 아웃박스를 세울 값이 없다. server 의 백스톱 워치독이 그물이고 이미 있다 |
| LocalStack | 통합 테스트에 S3·SES 가 필요 없다 — 둘 다 이미 테스트 더블로 가린다. 이미지가 열 배 무겁고 기동이 열 배 느리다 |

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
