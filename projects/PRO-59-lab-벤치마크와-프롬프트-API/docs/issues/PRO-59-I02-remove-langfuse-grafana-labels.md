---
draftId: PRO-59-I02
title: Langfuse 제거와 Grafana 프롬프트 버전 관측
repository: heymoa-ai
dependsOn: [PRO-59-I01]
---

# PRO-59-I02 — Langfuse 제거와 Grafana 프롬프트 버전 관측

## 배경

운영 Langfuse는 사용량 한도로 꺼져 있지만, 코드에는 Langfuse 콜백, `LangfusePrompts`, drift 대조, 점수 보고, 세션 묶음이 남아 있다. `benchmarks/`와 `tests/evaluation/`도 Langfuse production 프롬프트를 읽는 경로를 갖고 있다. 그래서 "어느 프롬프트 버전이 이 호출을 만들었나"를 지금은 어디서도 볼 수 없다. 이 작업이 끝나면 Langfuse 의존이 0이 되고, Grafana에서 버전별 호출과 토큰을 본다.

## 하는 것

- [ ] Langfuse 콜백, `LangfusePrompts`·`ProductionPrompts`, drift 대조, 점수 보고, `langfuse_session_id`, 설정 키, 패키지를 지운다
- [ ] 모델 호출 수·토큰 메트릭에 프롬프트 이름과 버전 해시 라벨을 단다. 지연 히스토그램에는 달지 않는다
- [ ] 모델 호출 span에 모델, 토큰, 프롬프트 이름과 버전 해시를 속성으로 단다. 본문은 싣지 않는다
- [ ] `benchmarks/`와 `tests/evaluation/`의 프롬프트 원천을 yml 또는 지정한 버전으로 바꾼다
- [ ] 운영 개요 대시보드 ai 행에 버전별 호출·토큰 패널과 yml 대체 패널을 더한다. 활성 시계열 경고를 건다

## 안 하는 것

- 프롬프트·응답 본문 전송: PRD의 안 하는 것
- 새 대시보드: 기존 ai 행에 패널만 더한다
- ADR 정리: docs 레포의 대체 ADR은 마감 단계에서 반영한다

## 완료 기준

- [ ] `grep -rni langfuse src benchmarks tests pyproject.toml .github`가 0건이다(문서의 경위 서술 제외)
- [ ] 운영 배포 뒤 Grafana에서 프롬프트 이름·버전 해시 라벨로 호출 수와 토큰을 조회할 수 있다
- [ ] 배포 전후 활성 시계열 증가분을 기록하고, 한도 경고가 울리지 않는다
- [ ] 검사 넷과 `pair` 짝 검사 통과

## 관련 문서

- PRD: `projects/PRO-59-lab-벤치마크와-프롬프트-API/prd.md`
- 프로젝트 문서: [`observability.md`](../observability.md), [`rollout.md`](../rollout.md)
