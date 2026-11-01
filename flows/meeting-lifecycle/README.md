# 회의 처리 흐름

갱신: 2026-11-01 · 기준 코드: server `fix/recording-lifecycle`(`7300fe88e`) · web `fix/recording-lifecycle`(`9b064a0e`) — 둘 다 `dev` 병합 전

회의 한 건은 녹음 세션 여러 개(시작·일시정지·재개)를 거쳐 종료되고, 종료 뒤에는 화자 분리와 회의 뒤 분석이 따로 돌아
검토·확정으로 끝난다. 이 문서는 **각 상태를 누가 바꾸고 화면이 무엇을 근거로 보여 주는지**를 적는다. 단계를 실행하는
프로세스는 [시스템 아키텍처](../../architecture/system-architecture/), 필드·이벤트 모양은 [통신 계약](../../contracts/README.md)이 정본이다.

## 상태는 네 층이다

| 층 | 값 | 저장 | 누가 바꾸나 |
|---|---|---|---|
| 회의 `meetingStatus` | `NOT_STARTED` · `IN_PROGRESS` · `PAUSED` · `ENDED` | 노트 행 | server. 녹음 세션을 만들면 `IN_PROGRESS`, 세션이 닫히는 모든 길(정상 일시정지·끊김·만료)이 `PAUSED`, 사람의 종료나 일시정지 회의 자동 종료가 `ENDED` |
| 녹음 세션 | `READY` · `ACTIVE` · `COMPLETED` · `INTERRUPTED` | 세션 행. 노트당 열린(`READY`·`ACTIVE`) 세션 하나 | server. REST 생성 = `READY`(만료 1분), STOMP `connect` 부착 = `ACTIVE`, `stop` 완료 = `COMPLETED`, 그 밖에 닫힘 = `INTERRUPTED`(사유: `READY_TIMEOUT`·`HEARTBEAT_TIMEOUT`·`MEETING_ENDED` 등) |
| 화자 분리 잡 | `READY` → `ASSEMBLING` → `SUBMITTING` → `SUBMITTED` → 결과(`SUCCEEDED`·`FAILED`) | 잡 행 | server. 종료 커밋과 같은 트랜잭션에서 잡을 만들고, server 가 조각을 합본으로 조립(ffmpeg)해 pyannote 에 내고 webhook 으로 결과를 받는다 |
| 분석 흐름 `status` | `NOT_APPLICABLE` · `DIARIZING` · `NOT_REQUESTED` · `ANALYZING` · `ANALYSIS_FAILED` · `REVIEWABLE` · `CONFIRMED` + `retryable` | **저장하지 않는다.** 조회 때 계산 | server 의 판정 사다리(아래). web 은 `GET /v1/notes/{noteId}/analyses/flow` 를 그대로 그린다 |

종료된 회의를 다시 `IN_PROGRESS` 로 되돌리는 전이는 없다. 녹음을 이어 가려면 종료 전에 새 세션을 만든다.

```mermaid
stateDiagram-v2
    direction LR
    [*] --> NOT_STARTED: 노트 생성
    NOT_STARTED --> IN_PROGRESS: 녹음 세션 생성(READY)
    PAUSED --> IN_PROGRESS: 재개 = 새 세션 생성
    IN_PROGRESS --> PAUSED: 세션이 닫힘<br/>stop 완료 · 끊김 60초 · READY 만료
    PAUSED --> ENDED: 사람이 종료 · 일시정지 회의 자동 종료
    IN_PROGRESS --> ENDED: 열린 세션이 녹음 중이 아닐 때만 종료
    ENDED --> [*]
```

## 회의 중 — 녹음 세션 하나가 일시정지 한 번까지다

**시작·재개.** 둘 다 같은 동작이다.

1. **마이크 확보.** web 이 먼저 `getUserMedia` 로 마이크 스트림을 얻는다(단계 `requesting-permission`, 시한 없음).
   서버에는 아직 아무것도 없다.
2. **세션 생성.** web 이 `POST /v1/notes/{noteId}/transcription-sessions` 를 보낸다(단계 `connecting`, 응답 시한 20초).
   server 는 세션 `READY` 를 만들고 회의를 `IN_PROGRESS` 로 바꾼다 — STT 는 아직 없다. 같은 사람의 만료 전 `READY` 가 있으면
   그것을 200 으로 돌려주므로 시한 뒤 다시 눌러도 세션이 둘 생기지 않는다.
