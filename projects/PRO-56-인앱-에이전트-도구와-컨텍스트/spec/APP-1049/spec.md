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

---

## Linear 원문 보존 (2026-10-18)

갱신: 2026-10-18

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1049/인앱-에이전트-내부-경로-모듈-구조-위-재구현과-dev-병합)

삭제 전 조회한 기록이다. 본문·댓글의 완료 주장과 수치·설계가 현재에도 유효한지는 미확인이다. 사용자 정의 태그와 서식을 그대로 보존하기 위해 원문을 코드 블록에 넣었다. 첨부 파일 자체는 내려받지 않았고 첨부 링크·메타데이터를 보존했다.

### Linear 이슈 본문 원문

```markdown
## 배경

PRO-56 서버 기능(<issue id="9ad0c19e-db86-47b7-a272-36737119eacd" href="https://linear.app/minswon/issue/APP-927/에이전트-쓰기용-내부-경로와-턴-노트-상태">APP-927</issue> 내부 읽기·쓰기 경로, <issue id="612b0a33-7130-4ebd-a808-73bbb3a08e51" href="https://linear.app/minswon/issue/APP-938/에이전트-내부-경로를-대화-카드-범위로-제한">APP-938</issue> 카드 범위)은 옛 단일 구조(루트 `src/main`)에서 구현·검증되어 `pro-56/인앱-에이전트-도구와-컨텍스트` 브랜치(와 `feat/app-938/agent-card-scope`)에 있다. 그사이 `dev`가 `core`·`persistence`·`infra`·`api`·`realtime` 모듈로 나뉘고(PRO-57), agentchat도 옮겨졌으며 목록 경로가 키셋 페이지네이션으로 바뀌었다. 그대로 합치면 약 90건이 충돌하고 위치만 옮겨서는 동작이 맞지 않는다. 최신 `dev` 위에 같은 동작을 새 구조로 다시 구현해, 이 이슈 하나로 `dev`에 병합할 수 있는 상태를 만든다.

## 하는 것

- [ ] 최신 `dev`에서 브랜치를 따고, 기존 PRO 브랜치는 참조본으로만 쓴다(코드 복사가 아니라 rule `modules`·`architecture`에 맞춘 재배치·재작성)
- [ ] 가드: `@AgentApi`·`@AgentRead`·`@ApprovedAgentWrite`, `AgentApiAspect`(승인 → 소유·멤버 → 살아 있는 턴 → 도구↔operation → 카드 범위 → 요청 해시 → 실행 기록 재생)
- [ ] 승인 실행 기록·회의 결과 메일·할 일 리비전 등 저장 모델을 `core` 도메인 모델 + `persistence` 엔티티로 나누고 마이그레이션을 `persistence`로
- [ ] 내부 읽기·승인 쓰기·일괄 쓰기(R1·R2·W1–W5, 50건)·회의 결과 메일(30회/일) 컨트롤러와 DTO는 `api`, 서비스·Handler·포트는 `core`
- [ ] `dev`의 바뀐 서비스 시그니처(키셋 페이지네이션 등)에 맞춰 목록·검색 경로를 다시 맞춘다
- [ ] 턴 노트 상태(`noteStates`·`requestedAt`, `agent-chat.turn-context.enabled` 기본 끔)와 카드 범위(`AGENT_SCOPE_DENIED`, `turn_id` 인덱스)
- [ ] 테스트를 rule `testing` 배치대로(단위는 모듈, 통합·인수는 루트, DocsTest는 `api`, Fixture는 `persistence` testFixtures) 옮겨 같은 시나리오를 덮는다
- [ ] `./gradlew clean openapi3` 결과로 docs 미러를 갱신하고 README의 "미배포" 표시를 병합에 맞춰 정리한다
- [ ] PRO-56 → `dev` 병합 가능한 상태(리뷰 P1·P2 처리, 게이트 녹색)까지

## 안 하는 것

* 동작·계약 변경. <issue id="9ad0c19e-db86-47b7-a272-36737119eacd" href="https://linear.app/minswon/issue/APP-927/에이전트-쓰기용-내부-경로와-턴-노트-상태">APP-927</issue>·938 spec이 그대로 입력이다
* pull 방식 노트 상태와 기존 내부 읽기 턴 게이트 — <issue id="5c23ec33-6850-4fbf-afb5-ba18ed7c4494" href="https://linear.app/minswon/issue/APP-935/기존-에이전트-컨텍스트-읽기의-턴-확인과-분석-흐름-상태-제공">APP-935</issue>·936·937
* ai 레포 변경 — <issue id="6e5220e8-de2f-4262-a54c-12aca6df318c" href="https://linear.app/minswon/issue/APP-928/채팅-agent의-상태별-컨텍스트와-지시문-층">APP-928</issue>·929

## 완료 기준

- [ ] `./gradlew spotlessCheck build`와 모듈별 `:core/:persistence/:infra/:api/:realtime:build` 통과, 경계 테스트(`ModuleBoundaryRuleTest` 등) 통과
- [ ] 생성 계약의 에이전트 내부 경로·오류 코드가 docs 미러(fef6434)와 같다 — 차이는 dev 쪽 변경만
- [ ] 기존 브랜치의 <issue id="9ad0c19e-db86-47b7-a272-36737119eacd" href="https://linear.app/minswon/issue/APP-927/에이전트-쓰기용-내부-경로와-턴-노트-상태">APP-927</issue>·938 테스트 시나리오가 새 구조에서 모두 대응 테스트로 존재하고 녹색
- [ ] PRO-56 → `dev` PR이 충돌 없이 병합 가능하다

---

* 선행: <issue id="9ad0c19e-db86-47b7-a272-36737119eacd" href="https://linear.app/minswon/issue/APP-927/에이전트-쓰기용-내부-경로와-턴-노트-상태">APP-927</issue>, <issue id="612b0a33-7130-4ebd-a808-73bbb3a08e51" href="https://linear.app/minswon/issue/APP-938/에이전트-내부-경로를-대화-카드-범위로-제한">APP-938</issue> (참조본)
* 후속: <issue id="5c23ec33-6850-4fbf-afb5-ba18ed7c4494" href="https://linear.app/minswon/issue/APP-935/기존-에이전트-컨텍스트-읽기의-턴-확인과-분석-흐름-상태-제공">APP-935</issue>
* PRD: docs `projects/PRO-56-인앱-에이전트-도구와-컨텍스트/prd.md`
```

