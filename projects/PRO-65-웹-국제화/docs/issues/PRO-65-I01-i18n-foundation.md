---
draftId: PRO-65-I01
title: 웹 국제화 기반과 마케팅 루트 분리
repository: heymoa-web
milestone: "1 · 국제화 기반과 랜딩"
dependsOn: []
---

# PRO-65-I01 — 웹 국제화 기반과 마케팅 루트 분리

## 배경

`heymoa-web`은 루트 레이아웃 하나가 `<html lang="ko">`를 고정하고, 문구가 컴포넌트 안 한국어 문자열입니다. 영어 주소도, 언어 파일도, 언어 선택도 없습니다. 이 이슈가 끝나면 마케팅 면이 `/en` 아래에 존재하고(아직 검색 비공개), 이후 이슈들이 같은 언어 파일 구조에 문구를 옮길 수 있습니다. APP-1277(로그인 동의 체크박스)도 이 언어 파일을 씁니다.

## 하는 것

- [ ] `next-intl`을 메시지·형식 처리용으로 들이고, `messages/<ko|en>/<이름공간>.json` 구조와 한국어 기준 키 타입, 영어 누락 시 한국어로 보이는 합치기를 둡니다
- [ ] 단계별 대상 이름공간 목록과 영어 키 완전성 테스트를 둡니다
- [ ] 마케팅 면을 `app/[lang]/` 루트로, 제품 면을 별도 루트 레이아웃으로 나눕니다
- [ ] 마케팅 경로 목록 하나에서 `next.config.ts` `beforeFiles` rewrite(한국어 무접두 → `/ko/...`), 랜딩 크롬 판정, sitemap을 만듭니다
- [ ] `/ko`, `/ko/...` → 무접두 주소 영구 이동, `/en/help/desktop` → `/en/help/start/desktop` 이동을 더합니다
- [ ] 404 네 경우(`architecture.md` 4절)를 현지화합니다. `global-not-found`는 `heymoa-lang` 쿠키만 읽습니다
- [ ] 랜딩 푸터에 언어 선택을 두고, 고르면 `heymoa-lang` 쿠키를 쓰고 같은 페이지의 다른 언어판으로 이동합니다
- [ ] 페이지 metadata(canonical, hreflang, robots)를 한 함수에서 만들고 `PUBLISHED_LOCALES`(기본 `ko`)로 영어판의 noindex·sitemap·hreflang 포함을 가릅니다
- [ ] `body`에 전역 줄바꿈 규칙을 두고 컴포넌트의 `break-keep`을 지웁니다
- [ ] 404·푸터·루트 레이아웃처럼 이 이슈가 만든 화면의 문구를 언어 파일로 옮깁니다

## 안 하는 것

- 랜딩 본문 번역과 문구 정리: I02
- 다운로드·약관·가이드 번역: I03, I04
- 제품 면 언어 결정(계정 연동)과 대시보드 문구: I07, I08. 이 이슈에서 제품 면은 루트만 나뉘고 한국어 그대로입니다
- `proxy.ts` 수정: 언어 처리를 넣지 않습니다(`architecture.md` 2절)

## 완료 기준

- [ ] `proxy.test.ts`가 수정 없이 통과합니다
- [ ] 정상·만료·일시 실패·폐기 토큰·mock 다섯 경우를 일반 요청과 prefetch 요청으로 여는 e2e가 통과합니다. prefetch에서 토큰 갱신이 일어나지 않고, 일반 요청에서 갱신 쿠키가 SSR과 브라우저에 전달됩니다
- [ ] 변경 전 운영 `sitemap.xml`의 모든 주소와 `/help/desktop`이 변경 전과 같은 상태 코드·이동 목적지를 냅니다(e2e)
- [ ] `/en`, `/en/download`, `/en/help`, `/en/terms`, `/en/privacy`가 `<html lang="en">`으로 열립니다(본문은 한국어여도 됨)
- [ ] `/ko/help`가 `/help`로 영구 이동합니다
- [ ] `/en/없는-주소`, `/en/w/x`는 직접 진입과 앱 안 이동 모두에서 영어 404 본문·`lang="en"`·`/en` 홈 링크·HTTP 404를 냅니다. `/없는-주소`는 쿠키가 없으면 한국어 404입니다
- [ ] 랜딩 푸터에서 English를 고르면 같은 페이지의 `/en` 주소로 이동하고 쿠키가 남습니다. `/en`에 직접 들어온 것만으로는 쿠키가 생기지 않습니다
- [ ] `PUBLISHED_LOCALES` 기본값에서 `/en` 페이지는 noindex이고 `sitemap.xml`과 한국어 페이지 hreflang에 영어 주소가 없습니다. `PUBLISHED_LOCALES=ko,en`으로 빌드하면 self-canonical, 상호 hreflang, sitemap 포함으로 바뀝니다
- [ ] 마케팅 경로나 가이드 주제를 목록에 더했는데 sitemap에 없으면 테스트가 실패합니다
- [ ] 회의록 삭제 확인창 같은 긴 문구에서 한국어 낱말이 줄 끝에서 갈리지 않고, `break-keep` 클래스가 코드에 남지 않습니다
- [ ] `pnpm verify`, `pnpm test:run`, `pnpm test:e2e`가 통과합니다

## 관련 문서

- PRD: `projects/PRO-65-웹-국제화/prd.md`
- 프로젝트 문서: `docs/architecture.md`(1·2·3·4·8절, 전역 줄바꿈), `docs/rollout.md`

## 위험과 열린 질문

- 마케팅 루트 레이아웃에서 `notFound()`를 부를 때 `global-not-found`가 그려지는지 spec 단계에서 Next 16.3.8로 확인합니다. 안 되면 `generateStaticParams`와 `dynamicParams = false`로 언어를 제한하는 방식을 비교합니다
- 제품 루트 분리 후 e2e 전체가 회귀 검사입니다. 루트 사이 이동이 전체 페이지 로드가 되는 지점(랜딩→대시보드)을 확인합니다