3. **연결.** web 이 STOMP `connect` 를 보낸다. server 가 부착(`ACTIVE`, epoch·리스)을 커밋하고 `connected` 를 보낸다.
   web 의 연결 대기는 `connected` 로 풀리는 것이 보통이지만, 세션 조회가 `ACTIVE` 를 먼저 보면 그것으로도 풀린다.
   그때는 어디까지 저장됐는지 모르므로 곧바로 다시 붙는다(재부착).
4. **PCM 캡처·전송 시작.** 연결 대기가 풀리면 web 이 PCM 캡처와 전송 펌프를 시작한다 — 3의 대체 경로에서는 `connected`
   없이 캡처가 시작되고, 전송은 재부착이 붙은 뒤 이어진다. server 는 첫 조각이 오면 그때 STT 에 붙는다.

화면의 「녹음 중」은 web 로컬 단계 `recording` 이다. 근거는 연결 대기가 풀리고(`connected` 또는 세션 조회 `ACTIVE`) PCM 캡처가
시작된 것이라, `connected` 수신을 보장하지 않는다. 회의 칩(「기록 중」·
「일시정지됨」·「종료됨」)은 노트의 `meetingStatus` 를, 녹음 시계는 `recordedDurationMs` 위에 `activeSessionStartedAt` 부터
잰 값을 쓴다 — 둘 다 server 값이다.

**소리의 내구성.** web 은 조각마다 `chunkSeq` 를 붙여 보내고, server 가 S3 에 올린 뒤 `ack` 로 그 번호까지 돌려준다.
web 은 `ack` 받은 것만 재전송 버퍼에서 지운다. **저장 확인 전 소리는 탭 메모리(최대 5분)에만 있고 디스크에는 남기지 않는다** —
탭을 닫거나 새로고침하면 사라진다. 끊기면 web 이 같은 세션에 다시 붙어 `durableThroughSeq` 다음부터 보내고, 끊김을 알아챈 지
30초가 지나면 포기한다.

**일시정지(= `stop`).** web 이 남은 조각을 다 보낸 뒤 `stop{finalChunkSeq}` 를 보낸다. server 는 S3 저장이 그 번호까지 빈칸 없이
닿았는지 보고(아니면 세션을 연 채 `reattach` 로 다시 받는다), STT 마무리와 봉인을 거쳐 세션 `COMPLETED`·회의 `PAUSED`·
`recording.stopped` 를 커밋하고 `completed` 를 보낸다. web 은 `completed` 를 25초, 재부착을 포함해 전체 60초까지 기다리고,
넘기면 남은 소리를 버리고 실패로 알린다. 화면의 「녹음 마무리 중」은 클릭 즉시의 로컬 표시이고, 끝났다는 판정은 `completed`
(또는 세션 조회 `COMPLETED`)다.