### Linear 댓글 원문

#### 댓글 6f47bd92-5953-43f5-8177-69284a47d3ea

```json
{
  "id": "6f47bd92-5953-43f5-8177-69284a47d3ea",
  "attachments": [],
  "createdAt": "2026-10-12T04:12:24.465Z",
  "updatedAt": "2026-10-12T04:12:24.396Z",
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
마감 보충 — docs 반영: docs `main` `dd486e8`

- APP-938·APP-1049 spec이 브랜치에만 있고 `main`에 없어(PRO-56 docs #206에서 빠짐) 구현이 확정한 내용으로 고쳐 넣었습니다.
- APP-938: 노트 카드의 프로젝트 상세 읽기 허용("(나)", 쓰기는 막음), 프로젝트 할 일 목록·생성의 할 일 대상 판정, 대화 워크스페이스 경계와 없는 대상 403, 성립하지 않던 기준("승인 대기 중 다음 턴에서 카드 변경") 정정, 누락 검사·인덱스, 성공 기준 체크.
- APP-1049: 결과 메일 소비자 위치(`api` `note.presentation.consumer`), 구현 리뷰에서 더한 P1·P2, 로거·설정 키 변경, 결과 SHA(dev `fd2158d2`, 운영 `73e81862`, 미러 `e2bbda1`).
- README "미배포" 표시는 `main`에 없어 고칠 것이 없었습니다.
```

#### 댓글 5653c455-3a4e-478b-9f22-1dba68e920af

