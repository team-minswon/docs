좋아. 이건 **Webhook Delivery System**이라고 보면 돼.

핵심은 이거야.

> Webhook을 “한 번 HTTP 요청 보내는 것”으로 보면 안 되고,
> **전송해야 할 작업을 DB에 저장하고, 성공할 때까지 일정 정책에 따라 재시도하는 durable job**으로 봐야 한다.

초기 인프라는 **DB + Scheduler + Dispatcher**로 충분해.

---

# 1. 전체 구조

초기 버전은 이렇게 만들면 돼.

```text id="h8ph17"
PostgreSQL
- webhook_events
- webhook_deliveries
- webhook_attempts

Spring API Server
- Webhook Event 생성
- Webhook Delivery 생성
- Scheduler/Poller
- Dispatcher

Customer Server
- Webhook 수신 URL
```

전체 흐름:

```mermaid id="hhycv9"
flowchart TD
    A[AI Detection 완료] --> B[Detection 결과 저장]
    B --> C[Webhook Event 생성]
    C --> D[활성 Webhook Endpoint 조회]
    D --> E[Webhook Delivery 생성 status=pending]
    E --> F[Webhook Scheduler]

    F --> G{next_attempt_at <= now?}
    G -->|아니오| F
    G -->|예| H[Delivery claim]

    H --> I[Webhook Dispatcher]
    I --> J[Customer Server로 POST]
    J --> K{2xx 응답?}

    K -->|성공| L[status=delivered]
    K -->|실패| M{재시도 가능?}

    M -->|가능| N[next_attempt_at 계산 status=pending]
    M -->|불가| O[status=dead]
```

여기서 중요한 건 **“다시 보내야 하는 시각”을 DB에 저장한다**는 점이야.

```text id="g6spw5"
next_attempt_at
```

이 값이 현재 시간보다 과거거나 같으면 다시 전송 대상이 된다.

---

# 2. 필요한 테이블

## webhook_events

“무슨 이벤트가 발생했는가”를 저장한다.

```text id="uz3qte"
webhook_events
- id
- project_id
- event_type
- payload
- created_at
```

예:

```json id="g38hjl"
{
  "id": "evt_01J...",
  "type": "detection.succeeded",
  "data": {
    "detectionId": "det_01J...",
    "result": {
      "aiGenerated": true,
      "confidence": 0.94
    }
  }
}
```

---

## webhook_deliveries

“이 이벤트를 이 endpoint로 보내야 한다”는 전송 작업이다.

```text id="ypkwk1"
webhook_deliveries
- id
- event_id
- endpoint_id
- status
- attempt_count
- next_attempt_at
- delivered_at
- dead_at
- last_error
- created_at
- updated_at
```

상태는 이렇게 잡으면 된다.

```text id="xrhj0k"
pending
processing
delivered
dead
```

---

## webhook_attempts

실제 HTTP 전송 시도 이력이다.

```text id="ca7k8h"
webhook_attempts
- id
- delivery_id
- attempt_no
- status_code
- response_body
- error_message
- latency_ms
- created_at
```

이걸 남겨야 나중에 대시보드에서 이렇게 보여줄 수 있어.

```text id="m38u8p"
1차 시도: 500, 320ms
2차 시도: timeout
3차 시도: 200 OK
```

---

# 3. 왜 DB에 저장하나?

Webhook은 반드시 **유실되면 안 되는 이벤트**에 가까워.

예를 들어 `detection.succeeded` 이벤트가 발생했는데 고객 서버가 잠시 죽어 있었어.
그때 그냥 한 번 보내고 끝내면 고객은 결과를 못 받아.

그래서 DB에 이렇게 저장한다.

```text id="e9forh"
event는 발생했다.
이 endpoint로 보내야 한다.
아직 성공하지 않았다.
다음 시도는 5분 뒤다.
```

이 정보가 DB에 있으면 API 서버가 재시작돼도 다시 보낼 수 있다.

즉:

```text id="hxg8iz"
webhook_deliveries 테이블 = durable queue
```

라고 보면 된다.

---

# 4. 지수적 백오프란?

실패할 때마다 재시도 간격을 점점 늘리는 방식이야.

예:

```text id="ls8q9v"
1차 실패 후 1분 뒤 재시도
2차 실패 후 5분 뒤 재시도
3차 실패 후 30분 뒤 재시도
4차 실패 후 2시간 뒤 재시도
5차 실패 후 12시간 뒤 재시도
그 이후 dead 처리
```

