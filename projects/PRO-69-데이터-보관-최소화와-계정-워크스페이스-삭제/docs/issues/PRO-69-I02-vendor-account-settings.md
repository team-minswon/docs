---
draftId: PRO-69-I02
title: 외부 사업자 계정 설정 확인 — OpenRouter · PostHog · GA4
repository: 운영 설정
milestone: "1 · 바로 막기"
owner: 사람(계정 로그인 필요)
dependsOn: []
---

# PRO-69-I02 — 외부 사업자 계정 설정 확인 — OpenRouter · PostHog · GA4

## 배경

우리 계정의 실제 설정은 로그인해야 볼 수 있어 조사에서 확인하지 못했다. OpenRouter 입출력 로깅·입출력 사용 허용, PostHog의 제품·모델 개발 사용(기본 사용), GA4 보존 기간·데이터 공유가 처리방침 문구와 사용자 답변을 바꾼다. pyannote 처리 지역은 EU로 확인됐다(2026-10-22 사용자 확인).

## 하는 것

- [ ] OpenRouter Privacy: ZDR 강제(계정 전역) 켜기, 입출력 로깅 끄기, 입출력 사용 허용 끄기, 웹 검색 엔진 확인
- [ ] PostHog: 제품·모델 개발 사용 옵트아웃, 요금제(이벤트 1년), 프로젝트 지역 US 확인
- [ ] GA4: 데이터 보존 기간(2/14개월)과 데이터 공유 설정을 확인하고 공유를 최소로 줄인다
- [ ] pyannote 처리 지역 EU를 다시 확인해 기록한다
- [ ] 결과를 `docs/integration.md` 「확인 결과」 절에 값·확인일·확인자로 덧붙인다

## 안 하는 것

- 코드 변경: I01
- Vercel·Slack·Grafana 설정: 처리방침에 필요하면 I14에서 확인

## 완료 기준

- [ ] `docs/integration.md`에 네 사업자의 확인 결과가 기준일과 함께 있다
- [ ] OpenRouter·PostHog의 학습·로깅 관련 토글이 꺼진 화면을 확인자가 확인했다

## 관련 문서

- PRD: `projects/PRO-69-데이터-보관-최소화와-계정-워크스페이스-삭제/prd.md`
- 프로젝트 문서: `docs/integration.md`, `docs/baseline.md`
