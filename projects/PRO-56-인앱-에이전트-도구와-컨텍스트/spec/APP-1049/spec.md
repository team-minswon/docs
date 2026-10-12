# 에이전트 내부 경로의 모듈 구조 재구현

> APP-927·APP-938에서 옛 단일 구조로 구현한 에이전트 내부 읽기·쓰기 경로, 턴 노트 상태, 카드 범위를 최신 `dev`의 모듈 구조(`core`·`persistence`·`infra`·`api`·`realtime`) 위에 다시 설계해 올린다. 동작·흐름·테스트 시나리오는 그대로이고, 코드의 자리와 모양만 새 규칙을 따른다. 끝나면 PRO-56 서버 코드가 `dev`로 병합 가능한 상태가 된다.

- 이슈: [APP-1049](https://linear.app/minswon/issue/APP-1049)
- 프로젝트: [PRO-56 인앱 에이전트 도구와 컨텍스트](../../prd.md)
- 영향받는 서비스: heymoa-server
- 계약 변경: 원칙상 없음. 예외는 [설계](#설계)의 "화면 응답 재사용으로 늘어나는 필드" 하나 — `contracts/specs/openapi3-server.yml`의 내부 손님 목록 응답에 페이지 필드가 더해진다(추가만)
- 근거 계약·ADR: `contracts/README.md` owner·source 표 · `contracts/specs/openapi3-server.yml`(server 생성물, 미러 docs `main` `fef6434`) · `contracts/agent-chat-flow.md` §1.5·§3 · [APP-927 spec](../APP-927/spec.md) · [APP-938 spec](../APP-938/spec.md)
- 읽은 문서: docs `origin/main @ fef6434` · `origin/docs/pro-56/specs @ ce103a2` · server `origin/dev @ e3029f2` · 참조본 server `archive/pro-56-legacy @ e2d3d2b`(APP-927) · `feat/app-938/agent-card-scope @ b7f654b`(APP-938)

## 문제

PRO-56 서버 기능은 옛 `dev`(`8486065`) 위에서 구현·리뷰·게이트를 마쳤다(APP-927 2978개, APP-938 3003개 테스트 녹색). 그사이 `dev`에 89커밋이 들어왔고 그중 PRO-57이 서버를 모듈 다섯 개와 루트 조립으로 나눴다. 사실은 이렇다(`git merge-tree`와 파일 대조로 확인).

| 항목 | 값 |
|---|---|
| `dev`가 바꾼 파일 / 그중 이동·이름 변경 | 2,119 / 1,425 |
| PRO-56이 바꾼 파일 / 그중 `dev`도 바꾸거나 옮긴 파일 | 171 / 52 |
| 그대로 합칠 때 충돌 | 약 90건(86건이 파일 위치) |

위치만 옮겨서는 동작하지 않는다. 새 구조가 다음을 강제한다(규칙 원본: server `harness/rules/modules.md`·`architecture.md`·`testing.md`).

- **JPA를 모르는 도메인 모델.** `core`의 모델과 `persistence`의 `<모델>Entity`가 나뉘고 dirty checking이 없다. 서비스는 `save`의 반환값을 쓴다. 옛 구현은 관리 엔티티를 고치고 저장을 생략한 곳이 여럿이다.
- **도메인 계층 순서.** `BoundaryRuleTest`가 아래 도메인이 위 도메인을 import하면 빌드를 깨고, 예외 목록(`backward-imports.txt`)은 비어 있으며 줄이기만 한다. 옛 구현은 note·project·analysis 등 도메인 컨트롤러가 `agentchat`의 애너테이션·응답 타입을 import한다.
- **모듈 안 계층.** `application`이 `infra`를 import하지 못한다(`ModuleBoundaryRuleTest`). 옛 구현의 Properties·Metrics 몇 개가 `infra`에 있다. `common`에는 새 파일을 두지 않는다(`CommonOwnershipRuleTest`).
- **시그니처 변화.** 목록 서비스가 키셋 페이지로 바뀌었다(APP-1019 노트, APP-1032 손님, APP-1043 워크스페이스 할 일). 에이전트 채팅의 ai 호출이 포트(`AgentChatAiPort`) 뒤로 갔고, 여러 enum·예외가 `shared`로 옮겨졌다. `GlobalExceptionHandler`는 APP-1047이 같은 구역을 다시 썼다.

## 설계

**원칙: 옛 구현은 동작의 정본이고 코드의 정본이 아니다.** APP-927·APP-938 spec이 정한 경로·가드 순서·오류 코드·승인 의미·배치 한도·메일 규칙·턴 노트 상태·카드 범위는 바꾸지 않는다. 각 클래스는 새 `dev`의 같은 자리 코드에서 출발해 옛 구현이 더한 동작을 다시 얹는다. 옛 파일을 복사해 고치지 않는다 — `dev`가 그 파일에 더한 변화(명시적 `save`, 포트, 페이지)를 잃기 때문이다.

### 자리

| 무엇 | 모듈·패키지 | 근거 |
|---|---|---|
| 내부 에이전트 컨트롤러 전부와 일괄 쓰기 DTO | `api` · `com.heymoa.agentchat.presentation.api(.dto)` | `agentchat`은 대상 도메인 모두보다 위라 import가 정방향이 된다. 경로(`/internal/v1/**`)는 그대로라 계약은 바뀌지 않는다 |
| 일괄 쓰기를 모르는 에이전트용 DTO | 각 도메인 `presentation/api/dto` | `agentchat`을 import하지 않으므로 소유 도메인에 둔다 |
| 가드 애너테이션·`AgentApiAspect`·`AgentWriteRunner`·쓰기 응답 | `api` · `agentchat.presentation.api` | 가드는 HTTP 요청에만 걸린다. `api`에 AOP 의존을 직접 선언한다 |
| 범위 판정(`AgentScopeHandler`)·접근 판정·실행 기록 Handler·승인 해시 묶기·`AgentApiMetrics` | `core` · `agentchat.application` | 유스케이스와 Handler 자리 |
| 실행 기록·회의 결과 메일·수신자 | `core` 도메인 모델 + `persistence` `*Entity`·Repository 구현 | 엔티티는 `persistence`에만 있을 수 있다 |
| `ToolApproval`(`decision`·`requestHash`)·`AgentChatMessage`(`noteStates`)·`ProjectTaskRevision`(`changeSource`) | 이미 나뉜 모델과 엔티티 양쪽에 더한다 | 조건부 UPDATE로만 쓰는 열은 모델에서 읽기 전용, 엔티티 `reflect`가 덮지 않는다 |
| 새 Properties·`MailMetrics` | `core` · `shared.infra` | application이 읽는다 |
| 메일 계약(보낼 메일·발송 포트) | `core` · `shared.application.email` | 초대 메일과 회의 결과 메일이 같이 쓴다. `common`에 두지 않는다 |
| SES·로그 발송 어댑터와 메일 본문 | `api` · `shared.infra.email` | 쓰는 모듈이 `api` 하나다 |
| 회의 결과 메일 큐 소비자 | `api` · `note.presentation.consumer`(`NoteResultMailConsumer`) | 초대 메일 소비자(`InvitationEmailConsumer`)와 같은 모듈. SES 예외를 직접 잡아 `core`로 갈 수 없다 |
| 마이그레이션 | `persistence/src/main/resources/db/migration` | 이름(버전)은 옛 그대로 둔다 — [검토한 다른 안](#검토한-다른-안) |
| 테스트 | 단위는 대상 모듈, 통합·인수·가드는 루트, DocsTest는 `api`, 픽스처는 `persistence` testFixtures에 합친다 | rule `testing` |

### 새 구조에 맞춰 달라지는 코드의 모양

- **명시적 저장.** 쓰기 Handler(노트 이름, 안건, 검토 항목, 할 일과 프로젝트 승인판)는 `dev`의 서비스에서 다시 뽑아 `save` 반환값을 쓴다. 일괄 검토 항목 수정은 잠근 `MeetingReview` 하나를 고치고 저장하며 같은 행의 모델 두 개를 들지 않는다.
- **오류 매핑.** `GlobalExceptionHandler`는 `dev`의 문구와 분기를 지키면서 `errorTypeOf`만 뽑아 새 예외 셋(`AGENT_APPROVAL_INVALID`·`AGENT_SCOPE_DENIED`·`NOTE_RESULT_MAIL_RATE_LIMITED`)을 더한다.
- **ai 호출.** 턴 노트 상태는 `AgentChatAiPort`와 `application/dto`로 옮겨진 요청 DTO에 싣는다. 켜는 설정(`agent-chat.turn-context.enabled`, 기본 끔)은 그대로다. 운영은 ai 배포 뒤 server #449에서 켰다.
- **페이지가 생긴 목록.** 에이전트 경로는 화면 서비스를 그대로 부른다.
  - 워크스페이스 할 일 검색은 `dev`의 `WorkspaceTaskFilter`로 판정한다. 옛 구현의 별도 필터를 들이지 않는다. 그래서 "담당 = 나"가 화면의 "내 할 일"과 같이 회의 라벨로 풀린 담당까지 포함한다. 옛 필터에만 있던 조건(담당 없음·마감 전·마감 없음)이 화면 필터에 없으면 그 필터에 더한다.
  - 내부 손님 목록은 화면 응답(`WorkspaceGuestListResponse`)을 그대로 쓴다. 한도 없이 불러 전부 돌려주고, 응답에 페이지 필드가 더해진다(추가만, ai는 읽지 않는 필드).
- **로그.** 이메일 발송 로그의 logger 이름·문구가 바뀌는 것(초대 전용 → 일반)은 옛 구현과 같고 PR Impact에 적는다. 바뀐 로거: `SesInvitationEmailSender`·`LoggingInvitationEmailSender` → `shared.infra.email.SesEmailSender`·`LoggingEmailSender`, 노트·사전 안건·할 일 수정 로그는 `Patch*Handler` 로거. 이메일 설정 키는 `invitation.email.*` → `email.*`이고 환경 변수 `INVITATION_EMAIL_ENABLED`는 그대로다.
- **`NoteResultMail`.** 감사 시각 열을 두지 않았다. 행은 보낸 사실과 수신자만 담는다.

### 구현 리뷰에서 더한 것

codex 리뷰(`codex exec review --base dev`)의 P1·P2를 이 이슈에서 고쳤다. APP-927·938 spec이 정하지 않은 동작이라 여기 적는다.

- **대화 워크스페이스 경계(P1).** 카드 범위와 별개로 대상은 늘 대화의 워크스페이스(`chat.workspaceId`) 안이어야 한다. 밖이면 403 `AGENT_SCOPE_DENIED`다. 고치기 전에는 두 워크스페이스의 멤버가 A 대화에서 받은 승인으로 B에 쓸 수 있었다. 판정이 대상의 워크스페이스를 읽어 정하므로 **없는 대상도 403**이다(예전 404). 대상이 있는지가 응답으로 드러나지 않는다. 규칙의 원본은 [APP-938 spec](../APP-938/spec.md)의 범위 규칙이다.
- **결과 메일 중복 발송(P2).** 같은 큐 메시지가 두 번 오면 두 번 보낼 수 있었다. `NoteResultMailRecipientHandler.sendOnce`가 `REQUIRES_NEW` 트랜잭션에서 수신자 행을 비관적 락으로 읽고 보낸다. 같은 수신자는 한 번만 발송된다.

### 브랜치와 병합

PRO 브랜치(`pro-56/인앱-에이전트-도구와-컨텍스트`)는 최신 `dev`(`e3029f2`)로 다시 만들었고, 옛 PRO 브랜치는 `archive/pro-56-legacy`에 남겼다. APP-1049는 그 위에서 구현해 PRO로 squash하고, PRO → `dev`는 PR rebase다. 이 커밋 하나가 APP-927·938의 서버 코드를 대신한다.

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| 옛 PRO 브랜치를 새 `dev`에 rebase하고 충돌을 푼다 | 약 90건 충돌을 풀어도 dirty checking·계층·페이지 변화가 남아 결국 다시 쓴다. 충돌 해결 과정에서 `dev`가 더한 저장·포트를 지워도 드러나지 않는다 |
| 옛 파일을 새 경로로 옮기고 컴파일만 맞춘다 | 위와 같은 이유로 `dev`의 변화를 잃는다. "자리만 옮김"이 리뷰에서 걸러지지 않는다 |
| 컨트롤러를 소유 도메인에 두고 계약 타입(애너테이션·응답)을 `shared`로 내린다 | `shared`에 presentation 계층이 없고, 에이전트 전용 타입이 공용이 된다. 경로는 어느 쪽이든 같다 |
| 마이그레이션 버전을 새 시각으로 다시 매긴다 | 옛 브랜치를 로컬 DB에 띄운 적이 있으면 같은 변경이 다른 버전으로 두 번 돈다(rule `data-migration`: 적용된 버전은 바꾸지 않는다). `out-of-order`가 켜져 있고 다룬 표·열이 겹치지 않아 옛 이름으로 충분하다 |
| 옛 할 일 필터를 그대로 들인다 | 같은 "담당 = 나"가 화면과 에이전트에서 다른 답을 낸다. 에이전트는 화면 기능의 거울이라는 APP-927 원칙과 어긋난다 |
| 이슈를 영역별 하위 이슈로 나눈다 | 사용자가 하나로 정했다. 중간 상태는 `dev`로 갈 수 없어 나눠도 독립된 값이 없다 |

## 범위 밖

- 동작·계약의 새 변경. APP-927·938 spec이 입력이다.
- pull 방식 노트 상태, 기존 컨텍스트 읽기의 턴 확인 — APP-935·936·937.
- heymoa-ai 변경 — APP-928·929. 턴 노트 상태는 ai가 먼저 배포된 뒤 설정으로 켠다.
- 옛 브랜치(`archive/pro-56-legacy`, `feat/app-938/agent-card-scope`) 정리. 병합을 확인한 뒤 지운다.

## 실패와 되돌리기

- **감지.** 모듈별 빌드와 경계 테스트 넷(`BoundaryRuleTest`·`ModuleBoundaryRuleTest`·`CommonOwnershipRuleTest`·`PackageLayoutTest`)이 자리 위반을 컴파일·테스트로 잡는다. 동작 회귀는 옛 테스트 시나리오를 새 자리로 옮긴 테스트가 잡는다. 계약 회귀는 `clean openapi3` 결과를 docs 미러와 비교해 잡는다.
- **잡지 못할 수 있는 것.** 명시적 저장 누락은 같은 트랜잭션 안에서 다시 읽는 테스트가 없으면 통과한다. 쓰기 경로마다 저장 뒤 다시 읽는 통합 테스트를 둔다.
- **되돌리기.** `dev`로 들어간 뒤 문제가 나면 그 커밋 하나를 revert한다. 마이그레이션은 열·표·인덱스를 더하기만 하므로 revert 뒤에도 남아 해가 없다. 기능은 내부 경로라 ai가 부르지 않으면 쓰이지 않고, 턴 노트 상태는 설정이 꺼져 있다.
- **못 되돌리는 지점.** 운영 DB에 마이그레이션이 적용된 뒤에는 버전 이름을 바꿀 수 없다. 이름은 이 이슈에서 확정한다.

## 열린 질문

- 없습니다

## 성공 기준

결과: server `dev` `fd2158d2`(PR #448, PRO → `dev` rebase), 운영 배포 `73e81862`(2026-10-12, 후속 APP-1062·1063 포함). 계약 미러 docs `main` `e2bbda1`.

- [x] `./gradlew spotlessCheck build`와 `:core`·`:persistence`·`:infra`·`:api`·`:realtime` 단독 빌드가 통과하고, 경계 테스트 넷이 예외 목록을 늘리지 않고 통과한다. 루트 실패 3건은 `dev`에서도 실패하는 시각 정밀도 문제로 APP-1056에 분리했다
- [x] `clean openapi3`의 에이전트 내부 경로 수·operation·오류 코드가 docs 미러 `fef6434`와 같고, 차이는 손님 목록 응답의 페이지 필드와 `dev` 쪽 변경뿐이다(경로 121·operation 146·스키마 156)
- [x] 옛 브랜치의 APP-927·938 테스트 시나리오마다 새 자리의 대응 테스트가 있고 녹색이다(시나리오 159개 대조)
- [x] PRO → `dev` PR이 충돌 없이 rebase 병합 가능하다