**회의 길이**는 회의 축의 끝 하나다. 시작한 세션마다 원점과 길이를 더해 가장 늦은 자리를 고르고, 진행 중 세션은 원점까지만
센 뒤 나머지를 화면이 잰다. 일시정지 시간은 축에 들어가지 않는다. 판단은 [회의 길이는 한 규칙으로만 잰다](../../product/ledger/decisions.md#회의-길이-단일)에 있다.

## 아무도 닫지 않는 상태를 닫는 감시 작업

| 감시 작업 | 주기 | 대상 | 결과 |
|---|---|---|---|
| 녹음 세션 워치독 | 30초 | 리스가 식고 60초 재개 창이 지난 `ACTIVE` | `INTERRUPTED(HEARTBEAT_TIMEOUT)`, 봉인 `TRUNCATED`, 회의 `PAUSED` |
| 〃 | 〃 | 만료(`readyExpiresAt`)가 지난 `READY` | `INTERRUPTED(READY_TIMEOUT)`, 회의 `PAUSED`, 회의 누적 길이를 실은 `recording.stopped`. 회의가 이미 `ENDED` 면 건너뛴다 |
| 미봉인 정산 | 1분 | 종료로 닫혔는데 2분 넘게 봉인되지 않은 세션 | 남은 것으로 `TRUNCATED` 봉인 → 분석 자동 요청 계기 |
| 실시간 반영 run 워치독 | 1분 | 접수 뒤 `analysis.request-timeout`(12분)이 지나도 종결되지 않은 반영 run | `RUN_ABANDONED` 로 거절. heymoa-ai 는 복구 조회에서 거절을 받아 그 시도를 실패로 기록하고 같은 구간을 다시 든다(재시도 상한을 넘기면 대기 뒤 재처리) |
| 분석 요청 만료 기록 | 1분 | 접수 뒤 12분을 넘긴 분석 요청 | 만료 시각만 적는다. 다시 보내지 않는다. 화면 판정은 조회 때 계산 |
| 화자 분리 복구 | 1분 | 제출 뒤 10분 webhook 없음 / 임대가 끝난 `SUBMITTING` / 생성 뒤 24시간 넘은 `READY`·`ASSEMBLING` | 업체 조회로 주워 옴 / 실패 / `FAILED(assembly_expired)`. 24시간 마감은 기능이 꺼져 있어도 돈다 |
| 일시정지 회의 자동 종료 | 스케줄 | `PAUSED` 로 오래 남은 회의 | `ENDED` |

## 종료 — 녹음 중이면 거절한다

`POST /v1/notes/{noteId}/meeting-end`(web 응답 시한 20초)는 **진행 중인 녹음을 멈추지 않는다.** 만료 전 `READY` 나 리스가
살아 있는 `ACTIVE` 가 있으면 409 `MEETING_RECORDING` 이다. web 은 `IN_PROGRESS` 이고 `activeSessionStartedAt` 이 있거나 이 탭이
녹음 중이면 종료 버튼을 잠근다. 리스가 식은 `ACTIVE`·만료된 `READY` 는 종료가 `MEETING_ENDED` 로 닫는다. 이미 종료됐으면
409 `MEETING_ALREADY_ENDED` 이고 web 은 성공처럼 수렴한다.

종료가 커밋되면 화자 분리 잡이 같은 트랜잭션에서 생기고, 커밋 뒤 분석 자동 요청이 판정된다.

## 종료 뒤 — 화자 분리와 분석은 서로를 기다리지 않는다

```mermaid
flowchart TB
    END["회의 ENDED"] --> DJ["화자 분리 잡<br/>server 조립 → pyannote → webhook"]
    END --> CHK{"분석 입력 준비?<br/>봉인 · 도는 반영 run 없음 ·<br/>거절 구간을 뒤 반영이 덮음 · 끝 발화까지 덮임"}
    CHK -->|"준비 전 · 종료 뒤 12분 안"| WAIT["흐름 DIARIZING<br/>retryable=false"]
    CHK -->|"준비 전 · 종료 뒤 12분 넘음"| LATE["흐름 ANALYSIS_FAILED<br/>retryable=false"]
    WAIT -->|"반영 run 종결 · 늦은 봉인 등 계기"| CHK
    LATE -->|"뒤에 준비되면 같은 계기"| CHK
    CHK -->|"준비됨 · 노트 잠금 안에서 재판정"| A["요청 A — 요약 우선<br/>본문을 이때 굳힌다"]
    A --> AI["SQS → heymoa-ai 가 본문 GET → LLM → callback"]
    AI --> REV["흐름 REVIEWABLE"]
    DJ -->|"성공"| B["요청 B — 담당·기한 보강<br/>(A 에 없으면 프로젝트 대비 포함)"]
    B --> AI
    REV -->|"사람이 확정"| CONF["흐름 CONFIRMED<br/>검토본 동결"]
```

**분석 입력 준비 판정은 하나다.** 녹음이 봉인됐고, 도는 실시간 반영 run 이 없고, 거절된 반영 구간은 종결 순서상 뒤의 반영이
다시 덮었고, 1번부터 마지막 발화까지 반영 구간으로 덮였는지를 server 의 같은 판정이 본다. 자동 요청·수동 재요청·흐름 조회가
모두 이것을 쓴다. 자동 요청 A 는 노트 잠금을 잡은 뒤 이 판정을 다시 하고, 그때 본문을 굳혀 요청 행에 보관한다 — 분석 입력이
확정되는 시점이 여기다.

- 요청 A 는 화자 분리를 기다리지 않는다. 화자 분리 결과는 화자 분리가 성공한 뒤의 요청 B(담당·기한 보강, 요청 A 에 프로젝트 대비가 없었으면 그것도)로만 반영된다.
- 사람이 화자를 확인하는 단계는 분석의 전제 조건이 아니다(확인 상태로 넘기는 배선이 없다).
- 분석이 실패해도 자동으로 다시 보내지 않는다. 예외는 프로젝트 대비(RELATIONS)만 실패했을 때로, 노트당 2회까지 그것만 다시 요청한다.

**흐름 상태 사다리.** 위에서부터 처음 맞는 것이 상태다. 화면은 이 값과 `retryable` 만 보고 그린다.

| 조건 | 흐름 | web 표시 |
|---|---|---|
| 옛 방식 결과가 있다 | `NOT_APPLICABLE` | 흐름 밖 |
| 확정 기록이 있다 | `CONFIRMED` | 확정됨. 폴링 멈춤 |
| SUMMARY 를 포함한 최신 주 요청이 있다 | 그 요청의 상태 — 끝났으면 요청한 핵심 영역(SUMMARY·RELATIONS 중 요청한 것)이 모두 실패일 때만 `ANALYSIS_FAILED`(지금 요청 A 는 SUMMARY 만 요청하므로 SUMMARY 실패면 실패), 아니면 `REVIEWABLE`. 안 끝났으면 멈췄는지(callback 거절, 입력 무효화, 12분 초과 중 하나)를 먼저 본다 — 멈추지 않았으면 `ANALYZING`, 멈췄으면 12분 전이라도 요약이 이미 성공했을 때만 `REVIEWABLE`, 아니면 `ANALYSIS_FAILED`. 뒤에 보낸 요청 B·관계 재요청이 실패해도 이 값은 바뀌지 않는다 | 진행 표시 / 검토 화면 / 실패 안내 |
| 회의가 아직 종료 전 | `DIARIZING`(이름만 옛 것) | — |
| 종료 뒤 입력 준비 전, 12분 안 | `DIARIZING` | 진행 표시, 요청 버튼 없음 |
| 종료 뒤 입력 준비 전, 12분 넘음 | `ANALYSIS_FAILED` + `retryable=false` | 「회의 기록 준비가 늦어지고 있습니다」, 요청 버튼 없음 |
| 종료 뒤 15초 안(자동 요청이 행을 만들기 전) | `ANALYZING` | 진행 표시 |
| 그 밖 | `NOT_REQUESTED` | 「분석 요청」(`retryable` 이 참일 때) |

**`retryable` 은 「지금 다시 요청하면 server 가 받는가」다.** `POST /v1/notes/{noteId}/analyses` 와 같은 판정이다. 분석 실패·요청 전이라도
입력 준비 전이면 거짓이고, 그때 요청은 409 `INPUT_NOT_READY` 다. 검토 가능 상태에서는 담당 보강이나 관계를 다시 보낼 수 있을 때만
참이다. web 의 재요청 버튼은 상태가 아니라 이 값을 따른다. web 은 대기 상태를 3초, 실패·검토 가능을 15초마다 다시 묻고, 사용자
이벤트 스트림이 건강하면 간격을 늘린다.

## 확정 — 한 번이고 되돌리지 않는다

확정은 검토본 판(`reviewRevision`)과 `requestId` 를 싣는다. server 는 흐름이 `REVIEWABLE` 이고 현재 주기의 프로젝트 대비가 진행 중이
아닐 때만 받는다 — 화자 분리가 도는 중이거나 성공했는데 요청 B 의 프로젝트 대비가 아직 답하지 않았으면 409 `ANALYSIS_NOT_READY` 다. 화자 분리 잡이
조립 전에 멈춰도 24시간 마감이 `FAILED` 로 끝내므로 이 대기가 무기한 남지 않는다. 같은 `requestId`·같은 본문 재전송은 저장한
결과를 돌려준다. 확정되면 검토본이 동결되고, 그 뒤 도착한 보강 결과는 건너뛴다. **재확정·확정 뒤 재수정은 없다.**

## 녹음 파일은 화자 분리 뒤 지운다

화자 분리 잡이 결과(성공·실패 모두)를 받는 종결 전이에서 그 회의의 녹음 조각과 합본을 지우는 아웃박스 행을 같은 트랜잭션에
쓴다. 결과 뒤 늦게 봉인된 조각은 봉인 때 지우고, S3 수명주기(`notes/` 30일)가 남은 것을 줍는다. 데이터별 보존·삭제 기준은
[PRO-69 데이터 흐름](../../projects/PRO-69-데이터-보관-최소화와-계정-워크스페이스-삭제/docs/data-flow.md)에 있다.

## 남은 공백

| 상황 | 지금 동작 |
|---|---|
| 리스가 식은 직후(15초) 다른 사람이 종료 | 진행자 브라우저의 재개 창(30초)·버퍼가 남아 있어도 `MEETING_ENDED` 로 닫혀 끝부분을 잃는다 |
| 실시간 반영이 끝내 구간을 덮지 못함 | 종료 12분 뒤 `ANALYSIS_FAILED`(`retryable=false`)로 보이고 사람이 할 수 있는 일이 없다. 뒤에 덮이면 자동 요청이 이어진다 |
| 노트 삭제로 접는 녹음 연결 | `completed` 를 보낸다 — 화면이 정상 완료로 볼 수 있다(확인 필요) |
| server 가 죽을 때 메모리의 미저장 발화 | 사라진다. 드레인 중 못 쓴 발화는 ERROR 로그만 남는다 |
| 마이크 권한 팝업에 답하지 않음 | web 이 권한 확인 단계에 시한 없이 머문다 |
