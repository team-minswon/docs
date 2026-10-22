# PRO-67 계약 변경 제안

> PRD: [`../prd.md`](../prd.md)

- 관련 정본: [`contracts/specs/openapi3-server.yml`](../../../contracts/specs/openapi3-server.yml)(server 코드가 원본인 생성물), [`contracts/specs/asyncapi-web-server.yml`](../../../contracts/specs/asyncapi-web-server.yml)(수기), [`contracts/server-web.md`](../../../contracts/server-web.md), [`contracts/common-conventions.md`](../../../contracts/common-conventions.md)
- 발행자: `heymoa-server`
- 소비자: `heymoa-web`, 메일 앱(수신거부 원클릭). `heymoa-ai`와의 계약은 바뀌지 않는다

경로·필드 이름은 **제안**이다. 확정은 각 구현 이슈의 spec이 하고, 생성 계약(`openapi3-server.yml`)은 구현 PR이 `./gradlew clean openapi3`로 미러한다. 이 문서는 정본을 고치지 않는다.

## 바뀌는 약속

| 방향 | 경로·이벤트 | 변경 | 호환성 |
|---|---|---|---|
| server → web (SSE) | `GET /v1/events` | 신규. 사용자 단위 힌트 스트림. 힌트만 싣고 값은 싣지 않는다 | 호환(추가). 옛 web은 쓰지 않는다 |
| web → server | `GET /v1/notifications` | 쿼리 `limit`·`filter`(`ALL`·`UNREAD`·`ACTION_REQUIRED`)와 스키마 표식(새 web만 붙임) 추가. 항목에 `payload` 추가, `invitation`은 초대 종류에서만 채운다. 초대 종류 항목의 현재 필드는 유지한다. 필터는 커서와 `limit`을 적용하기 전에 서버에서 한다 | 새 종류의 알림을 만들기 전까지 호환. 새 종류는 생산 플래그 뒤에 두고 **스키마 표식이 없는 옛 번들에는 내지 않는다** |
| web → server | `GET /v1/notifications/unread-count` | 신규. 안 읽은 개수만 돌려주는 가벼운 조회 | 호환(추가) |
| web → server | `PUT /v1/notifications/read` | 신규. 요청이 싣는 서버 기준 시각(`upTo`)까지 만든 내 알림을 읽음으로. 그 뒤에 도착한 알림은 읽음이 되지 않는다. 멱등 | 호환(추가) |
| web → server | `PUT /v1/notifications/{notificationId}/read` | 변경 없음 | — |
| web → server | `GET /v1/notification-settings` | 신규. 유효 설정(종류·채널별 값, 잠금, 제공 여부, 전체 끄기 두 개) | 호환(추가) |
| web → server | `PUT /v1/notification-settings` | 신규. 인앱 알림 모두 끄기(`muteAll`, 인앱만)·메일 모두 끄기(`muteEmail`, 메일만). 둘은 서로 독립(APP-1353, 필드 이름 유지) | 호환(추가) |
| web → server | `PUT /v1/notification-settings/items` | 신규. (종류, 채널) 하나의 값 | 호환(추가) |
| web → server | `DELETE /v1/notification-settings` | 신규. 기본값으로 되돌리기. 멱등 | 호환(추가) |
| 메일 앱·브라우저 → server | `GET /v1/mail/unsubscribe?t=` | 신규. 토큰을 검증하고 종류·이미 해제 여부를 돌려준다. 아무것도 바꾸지 않는다. 로그인 불필요 | 호환(추가) |
| 메일 앱·브라우저 → server | `POST /v1/mail/unsubscribe?t=` | 신규. 그 설정 항목의 메일을 끈다(리마인더와 자동 종료 안내는 한 항목). 멱등. 쿠키·CSRF 없이 토큰만으로 동작하고 리다이렉트하지 않는다. 원클릭 요청과 확인 화면의 버튼이 같은 경로 | 호환(추가) |
| web → server | 노트 응답(`GET /v1/notes/{noteId}` 등) | 자동 종료 정보 추가(트랙 A-2): 예고된 중지 중 노트면 자동 종료 예정 시각, 종료됐으면 종료 주체(`USER`·`SYSTEM`)와 사유 | 호환(추가 필드) |
| server → 메일 앱 | 선택 메일의 헤더 | `List-Unsubscribe`, `List-Unsubscribe-Post: List-Unsubscribe=One-Click` 추가. 필수 메일에는 넣지 않는다. 두 헤더가 DKIM 서명 대상인지 실제 발송으로 확인한다 | 호환 |
| server → 메일 수신자 | 메일 본문의 앱 링크 | 쿼리 `utm_source=heymoa&utm_medium=email&utm_campaign=<메일 종류>` 추가. 수신거부·확인 링크에는 붙이지 않는다 | 호환 |
| web 내부 | 설정 다이얼로그 | `?settings=notifications` 탭 값 추가(`SETTINGS_SECTIONS`) | 호환 |
| 메일 푸터 → web | 알림 설정 링크(트랙 B의 I31이 푸터에 더한다. 트랙 A-1의 푸터는 수신거부만) | 서버에 「기본 워크스페이스」가 없고 마지막으로 연 워크스페이스는 브라우저 `localStorage`에 있으므로, `/settings/integrations`와 같은 **리다이렉트 라우트**(예: `/settings/notifications`)가 로그인한 사용자를 그 워크스페이스의 `?settings=notifications`로 보낸다. 로그인 복귀 허용 경로(`normalizeReturnTo`)에 이 경로와 `/unsubscribe`를 더한다 | 호환(추가) |

