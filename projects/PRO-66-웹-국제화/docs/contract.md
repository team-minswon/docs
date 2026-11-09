# 계약 변경 제안 — 언어 설정과 전달

- 갱신: 2026-11-09
- 관련 정본: `contracts/specs/openapi3-server.yml`, `contracts/server-web.md`, `heymoa-web/packages/desktop-contracts/index.d.ts`
- 발행자: `heymoa-server`(언어 설정 API, 오류 문구, 인증 완료 화면), `heymoa-web/apps/desktop`(bridge)
- 소비자: `heymoa-web`(마케팅·제품 면), `heymoa-web/apps/desktop`

필드 이름과 경로는 이 문서의 제안입니다. 스키마의 정본은 구현 이슈가 갱신하는 OpenAPI와 `desktop-contracts`입니다.

## 바뀌는 약속

| 방향 | 경로·이벤트 | 변경 | 호환성 |
|---|---|---|---|
| server → web | `GET /v1/auth/session`의 `user`, `GET /v1/users/me` | `language` 추가. 값은 `"ko"`, `"en"`, `null`(설정 안 함) | 호환. web의 `userSchema`는 strict가 아니어서 구버전 web은 필드를 무시합니다 |
| web → server | `PATCH /v1/users/me` | 새 엔드포인트. 본문 `{ "language": "ko" \| "en" }`. 성공 시 갱신된 사용자 | 추가 |
| web → server | 모든 API 요청 헤더 `Accept-Language` | 서버가 `ko`·`en` 중 먼저 맞는 것으로 `error.message`와 `details[].message`를 씁니다. 맞는 것이 없으면 ko | 호환. 헤더가 없거나 다른 언어면 지금과 같은 한국어 |
| desktop → server | `POST /v1/auth/desktop/start` 본문 | 선택 필드 `language`(`"ko"`·`"en"`) 추가. 서버가 데스크톱 로그인 흐름(`desktop_auth_flows`)에 저장합니다 | 호환. 구버전 앱은 보내지 않고 ko로 그립니다. 서버 Jackson 기본 설정이 모르는 필드를 무시하므로 새 앱이 구버전 서버를 만나도 실패하지 않습니다 |
| server → 브라우저 | 데스크톱 인증 완료 화면(`DesktopAuthCompletionPage`) | 흐름에 저장된 언어로 `<html lang>`, 제목, 설명, 버튼을 그립니다. 성공·실패 모두 | 호환 |
| web → desktop main | `window.heymoaDesktop.reportLanguage(language)` | 새 bridge 함수. web이 화면 언어를 정할 때마다(첫 로드, 변경) 호출 | 추가. web은 함수가 있을 때만 호출합니다 |
| web → desktop main | `window.heymoaDesktop.openSitePage(url)` | 신뢰하는 메인 프레임에서 같은 사이트의 공개 도움말·약관·다운로드 경로만 외부 브라우저로 엽니다. 허용 목록은 desktop `policy.ts`의 `sitePageUrl`이 소유합니다 | 선택 함수. 구버전은 기존 녹음 중 이동 방지 흐름을 유지합니다 |
| desktop main → web | `persist:heymoa` 세션의 `heymoa-lang` 쿠키 | 온보딩을 거쳤으면 최종 선택 언어로 갱신합니다. 온보딩을 건너뛰면 쿠키가 없을 때만 심습니다 | 기존 계정·업그레이드 사용자의 선택을 보존합니다 |
| web → server | Google OAuth 시작 쿼리 `language` | 선택 값 `ko`·`en`을 OAuth state와 묶어 전달합니다. 신규 계정 언어와 기본 워크스페이스 이름에만 적용합니다 | 생략·잘못된 값은 기존 한국어 동작. 기존 계정 언어·이름은 바꾸지 않습니다 |

- `PATCH /v1/users/me`의 잘못된 값은 400 `BAD_REQUEST`입니다. 인증은 다른 `/v1/users/me` 경로와 같습니다.
- 데이터: `users.language` 컬럼(NULL 허용, `ko`·`en`만 허용)과 `desktop_auth_flows.language` 컬럼(NULL 허용). 마이그레이션 파일 이름은 서버 규칙(`harness/rules/data-migration.md`)을 따릅니다.
- `getCapabilities()`의 `bridgeVersion`은 올리지 않습니다. web은 지금도 이 값을 읽지 않고, 함수 존재 여부로 판정하는 편이 구버전에서 더 안전합니다.

## 정상·실패 순서

### 제품 면 언어 결정과 저장

```mermaid
sequenceDiagram
    participant B as 브라우저
    participant W as heymoa-web SSR
    participant S as heymoa-server
    B->>W: GET /w/... (쿠키 heymoa-lang 가 있을 수 있음)
    W->>S: GET /v1/auth/session (Accept-Language: 쿠키 언어)
    alt 로그인, user.language 있음
        S-->>W: user.language = en
        W-->>B: 영어로 SSR
        B->>B: 쿠키를 계정 값으로 맞춤
    else 로그인, user.language = null, 쿠키 있음
        S-->>W: user.language = null
        W-->>B: 쿠키 언어로 SSR
        B->>S: PATCH /v1/users/me { language: 쿠키 언어 }
        alt 실패
            S-->>B: 오류
            B->>B: 다음 로드에서 다시 시도. 화면 언어는 쿠키 그대로
        end
    else 로그인 전
        W-->>B: 쿠키 → ko 로 SSR
    end
```