```json
{
  "id": "5653c455-3a4e-478b-9f22-1dba68e920af",
  "attachments": [],
  "createdAt": "2026-10-12T00:07:25.442Z",
  "updatedAt": "2026-10-12T00:07:25.389Z",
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
⑤ 완료

반영: dev `fd2158d2` — https://github.com/team-minswon/heymoa-server/pull/448 (PRO → dev, rebase 병합)

**된 것**
- **에이전트 내부 경로**: 읽기 경로와 승인을 받은 쓰기 20개가 모듈 구조 위에서 동작합니다.
  - 가드는 순서대로 승인, 소유·멤버, 진행 중인 턴, 도구↔동작, 카드 범위와 워크스페이스, `request_hash`, 실행 기록을 봅니다.
  - 일괄 쓰기는 상한이 50개이고, 결과 메일은 31번째부터 429입니다.
- **턴 노트 상태 저장과 전송**: 메시지와 재개 요청에 `noteStates`·`requestedAt`을 싣습니다. 설정 `agent-chat.turn-context.enabled`로 켜고 끄며, 기본은 꺼짐입니다.
- **검증**
  - 시나리오 159개를 옛 구현과 대조했습니다.
  - 게이트: dev fc56c316 위에서 3363개를 돌렸고, dev에서도 원래 실패하던 3건만 실패했습니다.
  - `clean openapi3`: 121개 경로·146개 동작·156개 스키마로, 옛 구현과 같습니다.
  - codex 리뷰에서 나온 P1·P2를 반영했습니다.
- **ai와 짝으로 띄운 검사**
  - server 단독: 39/39, 5/5, 내부 경로 35/35. SSE 순서도 확인했습니다. 도구와 단계는 이벤트로 오고, 답은 `token` 스트림으로 옵니다.
  - ai APP-929·1050과 함께: 74/74, 78/78, 79/79. 승인 → resolve → `approvalId`를 실은 내부 쓰기까지 이어지는 왕복을 확인했습니다.
- **계약 미러**: docs `main` fef6434·e2bbda1

**안 된 것**
- **운영 배포·운영 확인**: 아직입니다. 순서는 server 배포 → ai 배포 → 운영에서 한 바퀴입니다.
- **턴 노트 상태 설정 켜기**: ai를 배포한 뒤 운영에서 켜야 합니다. ai보다 먼저 켜면 모든 채팅 턴이 422로 실패합니다.
- **스위치를 없애는 일**: 정하지 않았습니다.
- **dev에서 원래 실패하던 시험 3건**: APP-1056으로 분리했습니다.
- **spec 정정**: `docs/pro-56/specs`에 남은 정정 3가지를 반영해야 합니다.
  - 결과 메일 소비자의 위치
  - codex P1·P2 반영 내용
  - 없는 대상의 응답을 404에서 403으로 바꾼 것

**설계와 달라진 것**
- ③ 댓글에 있습니다.
```

#### 댓글 b9eb4faf-1cd4-4413-97c8-5bc24e67ce86

```json
{
  "id": "b9eb4faf-1cd4-4413-97c8-5bc24e67ce86",
  "attachments": [],
  "createdAt": "2026-10-12T00:07:24.609Z",
  "updatedAt": "2026-10-12T00:07:24.565Z",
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
④ 우회한 것

- **dev에서 원래 실패하던 시험 3건**
  - 게이트 `./gradlew spotlessCheck build --continue`를 돌리면 3363개 중 3건이 실패합니다. `AgentDelegationRepositoryIT`에서 2건, `NotificationRepositoryImplIT`에서 1건입니다.
  - 이 변경을 넣지 않은 dev e3029f2a에서도 같은 3건이 실패합니다. `Instant`의 나노초와 Postgres의 마이크로초가 달라서 생기는 문제로 보입니다.
  - 이 이슈의 범위가 아니어서 APP-1056으로 분리했습니다.
- **병합 스크립트가 squash 전에 멈춤**
  - `merge-worktree.sh`는 게이트가 실패하면 squash하지 않고 멈춥니다. 위 3건 때문에 여기서 멈췄습니다.
  - `--continue`로 전체 모듈을 돌려 실패가 이 3건뿐인 것을 확인했습니다.
  - 그 뒤 스크립트가 할 squash와 커밋을 같은 순서로 직접 실행했습니다(dafc28da). APP 브랜치와 트리가 같습니다.
- **메모리 부족(OOM)**: 에이전트 둘과 gradle을 함께 돌리다 세션이 끊겼습니다. 그 뒤로는 하나씩 차례로 돌렸고, 잃은 커밋은 없습니다.
```

#### 댓글 e9ead512-5aa3-4f91-8b8c-beb3e9989a1b