## 스트림 `GET /v1/events`

쿼리 파라미터는 없다. 서버가 인증된 사용자의 모든 워크스페이스 멤버십을 구독시킨다. 형식은 다른 SSE와 같은 `text/event-stream`이고 쿠키로 인증한다. 아래 이름과 모양은 제안이며 확정은 spec이 한다.

```mermaid
sequenceDiagram
    participant Web as web 이벤트 provider
    participant Api as server api
    participant Vk as Valkey
    Web->>Api: GET /v1/events (쿠키 인증)
    Api-->>Web: 200 text/event-stream
    Api->>Vk: 소속 워크스페이스·사용자 채널 구독을 레지스트리에 등록
    Api-->>Web: event: ready {v, connectionId, serverTime, maxAgeSec}
    Web->>Api: 구독 전에 읽은 이 스트림 소유 쿼리를 한 번 다시 검증
    loop 연결이 살아 있는 동안
        Vk-->>Api: 힌트
        Api-->>Web: event: note.changed {workspaceId, noteId, aspects}
        Web->>Api: 해당 쿼리만 REST로 다시 읽음
        Api-->>Web: 하트비트(주석 행, 15초 안팎)
    end
    alt 최대 수명(min(25분 ± 지터, 인증 토큰 만료)) 도달 또는 배포 드레인
        Api--xWeb: 정상 종료(의도된 종료)
        Web->>Api: 곧바로 재연결 + 변환 대상 전체를 지터를 두고 다시 읽음
    else 인증 만료(401)
        Web->>Api: 토큰 갱신 뒤 한 번 재시도
    else 서버가 알지 못함(404·501, 롤링 중 옛 인스턴스)
        Web->>Web: 재시도를 멈추고 지금 간격의 폴링을 유지한다
    else 서버가 degraded를 알림(구독 상실·큐 넘침) 또는 연결을 닫음
        Web->>Web: 지금 간격의 폴링으로 돌아온다
    else 서버가 응답하지 않음(5xx)·연결 끊김
        Web->>Web: 간격을 늘려 계속 재연결하고 그동안 지금 간격으로 폴링한다
    end
```

| SSE 이벤트 | data | 수신자 범위 | web이 하는 일 |
|---|---|---|---|
| `ready` | `{v, connectionId, serverTime, maxAgeSec}` | 연결 | 구독이 등록됐다. 구독 전에 읽은 값을 다시 읽는다 |
| `note.changed` | `{workspaceId, noteId, aspects[]}`. `aspects`는 `meeting`·`analysis`를 쓴다 | 워크스페이스 멤버 | `analysis`면 그 노트의 분석 흐름·최신 분석을, `meeting`이면 노트 상세와 노트 목록을 무효화한다 |
| `notes.changed` | `{workspaceId, projectId?}` | 워크스페이스 멤버 | 노트 목록(워크스페이스 단위, `projectId`가 있으면 프로젝트 단위)을 다시 읽는다 |
| `chats.changed` | `{workspaceId}` | 그 사용자만 | 채팅 목록을 다시 읽는다. 열린 대화의 메시지 스트림은 건드리지 않는다 |
| `notifications.changed` | `{}` | 그 사용자만 | 알림 목록과 안 읽은 개수를 다시 읽는다. 모달이 열려 있으면 「새 알림 N개」로 알리고 목록은 건드리지 않는다 |
| `membership.changed` | `{workspaceId}` | 그 사용자만 | 워크스페이스 쿼리를 다시 읽는다. 서버는 이 사용자의 연결이 구독하는 워크스페이스 집합을 다시 계산한다 |
| `resync` | `{reason}` (`overflow`·`valkey`·`server`) | 연결 | 이 스트림이 소유한 쿼리 전체를 지터를 두고 다시 읽는다. 서버가 유실했을 가능성을 알 때 보낸다 |
| `degraded` | `{reason}` | 연결 | 서버가 구독 상실이나 큐 넘침을 감지했다. 폴링을 원래 간격으로 돌린다(서버가 연결을 닫을 수도 있다) |
| 주석 `: keepalive` | — | 연결 | 15초 안팎. `id:` 줄을 쓰지 않는다 |

