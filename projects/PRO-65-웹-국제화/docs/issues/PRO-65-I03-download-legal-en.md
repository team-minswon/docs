---
draftId: PRO-65-I03
title: 다운로드·약관·개인정보처리방침 영어판
repository: heymoa-web
milestone: "2 · 다운로드·약관·가이드"
dependsOn: [PRO-65-I02]
---

# PRO-65-I03 — 다운로드·약관·개인정보처리방침 영어판

## 배경

다운로드 페이지와 그 공유 이미지(`download/opengraph-image.tsx`), 약관·개인정보처리방침(`legal-document.tsx`)이 한국어 고정입니다. 이 이슈가 끝나면 `/en/download`, `/en/terms`, `/en/privacy`가 영어로 열립니다.

## 하는 것

- [ ] 다운로드 페이지, 공유 이미지 문구와 alt를 언어별로 냅니다
- [ ] 약관·개인정보처리방침 영어판을 쓰고, 영어판 머리에 법적 지위 고지를 둡니다
- [ ] 한국어 원문 중 화면 안내 문구(약관 본문 제외)를 문구 기준으로 정리합니다
- [ ] 해당 이름공간을 영어 키 완전성 테스트 대상에 더합니다

## 안 하는 것

- 한국어 약관 본문의 조항 내용 변경
- 사용 가이드: I04

## 완료 기준

- [ ] `/en/download`, `/en/terms`, `/en/privacy`의 본문·`<title>`·공유 이미지가 영어이고 화면 검사에서 한국어가 남지 않습니다
- [ ] `/en/download/opengraph-image`가 영어 이미지를 냅니다
- [ ] 한국어 세 주소의 본문과 상태 코드가 바뀌지 않습니다(약관 본문 diff 없음)
- [ ] `pnpm verify`, `pnpm test:run`이 통과합니다

## 관련 문서

- PRD: `projects/PRO-65-웹-국제화/prd.md`
- 프로젝트 문서: `docs/architecture.md`(문구 기준)

## 위험과 열린 질문

- 약관 영어판의 법적 지위(README 열린 결정)가 착수 전에 정해져야 합니다
