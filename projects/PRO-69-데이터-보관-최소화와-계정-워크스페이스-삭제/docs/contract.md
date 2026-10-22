# 계약 변경 제안

- 관련 정본: `contracts/specs/openapi3-server.yml`(server 미러), server↔ai 메시지 계약
- 발행자: `heymoa-server`
- 소비자: `heymoa-web`, `heymoa-ai`

경로·이벤트 이름은 제안이고 spec이 확정한다. 확인하지 못한 필드는 `미확인`이다.

## 바뀌는 약속

| 방향 | 경로·이벤트 | 변경 | 호환성 |
|---|---|---|---|
| web → server | `GET /v1/users/me/deletion-plan`(제안) | 워크스페이스별 처리(삭제·나가기·승계 필요)와 승계 후보·기본값, 지워지는 것 요약 | 신규, 호환 |
| web → server | `DELETE /v1/users/me`(제안) | 본문: 확인 문구(「회원 탈퇴」와 정확히 일치), 재로그인 증명, 워크스페이스별 선택(승계 대상 또는 삭제), 탈퇴 사유(선택: 사유 코드, 기타 자유 입력 최대 500자 제안). 문구 불일치·녹음 중·선택 불일치·증명 만료는 4xx 코드로 거절 | 신규 |
| web → server | `DELETE /v1/workspaces/{id}`(제안) | 본문: 워크스페이스 이름(현재 이름과 정확히 일치), 재로그인 증명. ADMIN만 | 신규 |
| web → server | `DELETE /v1/workspaces/{id}/members/me`(기존 나가기) | 본문에 워크스페이스 이름을 받아 현재 이름과 정확히 일치해야 나간다. 없거나 틀리면 400 | **동작 변경**. web이 본문을 먼저 보내고 server가 뒤에 검사를 켠다 |
| server → PostHog | `account_deleted` | 속성: 사유 코드(고르지 않으면 없음), 가입 후 경과 일수. 자유 입력은 보내지 않는다 | 신규 제품 이벤트 |
| web → server | 재로그인 시작·증명 발급 | Google `prompt=login` + `max_age`, ID 토큰 `auth_time` 검사 뒤 짧은 수명의 증명. 방식은 spec | 신규 |
| web → server | 노트 삭제 | ADMIN 아니면 403 | **동작 변경**. web 화면이 먼저 버튼을 숨겨야 한다 |
| web ← server | 모든 인증 API | 삭제된 사용자의 토큰은 401 | 기존 코드, 호환 |
| server 내부 | `USER_DELETED`, `WORKSPACE_DELETED`, 녹음 전용 삭제 이벤트(이름 제안: `NOTE_RECORDING_PURGE`) | 아웃박스 이벤트 | 내부 |
| server → ai | `PROJECT_DELETED` `{projectId, deletedAt}` (프로젝트마다) | ai가 `project_knowledge_index` 를 지우고 색인 쓰기를 영구히 막는다. 회의 단위 행(`relation_events`·`agenda_index` 등)은 앞선 `NOTE_DELETED` 가 지운다. ai에는 워크스페이스 단위 행이 없다 | 신규 메시지. ai 소비자 먼저 배포. 정본 `contracts/server-ai.md` |
| server → ai | `CHAT_DELETED` `{chatId, deletedAt}` (채팅마다) | ai가 채팅 체크포인트(`thread_id=chat_id`)를 지우고 턴 펜스를 삭제 표식으로 바꿔 늦은 쓰기를 막는다 | 신규 메시지. ai 소비자 먼저 배포. 정본 `contracts/server-ai.md` |
| ai → OpenRouter | 모든 추론·임베딩·판정 요청 | `provider.zdr=true`. 웹 검색 엔진은 Exa로 가지 않게 고정하거나 끈다 | 외부 요청 변경 |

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
    else 녹음 중·선택 불일치·증명 만료
        Srv-->>Web: 409/400/401 + 코드, 아무것도 바뀌지 않음
    end
```

## 경계 조건

- 삭제 이벤트는 멱등이다. 같은 노트·워크스페이스·채팅을 두 번 지워도 성공이다.
- 워크스페이스 삭제 메시지는 노트를 모두 지운 뒤, 프로젝트·워크스페이스 행을 지우는 트랜잭션에서 낸다. 그 전에 분석 접수를 막아 삭제 도중 끝난 분석이 ai에 다시 쓰지 않게 한다.
- 녹음 전용 삭제는 jobId 단위다. 중복·재전송 웹훅이 다른 잡의 음성을 지우지 않는다.
- 재로그인 증명의 유효 시간은 spec이 정한다(근거 없는 값을 여기 적지 않는다).
- 탈퇴·삭제 요청은 GET을 쓰지 않고 JSON 본문 필수다(CSRF 토큰이 꺼져 있고 `SameSite=Lax`에 기댄다).
- 확인 문자열 비교는 앞뒤 공백만 걷고 정확히 일치해야 한다. 워크스페이스 이름은 요청 시점의 현재 이름과 비교한다(그사이 이름이 바뀌면 거절).
- 탈퇴 사유 표에는 userId·이름·이메일을 넣지 않는다. 자유 입력은 로그·오류 메시지·PostHog 어디에도 남기지 않는다.

## 배포 순서와 정본 반영

- ai 소비자 먼저 → server 발행자 전환. 소비자가 없는 상태로 메시지를 내지 않는다.
- 노트 삭제 권한 변경은 web(버튼 숨김) 먼저 → server(403). 반대로 하면 사용자가 누를 수 있는 버튼이 실패한다.
- 나가기 이름 검사도 web(이름 입력·본문 전송) 먼저 → server(검사). 반대로 하면 기존 화면의 나가기가 모두 400이 된다.
- 되돌림: server를 되돌려도 ai 소비자는 메시지가 안 올 뿐이라 안전하다.
- [ ] server 각 이슈가 `contracts/specs/openapi3-server.yml` 미러를 갱신한다(`./gradlew clean openapi3`)
- [x] server↔ai 메시지 계약의 정본은 `contracts/server-ai.md` 의 큐 이벤트 표다(APP-1379)