- **`aspects`의 `transcript`·`agendas`·`review`는 이름만 예약한다.** 이 프로젝트가 만들거나 소비하는 것은 `meeting`과 `analysis`다. 화자 분리 상태 변화 같은 원천 이벤트가 채워지면 후속에서 쓴다.
- **힌트는 순서와 전달을 보장하지 않는다.** `Last-Event-ID`와 재생을 두지 않는다. 유실돼도 재연결 시 전체 다시 읽기와, 끊겼을 때 지금 간격으로 돌아가는 폴링으로 맞춘다(ADR-0018과 같은 전제). 같은 키를 두 번 무효화해도 결과가 같다.
- **모르는 이벤트 이름과 필드는 양쪽 모두 무시한다.** 새 필드는 기본값을 둔다(롤링 배포 중 신구 인스턴스가 같은 Valkey 채널을 읽는 창에서 역직렬화 실패로 조용히 멈추는 일을 막는다).
- 힌트 이름과 `aspects` 값은 위가 전부다. 값(알림 개수, 분석 단계 등)을 힌트에 싣지 않는다.
- 연결 하나의 수명은 `min(시작 + 약 25분 ± 지터, 인증 토큰 만료 시각)`이다. Service Connect의 요청당 상한(1800초, `architecture/cloud-architecture`)보다 짧아야 한다. 하트비트 15초, web의 유휴 타이머 40초와 함께 모두 제안값이다.
- 오류: `401`(web이 갱신한 뒤 한 번 재시도), `503` + `Retry-After`(인스턴스 상한 초과), 사용자당 상한을 넘는 **새 연결은 거절**한다(그 탭은 폴링으로 돈다. 기존 연결을 밀어내지 않는다). 상한 값은 부하 시험 뒤에 정한다(`미확인`). 지금 `getEventStream()`은 HTTP 상태와 `Retry-After`를 구조적으로 보존하지 않아 503을 구분하려면 transport 변경이 필요하다.
- 응답에 `X-Accel-Buffering: no`를 둔다. 인증은 기존 `access_token` 쿠키이고, web은 네이티브 `EventSource`를 쓰지 않고 `lib/api/sse.ts`의 `getEventStream()`(GET, 401이면 `/v1/auth/refresh` 뒤 재시도)을 쓴다. `EventSource`에는 401 갱신을 끼울 자리가 없다는 web 하네스 규칙을 따른다.
- 연결을 맺을 때 사용자의 소속 워크스페이스를 정하고, **서버가 30~60초마다 다시 확인해 보내기 전에 거른다.** `membership.changed`는 반영을 앞당길 뿐이다. 하트비트는 Valkey 발행·구독의 조용한 실패를 알려 주지 못하므로 구독 상실·큐 넘침은 서버가 감지해 `degraded`나 닫기로 알린다. 감지할 수 없는 유실은 안전망 폴링의 지연으로 받아들이고, 게이트가 false인 쿼리는 안전망이 덮지 못한다(`security.md`).
- 정본 위치: 이벤트 스키마의 원본은 `contracts/specs/asyncapi-web-server.yml`(SSE 구간은 수기 원본)이고, REST 문서(`openapi3-server.yml`)에는 `GET /v1/events`가 들어가려면 server `*DocsTest`가 필요하다. `common-conventions.md` 8절의 시간 표에 이 스트림의 수명 행을 더하고, web은 계약과 프로토콜의 이벤트 이름을 대조하는 테스트(`contract-consistency.test.ts` 선례)를 둔다.

## 알림 목록과 읽음

