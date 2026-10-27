# 사용자 언어 전달과 회의 언어 고정

> 채팅에는 첫 메시지 때 고정한 대화 언어를 보내고, 회의에는 시작한 사람의 언어를 한 번 저장해 실시간 처리와 회의 뒤 분석에 함께 보낸다.

- 이슈: [APP-1299](https://linear.app/minswon/issue/APP-1299)
- 프로젝트: [PRO-66 웹 국제화](../../prd.md)
- 영향받는 서비스: heymoa-server · heymoa-ai
- 계약 변경: [APP-1298](../APP-1298/spec.md)이 소유하는 `contracts/specs/openapi3-ai.yml`의 선택 필드 `language`를 소비한다. snapshot 응답은 server 구현에서 생성하는 `contracts/specs/openapi3-server.yml`에 반영한다.
- 근거 계약·ADR: [계약 소유권과 동기화 방향](../../../../contracts/README.md) · [AI REST 계약](../../../../contracts/specs/openapi3-ai.yml) · [server REST 계약](../../../../contracts/specs/openapi3-server.yml) · [server–ai 경계](../../../../contracts/server-ai.md) · [공통 규약](../../../../contracts/common-conventions.md) · [프로젝트 계약](../../docs/contract.md)
- 읽은 문서: docs `origin/main @ 5a4e7e5a`, heymoa-ai `pro-66/웹-국제화 @ f6d40a4f2`, heymoa-server `origin/dev @ f8f039da`

## 문제

코드에서 확인한 현재 구조다. `persistence/src/main/resources/db/migration/V20261021_1956__user_language.sql`이 사용자 언어를 저장하며 미설정 사용자는 NULL이다. `core/src/main/kotlin/com/heymoa/shared/domain/Language.kt`가 언어를 정의한다. 사용자 언어는 `UserDaoImpl.findCurrentUserInfo`에서 `CurrentUserInfoProjection.language`로 읽을 수 있고, `MeetingStarterHandler`도 이 조회를 사용한다.

server가 AI에 보내는 채팅 본문에는 언어가 없다. `DispatchAgentChatHandler.start`는 질문한 사람의 `userId`와 `workspaceId`를 알고 `AgentChatMessageApiRequest`를 만들며, `resume`은 `ResumeApprovalApiRequest`를 만든다. `AgentChatAiClient`는 이 본문을 JSON으로 전송한다. `api/src/main/kotlin/com/heymoa/common/presentation/api/ApiLocaleResolver.kt`는 `Accept-Language`로 server 오류 문구만 고르며 계정 언어를 읽지 않는다.

`core/src/main/kotlin/com/heymoa/note/domain/Note.kt`에는 언어 필드가 없고 시작한 사람은 `meetingStartedById`에 남는다. 회의 분석은 `MeetingAnalysisPayloadFactory.create`가 만든 본문을 `CaptureMeetingAnalysisRequestHandler.capture`에서 저장한 뒤, AI가 요청 ID로 다시 읽는다. 실시간은 `GetTranscriptAnalysisSnapshotService`가 snapshot을 제공한다. 두 본문 모두 언어가 없다. `NoteTranscriptStateProjection`에는 회의 종료 여부와 전사 순서만 있어 현재 사용자 설정을 알 수 없다.

AI의 수신 제약과 언어별 처리 구성은 [APP-1298](../APP-1298/spec.md#문제)에 둔다.

## 설계

회의 언어는 회의를 시작한 사람의 언어로 고정한다. NULL을 허용하는 `notes.language`를 추가하고, 처음 회의를 시작할 때 `users.language`를 한 번 기록한다. 허용 언어는 `core/src/main/kotlin/com/heymoa/shared/domain/Language.kt`를 따르며 미설정 사용자와 옛 회의는 NULL을 유지한다. 기존 행을 현재 사용자 설정으로 채우지 않는다.

```mermaid
flowchart TD
    U["첫 메시지의 계정 설정<br/>`users.language`"] --> C["대화 언어 고정 후 요청 작성<br/>`start`·`resume`"]
    C --> CB["요청 본문 전달<br/>`language`"]
    M["처음 회의를 시작한 사람<br/>`users.language`"] --> T["회의 시작과 함께 한 번 기록<br/>`MeetingStarterHandler`"]
    T --> N["회의에 저장한 언어<br/>`notes.language`"]
    N --> A["회의 분석 본문 캡처<br/>`MeetingAnalysisPayloadFactory.create`"]
    A --> P["저장한 본문 제공<br/>`CreateMeetingAnalysisRequest`"]
    N --> L["실시간 조회 본문 제공<br/>`TranscriptAnalysisSnapshotResponse`"]
    CB --> AI["heymoa-ai에서 언어 선택"]
    P --> AI
    L --> AI
    Z["미설정 사용자·옛 회의<br/>`NULL`"] --> K["언어 생략 또는 `ko`<br/>한국어 처리"]
    X["문제: 재개·설정 변경 때 재기록"] -.->|"금지"| N
```

`MeetingStarterHandler`가 이미 사용하는 `findCurrentUserInfo`에서 시작자 언어를 얻도록 확장한다. 현재 `resolve`는 시작자의 표시 정보를 읽는 함수이므로, 여기를 호출했다는 이유로 언어를 매번 쓰면 안 된다. `Note.startMeetingBy`가 처음 시작과 일시정지 후 재개를 함께 다루는 점을 고려해 최초 시작에서만 기록한다. 처음 저장한 언어가 NULL이어도 재개할 때 다시 채우지 않는다. 구체적인 호출 연결과 영속 매핑 변경은 plan에서 정하되, 언어 기록은 회의 시작과 함께 반영한다.

사용자 설정 변경·회의 재개·분석 요청자의 변경은 저장한 회의 언어를 바꾸지 않는다. `core/src/main/kotlin/com/heymoa/note/application/ResolveMeetingAnalysisRequesterHandler.kt`의 시작자·녹음 시작자·ADMIN 순서는 분석 권한에 쓸 요청자를 정하는 규칙이다. 그 대체 요청자의 언어로 회의 언어를 다시 정하지 않는다.

| 전달 대상 | 값의 출처와 변경 위치 | 유지할 경계 |
|---|---|---|
| 채팅 시작 | `AgentChatTurnCreationHandler.create`가 첫 메시지와 같은 트랜잭션에서 대화 언어를 고정하고 `DispatchAgentChatHandler.start`가 저장된 언어를 보낸다 | 첫 메시지 시점의 계정 언어다. 미설정은 한국어로 확정하며 설정 변경은 새 대화부터 적용한다 |
| 승인 재개 | `DispatchAgentChatHandler.resume`이 저장된 대화 언어를 `ResumeApprovalApiRequest`에 싣는다 | AI가 시작 요청의 구성을 붙잡고 있다고 가정하지 않는다. 현재 계정 언어를 다시 읽지 않는다 |
| 회의 뒤 분석 | `core/src/main/kotlin/com/heymoa/analysis/application/dto/MeetingAnalysisSource.kt`까지 저장된 노트 언어를 읽어 `api/src/main/kotlin/com/heymoa/analysis/infra/ai/MeetingAnalysisPayloadFactory.kt`의 `create`에 전달한다 | 언어는 `CreateMeetingAnalysisRequest` 본문에 두고 캡처 때 고정한다. 조회할 때 현재 설정을 덧붙이지 않는다 |
| 실시간 snapshot | `core/src/main/kotlin/com/heymoa/proposal/application/dto/NoteTranscriptStateProjection.kt`에서 저장된 언어를 읽어 `GetTranscriptAnalysisSnapshotService`와 `TranscriptAnalysisSnapshot`를 거쳐 `api/src/main/kotlin/com/heymoa/proposal/presentation/api/dto/TranscriptAnalysisSnapshotResponse.kt`로 전달한다 | 회의 뒤 분석과 같은 `notes.language`를 사용한다. 별도 사용자·워크스페이스 조회로 다시 결정하지 않는다 |

채팅 언어는 첫 메시지 때 `agent_chats.language`에 저장하며 미설정이면 한국어로 확정한다. 기존 대화의 새 언어 열은 한국어 기본값으로 추가하고, 새로 생성하는 대화는 첫 메시지 전까지 NULL로 저장한다. 첫 메시지와 같은 트랜잭션의 조건부 갱신은 NULL일 때만 언어를 기록한다. 이후 메시지와 승인 재개는 현재 계정 언어를 읽지 않고 저장된 값을 보낸다. 회의 언어가 NULL인 경우도 AI의 한국어 기본 동작을 사용한다. 구체적인 직렬화 선택은 plan에서 정하며, 선택 필드의 형식과 수신 규칙은 [APP-1298의 계약 변경](../APP-1298/spec.md#설계)과 [AI REST 계약](../../../../contracts/specs/openapi3-ai.yml)을 따른다. 계약 스키마와 정규식을 이 문서에 다시 적지 않는다.

회의 분석의 큐 메시지는 본문을 운반하지 않는다. `core/src/main/kotlin/com/heymoa/analysis/application/CaptureMeetingAnalysisRequestHandler.kt`의 저장 본문에 언어를 포함하고, 기존처럼 요청 ID로 제공한다. 캡처 뒤 재전달·조회가 같은 언어를 유지하는지 확인한다. `core/src/testFixtures/resources/contracts/meeting-analysis/`의 `*.request.json` 골든 픽스처는 본문 생성 변경과 함께 검토한다. 기존 무언어 요청의 호환성을 보존하고, 언어가 있는 본문을 재생성·교환해 검증한다. 과거 교환 기록인 callback·receipt를 검증 없이 새 결과로 취급하지 않는다.

AI 요청 계약의 변경 책임은 APP-1298에 둔다. server가 제공하는 snapshot은 server 코드와 문서 테스트를 통해 생성 계약에 반영한다. 공통 계약 반영과 수신 호환성 확인이 끝난 뒤에만 값을 보내기 시작한다.

```mermaid
flowchart TD
    D["문서 계약 반영<br/>`openapi3-ai.yml` 선택 필드"] --> A["heymoa-ai 선배포<br/>새 필드 수용·누락은 `ko`"]
    A --> M["heymoa-server 마이그레이션<br/>`notes.language` 추가"]
    M --> S["heymoa-server 배포<br/>회의 언어 기록·본문 전달"]
    S --> V["저장값·요청·조회 본문 검증"]
    V -->|"실패"| R["heymoa-server부터 되돌림"]
    R --> K["새 본문에 언어 없음<br/>한국어 처리"]
    R --> Q["저장 본문·큐 잔여분 확인"]
    Q --> B["필요하면 heymoa-ai 되돌림"]
    S -.-> X["문제: heymoa-ai부터 되돌림<br/>`extra` 검증으로 새 필드 거부"]
```

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| 이슈 본문처럼 채팅에 `Accept-Language` 헤더 전달 | 사용자가 본문 필드로 변경했다. 다른 처리 경로와 전달 방식을 맞추고 계약 스키마와 턴 기록에서 확인할 수 있다. server 오류 문구 협상과 의미가 겹치는 것도 피한다 |
| 실시간·회의 뒤 분석 때마다 현재 사용자 언어 조회 | 회의 중 설정을 바꾸거나 분석 요청자가 바뀌면 같은 회의가 서로 다른 언어로 처리된다. 시작자의 언어를 회의에 고정하기로 확정했다 |
| 옛 회의의 언어를 현재 시작자 설정으로 채움 | 옛 회의는 NULL에서 한국어로 처리하기로 확정했다. 현재 설정으로 과거 회의 언어를 추정하지 않는다 |

## 범위 밖

채팅 제목의 `api/src/main/kotlin/com/heymoa/agentchat/infra/ai/AgentChatTitleAiClient.kt`와 `TitleRequest`는 바꾸지 않는다. 질문과 답만 보내고 AI가 질문 언어를 따르는 기존 동작을 유지한다. 노트 삭제 재연결과 프로젝트 분석은 한국어를 유지하며 언어 전달 범위에 넣지 않는다.

AI의 프롬프트 등록·언어별 조립·문구 번역은 APP-1298이 맡는다. 사용자 언어 설정 API, web·desktop의 언어 선택, `ApiLocaleResolver`의 오류 문구 협상도 이번 범위 밖이다. 프로젝트 계약 문서의 기존 계정 언어·오류 언어 규칙을 바꾸지 않는다.

## 실패와 되돌리기

| 실패 | 감지 방법과 영향 | 복구 |
|---|---|---|
| 언어 열 추가 또는 영속 매핑 누락 | 마이그레이션·저장 후 재조회 검사로 확인한다. 회의 시작이나 언어 전달이 실패할 수 있다 | server 배포를 중단하거나 되돌린 뒤 스키마·매핑을 맞춘다 |
| 최초 시작 외의 시점에서 언어 덮어쓰기 | 설정 변경·다른 사람의 회의 재개 뒤 저장값과 두 본문을 비교한다. 실시간과 회의 뒤 결과 언어가 달라질 수 있다 | server를 먼저 되돌리고 최초 시작 조건을 고친다. 잘못 기록된 값을 추정으로 일괄 수정하지 않는다 |
| 본문 또는 snapshot 전달 누락 | 실제 전송·조회 본문과 골든 픽스처·짝 검사로 감지한다. 누락만으로는 AI가 실패하지 않고 한국어로 처리하므로 HTTP 성공만으로 판정하지 않는다 | 값을 읽는 경로와 직렬화를 고쳐 다시 배포한다 |
| 옛 AI에 새 필드 도달 | 요청 검증 거부 또는 실시간의 `BLOCKED_CONTRACT`로 드러난다 | 새 필드를 받는 AI를 복구하거나 server를 먼저 되돌린다 |

되돌림은 반드시 server부터 한다. server만 되돌리면 이후 새로 만드는 요청은 언어를 보내지 않아 AI가 한국어로 처리한다. 추가한 `notes.language`는 남겨 두며, 열 삭제를 애플리케이션 복구의 조건으로 삼지 않는다. 언어 열을 삭제하면 시작 때 고정한 값을 잃고, 이미 생성된 결과의 언어도 애플리케이션 되돌림으로 바뀌지 않는다.

AI를 먼저 되돌리면 server가 보낸 필드를 `extra="forbid"`로 거부한다. 또한 캡처한 분석 본문은 server를 되돌려도 언어 필드가 남는다. AI까지 되돌릴 때 확인할 잔여 요청과 구체적인 복구 절차는 [APP-1298의 실패와 되돌리기](../APP-1298/spec.md#실패와-되돌리기)에 둔다.

## 열린 질문

없습니다. spec 작성 뒤 사용자가 아래를 정했다.

- 채팅은 첫 메시지에서 `agent_chats.language`에 언어를 고정한다. 기존 대화는 한국어를 유지하고 새 대화의 미설정 사용자도 한국어로 확정한다. 이후 메시지와 승인 재개에는 저장한 대화 언어를 보내며 설정 변경은 새 대화부터 적용한다(2026-10-27 사용자 확정)
- 회의 언어가 NULL이면 회의 분석·snapshot의 `language` 필드를 뺀다. 채팅은 미설정 사용자를 한국어로 확정하므로 `ko`를 보낸다

## 성공 기준

- [ ] 영어 사용자가 처음 시작한 회의를 저장 후 다시 읽으면 `notes.language = en`이다. 미설정 사용자와 옛 회의는 NULL을 유지한다.
- [ ] 회의 시작 뒤 사용자 설정을 바꾸거나 다른 사람이 회의를 재개해도 저장한 언어는 바뀌지 않는다. 처음 기록한 값이 NULL인 경우도 같다.
- [ ] 영어 회의의 캡처된 분석 본문과 실시간 snapshot에 `language: en`이 실린다. 설정 변경·분석 요청자 대체 후에도 같은 값을 사용한다.
- [ ] 같은 분석 요청 ID의 저장 본문을 다시 조회하거나 재전달해도 캡처한 언어가 유지된다. `core/src/testFixtures/resources/contracts/meeting-analysis/*.request.json`의 기존 무언어 경우와 영어 본문 경우를 검증한다.
- [ ] 영어 사용자의 채팅 시작·승인 재개 요청 본문에 `language: en`이 실린다. 미설정 사용자는 첫 메시지에서 한국어로 확정된다. 기존 대화는 한국어를 유지한다. 계정 설정을 바꿔도 같은 대화의 메시지·승인 재개 언어는 유지되며 새 대화부터 새 설정을 적용한다.
- [ ] server의 오류 문구용 `Accept-Language`와 계정 언어가 다른 경우에도 AI 본문은 저장된 대화 언어를 사용한다. 채팅 제목 요청에는 언어를 추가하지 않는다.
- [ ] 수신 호환성을 갖춘 AI와 server의 `pair` 검사에서 영어 회의의 분석·실시간 결과가 왕복하고, 기존 무언어 한국어 요청도 성공한다.
