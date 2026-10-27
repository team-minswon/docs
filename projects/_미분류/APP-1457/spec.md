# 회의 없이 임시 참여자를 만드는 워크스페이스 API

> 설정의 임시 참여자 탭에서 이름만으로 임시 참여자를 미리 만든다. 회의에 붙이지 않으므로 목록에는 「회의록 0개」로 선다.

- 이슈: [APP-1457](https://linear.app/minswon/issue/APP-1457) (server) · [APP-1458](https://linear.app/minswon/issue/APP-1458) (web)
- 프로젝트: 없음 (`_미분류`)
- 영향받는 서비스: heymoa-server, heymoa-web
- 계약 변경: `contracts/specs/openapi3-server.yml` 에 `POST /v1/workspaces/{workspaceId}/guests` 와 `CreateWorkspaceGuestRequest` 추가 (같은 브랜치에서 미러)
- 근거 계약·ADR: 없음
- 읽은 문서: docs `origin/main @ 5a4e7e5`, server `origin/dev @ f8f039da`

## 문제

임시 참여자(계정 없이 회의에 참여하는 사람)를 만드는 길이 회의 화면 하나뿐이다. `POST /v1/notes/{noteId}/participants/guests` 는 만들기와 회의에 넣기를 한 요청으로 묶는다. 두 일을 나누면 화면이 두 번 부르고, 그 사이 실패하면 어느 회의에도 안 붙은 사람이 남기 때문이다.

그래서 설정의 임시 참여자 탭은 목록·이름 변경·연동·삭제만 있고, 회의 전에 사람을 미리 세워 둘 수 없다. 어느 회의에도 안 붙은 사람은 이번에는 사고가 아니라 목적이다.

## 설계

**회의와 무관한 생성 경로를 워크스페이스 아래에 둔다.** `POST /v1/workspaces/{workspaceId}/guests` 가 이름 하나를 받아 임시 참여자 한 명을 만들고 201 로 돌려준다. 응답은 목록 항목(`WorkspaceGuestResponse`)과 같은 모양이고 `noteCount` 는 0 이다. 화면은 응답을 따로 그리지 않고 목록을 다시 읽는다.

**권한은 멤버 누구나다.** 회의의 「참여자 추가」가 이미 멤버 누구에게나 임시 참여자를 만들게 한다. 회의 없이 만드는 길만 ADMIN 으로 좁히면 같은 결과를 회의를 하나 거쳐 얻게 될 뿐이다. 이름 변경·연동·삭제가 ADMIN 인 것은 이미 쌓인 회의 기록과 화자 연결을 바꾸기 때문이고, 만들기는 아무것도 바꾸지 않는다. 멤버가 아니면 목록 조회와 같이 404 `WORKSPACE_NOT_FOUND` 다.

**이름 규칙은 기존과 같다.** 정규화(제어문자를 공백으로 접고 앞뒤를 자름)와 1~100자 판정은 도메인 `WorkspaceGuest.create` 가 하고, 요청 DTO 가 같은 기준(`@NormalizedNotBlank`·`@TrimmedSize`)으로 먼저 걸러 400 으로 돌려준다. 같은 이름을 막지 않는다 — 동명이인이 정상 입력이다. web 은 이름 변경 창과 같이 30자로 받는다.

**워크스페이스 삭제와 겹치는 쓰기다.** 임시 참여자 행은 워크스페이스를 FK 로 가리킨다. 잠그지 않은 멤버 확인 뒤 INSERT 하면, 그 사이 커밋된 워크스페이스 삭제 때문에 FK 위반 500 으로 끝난다. 멤버 행을 `FOR SHARE` 로 잡고(`requireMemberForShare`) 만든다. 워크스페이스 삭제가 멤버 행을 지우므로 둘이 줄을 선다.

```mermaid
sequenceDiagram
    participant W as web 설정 탭
    participant S as server
    participant DB as DB
    W->>S: POST /v1/workspaces/{id}/guests { displayName }
    S->>DB: 멤버 행 FOR SHARE (없으면 404)
    S->>DB: workspace_guests INSERT
    S-->>W: 201 { guestId, displayName, noteCount: 0, createdAt }
    W->>S: GET /v1/workspaces/{id}/guests (목록 다시 읽기)
```

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| 회의 생성 API 의 `noteId` 를 선택으로 바꾼다 | 경로가 노트 아래라 노트 없이 부르는 모양이 어색하고, 그 API 의 「만들기와 넣기를 묶는다」 계약이 흐려진다 |
| ADMIN 만 만든다 | 멤버는 회의 화면에서 이미 만들 수 있어 막는 효과가 없다. 설정 탭에서만 버튼이 안 보여 헷갈린다 |
| 같은 이름이 있으면 거절한다 | 회의 화면과 규칙이 갈린다. 동명이인을 만들 길이 없어진다 |

## 범위 밖

- 회의 화면의 「참여자 추가」 창과 기존 생성 경로는 그대로 둔다
- 이름 변경·연동·삭제의 권한과 동작은 바꾸지 않는다

## 실패와 되돌리기

**새 경로 하나와 서비스 하나가 늘 뿐이다.** 마이그레이션이 없고 기존 경로의 동작이 바뀌지 않는다. 되돌리려면 web 의 버튼을 먼저 빼고 server 경로를 지운다. 그 사이 만들어진 임시 참여자는 일반 임시 참여자와 같아서 남겨도 된다.

**web 이 server 보다 먼저 나가면 버튼이 404 를 받는다.** web 은 실패를 창 안에 서버 문구로 보이므로 데이터는 안 깨진다. 배포 순서는 server → web 이다.

감지: 생성마다 `임시 참여자 생성 완료: workspaceId=…, userId=…, guestId=…` INFO 한 줄이 남는다(이름은 사람이 쓴 글이라 싣지 않는다).

## 열린 질문

없음.

## 성공 기준

- [ ] 멤버가 부르면 201 과 `noteCount: 0` 인 항목을 받고, 곧바로 목록 조회에 그 사람이 보인다 (`CreateWorkspaceGuestServiceIT`)
- [ ] 멤버가 아니면 404, 빈 이름·100자 초과는 서비스에 닿기 전에 400 이다 (`WorkspaceGuestControllerDocsTest`)
- [ ] 설정 탭에서 「추가」로 만든 사람이 목록에 「회의록 0개」로 서고, 실패하면 창이 닫히지 않고 서버 문구가 보인다 (`guests-settings.test.tsx`, 목 모드 화면)

## 구현 기록

- server: 브랜치 `feature/app-1457-workspace-guest-create` — `CreateWorkspaceGuestService`, `WorkspaceGuestController#createWorkspaceGuest`
- web: 브랜치 `feature/app-1458-settings-guest-add` — 설정 임시 참여자 탭의 「추가」 버튼과 이름 입력 창, `openapi3.yml` 미러와 `pnpm orval`
