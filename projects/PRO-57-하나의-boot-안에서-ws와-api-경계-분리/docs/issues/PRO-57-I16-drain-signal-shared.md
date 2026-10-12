---
draftId: PRO-57-I16
title: 드레인 신호 타입의 공용 위치 — api SSE · realtime 노트 구독이 공유하는 신호
repository: heymoa-server
dependsOn: [PRO-57-I09, PRO-57-I10]
---

# PRO-57-I16 — 드레인 신호 타입의 공용 위치 — api SSE · realtime 노트 구독이 공유하는 신호

## 배경

ALB 해제 판정 뒤 발행하는 드레인 신호 타입은 realtime 의 노트 토픽 인터셉터와 api 의 채팅 SSE 펌프가 함께 소비한다. 발행 쪽(전사 드레인 스케줄러)은 같은 주기에서 전사 부착 이전(`drainAll`)도 맡고 ECS 조회 클라이언트는 이 스케줄러와 전사 스트림 계층만 쓴다. 둘은 realtime 으로 함께 가고(I31) 한 모듈만 쓰는 어댑터는 그 모듈에 둔다는 결정과도 맞으므로, 공용은 신호 타입뿐이다.

## 하는 것

- [ ] 신호 타입의 최종 위치를 정한다(I10 이 공용 위치로 옮기지 않고 남겨 둔 타입이다). 두 소비자가 그 위치만 import 하게 한다
- [ ] 발행 쪽(스케줄러·ECS 클라이언트)은 전사 쪽에 그대로 두어 I31 이 realtime 으로 옮기게 한다. 대상 그룹 같은 설정 값은 환경 값으로 받는 현재 방식을 유지한다
- [ ] 단일 jar 에서 신호 한 번이 노트 구독 종료와 SSE 선제 종료를 모두 일으키는 통합 시험을 둔다
- [ ] `ContextClosedEvent` 를 받는 두 리스너(전사 드레인 스케줄러의 종료 시 드레인, 채팅 스트림 펌프의 종료 창 예약)의 실행 순서를 착수 때 측정해 기록하고 그 순서를 `@Order` 로 고정한다. 실행 순서는 빈 등록 순서가 정하는데 모듈 컷이 그 순서를 바꿀 수 있다. 종료 드레인은 호출 스레드를 오래 막으므로 펌프의 종료 창 예약이 그보다 먼저 돌아야 열린 SSE 가 종료 전에 흩어 닫힌다. 측정한 현재 순서가 그렇지 않으면 고치지 않고 이슈 댓글로 보고한다(동작 변경은 이 프로젝트 범위 밖이다)
- [ ] 이 초안이 바꾸는 규칙 문서 문장을 같은 PR 에서 고친다

## 안 하는 것

- 드레인 시간 값 변경
- 스케줄러·ECS 클라이언트의 이동(I31)
- 스케줄러에서 `drainAll` 호출과 신호 발행을 가르는 일(경우마다 통지 시간이 달라 가르면 녹음 이전 타이밍이 바뀐다)

## 완료 기준

- [ ] `rg -l 'LoadBalancerDrainingEvent' src/main/kotlin` 이 가리키는 모든 파일이 같은 한 위치를 import 한다
- [ ] 단일 jar 통합 시험이 신호 한 번에 노트 구독 종료와 SSE 선제 종료가 함께 일어남을 확인한다
- [ ] 전사 드레인 스케줄러 단위 테스트가 기준선과 같은 결과를 낸다(기존 불안정 테스트는 기준선 목록으로 구분한다)
- [ ] 두 종료 리스너의 실행 순서가 `@Order` 로 고정돼 있고 그 순서를 단언하는 시험이 있다(이동 전과 같은 순서)
- [ ] 기준선 대조(`docs/qa.md`)를 통과한다

## 관련 문서

- PRD: `projects/PRO-57-하나의-boot-안에서-ws와-api-경계-분리/prd.md`
- 프로젝트 문서: `docs/architecture.md`, `docs/qa.md`

## 구현 기록

Linear 이슈 본문·댓글에만 있던 것을 옮긴다(2026-10-07, 250건 한도 정리). 날짜는 모두 2026-10-07 이다.

### APP-966

- PR: heymoa-server#372(프로젝트 브랜치 커밋 `12a4f3dd`).
- `LoadBalancerDrainingEvent` 를 `common/application` 에서 `shared/application/event` 로 `git mv` 했다. `rg -l LoadBalancerDrainingEvent src/main/kotlin` 4개 파일(타입·발행 1·구독 2)이 모두 같은 위치를 import 한다. 발행 쪽(스케줄러·ECS 클라이언트)은 그대로 뒀다.
- `ContextClosedEvent` 리스너 순서 측정: 이동 전 `AgentChatStreamPump.onShutdown` → `TranscriptionDrainScheduler.onShutdown` 으로 이슈가 요구한 순서(펌프 먼저)와 같아 보고할 어긋남이 없었다. 펌프에 `@Order(LOWEST_PRECEDENCE - 1)`, 드레인에 `@Order(LOWEST_PRECEDENCE)` 로 고정했다.
- 시험: `DrainSignalIT` 는 신호 한 번에 실제 STOMP 노트 구독 소켓이 닫히고 펌프 `closeWindow` 가 예약됨을 확인한다. `ShutdownListenerOrderTest` 는 펌프의 `@Order` 를 지우면 실패함을 확인했다.
- `EventTimingScanner` 가 `LOWEST_PRECEDENCE - n` 꼴을 읽게 고쳤다(기존 정규식은 `- 1` 을 1로 읽었다). 기준 파일 `event-listener-timing.txt` 의 `ContextClosedEvent` 줄을 「@Order 로 고정」으로 갱신하고 `architecture.md` 에 `@Order` 고정 기준 한 항목을 더했다.
- 검증: rebase 후 `./gradlew spotlessCheck build` 통과(4분 33초). 허용 목록 변화 없음, 테스트 목록 감소·개명 0.
- 설계와 달라진 것: 숫자 `@Order(1)`·`(2)` 대신 `LOWEST_PRECEDENCE` 기준으로 고정했다. 숫자를 쓰면 두 리스너가 `@Order` 없는 스프링 인프라 리스너 앞으로 가기 때문이다. 결과적으로 이동 전과 달라진 것은 펌프가 인프라 리스너보다 앞서게 된 것 하나이고, 펌프는 닫기 창 값만 적어 영향이 없다고 판단했다. SSE 쪽 통합 단언은 실제 SSE 연결에 AI·Valkey 스트림이 필요해 펌프 private 필드 `closeWindow` 를 리플렉션으로 읽는다.
- 남은 일: `baseline/listeners.txt`(I01 산출물)와 `listeners.sh compare` 가 `AgentChatStreamPump#onShutdown`·`TranscriptionDrainScheduler#onShutdown` 두 줄의 `order=@Order(...)` 차이를 낸다. 예상된 차이이며 기준선 파일은 건드리지 않았고 갱신 시점은 모듈 컷 단계(I31 근처)에서 정한다. `DrainSignalIT` 의 소켓 종료 대기에 최대 약 10초가 든다.
