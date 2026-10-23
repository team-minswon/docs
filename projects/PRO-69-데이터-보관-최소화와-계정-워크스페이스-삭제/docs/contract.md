# 계약 변경 제안

- 관련 정본: `contracts/specs/openapi3-server.yml`(server 미러), server↔ai 메시지 계약
- 발행자: `heymoa-server`
- 소비자: `heymoa-web`, `heymoa-ai`

경로·이벤트 이름은 server 구현(heymoa-server `feature/app-1377-account-workspace-deletion`, APP-1377·1378·1380·1381·1382)으로 확정했다. 스키마 정본은 `contracts/specs/openapi3-server.yml` 이고 아래 표는 요약이다.

## 바뀌는 약속

| 방향 | 경로·이벤트 | 변경 | 호환성 |
|---|---|---|---|
| web → server | `GET /v1/users/me/deletion-plan` | `workspaces[{workspaceId, name, action, successorCandidates[{userId, name, email}], defaultSuccessorUserId}]`. `action` 은 `DELETE`(나 혼자) / `LEAVE`(내가 멤버이거나 다른 관리자가 있음) / `TRANSFER_OR_DELETE`(내가 유일한 관리자이고 다른 멤버가 있음). 후보는 나머지 멤버 가입순, 기본값은 첫 사람. 지금 상태로 계산한다 | 신규, 호환 |
| web → server | `DELETE /v1/users/me` | 본문 `{confirmation, workspaces[{workspaceId, decision: TRANSFER\|DELETE, successorUserId?}], reason?{code, detail?}}`. `confirmation` 은 「회원 탈퇴」(앞뒤 공백만 걷고 정확히), `workspaces` 는 `TRANSFER_OR_DELETE` 마다 하나, 사유 코드 `MISSING_FEATURE`·`SECURITY_CONCERN`·`TRANSCRIPTION_QUALITY`·`OTHER_SERVICE`·`RARELY_USED`·`OTHER`, `detail` 500자 이하. 재로그인 증명은 **본문이 아니라 HttpOnly 쿠키 `reauth_proof`**(아래). 204 이고 `access_token`·`refresh_token`·`reauth_proof` 쿠키를 지운다. 거절: 400 `WITHDRAWAL_CONFIRMATION_MISMATCH`·`BAD_REQUEST`(검증), 403 `REAUTH_REQUIRED`, 409 `DELETION_PLAN_CHANGED`(락 아래 다시 계산한 처리 목록과 다름 — 공동 관리자 동시 탈퇴, 승계 대상 이탈, 목록에 없는 워크스페이스)·`RECORDING_IN_PROGRESS`. 거절하면 아무것도 바뀌지 않는다 | 신규 |
| web → server | `DELETE /v1/workspaces/{id}` | 본문 `{workspaceName}`(지금 이름과 앞뒤 공백만 걷고 정확히), 쿠키 `reauth_proof`(작업 `WORKSPACE_DELETION`). ADMIN만. 204 이고 증명 쿠키를 지운다. 성공하면 그 자리에서 멤버 행을 모두 지워 모든 멤버의 다음 요청이 404 다(상태 `DELETING`, 실제 삭제는 비동기). 거절: 400 `WORKSPACE_NAME_MISMATCH`, 403 `REAUTH_REQUIRED`·`WORKSPACE_ACCESS_DENIED`, 404 `WORKSPACE_NOT_FOUND`(멤버 아님·이미 삭제 중), 409 `RECORDING_IN_PROGRESS` | 신규 |
| web → server | `DELETE /v1/workspaces/{id}/members/me`(기존 나가기) | 본문 `{workspaceName}` 이 지금 이름과 정확히 같아야 나간다. 없으면 400 `BAD_REQUEST`, 다르면 400 `WORKSPACE_NAME_MISMATCH` | **동작 변경**. web이 본문을 먼저 보내고 server가 뒤에 검사를 켠다 |
| server → PostHog | `account_deleted` | 속성 `reason`(사유 코드 소문자, 고르지 않으면 키가 없다), `days_since_signup`. 자유 입력은 보내지 않는다 | 신규 제품 이벤트 |
| web → server | 재로그인 `GET /v1/auth/oauth2/authorize/google?reauth=ACCOUNT_DELETION\|WORKSPACE_DELETION&returnTo=/…` | 로그인 쿠키의 사람이 시작한다. Google 은 `prompt=login`·`max_age` 를 받지 않아 `prompt=select_account` + `claims`(ID 토큰 `auth_time`)로 청한다. 콜백이 같은 Google 계정인지·`auth_time` 이 10분 안인지(있을 때) 보고 5분·1회용 증명을 **HttpOnly 쿠키 `reauth_proof`** 로 내린 뒤 `{web}{returnTo}?reauth=ok` 로 보낸다. 실패면 `reauth=failed&reason=account_mismatch\|stale_login\|auth_time_missing\|not_signed_in`. 세션은 새로 만들지 않는다. 증명은 작업(탈퇴·워크스페이스 삭제)과 사람에 묶이고 성공한 요청이 쓴다(거절된 요청은 쓰지 않는다). `auth_time` 은 Google 콘솔 설정을 켜야 실리며, 켠 뒤 `AUTH_REAUTH_REQUIRE_AUTH_TIME=true` 로 없는 것을 거절한다 | 신규 |
| web → server | 노트 삭제 `DELETE /v1/notes/{noteId}` | ADMIN 아니면 403 `WORKSPACE_ACCESS_DENIED`, 아무것도 바뀌지 않는다 | **동작 변경**. web 화면이 먼저 버튼을 숨겨야 한다 |
| web ← server | 모든 인증 API | 없거나 탈퇴한 사용자의 접근 토큰은 401(토큰 검증 한 곳, WebSocket 핸드셰이크 포함). 열려 있던 SSE(`reason=revoked`)·WebSocket(1008)은 모든 인스턴스에서 닫힌다. `GET /v1/auth/session` 은 그 토큰이면 `anonymous` 다. 예전에 404 `USER_NOT_FOUND` 이던 「없는 사용자의 토큰」도 401 이 된다 | 기존 코드, 호환 |
| server 내부 | `USER_DELETED`(개인 데이터 정리), `WORKSPACE_DELETED`(삭제 한 걸음 — 노트 하나 또는 마지막 트랜잭션), `WORKSPACE_DELETED_MAIL_REQUESTED`·`WORKSPACE_ADMIN_TRANSFERRED_MAIL_REQUESTED`(필수 메일), 녹음 전용 삭제 `NOTE_RECORDING_PURGE`(APP-1374) | 아웃박스 이벤트. 앞의 둘은 큐로 안 나가고 발행 자리에서 처리한다 | 내부 |
| server → ai | `PROJECT_DELETED` `{projectId, deletedAt}` (프로젝트마다) | ai가 `project_knowledge_index` 를 지우고 색인 쓰기를 영구히 막는다. 회의 단위 행(`relation_events`·`agenda_index` 등)은 앞선 `NOTE_DELETED` 가 지운다. ai에는 워크스페이스 단위 행이 없다 | 신규 메시지. ai 소비자 먼저 배포. 정본 `contracts/server-ai.md` |
| server → ai | `CHAT_DELETED` `{chatId, deletedAt}` (채팅마다) | ai가 채팅 체크포인트(`thread_id=chat_id`)를 지우고 턴 펜스를 삭제 표식으로 바꿔 늦은 쓰기를 막는다 | 신규 메시지. ai 소비자 먼저 배포. 정본 `contracts/server-ai.md` |
| ai → OpenRouter | 모든 추론·임베딩·판정 요청 | `provider.zdr=true`. 웹 검색 엔진은 Exa로 가지 않게 고정하거나 끈다 | 외부 요청 변경 |

