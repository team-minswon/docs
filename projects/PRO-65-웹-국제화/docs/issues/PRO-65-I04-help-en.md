---
draftId: PRO-65-I04
title: 사용 가이드 영어판과 언어별 검색·계측
repository: heymoa-web
milestone: "2 · 다운로드·약관·가이드"
dependsOn: [PRO-65-I02]
---

# PRO-65-I04 — 사용 가이드 영어판과 언어별 검색·계측

## 배경

사용 가이드 본문은 Markdown(`content/help/`, 32개 파일)이고, 경로 계산(`help/_content/paths.ts`), 검색 색인(`/help/search-index.json`과 `use-help-index.ts`의 모듈 전역 캐시), PostHog 주제 분류(`lib/help/analytics.ts`의 `helpLocation`)가 `/help/...` 하나만 가정합니다. `/en/help/start/desktop`을 그대로 넣으면 `group=help`, `slug=start`로 잘못 기록됩니다.

## 하는 것

- [ ] 가이드 본문 영어판을 언어별 폴더에 두고, 가이드 화면 크롬(`components/help`) 문구를 언어 파일로 옮깁니다
- [ ] 경로 계산, 내부 링크, 기존 anchor가 현재 언어 접두사를 따릅니다
- [ ] 검색 색인을 언어별로 만들고(`/help/search-index.json`, `/en/help/search-index.json`), 클라이언트 캐시 키에 언어를 넣습니다
- [ ] `helpLocation`이 언어 접두사를 떼고 주제를 계산하며, 가이드 이벤트에 `language` 속성을 더합니다. 이벤트 이름은 바꾸지 않습니다
- [ ] 가이드 공유 이미지와 alt를 언어별로 냅니다
- [ ] 한국어 본문은 이미 해요체이므로 가운뎃점 나열·글머리표 안내만 정리합니다

## 안 하는 것

- 가이드 스크린샷·영상의 영어판 재촬영. 영어판도 지금 이미지를 씁니다(후속에서 판단)

## 완료 기준

- [ ] `/en/help`와 모든 주제가 영어 본문으로 열리고, 영어 검색이 영어 결과와 `/en/help/...` 링크를 냅니다
- [ ] 한국어에서 영어로 전환한 뒤 검색해도 한국어 결과가 섞이지 않습니다
- [ ] `/en/help/start/desktop`의 PostHog 이벤트가 `/help/start/desktop`과 같은 `group`·`slug`로, `language=en` 속성과 함께 기록됩니다(단위 테스트)
- [ ] 주제를 더하거나 지웠을 때 sitemap 테스트가 누락을 잡습니다
- [ ] `pnpm verify`, `pnpm test:run`이 통과합니다

## 관련 문서

- PRD: `projects/PRO-65-웹-국제화/prd.md`
- 프로젝트 문서: `docs/architecture.md`(1·8절, 문구 기준), `docs/rollout.md`

## 위험과 열린 질문

- 검색 색인 Route Handler는 `next/root-params`를 쓸 수 없으므로 `[lang]` 세그먼트의 `params`로 언어를 받습니다
