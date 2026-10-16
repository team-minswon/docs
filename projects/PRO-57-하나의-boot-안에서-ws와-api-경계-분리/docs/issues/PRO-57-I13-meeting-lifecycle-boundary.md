---
draftId: PRO-57-I13
title: 회의 생애주기 경계 — 노트 · 녹음 세션 · 회의 종료 유스케이스
repository: heymoa-server
dependsOn: [PRO-57-I05, PRO-57-I06, PRO-57-I11]
---

# PRO-57-I13 — 회의 생애주기 경계 — 노트 · 녹음 세션 · 회의 종료 유스케이스

## 배경

회의 종료 유스케이스가 분석 패키지에 있으면서 노트·전사 서비스를 여럿 조율하고, 전사가 노트의 상태(회의 시작·녹음 봉인)를 같은 트랜잭션에서 직접 바꾼다. 노트 → 세션 잠금 순서가 도메인 계약이고, 시작·종료·워치독은 저장소 정합을 트랜잭션 밖에서 먼저 한 뒤 짧은 잠금 구간을 연다. 노트와 세션은 한 애그리거트가 아니라 한 유스케이스 트랜잭션 경계다. 전사 → 노트 import 는 허용 방향이라 해소 대상이 아니고, 이 경계는 둘을 한 단위로 선언하는 일이다.

## 하는 것

- [ ] 회의 종료 유스케이스의 소속을 정한다. 회의 생애주기 쪽으로 옮기는 안과 제자리에 두고 경계만 표시하는 안 중 하나를 spec 이 고른다(로거 이름 제약은 위험 참고). 컨트롤러는 옮기지 않고 호출만 바뀐다
- [ ] 노트와 전사 세션을 함께 바꾸는 진입점(시작·종료·봉인·워치독 정산)과 잠금 순서(노트 → 세션)를 한곳에 적고, 노트·전사를 한 단위로 보는 선언을 경계 규칙 테스트(I04)에 반영한다
- [ ] 노트가 전사 세션을 읽는 남은 조회(세션 집계 조인)를 같은 경계 안 의존으로 선언한다
- [ ] 이 초안이 바꾸는 규칙 문서 문장을 같은 PR 에서 고친다

## 안 하는 것

- 잠금 순서·트랜잭션 범위 변경
- 이벤트 처리 시점 변경

## 완료 기준

- [ ] 회의 종료 유스케이스의 최종 위치와 근거가 spec 에 기록돼 있고 경계 규칙 테스트에 선언돼 있다
- [ ] I06 의 동작 테스트와 회의 종료·봉인 통합 테스트, 회의 종료 문서화 테스트가 이동 전후 같은 결과를 낸다
- [ ] I05 의 처리 시점 기준선 테스트가 이동 전과 같은 목록으로 통과한다
- [ ] 옮긴 클래스 중 로거를 선언한 것은 로그 의존 목록(`harness/rules/logging.md`)에 해당하지 않음을 확인한 기록이 있거나 패키지를 옮기지 않았다
- [ ] 경계 규칙 테스트에 노트·전사를 한 단위로 선언하는 규칙이 있고, 단위 밖으로의 후방 import 항목이 늘지 않는다
- [ ] 기준선 대조(`docs/qa.md`)를 통과한다

## 관련 문서

- PRD: `projects/PRO-57-하나의-boot-안에서-ws와-api-경계-분리/prd.md`
- 프로젝트 문서: `docs/architecture.md`, `docs/qa.md`, `docs/risks.md`

## 위험과 열린 질문

회의 종료 유스케이스가 로거를 선언하므로 패키지를 옮기면 로거 이름이 바뀐다. 프로젝트는 로거를 선언한 클래스의 패키지를 옮기지 않는 것이 기본이라, spec 은 두 안을 비교하고 `harness/rules/logging.md` 의 의존 목록과 Grafana 쿼리가 이 로거 이름을 쓰는지 확인한 근거를 남긴다. 옮기면 analysis 테스트 패키지의 시험과 문서화 테스트의 공용 목 설정이 바뀐다.

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-10-08, 250건 한도 정리).

### APP-947 (heymoa-server#376, 프로젝트 브랜치 squash `998e2d3a`)

- 선택: 회의 종료 유스케이스(`EndMeetingService`)는 `analysis` 에 제자리로 두고 경계만 표시하는 안을 골랐다. `harness/rules/logging.md` 의 대시보드 의존 목록에 이 클래스의 로그(`회의 종료 완료` INFO)가 없고, Grafana 대시보드 4개의 패널 쿼리 중 로거 이름을 쓰는 것은 `scope_name=~"com.heymoa.transcription.*"` 하나뿐이라 `analysis`·`EndMeetingService` 를 가리키는 쿼리가 없다. 옮겨도 깨지는 것은 없지만 얻는 것도 없고, 옮기면 analysis 테스트 패키지와 문서화 테스트 목 설정만 바뀐다.
- `BoundaryRuleTest`: `UNITS` 로 note·transcription 을 한 단위로 선언했다. 단위 안 import 는 후방으로 세지 않고 순환 검사는 단위를 한 노드로 본다. `MEETING_LIFECYCLE_ENTRYPOINTS` 에 시작·종료·봉인·워치독 정산 진입점을 선언하고 그 자리에 파일이 있는지 보는 테스트와 규칙 자체 테스트를 더했다(신규 3건).
- 허용 목록 `backward-imports.txt` 에서 4줄 삭제(`NoteQueryDaoImpl` 의 `MeetingAxis`·`QTranscriptionSession` 조인, `NoteTopicGauges`·`NoteTopicSubscriptionInterceptor` 의 `TranscriptionSocketRegistry`), 추가 0. note → project q-join 같은 단위 밖 항목은 그대로다.
- 진입점 표와 「잠그기 전 / 잠금 구간」 구분은 `NoteSessionLock.kt` KDoc(주석만, 동작 불변)에, `harness/rules/architecture.md` 에 「노트와 전사는 한 단위입니다」 절을 추가했다. 프로덕션 코드·기존 테스트 단언 변경 없음.
- 검증: 프로젝트 브랜치 head(`bca93771`) 위 rebase 후 `./gradlew spotlessCheck build` 통과(5분 54초). 기준선 대조에서 테스트 감소·개명 0, 계약 해시 동일. 리스너 대조(`listeners.sh compare`)는 6줄 차이이며 이 변경을 빼도 같은 6줄이다(APP-966 의 `@Order` 고정과 선행 이슈의 이동 탓, 기준선 갱신은 모듈 컷 단계에서 정한다). 인벤토리 대조는 main 코드가 주석 외에 바뀌지 않아 돌리지 않았다.
- 초안과 달라진 점: 없다.
- 남은 위험: 단위 선언이 note → transcription 소켓 레지스트리 import 도 허용 목록에서 가려 그 간선이 목록에서 사라진다(realtime 분리 때는 `RealtimeOwnershipRuleTest` 가 따로 본다).