```mermaid
sequenceDiagram
    participant Web as web
    participant Api as server api
    Web->>Api: GET /v1/notifications?limit=20&filter=UNREAD
    Api-->>Web: items[], hasMore, nextCreatedAt, nextNotificationId
    Web->>Api: GET …&afterCreatedAt=…&afterNotificationId=…
    Api-->>Web: 다음 페이지
    Web->>Api: PUT /v1/notifications/read
    Api-->>Web: 200 (이미 모두 읽음이어도 같은 결과)
    Api--)Web: SSE notifications.changed (다른 탭에 전달)
```

- 커서는 지금처럼 `(createdAt, id)` 복합이고 둘을 함께 보낸다. 총 개수는 돌려주지 않는다. 쪽당 항목 수는 서버가 `limit`을 받아 정한다(지금은 50 고정).
- `filter=UNREAD`와 `ACTION_REQUIRED`는 **서버에서 페이지를 자르기 전에** 적용한다. 클라이언트가 받은 페이지를 걸러 내면 「더 보기」 뒤쪽 항목이 조용히 빠진다. `ACTION_REQUIRED`는 알림 행이 아니라 대상의 현재 상태(대기 중인 초대)로 판정한다.
- 목록은 원본을 inner join하지 않는다. 초대 알림만 처리 상태와 초대자 이름을 outer join으로 읽고, 원본이 없으면 payload의 표시용 값만 낸다.
- 안 읽은 개수는 목록 조회와 개수 조회가 **같은 기준**을 쓴다. 셀 수 있는 것과 보여 줄 수 있는 것이 달라 배지가 안 꺼지는 일을 막기 위해서다.

## 수신거부

```mermaid
sequenceDiagram
    participant Mail as 메일 앱
    participant Browser as 브라우저
    participant Web as web /unsubscribe
    participant Api as server
    Browser->>Web: GET /unsubscribe?t=… (푸터 링크)
    Web->>Api: GET /v1/mail/unsubscribe?t=…
    Api-->>Web: 종류 · 이미 해제 여부 (상태 변경 없음)
    Browser->>Web: 「메일 끄기」
    Web->>Api: POST /v1/mail/unsubscribe?t=…
    Api-->>Web: 200 (저장된 뒤)
    Mail->>Api: POST /v1/mail/unsubscribe?t=… (List-Unsubscribe-Post 원클릭)
    Api-->>Mail: 200 (같은 처리, 같은 결과)
```