## 구현에서 정한 것 (server)

- 워크스페이스 `DELETING` 진입 트랜잭션이 멤버 행을 모두 지운다. 그래서 「모든 사용자 API 404」·위임·연동 회수·SSE 제외·분석 요청 차단(요청자 멤버 확인)이 기존 멤버 판정으로 한 번에 된다. 마지막 트랜잭션은 행이 없는 워크스페이스를 지운다.
- 녹음 중 판정은 열린 전사 세션(`READY`·`ACTIVE`)이다. 노트를 잠그고 쓰는 길(녹음 시작 등)이 멤버 행을 `FOR SHARE` 로 읽고 삭제·탈퇴가 멤버 행을 지운 뒤 확인하므로, 겹친 녹음 시작은 확인에 보이거나 「멤버 아님」으로 막힌다.
- 탈퇴 요청 트랜잭션이 로그인 수단·이메일(자리표시 `deleted+{id}@deleted.heymoa.invalid`)·사진을 바로 지운다. 같은 Google 계정·주소로 곧바로 새로 가입할 수 있다. 나머지(세션 행·알림·설정·개인 채팅 등)는 `USER_DELETED` 가 지운다.
- 노트 삭제 권한은 「노트의 워크스페이스 ADMIN」 하나다.
- 프로젝트 삭제(`DELETE /v1/workspaces/{id}/projects/{projectId}`)도 ai 에 `PROJECT_DELETED` 를 낸다.

