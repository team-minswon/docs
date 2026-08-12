- 날짜: 2026-07-11 (근거: 문서 파일명 날짜. 2026-07-13 멤버십 설계가 같은 규칙을 명시적으로 반복한다)
- 상태: 유효
- 영역: server
- 관련 이슈: (번호 이전 시기)

## 요약

엔티티 사이에 `@ManyToMany`를 비롯한 JPA 객체 연관관계를 선언하지 않는다. 관계는 상대의 TSID 문자열
필드로만 들고 무결성은 DB 외래 키와 유니크 제약이 맡는다. 식별자를 13자 TSID 문자열로 통일한
직후라 문자열 하나면 관계를 표현할 수 있었고 중복 멤버십 같은 불변식은 애플리케이션 검사보다 DB
제약이 확실하다.

## 맥락

스캐폴딩 단계라 엔티티에 아직 필드가 거의 없다. 그런데 Note↔Folder는 다대다이고 Workspace↔User는
멤버십이라, JPA로 표현하면 껍데기 엔티티에 `@ManyToMany`나 조인 엔티티부터 붙는 상태가 된다.
`users.default_workspace_id`처럼 다른 테이블과 교차 검증해야 하는 값도 있어서 연관관계만으로는 어차피
부족했다.

## 결정

Kotlin/JPA 코드에 `@ManyToMany`를 비롯한 객체 연관관계를 선언하지 않는다. 관계는 상대의 TSID 문자열
필드(`workspaceId`, `userId`, `noteId`)로만 들고 무결성은 DB 외래 키와 유니크 제약이 맡는다.

- Note↔Folder 다대다는 Flyway의 `folder_notes` 조인 테이블만 두고 `(folder_id, note_id)` 복합 기본
  키로 중복을 막는다. 별도 `FolderNote` 엔티티는 만들지 않는다.
- `WorkspaceMember`는 `workspaceId`, `userId`를 문자열로 저장하고 DB가 두 FK와
  `(workspace_id, user_id)` 유니크 제약을 건다.
- `users.default_workspace_id`처럼 교차 검증이 필요한 값은 JPA 연관관계 대신 애플리케이션 계층에서
  확인한다.

## 대안

- JPA 객체 연관관계(`@ManyToMany`/`@ManyToOne`): 「JPA 객체 연관관계 대신 TSID 문자열을 저장한다」로
  명시 배제.
- 조인 엔티티 `FolderNote`: 별도 `FolderNote` 엔티티는 만들지 않는다.

## 감수한 것

- 연쇄가 코드에 안 보인다. 무엇이 무엇을 참조하는지는 Kotlin이 아니라 마이그레이션을 읽어야 알고,
  삭제 연쇄도 스키마 쪽으로 밀렸다.
- 조인을 JPA가 대신 해주지 않아 필요한 곳마다 직접 쓴다.
- 타입 안전성을 잃는다. `workspaceId`와 `noteId`가 코드상 둘 다 그냥 `String`이라 뒤바꿔 넣어도
  컴파일이 통과한다.
- 참조 무결성 위반은 컴파일도 애플리케이션도 잡지 못하고 DB 제약 위반 예외로 늦게 드러난다.

## 이후

중복 멤버십은 애플리케이션 검사에만 의존하지 않고 DB 유니크 제약이 최종 방어선이 됐다. 2026-08-01
「노트 삭제는 애플리케이션 캐스케이드가 아니라 FK `ON DELETE CASCADE`로 한다」가 같은 방향의 후속이다.
