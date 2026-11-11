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

---

## Linear 원문 보존 (2026-11-11)

갱신: 2026-11-11

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1299/ai-요청-언어-전달과-채팅회의-언어-고정)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 그대로 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체는 내려받지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

사용자 언어 설정이 AI 요청으로 전달되지 않아 영어 사용자도 한국어 답변과 회의 결과물을 받습니다. 서버에서 대화·회의의 결과물 언어를 고정하고 AI가 같은 언어로 처리할 수 있도록 전달합니다.

## 하는 것

- [ ] 채팅은 첫 메시지에서 계정 언어를 대화에 고정합니다. 미설정 사용자는 한국어로 확정하며 기존 대화는 한국어를 유지합니다.
- [ ] 이후 메시지와 승인 재개 본문 최상위 `language`에 저장된 대화 언어를 보냅니다. 계정 설정 변경은 새 대화부터 적용합니다.
- [ ] 회의는 최초 시작자의 계정 언어를 저장합니다. 회의 재개·계정 설정 변경·분석 요청자 대체로 바꾸지 않습니다.
- [ ] 캡처된 회의 분석 본문 최상위와 실시간 snapshot에 저장된 회의 언어를 전달합니다. 미설정·옛 회의는 NULL을 유지하고 JSON 필드를 생략합니다.
- [ ] server 소유 snapshot 계약을 생성하고 docs 미러에 반영합니다. AI 수신 계약은 <issue id="c1829a0d-5d77-4a3b-8788-da917537cf4f" label="APP-1298" href="https://linear.app/minswon/issue/APP-1298/요청-언어에-맞춘-프롬프트-선택-채팅-회의-분석-실시간-프로젝트-분석" />에서 관리합니다.

## 안 하는 것

* AI 프롬프트와 언어별 실행 구성: <issue id="c1829a0d-5d77-4a3b-8788-da917537cf4f" label="APP-1298" href="https://linear.app/minswon/issue/APP-1298/요청-언어에-맞춘-프롬프트-선택-채팅-회의-분석-실시간-프로젝트-분석" />입니다.
* 채팅 제목, 노트 삭제 재연결, 프로젝트 분석, Soniox 언어 힌트는 바꾸지 않습니다.
* 기존 회의의 언어를 현재 사용자 설정으로 추정해 채우지 않습니다.
* 운영 배포는 별도입니다. AI를 먼저 배포하고 서버를 뒤에 배포합니다.

## 완료 기준

- [ ] 영어 사용자의 첫 메시지가 대화 언어를 영어로 저장하고, 설정 변경 뒤에도 같은 대화의 메시지·승인 재개는 영어를 유지합니다. 새 대화에는 새 설정을 적용합니다.
- [ ] 기존 대화와 미설정 사용자의 새 대화는 한국어로 처리됩니다.
- [ ] 영어 회의는 저장·재조회·다른 멤버의 재개 뒤에도 언어가 같으며 분석 캡처·재조회·snapshot에 영어가 전달됩니다.
- [ ] 기존 무언어 회의 본문과 NULL 필드 생략이 유지되고, 영어 캡처 본문이 AI 실제 수신 모델을 통과합니다.
- [ ] 서버 로컬 게이트와 AI 영어 분석·실시간 짝 검사를 통과합니다.

---

* 연계: [APP-1298](<https://linear.app/minswon/issue/APP-1298>), [APP-1283](<https://linear.app/minswon/issue/APP-1283>)
* PRD: docs `projects/PRO-66-웹-국제화/prd.md`
* 설계: docs `projects/PRO-66-웹-국제화/spec/APP-1299/spec.md` (대화별 언어 고정 사용자 결정 반영)
```

### Linear 댓글 원문

#### 댓글 82dc63b6-9102-493e-bb56-bbac5d35fce2

```json
{
  "id": "82dc63b6-9102-493e-bb56-bbac5d35fce2",
  "attachments": [],
  "createdAt": "2026-10-27T10:00:38.231Z",
  "updatedAt": "2026-10-27T11:36:56.744Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "2180196e-15f1-4fb9-bad3-a6c546370cbe",
    "name": "minswon"
  },
  "onBehalfOf": null
}
```

```markdown
반영: https://github.com/team-minswon/heymoa-server/pull/543 → dev squash 51baf3c79b33164b83318f25c1e20c6d6b8a0fa4

