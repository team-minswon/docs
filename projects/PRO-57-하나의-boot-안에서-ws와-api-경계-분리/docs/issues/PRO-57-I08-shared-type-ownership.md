---
draftId: PRO-57-I08
title: 공용 타입의 소속 정리 — 예외 · 열거형 · 값 객체 · 설정 타입
repository: heymoa-server
dependsOn: [PRO-57-I04]
---

# PRO-57-I08 — 공용 타입의 소속 정리 — 예외 · 열거형 · 값 객체 · 설정 타입

## 배경

예외, 열거형, 값 객체, 설정 타입이 이를 만든 도메인에 있고 다른 도메인이 import 한다(전사가 분석이 소유한 예외를 던지고, 분석이 프로젝트가 소유한 열거형·값 객체를 import 한다). 도메인 사이 순환의 상당 부분이다.

## 하는 것

- [ ] 다른 도메인이 쓰는 타입(예외, 열거형, 값 객체, 설정 타입)을 소유가 맞는 도메인이나 공용 위치로 옮긴다. 대상은 I04 허용 목록 중 타입 이동으로 해소되는 항목으로 한정한다
- [ ] 공용 위치의 패키지 이름과 하위 구조를 이 이슈에서 한 번 정해 `harness/rules/architecture.md` 에 적는다. 모듈 이동 단계(I21~I33)는 패키지명을 바꾸지 않으므로 이후 이슈(I09·I10 등)가 같은 이름을 쓴다
- [ ] 클래스를 전체 이름 문자열로 적은 곳(JPQL, `select new`)은 컴파일러가 못 잡으므로 옮기는 타입이 거기 있으면 같은 PR 에서 문자열을 고친다. 문자열 안의 `com.heymoa.` 를 `rg` 로 먼저 목록화한다
- [ ] 로거를 선언한 클래스는 옮기지 않는다(운영 대시보드가 로거 이름에 의존한다)
- [ ] 이 초안이 바꾸는 규칙 문서 문장을 같은 PR 에서 고친다

## 안 하는 것

- 이벤트 타입 이동
- 호출을 포트로 바꾸는 일

## 완료 기준

- [ ] I04 허용 목록에서 타입 이동으로 해소되는 항목이 빠진다
- [ ] 로그 의존 목록(`harness/rules/logging.md`)에 있는 로거 이름이 바뀌지 않았다
- [ ] JPQL·`select new` 문자열 안의 `com.heymoa.` 참조가 모두 실재하는 클래스를 가리키고 영속 통합 테스트가 통과한다
- [ ] 공용 위치 패키지 이름이 `harness/rules/architecture.md` 에 적혀 있다
- [ ] 예외 매핑 소스 스캔 테스트가 통과한다
- [ ] 기준선 대조(`docs/qa.md`)를 통과한다

## 관련 문서

- PRD: `projects/PRO-57-하나의-boot-안에서-ws와-api-경계-분리/prd.md`
- 프로젝트 문서: `docs/architecture.md`, `docs/qa.md`, `docs/risks.md`

## 위험과 열린 질문

예외 매핑을 소스 스캔으로 검사하는 테스트가 새 위치를 읽는지 확인한다.

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-10-08, 250건 한도 정리).

### APP-981 (heymoa-server#366, 프로젝트 브랜치 squash)

- 공용 위치를 새 패키지 `com.heymoa.shared`(`domain/`: 열거형·값 객체, `application/exception/`: 예외, `application/`·`infra/`: 후속 이슈용 자리)로 정하고 `harness/rules/architecture.md` 에 적었다. `common` 에 두지 않은 이유는 APP-988(common 해체 1)이 `common` 의 `domain` 을 비우고 APP-986 이 `common` 을 해체하기 때문이다. `BoundaryRuleTest` 의 층 순서에 `common` 바로 위로 `shared` 를 넣었다(예외가 `common` 의 `BaseException` 을 상속).
- 8파일을 `git mv` 로 옮겼고 내용 변경은 `package`·`import` 줄뿐이다: `ProjectNotFoundException`·`MeetingAlreadyEndedException`(→ `shared.application.exception`), `ParticipantNotInNoteException`(→ `note`), `InvalidDesktopAuthException`(→ `integration`), `KnowledgeReference`·`KnowledgeTaskStatus`·`TranscriptionSessionStatus`·`TranscriptionSessionEndReason`(→ `shared.domain`), `KnowledgeNodeOrigin`(→ `analysis`).
- 후방 import 허용 목록이 72줄에서 53줄로 줄었다(추가 0). `transcription→analysis` 쌍은 사라졌다.
- 문자열 참조 점검: 옮긴 타입을 가리킨 JPQL 5곳과 전체 이름 표기 1곳(`TranscriptionSessionJpaRepository`)을 `com.heymoa.shared.domain.…` 으로 고쳤고 영속 통합 테스트가 통과한다. 옮긴 파일에 로거 선언이 없어 로거 이름은 불변이고 `BaseExceptionMappingTest` 는 새 위치를 읽어 통과한다.
- 범위 판단: `MeetingAxis` 는 옮겼다가 되돌렸다(`AudioGaps`·`CaptureContract` 를 참조해 옮기면 `transcription`↔`note` 순환이 생김). `DiarizationProperties` 는 APP-974 몫, `MeetingAnalysisFlowStatus` 는 APP-984 몫으로 남겼다.
- 검증: APP-969 위에서 다시 맞춘 전체 `./gradlew spotlessCheck build` 통과(3분 10초). 기준선 대조(계약 해시·리스너·인벤토리 동일, 테스트는 늘어난 시험만).
- 설계 판단: `KnowledgeNodeOrigin` 을 `analysis` 로 둔 것이 APP-952 설계와 어긋나면 패키지만 바꾸는 기계적 이동으로 다시 옮기면 된다.
- 남은 위험: `shared/domain` 에 `@Embeddable`(`KnowledgeReference`)이 있어 영속 분리(APP-976~)가 이 파일도 함께 다뤄야 한다(APP-991 에서 처리됨). 병행 브랜치가 옛 패키지로 import 하면 병합 때 import 한 줄을 고쳐야 한다.
