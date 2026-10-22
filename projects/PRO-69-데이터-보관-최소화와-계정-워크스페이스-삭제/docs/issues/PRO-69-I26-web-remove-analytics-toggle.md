---
draftId: PRO-69-I26
title: 「이용 통계 보내기」 설정 제거
repository: heymoa-web
milestone: "3 · 삭제 기능"
dependsOn: []
---

# PRO-69-I26 — 「이용 통계 보내기」 설정 제거

## 배경

설정 > 내 계정에 PostHog 이용 통계 토글이 있다. 결정으로 없앤다. 자동 수집 거부 방법은 처리방침에 적는다(I28).

## 하는 것

- [ ] 토글과 그 저장 경로를 없앤다. 기존 거부값을 어떻게 다룰지(존중하거나 무시)를 spec에서 정한다

## 안 하는 것

- 처리방침 문구: I28

## 완료 기준

- [ ] 토글이 화면에 없다
- [ ] `pnpm test:run && pnpm verify`가 통과한다

## 관련 문서

- PRD: `projects/PRO-69-데이터-보관-최소화와-계정-워크스페이스-삭제/prd.md`
- 프로젝트 문서: `docs/userflow.md`, `docs/legal-reference.md`

## 위험과 열린 질문

토글을 없애면 처리방침의 「거부 방법」이 다른 수단이어야 한다(§30①). I28과 같이 출시한다.