**된 것**
- 채팅 첫 메시지의 언어를 고정하고 후속 메시지·승인 재개에 저장된 언어를 전달합니다. 기존 대화와 미설정 사용자는 ko를 사용합니다. 회의는 첫 시작 때 언어를 저장하며 분석 본문·snapshot에 전달합니다.
- 로컬 spotlessCheck build 4,175개 및 clean openapi3(158 paths) 통과, 독립 리뷰에서 재현 가능한 결함 없음, 병합 dev tree와 검증 HEAD9166c6f3의 동일성을 확인했습니다.
- 최신 pair는 AI8ca06a1d/servera0a4ffca 조합으로 108 passed, 7585 deselected, 294.59s, warning0입니다. 기존/미설정 대화 DB 언어 고정 검증은 서버 테스트와 구분합니다.
- spec·서버 계약은 docs PRO e3f97576 및 docs main PR307/304에 반영됐습니다. 서버 계약 blob64f2dffb가 동일합니다. 검토용 docs PR305/306은 반영 SHA와 함께 닫았습니다.
- dev CI https://github.com/team-minswon/heymoa-server/actions/runs/40485074940 빌드·ECR 게시 모두 SUCCESS입니다. ECR heymoa-server:51baf3c79b33164b83318f25c1e20c6d6b8a0fa4의 digest는 sha256:852a7be9657117906374a8609642d6177bc8449606192bf3fc5180da0b7a70f7입니다.
- 이후 사용자 명시 배포 승인에 따라 AI 선배포 성공을 확인한 뒤 서버 Deploy를 실행했습니다. https://github.com/team-minswon/heymoa-server/actions/runs/40496276505 SUCCESS/completed입니다.
- 최종 ECS heymoa-server:149는 COMPLETED, desired2/running2/pending0입니다. 신규 task95040038b1594131b512373a397d90ce 및 bc88c69bf2ff43e797c4b6c03d0aa5e7 모두 RUNNING/HEALTHY이며 실제 실행 image SHA51baf3c7·digest852a7be9가 일치합니다.
- 두 번째 task는 기동 중 일시 UNHEALTHY였으나 교체 없이 Started ApplicationKt(기동106.396초/process120.846초) 이후 HEALTHY로 회복했습니다. 첫 task도 정상 기동을 확인했습니다.
- 마이그레이션 검증 근거는 Flyway DB 연결 이후 JPA 초기화·애플리케이션 기동·health 통과입니다. Flyway command 성공 로그는 ERROR 레벨 설정으로 출력되지 않으며 운영 DB 직접 조회는 하지 않았으므로 개별 DDL 적용 성공을 별도 확인했다고 단정하지 않습니다.
- APP-1299 Done 및 로컬 dev 동기화·전용 작업 트리 정리를 완료했습니다. 롤백 기준은 기존 task148 / SHA df0b1f6738d3b35ce11de909c5e98b3ac5aab6cc입니다.

**안 된 것**
- APP-1299 범위에 남은 작업은 없습니다. PRO-66 web backlog와 프로젝트 전체 Done은 이번 범위에 포함하지 않습니다.

**설계와 달라진 것**
- 사용자 결정으로 요청별 언어 선택을 대화 첫 메시지에서 고정하는 정책으로 바꿨으며 spec에 반영했습니다. 미해결 설계 사항은 없습니다.
```

#### 댓글 6cf707f9-482b-4850-9be0-92405d0469aa

```json
{
  "id": "6cf707f9-482b-4850-9be0-92405d0469aa",
  "attachments": [],
  "createdAt": "2026-10-27T08:51:41.050Z",
  "updatedAt": "2026-10-27T09:30:37.991Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "2180196e-15f1-4fb9-bad3-a6c546370cbe",
    "name": "minswon"
  },
  "onBehalfOf": null
}
```

```markdown
APP-1299 서버 구현과 배포 전 준비 현황입니다.