또는 정석적인 지수 백오프는 이런 식이다.

```text id="n33is9"
delay = baseDelay * 2^attempt
```

예를 들어 `baseDelay = 1분`이면:

```text id="da5e17"
1분
2분
4분
8분
16분
32분
```

하지만 실제 서비스에서는 보통 너무 기계적으로 두 배씩 늘리기보다는, 사람이 이해하기 쉬운 배열을 많이 쓴다.

```kotlin id="ytuvn0"
val retryDelays = listOf(
    Duration.ofMinutes(1),
    Duration.ofMinutes(5),
    Duration.ofMinutes(30),
    Duration.ofHours(2),
    Duration.ofHours(12),
)
```

초기에는 이게 제일 편해.

---

# 5. Jitter도 넣는 게 좋다

지수적 백오프만 쓰면 문제가 하나 있어.

고객 서버가 10분 동안 죽어 있다가 복구됐다고 해보자.
그동안 실패한 webhook들이 모두 같은 시간에 재시도되면, 복구된 고객 서버에 한 번에 요청이 몰린다.

이걸 **Thundering Herd**라고 해.

그래서 재시도 시간에 약간의 랜덤 값을 섞는다.

```text id="g6evqw"
1분 + 랜덤 0~30초
5분 + 랜덤 0~60초
30분 + 랜덤 0~5분
```

예:

```kotlin id="kgvn8m"
fun calculateNextAttemptAt(attemptCount: Int): Instant? {
    val baseDelay = when (attemptCount) {
        0 -> Duration.ofMinutes(1)
        1 -> Duration.ofMinutes(5)
        2 -> Duration.ofMinutes(30)
        3 -> Duration.ofHours(2)
        4 -> Duration.ofHours(12)
        else -> return null
    }

    val jitterSeconds = Random.nextLong(0, minOf(baseDelay.seconds / 10, 300))
    return Instant.now().plus(baseDelay).plusSeconds(jitterSeconds)
}
```

`return null`이면 더 이상 재시도하지 않고 `dead` 처리하면 된다.

---

# 6. Scheduler/Poller는 어떻게 동작하나?

Spring에서 초기에는 `@Scheduled`로 충분해.

```kotlin id="qf5ypk"
@Component
class WebhookDeliveryScheduler(
    private val webhookDeliveryService: WebhookDeliveryService,
) {
    @Scheduled(fixedDelay = 10_000)
    fun dispatchPendingDeliveries() {
        webhookDeliveryService.dispatchPendingDeliveries(limit = 100)
    }
}
```

10초마다 DB에서 보낼 대상을 찾는다.

```sql id="fxevnf"
SELECT *
FROM webhook_deliveries
WHERE status = 'pending'
  AND next_attempt_at <= now()
ORDER BY next_attempt_at ASC
LIMIT :limit
FOR UPDATE SKIP LOCKED;
```

여기서 핵심은 `FOR UPDATE SKIP LOCKED`야.

이걸 쓰면 Scheduler 인스턴스가 여러 개 떠 있어도 같은 delivery를 동시에 가져가지 않는다.

---

# 7. 실제 전송 흐름

중요한 포인트가 있어.

> DB 트랜잭션 안에서 고객 서버로 HTTP 요청을 보내면 안 된다.

외부 HTTP는 느릴 수 있고, timeout이 날 수도 있어.
그동안 DB lock을 잡고 있으면 안 좋아.

그래서 흐름을 둘로 나눠야 해.

```mermaid id="rkqlyh"
sequenceDiagram
    participant Scheduler as Scheduler
    participant DB as PostgreSQL
    participant Dispatcher as Dispatcher
    participant Customer as Customer Server

    Scheduler->>DB: pending delivery 조회 FOR UPDATE SKIP LOCKED
    Scheduler->>DB: status=processing 변경
    Scheduler-->>DB: transaction commit

    Scheduler->>Dispatcher: delivery 전달
    Dispatcher->>Customer: POST webhook
    Customer-->>Dispatcher: 500 or timeout

    Dispatcher->>DB: webhook_attempt 저장
    Dispatcher->>DB: next_attempt_at 계산 후 status=pending
```

즉:

