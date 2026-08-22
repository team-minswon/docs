# heymoa-ai가 확정 전사를 스스로 당겨 분석 묶음으로 마감하고, 어디까지 처리했는지를 스스로 기록한다

- 이슈: [APP-466](https://linear.app/minswon/issue/APP-466) — 형제 [APP-452](https://linear.app/minswon/issue/APP-452)
- 프로젝트: [PRO-33 실시간 회의 맥락 분류](../../prd.md)
- 영향받는 서비스: heymoa-ai · heymoa-server
- 계약 변경: APP-451의 전사 조회 API와 APP-453의 snapshot·apply·recovery API를 소비한다. server 구현과 생성 계약은 각각 별도 PR이 소유한다
- 읽은 문서: docs `origin/main @ c81b6aa`

## 무엇이 문제인가

server 는 확정 전사 원본과 그것을 꺼내는 조회 표면만 소유하기로 정해졌다. **언제 얼마나 묶어 분석할지를 정하는 자리가 어디에도 없다.** 그 자리가 비어 있어 분류([APP-452](https://linear.app/minswon/issue/APP-452))가 입력을 받을 수 없다.

그 판단을 server 에 두지 않는 이유가 둘이다.

- 배치 정책의 지배 변수가 **AI 호출 왕복 시간**인데 그것은 heymoa-ai 만 관측한다
- server 의 전사 리스너에서 돌면 전사 세션 락을 쥔 채 실행되어 **오디오 경로와 락을 다툰다**

### 실측

| 무엇 | 값 | 어떻게 쟀나 |
|---|---|---|
| 회의 종료 분석 왕복 | p50 5.7초 · p90 9.1 · p95 10.8 · max 22.2 (n=44) | Grafana Loki 의 `분석을 마쳤습니다` 로그, 최근 30일 전수. **회의 종료 분석(전문 1회 · 섹션 셋 병렬)이지 실시간 단일 호출이 아니다. 상한 쪽 어림으로만 쓴다** |
| 최장 발화 | 48,960 ms | server `longestUtteranceMs` 로그. **표본 1건.** 하한으로만 유효하다 |
| 발화 속도 | 15.6 자/초 | 위 발화의 2,045자 ÷ 131초. **표본 1건이고 쉼 없는 독백이라 상한에 가깝다** |

### 짐작

아래는 **재본 적이 없다.** 시작값을 정하는 데는 썼지만 사실로 쌓으면 안 된다.

- 실시간 lane 의 왕복 시간 — 그 lane 이 아직 없다
- 발화 속도 분포 — 위 표본 1건이 전부다
- 한국어 자↔토큰 비율

### 제약

발화 길이에 상한이 없다. 천장 이슈(APP-465)가 Canceled 이므로 **131초·2,045자 단일 발화가 지금도 재현된다.** 묶음 크기가 수십 토큰에서 수천 토큰까지 흔들린다.

## 이렇게 만든다

server 는 아무것도 밀지 않는다. heymoa-ai 가 주기적으로 당긴다.

```mermaid
flowchart TD
    E{"LIVE_CONTEXT_ENABLED?"} -->|아님| N["외부 호출 0회"]
    E -->|예| D["global discovery<br/>tick당 최대 1회"]
    D --> T["discovery 결과 ∪ local pending"]
    T --> L{"회의 소유권 획득?"}
    L -->|실패| T
    L -->|성공| O{"lane_status가 ACTIVE인가?"}
    O -->|아님| Z["note-scoped 외부 호출 없음<br/>명시 resume 대기"]
    O -->|ACTIVE| U{"미해결 attempt가 있나?"}
    U -->|PREPARED·UNKNOWN| Q["같은 runKey로 recovery 조회"]
    U -->|RETRYABLE_FAILURE NULL| X["같은 runKey로 snapshot·classifier 재시도"]
    U -->|없음| P["server 원본 증분 조회<br/>after=watermark"]
    P --> G{"토큰 임계 · 시간 임계<br/>· 종료 경계 중 하나"}
    G -->|미달| T
    G -->|마감| S["immutable snapshot 조회"]
    X --> S
    S --> R["APP-452 분류 1회"]
    R --> V["PREPARED insert/update<br/>canonical bytes 저장"]
    V --> A["같은 bytes로 apply"]
    Q -->|200 hash 일치| C
    Q -->|404| A
    Q -->|200 hash 불일치·계약 오류| D
    Q -->|결과 미확정| K
    A --> C{"terminal 결과인가?"}
    C -->|처리·포기| W["attempt와 watermark 원자 반영"]
    C -->|stale| B["attempt terminal·watermark 유지"]
    C -->|차단| D["lane_status 차단<br/>attempt 보존"]
    C -->|미확정| K["watermark 유지"]
    W --> T
    B --> T
    D --> T
    K --> T
    Z --> T
```

APP-451과 APP-453의 server API가 먼저 배포된 뒤 worker를 활성화한다. AI 구현은 port와 strict HTTP
client까지 미리 완성할 수 있지만, server 생성 계약의 endpoint·상태·봉투와 APP-452 handoff를 released
contract commit으로 pin해 대조하기 전에는 production polling을 켜지 않는다. 현재 구현 기준은
heymoa-ai `5bd8d8e3fe3cec458000416492401f556598d490`의 APP-452 spec이며, 정본 승격 전에는 배포 근거로
쓰지 않는다.

이 순서는 기본값이나 배포자의 자기 보고 SHA에 맡기지 않고 기동 gate로 강제한다. AI
build에 server 생성 계약 artifact의 SHA-256을 `SUPPORTED_SERVER_CONTRACT_SHA`로 pin하고, APP-453
server PR이 internal-token으로 보호된 read-only contract revision 표면에 현재 배포 artifact의 같은 hash를
낸다. `LIVE_CONTEXT_ENABLED=true`면 AI가 worker 시작 전 이 표면을 직접 조회하고, 응답이 없거나 pin과
다르면 기동을 거부한다. AI CI는 pin한 heymoa-server commit에서 새로 생성한 OpenAPI artifact와
소스 fixture의 bytes/hash를 대조한다. AI production compose는 이 preflight와 server 선배포가 확인되기
전까지 `LIVE_CONTEXT_ENABLED=false`를 명시한다.

### 회의 제어 상태는 둘뿐이다

버퍼를 만들지 않는다. 원본이 server 에 있고 `sequence` 범위로 언제든 다시 읽으므로, 사본을 들면 정합성 문제만 새로 생긴다.

`heymoa_ai` 에서 다음 batch를 고르는 회의 제어 상태는 **어디까지 내보냈나(watermark)** 와
**회의 종료 경계** 둘뿐이다. 묶음의 크기와 경과 시간은 **당겨온 것에서 계산한다** — 어긋날
진실이 없으므로 재시작 안전이 지켜야 할 규율이 아니라 구조가 된다.

Lane 정지 여부는 batch 선택의 진실이 아니라 운영 중지 metadata다. Progress row는
`LaneStatus = ACTIVE | BLOCKED_AUTH | BLOCKED_CONTRACT | STOPPED_NOT_FOUND`와 `lane_failure`를
둔다. `ACTIVE`가 아닌 note는 note lock 안에서 상태를 다시 확인한 뒤
segments·snapshot·apply·recovery를 호출하지 않는다. Global discovery는 특정 note의 호출이
아니므로 이 차단 상태에 귀속시키지 않는다. 명시 resume은 lane_status만 `ACTIVE`로
되돌리며 watermark와 종료 경계는 그대로 둔다.

### 조회 후보와 변하는 server 상태를 다루는 규칙

`LIVE_CONTEXT_ENABLED=false`면 discovery를 포함한 모든 server·model 호출이 0회다.
활성화된 tick은 global discovery를 최대 한 번만 실행한 뒤 local pending을 합친다.
Global discovery gate를 통과한 뒤에만 note별 처리를 시작하며,
`PREPARED | UNKNOWN_APPLY_RESULT`의 GET-first는 각 note 안에서
segments·snapshot·model·apply보다 먼저다.

Discovery는 지연을 줄이는 후보 힌트이지 처리 대상의 정본이 아니다. AI 저장소는
`lane_status=ACTIVE`이면서 미해결 attempt가 있거나, 종료 경계가 없거나, watermark가 저장된
종료 경계보다 작은 note를 `pending_note_ids()`로 열거한다. 완료로 제외하는 것은 종료
경계가 있고 watermark가 그 경계에 닿은 lane뿐이다. Tick은 discovery note ID와 local pending
note ID의 합집을 중복 제거하고, note당 잠금을 한 번만 시도한다. 잠금 안에서 저장된
lane 상태를 다시 확인해 차단·종료 lane이면 server를 부르지 않는다.

Discovery에 없는 local pending note는 새 endpoint 없이 APP-451의 기존 note-scoped segments
조회를 `after=watermark`로 바로 부른다. 단, `PREPARED | UNKNOWN_APPLY_RESULT` attempt가
있으면 global discovery gate 뒤 해당 note에서 segments보다 recovery GET을 먼저 실행한다.

Global discovery의 retryable 5xx·connect·read timeout/error는 관측성 신호를 남기고
discovery 결과만 empty set으로 취급한다. Local `pending_note_ids()`는 그대로 note별
처리를 계속한다. 반면 global auth·contract·schema 실패는 특정 note의 책임으로
돌리지 않고 tick 전체를 fail-closed한다. 이 tick은 note-scoped 호출과 lane mutation을
하지 않는다.

Discovery 응답은 자기 자신에 대해서만 검증한다. `maxSequence >= 0`, ended와 non-null
boundary의 동치, ended일 때 `boundarySequence == maxSequence`를 요구한다. Discovery의
max·active/ended를 뒤에 읽은 segments·snapshot과 같다고 강제하지 않는다. 두 요청 사이에
새 segment가 확정되거나 회의가 active에서 ended로 바뀌는 것은 아직 persisted boundary가
없을 때의 정상 race다. Persisted boundary `B`가 있으면 discovery도 ended이고
`boundarySequence == maxSequence == B`여야 한다.

Segments 응답은 note가 같아야 하고, 비어 있지 않으면 첫 `sequence`가 `after + 1`이며
양의 정수로 연속해야 한다. Active 응답은 boundary가 null이고, ended 응답은 boundary가
non-null이며 모든 segment가 그 이하여야 한다. Ended 응답에서 `watermark < boundary`인데
segments가 비었으면 계약 위반이다. Active page의 마지막 sequence는 전체 max나 `hasMore=false`를
의미하지 않는다.

Snapshot은 note·요청 range가 정확히 같고 `maxSequence >= toSequence`여야 한다. 바로 앞
segments page에서 관측한 마지막 sequence가 있으면 snapshot max는 그 이상이어야 한다.
Active snapshot은 boundary가 null이고, ended snapshot은 `boundarySequence == maxSequence`여야
한다. Persisted boundary가 없고 segments를 읽을 때 active였다가 snapshot에서 ended가
되거나 max가 커진 것은 정상 race로 받는다. Segments page나 snapshot에서 처음 관측한
새 종료 경계는 classifier 호출 전에 저장한다. Segments page에서 처음 본
경계는 snapshot execution cycle 밖의 별도 boundary-persistence cycle로 먼저 저장한다.
Snapshot에서 처음 본 경계는 이미 시작한 snapshot execution cycle 안에서 저장한다.

한 번 저장한 종료 경계 `B`는 불변이다. 그 다음 discovery·segments·snapshot은 ended이고
boundary가 `B`여야 하며, discovery·snapshot max도 `B`여야 한다. Active로의 회귀,
null·다른 boundary, max 감소·증가, `B`를 넘는 segment는 모두 `BLOCKED_CONTRACT`다.

종료 경계를 복사해 두는 것은 정본 이중화가 아니다. 계약이 **한 번 확정되면 불변**임을 보장하고 그 강제 지점까지 명시하므로, 불변 사실의 캐시다.

Apply idempotency와 결과 미확정 복구를 위한 attempt ledger는 회의 제어 상태와 별개다. `runKey`는
snapshot 요청 직전 메모리에서 발급한다. Attempt ledger의 첫 durable write는 두 경우뿐이다. Payload 전 retryable failure가
처음 발생하면 `RETRYABLE_FAILURE` row를 insert하고, snapshot·classifier·codec이 처음부터 성공하면
`PREPARED` row를 직접 insert한다. 첫 durable write 전에 process가 종료되면 같은 범위를 새 `runKey`와
새 classifier 호출로 다시 시작할 수 있다. Durable write 뒤 attempt의 범위나 상태는 다음 batch 선택에
사용하지 않는다. 다만 미해결 attempt는 그 attempt가 terminal로 닫힐 때까지 같은 lane의 새 batch 시작을
막는다.

`RETRYABLE_FAILURE`는 payload를 만들기 전의 일시 실패만 기록하는 durable attempt 상태다. 이 상태에서만
`snapshotKey`, canonical request bytes, `payloadHash` 세 필드가 모두 null이고, row에는 `runKey`, note,
batch 범위, 누적 failure count, failure reason이 있어야 한다. 다음 cycle은 fresh 8초 deadline을 갖지만
같은 row의 `runKey`와 누적 count를 이어받아 snapshot과 classifier를 다시 실행한다. Codec이 성공하면 같은
row를 `PREPARED`로 update하며 그 순간 세 필드는 모두 non-null이다. `PREPARED | UNKNOWN_APPLY_RESULT`만
recovery GET-first 상태이고, 이 둘에서는 classifier 호출 수가 0이어야 한다.

Attempt payload 필드 CHECK는 세 필드를 한 묶음으로 본다. `snapshotKey`, canonical request bytes,
`payloadHash`는 all-null 또는 all-non-null만 허용한다. `RETRYABLE_FAILURE`는 all-null이다.
`PREPARED | UNKNOWN_APPLY_RESULT | PROCESSED`는 all-non-null이다. `ABANDONED | STALE`은 payload 전
terminal과 payload 후 terminal이 모두 가능하므로 all-null과 all-non-null을 둘 다 허용한다. 명시 전이는
`RETRYABLE_FAILURE(NULL) → ABANDONED(NULL)`, `RETRYABLE_FAILURE(NULL) → STALE(NULL)`,
`RETRYABLE_FAILURE(NULL) → PREPARED(non-null)`이다.

`PREPARED`도 recovery-first 상태다. Durable payload 저장 후 PUT 전·전송 중·응답 전에 process가
종료되면 저장 상태만으로 server commit 여부를 구분할 수 없다. 따라서 재시작 후에는
`PREPARED | UNKNOWN_APPLY_RESULT` 둘 다 classifier를 호출하지 않고 recovery GET을 먼저 하며,
200이면 server가 반환한 `payloadHash`가 durable attempt의 `payloadHash`와 같은지 확인한다. Hash가
다르면 `lane_status=BLOCKED_CONTRACT`와 `lane_failure`를 기록하고 watermark를 유지하며 attempt를 보존한다.
404일 때만 저장한 같은 `runKey`·bytes를 PUT한다.

APP-466은 공통 `new_tsid`로 `runKey`를 발급하고 APP-452 결과 DTO의 실제 유형에서 여섯 operation
discriminator를 만든다. Raw model output의 operation 문자열을 wire 정본으로 신뢰하지 않는다. Apply
body는 [APP-452의 payload·hash 규칙](https://github.com/team-minswon/heymoa-ai/blob/5bd8d8e3fe3cec458000416492401f556598d490/docs/issues/APP-452-context-classifier/spec.md#classifier-%EA%B2%B0%EA%B3%BC%EC%99%80-apply-payload)에 따라 모든
문자열을 NFC로 정규화하고 key 충돌, non-finite·비-JCS number, UTC millisecond가 아닌 timestamp를
거부한 뒤 RFC 8785와 SHA-256으로 만든다. `rfc8785`를 직접 의존성으로 사용하고 Python과 Kotlin이
같은 golden bytes·hash를 증명한다. 최초 전송과 recovery 재전송은 영속한 최종 UTF-8 bytes를 그대로
사용한다.

RunKey는 조율 service가 snapshot 요청 직전 정확히 한 번 발급한다. 같은 identity를
classifier trace, payload 준비, durable attempt, apply·recovery path 모두에 전달하며 codec이 별도로
runKey를 발급하지 않는다. 첫 durable write 전 crash는 새 runKey를 만들 수 있지만, `RETRYABLE_FAILURE`
row가 생긴 뒤 retry가 payload 생성 전 classifier를 다시 실행할 때는 같은 row의 runKey identity를
유지한다. `PREPARED` 이후에는 classifier를 다시 호출하지 않는다.

### 마감 판정

토큰 임계와 시간 임계 중 **먼저 닿는 쪽**이 묶음을 마감한다. Kafka producer 의 `batch.size` · `linger.ms` 와 같은 모양이다.

첫 운영값은 150 tokens, 15초, polling 1초, `max_failures=3`이다. 토큰은 APP-452와 같은
`o200k_base`로 센다. 이 값은 실측 threshold가 아니라 lane을 열기 위한 시작값이며, 아래 열린 질문의
관측 결과로 조정한다. 각 execution cycle의 fresh 8초 deadline은 APP-452 handoff 계약이므로 이 네 값과
별도로 고정한다.

| 상황 | 무엇이 마감하나 |
|---|---|
| 말이 빽빽할 때 | 토큰 임계 |
| 말이 성길 때 | 시간 임계 |
| 단일 발화가 토큰 임계를 넘을 때 | **그 하나로 마감한다.** 자르지 않는다 |
| 종료 경계 이하 잔여분 | 평시 token 묶음을 반복한 뒤 threshold 미달인 마지막 tail을 한 번 마감한다 |

**자르는 지점은 항상 발화 경계다.** 근거 앵커가 발화 식별자이므로 발화를 쪼개면 조각에 식별자가 없어 근거를 댈 수 없다. 그래서 토큰 임계는 상한이 아니라 **하한 방아쇠**다.

Token gate는 각 확정 segment의 원문 `text`를 `o200k_base`로 따로 센 값을 순서대로 더해, 합계가
threshold에 처음 닿거나 넘는 segment에서 자른다. Time gate는 미처리 첫 segment의 server `finalizedAt`과
현재 tick 시각의 차이다. 미처리 segment가 없으면 time gate만으로 batch를 만들지 않는다. 종료 backlog가
threshold를 여러 번 넘으면 같은 평시 규칙으로 여러 batch를 순서대로 처리하고, 마지막 threshold 미달
tail만 종료 경계가 강제로 마감한다.

두 임계는 독립된 값이 아니다. **비율이 곧 게이트가 바뀌는 발화 속도**이고, 그 값이 실제 발화 속도 분포보다 위에 있으면 토큰 임계가 도달 불가능해진다. 값을 각각 조정하면 한쪽이 조용히 죽으므로 **비율을 먼저 정하고 값을 맞춘다.**

시간 임계를 크게 잡는 것은 Kafka 의 관행(`linger.ms` 기본 0)과 반대다. 그쪽은 목적이 처리량이라 지연을 싫어하고, **이쪽은 목적이 문맥 품질**이다. 짧게 끊긴 발화를 앞뒤 없이 판단하기 어렵다는 것이 이 프로젝트의 출발점이므로 같은 기구를 반대 방향으로 쓴다.

회의당 실행은 하나다. 잠금을 못 잡으면 건너뛰고, 그것이 곧 back-pressure 다. 실효 묶음 크기는 **시간 임계와 왕복 시간 중 큰 쪽**이 정한다 — 왕복이 임계보다 길어지면 시간 임계는 아무 일도 하지 않지만, 그 방향은 묶음이 커지는 쪽이라 해롭지 않다.

### 실패는 전진·유지·복구로 나눈다

- `APPLIED | PARTIAL_RECORDED`는 처리 완료다. Attempt를 `PROCESSED`로 만들고 watermark를
  `toSequence`까지 전진시킨다
- `REJECTED_OUTPUT`과 세 번째 총 retryable failure만 `ABANDONED`다. `max_failures=3`은 재시도 횟수가
  아니라 누적 실패 개수이며, 세 번째 `RETRYABLE_FAILURE`를 기록하는 순간 포기 기록과 watermark 전진을
  한 transaction으로 commit한다
- `REJECTED_STALE`은 기존 attempt를 `STALE` terminal로 닫고 watermark를 유지한다. 다음 tick은 새
  snapshot과 새 `runKey`로 시작한다. 첫 snapshot 409는 attempt를 만들지 않고 새 확정 범위를 조회한다.
  기존 payload 전 `RETRYABLE_FAILURE` row의 retry에서 snapshot 409가 돌아오면 그 row를
  `STALE(NULL)` terminal로 닫고, `PREPARED`나 apply attempt를 만들지 않는다
- 400, `REJECTED_INVALID`, apply 404는 입력 구간의 poison이 아니라 계약 불일치다. Progress
  `lane_status=BLOCKED_CONTRACT`와 `lane_failure`를 기록하고 watermark를 유지하며 경보한다
- 401은 `BLOCKED_AUTH`다. 자격증명이 고쳐질 때까지 lane을 막고 watermark를 유지한다
- snapshot 404 `NOTE_NOT_FOUND`는 `STOPPED_NOT_FOUND`다. watermark를 유지하고 그 note lane을
  종료하며 경보한다
- Apply 전송 뒤 결과를 확정하지 못하면 `UNKNOWN_APPLY_RESULT`다. 저장한 attempt로 recovery를 먼저
  끝내며 모델을 다시 호출하지 않는다
- 모델 오류와 bytes를 만들지 못했거나 bytes를 전송하지 않았음이 확실한 connect 실패처럼 payload 전
  일시 실패만 세 번째 총 failure 전까지 재시도한다. `PREPARED` 이후에는 `RETRYABLE_FAILURE`로 돌아가지
  않고 `max_failures`를 소비하지 않는다. PUT connect failure는 commit 전 실패가 확실해도 `PREPARED`를
  유지하고 현재 cycle을 끝낸다. Apply bytes가 일부라도 전송됐거나 응답을 읽지 못한
  `ReadTimeout | ReadError | 모호한 WriteError`, apply 5xx는 `UNKNOWN_APPLY_RESULT`로 보고 recovery한다.
  다음 cycle은 `PREPARED | UNKNOWN_APPLY_RESULT` 모두 recovery GET-first로 확인하고, 404일 때만 같은
  bytes를 다시 PUT한다
- 이 UNKNOWN 규칙은 apply PUT에만 적용한다. Note-scoped segments·snapshot의 read-only
  5xx·connect·read timeout/error는 일시 실패로 재시도하고, recovery GET의 일시 실패는 기존
  `PREPARED | UNKNOWN_APPLY_RESULT`를 유지한 채 다음 recovery cycle로 넘긴다
  Global discovery의 같은 일시 실패는 retry attempt를 만들지 않고 해당 tick의 discovery만
  empty set으로 본다
- Pre-snapshot auth·contract·not-found·boundary mismatch는 dummy attempt를 만들지 않고 progress
  lane만 `BLOCKED_AUTH | BLOCKED_CONTRACT | STOPPED_NOT_FOUND`로 막는다. Apply 단계의 auth·contract
  block은 이미 준비된 `PREPARED` attempt를 보존한 채 lane을 막고, 명시 resume 뒤에는 classifier 없이
  recovery GET-first로 돌아온다

APP-453 server PR은 아래 `AppErrorType.name`을 생성 계약으로 발행한다. AI는 HTTP status만을
신뢰하지 않고 strict error envelope의 `error.code`까지 같을 때만 제어 신호로 받는다.

| Operation | HTTP / `error.code` | AI 의미 |
|---|---|---|
| snapshot GET | `409 CONTEXT_CLASSIFICATION_SNAPSHOT_STALE` | 첫 snapshot이면 attempt 0개로 최신 범위 재조회. 기존 payload 전 retry row면 `STALE(NULL)`로 닫음 |
| recovery GET | `200` | 응답 `payloadHash`가 durable attempt hash와 같을 때만 terminal 결과 수용. 다르면 lane `BLOCKED_CONTRACT`, watermark 유지, attempt 보존 |
| recovery GET | `404 CONTEXT_CLASSIFICATION_RUN_NOT_FOUND` | 이것만 같은 runKey·bytes PUT 허용 |
| apply PUT, note 없음 | `404 NOTE_NOT_FOUND` | `BLOCKED_CONTRACT` |
| apply PUT, run이 다른 note 소속 | `404 CONTEXT_CLASSIFICATION_RUN_NOT_FOUND` | `BLOCKED_CONTRACT` |

Generic `404 NOT_FOUND`, 알 수 없는 code, status/code 불일치, HTML·잘못된 envelope는 모두
`BLOCKED_CONTRACT`다. Generated contract에 이 literal과 trigger가 발행되기 전에는 recovery/requery를
status-only로 실행하지 않고 production activation을 계속 막는다.

처리 또는 포기 attempt의 terminal 기록과 watermark 전진은 같은 transaction이다. 둘 중 하나만
commit되면 재시작 뒤 같은 구간을 중복 분류하거나 건너뛸 수 있다.

포기한 구간은 실시간 결과에서 빠지지만 원문이 server 에 그대로 있으므로
[APP-458](https://linear.app/minswon/issue/APP-458)의 회의 종료 후 재분류가 회수한다. 포기 ledger는
사후 추적용이며 다음 batch를 계산하는 제어 입력이 아니다.

모든 execution cycle은 snapshot 요청 또는 recovery GET 직전부터 정상 durable commit까지 fresh
8초 own deadline을 적용한다. `RETRYABLE_FAILURE` retry도 매 cycle deadline은 새로 받지만
failure count는 같은 attempt row에 누적한다. Post-payload `PREPARED | UNKNOWN_APPLY_RESULT`
cycle도 fresh 8초 deadline을 갖고 recovery GET-first로 시작한다.

Own deadline이 발동했음을 cancel scope의 `cancelled_caught`로 확인한 뒤에만, 최대 1초의
`fail_after(1, shield=True)` 안에서 `reconcile_timeout(DurableTransition)`을 허용한다.
이 구간은 DB만 사용하며
discovery·segments·snapshot·model·apply·recovery 호출을 금지한다. Timeout 전에 이미 결정한
정확한 durable transition intent만 원자적으로 replay하고, DB의 현재 상태를 메모리의
추정보다 우선한다.

`DurableTransition`은 `BoundaryTransition`, `RetryFailureTransition`, `PreparedTransition`,
`LaneBlockTransition`, `UnknownTransition`, `TerminalTransition`의 discriminated union이다. Repository await 전에 identity와
결과를 고정한다. `CYCLE_TIMEOUT`은 snapshot·model·codec, apply PUT, recovery GET 404 후
same PUT처럼 external await의 own timeout을 예측해 미리 만든 retry·unknown intent에만
쓴다. Repository await의 `BoundaryTransition`, `RetryFailureTransition`, `PreparedTransition`,
`TerminalTransition`, `LaneBlockTransition`, `UnknownTransition`은 정상 경로에서 이미 확정한 exact
failure·result·count를
그대로 replay한다. Repository ack timeout이 나더라도 failure를 `CYCLE_TIMEOUT`으로
바꾸지 않는다.
Handler에서 execution stage를 다시
해석하거나 `cycle.prepared`를 보고 추론하지 않는다. `str(error)`로 failure를 재생성하지
않는다. Reconciliation은 회의
잠금을 새로 취득하지 않고, DB transaction과 row lock 안에서 runKey·note·range identity,
PREPARED payload trio, retry count를 정확히 대조한다. 다른 runKey의 미해결 attempt는 거부하고
partial unique constraint를 최종 방어선으로 둔다.

각 cancellable await에 진입하기 전 reconciliation intent를 다음과 같이 고정한다.

| Await 경계 | 미리 고정할 intent |
|---|---|
| segments page의 `save_boundary` | 별도 boundary-persistence cycle에서 note ID와 새 boundary를 담은 `BoundaryTransition` |
| snapshot의 `save_boundary` | 현재 snapshot execution cycle에서 note ID와 새 boundary를 담은 `BoundaryTransition` |
| snapshot·model·codec | 현재 pending에 `failed(CYCLE_TIMEOUT)`를 적용한 `RetryFailureTransition`. 이 실패가 세 번째면 같은 failure와 정확한 watermark를 담은 `TerminalTransition(ABANDONED)` |
| 일반 `LiveRetryableError` 후 retry repository save | 원래 failure와 exact next count를 담은 `RetryFailureTransition` |
| `PREPARED` save | Direct insert와 retry promotion을 구분한 `PreparedTransition` |
| apply PUT | 해당 attempt·`CYCLE_TIMEOUT` failure의 `UnknownTransition` |
| recovery GET 404 후 same PUT | 해당 attempt·`CYCLE_TIMEOUT` failure의 `UnknownTransition` |
| apply error 후 UNKNOWN repository save | Apply 결과에서 이미 확정한 원래 failure의 `UnknownTransition` |
| terminal repository | status·failure·watermark를 이미 확정한 exact `TerminalTransition` |
| lane block repository | status·failure·보존할 progress를 이미 확정한 exact `LaneBlockTransition` |
| recovery GET | Durable mutation 없음 |

Own deadline은 이 표의 intent만 reconciliation에 넘긴다. Cancellable await가 시작된 뒤
변경된 메모리 필드나 예외 타입으로 intent를 바꾸지 않는다.

Replay 규칙은 다음과 같다.

- Boundary intent는 progress row를 note로 lock한다. `B < 0`은 거부한다. Row가 없으면
  `watermark=0`, `lane_status=ACTIVE`, boundary `B`로 insert한다. Row의 boundary가 null이고
  `watermark <= B`면 boundary만 설정하고, 같은 `B`이며 `watermark <= B`면 no-op이다.
  다른 boundary이거나 `watermark > B`면 거부한다. 기존 lane status·lane failure·attempt는
  그대로 보존한다
- Retry intent는 row가 없으면 count 1로 insert한다. 같은 count·failure면 no-op, 현재 count가
  intent보다 정확히 1 작으면 1만 늘리고, 그 외 count는 거부한다.
  `PREPARED | UNKNOWN_APPLY_RESULT | terminal`은 이미 앞선 상태이므로 no-op이며
  payload 전 retry를 새로 만들거나 늘리지 않는다. 일반 `LiveRetryableError`로 만든
  retry save의 ack timeout은 원래 failure·count를 exact replay하고 `CYCLE_TIMEOUT`으로 치환하지 않는다
- `PREPARED` direct insert intent는 row가 없을 때만 insert한다. Retry promotion intent는 정확히
  같은 retry row만 promote하고 row가 없으면 거부한다. 두 intent 모두 같은
  runKey·note·range·snapshotKey·hash·bytes의 PREPARED 또는 뒤의 상태가 이미 있으면
  no-op이고, identity나 payload가 하나라도 다르면 invariant error다. Direct insert 위치에
  retry row가 있어도 거부한다
- Lane block은 lane이 없거나 `ACTIVE`일 때 watermark·boundary를 보존하며 upsert한다.
  같은 status·failure는 no-op이고 다른 block·failure는 거부한다
- UNKNOWN intent는 정확한 `PREPARED`를 update한다. 같은 UNKNOWN·failure면 no-op,
  terminal이면 앞선 상태이므로 no-op이다. Row 없음·retry row는 거부한다
  Apply error로 만든 UNKNOWN save의 ack timeout은 원래 exact failure를 보존한다
- Terminal intent는 미해결 attempt에 기존 terminal·watermark 검증을 적용해 원자 commit한다.
  같은 terminal 결과가 이미 commit됐으면 no-op이고, 다른 terminal이면 invariant error다
- Recovery GET timeout은 durable mutation을 만들지 않는다. Apply connect `LiveRetryableError`는 own
  deadline이 아니며 `PREPARED`를 유지한다

모든 segments page·snapshot의 `save_boundary` await 직전에 `BoundaryTransition`을
고정한다. Segments page에서 처음 boundary를 보면 save 직전에 fresh 8초
boundary-persistence own deadline을 시작한다. 이 cycle은 snapshot cycle에 포함되지 않는다.
Save가 성공해 boundary-persistence cycle이 끝난 뒤 snapshot 직전에 별도 fresh 8초
execution cycle을 시작한다. Snapshot에서 처음 본 boundary save는 기존 snapshot
execution deadline의 남은 시간 안에서 실행한다.

두 save await의 own timeout은 모두 최대 1초 DB-only `BoundaryTransition`만 reconcile하고
해당 cycle을 종료한다. 특히 page boundary cycle이 hang하거나 commit ack timeout이 나면
이 tick의 classifier·`PREPARED` save·apply 호출은 모두 0회다.

Reconciliation이 실패하거나 1초를 넘기면 성공으로 세지 않고 더 기다리거나 외부
호출을 추가하지 않는다. 유한 reconciliation 뒤 `await anyio.lowlevel.checkpoint()`를
통과해 pending 외부 cancellation을 즉시 재전파한다. 내부 operation 자체가 낸
`TimeoutError`를 own deadline으로 오인하지 않고 그대로 전파한다.

테스트 fake는 단순 메모리 저장소가 아니라 production 제약의 실행 대역이다. PostgreSQL과 같은
boundary·lane·attempt 상태 전이, payload trio, 단일 미해결 attempt, watermark 단조 증가, 종료 경계
불변, `watermark <= boundary`, terminal·watermark 원자 commit을 강제한다. 잘못된 test
fixture 초기값과 전이도 예외로 거부해 fake가 production이 거부할 상태를 성공으로 보이지
못하게 한다.

### PostgreSQL single-flight 잠금을 취득·해제하는 규칙

`pg_try_advisory_lock`·`pg_advisory_lock` SELECT await가 cancellation·timeout·예외로
끝나면 DB의 취득 결과는 미확정이다. `yield`나 claimed body에 진입하지 않았더라도
해당 physical connection을 poisoned로 본다. 원래 error·cancellation을 임시로 shield하고
공용 cleanup helper의 같은 유한 예산 안에서 invalidate 완료를 확인한다. 확인할 수
없으면 detach·physical close fallback을 적용한 뒤 원래 error·cancellation을 재전파한다.
`pg_try_advisory_lock`이 정상적으로 `False`를 반환한 것은 취득 실패가 확정된 정상
결과이므로 connection을 poison하지 않는다.

`PgSingleFlight`는 session advisory lock을 취득한 `claimed` finalizer에서 반드시 공용 release
helper를 부른다. Helper의 전체 cleanup budget은 유한하며 시작값은 1초다. 원래
cancellation을 임시로 shield하고 남은 예산 안에서 `pg_advisory_unlock` 결과가
`True`인지 확인한다.

Unlock이 `False`를 반환하거나 예외·timeout이 나면 해당 physical connection은 poisoned다.
Helper는 이 connection이 pool에 돌아가지 않도록 invalidate 완료를 확인한다. Invalidate를
확인할 수 없으면 pool에서 detach한 뒤 남은 전체 예산 안에서 physical connection을
닫는다. 각 단계가 새 timeout 예산을 받지 않는다.

본문이 cancellation으로 끝났으면 cleanup 후 원래 cancellation을 재전파한다. 본문이 정상으로
끝났는데 unlock·invalidation cleanup이 실패하면 그 실패를 성공으로 숨기지 않고 호출자에게
노출한다. 같은 acquisition cleanup·release helper를 `PgTurnLock`에도 적용해 cancellation
경계와 connection 폐기 규칙을 하나로 유지한다.

같은 회의의 분류는 하나만 실행한다. Tick은 note 하나의 일반 `Exception`을 그 note의
실패로 격리하고 다음 note를 계속한다. Cancellation은 일반 실패로 잡지 않고 worker 상위로
재전파한다.

### 회수

주기적 회수 대상은 `ACTIVE`이면서 미해결 attempt가 있거나, 종료 경계가 아직 없거나,
종료 경계를 받았지만 watermark가 그에 못 미친 lane이다. **경과 시간을 회수 조건에
넣지 않는다.** 긴 단일 발화 구간에는 정상적으로 아무 입력도 오지 않으므로, 시간으로
판정하면 멈추지 않은 회의를 멈춘 것으로 오인한다.

discovery 목록에서 빠졌는데 우리 쪽에 미완으로 남은 회의는 **노트 단위로 직접 조회해** 경계를 회수한다. 그래서 discovery 의 최근 종료 창은 지연 최적화이지 정합성 장치가 아니다.

### 밀린 구간

폴링이 오래 끊겼다 재개되면 미처리 구간이 한 번에 크다. **평시와 같은 크기로 나눠 여러 묶음으로 보낸다.** 크게 잘라 빨리 따라잡으면 그 구간의 후보가 개수 상한에 눌려 사라지는데, **늦은 후보보다 잃은 후보가 나쁘다.**

워터마크는 조회한 끝이 아니라 **실제로 처리한 마지막 지점**까지만 전진한다.

## 무엇을 포기했나

| 대안 | 왜 안 골랐나 |
|---|---|
| server 가 push 알림을 보낸다 | push 가 사는 것은 폴링 간격만큼의 지연뿐이다. 나중에 얹어도 pull 계약을 바꾸지 않는 가산 변경이라, 실측 전에 만들면 버리는 코드가 된다 |
| server 가 묶음을 만들어 넘긴다 | 묶는 기준이 모델 예산과 왕복 시간이라 server 가 관측하지 않는다. 그리고 전사 리스너가 세션 락을 쥔 채 돌아 오디오 경로와 다툰다 |
| 당겨온 전사를 버퍼에 쌓는다 | 원본의 사본이 생겨 재시작·정합성·메모리가 전부 새 문제가 된다. `sequence` 범위로 다시 읽으면 되므로 사본을 들 이유가 없다 |
| 임계를 문자 수로 센다 | 토큰이 실제 비용과 상한의 단위다. 이 레포는 색인에서 이미 같은 판단을 했다 — 글자 수로 세면 언어마다 어긋난다. pull 방식에서는 판정 시점에 본문이 있으므로 토큰을 셀 수 없다는 제약도 없다 |
| 긴 발화를 잘라 넣는다 | 근거 앵커가 발화 식별자라 조각에는 식별자가 없다. 근거 정밀도를 얻으려다 근거를 아예 못 대게 된다 |
| 밀린 구간을 크게 잘라 빨리 따라잡는다 | 개수 상한에 눌려 후보가 사라진다. 잃는 것이 늦는 것이 아니라 없어지는 것이다 |
| 회수 조건에 시간을 넣는다 | 발화 길이에 상한이 없어 긴 독백 구간과 멈춘 회의를 구분하지 못한다 |
| discovery 를 페이지네이션으로 넓힌다 | 여러 페이지를 도는 동안 상태가 바뀌어 무상태 폴링의 자기 교정이 깨진다. 확장이 필요해지면 append-only 이벤트 로그가 맞는 방향이다 |
| 서버가 준 저장 시각으로 순서를 판정한다 | 재연결 후 남은 확정 토큰을 늦게 저장하는 경로가 있어 시각이 역전될 수 있다. 순서는 `sequence` 만 신뢰한다 |

## 범위 밖

- **후보 의미 분류와 수정 판정** — [APP-452](https://linear.app/minswon/issue/APP-452)가 소유한다.
  APP-466은 그 classifier를 호출한 뒤 runKey·wire mapping·attempt·apply recovery·watermark를 책임진다
- **전사·후보·revision 정본 저장** — heymoa-server 가 소유한다. `heymoa` DB 에 쓰지 않는다
- **server snapshot·apply·candidate ledger·contract revision 표면 구현** — APP-453의 별도 heymoa-server PR이 소유한다.
  APP-466은 AI 쪽 port와 HTTP client만 가진다
- **종료 경계 정본** — APP-453 server PR이 `Note.liveContextBoundarySequence`를 추가하고 EndMeeting의
  Note lock 아래에서 `max(sequence)`를 원자 저장한다. APP-451 discovery·segments와 APP-453 snapshot은
  이 값을 함께 사용한다. APP-466이 boundary를 처음 저장하기 전에는 discovery와
  뒤의 authoritative segments·snapshot 변화만으로 차단하지 않는다. 한 번 저장한
  boundary와 그 뒤 discovery·segments·snapshot의 active/ended·boundary·max가 다르면
  `BLOCKED_CONTRACT`로 멈춘다
- **회의 종료 후 재분류와 차이 산출** — [APP-458](https://linear.app/minswon/issue/APP-458)
- **긴 독백 구간의 화면 표시** — 발화 길이 상한이 없으므로 그 구간에 실시간 결과가 몇 분간 비는 것이 정상 동작이다. 그것을 사용자에게 어떻게 보일지는 heymoa-web 의 판단이고 이 이슈는 계약에 정상임을 명시하는 것까지만 한다
- **임계값 튜닝** — 시작값은 짐작이다. 무엇을 보고 정할지는 아래 열린 질문에 있다

## 어떻게 실패하나

| 실패 | 감지 | 되돌리는 비용 |
|---|---|---|
| 한 구간이 payload 전 일시 실패를 반복 | `RETRYABLE_FAILURE` row의 같은 runKey·range·failure count가 누적된다 | 세 번째 총 retryable failure에서만 `ABANDONED`와 watermark 전진을 원자 commit한다. 실시간에서 빠진 구간은 APP-458 이 회수한다 |
| 첫 durable write 전 crash 뒤 같은 runKey를 기대함 | durable attempt가 없고 classifier 호출이 다시 일어나는지 본다 | 새 runKey·classifier 실행을 허용한다. `PREPARED` 이후만 classifier 0회 불변식이다 |
| 인증 실패를 재시도로 소모하거나 버림 | Progress `lane_status=BLOCKED_AUTH`와 `lane_failure`를 durable 기록하고 lane 정지 경보를 낸다 | 자격증명을 고친 뒤 명시 resume으로 같은 watermark에서 재개한다. 차단 중에는 note-scoped 외부 호출이 없다 |
| 계약·note 없음·boundary mismatch에 dummy attempt를 만듦 | pre-snapshot 차단 케이스에 attempt row가 없는지 검증한다 | Progress lane_status와 lane_failure만 남기고 watermark·boundary를 유지한다 |
| apply 결과 미확정 뒤 모델을 다시 호출 | nonterminal attempt와 classifier 호출 수를 대조한다 | 같은 runKey·canonical bytes로 recovery하고 watermark를 유지한다 |
| apply 단계 차단 뒤 준비 payload를 잃음 | `PREPARED` attempt가 남아 있고 lane_status만 blocked로 바뀌는지 검증한다 | resume 뒤 classifier 없이 recovery GET-first로 돌아온다 |
| payload 전 retry row에서 snapshot stale이 옴 | `RETRYABLE_FAILURE` row가 `STALE`로 닫히고 `PREPARED`·apply attempt가 없는지 본다 | watermark는 유지하고 새 snapshot·runKey로 다시 시작한다 |
| recovery 200이 다른 hash를 반환함 | 응답 `payloadHash`와 durable attempt `payloadHash`를 대조한다 | lane `BLOCKED_CONTRACT`, watermark 유지, attempt 보존. 404일 때만 same PUT을 허용한다 |
| post-PREPARED 실패가 max_failures를 소비함 | `PREPARED | UNKNOWN_APPLY_RESULT`에서 `RETRYABLE_FAILURE` 전이가 없는지 검증한다 | attempt를 보존하고 다음 cycle GET-first로 복구한다 |
| Discovery를 정본으로 보아 정상 race를 차단함 | persisted boundary가 없을 때 discovery 후 새 segment가 생겼거나 active→ended가 된 fixture에서 lane block 여부를 본다 | discovery는 자체 정합성만 검증하고 뒤의 segments·snapshot을 각 요청 시점의 정본으로 받는다 |
| Global discovery 일시 실패가 local recovery를 중단함 | discovery 5xx·connect·read failure에서 local pending note의 note-scoped 호출 여부를 본다 | discovery만 empty set으로 보고 local pending은 계속하며 실패를 관측성으로 남긴다 |
| Global discovery auth·contract·schema 실패를 note lane에 귀속함 | global 실패 후 note-scoped 호출·lane mutation count를 본다 | tick 전체를 fail-closed하고 둘 다 0회로 유지한다 |
| 저장된 종료 경계가 active·다른 경계로 회귀함 | persisted boundary 후 discovery·segments·snapshot이 active, null·다른 boundary, max 감소·증가, 경계를 넘는 segment fixture를 각각 보낸다 | lane을 `BLOCKED_CONTRACT`로 막고 watermark·boundary를 유지한다 |
| Discovery 창에서 빠진 local pending note를 버림 | `pending_note_ids()` 결과만으로 tick해 segments·recovery 호출을 본다 | discovery와 local pending의 합집을 처리하므로 시간 창을 넘어도 회수한다 |
| 한 note의 예외가 tick 전체를 중단함 | 첫 note의 외부 호출이 일반 `Exception`을 내고 두 번째 note 처리 여부를 본다 | 첫 note만 실패로 남고 두 번째 note를 계속하며 cancellation은 재전파한다 |
| 8초 직전 DB commit ack race가 상태를 회귀시킴 | 각 durable transition을 commit한 뒤 ack만 느리게 하고 1초 reconciliation 결과를 본다 | 이미 commit된 같은 transition은 no-op replay하고, 다른 terminal·identity는 invariant error로 거부한다 |
| Boundary commit ack timeout 후 분류를 계속함 | `save_boundary` commit 후 ack만 느리게 하고 classifier·apply count를 본다 | Exact `BoundaryTransition`만 reconcile하고 cycle을 끝내 두 count를 0으로 유지한다 |
| Reconciliation이 멈추거나 외부 cancellation을 숨김 | DB replay를 1초 초과 지연하고 task 종료·추가 호출·cancellation 전파를 본다 | 1초 이후 더 기다리지 않고 외부 호출 없이 checkpoint에서 cancellation을 재전파한다 |
| terminal attempt와 watermark 중 하나만 commit | DB 원자성 통합 테스트와 같은 range 중복 지표로 감지한다 | 한 transaction으로 묶어 구조적으로 막는다 |
| 시간 임계가 도달 불가능해 사실상 하나만 동작 | 두 임계 중 어느 쪽이 마감했는지를 세면 분포로 보인다 | 값 조정 |
| 긴 독백을 멈춘 회의로 오인해 회수 | 회수 조건에 시간을 넣지 않아 구조적으로 발생하지 않는다 | — |
| 인스턴스 둘이 같은 회의를 동시에 처리 | 회의별 잠금이 막는다. 잠금이 커넥션 수명에 묶여 프로세스가 죽어도 반납된다 | 중복 묶음이 나가면 server 쪽 멱등이 최후 방어선이지만 설계가 아니다 |
| Advisory lock 취득 ack 실패를 미취득으로 간주함 | 취득 SELECT의 ack 직전 cancellation·timeout·예외를 만들고 다른 engine의 재취득·backend PID를 본다 | 결과 미확정 connection을 poisoned로 처리해 invalidate 또는 detach·physical close한 뒤 원 error·cancellation을 재전파한다 |
| Advisory unlock cancellation·거짓 성공으로 ghost lock이 남음 | 독립 engine 두 개에서 첫 session을 취소한 뒤 두 번째 session의 재취득과 backend PID를 확인한다 | Unlock `True`를 검증하고 실패 connection은 invalidate 또는 detach·physical close하며 총 cleanup 시간을 유한하게 제한한다 |
| 장기 정지 중 시작·종료된 회의를 못 봄 | 진행 상태 행이 아예 안 생기므로 감지되지 않는다 | **되돌리지 않는다.** 실시간 가치가 이미 없는 회의이고 APP-458 이 덮는다. 의도된 동작이다 |

못 되돌리는 지점은 없다. 이 이슈는 정본을 쓰지 않으므로 잘못된 묶음이 나가도 남는 것은 후보뿐이고, 후보의 정정은 APP-458 과 사람의 검토가 갖는다.
운영 활성화 후 rollback은 worker를 끄고 이전 application version으로 돌리되 AI progress의
`lane_status`·`lane_failure`와 attempt ledger는 보존한다. 이 metadata를 지우면 같은 범위에 새 runKey가
나와 server의 runKey 멱등으로 중복 apply를 막을 수 없고, 차단 lane이 외부 호출을 다시 시작할 수 있다.
테이블 downgrade는 production activation 전 또는 server ledger와 명시적으로 reconcile한 파기 절차에서만 한다.

## 열린 질문

- [ ] 실시간 lane 의 왕복 시간 — 그 lane 이 한 번 돌아야 나온다. 시간 임계와 왕복의 대소가 뒤집히면 묶음 크기를 왕복이 지배하게 된다
- [ ] 발화 속도 분포(토큰 기준) — 두 임계의 비율을 **분포의 어느 분위수**에 둘지가 이 값으로 정해진다. 관측 상한 아래라는 것은 필요조건일 뿐이고, 실제로 두 게이트가 번갈아 도는지는 분위수가 정한다
- [ ] 폴링 간격 — 알림 유실이 없는 구조이므로 이 값은 회복 지연 허용치만 본다. 다만 종료 발견과 미완 회수를 같은 주기가 나르므로 가장 빡빡한 것에 맞춘다
- [ ] `max_failures` — payload 전 일시 실패에만 적용된다. 왕복 시간이 정해지면 "포기까지 걸리는 시간"으로 다시 볼 수 있다

## 다 됐다고 판단하는 기준

- [ ] 짧은 발화 여럿이 토큰 임계를 넘으면 한 묶음으로 나간다
- [ ] 단일 발화가 토큰 임계를 넘으면 그 하나만으로 나가고, 발화 안에서 잘리지 않는다
- [ ] 미해결 attempt가 없고 새 확정 segment도 없으면 classifier·apply를 호출하지 않는다
- [ ] 회의 종료 시 평시 묶음을 모두 처리한 뒤 threshold 미달인 최종 tail이 정확히 한 번 나가고, 경계를 넘는 입력은 만들어지지 않는다
- [ ] 종료 backlog는 평시 token 묶음으로 반복 분할되고 threshold 미달인 마지막 tail만 종료 경계로 마감된다
- [ ] 같은 구간의 payload 전 retryable failure가 세 번째 총 실패에 도달하거나 `REJECTED_OUTPUT`이면 terminal 기록과 워터마크가 원자적으로 전진하고, 포기한 범위를 text 없이 찾을 수 있다
- [ ] 첫 snapshot 직전 `runKey`는 메모리에서만 발급되고, 첫 durable write 전 crash는 새 runKey와 classifier 재실행을 허용한다
- [ ] 첫 성공은 `PREPARED`를 직접 insert하고, 첫 payload 전 retryable failure만 `RETRYABLE_FAILURE`를 insert한다. Pre-snapshot block은 attempt 0개다
- [ ] 첫 번째·두 번째 payload 전 retryable failure는 `runKey`, note, range, count, failure reason을 durable 기록하고 `snapshotKey`, canonical bytes, `payloadHash`가 모두 null인 상태로 남는다
- [ ] payload 전 retry가 성공하면 같은 row가 `PREPARED`로 update되고 `snapshotKey`, canonical bytes, `payloadHash`가 모두 채워진다
- [ ] payload 필드 CHECK는 trio all-null 또는 all-non-null만 허용한다. `RETRYABLE_FAILURE`는 all-null, `PREPARED | UNKNOWN_APPLY_RESULT | PROCESSED`는 all-non-null, `ABANDONED | STALE`은 pre/post payload form을 모두 허용한다
- [ ] Note-scoped 인증·계약 오류는 포기되지 않고 progress `lane_status`·`lane_failure`와 경보로 드러나며, resume 전에 해당 note의 note-scoped 외부 호출이 없다
- [ ] snapshot에서 note를 찾지 못하면 watermark를 유지하고 해당 note lane이 `STOPPED_NOT_FOUND`로 종료·경보된다
- [ ] stale apply는 기존 attempt를 terminal로 닫고 다음 tick에서 새 snapshot·runKey를 쓰며, 같은 stale bytes를 recovery PUT하지 않는다
- [ ] 첫 snapshot 409는 attempt를 만들지 않고, payload 전 `RETRYABLE_FAILURE` retry의 snapshot 409는 row를 `STALE(NULL)`로 닫고 `PREPARED`나 apply attempt를 만들지 않는다
- [ ] apply 결과가 미확정이면 재시작 뒤에도 classifier를 다시 호출하지 않고 같은 runKey·canonical bytes로 결과를 확정한다
- [ ] durable payload 저장 직후와 PUT 전송 직후에 각각 종료되어도 `PREPARED`를 GET-first로 복구하고, GET 404에서만 같은 bytes를 PUT한다
- [ ] recovery GET 200은 응답 `payloadHash`가 durable attempt hash와 같을 때만 terminal 결과를 수용한다. Hash mismatch는 `BLOCKED_CONTRACT`, watermark 유지, attempt 보존이다
- [ ] `PREPARED | UNKNOWN_APPLY_RESULT`는 recovery GET-first이고 classifier 호출 수가 0이다. `RETRYABLE_FAILURE`만 같은 runKey로 snapshot·classifier를 다시 실행한다
- [ ] `PREPARED` 이후에는 `RETRYABLE_FAILURE`로 되돌아가지 않고 `max_failures`를 소비하지 않는다. PUT connect failure는 `PREPARED`를 유지하고, ambiguous write/read/apply 5xx는 `UNKNOWN_APPLY_RESULT`로 간다
- [ ] apply 단계에서 auth·contract block이 나면 `PREPARED` attempt를 보존한 채 lane을 차단하고, 명시 resume 뒤에는 classifier 없이 recovery GET-first로 돌아온다
- [ ] 각 execution cycle은 fresh 8초 deadline을 갖지만 `RETRYABLE_FAILURE` count는 같은 attempt row에 누적된다
- [ ] `LIVE_CONTEXT_ENABLED=false`면 discovery·segments·snapshot·model·apply·recovery 호출이 모두 0회이고, 활성화된 한 tick의 global discovery는 최대 1회다
- [ ] Global discovery gate 후 note를 처리하며, `PREPARED | UNKNOWN_APPLY_RESULT`는 note 안에서 segments·snapshot·model·apply보다 recovery GET을 먼저 호출한다
- [ ] Global discovery 5xx·connect·read timeout/error는 discovery empty set·관측성 신호로 남고 local pending note는 계속하며, global auth·contract·schema 실패는 note-scoped 호출·lane mutation 0회로 tick을 종료한다
- [ ] Persisted boundary가 없을 때 discovery max·active/ended와 뒤의 segments·snapshot이 새 segment 확정 또는 active→ended race로 달라져도 정상 처리하고, discovery 자체 정합성 위반만 차단한다
- [ ] Segments·snapshot은 note·range·sequence·boundary 규칙을 각 요청 시점에 검증하고, active segments 후 ended snapshot이 되면 종료 경계를 classifier 전에 저장한다
- [ ] 한 번 저장한 종료 경계는 그 뒤 discovery·segments·snapshot의 active·null·다른 경계·max 감소·증가·경계 초과 segment로 완화되지 않고, watermark는 항상 경계 이하다
- [ ] `BoundaryTransition` 재생은 row 없음·null boundary·same boundary·different boundary·`watermark > B`를 row lock 안에서 구분하고 lane·failure·attempt를 보존한다
- [ ] Segments page에서 boundary를 처음 보면 `save_boundary` 직전에 별도 fresh 8초 boundary-persistence cycle을 시작하고, 성공한 뒤 snapshot 직전에 다시 fresh 8초 execution cycle을 시작한다
- [ ] Page boundary save가 8초를 거의 모두 쓰고 성공해도 뒤의 snapshot은 남은 시간이 아니라 독립된 fresh 8초 scope를 받는다
- [ ] Page boundary-persistence cycle의 hang·commit ack timeout은 최대 1초 exact `BoundaryTransition`만 reconcile하고 끝나며 classifier·`PREPARED`·apply는 모두 0회다
- [ ] Snapshot에서 처음 본 boundary는 기존 snapshot execution scope 안에서 저장하고, save ack timeout은 exact boundary만 reconcile한 뒤 그 cycle을 끝낸다
- [ ] Discovery에 없는 local pending note도 기존 note-scoped segments API로 재개하고, `PREPARED | UNKNOWN_APPLY_RESULT`는 segments 없이 recovery GET-first로 재개한다
- [ ] Discovery ID와 `pending_note_ids()`의 합집은 note당 한 번만 잠금·처리되고, 차단·종료 lane은 lock 안의 재확인 후 note-scoped segments·snapshot·apply·recovery 호출이 0회다
- [ ] 한 note의 일반 `Exception`은 다음 note 처리를 막지 않고, cancellation은 tick이나 worker 상위로 재전파된다
- [ ] Own 8초 deadline 후 reconciliation은 repository await 전의 정확한 `DurableTransition`만 최대 1초 DB-only로 replay하고, 내부 `TimeoutError`나 외부 cancellation을 own deadline으로 오인하지 않는다
- [ ] External-await own timeout을 예측한 retry·unknown intent만 `CYCLE_TIMEOUT`을 쓰고, repository ack timeout은 기존 `Boundary | RetryFailure | Prepared | Terminal | LaneBlock | Unknown` intent의 exact failure·result·count를 바꾸지 않고 replay한다
- [ ] 일반 `LiveRetryableError`로 만든 retry save의 ack timeout은 원래 failure와 exact count를 replay하고 `CYCLE_TIMEOUT`으로 치환하지 않는다
- [ ] Apply error로 만든 `UNKNOWN_APPLY_RESULT` save의 ack timeout은 원래 exact failure를 보존한다
- [ ] 첫 payload 전 own timeout은 count 1·`CYCLE_TIMEOUT`의 `RETRYABLE_FAILURE`를 남기고, 같은 범위의 own timeout이 세 번 반복되면 exact `ABANDONED`·watermark를 commit한 뒤 네 번째 외부 호출을 만들지 않는다
- [ ] `PREPARED` attempt의 apply PUT에서 own timeout이 나면 `UNKNOWN_APPLY_RESULT`·`CYCLE_TIMEOUT`을 남기고 다음 tick은 recovery GET-first로 시작한다
- [ ] Recovery GET 404 후 same PUT에서 own timeout이 나면 같은 attempt를 `UNKNOWN_APPLY_RESULT`·`CYCLE_TIMEOUT`으로 남기고 다음 tick에서 다시 recovery GET-first로 확인한다
- [ ] `PREPARED` commit ack timeout은 retry row를 만들지 않고 다음 tick에서 GET-first로 가며, `PROCESSED` ack timeout은 `UNKNOWN_APPLY_RESULT`로 회귀하지 않는다
- [ ] 세 번째 failure의 `ABANDONED` ack timeout은 같은 terminal을 replay하고 네 번째 외부 호출을 만들지 않으며, `UNKNOWN_APPLY_RESULT` ack timeout도 같은 UNKNOWN transition만 replay한다
- [ ] Reconciliation이 1초를 넘으면 더 기다리지 않고 task·cancellation leak 없이 종료하며, reconciliation 실패를 성공으로 세지 않는다
- [ ] Persistence fake는 production과 같은 `watermark <= boundary`와 lane·attempt transition invariant를 강제하고 잘못된 fixture도 거부한다
- [ ] 독립 PostgreSQL engine 두 개로 claimed body를 cancellation한 뒤 다른 session이 같은 advisory lock을 유한 시간 안에 재취득한다
- [ ] 독립 PostgreSQL engine 두 개로 advisory lock 취득 SELECT의 ack cancellation·timeout·예외를 각각 재현하면 미확정 connection이 폐기되고, 다른 engine이 같은 lock을 재취득하며 새 backend PID와 ghost lock 없음을 확인한다
- [ ] `pg_try_advisory_lock` 취득 결과 `False`가 정상적으로 도착하면 connection을 poison하지 않는다
- [ ] Advisory unlock timeout·`False`·예외는 connection을 invalidate하거나 detach·physical close하고, 다음 checkout이 새 backend PID를 쓰며 ghost lock이 없다
- [ ] `PgSingleFlight`·`PgTurnLock` acquisition cleanup·release는 시작값 1초의 총 cleanup 예산 안에서 끝나고, 원 error·cancellation은 cleanup 후 재전파되며 정상 body의 cleanup 실패는 호출자에게 드러난다
- [ ] Python과 Kotlin이 NFC·timestamp·number 반례와 RFC 8785 golden bytes·SHA-256에 합의하고 recovery PUT이 최초 bytes와 같다
- [ ] 폴링이 중단됐다 재개되면 워터마크부터 이어지고 같은 구간이 두 번 처리되지 않는다
- [ ] 밀린 구간이 커도 평시 묶음 크기로 나뉘어 나가고, 워터마크가 실제 처리 지점까지만 전진한다
- [ ] 인스턴스가 둘일 때 같은 회의가 동시에 처리되지 않는다
- [ ] 어느 임계가 묶음을 마감했는지를 지표로 구분할 수 있다
