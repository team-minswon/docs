---
draftId: PRO-57-I43
title: 영속 분리 6 — 워크스페이스 · 사용자 (멤버 · 초대 · 게스트)
repository: heymoa-server
dependsOn: [PRO-57-I39]
---

# PRO-57-I43 — 영속 분리 6 — 워크스페이스 · 사용자 (멤버 · 초대 · 게스트)

## 배경

워크스페이스와 사용자는 다른 도메인이 멤버십 확인으로 가장 많이 조회한다. 초대에는 부분 유니크 제약이 있다.

## 하는 것

- [ ] 워크스페이스·사용자 도메인의 엔티티 전부(목록: `rg -l '^@Entity([(]|$)' -g '**/com/heymoa/workspace/**' -g '**/com/heymoa/user/**'`)를 같은 패턴으로 분리한다. 초대의 부분 유니크 제약은 영속 모듈에 그대로 둔다
- [ ] 이 묶음의 변경 감지 의존 지점, 저장 뒤 그 인스턴스를 읽는 지점, `@QueryProjection` 투영 타입, Spring Data 저장소를 직접 부르는 테스트 준비 코드를 I56 이 정한 규약으로 바꾸고 목록을 이슈에 남긴다. 테스트의 단언은 바꾸지 않는다

## 안 하는 것

- 규칙 변경

## 완료 기준

- [ ] 워크스페이스·사용자의 단위·통합·인수 테스트가 단언을 바꾸지 않고 기준선과 같다
- [ ] 공용 계층에 이 묶음(workspace, user)의 JPA 매핑 선언이 남아 있지 않다(`rg -l '^@(Entity|Embeddable|Converter|MappedSuperclass)' core/src/main/kotlin/com/heymoa/workspace core/src/main/kotlin/com/heymoa/user` 결과가 비어 있다). 영속 모듈에 같은 엔티티의 매핑이 있고 이전 목록과 일대일로 대응한다(대응표가 이슈에 기록돼 있다). 저장소 전체 검색은 영속 모듈의 같은 패키지 파일도 잡으므로 검사 대상은 공용 계층 소스로 한정한다. 예외가 있으면 이유와 함께 I46 의 해소 목록에 올린다
- [ ] 기준선 대조(`docs/qa.md`)를 통과한다

## 관련 문서

- PRD: `projects/PRO-57-하나의-boot-안에서-ws와-api-경계-분리/prd.md`
- 프로젝트 문서: `docs/architecture.md`, `docs/qa.md`

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-10-07, 250건 한도 정리). 날짜는 모두 2026-10-07 이다.

### APP-997

- PR: heymoa-server#416(프로젝트 브랜치 squash `349b1d44`).
- `Workspace`·`WorkspaceMember`·`WorkspaceInvitation`·`WorkspaceGuest`·`User` 다섯 개를 JPA 를 모르는 core 모델(`create`/`restore`)로 바꾸고 persistence 에 `XxxEntity`(`from`/`toDomain`/`reflect`)를 뒀다. 락 쿼리·`order by`·`lower(email)` 조회는 persistence 에 그대로 있다. 초대의 `save` 는 부분 유니크 위반이 호출자의 `catch` 안에서 올라와야 해서 `saveAndFlush` 를 유지했다. `@QueryProjection` 6개는 persistence 의 `Row`(`toProjection()`)로 옮기고 다른 도메인 Dao 5곳의 Q 타입을 고쳤다.
- 변경 감지 의존 지점을 모두 명시 `save` 로 바꿨다: `ChangeWorkspaceMemberRoleService`, 초대 취소·거절·수락·토큰 수락 서비스 4개(토큰 수락은 `assignInvitee` 와 `accept` 를 한 번에 저장), `InvitationEmailConsumer`(`reissueToken`+`markEmailSent` 를 발송 성공 뒤 한 번에 — 발송이 던지면 저장 없이 롤백되어 전과 같음). 만료된 초대 경로(`requirePendingAt` 이 EXPIRED 로 바꾼 뒤 예외를 던지고 `noRollbackFor` 가 전이를 커밋하던 자리)는 던지기 전에 저장해야 해서 `InvitationPendingHandler` 를 새로 만들었고 위 서비스 4개가 부른다.
- `save` 반환값 사용: 새 행의 `id` 를 읽는 `CreateWorkspaceService`·`ProvisionGoogleUserHandler`·`CreateWorkspaceInvitationService`·`CreateNoteGuestParticipantService`, 응답을 반환값으로 만드는 초대 서비스 4개·`UpdateWorkspaceService`.
- 테스트 준비 코드는 `UserStore`·`WorkspaceStore`·`WorkspaceMemberStore`(testFixtures)로 모으고 22개 테스트 파일의 저장소 타입과 이름만 바꿨다. 단언 변경 0.
- 검증: APP-985 위로 rebase 후 `clean spotlessCheck build` 3분 34초 통과. 계약 해시·리스너 동일, 테스트 감소 0, 인벤토리 `beans` 1276→1285 중 이 이슈 몫은 운영 빈 `invitationPendingHandler` 와 테스트 지원 빈 3개. 마이그레이션 변경 0. 공용 계층의 JPA 매핑 선언 0건. 허용 목록 `entity-declarations.txt` 5줄 삭제, 추가 0.
- 설계와 달라진 것: 초안에 없던 `InvitationPendingHandler` 를 넣었다(만료 전이를 예외 전에 커밋하기 위해). `CoreEntityOpenTest` 의 단언 대상 이름을 `WorkspaceMember` 에서 `Project` 로 바꿨다(`WorkspaceMember` 가 더는 core 엔티티가 아니므로, APP-978 이 `Note` 를 뺀 것과 같은 처리). I42 가 `Project` 를 가르면 그때 core 에 남는 엔티티 이름으로 맞춰야 한다.
- 남은 위험: `save` 누락은 컴파일이 못 잡는다. 같은 행의 모델 두 개를 한 트랜잭션에서 저장하면 나중 저장이 앞의 변경을 되돌린다(지금 호출 흐름에는 없음). 병합 직전 rebase 에서 `architecture.md` 두 곳이 충돌해 양쪽 문단을 모두 살려 풀었다(「명시 저장에서 지켜야 하는 것」이 넷).
