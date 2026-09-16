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

배관은 `support/concurrent/runConcurrently` 로 모았다. **코루틴은 안 쓴다** — 증명 대상이 「진짜 OS 스레드가 DB 락을 잡는가」이고 Spring 의 트랜잭션 컨텍스트가 ThreadLocal 이라 같은 스레드에서 돌리면 격리를 아예 못 본다. 30건 전부 아니오다.

### 남긴 것

`DiarizationStage.CONFIRMED` 에 **어떤 잡도 도달하지 않는다.** `confirm()` 호출자가 0이고, 화자 이름을 달아도 stage 를 안 옮기며, `isTerminal()` KDoc 이 말하는 워치독이 그것을 안 부른다. 두 메서드만 지우면 도달 불가능한 종료 상태가 enum·KDoc·DB CHECK 에 남은 채 눈에 안 보이게 굳으므로 남겼다 — 별도 판단이 필요하다.