- PR https://github.com/team-minswon/heymoa-server/pull/543 은 dev 대상 Ready for review입니다. HEAD 9166c6f347ee37e9c1105f01d6eff30ae298ae82이며, 마지막 커밋은 plan의 docs 체크포인트 연결만 변경합니다. 제품 코드 ba8acb16, origin/dev df0b1f67은 그대로입니다.
- 서버 로컬 spotlessCheck build 전체 4,175개 테스트 통과, clean openapi3 생성 성공(158 paths)입니다. 이후 변경 없는 입력으로 로컬 gate를 재확인했습니다. 독립 코드 리뷰에서 재현 가능한 결함이 발견되지 않았습니다. 최신 PR CI는 실행 중입니다.
- docs 전용 브랜치 checkpoint/push 완료: docs/app-1299/request-language @0c2867ee, docs/app-1299/server-contract @67e98694. 공유 docs PRO 최신화와 APP-1298 통합은 AI 담당이 진행하므로 서버는 공유 PRO/main을 변경하지 않습니다.
- 서버 heymoa-app:app-1299 실제 이미지 ID는 sha256:a0a4ffca7975dd9ebed3056908ef7a8cbc47a6aed4a7b2e4463fedcabf129b04이며 변경 없습니다.
- 기존 실제 pair: PAIR_SERVER_IMAGE=heymoa-app:app-1299 PAIR_AI_IMAGE=heymoa-ai:app-1298 PAIR_KEEP=1 uv run pytest -m "pair and not eval" -q --tb=short → 108 passed, 7542 deselected, 305.65s, warning0. AI 실제 이미지 sha256:941dae36cb5da5a51c104f36324cd8452161ddd2c2455b204d34b1b363dff632 기준입니다.
- pair 범위는 tests/e2e/pair 전체, AI 직접 EN 시작/REJECTED 승인 재개, 언어 생략 KO 회귀, 서버 EN 분석본문·snapshot 전달 및 EN 프롬프트 선택입니다. 기존/미설정 대화의 DB 언어 고정은 서버 테스트 근거와 분리합니다. 계약 unit 8 passed도 pair와 별개입니다. AI의 최신 dev 통합 후 새 이미지 pair 결과는 아직 위 108개 근거에 포함하지 않습니다.
- 남은 항목은 공유 docs PRO/main land 시점 조율, 최신 AI 이미지 pair 결과, dev 반영 순서 확정입니다. dev 병합과 실제 배포는 수행하지 않았으며 이슈는 In Progress로 유지합니다. 저장소 workflow상 dev push는 이미지 빌드·게시이고 실제 배포는 deploy.yml workflow_dispatch입니다.
```

#### 댓글 bc515d3e-5c26-4ed3-9c48-8a4d80fee0aa

```json
{
  "id": "bc515d3e-5c26-4ed3-9c48-8a4d80fee0aa",
  "attachments": [],
  "createdAt": "2026-10-27T08:42:59.590Z",
  "updatedAt": "2026-10-27T08:42:59.561Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "2180196e-15f1-4fb9-bad3-a6c546370cbe",
    "name": "minswon"
  },
  "onBehalfOf": null
}
```

```markdown
사용자께서 채팅 언어를 대화별로 고정하도록 변경 승인하셨습니다. 이슈 본문과 로컬 spec·plan을 이 결정에 맞췄습니다.
- 첫 메시지와 같은 트랜잭션에서 대화 언어를 한 번 기록합니다. 미설정은 ko로 확정하고 기존 대화는 ko를 유지합니다.
- 이후 메시지와 승인 재개는 현재 계정 설정 대신 저장한 대화 언어를 보냅니다. 설정 변경은 새 대화부터 적용합니다.
- 기존 대화 유지·첫 메시지 시점 확정·설정 변경·승인 재개 전송의 서버 통합 검사가 통과했습니다. 전체 게이트와 새 짝 검사 이미지를 다시 만들겠습니다.
- 회의 언어 고정과 snapshot 계약은 바뀌지 않습니다. 영어 실제 캡처 fixture의 날짜 준비 오류를 수정했고 APP-1298 수신 모델의 en·누락 ko·input_version 불변도 확인했습니다.
```

#### 댓글 e2c6a3cc-2508-4a70-975e-76bd468bd55f

```json
{
  "id": "e2c6a3cc-2508-4a70-975e-76bd468bd55f",
  "attachments": [],
  "createdAt": "2026-10-27T08:15:05.720Z",
  "updatedAt": "2026-10-27T08:15:05.655Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "2180196e-15f1-4fb9-bad3-a6c546370cbe",
    "name": "minswon"
  },
  "onBehalfOf": null
}
```

```markdown
착수했습니다. `feature/app-1299-request-language` 워크트리에서 AI APP-1298과 병행합니다.
- spec: docs `docs/app-1299/request-language` @ `7d876c1a`; plan: `docs/issues/APP-1299-request-language/plan.md` @ `3f6bc7c`입니다.
- 최초 회의 시작 언어 저장 → 채팅·분석·snapshot 전달 → 계약 생성과 서버 로컬 검증 순서입니다. NULL 필드는 생략합니다.
- AI 영어 처리 완료 뒤 짝 검사를 연결합니다. 운영 배포는 하지 않으며, 배포 순서는 AI → server입니다.
```

#### 댓글 7cc5b589-661a-49f6-9470-931dd98649be

```json
{
  "id": "7cc5b589-661a-49f6-9470-931dd98649be",
  "attachments": [],
  "createdAt": "2026-10-26T12:28:23.803Z",
  "updatedAt": "2026-10-26T12:28:23.774Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "3977c146-6f60-4340-89c5-9d1331c41711",
    "name": "이민형"
  },
  "onBehalfOf": null
}
```

```markdown
설계를 확정했습니다. spec: docs `docs/app-1299/request-language` @ `87f32536` (`projects/PRO-66-웹-국제화/spec/APP-1299/spec.md`)

