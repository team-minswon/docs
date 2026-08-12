# PRO-1 워크스페이스 노트 도메인 구축

> **무엇을 바꾸는가**: 워크스페이스·프로젝트·노트·태그를 저장하고 다룰 방법이 없다 → CRUD API로 다룬다

- 닿는 곳: server
- 계약 변경: 있음 (`/v1/workspaces`, `/v1/workspaces/{workspaceId}`, `/v1/workspaces/{workspaceId}/projects` 신설. Note·Tag CRUD와 Note–Tag 매핑 경로 추가)
- 관련 ADR: default-workspace-column

## 왜 지금

회의와 관련된 작업을 묶을 자리가 없다. Workspace와 Project, Note, Tag의 도메인과 API가 전부 비어 있다.
가입 시 개인 워크스페이스가 자동 생성되고 사용자가 여러 워크스페이스에 속하게 되면서 로그인 직후 어디를 열지 정할 자리가 필요해졌다.
Workspace 비멤버에게 Workspace와 Project의 존재 여부를 노출하지 않는 접근 경계도 정해져 있지 않다.

## 시나리오

사용자는 가입하면 개인 Workspace를 하나 받고, `POST /v1/workspaces`로 Workspace를 더 만든다.
Workspace 상세를 열면 이름·설명과 자신의 역할, 기본 Workspace 여부를 본다.
Workspace 안에서 Project를 만들고 그 아래 Note를 쌓으며, Note에 Tag를 붙이고 뗀다.
비멤버가 남의 Workspace나 Project를 요청하면 존재 여부를 알 수 없는 `404`를 받는다.

## 하는 것

- Workspace 도메인과 CRUD, 최초 로그인 시 개인 Workspace 자동 생성, 기본 Workspace 변경
- Workspace 추가 생성 — Workspace와 생성자의 `ADMIN` 멤버십을 한 트랜잭션에 저장 (APP-34)
- Workspace 상세 조회 — 멤버십을 조회 조건에 넣어 비멤버에게 존재 여부를 노출하지 않는다 (APP-35)
- Project 도메인과 CRUD, Workspace 멤버십·역할 기반 접근 제어 — `ADMIN`만 삭제 (APP-21)
- Note 엔티티와 생성·상세·수정·삭제, Project 하위 Note 타임라인 목록, Tag CRUD와 Note–Tag N:M 매핑·해제
- 운영 전이라 Flyway 버전을 늘리지 않고 `V1__init.sql`을 최종 모델로 재작성, 도메인 예외 처리와 User/Auth 핵심 회귀 테스트 보강

## 안 하는 것

- 결정사항과 액션 아이템, 검색과 필터, 페이지네이션 — 이번엔 도메인 경계와 권한 모델만 세운다 (APP-21)
- Project 보관·복구·soft delete, Project별 멤버와 별도 권한, Workspace 삭제 시 Project 처리 정책 (APP-21)
- Workspace 생성 개수 제한, 이름 중복 방지, 멱등성 키, 기본 Project·Folder 자동 생성, 멤버 초대와 역할 관리, Workspace 삭제 (APP-34)
- 새 Workspace를 기본 Workspace로 자동 지정 — 추가 생성 후에도 `User.defaultWorkspaceId`는 바뀌지 않는다 (APP-34)
- Workspace 상세의 프로젝트 수와 멤버 수, 멤버 목록, `createdAt`·`updatedAt` 반환 (APP-35)

## 다 됐다고 판단하는 기준

- 인증 사용자가 Workspace를 추가 생성하면 `201`과 함께 `ADMIN` 멤버십이 원자적으로 저장되고 기존 기본 Workspace는 바뀌지 않는다.
- 멤버는 Workspace 상세에서 `workspaceId`·`name`·`description`·`role`·`isDefault` 다섯 필드만 받고, 비멤버와 없는 Workspace를 외부에서 구분할 수 없다.
- `MEMBER`가 Project를 생성·조회·수정하고 `ADMIN`만 삭제하며, 다른 Workspace의 Project ID를 조합한 요청은 `404`다.
- Note가 Project 하위 타임라인으로 조회되고 Tag가 N:M으로 붙고 떨어진다.

## 이슈

- APP-18
- APP-19
- APP-20
- APP-21
- APP-22
- APP-23
- APP-24
- APP-25
- APP-26
- APP-34
- APP-35
- APP-37
- APP-40