- 확인 화면은 유효하지 않은 링크·이미 해제됨·실패를 구분할 수 있는 오류 코드를 받는다. 토큰은 상태를 저장하지 않는 서명 토큰이다. **용도, 종류(또는 범주), 사용자 id, 발급 시각, 키 번호, 사용자별 무효화 번호**를 HMAC-SHA256으로 서명하고 **이메일은 담지 않는다**. 서명 키는 다른 인증 토큰과 분리한다. GET 응답의 이메일은 가려서 낸다. 만료는 두지 않는다(끄는 것만 가능하므로 영향이 작다).
- 토큰으로는 **끄는 것만** 한다. 켜기는 로그인한 설정이나 완료 화면의 「다시 켜기」다.
- GET은 어떤 설정도 바꾸지 않는다. POST만 바꾸고, 같은 요청을 여러 번 보내도 결과가 같다. 로그에는 사용자 id와 종류만 남기고 이메일은 남기지 않는다. 요청에 속도 제한을 건다.
- `List-Unsubscribe` 헤더의 URL은 POST를 받는 server(API 호스트 `api.heymoa.app`)를 가리킨다. web은 `/v1`을 프록시하지 않고, 비로그인 POST를 받는 선례가 없으며, 서버의 `permitAll` 경로 선례는 API 호스트에만 있다(그래서 이 경로를 `permitAll`에 새로 더해야 한다). 푸터의 사람용 링크는 web의 확인 화면(`/unsubscribe?t=…`)을 가리킨다. 운영 `NEXT_PUBLIC_API_BASE_URL` 값은 레포에 없어 확인하지 못했다(`미확인`).
- 토큰 코덱은 새로 만든다. 기존 `InvitationTokenCodec`은 랜덤 토큰과 해시를 DB에 두는 상태 있는 방식이라 맞지 않고, `OAuthStateCodec`(HMAC-SHA256, 상수 시간 비교)이 가장 가까운 선례이나 키 번호와 무만료가 없다. 서명 키는 용도를 분리한 새 시크릿이며 Secrets Manager 등록, 태스크 정의 수정, 새 태스크 정의 배포가 한 묶음이다. 토큰 해석 실패는 `require`가 아니라 한·영 문구 쌍을 가진 `BaseException` + `AppErrorType`이어야 한다(`IllegalArgumentException`은 500이 된다).
- 구현 결과(APP-1311): 응답 `data`는 `kind`(꺼지는 설정 항목, 자동 종료 안내 링크여도 `MEETING_PAUSED_REMINDER`)·`email`(가린 값, 예 `al***@example.com`)·`unsubscribed`(이미 꺼져 있으면 GET에서 true, POST는 늘 true)다. 오류는 `UNSUBSCRIBE_LINK_INVALID`(400, 서명·키 번호·용도·종류·무효화 번호·없는 사용자를 한 코드로 접는다)와 `UNSUBSCRIBE_RATE_LIMITED`(429, 사용자당 10분 20회) 둘이다. 원클릭은 본문 `List-Unsubscribe=One-Click`(폼)으로 가르고 사건 `via=one_click`, 본문이 없으면 `link`다. 원클릭 주소는 `app.api.base-url`(운영 `https://api.heymoa.app`)이다. 토큰 형식은 `{키 번호}.{base64url payload}.{HMAC}`로 URL에 그대로 실린다. 서명 키(`MAIL_UNSUBSCRIBE_SIGNING_KEY`)는 아직 운영에 등록되지 않았다.
- 구현 결과(APP-1328): GET·POST 응답 `data`에 불리언 `autoEndActive`를 더했다. 자동 종료 실행 DB 플래그(`auto_end_execute`)가 켜져 있고 시험 모드(`meeting-followup.dry-run`)가 아니면 true다. 토큰에는 사용자만 있어 워크스페이스 허용 목록은 보지 않는다. web 확인 화면은 이 값이 true일 때만 「메일을 꺼도 중지된 회의는 일정대로 자동 종료됩니다.」를 보인다.
- 메일 앱의 `mailto:` 항목은 받는 쪽 처리를 따로 만들어야 하므로 넣지 않는다.

## 노트 응답의 자동 종료 정보

노트 응답에는 지금 종료 시각만 있고 종료 사유가 없다. 사유를 알림에만 넣으면 알림을 끈 사람과 정리 이후에 들어온 사람이 설명을 잃으므로 노트가 직접 알려야 한다.

| 노트 상태 | 응답에 더하는 것 |
|---|---|
| 중지됨 | 후속 행이 있고 **자동 종료가 예고된 회의**(`auto_end_announced` 참, 리마인더 마감, 상태 `PENDING`)이면 자동 종료 예정 시각. 없으면(허용 목록 밖, 기능 꺼짐, 요청자를 풀 수 없음, **시험 모드**) 필드를 비운다. 리마인더 메일 본문의 예정 줄도 같은 판정 함수를 쓴다 |
| 종료됨 | 종료 주체(`USER`·`SYSTEM`)와 사유(`PAUSE_TIMEOUT` 등), 자동 종료면 중지한 시각과 영업일 수 |

- 값은 후속 행에서 읽는다. 행이 없는 옛 노트는 필드가 비어 있고 지금과 같다.
- 구현 결과(APP-1317): 노트 응답(`NoteResponse`)에 nullable 객체 `autoEnd`(`scheduledAt`·`endedBy`(`USER`·`SYSTEM`)·`reason`(`PAUSE_TIMEOUT`)·`pausedAt`·`pausedBusinessDays`)와 최상위 `pausedAt`(중지 노트에서만, 목록 항목과 같은 정의)을 더했다. 예정 시각은 예고된 중지 노트에 지금 실행 조건(플래그·시험 모드 아님·허용 목록)이 맞을 때만 있다. 자동 종료된 노트는 `endedBy=SYSTEM` 이고 사람이 종료한 노트는 `autoEnd` 가 null 이다. 노트 상세 조회만 채우고 생성·수정·종료 응답은 `autoEnd` 가 null 이다.
- 구현 결과(APP-1328): 자동 종료된 회의(가장 최근 중지의 후속 행이 `auto_end_status=ENDED`, 노트 응답 `autoEnd.endedBy=SYSTEM`과 같은 판정)에 녹음 시작·재개(`POST /v1/notes/{noteId}/transcription-sessions`)를 요청하면 409 `MEETING_AUTO_ENDED`「회의가 자동으로 종료되어 이어서 녹음할 수 없습니다.」(영문 "This meeting was ended automatically, so recording can't be resumed.")다. 사람이 종료한 회의는 그대로 409 `MEETING_ALREADY_ENDED`다. 실시간 연결의 부착 거절(`MEETING_ENDED`)은 나누지 않았다 — 자동 종료는 열린 세션이 없는 중지 회의만 대상이라 부착 중에 끝나는 경우가 없다.
- 예정 시각은 사용자에게 약속하는 값이다. 기능이 꺼져 있거나 허용 목록 밖이거나 시험 모드이면 보이지 않는다(자동 종료를 끈 채 메일만 켜면 예정일이 거짓이 된다). 시험 모드의 계산은 운영자 로그에만 남는다. 값은 완충으로 **뒤로만** 움직이고, 메일이 말한 시각보다 일찍 종료되지 않는다.

