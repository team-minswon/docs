# 워크스페이스를 만들 때 기본 프로젝트 「일반」을 함께 만든다

- 이슈: [APP-1179](https://linear.app/minswon/issue/APP-1179) — 후속 [APP-1183](https://linear.app/minswon/issue/APP-1183)(web)
- 프로젝트: [PRO-58 서비스 온보딩과 사용자 문서](../../prd.md)
- 영향받는 서비스: heymoa-server
- 계약 변경: 없음

## 무엇이 문제인가

Google 가입 때 만드는 기본 워크스페이스(`ProvisionGoogleUserHandler`)와 사용자가 만드는 워크스페이스(`CreateWorkspaceService`) 모두 프로젝트가 없다. 회의는 프로젝트 안에만 생기므로 처음 쓰는 사람이 「프로젝트 만들기 → 회의 만들기」 순서를 거쳐야 한다.

## 이렇게 만든다

- 두 경로 모두 워크스페이스를 저장한 뒤 `WorkspaceCreatedEvent`(shared)를 낸다. project 의 `CreateDefaultProjectOnWorkspaceCreated` 가 **같은 트랜잭션 안의 동기 리스너**로 받아 「일반」 프로젝트를 저장한다. 리스너가 던지면 워크스페이스와 가입도 같이 롤백된다.
- 이벤트로 가른 이유: 층 순서에서 workspace · auth 는 project 보다 아래라 둘이 project 를 직접 부르면 도메인 후방 import 가 된다(`BoundaryRuleTest`). 초대 알림이 같은 방식을 쓴다.
- 이름 상수는 `Project.DEFAULT_NAME`("일반")이다.
- 이벤트 처리 시점 기준선(`event-listener-timing.txt`)에 리스너 한 줄과 발행 두 줄을 더했다. 가입 경로의 발행은 호출자 `ResolveOAuthUserHandler` 의 트랜잭션에 기댄다.

## 하지 않은 것

- **이미 프로젝트가 없는 기존 워크스페이스를 채우는 일**: 하지 않았다. web 의 프로젝트 0 빈 상태가 그대로 받는다.
- **롤백 시 함께 사라지는지 보는 통합 시험**: 더하지 않았다(기준선 안내가 권하는 시험이다).

## 완료 기준

- 새 가입과 새 워크스페이스에 「일반」 프로젝트가 생긴다. 운영에서 실제 가입으로 확인하는 일이 남아 있다.
