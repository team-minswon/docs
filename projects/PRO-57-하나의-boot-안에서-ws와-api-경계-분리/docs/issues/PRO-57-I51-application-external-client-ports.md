---
draftId: PRO-57-I51
title: application 의 외부 클라이언트 직접 의존 끊기 — ai · 화자 분리 · 도구 연동 · 채팅 스트림 · 인증 흐름 포트
repository: heymoa-server
dependsOn: [PRO-57-I08]
---

# PRO-57-I51 — application 의 외부 클라이언트 직접 의존 끊기 — ai · 화자 분리 · 도구 연동 · 채팅 스트림 · 인증 흐름 포트

## 배경

application 이 외부 호출·저장소 구현 클래스를 직접 import 한다: ai 요청 읽기·쓰기(분석·프로젝트 요약·채팅), 화자 분리 외부 API 클라이언트, 도구 연동의 토큰·상태 처리, 채팅 스트림 저장소, 인증 흐름의 Spring Data 저장소, 제안 릴레이 잠금. 목록은 `rg -P -l '^import com[.]heymoa[.](?!common)[a-z]+[.]infra[.](?![A-Za-z0-9_.]*(Properties|EXECUTOR|SCHEDULER|Metrics|LifecycleLog))' src/main/kotlin/com/heymoa/*/application` 로 얻는다. 전사 런타임이 쓰는 음성 인식·ECS 클라이언트는 realtime 안에서 함께 이동하므로 포함하지 않는다.

## 하는 것

- [ ] 대상 클래스마다 공용 계층이 소유하는 포트로 바꾸고 구현은 어댑터 쪽 기존 위치에 둔다. 한 모듈만 쓰는 구현의 모듈 이동은 I28 이 맡는다
- [ ] 외부 호출 경계 로그(시작·응답 줄)와 예외·재시도 동작은 바꾸지 않는다
- [ ] 이 초안이 바꾸는 규칙 문서 문장을 같은 PR 에서 고친다

## 안 하는 것

- 어댑터 동작 변경과 위치 이동
- 설정 타입(I18)·지표·로그 보조(I50)·`com.heymoa.common` 아래 타입(I20)
- 전사 런타임(음성 인식·ECS 클라이언트를 쓰는 스트림 계층)의 의존 해소
- 외부 호출 경계 로그를 남기는 인터셉터의 시작·응답 줄 수정

## 완료 기준

- [ ] 위 `rg` 명령의 결과에 realtime 안에서 함께 이동하는 전사 런타임 파일만 남는다
- [ ] 외부 어댑터를 검증하는 기존 통합 테스트(목 서버·에뮬레이터·Redis)가 이동 전후 통과한다
- [ ] 외부 호출 경계 로그 두 줄을 단언하는 시험이 통과한다
- [ ] 기준선 대조(`docs/qa.md`)를 통과한다

## 관련 문서

- PRD: `projects/PRO-57-하나의-boot-안에서-ws와-api-경계-분리/prd.md`
- 프로젝트 문서: `docs/architecture.md`, `docs/qa.md`, `docs/risks.md`

## 위험과 열린 질문

대상이 여러 도메인(채팅·분석·인증·화자 분리·연동·프로젝트·제안)에 걸친다. 착수 때 겹침이 크면 ai 계열과 나머지로 나눠 두 PR 로 올릴 수 있으나 새 포트의 이름·위치 규칙은 이 초안의 spec 에서 한 번에 정한다. 분석 콜백 처리는 I14 가 같은 파일을 바꾼다.