- 회의 언어는 처음 회의를 시작한 사람의 `users.language`로 `notes.language`(NULL 허용)에 한 번 기록합니다. 재개, 설정 변경, 분석 요청자 대체가 있어도 바뀌지 않습니다. 옛 회의는 NULL이고 한국어로 처리됩니다
- 채팅 시작·승인 재개 본문에는 질문한 사람의 계정 언어를 `language`로 싣습니다. 헤더는 쓰지 않습니다
- 회의 분석 본문(캡처 때 고정)과 실시간 snapshot에는 `notes.language`를 싣습니다
- heymoa-ai가 먼저 배포된 뒤에 값을 보내기 시작합니다. 되돌릴 때는 server부터 되돌립니다

일부러 하지 않은 것: 채팅 제목 요청, 노트 삭제 재연결·프로젝트 분석입니다. 계약 정본은 APP-1298이 맡습니다.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1299",
  "uuid": "2dab0236-ba60-4471-8684-7fa9730ea195",
  "title": "AI 요청 언어 전달과 채팅·회의 언어 고정",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1299/ai-요청-언어-전달과-채팅회의-언어-고정",
  "gitBranchName": "feature/app-1299-ai-요청-언어-전달과-채팅회의-언어",
  "createdAt": "2026-10-21T15:13:44.412Z",
  "updatedAt": "2026-10-27T11:36:56.744Z",
  "archivedAt": null,
  "completedAt": "2026-10-27T10:00:07.434Z",
  "startedAt": "2026-10-27T08:14:14.306Z",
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
      "id": "2fe23eec-9434-4d84-b383-5aedf4975179",
      "title": "[PRO-66] AI·server 언어 선택 명세·계약 반영 (APP-1297·1298·1299)",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/307"
    },
    {
      "id": "906981f0-49bd-4ecc-bdd9-10bce292ac87",
      "title": "[APP-1299] 실시간 snapshot 언어 계약 미러 반영",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/306"
    },
    {
      "id": "ba08b7d1-cacb-4179-9194-b2a8a039e5c0",
      "title": "[APP-1299] AI 요청 언어 전달과 채팅·회의 언어 고정 설계",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/305"
    },
    {
      "id": "4966d7e4-77c7-49ee-9a91-f6dcee072875",
      "title": "[APP-1299] AI 요청 언어 전달과 채팅·회의 언어 고정",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/543"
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
      "startedAt": "2026-10-21T15:13:44.412Z",
      "endedAt": "2026-10-27T08:14:14.327Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-27T08:14:14.327Z",
      "endedAt": "2026-10-27T10:00:07.456Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-27T10:00:07.456Z",
      "endedAt": null
    }
  ],
  "createdBy": "이민형",
  "createdById": "3977c146-6f60-4340-89c5-9d1331c41711",
  "assignee": "이민형",
  "assigneeId": "3977c146-6f60-4340-89c5-9d1331c41711",
  "project": "[PRO-66] 웹 국제화(한국어·영어)",
  "projectId": "94d17c06-84c4-46a3-bd66-4574ae54d52a",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "06b3aa48-7203-4d2b-8bcc-a165d490a987",
  "relations": {
    "blocks": [
      {
        "id": "APP-1298",
        "title": "요청 언어에 맞춘 프롬프트 선택 — 채팅 · 회의 분석 · 실시간 · 프로젝트 분석"
      }
    ],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1283",
        "title": "사용자 언어 설정과 데스크톱 인증 완료 화면 현지화"
      },
      {
        "id": "APP-1297",
        "title": "영어 벤치마크 — 언어별·축별 프롬프트 파일 · 세 축 벤치마크 · 전체 실행 검증"
      }
    ],
    "duplicateOf": null
  }
}
```