## 경계 조건

- 식별자는 13자 TSID다(`notificationId`, `noteId` 등). 새 종류의 알림에도 같다.
- 시각은 ISO-8601 instant다. 영업일·발송 허용 시간·하루 상한의 날짜 경계는 KST이고 서버가 계산한 실제 날짜·시각을 응답과 메일에 싣는다.
- 오류는 기존 `AppResponse` 봉투를 쓴다. 문구는 서버가 소유하고 `Accept-Language`(ko·en)를 따른다(PRO-66). 이 프로젝트의 새 오류 문구와 새 메일 본문은 한국어만 만든다.
- 확인하지 못한 값: 스트림 수명과 하트비트 주기, `limit` 기본값·상한, 수신거부 토큰의 정확한 구성, server 공개 호스트 이름, access token 수명. 모두 `미확인`이고 spec이 정한다.

## 배포 순서와 정본 반영

```mermaid
flowchart TD
    C["계약 합의(이 문서)"] --> S{"혼합 버전이 호환되는가?"}
    S -->|"서버 선호환"| A["server 배포<br/>새 경로·필드를 더하고 새 종류의 생산은 플래그 뒤에 둔다"]
    A --> B["web 배포<br/>트랙별: 착지·수신거부(A-1), 노트 안내(A-2), 알림 모달·설정(B), 스트림 provider(C)"]
    B --> F["DB 운영 플래그를 켠다<br/>리마인더 · 자동 종료 · 새 알림 종류는 rollout 게이트 뒤"]
    A -->|"web이 아직 옛 버전"| OLD["옛 web은 추가 필드를 무시하고 폴링을 계속한다"]
    B -->|"server를 되돌림"| ROLL["스트림 404·5xx → 재시도를 멈추거나 간격을 늘리고 지금 간격의 폴링으로 돌아간다"]
```

- 서버를 먼저 배포하는 이유: 추가뿐인 변경이라 옛 web이 깨지지 않고, 새 web이 쓸 경로가 먼저 있어야 한다. 새 알림 종류는 호환 reader가 서버 전체에 나가고 새 종류를 그릴 수 있는 web이 배포된 뒤에만 만들고, 스키마 표식이 없는 옛 번들에는 내지 않는다. 서버 배포는 롤링이라 옛·새 인스턴스가 함께 뜨는 시간이 있다.
- 트랙은 A-1 → A-2 → B → C 순서로 독립 출시한다. 각 트랙의 서버 변경은 그 트랙의 web보다 먼저 나가고, 트랙 사이에는 코드 선행이 아니라 켜는 순서만 있다.
- 되돌림: web을 되돌리면 새 경로는 호출되지 않고 옛 web이 폴링으로 돌아간다. server를 되돌리면 새 web은 스트림을 얻지 못해 지금 간격의 폴링으로 돌아가므로 화면이 멈추지 않는다.
- 알림 저장소를 바꾸는 단계의 순서(nullable payload → 새 종류를 읽는 호환 reader → 백필 → 조회 전환 → 새 종류 생산)는 [`migration.md`](migration.md)에 있다.
- [ ] 합의 뒤 갱신할 정본: `contracts/specs/asyncapi-web-server.yml`(`GET /v1/events`), `contracts/server-web.md`(장기 연결 절과 알림 폴링 주기 항목), `contracts/specs/openapi3-server.yml`(생성 미러). 앞의 둘은 사람이 별도 PR로 하고, 마지막은 구현 이슈의 계약 미러 커밋이다.
