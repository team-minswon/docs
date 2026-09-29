# 실시간 전사·에이전트 채팅 코드 책임 분리

> 동작을 바꾸지 않고, 한 클래스·파일이 한 책임을 지게 나눈다. 동작이 틀린 두 곳만 고친다.

- 이슈: [APP-747](https://linear.app/minswon/issue/APP-747)
- 프로젝트: [PRO-51 실시간 전사 끊김 복구](../../prd.md)
- 영향받는 서비스: heymoa-server · heymoa-web · heymoa-ai
- 계약 변경: 있음 — 노트 토픽 구독 거절 사유에 `UNAVAILABLE` 추가(`contracts/specs/asyncapi-web-server.yml`, docs#114). 설계와 달라진 것
- 근거 계약·ADR: `contracts/specs/openapi3-ai.yml`(ai 채팅 요청 모양은 바꾸지 않는다)
- 읽은 문서: docs `origin/main @ a6693e6`
- 구현: heymoa-server PR #291 (머지 `28245589`) · heymoa-ai PR #188 (머지 `44078f7a`) · heymoa-web `e622da2`(dev·main)

## 문제

검토는 읽기만 했다. 줄 수는 스크립트로 셌고, 동작 결함은 코드 경로를 따라 확인했다(재현은 테스트로 한다).

| 저장소 | 몰린 곳 | 크기 |
|---|---|---|
| server 전사 | `TranscriptionStreamHandler` 안 `Attachment` 가 라우팅·원점·주인 재확인·발화 저장·넘김 양쪽을 쥔다 | 파일 2,038줄, 내부 클래스 952줄 |
| server 전사 | 부착을 끝내는 길 일곱이 같은 단계를 각자 적는다 | 7곳 |
| server 채팅 | ai 프레임 파서 세 벌, 이벤트 이름 상수 네 곳. `ToolApprovalEventHandler` 가 파싱·행·승인 기록·계측 | 343줄 |
| web | 실패 종류를 한국어 문자열 `includes` 로 가른다. 녹음 provider 와 채팅 패널이 상태를 흩어 쥔다 | 1,079줄 · 약 1,450줄 |
| ai | 에러 → lane 상태 사다리가 다섯 벌, 결과 타입 넷 | 5곳 |
| 전부 | 주석이 경위·이슈 번호·굵게로 서술한다. 틀린 주석이 있다 | server 채팅 28% |

동작 결함 둘:

- server `NoteTopicSubscriptionInterceptor.isMember` 가 모든 예외를 NOT_MEMBER 로 본다. 구독 순간 DB 가 흔들리면 사용자는 권한 없음 통지를 받는다. 같은 파일의 재검증은 인프라 장애를 구분한다.
- ai live lane 의 `_nothing_new` 는 `max_sequence <= watermark` 일 때만 건너뛴다. 배치가 아직 안 찬 꼬리는 매 틱 다시 읽는다.

## 설계

원칙: **옮기기와 동작 변경을 섞지 않는다.** 옮기는 변경은 기존 테스트가 그대로 통과해야 하고, 동작 변경은 결함 둘뿐이다.

**server 전사**
- `Attachment` 를 최상위 파일로 옮기고, 같은 모니터를 쓰는 조각 라우팅·캡처 원점·주인 재확인은 한 클래스로, 발화 누적·저장·송출은 다른 클래스로 뗀다. 발화 쪽은 부르는 쪽이 `branch.lock` 을 쥔다는 규율을 그대로 둔다.
- 넘김은 보내는 쪽과 받는 쪽 두 클래스로 나눈다. 세션 행의 넘김 컬럼 UPDATE 는 넘김 전용 핸들러로 옮긴다.
- 끝내는 길 일곱은 합치지 않는다. 공통 세 단계(업체 마무리 → 넘김 끝 → 밀린 발화 저장)만 한 함수로 묶는다.
- 「회의 행 → 세션 행」 잠금 순서는 헬퍼 하나가 지킨다.
- 도메인이 쓰는 `Token` 은 도메인 쪽 타입으로 옮긴다.

**server 채팅**
- ai 프레임은 한 번만 파싱해 sealed 타입으로 바꾼다. 이벤트 이름 상수와 경고 로그도 그 파서에 둔다.
- 행 만들기는 `TurnRows` 로, 승인 행 기록은 작은 컴포넌트로 남긴다. 호출 순서 규칙을 주석이 아니라 호출 구조가 지키게 한다.
- ai 호출 조립은 `DispatchAgentChatHandler` 가 크리덴셜·표시 이름을 직접 꺼내 인자를 줄인다. ai 요청 JSON 모양은 바꾸지 않는다.
- 커밋 뒤 실행 헬퍼는 공용 하나.

**결함**
- `isMember` 와 재검증을 하나의 판정으로 합친다. 인프라 장애는 권한 없음이 아니라 재시도 가능한 거절로 처리한다.
- ai 는 `(watermark, max_sequence)` 가 같고 배치가 아직 안 찼으면 행을 다시 읽지 않는다. 시간 조건(`select_batch` 의 대기 상한)이 차면 읽는다.

**web**
- 실패 종류는 enum 과 `detail` 로 넘긴다. 문구는 표시하는 곳에서만 만든다.
- 녹음 상태는 reducer 하나로, 채팅 턴은 `useChatTurn` 훅으로 모은다. lease·탭 ID, 노트 이벤트 reducer, 전사 선택자는 `lib/` 의 순수 함수로 옮긴다.

**ai**
- 에러 → lane 상태는 표 하나에서 읽는다. 보고서 조립과 검증의 중복을 하나로 줄인다. 죽은 코드를 지운다.

**주석**: 코드가 스스로 못 말하는 불변식만 남긴다. 이슈 번호·결정 번호·경위·굵게는 지운다.

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| 끝내는 길 일곱을 한 함수로 합친다 | 순서 차이가 의도다(finish/close, seal 여부, 스레드). 합치면 플래그가 늘어 더 읽기 어렵다 |
| 저장소마다 이슈를 나눈다 | 한 검토에서 나온 한 흐름이다. PR 은 저장소마다 하나 |
| 주석을 통째로 지운다 | 잠금·스레드 불변식 주석은 코드가 못 말한다. 지우면 다음 수정이 깨뜨린다 |
| 넘김을 따로 이슈로 미룬다 | handler 의 약 35% 가 넘김이라 빼면 분리가 반쪽이다 |

## 범위 밖

- `lastChunkAt` 호환, `requireSessionOwner` 의 null 허용 삭제 — 운영 DB 확인 뒤
- 채팅 히스토리 조회 트랜잭션 안 Redis 읽기, 발화 저장이 `branch.lock` 을 쥔 채 DB 를 부르는 것 — 동작을 바꾸는 판단
- 주석 말투 규칙

## 실패와 되돌리기

- 옮기기 실수는 기존 테스트(server `TranscriptionStreamHandlerTest` 등)와 운영 12노트 녹음 중 배포 판에서 드러난다. 재부착 시간·공백·중복을 이전 판과 비교한다.
- 되돌리기는 저장소마다 squash 커밋 하나의 revert 다. 데이터 모양을 바꾸지 않으므로 되돌릴 수 없는 지점은 없다.

## 열린 질문

- 없습니다

## 성공 기준

- [x] 구독 순간 DB 장애에서 권한 없음 통지가 가지 않는다(테스트) — 빨강 먼저 확인, 새 사유 `UNAVAILABLE`
- [x] 배치가 안 찬 꼬리를 틱마다 다시 읽지 않는다(테스트) — 빨강 먼저 확인
- [x] 저장소마다 검증 명령 전문 통과 — server build 2,150 · web vitest 1,902 · e2e 71 · ai 단위 2,826 · 통합 389
- [x] 운영 동시 12노트 녹음 중 롤링 1·stop-task 1 에서 재부착·공백·중복이 이전 판과 같거나 낫다 — td:53→54 롤링 + 새 태스크 stop-task: 넘김 23번, 재부착 최대 1.25초(3초 이내 23/23), 공백 0, 깨짐·유실 0, ERROR 0

## 구현 기록

- 운영 반영: server td:54 · ai td:27 · web Vercel(2026-09-28). 근거는 Linear 완료 댓글(09-28 17:50 UTC).
- server 전사: `TranscriptionStreamHandler` 2,038줄 → 833줄. 부착·조각 라우터·발화 기록기·넘김 송신/수신·넘김 DB 핸들러·잠금 순서 헬퍼로 나눴다.
- server 채팅: ai 프레임 파서를 하나로, `ToolApprovalEventHandler` 를 `TurnRows`·`ToolApprovals` 로 나눴다. 커밋 뒤 실행은 공용 하나.
- web: 실패 종류를 enum 으로, 녹음은 reducer, 채팅은 `useChatTurn`(`personal-chat` 1,814줄 → 708줄).
- ai: 실패 → lane 상태 표 하나, 검증 한 겹, 죽은 코드 삭제.
- 운영 판에서 server SQL 초당 168 → 118, ai 전사 조회 초당 4.23 → 3.05.
- 시험 데이터는 server·ai DB 와 S3(2,437개, 381MB)에서 지우고 0건·고아 0 을 다시 셌다.

| 설계와 달라진 것 | 내용 |
|---|---|
| 구독 장애 사유 | 기존 `TOO_MANY_SUBSCRIBERS` 를 빌리지 않고 새 사유 `UNAVAILABLE`. web 을 먼저 배포했다 |

범위에서 뺀 것: `lastChunkAt` 호환 삭제, `requireSessionOwner` null 허용 삭제, `branch.lock` 을 쥔 채 저장하는 구조, 채팅 히스토리 트랜잭션 안 Redis 읽기, ai 결과 타입 넷 통합, 이벤트마다 Valkey EXISTS.

이슈로 만들지 않은 관찰 넷:

- stop-task 한 새 태스크가 ALB draining 을 40초 안에 보지 못했다(WARN 1건). 원인 모름
- stop-task 뒤 세션 12개가 한 태스크로 몰렸다
- `transcription_handover_alive` 행이 넘김을 겪은 세션마다 남는다
- 테스트 `LogCapture` 가 가끔 빨갛다(flaky)
