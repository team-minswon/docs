---
draftId: PRO-57-I09
title: 이벤트 타입의 공용 위치 이동
repository: heymoa-server
dependsOn: [PRO-57-I05, PRO-57-I08]
---

# PRO-57-I09 — 이벤트 타입의 공용 위치 이동

## 배경

이벤트 타입이 발행·구독하는 도메인 쪽에 흩어져 있다. 이동하면서 리스너 처리 시점이 바뀌면 정합성이 깨진다.

## 하는 것

- [ ] I04 허용 목록에서 이벤트 타입 import 때문에 허용된 항목의 이벤트 타입을 공용 위치로 옮기고 리스너는 반응하는 쪽에 둔다. 동기 리스너는 이동 뒤에도 같은 트랜잭션 안에서 돈다. 옮기는 타입이 JPQL·`select new` 문자열에 전체 이름으로 적혀 있으면 같은 PR 에서 문자열을 고친다(I08 과 같은 `rg` 로 확인한다)
- [ ] 이벤트가 싣는 payload 타입(투영·값 객체와 그것들이 쓰는 열거형)을 함께 옮긴다. 안 옮기면 공용 위치의 이벤트가 `analysis`·`proposal` 을 거꾸로 import 한다. 값 객체가 엔티티를 참조하면 엔티티가 공용 위치로 끌려가므로 그 보조 함수를 값 객체에서 가른다(예: `RelationKey` 의 `open(events)` 는 `RelationEvent` 엔티티를 참조하는데 노트 토픽 리스너가 쓰는 것은 키 값 셋뿐이다)
- [ ] 이벤트가 구현하는 노트 토픽 이벤트 기반 타입의 위치를 이 이슈에서 정한다

## 안 하는 것

- 처리 시점 변경, 아웃박스 도입

## 완료 기준

- [ ] I05 의 기준선 테스트가 이동 전후 같은 결과를 낸다
- [ ] I04 허용 목록에서 이벤트 타입 import 때문에 허용된 항목이 빠진다
- [ ] 옮긴 이벤트와 payload 타입이 `analysis`·`proposal` 패키지를 import 하지 않는다(`rg` 로 확인)
- [ ] 노트 토픽 리스너와 메시지(`note/presentation/ws`)가 `analysis`·`proposal` 의 `application`·`domain` 패키지를 import 하지 않는다(`rg -l 'import com[.]heymoa[.](analysis|proposal)[.](application|domain)' src/main/kotlin/com/heymoa/note/presentation/ws` 결과가 없다)
- [ ] 기준선 대조(`docs/qa.md`)를 통과한다

## 관련 문서

- PRD: `projects/PRO-57-하나의-boot-안에서-ws와-api-경계-분리/prd.md`
- 프로젝트 문서: `docs/architecture.md`, `docs/qa.md`

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-10-07, 250건 한도 정리). 날짜는 모두 2026-10-07 이다.

### APP-984

- PR: heymoa-server#368(프로젝트 브랜치 squash `11491531`, APP-988 위로 rebase 해 import 충돌을 푼 뒤 `./gradlew spotlessCheck build` 통과 4분 11초).
- `git mv` 18개로 `com.heymoa.shared` 로 옮겼다. 노트 토픽 이벤트 4종(`MeetingAnalysisChangedEvent`·`ProposalChangedEvent`·`RelationChangedEvent`·`TranscriptAnalysisRunAppliedEvent`)은 `shared/application/event`, 투영·`MeetingAnalysisFlow` 는 `shared/application/dto`, 열거형 10개와 `RelationKey` 는 `shared/domain`. 내용 변경은 package·import 줄뿐이다.
- `NoteTopicEvent` 기반 타입의 위치: `shared` 는 도메인을 import 할 수 없어 인터페이스 하나만 `note` 에서 갈라 `shared.application.event` 로 옮겼고, 노트 이벤트들은 `note` 에 남아 이를 import 한다.
- `RelationKey.open(events)` 가 `RelationEvent` 엔티티를 참조해 엔티티가 공용 위치로 끌려오므로 `RelationEvent.open`(companion)으로 옮겼다(본문 그대로, 호출 2곳 수정).
- 검증: `shared` 가 `analysis`·`proposal` 을 import 하지 않고(rg 0건), 노트 토픽 리스너·메시지가 `analysis`·`proposal` 의 `application`·`domain` 을 import 하지 않는다. 후방 import 허용 목록 49→44줄(새 줄 0). 이벤트 처리 시점 기준선 테스트·계약 해시·리스너 목록·인벤토리 동일, 문자열 참조 고칠 곳 없음.
- 설계와 달라진 것: 없다.
- 남은 위험: `shared.application.dto` 가 도메인 투영 4종을 갖게 되어 APP-952·970 에서 읽기 포트로 다시 정리할 수 있다(패키지만 바뀐다). `note/presentation/ws` 가 `presentation.api.dto` 를 import 하는 것은 I17(APP-970) 몫으로 남았다. 병행 브랜치가 옛 패키지나 `RelationKey.open` 을 쓰면 병합 때 컴파일이 깨진다(import 한 줄 수정).
