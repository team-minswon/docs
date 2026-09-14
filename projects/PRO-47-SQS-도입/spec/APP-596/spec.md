# SQS 발행·수신 배선 (Spring Cloud AWS)

> 아웃박스 행이 큐로 나가고 큐에서 받아 처리되는 배선을 세운다. [APP-589](../APP-589/spec.md) 를 접고 그 범위를 받는다. **큐·DLQ·IAM 은 이미 서 있다.**

- 이슈: [APP-596](https://linear.app/minswon/issue/APP-596)
- 프로젝트: [PRO-47 SQS 도입](../../prd.md)
- 영향받는 서비스: heymoa-server
- 계약 변경: 없음. 메시지 봉투도 `MessageProducer` 포트도 안 바뀐다
- 근거 계약·ADR: 없음
- 읽은 문서: docs `docs/pro-47/sqs-adoption @ aab6d16` · heymoa-server `feat/app-589/sqs-queues-and-wiring @ 4ce1de33` · [APP-589 infra](../APP-589/infra.md) · [큐 규격](../../docs/큐-규격.md) · [통합 테스트](../../docs/통합-테스트.md)

## 앞선 이슈에서 무엇이 남고 무엇이 접혔나

**[APP-589](../APP-589/spec.md) 의 판단은 대부분 살아 있다.** 큐를 가르는 기준, 둘 다 Standard 로 가는 이유, 봉투 넷, 큐 URL 을 기동 때 안 푸는 이유 — 전부 그대로다. 뒤집힌 것은 **「`spring-cloud-aws` 를 안 쓴다」 하나**다.

### 남는 것 — 다시 안 만든다

| | 상태 |
|---|---|
| `heymoa-outbound` · `heymoa-media` + DLQ 둘 | **계정에 실물.** 2026-09-14 실측이 [infra.md](../APP-589/infra.md) 와 일치 |
| 태스크 롤의 `SqsOutboxQueues` 권한 (`GetQueueUrl` 포함) | **붙어 있다.** 본 큐 `allowed`, DLQ `implicitDeny` 확인 |
| `MessageProducer` · `ProduceMessageCommand` · `OutboxMessage` | 포트. 그대로 쓴다 |
| `application.yml` 의 큐 이름 | 키만 옮긴다 |
| `maxHeapSize` | **아직 미커밋.** 이 브랜치로 옮긴다 |

### 접는 것 — 243줄 + 검사 147줄

| 파일 | 줄 | 들고 있던 것 |
|---|---|---|
| `SqsMessageListener` | 151 | `SmartLifecycle` · 폴링 루프 · 소비자 그룹핑 · 역직렬화 · ack/삭제 · 종료 |
| `SqsConfig` | 59 | 클라이언트 lazy 빌드 · 타임아웃 · 테스트 엔드포인트 시임 |
| `SqsQueueUrls` | 33 | 이름 → URL 해석과 성공분 캐시 |
| `SqsMessageListenerIT` | 147 | 위 셋을 지키는 검사 |

**전부 배선이다.** 이 레포의 이벤트가 아니라 SQS 의 수신 규약을 다시 구현한 것이다.

**그리고 아무도 안 쓴다.** `src/main` 에 `MessageConsumer` 구현이 **0건**, `MessageProducer` 를 부르는 곳도 **0건**(KDoc 언급 하나뿐)이다. 소비자가 없으니 폴링 스레드조차 안 뜬다 — 유일한 사용처가 그 IT 다.

**그래서 지금이 가장 싸다.** 쓰는 사람이 APP-590·591 인데 둘 다 아직 안 쓰였다.

## 설계

### 바꾸는 것은 어댑터 하나다

```mermaid
flowchart TD
    subgraph app["application — 안 바뀐다"]
        MP["MessageProducer"]
        MC["MessageConsumer"]
        OM["OutboxMessage"]
    end
    subgraph infra["infra/sqs — 여기만 바뀐다"]
        SP["SqsMessageProducer<br/>SqsTemplate"]
        SL["SqsMessageListener<br/>@SqsListener"]
    end
    MP --> SP
    SL --> MC
    SP -->|"SendMessage"| Q(("SQS"))
    Q -->|"ReceiveMessage"| SL
```

포트가 안 바뀌므로 **부르는 쪽 코드가 한 줄도 안 바뀐다.**

| 지금 | 뒤 |
|---|---|
| `SqsMessageListener` (폴링 루프) | `@SqsListener` |
| `SqsQueueUrls` (이름→URL) | 컨테이너가 든다 |
| `SqsConfig` | **타임아웃·테스트 엔드포인트만 남기거나 지운다** |
| `SqsMessageProducer` (`SqsClient` + Jackson) | `SqsTemplate` 위로 |
| `MessageConsumer` 인터페이스 | **남길지 없앨지 정한다** |
| `aws.sqs.*` | `spring.cloud.aws.sqs.*` |

### 받은 메시지가 지나는 길

```mermaid
flowchart TD
    R["ReceiveMessage"] --> P{"역직렬화"}
    P -->|"실패"| X1["로그만 · 안 지운다"]
    P --> T{"eventType 에<br/>소비자가 있나"}
    T -->|"없다"| X2["던진다 · 안 지운다"]
    T --> C["consume()"]
    C -->|"성공"| D["DeleteMessage"]
    C -->|"던짐"| X3["ack 안 함 · 안 지운다"]
    X1 --> RD["visibility 만료 → 재배달"]
    X2 --> RD
    X3 --> RD
    RD -->|"maxReceiveCount 3 초과"| DLQ["DLQ"]
```

**지우는 길이 하나뿐이다** — `consume()` 이 성공한 경우. 나머지는 전부 재배달로 간다.

### 이게 같이 닫는 미정 넷

APP-589 가 못 닫고 남긴 것들인데 **전부 executor 를 직접 둔 결과**였다.

- executor 큐 용량
- 가득 찼을 때 ACK 할지 말지
- 종료 때 대기 작업 처리
- **배압이 큐에서 메모리 executor 로 숨는 것** — SQS 는 비어 있는데 실제 일은 밀린다

「리스너 스레드에서 무거운 일을 하면 visibility 가 만료된다」를 피하려던 자리다. **리스너 컨테이너가 배압을 자기가 들므로** 앞의 셋이 설정 항목이 된다.

**넷째(visibility)는 안 없어진다.** 아래 「Standard 에는 visibility 자동 연장이 없다」를 보라 — 소비자가 오래 걸리는 문제는 그대로 남고 APP-591 이 푼다.

덤으로 **long polling 대기(20s) vs `apiCallAttemptTimeout`** 충돌도 컨테이너가 자기 클라이언트 설정으로 든다.

### 버전

| | |
|---|---|
| 레포 | Spring Boot **3.5.16** · AWS SDK v2 **2.31.24** · Kotlin 2.3.21 · Java 21 |
| 쓸 것 | `io.awspring.cloud:spring-cloud-aws-dependencies:` **3.4.2** — 3.x 최신, parent 가 `spring-cloud-dependencies-parent:4.3.1` |
| 그 BOM 이 핀하는 SDK | **2.31.78** |

**Spring Cloud AWS 4.1.1 은 Boot 4.x 용이라 이 레포가 아니다.**

BOM 둘이 SDK 버전을 다르게 잡는다 — **import 순서를 정하는 것이 결정 하나다.**

### ⚠ S3 autoconfig 가 따라온다

`starter-sqs` → `starter` → **`spring-cloud-aws-autoconfigure`** 로 딸려 오고, 그 jar 의 `AutoConfiguration.imports` 에 **서비스 전부가 들어 있다.** 조건을 열어 봤다.

| AutoConfiguration | 조건 | 이 레포에서 |
|---|---|---|
| `SqsAutoConfiguration` | `@ConditionalOnClass(SqsAsyncClient)` | **뜬다** — 의도한 것 |
| `S3AutoConfiguration` | `@ConditionalOnClass(S3Client)` | **뜬다** — 레포에 `awssdk:s3` 가 있다 ⚠ |
| `SesAutoConfiguration` | `@ConditionalOnClass(SesClient)` — **v1** | 안 뜬다. 레포는 `sesv2` |
| `S3CrtAsyncClient` · `S3TransferManager` | 각 CRT·TM 클래스 | 안 뜬다 |

**`S3Client` · `S3Presigner` 빈이 의도 없이 생긴다.** 레포의 S3 어댑터 셋(`S3AudioObjectStore` · `S3MergedAudioStore` · `S3MergedAudioSource`)은 클라이언트를 **빈이 아니라 클래스 안 `by lazy` 로** 만들므로 충돌은 안 나지만 둘이 생긴다.

- 아무도 안 쓰는 빈이 컨텍스트마다 하나씩 — **검사가 컨텍스트를 여러 벌 캐시하므로 힙이다**
- autoconfig 가 리전·자격증명을 스스로 찾으려 하다 **기동을 깰 수 있다**

**`spring.autoconfigure.exclude` 로 막는다.** 방식을 정하는 것이 결정 하나다.

## SES · S3 는 안 옮긴다

Spring Cloud AWS 를 쓰자는 제안은 셋을 다 옮기자는 것이었다. **SQS 만 옮긴다.**

| | 판정 | 근거 |
|---|---|---|
| **S3** | 안 바꾼다 | 권장형이 「starter 로 client 설정, 호출은 `S3Client` 직접」인데 **지금 코드가 그것이다.** autoconfig 빈 하나 얻자고 의존이 는다 |
| **SES** | 안 바꾼다 | **역행이다.** 아래 |

**SES 를 옮기면 v2 에서 v1 로 내려간다.** `spring-cloud-aws-ses:3.4.2` 를 열어 보면 클래스가 둘뿐이고(`SimpleEmailServiceMailSender` · `SimpleEmailServiceJavaMailSender`), 바이트코드가 `software.amazon.awssdk.services.ses.model.*` 와 `SesClient` 를 부른다 — **SES v1 API** 다. 지금 `SesInvitationEmailSender` 는 `SesV2Client` 를 쓴다.

거기에 `SimpleMailMessage` 는 **text 단일**이다. 지금 보내는 html+text 멀티파트를 MailSender 로 보내려면 `SimpleEmailServiceJavaMailSender` → MIME → `SendRawEmail` 로 가야 한다. **지금은 v2 `simple` content 로 한 번에 보낸다.**

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| APP-589 를 머지하고 나중에 바꾼다 | 죽은 코드를 머지했다 지우는 왕복이 생긴다. **CI 도 한 번 더 돈다** |
| 지금 루프를 그대로 둔다 | 미정 넷이 남고, **소비자를 둘 쓰고 나면 바꾸는 값이 커진다** |
| S3·SES 도 같이 옮긴다 | S3 는 차이가 없고 SES 는 v1 로 내려간다. 위 표 |
| `SqsTemplate` 만 쓰고 리스너는 직접 든다 | 없애려는 151줄이 리스너 쪽이다. 절반만 바꾸면 스타일이 둘 된다 |
| Spring Cloud AWS 4.x | Boot 4.x 용. 이 레포는 3.5.16 |

## 범위 밖

| 뺀 것 | 왜 |
|---|---|
| **큐 · DLQ · IAM 생성** | **이미 섰다.** [infra.md](../APP-589/infra.md) 가 기록이고 실측으로 일치 확인 |
| S3 · SES 이전 | 위 표. **판정이 「안 한다」이지 「나중에」가 아니다** |
| 메시지 봉투 계약 | `eventId` · `eventType` · `aggregateId` · `payload` 넷 그대로 |
| 아웃박스 | 발행 실패 시 재시도·격리는 [APP-587](../APP-587/spec.md) 그대로 |
| 알람 | [infra.md](../APP-589/infra.md) 의 「알람 — 보류」 그대로 |

## 실패와 되돌리기

**되돌리기가 싸다.** 포트가 안 바뀌므로 어댑터를 되돌리면 끝이고, 스키마도 큐도 IAM 도 안 건드린다.

**새로 생기는 위험은 autoconfig 가 안 보이는 값을 잡는 것이다.** 지금은 타임아웃도 URL 해석 시점도 코드에 적혀 있다. 컨테이너가 그것을 들면 **기본값이 무엇인지 안 보인다** — 특히 APP-589 가 명시적으로 정한 둘이 그렇다.

| APP-589 가 정한 성질 | 지켜지나 | 근거 |
|---|---|---|
| 큐 URL 을 **기동 때 해석하지 않는다** (권한 없어도 앱이 뜬다) | **❌ 깨졌다** | 아래 |
| long polling 대기보다 짧은 호출 상한을 두지 않는다 | **✅ 충돌할 짝이 없다** | 우리가 클라이언트 상한을 안 박고 SDK 기본 read timeout(30초)이 대기보다 길다 |

### ❌ SQS 가 기동 의존이 됐다 — 뒤집힌 결정

`AbstractSqsMessageSource.doStart()` 가 `resolveQueueAttributes().join()` 으로 **기동 중 `GetQueueUrl` 완료를 기다린다.** SQS 가 안 닿거나 권한이 없으면 예외가 lifecycle 로 전파돼 **컨텍스트가 안 뜬다.**

실측했다 — 닫힌 포트를 가리키면 `QueueAttributesResolvingException` 이 나고 `start()` 가 터진다.

**APP-589 의 「큐 권한을 뺀 채 기동해도 앱이 뜬다」는 이제 성립하지 않는다.** Postgres·Valkey 와 같은 등급의 기동 의존이 됐다.

**그대로 받는다.** 그 성질의 원래 동기는 「IAM 이 늦어도 코드를 먼저 배포한다」였는데 **큐와 권한이 이미 서 있어** 그 순서 위험이 사라졌다. 되살리려면 리스너를 늦게 띄우는 장치를 직접 들어야 하고, 그것은 이 이슈가 없애려던 종류의 코드다.

**급하면 떼고 띄운다** — `aws.sqs.listener.enabled=false` 면 리스너 빈이 안 생기고 앱은 뜬다.

검사 「SQS 가 안 닿으면 리스너가 기동에서 터진다」가 이 동작을 **박아 둔다.** 프레임워크가 나중에 이걸 늦추면 그 검사가 빨개지고, 그때 되찾을지 다시 판단한다.

### ⚠ 없는 큐를 만들어 버리는 기본값

`queue-not-found-strategy` 기본이 **`CREATE`** 다. 이름을 오타 내면 **아무도 안 읽는 빈 큐가 생기고 메시지가 거기로 사라진다.** `FAIL` 로 바꿨다.

**검사도 `FAIL` 로 맞춘다.** 기본값 그대로면 없는 큐를 만들어 놓고 통과하므로, 「큐가 없을 때」를 보는 검사가 아무것도 안 보게 된다.

### ❌ Standard 에는 visibility 자동 연장이 없다

`StandardSqsComponentFactory` 에는 처리 중 visibility 를 미는 장치가 **없다.** 그것은 FIFO 경로(`FifoSqsComponentFactory`)에 있다.

**그래서 「컨테이너가 visibility 연장을 든다」는 앞의 설명은 틀렸다.** `consume()` 은 동기 호출이고 큐의 visibility(2분) 안에 끝나야 한다.

**APP-591 이 이걸 그대로 믿으면 안 된다** — 몇 분짜리 조립을 리스너에서 직접 돌리면 2분이 먼저 만료돼 처리 중에 재배달된다. executor 로 넘기면 APP-589 가 남긴 미정(용량·ACK·종료·lease)이 되살아난다. **그 판단은 APP-591 이 한다.**

### 실제 수신은 명세와 다르다

리스너 옵션을 안 주면 컨테이너 기본값이 그대로 쓰인다.

| | [infra.md](../APP-589/infra.md) · [APP-589 spec](../APP-589/spec.md) | **실제** |
|---|---|---|
| long polling 대기 | 20초 (큐 속성) | **10초** — 요청이 `WaitTimeSeconds=10` 을 실어 큐 속성을 덮는다 |
| 한 번에 받는 수 | 1건 | **최대 10건** |
| 동시 처리 | — | **10건** |

**큐 속성이 틀린 것이 아니라 안 쓰이는 것이다.** 바꾸려면 컨테이너 쪽(`pollTimeout` · `maxMessagesPerPoll` · `maxConcurrentMessages`)을 준다. 큐 속성을 고쳐도 안 바뀐다.

**지금은 기본값 그대로 둔다** — 소비자가 아직 없어 무엇이 맞는 값인지 잴 수가 없다. APP-590·591 이 붙으면 그때 잰다.

### 역직렬화는 Spring 의 매퍼에 기댄다

`SqsAutoConfiguration` 이 `ObjectProvider<ObjectMapper>` 를 받아 컨버터에 꽂는다. **Boot 의 매퍼에 Kotlin 모듈이 있어야** `OutboxMessage` 같은 data class 가 만들어진다.

없으면 컨버터가 `Error converting message … ignoring` 을 찍고 **안 지운 채 넘어가** 재배달을 반복하다 DLQ 로 간다. 예외가 안 나고 로그만 남는 모양이라 **컨테이너를 직접 만드는 검사는 매퍼를 같이 맞춰야 한다.**

## 열린 질문

- [ ] BOM import 순서 — SDK 2.31.24 를 유지할지 starter 의 2.31.78 에 맞출지
- [ ] `S3AutoConfiguration` 을 프로퍼티로 뺄지 애너테이션으로 뺄지
- [ ] `MessageConsumer` 포트를 남길지. 남기면 `@SqsListener` 가 그 구현을 부르는 얇은 층이 하나 는다
- [ ] 리스너 컨테이너의 배압 모드와 동시성 값 — **미측정**
- [ ] `maxHeapSize` 값. **지금 2g 는 실측이 아니라 여유다** — starter·autoconfigure 가 클래스를 더 얹으므로 다시 잰다
- [ ] 검사를 어디까지 컨테이너로 지킬지 → [통합 테스트](../../docs/통합-테스트.md)

## 성공 기준

- [ ] 같은 봉투가 **발행 → 수신 → 삭제**까지 한 바퀴 돈다
- [ ] 소비가 실패하면 **안 지우고** 재배달된다
- [ ] 모르는 `eventType` 을 삼키지 않는다
- [ ] **큐 권한 없이 기동해도 앱이 뜬다**
- [ ] long polling 대기보다 짧은 호출 상한이 **없다**
- [ ] **`S3Client` 빈이 컨텍스트에 안 생긴다**
- [ ] `MessageProducer` 를 부르는 쪽 코드가 **한 줄도 안 바뀐다**
- [ ] `./gradlew spotlessCheck build` 초록, CI 초록