## 정상·실패 순서

```mermaid
sequenceDiagram
    participant Web as heymoa-web
    participant Srv as heymoa-server
    participant Ai as heymoa-ai
    Web->>Srv: DELETE /v1/users/me (문구·재로그인 증명·선택)
    alt 성공
        Srv-->>Web: 204, 쿠키 삭제
        Srv->>Srv: 아웃박스 USER_DELETED / WORKSPACE_DELETED
        Srv->>Ai: 워크스페이스·채팅 삭제 메시지
        Ai-->>Srv: (응답 없음, 멱등 소비 + sweep)
    else 녹음 중·선택 불일치·증명 없음
        Srv-->>Web: 409/400/403 + 코드, 아무것도 바뀌지 않음
    end
```

## 경계 조건

- 삭제 이벤트는 멱등이다. 같은 노트·워크스페이스·채팅을 두 번 지워도 성공이다.
- 워크스페이스 삭제의 `PROJECT_DELETED`·`CHAT_DELETED` 는 노트를 모두 지운 뒤 프로젝트·워크스페이스 행을 지우는 트랜잭션에서 낸다. 분석 접수는 `DELETING` 진입 때 멤버가 없어져 막힌다. 진입 직전에 접수된 분석이 늦게 끝나 ai 에 쓰는 것은 ai 의 프로젝트 삭제 표식이 막는다.
- 녹음 전용 삭제는 jobId 단위다. 중복·재전송 웹훅이 다른 잡의 음성을 지우지 않는다.
- 재로그인 증명은 5분·1회용(`auth.reauth.proof-ttl`), `auth_time` 허용 나이는 10분(`auth.reauth.max-auth-age`)이다. 근거 실측은 없고 설정으로 바꾼다.
- 탈퇴·삭제 요청은 GET을 쓰지 않고 JSON 본문 필수다(CSRF 토큰이 꺼져 있고 `SameSite=Lax`에 기댄다).
- 확인 문자열 비교는 앞뒤 공백만 걷고 정확히 일치해야 한다. 워크스페이스 이름은 요청 시점의 현재 이름과 비교한다(그사이 이름이 바뀌면 거절).
- 탈퇴 사유 표에는 userId·이름·이메일을 넣지 않는다. 자유 입력은 로그·오류 메시지·PostHog 어디에도 남기지 않는다.

## 배포 순서와 정본 반영

- ai 소비자 먼저 → server 발행자 전환. 소비자가 없는 상태로 메시지를 내지 않는다.
- 노트 삭제 권한 변경은 web(버튼 숨김) 먼저 → server(403). 반대로 하면 사용자가 누를 수 있는 버튼이 실패한다.
- 나가기 이름 검사도 web(이름 입력·본문 전송) 먼저 → server(검사). 반대로 하면 기존 화면의 나가기가 모두 400이 된다.
- 되돌림: server를 되돌려도 ai 소비자는 메시지가 안 올 뿐이라 안전하다.
- [x] server 이슈(APP-1377·1378·1380·1381)가 `contracts/specs/openapi3-server.yml` 미러를 갱신했다(`./gradlew clean openapi3`)
- 탈퇴 API 는 web 의 탈퇴 화면(APP-1383)이 쓰기 전에 나가도 된다(새 경로). 나가기 본문 검사와 노트 삭제 403 은 web 이 먼저다
- [x] server↔ai 메시지 계약의 정본은 `contracts/server-ai.md` 의 큐 이벤트 표다(APP-1379)
