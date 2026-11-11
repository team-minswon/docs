# 대시보드 문구의 언어 파일 이관과 영어판

> 제품 면(대시보드·설정·초대·외부 에이전트 동의) 문구가 컴포넌트 안의 한국어 문자열에서 `messages/<ko|en>/<이름공간>.json`으로 옮겨지고, 영어를 고른 사용자가 대시보드 전체를 영어로 본다. 옮기는 김에 한국어 원문을 프로젝트 문구 기준으로 다시 쓴다.

- 이슈: [APP-1286](https://linear.app/minswon/issue/APP-1286) — 선행 [APP-1285](https://linear.app/minswon/issue/APP-1285)(제품 면 언어 결정), [APP-1284](https://linear.app/minswon/issue/APP-1284)(서버 오류 문구)
- 프로젝트: [PRO-66 웹 국제화](../../prd.md)
- 영향받는 서비스: heymoa-web
- 계약 변경: 없음
- 근거 계약·ADR: `contracts/specs/openapi3-server.yml`의 오류 봉투(`error.code`·`error.message`) — 서버가 `Accept-Language`에 맞는 `error.message`를 보낸다(프로젝트 문서 `docs/architecture.md` 7절). 이 설계는 그 문구를 다시 만들지 않는다
- 읽은 문서: docs `origin/docs/pro-66/specs @ 0d2b2804`, `origin/main @ 455639d6`(PRD·`docs/architecture.md`·`docs/issues/PRO-66-I08-dashboard-en.md`), APP-1285 spec `origin/docs/app-1285/product-language @ 3329ebb5`
- 보조 문서: [`docs/glossary.md`](docs/glossary.md) — 제품 용어집

## 문제

APP-1285로 제품 면은 계정·쿠키·브라우저 언어 순서로 `ko`·`en` 중 하나를 고르고 `<html lang>`과 next-intl Provider에 그 값을 싣는다. 그러나 화면 문구 대부분은 아직 컴포넌트 안의 한국어 리터럴이라, 영어를 골라도 셸 일부와 채팅 일부(`common.agentChat`)만 영어로 바뀐다.

규모(APP-1286 브랜치 시작점 `30f376ba`, 주석 줄을 뺀 줄 단위 grep 근사, 시험·목 제외):

| 자리 | 한글이 든 줄 |
|---|---|
| `components/notes/**`(전사·검토·회의록 포함) | 약 850 |
| `components/settings/**` | 약 430 |
| `components/workspace/**` | 약 250 |
| `components/heymoa/**`(랜딩 제외분 포함, 근사) | 약 170 |
| 채팅·프로젝트·알림·할 일·에이전트 연결·녹음 | 각 30~100 |
| `lib/**`의 화면 문구(목 제외: 날짜 문장, web 자체 오류, 녹음 오류 코드 번역) | 약 250 |

web이 스스로 고르는 오류 문구가 React 밖 모듈에 있다. `lib/api/fetcher.ts`의 상태 코드별 fallback(429·5xx·시간 초과), `lib/query/query-client.ts`의 mutation 토스트 fallback, `lib/api/error-message.ts`의 `CONFLICT_MESSAGE`·`CONFIRMED_MESSAGE`, `lib/transcription/recording-messages.ts`의 STOMP 오류 코드 번역이다. 이 모듈들은 `useTranslations`를 부를 수 없다.

날짜를 한국어 낱말과 함께 문장으로 조립하는 순수 함수가 여섯 곳 있다(`lib/notification/notification-list.ts`의 `dayLabel`, `lib/workspace/note-groups.ts`, `lib/notes/minutes/model.ts`, `lib/notes/note-header-meta.ts`, `lib/notes/copy-markdown.ts`, `lib/projects/agenda-map.ts`). APP-1285는 locale만 먼저 바꾸면 「October 14(수)」처럼 한 문자열에 두 언어가 섞이므로 이 함수들을 이 이슈로 넘겼다(APP-1285 ③ 댓글).

컴포넌트 시험 대부분은 Provider 없이 그린다. `useDisplayLocale`만 `vitest.setup.ts`에서 목해 두었다. 문구를 `useTranslations`로 바꾸면 그 시험들이 Provider 없음 오류로 깨진다.

한국어 원문의 어조가 한 화면 안에서 섞인 곳이 있다(채팅 빈 상태 「아직 대화가 없어요」 옆의 합니다체 오류 문구 등). 프로젝트 문서의 「문구 기준」은 제품 면 평서문을 합니다체로, 요청·질문은 해요체를 허용하고, 가운뎃점 나열과 한두 줄 글머리표는 문장으로 바꾸라고 정했다.

사용 가이드 영어판(`content/help/en/**`)은 대시보드가 한국어인 동안 화면 이름을 영어로 옮겨 적었고, 허브에 「앱은 아직 한국어」 안내(`help.hub.uiNote`)를 두었다. 영어 대시보드가 나오면 이 안내와 본문 속 화면 이름을 실제 화면에 맞춰야 한다.

## 설계

### 이름공간

제품 면 문구를 기능 모듈 단위 이름공간으로 나눈다. 목록의 정본은 `i18n/messages.ts`의 두 표이고, 이름공간을 더할 때마다 한국어·영어 표와 `i18n/messages.test.ts`의 `REQUIRED_EN`에 같이 더한다. 이 이슈가 끝나면 제품 면 이름공간 전부가 `REQUIRED_EN`에 있다.

| 이름공간 | 자리 |
|---|---|
| `shell` | 워크스페이스 사이드바·상단바·공용 셸, `components/layout`의 제품 쪽 |
| `settings` | `components/settings/**`, `app/(product)/settings/**` |
| `workspace` | 노트 목록·프로젝트·초대·워크스페이스 전환(`components/workspace/**`, `components/projects/**`, `app/(product)/invite`) |
| `notes` | 회의 노트 상세(`components/notes/**`). 하위 화면별 키 묶음(`timeline`·`transcript`·`summary`·`review`·`minutes`·`details`·`speakers`…)으로 나눈다 |
| `chat` | 채팅. 지금 `common.agentChat`에 있는 문구를 이리 옮긴다 |
| `tasks` | 할 일 |
| `notification` | 알림 |
| `agents` | 에이전트 연결·외부 에이전트 동의(`components/agent-connections/**`, `app/(product)/oauth/**`) |
| `recording` | 녹음·전사 독, 녹음 오류 코드 번역 |
| `errors` | web 자체 오류와 토스트 fallback(React 밖 모듈이 읽는다) |
| `dates` | 날짜 문장 조립에 쓰는 낱말(「오늘」「어제」「참석자 N명」 등) |

이름공간 경계는 구현 중 파일 배치에 맞춰 옮길 수 있다. 옮기면 plan에 적는다.

제품 루트의 Provider가 받는 목록은 `components/layout/app-shell.tsx`의 `clientNamespaces` 기본값이다. 제품 이름공간을 여기에 더하고, 마케팅 루트(`app/[lang]/layout.tsx`)는 지금처럼 자기 목록만 보낸다. 마케팅 페이지가 대시보드 문구를 내려받지 않는다는 프로젝트 문서 3절의 불변식을 지킨다.

### React 밖 모듈의 문구

`errors` 이름공간 JSON을 두 언어 모두 직접 import하고, 현재 화면 언어는 `lib/i18n/document-locale.ts`가 이미 읽는 `<html lang>`으로 고른다. `fetcher.ts`·`query-client.ts`·`error-message.ts`·`recording-messages.ts`는 이 한 함수로 문구를 얻는다. 화면 언어는 바뀌면 전체 새로고침하므로(APP-1285) 모듈이 언어 변경을 구독할 필요가 없다. SSR에서는 `document`가 없으므로 이 함수가 ko를 돌려준다. 이 문구들은 브라우저에서만 쓰인다.

`errors` 이름공간은 Provider로도 내려 보내서, 같은 문구를 컴포넌트가 `useTranslations("errors")`로 읽을 수 있게 한다. 문구의 정본은 JSON 한 벌이다.

서버가 보낸 `error.message`가 있으면 그것을 먼저 쓰는 현재 정책(`errorMessageOf`)은 바꾸지 않는다. 이 설계가 옮기는 것은 서버 문구가 없을 때의 fallback과 web이 코드로 고르는 문구뿐이다.

### 날짜 문장 함수

여섯 함수는 locale과 번역 함수를 인자로 받는다. 호출하는 컴포넌트가 `useDisplayLocale()`과 번역 함수를 넘긴다. 날짜만 다루는 함수는 `dates` 이름공간의 함수(`DatesT`)를, Markdown 복사본·회의록 PDF를 만드는 함수는 이름공간 없는 번역 함수(`DocLanguage`, heymoa-web `lib/i18n/translator.ts`)를 받는다. 복사본과 PDF가 화면과 같은 `notes.*` 키를 읽어야 화면과 문서의 문구가 갈라지지 않는다. 함수는 계속 순수하고, 시험은 두 인자를 넘겨 ko·en 결과를 각각 본다. 「10월 14일(수)」처럼 날짜와 낱말이 한 덩어리인 형식은 ICU 메시지의 자리표시자(`{date}`)로 두어, 영어에서 어순이 달라도 되게 한다.

`copy-markdown.ts`(회의록 Markdown 복사)는 화면 언어로 만든다. 받은 사람이 다른 언어를 쓰더라도 복사한 사람이 보던 화면과 같은 문서가 나오는 편이 덜 놀랍다.

### 시험

`vitest.setup.ts`에서 `@testing-library/react`의 `render`·`renderHook`이 기본 wrapper로 한국어 Provider(`messagesFor("ko")`, `Asia/Seoul`)를 쓰게 한다. 호출부가 자기 `wrapper`를 넘기면 그 wrapper를 Provider 안에 둔다. 이러면 수백 개 컴포넌트 시험을 고치지 않고 문구를 옮길 수 있고, 시험이 보는 한국어는 언어 파일의 한국어다. 영어를 보는 시험은 지금처럼 `components/help/test-intl.tsx`의 `intlWrapper("en")`을 쓴다.

한국어를 윤문하면 그 문장을 찾는 시험의 기대값도 같이 바꾼다. 시험이 문구를 문자열 리터럴로 들고 있는 자리는 가능하면 언어 파일 값을 읽게 바꾸지 않는다. 시험은 사용자가 보는 글을 그대로 확인하는 편이 회귀를 잡는다.

### 문구 기준과 용어

한국어는 프로젝트 문서 `docs/architecture.md`의 「문구 기준」을 따른다. 영어는 같은 원칙(한 화면 한 어조, 나열 대신 문장)에 더해 다음을 따른다.

- 버튼·메뉴는 Sentence case 동사구(「Finish review」「Set due date」)
- 제목은 Sentence case 명사구, 끝에 마침표를 찍지 않는다
- 오류는 무엇이 안 됐는지 한 문장, 다음 행동이 있으면 한 문장 더
- 상투어(seamlessly·leverage·empower·effortlessly)와 문장 속 em dash 남용을 쓰지 않는다

용어는 [`docs/glossary.md`](docs/glossary.md)가 정본이다. 영어 표기는 다른 서비스(Otter·Fireflies·Zoom·Notion·Slack·Linear 등)가 실제 화면에서 같은 개념에 쓰는 관용 표기를 먼저 따르고, 관용 표기가 없는 고유 개념만 미국 영어 사용자에게 자연스럽게 옮긴다(2026-11-04 사용자 결정). 그래서 바뀐 표기는 사용 가이드 영어판·랜딩·약관 영어판에도 함께 맞춘다. 코드 쪽에 용어집 사본을 두지 않는다. 언어 파일이 용어집을 따르는지는 모듈별 평가(아래)가 본다.

### 모듈별 진행과 평가

모듈 하나를 이 순서로 끝낸다. 문구 이관 → 한국어 윤문 → 영어판 → 문구 평가 → 1440·1024 렌더 확인 → 코드 리뷰 → 커밋. 순서는 공용 셸, 설정, 워크스페이스, 회의 노트(하위 화면별), 채팅, 할 일, 알림, 에이전트 연결, 녹음·전사, web 자체 오류, 날짜 문장 함수다.

문구 평가는 codex(읽기 전용)에게 그 모듈의 ko·en 언어 파일과 용어집을 주고 네 축을 1~5로 매기게 한다. slop(영어 상투어·과한 em dash, 한국어 번역투·피동·가운뎃점 나열), 용어(용어집 일치), 적합도(버튼·제목·오류·빈 상태에 맞는 길이와 어조), 일관성(한 화면 한 어조, ko·en 같은 뜻)이다. 점수표와 지적은 heymoa-web `docs/issues/APP-1286-dashboard-en/review/<이름공간>.md`에 남긴다. 지적을 반영해 다시 평가하고, 남긴 지적은 이유를 적는다.

### 사용 가이드

`content/help/**` 한국어 본문은 해요체를 유지하며 문구 기준(나열 대신 문장, 번역투 제거)으로 다시 쓴다. 영어 본문(`content/help/en/**`)은 화면 이름을 실제 영어 대시보드의 문구와 맞추고, `help.hub.uiNote` 안내를 지운다. 이미지와 영상은 한국어 화면 그대로 둔다(프로젝트 문서 10절).

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| 이름공간 하나(`dashboard`)에 제품 문구 전부 | 파일이 수천 줄이 되어 모듈별 평가·리뷰 단위와 맞지 않는다. 클라이언트로 보내는 양은 제품 루트에서 어차피 전부라 이점이 없다 |
| 파일(컴포넌트)마다 이름공간 | 200개 가까운 이름공간이 `messages.ts` 두 표와 `REQUIRED_EN`에 늘어선다. 같은 문구(「취소」「삭제」)가 파일마다 중복된다 |
| React 밖 모듈이 문구 대신 키를 던지고 표시하는 쪽이 번역 | 토스트는 `MutationCache.onError` 한 곳에서 뜨고 `fetcher`의 오류는 여러 호출부가 `Error.message`로 읽는다. 키를 던지면 모든 소비자가 번역을 알아야 한다. 화면 언어가 문서 수명 동안 바뀌지 않으므로 생성 시점에 번역해도 틀리지 않는다 |
| React 밖 모듈이 `messagesFor()`를 import | `i18n/messages.ts`는 랜딩·가이드·약관 이름공간까지 모두 import해 fetcher를 쓰는 모든 번들에 실린다. `errors` JSON 두 벌만 직접 import한다 |
| 날짜 문장 함수를 컴포넌트 안으로 옮김 | 순수 함수 시험(경계 날짜·서울 기준)이 컴포넌트 시험으로 바뀌어 느려지고, 같은 함수를 쓰는 여러 화면이 각자 조립한다 |
| 시험마다 `wrapper: intlWrapper()`를 붙임 | 수백 개 시험 파일을 문구와 무관하게 고친다. 기본 wrapper 한 곳이 같은 효과를 낸다 |
| 시험의 기대 문구를 언어 파일 값으로 바꿈 | 언어 파일이 틀려도 시험이 따라 틀려 회귀를 못 잡는다 |
| 회의록 Markdown 복사를 늘 한국어로 | 영어 화면에서 복사한 문서가 한국어로 나와 사용자가 이상하게 여긴다 |
| 사용 가이드 영어판 표기를 그대로 따름 | 처음 추천안이었다. 고칠 곳은 적지만, 가이드 표기 일부(glossary·speaker separation·Usage history)가 영어권 사용자가 다른 도구에서 익힌 말과 달랐다. 관용 표기 기준으로 바꾸고 가이드를 같이 고쳤다 |

## 범위 밖

- AI가 만든 결과물(전사·요약·답변)의 언어. heymoa-ai의 몫이고 APP-1298·1299가 정했다
- 목 데이터(`lib/mocks/**`)와 목 전용 화면(`components/mocks/**`, `app/(product)/mock-*`)의 문구. 화면 문구가 아니라 가이드 캡처와 개발용이다
- 화면 구성 변경. 영어가 넘치면 문구를 줄이는 것이 먼저이고, 레이아웃은 넘침을 막는 데 필요한 만큼만 고친다
- MCP 도구가 외부 에이전트에 보내는 문구, 이메일, Slack 알림(프로젝트 문서 7절)
- 데스크톱 앱(APP-1287)
- 서버 오류 문구 자체(APP-1284)

## 실패와 되돌리기

| 실패 | 감지 | 복구 |
|---|---|---|
| 영어 키 누락 | `REQUIRED_EN` 시험이 `pnpm test:run`에서 실패한다. 실행 중에는 한국어 원문이 보인다(`overlay`) | 키를 채운다 |
| 컴포넌트가 없는 키를 읽음 | next-intl이 키 경로를 보이고 개발 콘솔에 경고한다. 한국어 JSON에서 키 타입을 만들어 `pnpm typecheck`가 잡는다 | 키를 더한다 |
| 윤문이 뜻을 바꿈 | 모듈별 평가의 일관성 축, 사용자 검토 | 그 줄만 되돌린다 |
| 영어가 넘쳐 레이아웃이 깨짐 | 모듈별 1440·1024 렌더 확인(`getBoundingClientRect` 비교), 이후 사용자 화면 | 문구를 줄이고, 안 되면 `truncate`·줄바꿈 허용 |
| 기본 wrapper가 자기 Provider를 둔 시험과 겹침 | 그 시험이 영어 기대값에서 실패한다(안쪽 Provider가 이기므로 실제로는 안쪽 값이 보인다) | 그 시험이 기본 wrapper를 끄게 한다 |
| 제품 이름공간이 마케팅 번들로 샘 | 마케팅 루트가 `clientNamespaces`를 명시하므로 구조상 일어나지 않는다. `app/[lang]/layout` 시험이 목록을 고정한다 | 목록을 고친다 |

데이터를 바꾸지 않는다. 모든 변경은 web 배포 하나로 되돌릴 수 있다. 모듈마다 커밋을 나누므로 특정 모듈만 되돌릴 수도 있다.

## 정한 것 (2026-11-05 사용자 검토)

열린 질문으로 두었던 것은 아래처럼 정했다. 항목별 근거와 되돌리는 법은 heymoa-web `docs/issues/APP-1286-dashboard-en/review/decisions.md`에 있다.

- **용어집**: 확정했다(`docs/glossary.md`). 「회의 노트」「회의록」은 영어에서 meeting notes 하나로 모으고 한국어는 그대로 둔다. 임시 참여자는 guest participant, 할 일은 회의 요약 안에서도 Tasks다
- **이름공간 경계**: 위 표대로 했다. 공용 소품·회의 상태·할 일 상태는 `common`에 두었다
- **회의록 Markdown 복사의 언어**: 화면 언어로 만든다. 회의록 PDF도 같다
- **한국어 윤문의 폭**: 문구 기준에 걸리는 문장만 고쳤다
- **서버 영어 오류 문구**: dev 배포 뒤 확인한다. web이 정할 것은 남지 않았다
- **서버가 한국어로 고정한 값**: 메일 본문과 메일 수신거부 화면은 한국어로 두고 server 후속 [APP-1509](https://linear.app/minswon/issue/APP-1509)로 넘겼다. 계정 탈퇴 확인 값은 web이 영어 입력을 확인한 뒤 계약 값 「회원 탈퇴」를 보내고, 계약 정리는 [APP-1508](https://linear.app/minswon/issue/APP-1508)이다

## 성공 기준

- [ ] `i18n/messages.ts`의 제품 이름공간이 전부 `REQUIRED_EN`에 있고 `pnpm test:run`이 통과한다
- [ ] 영어 계정으로 회의록 목록·상세(타임라인·전사·요약·검토·회의록·정보)·할 일·채팅·알림·설정 전체·초대·에이전트 동의를 열었을 때, e2e 화면 검사에서 사용자 데이터·AI 결과물·목 데이터를 뺀 한글 UI 문구가 없다
- [ ] 영어 화면에서 web 자체 오류(429·5xx·시간 초과·판 충돌·녹음 오류)와 mutation 토스트 fallback이 영어로 보인다
- [ ] 영어 화면의 날짜 문장(알림의 「오늘」, 노트 목록 묶음, 회의 머리의 참석자 수)에 한국어 낱말이 섞이지 않는다
- [ ] 모듈마다 heymoa-web `docs/issues/APP-1286-dashboard-en/review/<이름공간>.md`에 평가 점수표가 있고, 남긴 지적에 이유가 있다
- [ ] 1440px·1024px에서 영어 문구가 넘치거나 겹치지 않는다(모듈별 렌더 확인)
- [ ] 사용 가이드 영어판에 `hub.uiNote`가 없고, 본문의 **[화면 이름]**이 영어 대시보드 문구와 같다
- [ ] `pnpm test:run && pnpm lint && pnpm typecheck && pnpm build && pnpm test:e2e`가 통과한다

---

## Linear 원문 보존 (2026-11-11)

갱신: 2026-11-11

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1286/대시보드-문구-영어판과-문구-정리)

삭제 전 조회한 기록이다. 원문의 완료 주장·수치·설계가 현재에도 유효한지는 미확인이다. 서식과 사용자 정의 태그를 그대로 유지하기 위해 원문을 코드 블록에 보존했다. 첨부는 링크와 메타데이터만 보존하며 파일 자체는 내려받지 않았다.

### Linear 이슈 본문 원문

```markdown
## 배경

제품 면 컴포넌트(랜딩 제외 `components/**`)에 한글이 든 줄이 약 2,000줄, 195개 파일에 있습니다. 평서문은 합니다체가 다수(약 419 : 184)지만 한 화면 안에서 섞인 곳이 있습니다. web이 코드로 자체 문구를 고르는 오류(`CONFLICT_MESSAGE`, 녹음·초대 오류, STOMP 오류 코드)도 한국어입니다. 이 이슈가 끝나면 영어를 고른 사용자가 대시보드 전체를 영어로 봅니다.

## 하는 것

- [ ] 회의록, 할 일, 채팅, 검토, 설정, 초대, 외부 에이전트 동의(`oauth/**`) 화면 문구를 언어 파일로 옮기면서 한국어 원문을 문구 기준으로 정리합니다
- [ ] web이 코드로 고르는 오류 문구와 fallback 문구를 언어 파일로 옮깁니다
- [ ] 제품 면 이름공간 전부를 영어 키 완전성 테스트 대상에 더합니다

## 안 하는 것

* AI가 만든 회의 결과물(전사·요약·답변)의 언어: `heymoa-ai`의 몫
* 목 데이터(`lib/mocks`)의 문구. 가이드 캡처용이며 화면 문구가 아닙니다
* 화면 구성 변경

## 완료 기준

- [ ] 영어 계정으로 대시보드 주요 화면(회의록 목록·상세·검토, 할 일, 채팅, 설정 전체, 초대, 에이전트 동의)을 열었을 때 화면 검사에서 한국어 UI 문구가 남지 않습니다(사용자 데이터·AI 결과물 제외)
- [ ] 영어 화면에서 서버 오류(I06 배포 뒤)와 web 자체 오류가 영어로 보입니다
- [ ] 한 화면 안 해요체·합니다체 평서문 혼용이 없습니다(바뀐 문장 목록을 PR에 첨부)
- [ ] 1440px·1024px에서 영어 문구가 넘치거나 겹치지 않습니다
- [ ] `pnpm verify`, `pnpm test:run`, `pnpm test:e2e`가 통과합니다

## 위험과 열린 질문

* 파일 수가 많아 PR이 큽니다. PR 수를 줄이기 위해 한 이슈로 두었고, 구현 중 너무 크면 화면 묶음별 커밋으로 나눠 검토합니다

---

* 선행: <issue id="9840eae5-b7c7-46aa-8985-b6672fc1db4c" label="APP-1285" href="https://linear.app/minswon/issue/APP-1285/제품-면-언어-결정과-계정-언어-연동" />, <issue id="11e8bd66-4453-43fd-bcde-c0e67b7efecc" label="APP-1284" href="https://linear.app/minswon/issue/APP-1284/요청-언어에-맞춘-api-오류-문구" />(I06 선행은 구현 순서가 아니라 완료 확인 — 영어 서버 오류 — 때문입니다)
* 후속: 없음(영어판 검색 공개는 이슈가 아니라 운영 환경 변수 전환, `rollout.md`)
* 우선순위: 3 Medium — 초안·PRD에 이슈별 긴급도 근거가 없어 기본값으로 둡니다
* PRD: docs `projects/PRO-66-웹-국제화/prd.md`
* 프로젝트 문서: docs `projects/PRO-66-웹-국제화/docs/architecture.md`(3·7절, 문구 기준)

Source: PRO-66-I08 · docs `projects/PRO-66-웹-국제화/docs/issues/PRO-66-I08-dashboard-en.md` @ `16c09a6d`
```

### Linear 댓글 원문

#### 댓글 3cdf07b2-8bff-4025-b3e3-5fd455265d9f

```json
{
  "id": "3cdf07b2-8bff-4025-b3e3-5fd455265d9f",
  "attachments": [],
  "createdAt": "2026-11-06T18:39:21.906Z",
  "updatedAt": "2026-11-06T18:39:21.781Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "3977c146-6f60-4340-89c5-9d1331c41711",
    "name": "이민형"
  },
  "onBehalfOf": null
}
```

```markdown
완료했습니다. 2026-11-07에 운영까지 나갔습니다.

머지
- web: `c5724f4c` [APP-1286] 대시보드 문구 영어판과 문구 정리 → `pro-66/웹-국제화` → `dev` → `main`(`1b67f3ba`, Vercel 운영 배포 성공)
- docs: [#320](https://github.com/team-minswon/docs/pull/320) (`c8ab309`). spec과 제품 용어집 `docs/glossary.md`가 들어갔습니다

**된 것**
- 회의록·할 일·채팅·검토·설정·초대·에이전트 동의 화면의 문구를 언어 파일로 옮겼고 영어판을 만들었습니다. web이 직접 고르는 오류 문구와 fallback 문구도 함께 옮겼습니다
- 날짜에 한국어 낱말을 붙이던 순수 함수(알림 날짜 묶음, 회의록·복사본 등)는 번역 인자를 받습니다. APP-1285에서 넘겨받은 부분입니다
- 제품 면 이름공간 전부를 영어 키 완전성 테스트 대상에 넣었습니다. 영어 계정 화면에 한국어 UI 문구가 남는지는 e2e(`e2e/dashboard-en.spec.ts`, mock)로 확인합니다
- 1440px·1024px 영어 화면을 캡처해 넘침과 겹침을 확인했습니다. 전체 게이트도 통과했습니다

**안 된 것**
- 서버가 한국어로 고정해 내려주는 값은 web에서 바꿀 수 없습니다. APP-1508과 APP-1509로 넘겼습니다(APP-1509는 이번에 서버 배포됨)
- AI가 만든 결과물(전사·요약·답변)의 언어는 이 이슈 범위가 아닙니다
- 운영에서 실제 영어 계정으로 전체 화면을 사람이 다시 훑어보지는 않았습니다. mock 기준으로만 확인했습니다

**설계와 달라진 것**
- 복사본·회의록 함수의 번역 인자를 `DocLanguage`로 받게 했습니다
- 영어 표기 기준을 가이드에 쓰던 표기에서 다른 서비스가 흔히 쓰는 표기로 바꿨습니다
- 두 가지 모두 spec에 반영했습니다(#320)
```

#### 댓글 b7522fdb-0865-461d-9022-658756cf0f2c

```json
{
  "id": "b7522fdb-0865-461d-9022-658756cf0f2c",
  "attachments": [],
  "createdAt": "2026-11-04T18:32:04.974Z",
  "updatedAt": "2026-11-04T18:32:04.633Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "3977c146-6f60-4340-89c5-9d1331c41711",
    "name": "이민형"
  },
  "onBehalfOf": null
}
```

```markdown
구현과 마지막 관문을 마쳤고, 머지 전에 사용자 검토를 위해 멈춥니다. 머지와 Done은 하지 않았습니다.

브랜치: `feature/app-1286/dashboard-en` @ `6a5a4334` (APP-1285 위에 쌓음). docs: `docs/app-1286/dashboard-en` @ `3d98800d`

**된 것**
- 제품 면 문구를 이름공간 13개(`shell`·`settings`·`workspace`·`notes`·`chat`·`tasks`·`notification`·`agents`·`recording`·`errors`·`dates` 외 `common` 공용 묶음)로 옮기고, 한국어를 문구 기준으로 다듬고 영어판을 만들었습니다. 모두 영어 완전성 시험 대상입니다
- 영어 용어는 다른 서비스의 관용 표기를 우선했습니다(사용자 결정). 랜딩 영어 문구도 같이 맞췄습니다
- 날짜 문장, Markdown 복사본, 회의록 PDF, 탭 제목, 약관·다운로드·가이드 링크가 화면 언어를 따릅니다
- 사용 가이드 한국어 윤문, 영어판 화면 이름 맞춤, 「앱은 아직 한국어」 안내 제거
- 영어 계정으로 주요 화면을 열어 남은 한글을 찾는 e2e(`e2e/dashboard-en.spec.ts`)
- 게이트: test:run 3,507 통과, lint·typecheck·build 통과, e2e는 304개 중 실패 7건을 다시 돌려 5건은 부하로 판정했고 2건은 기대 문구를 고쳐 통과했습니다. codex 전체 리뷰는 차단 결함 0건입니다
- 모듈별 문구 평가 평균은 3.8~4.8이고, 기록은 web `docs/issues/APP-1286-dashboard-en/review/`에 있습니다

**안 된 것**
- 공유 메일 본문·메일 수신거부 화면은 서버 메일이 한국어뿐이라 한국어로 두었습니다(server 후속 필요)
- 데스크톱 앱 문구(APP-1287), 약관 영어판의 옛 용어
- 서버 영어 오류 문구는 dev 배포 뒤 확인이 필요합니다

**확인 부탁드릴 것**
web `docs/issues/APP-1286-dashboard-en/review/decisions.md`의 「사용자 확인 필요」 항목(D6·D12·D15·D19·D20·D22·D23·D26)과 docs 용어집입니다.
```

#### 댓글 feda0a22-ab37-4805-bb57-3835d8af087d

```json
{
  "id": "feda0a22-ab37-4805-bb57-3835d8af087d",
  "attachments": [],
  "createdAt": "2026-11-04T17:17:03.045Z",
  "updatedAt": "2026-11-04T17:17:03.021Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "3977c146-6f60-4340-89c5-9d1331c41711",
    "name": "이민형"
  },
  "onBehalfOf": null
}
```

```markdown
spec과 다르게 간 곳이 있습니다(③).

- **복사본·회의록 함수의 번역 인자**: spec은 날짜 문장 함수가 `useTranslations("dates")`를 받는다고 적었습니다. 실제로는 이름공간 없는 번역 함수(`DocLanguage`, `lib/i18n/translator.ts`)를 받습니다. Markdown 복사본과 회의록 PDF가 화면과 같은 `notes.*` 키를 읽어야 화면과 문서가 갈라지지 않기 때문입니다. 날짜만 다루는 함수는 그대로 `dates`만 받습니다
- **영어 용어 기준**: 사용자가 「다른 서비스의 관용 표기가 있으면 그것, 없으면 미국 영어로 자연스럽게」로 정했습니다. spec의 「가이드 영어판 표기를 따른다」를 이것으로 바꾸고 용어집을 다시 썼습니다(docs `1d52e647`). 랜딩 영어 문구도 같이 맞췄습니다
- **plan 2·12단계**: 2단계 뼈대 커밋에서 fetcher·토스트 fallback 문구를 바로 옮겼고, 12단계는 남은 문구와 평가만 했습니다

모듈 이관은 13단계까지 끝났고, 다음은 영어 화면 검사 e2e와 사용 가이드입니다. 결정 목록은 web `docs/issues/APP-1286-dashboard-en/review/decisions.md`(D1~D24)에 있습니다.
```

#### 댓글 b46560ab-d5a7-4858-81d2-adbffb538c20

```json
{
  "id": "b46560ab-d5a7-4858-81d2-adbffb538c20",
  "attachments": [],
  "createdAt": "2026-11-04T11:21:19.888Z",
  "updatedAt": "2026-11-04T11:21:19.823Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "3977c146-6f60-4340-89c5-9d1331c41711",
    "name": "이민형"
  },
  "onBehalfOf": null
}
```

```markdown
설계를 정했습니다. spec: docs 브랜치 `docs/app-1286/dashboard-en` @ `e455d14e` (`projects/PRO-66-웹-국제화/spec/APP-1286/spec.md`), 제품 용어집은 같은 폴더의 `docs/glossary.md`입니다.

사용자가 자리에 없어 추천안으로 정했습니다. 확인할 항목은 spec의 「열린 질문」과 web `docs/issues/APP-1286-dashboard-en/review/decisions.md`에 모았습니다.

**정한 것**
- 이름공간은 기능 모듈 단위입니다(`shell`·`settings`·`workspace`·`notes`·`chat`·`tasks`·`notification`·`agents`·`recording`·`errors`·`dates`). 끝나면 전부 영어 완전성 시험 대상입니다
- React 밖 모듈(`fetcher`·토스트 fallback·녹음 오류)은 `errors` 언어 파일을 직접 읽고 `<html lang>`으로 언어를 고릅니다. 서버 문구를 먼저 쓰는 정책은 그대로입니다
- 날짜 문장 함수는 locale과 번역 함수를 인자로 받아 순수 함수로 남습니다
- 컴포넌트 시험은 `vitest.setup.ts`의 기본 wrapper가 한국어 Provider를 씌워 고치지 않습니다
- 영어 화면 이름은 이미 공개된 사용 가이드 영어판 표기를 따릅니다

**일부러 안 한 것**
- AI 결과물 언어, 목 데이터·목 화면 문구, 화면 구성 변경, MCP·메일·Slack 문구, 데스크톱(APP-1287)
```

#### 댓글 b26bea42-670b-4a74-b1f7-18aca98d6eb4

```json
{
  "id": "b26bea42-670b-4a74-b1f7-18aca98d6eb4",
  "attachments": [],
  "createdAt": "2026-11-04T11:18:09.682Z",
  "updatedAt": "2026-11-04T11:18:09.617Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "3977c146-6f60-4340-89c5-9d1331c41711",
    "name": "이민형"
  },
  "onBehalfOf": null
}
```

```markdown
착수했습니다. 브랜치 `feature/app-1286/dashboard-en`은 APP-1285가 아직 머지 전이라 `feature/app-1285/product-language`(`30f376ba`) 위에서 땄습니다. APP-1285가 머지되면 `pro-66/웹-국제화`로 rebase합니다.

순서는 spec(docs `docs/app-1286/dashboard-en`) → 제품 용어집 → plan → 모듈별 영어판입니다. 모듈은 공용 셸·사이드바, 설정, 워크스페이스, 회의 노트, 채팅, 할 일, 알림, 에이전트 연결, 녹음·전사, web 자체 오류, 날짜 문장 함수 순으로 하나씩 옮기고, 모듈마다 codex 평가와 코드 리뷰를 거쳐 커밋합니다. 사용 가이드 윤문은 그 뒤입니다.

사용자 확인이 필요한 결정은 추천안으로 진행하고 `docs/issues/APP-1286-dashboard-en/review/decisions.md`에 모읍니다. 머지 전에 멈추고 검토를 받습니다.
```

#### 댓글 acbc5c8f-e648-48c9-a7ba-c830d5514585

```json
{
  "id": "acbc5c8f-e648-48c9-a7ba-c830d5514585",
  "attachments": [],
  "createdAt": "2026-11-04T09:31:26.010Z",
  "updatedAt": "2026-11-04T09:31:25.976Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "3977c146-6f60-4340-89c5-9d1331c41711",
    "name": "이민형"
  },
  "onBehalfOf": null
}
```

```markdown
보류를 해제하고 다시 시작합니다(2026-11-04 사용자 결정). 담당은 이민형으로 옮겼습니다. APP-1285가 머지된 뒤 착수합니다.

모듈(이름공간)마다 문구 추출 → 한국어 윤문 → 영어판 → codex 평가(slop·용어·적합도·일관성) → 1440·1024 렌더 확인 → 코드 리뷰를 거친 뒤 커밋합니다. 먼저 제품 용어집을 확정합니다. 사용 가이드(`content/help`) 한국어 윤문과, 영어판의 화면 이름을 실제 영어 대시보드에 맞추는 일도 이 이슈에서 함께 합니다.
```

#### 댓글 3896f7ba-8644-462d-98dd-e352d433da2a

```json
{
  "id": "3896f7ba-8644-462d-98dd-e352d433da2a",
  "attachments": [],
  "createdAt": "2026-10-21T13:18:13.307Z",
  "updatedAt": "2026-10-21T13:18:13.256Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "710679e1-4518-4a46-b9c3-db2a9006bf78",
    "name": "김민수"
  },
  "onBehalfOf": null
}
```

```markdown
머지: https://github.com/team-minswon/heymoa-web/commit/f5a73c43 (dev·main, 2026-10-21)

**된 것**
- 회의록 삭제 확인창 문구를 문장 두 개로 풀고 합니다체로 맞췄습니다(먼저 반영)

**안 된 것**
- 대시보드 나머지 문구 영어판과 정리는 마일스톤 3 보류로 남았습니다

**설계와 달라진 것**
- 없습니다
```

### Linear 이슈 메타데이터와 관계

```json
{
  "id": "APP-1286",
  "uuid": "3628f9ce-832e-46b7-8105-c32e08151ffc",
  "title": "대시보드 문구 영어판과 문구 정리",
  "projectMilestone": {
    "id": "677b37bd-2c33-4e6c-91a3-5fad333a196f",
    "name": "3 · 대시보드·데스크톱·서버"
  },
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1286/대시보드-문구-영어판과-문구-정리",
  "gitBranchName": "feature/app-1286-대시보드-문구-영어판과-문구-정리",
  "createdAt": "2026-10-21T11:24:57.064Z",
  "updatedAt": "2026-11-06T18:39:21.781Z",
  "archivedAt": null,
  "completedAt": "2026-11-06T18:37:59.979Z",
  "startedAt": "2026-11-04T11:18:08.799Z",
  "canceledAt": null,
  "dueDate": null,
  "slaStartedAt": null,
  "slaMediumRiskAt": null,
  "slaHighRiskAt": null,
  "slaBreachesAt": null,
  "status": "Done",
  "statusType": "completed",
  "labels": [
    "heymoa-web",
    "Feature"
  ],
  "attachments": [
    {
      "id": "62ee92e0-c905-4c4d-8941-540485194e0a",
      "title": "[APP-1286] 대시보드 문구 영어판과 문구 정리",
      "subtitle": null,
      "url": "https://github.com/team-minswon/docs/pull/320"
    }
  ],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "1a84957b-42f3-41b0-a825-cb56849ce7b3",
        "name": "Backlog",
        "type": "backlog"
      },
      "startedAt": "2026-10-21T11:24:57.064Z",
      "endedAt": "2026-11-04T09:31:15.017Z"
    },
    {
      "state": {
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-11-04T09:31:15.017Z",
      "endedAt": "2026-11-04T11:18:08.825Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-11-04T11:18:08.825Z",
      "endedAt": "2026-11-06T18:37:59.998Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-11-06T18:37:59.998Z",
      "endedAt": null
    }
  ],
  "createdBy": "김민수",
  "createdById": "710679e1-4518-4a46-b9c3-db2a9006bf78",
  "assignee": "이민형",
  "assigneeId": "3977c146-6f60-4340-89c5-9d1331c41711",
  "project": "[PRO-66] 웹 국제화(한국어·영어)",
  "projectId": "94d17c06-84c4-46a3-bd66-4574ae54d52a",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "29983a57-4c58-47fe-89c7-1dca0fe11742",
  "relations": {
    "blocks": [],
    "blockedBy": [
      {
        "id": "APP-1285",
        "title": "제품 면 언어 결정과 계정 언어 연동"
      },
      {
        "id": "APP-1284",
        "title": "요청 언어에 맞춘 API 오류 문구"
      }
    ],
    "relatedTo": [
      {
        "id": "APP-1287",
        "title": "데스크톱 앱 언어 선택과 앱 문구 영어판"
      },
      {
        "id": "APP-1514",
        "title": "영어 약관·처리방침의 용어와 법률 영어 다듬기"
      },
      {
        "id": "APP-1512",
        "title": "영어 화면에서 「문의 답변」이 inquiry와 request 두 표기로 갈립니다"
      },
      {
        "id": "APP-1511",
        "title": "영어 사용 가이드의 이미지와 영상이 한국어 화면으로 나옵니다"
      },
      {
        "id": "APP-1510",
        "title": "큰 제목에 Inter Display 광학 크기 적용"
      },
      {
        "id": "APP-1509",
        "title": "시스템 메일이 받는 사람의 언어와 상관없이 한국어로만 나갑니다"
      },
      {
        "id": "APP-1508",
        "title": "계정 탈퇴 확인 값을 언어와 무관하게 받기"
      }
    ],
    "duplicateOf": null
  }
}
```
