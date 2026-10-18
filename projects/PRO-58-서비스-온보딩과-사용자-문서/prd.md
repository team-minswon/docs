# PRO-58 서비스 온보딩과 사용자 문서

> **변경 요약**: 처음 가입한 사람은 빈 화면에서 무엇부터 할지 모르고 사용법을 읽을 곳도 없으며, 팀은 사용자가 어디서 멈추는지와 어디서 들어오는지를 볼 수 없다 → 제품이 첫 요약까지 가는 순서와 사용법을 안내하고, 팀은 가입에서 첫 요약까지의 전환, 유입 경로, 검색 노출을 운영 데이터로 본다

- 영향받는 제품·서비스: `heymoa-web`(첫 사용 안내 · 도움말 · 데스크톱 가이드 · 분석 수집 · 검색 노출 · 개인정보 처리방침), `heymoa-server`(서버만 아는 사건을 PostHog로 전송). 외부 도구: PostHog Cloud US, Google Analytics 4, Google Search Console, Vercel Analytics · Speed Insights
- 변경되는 계약: 없음. 분석 이벤트 이름은 web `lib/analytics/track.ts`와 server `ProductEvent.kt`가 정본이고, 목록은 [분석 이벤트 · UTM · 검색 노출](docs/analytics-and-search.md)에 있다
- 근거 문서: [제품 지표](../../product/definition/metrics.md)의 [중심 지표](../../product/definition/metrics.md#제품-완성의-중심-지표) · [팀과 프로젝트 공간](../../product/definition/metrics.md#팀과-프로젝트-공간) · [측정에서 제외할 내용](../../product/definition/metrics.md#측정에서-제외할-내용), [팀 참여와 접근 권한](../../product/definition/domains/팀-프로젝트-공간/팀-참여와-접근-권한.md)(빈 공간에서 프로젝트 시작 방법을 보여 준다)

## 왜 지금

데스크톱 소리 캡처(PRO-55), 외부 에이전트 연결(PRO-54), 앱 안 에이전트(PRO-56)까지 기능이 쌓였지만 첫 사용 경로는 설계된 적이 없다.

- **첫 사용**: 처음 가입한 사람에게 화면이 순서를 알려 주지 않는다. 회의 기록, 마이크 · 컴퓨터 소리 권한, 화자 지정, 요약 검토를 사용자가 스스로 찾아야 한다. 워크스페이스가 없는 사람은 로그인한 뒤 랜딩에 그대로 떨어진다.
- **사용법**: 제품 안에도 공개 페이지에도 사용법 문서가 없다. 데스크톱 앱을 어떻게 설치하고 컴퓨터 소리를 어떻게 녹음하는지 설명한 곳도 없다.
- **측정**: GA4와 Vercel Analytics는 이미 붙어 있지만 페이지뷰 수준이다. 가입 → 첫 녹음 → 첫 요약 사이에서 사람이 어디서 멈추는지 볼 이벤트가 없다. 그래서 제품 지표의 「회의 결과 검토 완료율」과 「초대 합류율」도 잴 수 없다. 두 지표의 분모(분석 결과가 생성된 회의, 정상 전달된 초대)는 서버만 아는 사건이다.
- **검색 노출**: 검색에 걸릴 공개 사용법 페이지가 없다. 로그인 뒤 개인 회의 화면이 색인되지 않게 막는 장치와 그 검사도 없다. Search Console 소유 확인은 돼 있지만 sitemap을 제출하지 않아 색인 상태를 보지 않는다.

## 사용자 결과

```mermaid
flowchart LR
    LOGIN["처음 로그인"] -->|"워크스페이스 0개"| CREATE["워크스페이스 만들기 창이 바로 열림"]
    LOGIN --> GUIDE["사이드바 「시작하기」<br/>첫 회의 기록 → 요약 검토 완료 (+ 초대)"]
    CREATE --> GUIDE
    GUIDE --> REC["회의 기록 시작"]
    REC -->|"마이크 권한 거부 · 녹음 오류"| FIX["오류의 「해결 방법」 → /help 해당 항목"]
    REC -->|"상대방 소리도 남기고 싶음"| DESK["/download → /help/desktop"]
    REC --> DONE["요약 검토 완료 → 「시작하기」가 스스로 닫힘"]
```

처음 가입한 사람은 사이드바의 「시작하기」를 따라 첫 회의를 기록해 요약 검토까지 간다. 워크스페이스에는 「일반」 프로젝트가 처음부터 있어 프로젝트를 먼저 만들지 않아도 된다. 녹음 오류 · 화자 지정 · 외부 연결 자리에는 도움말 해당 항목으로 가는 링크가, 브라우저 녹음 전에는 상대방 소리까지 남기려면 데스크톱 앱을 쓰라는 다운로드 링크가 있다. 닫았다면 계정 메뉴의 「시작 안내 다시 보기」로 다시 연다.

팀은 PostHog 퍼널로 가입에서 첫 요약까지 어디서 빠지는지 보고, GA4로 어디서 들어왔는지, Search Console로 무엇이 검색에 노출되는지 본다. 이용자는 내 계정 설정 「이용 통계 보내기」로 브라우저 분석 수집을 끌 수 있다.

## 현재와 목표

| 관점 | 현재 | 프로젝트 완료 뒤 | 근거·검증 |
|---|---|---|---|
| 사용자 | 빈 화면에서 다음 행동을 스스로 찾는다 | 「시작하기」 필수 2단계가 남은 순서를 보여 주고, 마치면 닫힌다 | 새 계정으로 따라가 첫 요약 검토까지 도달(사람 확인) |
| 사용자 | 사용법 · 데스크톱 설치 방법을 읽을 곳이 없다 | `/help`, `/help/desktop`이 공개 정적 페이지로 있고, 제품 화면이 해당 항목으로 링크한다 | 페이지가 서버 렌더 HTML로 나가는지, 링크 앵커가 맞는지 테스트 |
| 팀 | 페이지뷰만 보인다 | 웹 이벤트 28개와 서버 사건 9개가 같은 사람(userId)으로 PostHog에 쌓이고 퍼널 하나가 저장돼 있다 | 운영 PostHog 「Activity」에서 웹 · 서버(`$lib = heymoa-server`) 이벤트 확인 |
| 팀 | 유입 · 검색 노출을 보지 않는다 | GA4는 유입만, Search Console은 검색 노출과 색인을 맡고 두 도구가 연결돼 있다 | sitemap 제출과 GA4 연결 |
| 시스템 | 개인 회의 화면을 검색에서 막는 장치가 없다 | `/w/**` · `/oauth/**` · `/invite`가 페이지 `noindex`이고 공개 페이지는 막히지 않는다 | `e2e/noindex.spec.ts`가 서버 HTML로 확인 |
| 시스템 | 분석 도구가 회의 내용에 닿을 위험을 따진 적이 없다 | 자동 수집 · 세션 녹화를 끄고, 주소의 쿼리를 지우고, 속성은 id · enum · 개수만 싣는다. 처리방침 5 · 7조가 이를 적는다 | 속성 검토, 처리방침 테스트 |

## 하는 것

- 처음 가입한 사람을 첫 요약 검토까지 안내한다. 워크스페이스가 없으면 만들기 창을 바로 열고, 사이드바 「시작하기」로 필수 2단계와 초대(선택)를 보여 준다. 완료 여부는 서버 데이터로 판정한다.
- 사용자가 읽을 도움말을 heymoa-web 안 공개 정적 페이지 `/help`로 두고, 실패하기 쉬운 자리(녹음 오류, 화자 지정, 외부 연결)에서 해당 항목으로 링크하고, 글자 없는 녹음 버튼에는 툴팁을 단다.
- 데스크톱 앱 설치 · 첫 실행 · 컴퓨터 소리 녹음 · 업데이트 · 문제 해결을 공개 릴리스 기준으로 `/help/desktop`에 쓰고, 다운로드 페이지에서 연결한다.
- 제품 분석을 PostHog로 수집한다. 웹은 사람 행동을, 서버는 브라우저가 볼 수 없는 사건(분석 완료 · 화자 분리 · 서버가 끊은 녹음 · 가입 · 데스크톱 로그인 · 외부 에이전트 첫 사용 · 초대 메일)을 보낸다.
- 분석 도구의 역할을 나눈다. PostHog는 제품 퍼널, GA4는 유입(페이지뷰와 이벤트 둘), Vercel은 성능과 방문 수, Search Console은 검색 노출이다.
- 이용자가 브라우저 분석 수집을 거부할 수 있게 하고, 개인정보 처리방침에 PostHog(국외 이전 · 보관 기간 · 거부 방법 · 서버 사건)를 반영한다.
- 공개 페이지를 sitemap에 올리고 로그인 뒤 경로를 `noindex`로 막는다. Search Console에 sitemap을 제출하고 GA4와 연결한다.
- 팀이 이벤트와 유입을 어디서 어떻게 보는지 docs에 정리한다.

## 안 하는 것

- **샘플 회의**: 개인정보 없는 합성 회의를 미리 넣어 두는 안은 이번에 만들지 않았다. 첫 회의는 사용자가 직접 기록한다.
- **「시작하기」의 데스크톱 앱 받기 단계**: 처음 다섯 단계로 만들었다가 사용자 결정으로 뺐고, 계정 메뉴의 「데스크톱 앱 받기」도 같이 뺐다. 데스크톱 안내는 녹음 시작 전 「상대방 소리까지 기록하려면」 안내와 다운로드 페이지가 맡는다.
- **기기 사이 「닫음」 동기화**: 데스크톱 앱은 브라우저와 저장소가 나뉘어 있어 닫은 상태가 기기마다 다르다. 맞추려면 서버 사용자 설정이 필요해 받아들였다.
- **외부 에이전트(MCP) 연결 가이드**: 별도 이슈로 만들었다가 사용자가 필요 없다고 판단해 지웠다. `/help`에는 외부 에이전트 연결 항목이 있다.
- **세션 녹화 · 자동 수집 · 히트맵**: 화면에 전사와 요약이 그대로 있어 끈다. 필요해지면 개인정보 검토를 먼저 한다.
- **PostHog 리버스 프록시**: 광고 차단기에 걸리는 만큼 과소 집계되지만, 그 차이가 문제가 되면 그때 `/ingest` 프록시를 더한다.
- **서버의 거부 상태 저장**: 「이용 통계 보내기」는 브라우저 설정으로 두고, 서버 사건은 거부와 별개로 보낸다고 처리방침에 적었다. 계정 단위 거부는 server · 계약 · web을 함께 바꿔야 한다.
- **GA로 가는 초대 토큰 제거**: 초대 수락은 이메일 일치를 확인해서 토큰만으로는 쓸 수 없어 위험이 낮다고 보고 취소했다.
- **구조화 데이터(JSON-LD) · `hreflang` · 기능별 소개 페이지**: 검색 노출의 다음 단계로 남긴다.
- **PostHog 대시보드**: 퍼널 insight 하나만 저장했다. 나머지 insight는 이벤트가 쌓인 뒤 사람이 만든다.

## 영향과 위험

| 대상 | 바뀌는 것 | 발생할 수 있는 문제 | 확인 방법 |
|---|---|---|---|
| 개인정보 처리방침 | PostHog를 5조(무엇을 보내고 어떻게 거부하나) · 7조(국외 이전)에 더하고, 서버 사건은 거부와 별개라고 적는다 | 처리방침 10조의 사전 고지 기간 없이 시행한다. 사용자 결정으로 개정일에 바로 시행하고 맨 위에 「변경 안내」를 단다 | `app/(static)/legal-pages.test.tsx`가 PostHog 문장과 자리표시(【】) 없음을 확인 |
| 분석 수집(web) | 운영(`VERCEL_ENV === "production"`)에서만 PostHog를 켠다 | 회의 제목 · 전사 · 초대 토큰이 이벤트에 실린다 | 자동 수집 끔, 주소 쿼리 제거, 속성은 enum만. 운영 「Activity」에서 속성을 사람이 확인 |
| 분석 수집(server) | 커밋 뒤 비동기로 PostHog에 보낸다 | 전송 실패가 본 요청을 실패시킨다 · 시험 트래픽이 섞인다 | 실패는 WARN만 남기고 버린다. 시험 워크스페이스(`METRICS_TEST_WORKSPACE_IDS`) 사건은 보내지 않는다 |
| PostHog 무료 요금제 | 월 100만 이벤트 상한, 보관 1년 | 상한을 넘겨 수집이 멈춘다 | 사람 행동 단위만 보낸다. MCP 사용은 위임마다 첫 번째만 |
| 집계 숫자 | 거부한 사람과 광고 차단기 사용자는 PostHog · GA에서 빠진다 | 도구마다 방문자 수가 달라 혼란이 생긴다 | 방문자 수는 Vercel Analytics가 실제에 가장 가깝다고 문서에 적는다 |
| 검색 노출 | 로그인 뒤 경로에 `noindex` | 공개 페이지까지 막힌다 | `e2e/noindex.spec.ts` |
| 데스크톱 가이드 | 공개 릴리스 `desktop-v0.1.0-beta.1` 기준으로 썼다 | 새 릴리스에서 화면 · 설치 방법이 바뀌면 가이드가 낡는다 | 데스크톱을 릴리스할 때 `/help/desktop`을 같이 확인한다 |
| 퍼널 | 저장된 퍼널의 1단계가 `login_completed`다 | `login_completed`는 로그인할 때마다 나서 가입 퍼널이 아니라 「로그인한 사람」 퍼널이 된다 | 서버 `user_signed_up`이 들어오면 1단계를 바꾼다(열린 결정) |

## 관련 문서

| 문서 | 필요한 이유 | 상태 |
|---|---|---|
| [`docs/analytics-and-search.md`](docs/analytics-and-search.md) | 도구 역할, 웹 · 서버 이벤트 목록, 보는 법, UTM 규칙, 검색에 연 페이지와 막은 페이지 | 작성됨 |
| `spec/APP-1023` · `1024` · `1026` · `1034` · `1036` · `1068` · `1071` · `1072` | 이슈별 설계와 구현 기록 | 작성됨 |

계약 · 데이터 구조가 바뀌지 않아 architecture · contract 문서는 두지 않는다.

## 다 됐다고 판단하는 기준

- [x] 새 계정이 「시작하기」를 따라 첫 요약 검토까지 막힘 없이 가고, 권한 거부와 빈 워크스페이스에서 화면이 다음 행동을 말한다. 사람이 운영에서 따라가 확인했다.
- [x] `/help` · `/help/desktop` · `/download`가 서버 렌더 HTML로 나가고 sitemap에 있다. 로그인 뒤 경로는 `noindex`이고 공개 페이지는 막히지 않는다.
- [x] 운영 PostHog에 웹 이벤트가 같은 사람으로 쌓이고, 속성에 사용자가 쓴 글이 없다.
- [x] 서버 사건이 `$lib = heymoa-server`로 들어와 웹 이벤트와 같은 사람으로 묶인다. 서버 배포 뒤 `desktop_login_completed`로 확인했다.
- [x] 개인정보 처리방침이 PostHog의 국외 이전 · 보관 기간 · 거부 방법과 서버 사건을 적고, 자리표시가 남지 않는다.
- [ ] Search Console에서 공개 페이지의 색인을 확인한다. sitemap 제출 직후에는 「가져올 수 없음」이었고 그 뒤 상태는 미확인이다.

## 열린 결정

| 질문 | 현재 선택지와 근거 | 결정 시점 |
|---|---|---|
| 퍼널 1단계를 무엇으로 두나 | 서버 `user_signed_up`(가입할 때 한 번)으로 바꾸고 기간을 서버 배포일 이후로 둔다. PostHog는 한 번 들어온 이벤트만 고를 수 있어 첫 가입을 기다린다 | 운영에 `user_signed_up`이 처음 들어왔을 때 |
| lab 배포가 운영 수집 조건에 걸리나 | 수집은 `VERCEL_ENV === "production"`에서만 켠다. lab 호스트가 이 값을 갖는지는 미확인이다 | lab을 다시 띄울 때 |

## 이슈

- 구현: APP-1023 · APP-1024 · APP-1026 · APP-1034 · APP-1036 · APP-1068 · APP-1071 · APP-1072 · APP-1179 · APP-1183
- 결정 · 확인 · 문서: APP-1035 · APP-1037 · APP-1069 · APP-1070
- 취소: APP-1046

---

## Linear 원문 보존 (2026-10-16)

갱신: 2026-10-16

Linear 프로젝트의 설명을 보존한 문서다. 현재 구현·제품 결정의 유효성은 미확인이다. 이번 이관은 아래 100개 선정 이슈에 한정하며 프로젝트 전체 이슈를 이관했다는 뜻은 아니다.

## 프로젝트 요약 원문

```markdown
웹에서 온보딩, 도움말, 데스크톱 사용법을 보여주는 화면과 문서, 그리고 제품·유입·성능 분석과 검색 노출
```

## 프로젝트 설명 원문

```markdown
서비스를 처음 쓰는 사람이 코드를 안 열고도 쓰는 법을 알 수 있게 합니다.

* <issue id="77805086-0e9e-4363-b87b-588f2df368c0" href="https://linear.app/minswon/issue/APP-1023/%EC%B2%98%EC%9D%8C-%EA%B0%80%EC%9E%85%ED%95%9C-%EC%82%AC%EC%9A%A9%EC%9E%90%EA%B0%80-%EC%B2%AB-%ED%9A%8C%EC%9D%98%EB%A5%BC-%EB%85%B9%EC%9D%8C%ED%95%B4-%EC%9A%94%EC%95%BD%EC%9D%84-%EB%B0%9B%EA%B8%B0%EA%B9%8C%EC%A7%80-%EC%95%88%EB%82%B4%EB%B0%9B%EC%A7%80-%EB%AA%BB%ED%95%9C%EB%8B%A4">APP-1023</issue> 온보딩
* <issue id="31d693b3-fa36-4aca-ba77-f40997b3c527" href="https://linear.app/minswon/issue/APP-1024/%EC%82%AC%EC%9A%A9%EC%9E%90%EA%B0%80-%EC%9D%BD%EC%9D%84-%EB%8F%84%EC%9B%80%EB%A7%90-%EB%AC%B8%EC%84%9C%EA%B0%80-%EC%97%86%EC%96%B4-%EC%9D%BC%EB%B0%98-%EA%B8%B0%EB%8A%A5-%EC%82%AC%EC%9A%A9%EB%B2%95%EC%9D%84-%EC%96%B4%EB%94%94%EC%84%9C%EB%8F%84-%EB%B3%BC-%EC%88%98-%EC%97%86%EB%8B%A4">APP-1024</issue> 도움말 문서
* <issue id="a3586759-d8b5-4996-81f5-01aa20394ba0" href="https://linear.app/minswon/issue/APP-1026/%EB%8D%B0%EC%8A%A4%ED%81%AC%ED%86%B1-%EC%95%B1-%EC%84%A4%EC%B9%98%EC%99%80-%EC%BB%B4%ED%93%A8%ED%84%B0-%EC%86%8C%EB%A6%AC-%EB%85%B9%EC%9D%8C-%EC%82%AC%EC%9A%A9%EB%B2%95%EC%9D%84-%EC%82%AC%EC%9A%A9%EC%9E%90%EC%97%90%EA%B2%8C-%EC%84%A4%EB%AA%85%ED%95%98%EB%8A%94-%EA%B0%80%EC%9D%B4%EB%93%9C%EA%B0%80-%EC%97%86%EB%8B%A4">APP-1026</issue> 데스크톱 앱 가이드
* <issue id="e8955ce0-7bdf-4b95-b581-28abbef75f3f" href="https://linear.app/minswon/issue/APP-1034/%EC%A0%9C%ED%92%88-%EB%B6%84%EC%84%9Dposthog%EC%9D%B4-%EC%97%86%EC%96%B4-%EA%B0%80%EC%9E%85%EC%97%90%EC%84%9C-%EC%B2%AB-%EC%9A%94%EC%95%BD%EA%B9%8C%EC%A7%80-%EC%9D%B4%ED%83%88-%EC%A7%80%EC%A0%90%EC%9D%84-%EB%AA%A8%EB%A5%B8%EB%8B%A4">APP-1034</issue> 제품 분석(PostHog)
* <issue id="740d6179-52d3-4fdb-a229-8bdfe3aaa7ed" href="https://linear.app/minswon/issue/APP-1035/vercel-analyticsspeed-insights-%EA%B0%80-%EC%97%86%EC%96%B4-%EC%84%B1%EB%8A%A5%EC%9D%84-%EB%B0%B0%ED%8F%AC%EB%B3%84%EB%A1%9C-%EB%B3%BC-%EC%88%98-%EC%97%86%EB%8B%A4">APP-1035</issue> 성능 분석(Vercel Analytics·Speed Insights)
* <issue id="3c7cb3ae-899f-4d66-acce-df2953a11781" href="https://linear.app/minswon/issue/APP-1036/%EA%B2%80%EC%83%89%EC%97%90%EC%84%9C-heymoa-%EA%B0%80-%EC%95%88-%EB%82%98%EC%98%A8%EB%8B%A4-search-console%EA%B2%80%EC%83%89%EC%9A%A9-%EC%A0%95%EC%A0%81-%ED%8E%98%EC%9D%B4%EC%A7%80-%EC%97%86%EC%9D%8C">APP-1036</issue> 검색 노출(Search Console·정적 페이지)
* <issue id="6163ed6c-2785-45a8-a3ab-7b31dcdb4f83" href="https://linear.app/minswon/issue/APP-1037/%EC%9C%A0%EC%9E%85-%EB%B6%84%EC%84%9D-%EB%8F%84%EA%B5%ACga-%EB%93%B1%EB%A5%BC-%EC%93%B8%EC%A7%80-%EC%A0%95%ED%95%B4%EC%A7%80%EC%A7%80-%EC%95%8A%EC%95%84-%EC%82%AC%EC%9A%A9%EC%9E%90-%EC%9C%A0%EC%9E%85%EC%9D%84-%EB%AA%A8%EB%A5%B8%EB%8B%A4">APP-1037</issue> 유입 분석 도구 결정(GA 등)
* <issue id="7230a212-6f0b-433c-905d-582a2d9c8f6a" href="https://linear.app/minswon/issue/APP-1046/ga-%ED%8E%98%EC%9D%B4%EC%A7%80%EB%B7%B0-%EC%A3%BC%EC%86%8C%EC%97%90%EC%84%9C-%EC%B4%88%EB%8C%80-%ED%86%A0%ED%81%B0oauth-%EA%B0%92-%EC%A0%9C%EA%B1%B0">APP-1046</issue> 분석 도구 페이지뷰 주소의 초대 토큰 제거 (취소)
* <issue id="957f5bc8-9dbc-4a49-9344-5780e060285f" href="https://linear.app/minswon/issue/APP-1068/posthog-%ED%82%A4%EA%B0%80-%EB%B9%84%EC%96%B4-%EC%9E%88%EC%96%B4-%EC%A0%9C%ED%92%88-%EB%B6%84%EC%84%9D-%EC%9D%B4%EB%B2%A4%ED%8A%B8%EA%B0%80-%ED%95%98%EB%82%98%EB%8F%84-%EC%88%98%EC%A7%91%EB%90%98%EC%A7%80-%EC%95%8A%EB%8A%94%EB%8B%A4">APP-1068</issue> PostHog 켜기(키와 처리방침 5·7절)
* <issue id="b1c22346-52aa-4182-957a-512452efa8ff" href="https://linear.app/minswon/issue/APP-1069/%EC%98%A8%EB%B3%B4%EB%94%A9%EB%8F%84%EC%9B%80%EB%A7%90%EB%8D%B0%EC%8A%A4%ED%81%AC%ED%86%B1-%EA%B0%80%EC%9D%B4%EB%93%9C%EB%A5%BC-%EC%82%AC%EB%9E%8C%EC%9D%B4-%EC%A7%81%EC%A0%91-%EB%94%B0%EB%9D%BC%EA%B0%80-%ED%99%95%EC%9D%B8%ED%95%98%EC%A7%80-%EC%95%8A%EC%95%98%EB%8B%A4">APP-1069</issue> 온보딩·도움말·데스크톱 가이드·검색 노출 사람 확인
* <issue id="912f89e5-82a6-4370-8718-c3a2c2b3f7a0" href="https://linear.app/minswon/issue/APP-1070/%EB%B6%84%EC%84%9D-%EC%9D%B4%EB%B2%A4%ED%8A%B8utm%EA%B2%80%EC%83%89%EC%9A%A9-%EA%B3%B5%EA%B0%9C-%ED%8E%98%EC%9D%B4%EC%A7%80%EA%B0%80-%ED%8C%80-%EB%AC%B8%EC%84%9C%EC%97%90-%EC%A0%95%EB%A6%AC%EB%8F%BC-%EC%9E%88%EC%A7%80-%EC%95%8A%EB%8B%A4">APP-1070</issue> 분석 이벤트·UTM·검색용 공개 페이지 문서(docs)
* <issue id="8e542d6c-d53c-4ece-878b-1913182bc099" href="https://linear.app/minswon/issue/APP-1071/%EC%84%9C%EB%B2%84%EB%A7%8C-%EC%95%84%EB%8A%94-%EC%82%AC%EA%B1%B4%EB%B6%84%EC%84%9D-%EC%99%84%EB%A3%8C%ED%99%94%EC%9E%90-%EB%B6%84%EB%A6%AC%EB%85%B9%EC%9D%8C-%EB%81%8A%EA%B9%80%EA%B0%80%EC%9E%85%EC%9D%B4-posthog%EC%97%90-%EC%97%86%EB%8B%A4">APP-1071</issue> 서버 핵심 이벤트를 PostHog로(분석 완료·화자 분리·녹음 끊김·가입)
* <issue id="6b27d248-534e-47e1-8985-008660b56882" href="https://linear.app/minswon/issue/APP-1072/화자-지정결과-수정외부-실행-승인할-일-완료-같은-핵심-행동이-분석-이벤트에-없다">APP-1072</issue> web 이벤트 추가(화자 지정·결과 수정·외부 실행 승인·할 일 완료·다시 분석·연결 끊기)
```

## 프로젝트 메타데이터

```json
{
  "id": "P-APP-66",
  "uuid": "47278488-4a39-48a7-83e3-f376bd2852fa",
  "icon": null,
  "color": "#5e6ad2",
  "name": "[PRO-58] 서비스 온보딩과 사용자 문서",
  "url": "https://linear.app/minswon/project/pro-58-서비스-온보딩과-사용자-문서-ff6447388658",
  "resourceCount": 0,
  "createdAt": "2026-10-09T02:58:17.234Z",
  "updatedAt": "2026-10-12T07:38:30.746Z",
  "startedAt": "2026-10-12T04:26:18.975Z",
  "completedAt": "2026-10-12T07:38:30.745Z",
  "canceledAt": null,
  "startDate": "2026-10-12",
  "startDateResolution": null,
  "targetDate": null,
  "targetDateResolution": null,
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "labels": [],
  "initiatives": [],
  "lead": {
    "id": "9fc83db1-4485-4e07-8473-a56682c5e20e",
    "name": "한지원"
  },
  "leadTeam": {
    "id": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
    "name": "App",
    "key": "APP"
  },
  "status": {
    "id": "cc05a1f2-ffbc-4963-ab6d-6ed84107ae61",
    "name": "Completed",
    "type": "completed"
  },
  "teams": [
    {
      "id": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
      "name": "App",
      "key": "APP"
    }
  ],
  "milestones": []
}
```
