---
draftId: PRO-57-I15
title: 초대 알림 이벤트화 — 인증 · 연동 접점 정리
repository: heymoa-server
dependsOn: [PRO-57-I09]
---

# PRO-57-I15 — 초대 알림 이벤트화 — 인증 · 연동 접점 정리

## 배경

초대 생성이 같은 트랜잭션에서 알림을 직접 만들어 워크스페이스가 알림을 알고, 인증과 연동이 서로를 import 한다(데스크톱 로그인 경로).

## 하는 것

- [ ] 초대 알림 생성(초대 생성 서비스의 알림 핸들러 호출)을 워크스페이스가 발행하는 이벤트와 알림 쪽 동기 리스너로 바꾼다. 같은 트랜잭션에서 돌고(`@EventListener`) 가입자 수신자가 있을 때만 발행한다
- [ ] I05 의 기준선 목록에 새 동기 리스너를 같은 PR 에서 추가하고 기존 항목은 바꾸지 않는다
- [ ] 연동 컨트롤러가 인증의 데스크톱 인증 처리·응답 타입·예외를 직접 import 하는 것을 연동이 소유하는 포트·타입으로 뒤집어 인증 → 연동 한 방향만 남긴다. 콜백 엔드포인트가 데스크톱·웹 흐름을 한 메서드에서 나누므로 컨트롤러는 쪼개지 않는다
- [ ] 이 초안이 바꾸는 규칙 문서 문장을 같은 PR 에서 고친다

## 안 하는 것

- 알림 전달 방식 변경
- 데스크톱 인증 흐름 변경
- 컨트롤러의 엔드포인트·응답 계약 변경과 클래스 분할(주입 의존의 교체는 이 초안의 범위다)

## 완료 기준

- [ ] 알림 저장이 실패하면 초대도 남지 않고, 초대 저장이 실패하면 알림도 없음을 통합 테스트가 확인한다
- [ ] I05 의 처리 시점 기준선 테스트가 새 동기 리스너 한 건만 늘어난 목록으로 통과한다
- [ ] `rg -l 'import com[.]heymoa[.]notification' src/main/kotlin/com/heymoa/workspace` 와 `rg -l 'import com[.]heymoa[.]auth' src/main/kotlin/com/heymoa/integration` 결과가 없다
- [ ] 경계 규칙 테스트(I04)의 허용 목록에서 워크스페이스 ↔ 알림, 인증 ↔ 연동 순환 항목이 빠진다
- [ ] 데스크톱 연동 콜백·연동 컨트롤러 문서화·데스크톱 인증 처리의 기존 시험이 통과하고 계약 산출물이 기준선과 같다
- [ ] 기준선 대조(`docs/qa.md`)를 통과한다

## 관련 문서

- PRD: `projects/PRO-57-하나의-boot-안에서-ws와-api-경계-분리/prd.md`
- 프로젝트 문서: `docs/architecture.md`, `docs/qa.md`, `docs/risks.md`

## 위험과 열린 질문

리스너 예외가 초대 생성을 롤백하는 현재 직접 호출과 같은 의미를 유지해야 한다. 새 리스너를 비동기·커밋 뒤로 잘못 선언하면 이 의미가 사라지는데 I05 목록이 이를 막는다. 알림 → 워크스페이스는 읽기 조인이라 남는다.

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-10-08, 250건 한도 정리). 아래 SHA 는 프로젝트 브랜치 위의 커밋이며, 프로젝트 브랜치는 heymoa-server PR #423(`42fdb7d3d`)으로 `dev` 에 squash 병합됐다.

APP-957, heymoa-server PR #382, 프로젝트 브랜치 `e84c1b74`.

- `CreateWorkspaceInvitationService` 는 가입자 수신자가 있을 때만 `shared/application/event/WorkspaceInvitationCreatedEvent` 를 발행하고, 알림 쪽 `AppendWorkspaceInvitationNotificationOnInvitationCreated` 가 동기 `@EventListener` 로 받는다. 같은 트랜잭션이라 리스너 예외가 초대 생성을 롤백하는 기존 의미가 그대로다.
- 데스크톱 연결 접점: 연동이 `DesktopConnectionPort`(`start`·`claimProvider`)·`DesktopConnectionClaim`(`callbackUri` 포함)·요청·응답 DTO·nonce 쿠키 접두어를 소유하고, 인증의 `DesktopConnectionAdapter` 가 구현해 인증 → 연동 한 방향만 남았다. `DesktopBrowserAuthHandler.callback` 의 provider 분기는 `callbackUri` 에 위임하고 만들어지는 URI 문자열은 같다. `InvalidDesktopAuthException` 은 이미 연동에 있었다.
- 통합 테스트 2건(`CreateWorkspaceInvitationServiceIT`): 알림 저장이 실패하면 초대도 남지 않고, 초대 저장이 실패하면 알림도 남지 않는다. 대상 테이블에 INSERT 거부 트리거를 걸었다 거두는 방식이라 새 Spring 컨텍스트나 `@MockkBean` 이 없다.
- 허용 목록 `backward-imports.txt` 에서 5줄 삭제(워크스페이스 → 알림 1줄, 연동 → 인증 4줄), 추가 0. 완료 기준의 `rg` 두 건은 결과가 없다. 기준선 `event-listener-timing.txt` 에 `listener … SYNC` 한 줄과 발행 줄(`publish … tx=ANNOT`) 한 줄을 더했고 기존 줄은 그대로다. `architecture.md` 에 두 사례를 한 문장으로 추가했다.
- 프로젝트 브랜치 head(`d21e35c3`) 위 rebase 뒤 `./gradlew spotlessCheck build` 전체 통과(4분 47초). 계약 해시 동일, 테스트 목록 감소·개명 0건. `backward-imports.txt` 충돌 하나는 APP-970 이 지운 줄과 이 이슈가 지운 줄이 달라 둘 다 지운 상태로 풀었다.
- 초안과 달라진 점: 초안은 「리스너 한 건만 추가」라 했지만 기준선 시험이 소스의 발행 지점과 줄 단위로 맞대므로 발행 줄이 하나 더 필요했다(기존 줄은 안 바뀜). `DesktopConnectionTicketResponse` 를 새로 만들어 응답 클래스가 `DesktopAuthorizeResponse` 와 갈렸으나 JSON 형태(`authorizeUrl`)와 문서 스키마 이름은 같아 계약 영향이 없다. 컨트롤러를 만드는 기존 시험 4건과 `AbstractWebTest`·`IntegrationControllerDocsTest` 는 주입 타입(포트)만 바뀌고 단언은 그대로다.
- 알림 → 워크스페이스는 읽기 조인이라 남았고 범위 밖이다.