```json
{
  "id": "e9ead512-5aa3-4f91-8b8c-beb3e9989a1b",
  "attachments": [],
  "createdAt": "2026-10-12T00:06:44.444Z",
  "updatedAt": "2026-10-12T00:06:44.427Z",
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
③ 설계와 다르게 간 것

- **워크스페이스 경계 (codex P1, 7bf5ae16)**
  - 카드 범위와 별개로, 대상은 언제나 대화의 워크스페이스(`chat.workspaceId`) 안에 있어야 합니다. 밖이면 403 `AGENT_SCOPE_DENIED`입니다.
  - 그 전에는 A·B 두 워크스페이스의 멤버이면, A 대화에서 받은 승인으로 B에 쓸 수 있었습니다.
- **없는 대상은 404 대신 403**
  - 위 경계 판정이 대상의 워크스페이스를 읽어서 정하므로, 대상이 없으면 범위 밖으로 판정합니다.
  - 그래서 대상이 존재하는지가 응답 코드로 드러나지 않습니다.
- **결과 메일 중복 발송 막기 (codex P2, 17a0844f)**
  - `NoteResultMailRecipientHandler.sendOnce`가 `REQUIRES_NEW` 트랜잭션에서 수신자 행을 비관적 락(`PESSIMISTIC_WRITE`)으로 읽고 보냅니다.
  - 같은 큐 메시지가 두 번 와도 한 번만 발송합니다.
- **할 일 목록·검색**: 정렬은 화면과 같고, 판정은 dev의 `WorkspaceTaskFilter`로 합니다. "담당 = 나"에 라벨로 정해진 담당도 들어갑니다. ②에서 정한 내용을 확정한 것입니다.
- **내부 손님 목록**: 화면 응답을 그대로 써서 페이지 필드가 더해졌습니다. 계약 미러는 docs `main` e2bbda1입니다.
- **결과 메일 소비자**: spec과 달리 dev의 `InvitationEmailConsumer`와 같은 자리(api)에 두었습니다.
- **`NoteResultMail`**: 감사 시각 열이 없습니다.
- **이메일 설정 키**: `invitation.email.*`에서 `email.*`로 옮겼습니다. 환경 변수 `INVITATION_EMAIL_ENABLED`는 그대로입니다.
- **로거 이름(`scope_name`)이 바뀐 곳**
  - `SesInvitationEmailSender`가 `shared.infra.email.SesEmailSender`로 바뀌었습니다. `Logging*`도 같이 바뀌었습니다.
  - 노트·사전 안건·할 일 수정 로그는 이제 `Patch*Handler` 로거로 남습니다.

spec 정정(`docs/pro-56/specs`)은 마감 때 함께 반영합니다.
```

#### 댓글 b2f71ef1-ea55-4623-9387-e81677a387b8

```json
{
  "id": "b2f71ef1-ea55-4623-9387-e81677a387b8",
  "attachments": [],
  "createdAt": "2026-10-09T18:08:38.890Z",
  "updatedAt": "2026-10-09T18:08:38.858Z",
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
① 착수

- 브랜치: `feat/app-1049/agent-internal-modules` ← `pro-56/인앱-에이전트-도구와-컨텍스트`(= `dev` e3029f2). plan: `docs/issues/APP-1049-agent-internal-modules/plan.md` @ `d32eb7d`, 옛 파일→새 자리 지도는 같은 폴더 `docs/porting-map.md`입니다.
- 순서: 공용 기반·마이그레이션 → 턴 노트 상태 → 도메인 Handler(명시적 저장) → 메일 → 가드 핵심 → 내부 읽기 → 내부 쓰기·일괄 → 계약 대조. 단계마다 구현 → 리뷰(spec·rule `modules`·`architecture`·`testing`) → 반영입니다.
- 먼저 보는 것: 경계 테스트 넷과 `GlobalExceptionHandler`(APP-1047과 같은 구역)입니다.
```

#### 댓글 b10f25f7-5c17-4e0e-811e-09da4181df15

