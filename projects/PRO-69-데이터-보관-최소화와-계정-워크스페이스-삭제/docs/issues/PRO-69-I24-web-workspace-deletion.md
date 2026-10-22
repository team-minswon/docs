---
draftId: PRO-69-I24
title: 워크스페이스 삭제 화면
repository: heymoa-web
milestone: "3 · 삭제 기능"
dependsOn: [PRO-69-I18]
---

# PRO-69-I24 — 워크스페이스 삭제 화면

## 배경

설정 > 일반에 워크스페이스 삭제 자리가 없다.

## 하는 것

- [ ] 설정 > 일반 맨 아래 「워크스페이스 삭제」 구역(ADMIN에게만)
- [ ] 지워지는 것 요약, 이름 입력 + Google 재로그인 → 요청
- [ ] 성공 뒤 남은 워크스페이스로, 없으면 새 워크스페이스 만들기로 이동
- [ ] 녹음 중 등 거절 사유를 지속 문구로

## 안 하는 것

- 다른 멤버의 착지: I27

## 완료 기준

- [ ] lab에서 관리자가 삭제를 끝내고 이동한다. MEMBER에게는 구역이 없다
- [ ] `pnpm test:run && pnpm verify`가 통과한다

## 관련 문서

- PRD: `projects/PRO-69-데이터-보관-최소화와-계정-워크스페이스-삭제/prd.md`
- 프로젝트 문서: `docs/userflow.md`
