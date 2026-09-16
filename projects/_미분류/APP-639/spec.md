# 식별자를 받는 방식을 `@PathVariable x: String` 하나로 통일한다

> 경로 변수가 `: TSID`·`@Size(13)`·제약 없음 셋으로 갈려 있고 같은 값을 다르게 처리한다. 형식 검증이 존재 검증의 부분집합이라 아무것도 사지 못하므로, 자체 검증 기계(`@Tsid` 애노테이션·`InvalidTsidException`)까지 걷어내고 맨 `String` 으로 통일한다.

- 이슈: [APP-639](https://linear.app/minswon/issue/APP-639)
- 프로젝트: 없음 (`_미분류`)
- 영향받는 서비스: heymoa-server, docs
- 계약 변경: 있다. TSID 필드·파라미터의 `minLength`·`maxLength` 를 뺀다(`pattern` 의 `{13}` 과 중복). 형식이 잘못된 경로 식별자의 응답이 **400 → 404** 로 바뀐다
- 근거 계약·ADR: 없음
- 읽은 문서: docs `origin/main @ 72055b3`, heymoa-server `dev @ cb426b88`

## 문제

식별자를 받는 방식이 다섯 가지다. 경로 변수 108개 중 식별자 103개가 셋으로 갈린다.

| 방식 | 개수 | 도메인 |
|---|---|---|
| `@PathVariable x: TSID` | 50 | analysis · note/agenda · project · proposal |
| `@PathVariable @Size(min=13,max=13) x: String` | 52 | agentchat · agentcontext · diarization · integration · note · notification · transcription · workspace |
| `@PathVariable x: String` | 1 | `PUT /v1/workspaces/{workspaceId}` — 같은 컨트롤러의 `GET` 은 `@Size` 다 |

바디·도메인에 66군데가 더 있다 — `@field:Tsid` 18, `@field:Size(min=13,max=13)` 7, 도메인 `require(TSID.isValid(..))` 8, **도메인 `require(x.length == 13)` 26**, `@AssertTrue` + `TSID.isValid` 5, `init { throw InvalidTsidException() }` 2.

`require(x.length == 13)` 은 첫 조사에서 놓쳤다 — `TSID`·`Size`·`min = 13` 어디에도 안 걸린다. 앞의 `require(TSID.isValid(..))` 와 같은 일을 하므로 같이 내린다.

### 셋이 같은 값을 다르게 처리한다

`hypersistence-tsid 2.1.4` 에 직접 물어본 결과다.

| 입력 | `: TSID` | `@Size(13)` | `@field:Tsid` |
|---|---|---|---|
| `0HZX2K7M9Q4AE` 정본 | 통과 | 통과 | 통과 |
| `0hzx2k7m9q4ae` 소문자 | 통과 + 대문자로 정규화 | 통과, 날것 → 404 | 통과, 날것 |
| `OHZX2K7M9Q4AE` (`O`→`0`) | 통과 + 정규화 | 통과, 날것 → 404 | 통과, 날것 |
| `GHZX2K7M9Q4AE` 오버플로 | 400 | 통과 → 404 | 위반 |
| 13자 한글 | 400 | 통과 → 404 | **500** |

**같은 회의 id 를 소문자로 두 엔드포인트에 넣으면 한쪽은 찾고 한쪽은 404 다.** Crockford base32 는 대소문자를 안 가리고 `O`·`I`·`L` 을 `0`·`1` 로 읽는데, 그 정규화를 `: TSID` 50개만 한다.

500 은 `TSID.isValid` 가 비ASCII 입력에서 `false` 가 아니라 `ArrayIndexOutOfBoundsException` 을 던져서 생긴다 — 알파벳 표가 `long[128]` 인데 범위 검사 전에 첨자로 읽는다. 빈 검증기 안에서 터지면 하이버네이트가 `ValidationException(HV000028)` 로 감싸고 캐치올 핸들러가 500 + ERROR 로그로 만든다. 회의 검토 항목 추가의 `citations[].segmentId` 로 닿는다.

### 계약이 코드와 양쪽으로 어긋나 있다

계약의 TSID 패턴은 `^[0-9A-HJKMNP-TV-Z]{13}$` 다.

| | 계약 | 라이브러리 |
|---|---|---|
| 첫 글자 | 32자 전부 | `0-9 A-F` 16자만 (base32 의 남는 비트가 0 이어야 한다) |
| 대소문자 | 대문자만 | 소문자도 받아 정규화 |
| `O`·`I`·`L` | 금지 | 받아서 `0`·`1` 로 정규화 |

`heymoa-ai` 계약은 첫 글자 규칙을 맞게 적어 뒀다 (`MeetingTsidWire: ^[0-9A-F][0-9A-HJKMNP-TV-Z]{12}$`). server 계약만 틀렸다.

## 설계

**형식 검증은 존재 검증의 부분집합이라 아무것도 사지 못한다.**

형식은 맞지만 존재하지 않는 id(`0HZX2K7M9Q4AE`)는 사소하게 만들 수 있고, 모든 경로가 그것을 이미 처리한다 — 처리하지 않으면 지금도 깨진다. 형식 검증이 추가로 막던 경우는 「13자를 넘는 문자열이 `VARCHAR(13)` 컬럼에 INSERT」 하나뿐인데, 확인한 쓰기 경로는 전부 쓰기 전에 조회한다.

| 경로 | 무엇이 막나 |
|---|---|
| `AddMeetingReviewItemService` | `segments.findByNoteIdAndId` → `CITATION_SEGMENT_UNKNOWN` |
| `ApplyTranscriptAnalysisRunHandler` | `sequences[segmentId] ?: invalid(CITATION_SEGMENT_UNKNOWN)` |
| `AssignNoteSpeakerService` | `requireNoteProjectForUpdate` + FK |

그래서 전부 맨 `String` 으로 내린다.

| 무엇 | 어떻게 |
|---|---|
| 경로 변수 102 | `@PathVariable x: String` |
| `@field:Tsid` 18 | 제거. `Tsid.kt`·`TsidValidator.kt` 삭제 |
| `@field:Size(min=13,max=13)` 7 | 제거 |
| 도메인 `require(TSID.isValid(..))` 8 | 제거 |
| 도메인 `require(x.length == 13)` 26 | 제거 |
| `@AssertTrue` + `TSID.isValid` 5 | 모양 검사만 제거 |
| `InvalidTsidException` 2 | 제거. 파일 삭제 |
| 계약 `minLength`·`maxLength: 13` | 제거 |

`@AssertTrue` + `TSID.isValid` 5개도 모양 검사만 뺀다. 이것으로 `TSID.isValid` 가 main 에서 사라져 **비ASCII 500 구멍이 부수적으로 닫힌다** — 그 예외를 던지는 호출이 하나도 안 남는다.

남는 TSID 검사는 `AgentChatEventPayloads` 하나다. 그것은 요청 검증이 아니라 **ai 의 출력을 우리 공개 응답에 싣기 전에 거르는 자리**라 성격이 다르다.

### 무엇을 잃나

형식이 잘못된 경로 식별자가 **400 대신 404** 가 된다. 조회가 실패했으므로 404 가 거짓은 아니고, 지금도 51개 경로는 이미 404 를 준다 — 오히려 갈려 있던 것이 하나로 모인다.

`: TSID` 50개가 하던 **정규화가 없어진다.** 소문자로 부르던 클라이언트가 있으면 깨진다. web 은 서버가 준 id 를 그대로 되돌려주므로 정본만 쓰지만, 손으로 부르는 자리는 영향을 받는다.

### 계약의 `pattern` 은 남긴다

응답 필드에는 여전히 참이다 — 서버는 `TSID.Factory` 로만 채번하므로 정본만 내보낸다. 요청에는 「이 모양을 보내라」는 문서로 유효하다. 서버가 그것을 거절하지 않게 될 뿐이다.

`minLength`·`maxLength` 는 다르다. `^...{13}$` 가 길이를 이미 못 박아 순수 중복이고, 계약의 296쌍 **전부가 패턴 바로 옆에 있다** — 패턴 없이 홀로 선 것이 0개다. 지워도 계약이 느슨해지지 않는다.

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| `@PathVariable @Tsid x: String` 로 통일 | 이미 있는 애노테이션을 재사용하고 400 을 유지한다. 하지만 형식 검증이 사는 값이 없고, 비ASCII 500 구멍을 따로 막아야 하며, 매직 넘버 대신 애노테이션이 102개 남는다 |
| `: TSID` 로 통일 | 정규화까지 얻지만 계약의 pattern 을 실제에 맞게 조여야 하고(`^[0-9A-F]...`), web 과 같이 봐야 한다. 범위가 커진다 |
| `@Size(13)` 로 통일 | 매직 넘버 13 이 102군데 남는다. 길이만 보므로 오버플로·알파벳 밖 문자를 못 잡아 지금의 불일치가 그대로다 |
| 계약에서 `pattern` 도 제거 | 응답 필드에는 여전히 참이라 지울 이유가 없다. 지우면 id 모양을 알려주는 곳이 사라진다 |

## 범위 밖

- 엔티티 PK 의 `@Tsid` 35개. 하이버네이트 채번이라 다른 축이다.
- 계약 TSID 패턴의 첫 글자 교정. 계약을 조이는 변경이라 web 과 같이 봐야 한다.
- 경로 식별자 정규화. `: TSID` 가 하던 일이고 없어진다 — 되살리려면 별도 판단이 필요하다.

## 구현하며 달라진 것

| spec | 실제 | 왜 |
|---|---|---|
| 채번 id(`runId`·`requestId`·`approvalId`)에 모양 검사를 남긴다 | **안 남겼다** | 구현 중 발견해 보고했으나 사용자가 검사 없이 가기로 결정했다. 그 값들은 이제 저장되고 공개 응답으로 되나간다 — **계약을 지키는 책임이 발급 주체(클라이언트·ai)로 넘어갔다** |
| `@AssertTrue` 의 `TSID.isValid` 는 남긴다 | **뺐다** | 위와 같은 이유. 부수 효과로 비ASCII 500 구멍이 닫혔다 |
| — | `isCitationsPresent` null 가드 6개 제거 | 기본값 없는 `List<String>` 은 Jackson 코틀린 모듈이 바인딩에서 null 원소를 거절한다(테스트가 `citations[0]` 경로로 증명). 도달하지 않는 코드였다 |
| 계약 변경은 `minLength`·`maxLength` 제거뿐 | **18개 오퍼레이션의 `400` 응답도 빠졌다** | 그 400 의 유일한 출처가 경로 id 형식 검증이었다. 안 빼면 계약이 일어날 수 없는 응답을 약속한다 |
| — | `asyncapi-web-server.yml` 의 `approvalId` 설명 정정 | 「13자 TSID 가 아니면 server 가 등록을 건너뛴다」가 거짓이 됐다 |
| — | `contracts/README.md` 개수 갱신 | `/internal` 제거 대상이 39 로 적혀 있었으나 재계산하니 38(schema 25→24)이다. **이 변경 이전부터 어긋나 있었다** |

## 이 이슈에 같이 묶은 것

**원칙상 별도 이슈다.** 아래 셋은 각각 독립적으로 값이 있고 하나만 해도 되므로 rule `issue-tracking` 기준으로는 별도 이슈가 맞는데, 이번엔 편의상 하나로 묶었다.

| 무엇 | 왜 급한가 |
|---|---|
| 동시성 테스트 배관 | `WorkspaceMemberConcurrencyIT` 가 실패하면 **스위트 전체가 매달린다** — 워커가 시한 없는 `await()` 에 정지하고 비-데몬이라 JVM 이 안 끝난다 |
| 죽은 코드 | 순 −1,051줄. `SpeakerContextHandler` 263줄이 가장 크다 |
| 초대 메일 2줄 | `acceptUrl` 의 안전 근거가 파일 밖 사실이었고, 194자 줄을 ktlint 가 안 보고 있었다 |
| 초대 메일 템플릿 | 위 2줄을 고치다 본문 전체를 Thymeleaf 템플릿으로 옮겼다 |
| 스케줄러 설정 | `@ConditionalOnProperty` 전수 조사에서 나온 것. 아래 절 |
| 계층 위반 둘 | 코드 스캔에서 나온 것 — `Service → Service` 하나와 `Instant.now()` 직접 호출 열둘 |
| 컨트롤러 작성법 | 핸들러 87개가 네 축에서 갈려 있었다 |
| `common` 안의 자리 | 13개 도메인 중 `common` 만 계층 배치가 달랐다 |
| 검사 전수조사 | 컨텍스트가 일곱 벌 뜨고 있었고, 가장 느린 두 건이 「기다리다 시간을 태우는 것」이었다 |

배관은 `support/concurrent/runConcurrently` 로 모았다. **코루틴은 안 쓴다** — 증명 대상이 「진짜 OS 스레드가 DB 락을 잡는가」이고 Spring 의 트랜잭션 컨텍스트가 ThreadLocal 이라 같은 스레드에서 돌리면 격리를 아예 못 본다. 30건 전부 아니오다.

### 초대 메일 본문을 Thymeleaf 로 옮겼다

`InvitationEmailContent.html()` 이 코틀린 문자열 템플릿으로 HTML 을 만들고 `HtmlUtils.htmlEscape` 를 손으로 불렀다. 본문을 `resources/templates/email/invitation.html` 로 내리고 이스케이프를 `th:text`·`th:href` 에 맡겼다 — 손호출은 한 자리만 빠뜨려도 그 자리가 XSS 가 된다.

- 의존성이 하나 늘었다: `spring-boot-starter-thymeleaf`. `InvitationEmailContent` 는 `object` → `@Component`(`SpringTemplateEngine` 주입)
- **기존 검사 15건을 한 줄도 안 고치고 통과했다.** 리팩터링이 동작을 안 바꿨다는 증거다. 템플릿 주석이 본문에 안 실리는지 보는 검사를 하나 더했다 — `<!-- -->` 로 쓰면 받는 사람에게 간다
- 마크업은 그대로 둔다. table 레이아웃·인라인 스타일·`cellpadding`·`align` 을 IDE 의 웹 페이지 규칙(Sonar `Web:S1827`)이 「deprecated」로 집지만, Outlook 계열은 Word 엔진이라 CSS 레이아웃과 `border-spacing` 을 안 읽는다. `role="presentation"` 도 남긴다 — 스크린리더가 레이아웃 table 을 표로 안 읽게 하는 쪽이 맞다

### 스케줄러를 끄는 방식을 플래그에서 프로파일로 바꿨다

`@ConditionalOnProperty` 가 붙은 `@Component` 가 8개(키로는 7개)였고, 그중 7개에 `matchIfMissing = true` 가 있었는데 **7개 키가 전부 `application.yml` 에 있어 그 분기에 도달하지 않았다.** 기본값이 애너테이션과 yml 두 곳에 적혀 있었다.

더 큰 문제는 그 조건이 **빈의 존재**를 가른다는 것이다. `TranscriptAnalysisPublishScheduler` 는 주기 tick 과 커밋 직후 kick 을 한 빈에 두는데, 검사는 tick 만 끄고 싶어도 플래그를 쓰면 kick 까지 사라져 `interval: PT1H` 로 주기를 눌러 두는 우회를 택했다. 그 우회는 `initialDelay` 가 없는 첫 tick 을 못 막는다.

| 무엇 | 어떻게 |
|---|---|
| 스케줄러 플래그 5개 | 제거. `@EnableScheduling` 만 중첩 설정 `SchedulingConfig.Enable` 로 떼어 `@Profile("!test")` |
| `taskScheduler` 풀 빈 | 그 중첩 설정 **밖에** 둔다. 안에 뒀으면 Boot 의 대체 빈도 같이 사라진다 — `TaskSchedulingAutoConfiguration` 이 `@Scheduled` 처리기의 존재를 조건으로 건다. 풀이 남아야 kick 이 검사에서도 돈다 |
| 프로퍼티의 `enabled` 필드 3개 | 제거. `TranscriptionProperties.WatchdogProperties`·`KeepaliveProperties`·`DiarizationProperties.WatchdogProperties` 가 이 키를 바인딩하고 있어, **yml 키만 지웠으면 기동이 깨졌다.** 읽는 코드는 0이었다 |
| kick | 빈 조건이 아니라 동작 분기로 (`transcript-analysis.publish.kick`). 검사 이음매이지 운영 노브가 아니다 |
| `OutboxPublishScheduler` 의 `initialDelayString` | 제거. 검사 경합을 막던 것인데 검사에 시계가 없어졌다. 기동 직후 한 번 돌아 재시작으로 밀린 것을 바로 비운다 |
| 검사 yml | `application-test.yml` 22줄 제거. 죽은 `agent-chat.approval-watchdog.enabled`(APP-487 이 빈을 지웠는데 설정만 남아 있었다) 포함 |

#### `aws.sqs.listener.enabled` 는 안 옮겼다

`SqsRoundTripIT` 가 「SQS 가 안 닿으면 리스너가 기동에서 터진다」를 박아 두고, 그 KDoc 이 이 플래그를 **운영 탈출구**로 적어 두었다. 리스너 컨테이너가 기동에서 `GetQueueUrl` 을 기다리므로 SQS 가 안 닿으면 앱이 통째로 안 뜨는데, 프로파일로 바꾸면 소비자만 떼고 띄우는 길이 없어진다. 도달 불가인 `matchIfMissing` 만 뗐고, `AWS_SQS_LISTENER_ENABLED` 를 `deploy/app/README.md` 의 env 표에 올렸다. placeholder(`${...}`)는 안 건다 — **빈 문자열이 들어오면 `havingValue="true"` 와 안 맞아 조용히 꺼진다.**

`invitation.email.enabled` 도 플래그로 남는다. 구현 둘 중 하나를 고르고 운영에서 실제로 뒤집는 자리라 성격이 다르다.

#### 검사를 하나 지우고 둘을 더했다

`TranscriptionKeepaliveSchedulerIT` 는 공용 풀을 굶겨 놓고 keepalive 가 그래도 도는지를 봤다 — 동작이 아니라 **전용 풀 배선**을 지키는 검사였고, 시계가 실제로 도는 것에 기댔다. 지우고 `PackageLayoutTest` 에 소스 정적 검사 셋으로 옮겼다(이름↔빈 일치 · 한 풀을 둘이 안 씀 · keepalive·outbox 가 공용 풀로 안 떨어짐). 컨텍스트가 필요 없고, 시계를 꺼서 잃은 「`scheduler =` 오타가 기동에서만 터진다」도 같이 막는다.

`SchedulingConfigTest` 에는 프로파일 게이트를 **양방향**으로 보는 검사를 더했다. 한쪽만 보면 안 된다 — 검사 전체가 시계를 끈 채 돌기 때문에, 프로파일 표현이 틀려 운영에서도 안 뜨면 **어떤 검사도 안 깨지고** 주기 작업이 조용히 멈춘다.

### 계층 위반 둘을 걷어냈다

rule `architecture` 가 「감지기는 리뷰뿐」이라고 적어 둔 자리라 스캔으로 찾았다.

- **`Service → Service` 하나.** 화자 분리 결과 수신이 다른 서비스를 직접 불렀다. 그 일을 `Handler` 로 내리고 둘이 같이 부르게 했다
- **`Instant.now()` 직접 호출 열둘.** 전부 주입된 `Clock` 으로 모았다. main 에서 `Instant.now()` 가 **0건**이 됐다

둘 다 `PackageLayoutTest` 에 소스 정적 검사를 같이 넣었다. 리뷰만으로는 다시 는다.

`System.nanoTime()` 은 그대로 둔다 — 「지금 몇 시인가」가 아니라 **경과 측정**이고, 벽시계가 뒤로 가도 안 흔들려야 하는 값이다.

### 컨트롤러 핸들러를 한 모양으로 맞췄다

핸들러 87개가 네 축에서 갈려 있었다 — 본문(블록 80 vs 표현식 7), 반환 타입(`ResponseEntity<AppResponse<T>>` 83 vs 타입 없이 `AppResponse` 4), 반환문(인라인 50 vs `val body =` 뒤 return 20). 31개를 고쳤다.

한 문장으로는 **서비스 결과를 `result` 하나에 받고 반환은 한 줄**이다. 형태와 「통일하지 않을 것」을 rule `api-contract` 에 적었다 — `X.from(result)` 와 생성자는 통일하지 않는다. 통일하면 인자를 그대로 받는 빈 팩토리만 여덟 늘어난다.

### `common` 안의 자리를 계층에 맞게 바로잡았다

`AiResultInvalidException` 과 `Invariants` 를 `common/domain` 에서 `common/application` 으로, `AuthProperties` 를 `common/presentation` 에서 `common/infra` 로 옮겼다. 마지막 것이 **안쪽이 바깥을 받는** 모양이었다 — 이것으로 `application → presentation` import 가 3건에서 0건이 됐다.

`TextNormalization` 과 `BaseException` 은 `domain` 에 남긴다. 다섯 엔티티가 저장 시점 정규화에 쓰는 진짜 가로지르는 규칙이고, 후자는 의도한 실패 전부의 뿌리다.

### 검사를 전수조사했다

운영 코드는 한 줄도 안 바뀌었다.

#### 컨텍스트 일곱 → 셋

`@MockkBean`·`@SpykBean`·`@TestPropertySource` 는 선언한 클래스마다 컨텍스트 캐시 키를 갈라 한 벌씩 더 띄운다. 다섯 클래스가 그랬고 넷을 없앴다(`HikariPool-N` 실측).

**목을 뗀 자리에 진짜를 넣었더니 검사가 세졌다.** 저장 실패는 없는 사용자 id 로 FK 가 실제로 잡게 하고, 세션 롤백은 진짜 행을 읽어 단언하고, 동시 생성 경합은 `runConcurrently` 로 진짜 두 스레드를 태운다. 마지막 것이 특히 그렇다 — 전에는 `findPendingForUpdate` 를 null 로 스텁해 경합을 **흉내** 내느라 정작 「부분 유니크 인덱스가 막는가」를 안 봤다.

발송 실패는 공유 컨텍스트에 이미 있던 가짜(`RecordingInvitationEmailSender`)에 `failNextSend()` 를 달았다. **컨텍스트를 안 가르는 테스트 더블이 이미 있으면 목을 새로 꽂을 이유가 없다.**

`PublishTranscriptAnalysisRunServiceIT` 의 `kick=false` 하나는 남는다. 공유 컨텍스트는 kick 이 켜져 있어야 하고(인수 검사가 그 발행을 기다린다), 기본을 끄면 이번엔 스케줄러 IT 가 갈라져 총 개수가 같다.

#### 가장 느린 두 건이 둘 다 「기다리다 태우는 것」이었다

**30초 — 발행 대기.** `TranscriptAnalysisPublishDrainExtension` 이 시한 30초를 통째로 태우고 **조용히 포기**하고 있었다. kick 은 best-effort 라 놓친 run 은 주기 tick 이 줍는데, 검사에는 시계가 없다. extension 이 스위퍼를 직접 부르게 했다 — **검사에서는 여기가 tick 이다.** 30.7초 → 1.4초.

**8초 — SSE 하트비트.** 응답 헤더가 첫 전송에 나가는데 프레임이 없으면 그 첫 전송이 곧 하트비트라, 스트림을 여는 검사가 전부 그 간격만큼 서 있다 시작했다. 끊김 감지도 같은 시계다. 검사 yml 의 `heartbeat-interval` 1s → 0.2s, `poll-interval` 0.05s. 17.6초 → 4.3초.

**5.3초 — 구독 상한.** 두 층이 각각 0.0초에 보는 것을 소켓 64개로 세 번째 보고 있었다(rule `testing`: 같은 API 를 세 곳에서 보면 층을 잘못 고른 것). 지우고, 그 검사만 지키던 「열린 연결이 실제로 슬롯을 문다」는 옆 검사에 한 줄로 옮겼다.

스위트 129초 → **84초**, `spotlessCheck build` 2분 17초 → **1분 37초**.

#### `TranscriptionStreamHandler` — 분리 대신 검사

1,172줄로 가장 길고 안 덮인 자리도 가장 많았다(2위의 세 배). **분리는 안 한다** — `RuntimeContext` 하나는 뺄 수 있지만 나머지는 전부 `context.lock` 을 쥔 채 도는 코드라, 클래스를 가르면 `...Locked` 접미어가 지키던 규율이 파일 경계를 넘어 주석만 남는다.

대신 「그 클래스가 존재하는 이유인 분기」 일곱을 덮었다(줄 85% → 92%). 퍼센트를 올리려고 채우지 않았다 — 남은 구멍은 대부분 **실패 처리의 실패**라 단언할 것이 로그 한 줄이다.

#### 안 한 것

- **CI 에 ffmpeg.** 지금 CI 가 `FlacEncoderIT` 3건을 조용히 건너뛴다(마지막 런 `3 skipped`). 넣으면 돌지만 Dockerfile 이 ffmpeg 버전을 **일부러 안 고정**하므로 배포판 업그레이드가 빌드의 게이트가 된다
- **구독 상한을 프로퍼티로.** 검사에서 8로 낮춰 측정했더니 5.26초가 그대로였다 — 비용이 연결 개수가 아니라 끊김 감지였다. 값을 못 내는 노브는 안 남긴다
- **`AgentChatStreamPump` 의 루프 뒤집기.** `while + Thread.sleep` 에서 판정을 떼면 단위로 내려오지만, 12.4초 중 8초가 설정값 두 줄로 빠졌다. 남는 4초를 사려면 「스레드 하나가 emitter 하나 = 락 없음」을 깨야 한다
- **가상 시간.** JVM 전체를 가상 시간으로 돌리는 방법은 없다(Mockito 가 `Thread`·`System` 의 static mocking 을 일부러 막는다). 되는 것은 전부 **스케줄러를 갈아끼우는** 형태이고(Reactor `VirtualTimeScheduler`·코루틴 `runTest`·jMock `DeterministicScheduler`), 이 코드는 블로킹 MVC 라 붙을 자리가 없다. 여기서 실제로 듣는 것은 **타임아웃을 프로퍼티로 빼서 검사에서 작게 두는 것**뿐이고 이미 그렇게 하고 있다

### 남긴 것 — `DiarizationStage.CONFIRMED`

**지우려다 멈췄다.** 처음 판단은 「어떤 잡도 도달하지 않으니 지운다」였는데, 삭제 직전 확인에서
**전제가 깨졌다.** DB 스키마를 건드리는 삭제라 grep 하나로 정하지 않은 것이 맞았다.

#### 도달 경로가 있다 — heymoa-server 밖에

`heymoa-ai/infra/seed-pair.sh:92` 의 `diarize` 부명령이 server DB 에 **생 SQL 로 직접 박는다.**

```sql
INSERT INTO diarization_jobs (id, note_id, stage, outcome, ...)
  VALUES ('${PREFIX}D01','$NOTE','CONFIRMED','SUCCEEDED', ...) ON CONFLICT DO NOTHING;
```

`compose.pair.yml` 이 쏘는 `server-db` 가 Flyway 가 마이그레이션하는 바로 그 DB 이고, 이것이
짝 e2e 의 **기본 경로**다(`tests/e2e/pair/conftest.py:369` 의 `diarization="SUCCEEDED"` 기본값).

두 갈래 다 깨진다.

| | 무엇이 | 결과 |
|---|---|---|
| CHECK 를 교체 | INSERT 가 check violation | 짝 lane 검사가 못 돈다. `ON CONFLICT DO NOTHING` 은 CHECK 위반을 못 삼킨다 |
| enum 만 제거 | INSERT 는 통과 | **더 나쁘다.** 시드가 성공한 척하고 조회에서 `@Enumerated(EnumType.STRING)` 이 던진다 |

**「Kotlin 호출자 0」과 「DB 에 그 값이 안 들어간다」는 다른 명제**이고, 그 사이를 생 SQL 이
지나고 있었다.

#### 그리고 죽은 설계가 아니라 빠진 배선이다

`PRO-32-화자-분리/prd.md:730` 이 `W->>DB: speaker_assignments · 확정됨` 으로, **이름을 달 때
확정됨도 같이 쓰기로** 정본을 적어 뒀다. `AssignNoteSpeakerService` 가 `confirm()` 을 안 부르는
것은 **버그**다. 지우면 버그가 사양으로 굳는다.

「화면이 두 상태를 구분 안 하니 필요 없다」도 반만 맞았다 — **건너뛰기는 `speaker_assignments`
행을 하나도 안 만든다.** 그러면 「사람이 보고 안 달기로 했다」와 「아무도 아직 안 왔다」가 DB 에서
구별되지 않는다. `DiarizationViewHandler` 의 `confirmed` 는 **라벨 단위**라 잡 단위 「검토 끝」을
대신 못 한다. CONFIRMED 가 그 둘을 가르는 유일한 열이다.

#### 비용이 삭제 쪽에 불리하다

남겨 두는 비용이 사실상 0이다 — `diarization` 패키지에 지표 0건, `deploy/` 에 알람 0건,
`.stage` 를 읽는 곳은 두 곳(`DiarizationViewHandler` · `findStaleSubmitted` 의 SUBMITTED JPQL)
뿐이라 값이 하나 더 있어도 아무 데도 안 닿는다. 반면 지웠다 되살리면 마이그레이션이 또 필요하고,
그때는 **「어느 행이 확정이었나」를 복구할 열이 없다.**

#### 실측하지 않은 것

**운영 DB 의 `SELECT count(*) FROM diarization_jobs WHERE stage='CONFIRMED'` 를 아무도 안 봤다.**
`ALTER TABLE … ADD CONSTRAINT CHECK` 는 기존 행을 전수 검증하므로, 그런 행이 하나라도 있으면
**Flyway 가 실패해 앱이 기동조차 못 한다** — 화면 하나가 아니라 전면 정지다.

#### 이번에 한 것과 남은 것

이번에는 **거짓말하는 KDoc 만 고쳤다.** `isTerminal()` 이 「워치독이 건너뛸지 판단한다」고
적혀 있었는데 부르는 곳이 0이고, 워치독은 `stage = SUBMITTED` 로 직접 거른다. `CONFIRMED` 에도
왜 남겼는지와 어디가 이 값을 실제로 쓰는지를 적었다.

**남은 일은 삭제가 아니라 배선이다.** 순서가 있다.

1. 「건너뛰기」 동작을 제품이 가질 것인지 정한다 — 지금 API 는 `PUT …/speakers/{label}` 과
   `PUT …/segments/{id}/speaker` 둘뿐이라 **확인 완료를 표현할 엔드포인트가 없다**
2. `AssignNoteSpeakerService` 가 `confirm()` 을 부르게 배선한다 (prd 정본대로)
3. 그때 `isTerminal()` 이 쓸 자리가 생기고, `AWAITING_REVIEW` 에 오래 머문 잡을 세는 지표가
   비로소 가능해진다 — 지금은 벗어나는 길이 없어 **모든 잡이 영구히 「사람 대기」**다

PRO-32 의 prd·spec 이 확정됨을 정본으로 그려 두었으므로, 이 흐름을 바꾸려면 **그쪽 spec PR 이
먼저**다 (rule `docs-layout`: project spec 은 구현 전 PR).

## 검사 스위트 전수조사 (2026-09-16)

### 조사 방법과 규모

검사 301파일 / 251클래스 / 1,587건을 열 개 축으로 병렬 조사했습니다 — 시간 · 동시성 ·
불필요한 검사 · 테스트 용이성 · 커버리지 위험도 · 지원 코드 설계 · 계층 겹침 · 자원 ·
단위 검사 품질 · 역할과 책임입니다.

각 축의 상위 발견은 반증자 에이전트가 한 번 더 반박을 시도했습니다. 32에이전트 / 31분이
들었고, 발견은 110건(확정 66 · 미확정 43)입니다. 축이 갈린 일곱 곳은 요약을 믿지 않고
실물 파일을 열어 판정했습니다.

전체 보고서: https://claude.ai/artifact/UfgaqriXub2cPKjunN9Tq3

### 측정된 사실

출처는 `build/test-results/test/*.xml` 과 `build/reports/kover/report.xml` 입니다.

| 무엇 | 값 |
|---|---|
| 클래스 시간 합 | 87.07s |
| └ 검사 본문 | 56.22s |
| └ 본문 밖 | 30.85s (35%) |
| LINE 커버리지 | 95.7% (12,454 / 13,019) |
| BRANCH 커버리지 | 75.2% (3,438 / 4,573) |

본문 밖 30.85s 의 내역은 첫 컨텍스트 기동 10.50s(도커 · 컨테이너 3.52s + 앱 기동 6.67s)
와 `@WebMvcTest` 슬라이스 31~32벌 약 13.5s, 그리고 나머지 약 7s 입니다.

미커버 분기 1,135개 중 **506개(44.6%)가 LINE 100% 인 클래스 안에** 있습니다. 줄은 다
지났고 판단만 한쪽으로 내려졌다는 뜻이라, 퍼센트가 높은 자리일수록 안 본 분기가 숨습니다.

죽은 검사(`@Disabled` · `assumeTrue` · 조건부 skip)는 0건이고, 단정이 아예 없는 블록이
1건 있습니다.

### 숫자 정정 — 기존 기록이 틀린 것

**「컨텍스트 3개로 줄였다」는 `@SpringBootTest` 만 센 값입니다.** 실제로는
`@SpringBootTest` 3개(8.65s) + `@WebMvcTest` 슬라이스 31~32벌(약 13.5s) = **34벌**입니다.
당시 쓴 `HikariPool-N` 계수법은 DataSource 를 띄우지 않는 웹 슬라이스를 **원리적으로**
못 셉니다. 방법이 보지 못하는 것을 「없다」로 읽은 것입니다.

**「느린 클래스 1위 `AgentChatAcceptanceTest` 12.99s」도 정정합니다.** 그 12.99s 는
검사 2.495s + 고정비 10.495s 입니다. 느린 클래스는 `class time − Σ case time` 으로
고정비를 떼고 봐야 하며, `Σ case time` 기준 1위는 **`SqsRoundTripIT` 6.248s** 입니다.

### 지금 고칠 것 두 건 (high)

**1. `ReplaceNoteGuestParticipantsService` — kover LINE 6/34, BRANCH 0/8**

「식별자만 있으면 부를 수 있는 자리라 신뢰 경계다」라고 코드가 스스로 적어 둔 교차 워크스페이스
주입 차단이, 공개 PUT 엔드포인트 뒤에서 **실행 0회**입니다. 유일한 참조가
`NoteGuestParticipantControllerDocsTest:63` 의 `@MockkBean` 이라 목이 그 분기를 가리고
있습니다.

검사 둘이면 8분기 중 6개가 닫힙니다.

- 다른 워크스페이스의 guestId → `WorkspaceGuestNotFoundException`
- `guestIds=[]` 로 빼기만 할 때 남는 참여자의 `NoteParticipant.id` 불변

**락 경합 검사는 넣지 않습니다.** `WorkspaceGuestLinkHandlerTest:26` 이 이미 그 시도를
글로 포기했습니다.

**2. `RequestMeetingAnalysisOnMeetingSettled` — kover METHOD 5/6**

`application-test.yml:30` 의 `auto-request: false` 를 되돌리는 검사가 저장소에 **0건**이라,
회의가 끝나면 분석을 스스로 요청하는 경로가 스위트에서 한 줄도 안 돕니다. 쌍둥이인
`RequestProjectSummaryOnKnowledgeChanged` 는 배선 IT 를 갖고 있고, 그 KDoc 이 「이 배선이
끊기면 어느 단위 검사도 못 잡습니다」라고 적어 두었습니다.

**`@TestPropertySource` 로 플래그를 켜지 않습니다.** 컨텍스트 캐시 키가 갈려 7→3 으로 줄인
것을 그대로 되돌립니다. 스프링 없는 단위 검사 하나로 충분합니다.

### 커버리지 구멍의 성격

미커버 분기가 「코드가 스스로 주석에 경보라고 적어 둔 자리」에 몰려 있습니다.

| 자리 | 그 분기가 지키는 것 |
|---|---|
| `PublishOutboxHandler:67` | PII 차단 |
| `CloseStaleTranscriptionSessionsService:61` | 정상 녹음을 끊지 않게 하는 재판정 |
| `TranscriptionStreamHandler:611` | 말이 사라지는 경로 |
| `InvitationEmailConsumer:97` | SES 거부 메시지의 수신자 주소 |
| `ReplaceNoteGuestParticipantsService:55` | 신뢰 경계 |

### 지울 것 (14건)

대표만 적습니다.

| 무엇 | 왜 |
|---|---|
| `CloseStaleTranscriptionSessionsService` 인라인 재판정 3줄 | 미커버 분기 5개가 검사가 아니라 **삭제로** 사라집니다 |
| ApiTest 401 사본 6건 | 같은 단정을 여섯 번 씁니다 |
| `SpeakerControllerApiTest` 상태 코드 사본 2건 | 옆 층이 이미 보는 것입니다 |
| `SqsRoundTripIT` 「이름으로 큐를 찾는다」 | 검사가 검사 설정을 검사합니다 |
| `contracts/payload-hash-v1.yml` | 읽는 검사가 0건이고, 그 계약이 말하는 필드가 운영 코드에 없습니다 |
| 그 외 거울 검사 여섯 | 구현을 보고 쓴 검사라 구현이 틀려도 같이 틀립니다 |

### 안 할 것과 그 이유

- **`@WebMvcTest` 슬라이스 합치기(약 13.5s).** `support/docs/AGENTS.md:132` 가 계약 순수성을
  위해 **일부러** 택한 규약입니다. 건당 16ms 로 Api 층(94ms)보다 6배 쌉니다. 규약을 바꿀지
  묻는 것이 먼저입니다.
- **검사 병렬 실행.** 공유 DB 전면 TRUNCATE 와 static `RestAssured.requestSpecification` 이
  각각 **단독으로** 스레드 병렬을 막습니다. 포크 병렬은 포크마다 컨테이너 3.52s + 컨텍스트
  6.67s + 2g 힙을 다시 뭅니다. 답은 「병렬을 켜라」가 아니라 **「고정비 30.85s 를 깎아라」**입니다.
- **`nanoTime` → `Clock` 이관.** 21곳이 전부 단조 경과 측정입니다. 벽시계로 바꾸면 NTP 점프
  한 번에 회의가 20초 만에 끊깁니다 — 주석에 실제 사고로 기록돼 있습니다.
- **`TranscriptionStreamHandler` 분해.** 락 하나가 모든 상태를 지켜서, 경계를 잘못 그으면
  경합이 생깁니다. 이번 흐름 밖입니다.
- **`withReuse(true)`.** CI 에는 0초 이득입니다(러너가 매번 새 박스).
- **`DiarizationJob.confirm()` · `isTerminal()` 삭제 — 철회.** 커버리지 축이 호출처 0건을
  근거로 삭제를 냈으나, 같은 브랜치에서 이미 한 번 뒤집힌 판단입니다. `seed-pair.sh:92` 와
  `PRO-32 prd.md:730` 이 근거이고, 판정의 정본은 이 문서의
  「남긴 것 — `DiarizationStage.CONFIRMED`」 절입니다.

### 결정 대기 한 건

`ProposalRecoveryAcceptanceTest` 의 `@RepeatedTest(3)` 셋입니다. 저장소 전체에서 유일한
`@RepeatedTest` 인데 **왜 세 번인지가 어디에도 없고 실패 기록도 0건**입니다.

| 안 | 내용 | 회수 |
|---|---|---|
| ㉠ | 셋 다 `@Test` 로 | 3.58s |
| ㉡ | 재연결 replay 하나만 유지 (**권고**) | 약 2.36s |
| ㉢ | 셋 다 유지 + 근거 주석 한 줄 | 0 |

어느 쪽을 고르든 **「무엇을 잡으려 반복하는지」를 글로 남기는 것이 본체**입니다.

### 거짓말하는 주석 8건

줄 번호는 heymoa-server 작업 트리에서 다시 확인한 값입니다.

| 자리 | 주석이 하는 말 | 실제 |
|---|---|---|
| `NoteTopicMessageSerdeTest:50` | 「여덟 종의 `type` 값이 계약 그대로다」 | 단언하는 목록에 여섯 종만 있습니다. 컨텍스트 분류 둘은 `everyMessage()` 에서 빠져 있습니다(`:63`) |
| `WorkspaceGuestLinkHandlerTest:59` | 「회의 둘을 일부러 역순으로 돌려준다 — 정렬이 쿼리에 있는지 보려는 것이다」 | 아래 단언이 전부 `findAllByIdInForUpdate(any())` 라 인자를 보지 않습니다. 역순으로 돌려줘도 결과가 안 달라집니다 |
| `AbstractIntegrationTest:19` | 「실측으로 이 `@Import` 하나가 세 파일에 흩어져 컨텍스트 셋을 만들고 있었다」 | 그 「실측」이 `HikariPool-N` 계수라 DataSource 없는 `@WebMvcTest` 슬라이스 31~32벌을 애초에 못 셉니다 |
| `SqsRoundTripIT:34` | 「목으로는 못 보는 것만 여기 둔다 — … 이름으로 큐를 찾나」 | `이름으로 큐를 찾는다`(`:93`)가 보는 것은 검사가 만든 큐와 라이브러리의 조회 전략뿐이라 운영 코드를 지나지 않습니다 |
| `SqsRoundTripIT:149` | 「앱은 Spring 의 ObjectMapper 를 꽂는다 — 여기서 안 맞추면 검사가 직렬화를 안 보게 된다」 | `converter()` 가 맨몸 `jacksonObjectMapper()` 를 씁니다(`:159`). 주석이 경고한 그대로 안 맞춘 상태입니다 |
| `DiarizationStage:10` 상태도 | `READY → … → AWAITING_REVIEW → CONFIRMED` | `CONFIRMED` 로 들어가는 전이를 내는 Kotlin 호출이 0건입니다. 실제로 들어오는 길은 `heymoa-ai/infra/seed-pair.sh` 의 생 SQL 뿐입니다 |
| `AgentChatTurnEventsControllerApiTest:122` | 「폴링 주기가 200ms 다. 여유를 두고 1초 안에 온다고 본다」 | `AgentChatStreamPump.kt:35` 의 기본값이 `PT0.2S` 라 **주석은 쓰일 때 맞았습니다**(`c466af41` 시점에는 test 프로파일에 오버라이드가 없었습니다). 이 브랜치의 `b4b36d2b` 가 `application-test.yml:40` 에 `poll-interval: PT0.05S` 를 넣으면서 어긋났습니다 — **고친 사람이 주석을 안 따라 고친 경우**입니다 |
| `Fixtures:48` | 「조각 다섯([workspace]·[user]·[member]·[project]·[note])과 조합 둘」 | 공개 함수에 `description` · `meetingReview` · `meetingAnalysis` · `meetingApproval` · `approvedNodes` · `task` · `knowledgeRelation` · `addMember` 가 더 있어 그 이분법 밖입니다 |

### 이번 흐름에서 코드는 건드리지 않았습니다

조사와 기록뿐입니다. 위 「지금 고칠 것 두 건」과 「지울 것」은 다음 흐름의 입력입니다.

## 검사 fixture 정리 (2026-09-16)

### 조사 방법

검사 준비 코드를 아홉 축으로 병렬 조사했습니다(전사 세션·발화·saveFixture 8벌·화자 분리·
에이전트 챗·워크스페이스 초대·Fixtures 설계와 확장성·Steps 경계·준비용 SQL 전수).
26에이전트 / 32분. 발견 62건(접는다 21 · 넓힌다 12 · 둔다 29 · 반증 6).

### 구조 판정 — 한 덩어리를 유지합니다

- 도메인별 분할(`WorkspaceFixtures`·`NoteFixtures` …)은 확장 비용을 **늘립니다**. 새 조각은
  지금 구조에서 `Fixtures.kt` 한 파일이지만, 분할하면 그 조각을 쓰는 검사마다 생성자 인자가
  하나씩 붙습니다 — 97개 파일이 이미 `fixtures: Fixtures` 를 갖고 있어 지금은 0줄입니다.
- DSL(`fixtures.note { withMembers(2) }`)은 기각입니다. `memberWithNote(` 호출 186개 중
  178개가 무인자라, 인자를 주는 7개를 위해 무인자 178개를 길게 만듭니다.
- **갈라야 할 진짜 조건**은 줄 수나 의존 개수가 아니라 「`Fixtures` 가 프로덕션 유스케이스
  핸들러를 셋 이상 주입받게 될 때」입니다. 지금은 **둘**입니다 —
  `CreateMeetingReviewHandler` 와 `StartAgentChatTurnHandler`(2차에서 `liveTurn` 이
  더했습니다). 둘 다 자기 이름의 IT 가 따로 있어 그 전제를 지킵니다. `InvitationTokenCodec` 은
  `SecureRandom` + SHA-256 뿐인 순수 함수라 이 기준에 안 셉니다.

### 한 것 다섯

1. **0인자 별칭 열둘 삭제** — `private fun saveFixture() = fixtures.memberWithNote()` 가
   7파일, `private fun fixture() = ...` 가 5파일. 본문이 한 줄도 없는 위임이라 아무것도 감싸지
   않으면서 같은 호출이 이름 두 벌로 갈려 있었습니다. 선언 12 + 호출부 101 을 폈습니다.
2. **`Fixtures.session(noteId)` 조각 추가** — `TranscriptionSession.create` 가 43파일
   68호출인데 조각이 없었습니다. 그중 **14파일 20호출이 바이트 단위로 같은 한 줄**이라
   접었습니다. 그 14파일은 세션 저장소를 그 한 줄 말고 안 쓰므로 주입 14개와 import 14개가
   같이 사라졌습니다. **만료와 시작은 인자로 열지 않았습니다** — 그 둘이 판정을 가르는 12곳은
   값 자체가 단언이라 기본값으로 묻으면 전제가 호출부에서 사라집니다. KDoc 에 「노트당 한
   번만」을 적었습니다(`uk_transcription_sessions_note_open`).
3. **Valkey 청소 확장 추가** — 공유 상태 넷(Postgres·MockWebServer·MockSoniox·분석 전송
   드레인) 중 Valkey 만 안 비워지고 있었습니다. `src/test` 전체에 `flushDb` 가 0건이고
   컨테이너는 JVM 에 한 벌입니다. 지금 안 부딪히는 것은 키가 전부 랜덤 TSID 라서인
   **우연**이지 격리가 아닙니다. `@ExtendWith` 는 스프링 컨텍스트 캐시 키에 안 들어가서
   컨텍스트는 그대로 셋입니다(실측).
   - **`TurnStreams.xadd` 에 TTL 은 걸지 않았습니다.** 조사가 「운영은 TTL 을 거는데 fixture
     는 안 건다」를 지적했지만 그 fixture 는 **ai 를 흉내 내는 것**이고 ai 는 실제로 TTL 을 안
     겁니다. `AgentChatStreamWriterIT:32` 의 `ttlSeconds == -1` 이 그 전제이고, 그 검사가
     지키는 것이 「ai 가 쓴 스트림 뒤에 우리 writer 가 TTL 을 다시 건다」입니다.
4. **fixture 기본값이 남의 검사 계약이 된 네 곳** — `fixtures.memberWithNote()` 를 무인자로
   부르고 단언에 `"테스트"`·`"제품팀"` 이 나오는 자리입니다. 가장 나쁜 것은
   `CreateNoteGuestParticipantServiceIT:93` 의 **이름 오름차순 단언**으로, `user()` 기본값을
   바꾸면 게스트 참여자 기능과 무관한 이유로 빨개집니다. 정렬이 주제인 자리는 세 이름을 검사
   쪽에서 정하고, 나머지는 `isEqualTo(fixture.user.name)` 으로 관계를 단언하게 했습니다.
   **`Fixtures` 기본값은 하나도 안 바꿨습니다.**
5. **동시성 준비의 반쪽 게이트 아홉** — `runConcurrently` 가 두 겹 래치(`ready`+`start`)로 푼
   문제를 아홉 파일이 손으로 다시 짜면서 **전부 `ready` 를 빠뜨렸습니다**.
   `gate.countDown()` 이 둘째 스레드가 `await` 에 닿기 전에 떨어질 수 있고, 그 검사들의 단언은
   **순차 실행도 그대로 만족합니다** — 경합을 증명하려던 검사가 경합 없이 초록이 됩니다.
   아홉을 `runConcurrently` 로 바꿨습니다(파일당 13~18줄 → 1~3줄). 안 바꾼 셋:
   `DiarizationJobStateHandlerIT`(래치 셋으로 3단 조율), `AgentChatExecutorConfigIT`(풀 상한
   자체가 주제), `OutboxEventRepositoryIT`(순서를 일부러 강제).

### 규약을 글로 남겼습니다 (`Fixtures` KDoc + `harness/rules/testing.md`)

- **조각과 조합은 이름으로 갈립니다** — 조각은 행 하나에 단수 이름, 조합은 행 여럿에 상태
  이름. 이름만 보고 insert 가 몇 줄인지 알 수 있어야 합니다.
- **목록을 문서에 두지 않습니다** — 시그니처가 원본입니다. 기존 표의 `user(workspace)` 는
  2026-08-07 에 사라진 시그니처였습니다. 목록은 두 번 낡았습니다.
- **0인자 별칭 금지.** 인자를 받고 본문이 있는 조립 헬퍼는 괜찮습니다.
- **기본값에 묻는 기준 세 단계** — 단언하면 값을 쓰고, 대상 코드가 그 열을 읽으면 인자로 열고,
  둘 다 아닐 때만 묻되 **왜 안 읽히는지 한 줄**을 남깁니다. 그 한 줄을 못 쓰겠으면 확인을 못 한
  것입니다.
- **반대 방향도 막습니다** — 기본값을 단언에 쓰면 그 값이 계약이 됩니다.

### 측정 (전 → 후)

| 항목 | 전 | 후 |
|---|---|---|
| 검사 | 1,587건 | 1,581건 |
| 클래스 시간 | 87.07s | 85.36s |
| LINE | 95.7% | 95.9% |
| BRANCH | 75.2% | 75.4% |
| 스프링 컨텍스트 | 3 | 3 (안 늘었습니다) |
| 0인자 별칭 | 12 | 0 |
| 반쪽 게이트 | 12 | 3 (전부 의도된 것) |
| `TranscriptionSession.create` 를 손으로 부르는 파일 | 43 | 29 |

### 안 한 것과 이유 (다음 흐름 후보)

- `TranscriptSegment` 조각 — 본문과 시각이 단언 대상인 자리가 섞여 있어 기본값을 만들면
  「단언하는 값」과 「자리채움」이 호출부에서 구별이 안 됩니다. 접으려면 발화 목록
  조합(`segments(noteId, count)`)이 맞고, 그건 열린 READY 세션을 남겨 agentcontext 의 「아직
  녹음 중」이 참이 됩니다 — 별도 판단이 필요합니다.
- **`WorkspaceSteps.사용자를_만든다` 를 `Fixtures.user` 로 통째 위임하지 않습니다** — 개인 홈
  워크스페이스와 그 ADMIN 참여가 사라집니다. (앞서 근거로 들었던 「고정 이메일」은
  **틀렸습니다** — `Fixtures.user` 가 이메일을 인자로 받습니다. 남는 근거는 홈 워크스페이스
  하나이고 그것만으로 충분합니다.)
- **`@EnableJpaAuditing` 에 `DateTimeProvider` 가 없어** `@CreatedDate`/`@LastModifiedDate`
  가 주입 `Clock` 을 안 탑니다. 다만 **고쳐도 사라지는 SQL 은 0곳**이라(감사 컬럼을 미는 SQL
  이 1곳뿐) 검사 정리 목적으로는 하지 않습니다.
- **준비용 SQL 은 대부분 정당합니다** — 초대 만료 3곳(`expires_at` 이 `updatable=false`),
  리스 만료(`releaseLease()` 는 null 로 만들어 재개 조건에 안 걸립니다), `@LastModifiedDate`
  밀기, `ON DELETE SET NULL` 자체가 검증 대상인 자리. 범용
  `backdate(table, column, id, to)` 헬퍼는 만들지 않습니다 — 테이블·컬럼을 문자열로 받으면
  오타가 컴파일이 아니라 「0행 갱신」으로 조용히 통과하고, 검사는 늙지 않은 행을 보며 초록이
  됩니다.

### 이번 흐름에서 운영 코드는 한 곳만 건드렸습니다

`CloseStaleTranscriptionSessionsService` 의 잠금 뒤 재판정을
`TranscriptionSession.isStale` 에 맡긴 것(앞 절에 기록).

### 2차 — 권장 단계 마저 적용

#### 한 것 다섯

1. **화자 분리 잡의 죽은 준비 의식 (8파일)** — `startAssembling("t", …)` +
   `recordMerged("k", 16_000, false)` 두 줄이 아무것도 남기지 않습니다. `recordMerged` 가 쓰는
   세 열(`mergedS3Key`·`mergedSamples`·`mergedResampled`)을 `src/main` 이 한 번도 안 읽고
   (`MergePlan.toMeetingMs` 는 인자를 받지 엔티티를 안 봅니다), `startAssembling` 이 잡는
   lease 는 바로 뒤 `recordSubmitted`·`awaitReview` 가 **둘 다 `releaseLease()` 로 지웁니다**.
   재개 조회 `findStaleSubmitted` 는 `stage`·`providerJobId`·`submittedAt` 만 봅니다.
   AWAITING_REVIEW 로 끝나는 다섯은 네 줄이 한 줄이 됩니다.
2. **`Fixtures.invitation` 조각 + `pendingInvitation` 조합** — 수락·거절·취소 IT 셋의
   `fixture()` 가 줄 단위로 같았습니다. **만료 SQL 세 벌이 사라집니다** — 셋 다 자기가
   `expiresAt = now + 1일` 로 만들어 놓고 SQL 로 과거로 밀고 있었는데, `expiresAt` 이 생성
   인자라 처음부터 과거를 주면 됩니다. 세 파일에서 `JdbcTemplate` 주입이 통째로 빠집니다.
   남는 만료 SQL 셋은 초대를 `CreateWorkspaceInvitationService` 가 만들고 그 서비스가 검증
   대상이라 만료를 바깥에서 줄 구멍이 없습니다.
3. **`Fixtures.agentChat` 조각** — `AgentChat.create` 25호출 중 20이 같은 DB 저장 체인이었고
   `newChat`·`newChatId`·`saveChat`·`chat`·인라인 다섯 이름으로 흩어져 있었습니다. 13파일에서
   접히고 **8파일에서 `agentChatJpaRepository` 주입이 사라집니다.** 값을 명시하는 자리 셋만
   남겼습니다 — `"내가 정한 제목"`·`"   "`(DEFAULT_TITLE 정규화)·`"남의 것"`(title 이 아니라
   **user** 가 다른 자리).
4. **`Fixtures.liveTurn` 조합** — `memberWithNote → agentChat → start` 세 줄이 9파일에 있었고
   두 곳은 `private data class` 선언까지 여덟 줄이 diff 0 이었습니다. 호출부는
   `val (f, chatId, turnId) = fixtures.liveTurn()` 한 줄이라 이름이 그대로 남습니다. 선언
   19곳 + 지역 헬퍼 셋이 사라집니다.
   - **프로덕션 핸들러에 위임한 이유**: 턴 행과 질문(USER) 행을 `StartAgentChatTurnHandler` 가
     한 트랜잭션으로 넣습니다. 손으로 만들면 「시작된 턴」의 정의가 두 벌이 됩니다.
   - **`StartAgentChatTurnHandlerIT` 와 `AgentChatTurnConcurrencyIT` 는 이것을 쓰지
     않습니다** — 그 핸들러가 그 두 파일의 검증 대상이라 전제로 쓰면 거울입니다. 거꾸로 그
     IT 가 있어서 나머지가 이 조합에 기대도 됩니다.
   - 이로써 `Fixtures` 가 주입받는 프로덕션 **유스케이스 핸들러**가
     둘이 됐습니다(`CreateMeetingReviewHandler`·`StartAgentChatTurnHandler`). 같이 들어온
     `InvitationTokenCodec` 은 `SecureRandom` + SHA-256 뿐인 순수 함수라 이 기준에 안
     셉니다 — DB 도 협력자도 없어 검사의 전제가 그것에 매달리지 않습니다. 이 수가 도메인별
     분할을 판단할 기준입니다 — 줄 수나 의존 개수가 아니라 「저장 fixture」가 「흐름
     fixture」로 바뀌는 지점이기 때문입니다. **셋째를 넣고 싶어지면 그때 그 도메인을
     가릅니다.**
5. **`user(image)` 인자와 Steps 본문 위임** — `Fixtures.user` 가 셋째 인자를 리터럴 `null` 로
   박아 둬서 프로필 이미지를 단언하는 세 파일이 fixture 를 못 쓰고 있었습니다(세 파일 다
   주석으로 그 이유를 적어 뒀습니다). 인자를 열고 셋을 같이 옮겼습니다 — **인자만 더하고
   호출부를 안 옮기면 아무도 안 쓰는 노브가 하나 생깁니다.** `noteOnly(title)` 은 18호출이
   전부 무인자라 인자를 뺐습니다. `WorkspaceSteps`·`NoteSteps` 는 이름과 시그니처를 그대로
   두고 본문만 조각에 위임했습니다(호출부 0줄 변경).

#### 측정 (1차 뒤 → 2차 뒤)

| 항목 | 1차 뒤 | 2차 뒤 |
|---|---|---|
| 검사 | 1,581건 | 1,581건 |
| 클래스 시간 | 85.36s | 84.41s |
| LINE | 95.9% | 95.9% |
| BRANCH | 75.4% | 75.4% |
| 스프링 컨텍스트 | 3 | 3 |
| `AgentChat.create` 를 손으로 부르는 DB 파일 | 13 | **0** |
| `startAssembling` 이 있는 파일 | 8 | **0** |
| 만료 SQL | 6 | 3 (남는 셋은 구조적으로 못 옮깁니다) |
| `Fixtures` 주입 파일 | 97 | 100 |

이 배치 30파일 / +229 −361.

#### 여전히 안 하는 것

- `TranscriptSegment` 조각 — 본문과 시각이 단언 대상인 자리가 섞여 있어 기본값을 만들면
  「단언하는 값」과 「자리채움」이 호출부에서 구별이 안 됩니다. 접으려면 발화 목록
  조합(`segments(noteId, count)`)이 맞은데, 그건 **열린 READY 세션을 남겨** agentcontext 의
  「아직 녹음 중」이 참이 되고, `uk_transcription_sessions_note_open` 때문에 같은 노트에 두 번
  못 부릅니다. 별도 판단이 필요합니다.
- `newChat`·`newChatId` 지역 헬퍼 셋 — 턴 없는 대화를 만들거나 한 대화에 턴을 둘 세우는 자리가
  실제로 있습니다. `liveTurn` 은 한 대화에 턴 하나까지입니다(`AgentChatTurnCreationHandler` 가
  살아 있는 턴을 거부합니다).
- 범용 `backdate(table, column, id, to)` SQL 헬퍼 — 테이블·컬럼을 문자열로 받으면 오타가
  컴파일이 아니라 「0행 갱신」으로 조용히 통과하고, 검사는 늙지 않은 행을 보며 초록이 됩니다.

이 판단 기준은 이제 `Fixtures.kt` 의 KDoc 에도 있습니다(server `27a3c73a`). 규칙이 그것이
다스리는 코드 옆에 없으면 낡습니다 — 실제로 이 문서의 「구조 판정」이 2차에서 바로
낡았습니다.