### 데스크톱 앱 언어

```mermaid
sequenceDiagram
    participant M as desktop main
    participant O as 온보딩 창
    participant W as 메인 웹 창 (heymoa.app)
    participant S as heymoa-server
    M->>M: preferences.json → 기존 웹 언어 쿠키(업그레이드) → OS 언어
    M->>O: 그 언어로 온보딩
    O->>M: 한국어·영어 선택과 저장
    M->>W: 온보딩 선택 또는 없는 쿠키를 앱 언어로 맞추고 loadURL
    M->>S: POST /v1/auth/desktop/start { state, codeChallenge, language }
    S-->>M: authorizeUrl (변경 없음)
    Note over S: 인증 완료 화면을 저장된 language 로 그림
    W->>M: reportLanguage(계정 우선으로 정한 언어)
    M->>M: preferences.json 저장, 트레이·열린 창 문구 갱신
```

- `reportLanguage`는 `ko`·`en`이 아닌 값이나 신뢰하지 않는 프레임을 거절합니다. 마케팅·제품·메일 화면의 공용 AppShell이 선택 함수의 존재를 확인하고 전달합니다.
- 로그아웃은 `preferences.json`과 쿠키를 지우지 않습니다. 로그아웃 뒤에도 고른 언어가 남습니다.
- 데스크톱 로그인은 앱 언어를, 외부 연동은 계정 언어를 인증 흐름에 저장합니다. 서버 내부 Google 리다이렉트만 `language`를 더하고 앱이 받는 `authorizeUrl`은 기존 `ticket` 형식을 유지합니다.

### 서버가 만드는 이름과 회의록 메일

- 신규 기본 워크스페이스는 신규 가입 언어가 en이면 `{name}'s workspace`, 그 밖은 기존 한국어 이름을 씁니다. 기존 이름과 사용자 작성 제목·본문은 번역하지 않습니다.
- 회의록 공유 메일은 받는 사람의 계정 언어 → 보낸 사람 언어 → ko 순서로 제목·본문·PDF 첨부 파일명을 정합니다. PDF 내용은 같은 사용자 회의록을 보존합니다.
- 웹의 메일 창은 화면 언어로 예시를 보여 주고 실제 메일이 받는 사람 설정을 따른다고 안내합니다. 실제 발송 결과나 언어를 미리 확정한 표시가 아닙니다.

## 경계 조건

- 계정 값이 쿠키보다 우선합니다. 쿠키는 계정 값이 없을 때와 로그인 전에만 화면 언어를 정합니다.
- 계정 옮김(`PATCH`)은 `user.language == null`이고 쿠키가 있을 때만 합니다. 이미 값이 있는 계정을 로그인 전 선택으로 덮어쓰지 않습니다.
- `PATCH`는 같은 값을 다시 보내도 결과가 같습니다(멱등).
- 서버는 `Accept-Language`의 지역 꼬리(`en-US`)를 언어로만 봅니다.
- 오류 문구는 요청마다 정해집니다. 서버가 계정 설정으로 오류 언어를 바꾸지 않습니다.
- 회의 창·캡처 화면처럼 main이 여는 다른 창은 main의 현재 언어를 읽어 그립니다. 웹 쿠키를 읽지 않습니다(별도 세션).

## 배포 순서와 정본 반영

```mermaid
flowchart TD
    S1["server: users.language · PATCH · session 필드 · desktop start language · 완료 화면 (I05)"] --> W1["web 제품 면: 계정 연동 · Accept-Language (I07)"]
    S2["server: 언어별 오류 문구 (I06)"] -.->|"독립. 먼저 나가도 헤더가 없으면 ko"| W1
    S1 --> D1["desktop: reportLanguage · start language · 앱 문구 (I09)"]
    W1 --> D1
```

- 발행자 선배포: 서버의 추가는 모두 선택 필드·새 경로라 구버전 web·앱이 영향을 받지 않습니다.
- web은 서버 뒤에 배포합니다. web이 먼저 나가면 `PATCH`가 404가 되어 계정 저장만 실패하고, 화면 언어는 쿠키로 동작합니다.
- 데스크톱 새 버전은 web의 `reportLanguage` 호출이 배포된 뒤 내보냅니다. 순서가 바뀌어도 앱은 OS·저장 언어로 동작합니다.
- 되돌림: web을 되돌리면 언어 저장이 멈출 뿐 서버 컬럼은 남아도 됩니다. 서버를 되돌릴 때는 새 web이 `PATCH` 실패를 조용히 넘기므로 web을 먼저 되돌리지 않아도 됩니다.
- [ ] I05: `contracts/specs/openapi3-server.yml`에 `language` 필드, `PATCH /v1/users/me`, desktop start `language`를 반영하고 web에서 orval로 타입을 다시 만듭니다.
- [ ] I06: `contracts/server-web.md`의 오류 봉투 설명에 "`message`는 `Accept-Language`(ko·en, 기본 ko)를 따른다"를 더합니다.
- [ ] I09: `packages/desktop-contracts/index.d.ts`에 `reportLanguage`를 더합니다.