```json
{
  "id": "b10f25f7-5c17-4e0e-811e-09da4181df15",
  "attachments": [],
  "createdAt": "2026-10-09T18:05:25.114Z",
  "updatedAt": "2026-10-09T18:05:25.083Z",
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
② 설계 확정

spec: docs `docs/app-1049/agent-internal-modules` @ `3a16f13` — `projects/PRO-56-인앱-에이전트-도구와-컨텍스트/spec/APP-1049/spec.md`

**정한 것**
- 옛 구현(`archive/pro-56-legacy`, `feat/app-938/agent-card-scope`)은 동작의 정본으로만 쓰고, 각 클래스는 최신 `dev`의 같은 자리 코드에서 다시 짭니다. 경로·가드 순서·오류 코드·승인 의미·한도는 그대로입니다.
- 내부 에이전트 컨트롤러는 전부 `api`의 `agentchat.presentation.api`로 모읍니다(도메인 계층 순서 때문). 경로는 같아 계약은 바뀌지 않습니다.
- 새 엔티티는 `core` 모델 + `persistence` `*Entity`로 나누고, 쓰기 Handler는 `dev` 서비스에서 다시 뽑아 명시적 `save`를 지킵니다.
- Properties·`MailMetrics`는 `core` `shared.infra`, 메일 계약은 `shared.application.email`, 발송 어댑터는 `api` `shared.infra.email`입니다.
- 마이그레이션 버전 이름은 옛 그대로 둡니다(이미 적용된 DB가 있을 수 있음).
- 할 일 검색은 `dev`의 `WorkspaceTaskFilter`로 판정합니다("담당 = 나"가 화면과 같아짐). 내부 손님 목록은 화면 응답을 그대로 써서 페이지 필드가 더해집니다(추가만).
- PRO 브랜치는 최신 `dev`로 다시 만들었고 옛 브랜치는 `archive/pro-56-legacy`에 백업했습니다. PR #444는 닫았습니다.

**안 하는 것**: 새 동작·계약 변경, APP-935~937, ai 레포.
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1049",
  "uuid": "00f17f8e-db24-4975-93b8-1d7fa19e367a",
  "title": "인앱 에이전트 내부 경로 — 모듈 구조 위 재구현과 dev 병합",
  "priority": {
    "value": 2,
    "name": "High"
  },
  "url": "https://linear.app/minswon/issue/APP-1049/인앱-에이전트-내부-경로-모듈-구조-위-재구현과-dev-병합",
  "gitBranchName": "feature/app-1049-인앱-에이전트-내부-경로-모듈-구조-위-재구현과-dev",
  "createdAt": "2026-10-09T17:49:12.065Z",
  "updatedAt": "2026-10-12T04:12:24.396Z",
  "archivedAt": null,
  "completedAt": "2026-10-12T00:04:32.365Z",
  "startedAt": "2026-10-09T18:07:29.309Z",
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
    "Improvement"
  ],
  "attachments": [
    {
      "id": "f1c5b398-6dc6-4177-b98c-89357c0caa9e",
      "title": "[APP-1049] 운영 턴 컨텍스트 전달 켜기",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/449"
    },
    {
      "id": "8bb88926-d981-4f60-b67a-362964ccc293",
      "title": "[APP-1049] 인앱 에이전트 내부 경로 — 모듈 구조 위 재구현과 dev 병합",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/448"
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
      "startedAt": "2026-10-09T17:49:12.065Z",
      "endedAt": "2026-10-09T18:07:29.400Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-09T18:07:29.400Z",
      "endedAt": "2026-10-12T00:04:32.392Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-12T00:04:32.392Z",
      "endedAt": null
    }
  ],
  "createdBy": "이민형",
  "createdById": "3977c146-6f60-4340-89c5-9d1331c41711",
  "assignee": "이민형",
  "assigneeId": "3977c146-6f60-4340-89c5-9d1331c41711",
  "project": "[PRO-56] 인앱 에이전트 도구와 컨텍스트",
  "projectId": "63a78939-3f66-4ad6-a11f-084c240ba211",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "f09e9835-8f5f-4b1f-8fce-05bfd7f1139c",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-929",
        "title": "채팅 agent의 heymoa 쓰기 provider"
      },
      {
        "id": "APP-927",
        "title": "에이전트 쓰기용 내부 경로와 턴 노트 상태"
      },
      {
        "id": "APP-928",
        "title": "채팅 agent의 상태별 컨텍스트와 지시문 층"
      }
    ],
    "duplicateOf": null
  }
}
```