```text id="g92l9w"
1. DB에서 보낼 delivery를 claim한다.
2. status를 processing으로 바꾼다.
3. 트랜잭션을 끝낸다.
4. 고객 서버로 HTTP 요청을 보낸다.
5. 결과에 따라 delivered 또는 pending/dead로 저장한다.
```

---

# 8. 성공과 실패 판단

Webhook은 보통 **2xx 응답이면 성공**으로 본다.

```text id="zyw76k"
200 OK
201 Created
202 Accepted
204 No Content
```

이런 응답은 성공 처리:

```text id="s1xy4q"
status = delivered
delivered_at = now
```

실패는 이렇게 나눈다.

| 상황                 | 처리                  |
| ------------------ | ------------------- |
| 5xx                | 재시도                 |
| timeout            | 재시도                 |
| connection refused | 재시도                 |
| DNS 오류             | 재시도                 |
| 429                | `Retry-After` 참고 가능 |
| 400                | 보통 재시도 안 함          |
| 401/403            | 보통 재시도 안 함          |
| 404/410            | 보통 재시도 안 함          |

초기에는 단순하게:

```text id="o7bp31"
2xx → delivered
그 외 → 재시도
최대 횟수 초과 → dead
```

로 시작해도 된다.

조금 더 나아가면 4xx는 바로 dead 처리해도 된다.

---

# 9. HMAC 서명은 전송할 때마다 새로 만든다

재시도할 때도 payload는 같을 수 있지만, timestamp는 새로 찍는 게 좋다.

```http id="ae8xdo"
X-Realillust-Event-Id: evt_01J...
X-Realillust-Timestamp: 1782530000
X-Realillust-Signature: v1=...
```

서명 대상:

```text id="mpty61"
timestamp + "." + rawBody
```

재시도할 때마다:

```text id="sl6pam"
새 timestamp 생성
새 signature 생성
같은 eventId 사용
```

이렇게 하면 고객은 같은 이벤트가 재전송된 것인지 알 수 있고, replay attack도 방어할 수 있다.

---

# 10. 인프라 구성 초기 버전

초기에는 이 정도면 충분해.

```mermaid id="osg0xb"
flowchart LR
    API[Spring API Server] --> DB[(PostgreSQL)]
    API --> Worker[AI Worker]

    API --> WE[webhook_events]
    API --> WD[webhook_deliveries]

    Scheduler[Spring Scheduler] --> DB
    Scheduler --> Dispatcher[Webhook Dispatcher]
    Dispatcher --> Internet[Internet]
    Internet --> Customer[Customer Webhook URL]

    Dispatcher --> Attempts[webhook_attempts]
    Attempts --> DB
```

실제로는 Scheduler와 Dispatcher를 API Server 안에 둬도 된다.

```text id="kjnpg6"
Spring API Server
- REST API
- Detection Service
- Webhook Event Service
- Webhook Scheduler
- Webhook Dispatcher
```

이러면 배포 단위가 단순해진다.

---

# 11. 인프라 구성 성장 버전

트래픽이 늘어나면 Scheduler/Dispatcher를 분리한다.

```mermaid id="qmaeua"
flowchart LR
    API[API Server] --> DB[(PostgreSQL)]
    API --> Q[Webhook Queue]

    Q --> Dispatcher1[Webhook Dispatcher 1]
    Q --> Dispatcher2[Webhook Dispatcher 2]
    Q --> Dispatcher3[Webhook Dispatcher 3]

    Dispatcher1 --> Customer[Customer Servers]
    Dispatcher2 --> Customer
    Dispatcher3 --> Customer

    Dispatcher1 --> DB
    Dispatcher2 --> DB
    Dispatcher3 --> DB
```

더 커지면 DB polling 대신 delayed queue를 쓴다.

```text id="acbcz3"
Redis ZSet delayed queue
RabbitMQ delayed message
AWS SQS Delay Queue
Cloud Tasks
Kafka retry topic
```

---

# 12. Redis ZSet으로 delayed queue를 만들 수도 있음

DB polling이 부담되면 Redis Sorted Set을 쓸 수 있어.

```text id="tm43oo"
key: webhook:delayed
score: nextAttemptAt timestamp
value: deliveryId
```

실패하면:

```text id="lxvstg"
ZADD webhook:delayed {nextAttemptAtEpochMs} {deliveryId}
```

Dispatcher는 현재 시간보다 score가 작은 것만 가져온다.

```text id="sdb0zq"
ZRANGEBYSCORE webhook:delayed -inf now LIMIT 0 100
```

하지만 초기에는 Redis ZSet까지 안 가도 돼.
DB + Scheduler가 더 이해하기 쉽고 운영도 편하다.

---

# 13. 상태 전이

Webhook delivery 상태는 이렇게 움직인다.

```mermaid id="lo2sjf"
stateDiagram-v2
    [*] --> pending
    pending --> processing: scheduler claim
    processing --> delivered: 2xx response
    processing --> pending: retryable failure
    processing --> dead: max attempts exceeded
    dead --> pending: manual replay
    delivered --> pending: manual replay optional
```

수동 재전송을 지원하려면 `dead`에서 다시 `pending`으로 바꾸고 `next_attempt_at = now()`로 두면 된다.

---

# 14. 구현 의사코드

## pending claim

```kotlin id="t6fn6j"
@Transactional
fun claimPendingDeliveries(limit: Int): List<WebhookDelivery> {
    val deliveries = webhookDeliveryRepository.findPendingForUpdateSkipLocked(
        now = Instant.now(),
        limit = limit
    )

    deliveries.forEach { it.markProcessing() }

    return deliveries
}
```

## dispatch

```kotlin id="l3ku8f"
fun dispatch(delivery: WebhookDelivery) {
    val startedAt = Instant.now()

    try {
        val response = webhookHttpClient.post(
            url = delivery.endpoint.url,
            headers = signatureHeaders(delivery),
            body = delivery.event.payload
        )

        val latencyMs = Duration.between(startedAt, Instant.now()).toMillis()

        webhookAttemptRecorder.record(
            deliveryId = delivery.id,
            attemptNo = delivery.attemptCount + 1,
            statusCode = response.statusCode,
            latencyMs = latencyMs,
            responseBody = response.body.take(4096)
        )

        if (response.statusCode in 200..299) {
            markDelivered(delivery.id)
        } else {
            handleFailure(delivery.id, "HTTP ${response.statusCode}")
        }
    } catch (e: Exception) {
        handleFailure(delivery.id, e.message ?: "Webhook dispatch failed")
    }
}
```

## failure 처리

```kotlin id="6iq5a7"
@Transactional
fun handleFailure(deliveryId: WebhookDeliveryId, error: String) {
    val delivery = webhookDeliveryRepository.getById(deliveryId)

    val nextAttemptAt = calculateNextAttemptAt(delivery.attemptCount)

    if (nextAttemptAt == null) {
        delivery.markDead(error)
    } else {
        delivery.markPending(
            nextAttemptAt = nextAttemptAt,
            lastError = error,
        )
    }

    webhookDeliveryRepository.save(delivery)
}
```

---

# 15. 초기 추천 정책

너희 초기 버전은 이 정도로 가면 돼.

```text id="nz7fnd"
전송 성공 조건:
- HTTP 2xx

재시도 조건:
- timeout
- connection error
- DNS error
- HTTP 5xx
- HTTP 429

재시도 안 하는 조건:
- HTTP 400
- HTTP 401
- HTTP 403
- HTTP 404
- HTTP 410

재시도 횟수:
- 최대 5회

재시도 간격:
- 1분
- 5분
- 30분
- 2시간
- 12시간

Jitter:
- 각 delay의 0~10% 랜덤 추가

최종 실패:
- status=dead
- dashboard에서 manual replay 가능
```

---

# 16. 최종 정리

질문에 대한 답은 이거야.

> Webhook을 받을 때까지 계속 보내려면, 전송 작업을 DB에 저장하고, 실패할 때마다 `attempt_count`와 `next_attempt_at`을 갱신한다. Scheduler가 `next_attempt_at <= now`인 작업을 주기적으로 가져와 Dispatcher로 전송하고, 성공하면 `delivered`, 최대 재시도 초과 시 `dead`로 바꾼다.

초기 인프라는 이걸 추천해.

```text id="frfr63"
PostgreSQL
+ Spring @Scheduled
+ Webhook Dispatcher
+ HMAC Signature
+ Exponential Backoff with Jitter
```

한 문장으로 줄이면:

> **DB를 durable queue로 쓰고, `next_attempt_at` 기반 Scheduler/Poller가 지수적 백오프로 재시도하는 구조가 초기 Webhook 인프라로 가장 현실적이다.**
