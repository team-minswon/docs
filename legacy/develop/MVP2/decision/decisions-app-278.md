# APP-278 판단 기록

에픽 [APP-278](https://linear.app/minswon/issue/APP-278) 자율 실행 중의 결정 로그.
형식과 판단 기준은 [`goal-prompt`](2026-07-29-app-278-goal-prompt.md) §자율 실행에 있다.

**적는 기준**: 갈림길이 있었고 한쪽을 골랐을 때만. 규칙이 이미 정한 것은 판단이 아니라 안 적는다.
*"아침에 이걸 왜 이렇게 했냐고 물을 만한가"*가 기준이다.

---

## 전역 결정

### D-00 · 실행 범위 — dev까지만 머지한다
- **고른 것**: 이슈마다 브랜치 → 검증 → codex 2회 → `dev` squash 머지. `main`은 안 건드린다
- **근거**: 사용자 지시. `dev`는 통합 브랜치라 squash 커밋 하나를 `revert`하면 되돌아간다
- **되돌리기**: `git revert <squash-sha>`

### D-01 · Pencil은 비교에 쓰고 제품 실측을 기준으로 삼는다
- **고른 것**: 연결된 `mvp.pen`의 기존 프레임을 비교하되, 디자인 판정은 MSW 실제 앱 실측을 기준으로 한다
- **대안**: APP-279 구현에 맞춰 캔버스 프레임도 함께 수정
- **근거**: 기준 2·5 — 기존 캔버스가 필요한 화면 구조를 이미 담고 있어 별도 편집이 제품 검증을 늘리지 않는다
- **되돌리기**: 해당 없음. 후속 화면이 기존 프레임과 달라질 때 해당 프레임만 갱신
- **뒤집힐 조건**: 실제 앱과 캔버스의 정보 구조가 달라져 구현 판단이 흔들릴 때

### D-02 · web을 먼저, server를 나중에
- **고른 것**: `APP-279 → 285 → 280` (web, 계약 무변) 다음에 `281 → 282 → 284 → 283`
- **대안**: 계약(281)을 먼저 깔고 시작
- **근거**: 기준 2 — 279가 MSW 뷰어 시드를 만들어야 280·285의 실측이 가능하다.
  그리고 web 셋은 계약을 안 건드려 server 작업과 충돌하지 않는다
- **되돌리기**: 순서 문제라 되돌릴 것이 없다

---

## 이슈별 결정

### D-03 · APP-279 · 서버 회의 상태와 로컬 녹음 상태의 역할을 나눈다
- **고른 것**: 서버 `active`는 뷰어 폴링·착지를, 로컬 녹음은 partial/final 병합과 즉시 대기 상태만 담당
- **대안**: 모든 실시간 동작을 로컬 녹음 상태로 유지 / 서버 상태만 사용
- **근거**: 기준 2·5 — 뷰어에게 로컬 세션은 없지만, 녹음 시작 직후 서버 재조회 전 구간에는 로컬 상태가 필요하다
- **되돌리기**: squash 커밋의 `TranscriptView` 상태 분리만 revert
- **뒤집힐 조건**: 서버가 뷰어용 push 이벤트를 제공해 폴링과 로컬 병합을 한 상태원으로 합칠 수 있을 때

### D-04 · APP-279 · 종료 전환은 읽던 전사를 유지한다
- **고른 것**: 뷰어가 읽던 전사를 유지하고 `기록과 요약 보기`를 눌러 아카이브로 이동. 공유 답변 중 누르면 턴 종료 뒤 이동
- **대안**: 회의 종료 즉시 아카이브 자동 전환
- **근거**: 기준 3 — 읽는 위치를 강제로 빼앗지 않으면서 다음 행동을 화면에 남긴다
- **되돌리기**: squash 커밋의 `NotePanel` 종료 전환 상태만 revert
- **뒤집힐 조건**: 실측에서 종료 안내보다 자동 전환이 이해·회수율을 높인다는 근거가 생길 때

### D-05 · APP-279 · 권한을 모를 때 제어 대신 재시도를 보인다
- **고른 것**: 노트 조회 실패 시 녹음 독은 숨기고 공용 `InlineRetry`로 실패 이유와 재시도를 표시
- **대안**: 권한을 모르는 동안 비활성 녹음 독 표시 / 아무것도 표시하지 않음
- **근거**: 기준 1·3·4 — 권한을 확인하기 전 제어를 노출하지 않고, 지속 실패는 기존 인라인 패턴으로 설명한다
- **되돌리기**: squash 커밋의 `NotePanel` 조회 실패 블록만 revert
- **뒤집힐 조건**: 인증 정보만으로 시작자 권한을 먼저 확정할 수 있을 때

### D-06 · APP-285 · 세로는 stack, 짧은 가로는 side-by-side
- **고른 것**: full 화면의 전사·챗봇 동시 표시는 유지하고, 세로 모바일은 bounded stack,
  `lg` 미만 landscape는 챗봇을 오른쪽 bounded column으로 배치
- **대안**: 모바일 탭 전환 / 접이식 챗봇 / 모든 좁은 화면을 고정 세로 분할
- **근거**: 기준 1·2·5 — §4.6의 동시 표시를 유지하면서 375×812은 전사 268.5px·겹침 0,
  812×375는 사라지던 전사를 71.5px로 복원했다. 새 상태·컴포넌트가 없다
- **되돌리기**: APP-285 squash 커밋의 `NotePanel` responsive class와 E2E만 revert
- **뒤집힐 조건**: 실제 모바일 사용에서 71.5px landscape 전사가 읽기 면으로 부족하다는 근거가
  생기면 landscape 전용 탭 전환을 별도 이슈로 검토

### D-07 · APP-280 · 동일한 side 녹음 복구 원인이 두 번째 리뷰에서도 실패해 막는다
- **고른 것**: APP-280을 `dev`에 머지하지 않고 `feature/app-280-side-meeting`에 보존한 채 다음 독립 이슈로 이동
- **대안**: 세션 없는 `failed`도 독을 남기는 한 줄을 추가하고 세 번째 검증 라운드 진행
- **근거**: 첫 Opus 라운드의 “side에서 failed 녹음 복구 조작 상실”을 고친 뒤, 두 번째 라운드가
  마이크 권한 거부처럼 서버 세션 생성 전 실패한 같은 복구 경로를 다시 P2로 판정했다.
  목표 프롬프트의 “동일 원인으로 리뷰가 두 번 실패하면 막힘 처리” 조건에 해당한다
- **복구 상태**: 전체 web 게이트는 76 files / 516 tests, lint, typecheck, build, E2E 20개까지 통과.
  남은 재현은 새 노트 생성 → side 이동 → 마이크 권한 거부 → `session=null`, `phase=failed`에서
  녹음 독과 `다시 시도`가 모두 사라지는 경로다
- **되돌리기**: feature 브랜치를 삭제하면 `dev`에는 영향이 없다
- **뒤집힐 조건**: 세션 없는 `failed`를 `showDock`에 포함하는 회귀 테스트와 최소 수정을 넣고,
  전체 게이트와 Opus 2개가 같은 라운드에서 모두 `NO_FINDINGS`를 낼 때

### D-08 · APP-281 · 회의 시작 시각은 최초 ACTIVE 전사 세션의 시작 시각이다
- **고른 것**: `meetingStartedAt`을 노트의 전사 세션 중 `startedAt`이 가장 이른 값으로 계산한다
- **대안**: 노트 생성 시각 / READY 세션 생성 시각 / 노트에 별도 시작 시각 컬럼 추가
- **근거**: 실제 음성 전사가 활성화된 시각만 회의 진행의 객관적 근거가 되고, 기존 데이터에서
  계산할 수 있어 마이그레이션과 이중 상태원이 없다
- **되돌리기**: `NoteQueryDao.findMeetingStartedAtByNoteId`와 응답 필드를 revert
- **뒤집힐 조건**: 제품이 REST 시작 요청 시각을 회의 시작으로 정의하면 노트 컬럼·마이그레이션·
  과거 데이터 backfill을 함께 설계

### D-09 · APP-281 · 현재 세션 부재는 권한 확인 뒤 200 + data null이다
- **고른 것**: 노트 멤버십을 먼저 확인하고 열린 세션이 없으면 성공 응답의 `data`를 null로 반환한다
- **대안**: 세션 부재를 404로 반환 / 세션 조회 뒤 권한 확인
- **근거**: 열린 세션 부재는 폴링의 정상 상태이고, 멤버십을 먼저 확인하면 노트 존재 여부를
  비회원에게 노출하지 않는다
- **되돌리기**: `GetCurrentTranscriptionSessionService`와 current endpoint를 revert
- **뒤집힐 조건**: 소비자가 부재를 오류로 처리해야 하는 명시적 API 정책이 생길 때

### D-10 · APP-281 · current 응답은 열린 세션 필드만 노출한다
- **고른 것**: 공용 세션 응답을 재사용하지 않고 READY·ACTIVE에 가능한 필드만 가진 전용 응답을 사용한다
- **대안**: 종료 필드와 COMPLETED·INTERRUPTED enum까지 가진 기존 세션 응답 재사용
- **근거**: 웹 계약 검증에서 current 응답의 `endedAt`·`endReason`이 구조상 항상 null이고 종료 상태는
  도달 불가능한 표면임이 드러났다. 전용 DTO 하나가 실제 런타임 상태를 가장 작게 표현한다
- **되돌리기**: `CurrentTranscriptionSessionResponse`를 제거하고 기존 응답으로 매핑
- **뒤집힐 조건**: current의 의미가 “가장 최근 세션”으로 바뀌어 종료 세션도 반환할 때

### D-11 · APP-281 · 만료된 READY 세션은 current에서 제외한다
- **고른 것**: READY의 `readyExpiresAt`이 지났으면 DB 상태 정리는 다음 lifecycle에 맡기되 조회에서는 null로 반환한다
- **대안**: READY 상태면 만료와 무관하게 반환 / 조회 트랜잭션에서 INTERRUPTED로 변경
- **근거**: 만료 READY는 STOMP 연결이 거절되어 소비자가 복구할 수 없는 유령 current가 된다.
  읽기 API에서 상태까지 변경하지 않아 트랜잭션의 역할은 유지한다
- **되돌리기**: `GetCurrentTranscriptionSessionService`의 Clock 필터와 E2E를 revert
- **뒤집힐 조건**: 만료 세션 정리가 저장 즉시 보장되어 조회 시점에 만료 READY가 존재할 수 없게 될 때

### D-12 · APP-281 · 만료 READY 원인이 두 번째 리뷰에서도 실패해 웹 통합을 막는다
- **고른 것**: server PR #121의 dev 반영은 유지하고, web `feature/app-281-contract-mirror`는 dev에
  머지하지 않은 채 APP-281을 막힘으로 남긴다
- **대안**: MSW의 current 만료 필터와 완료 세션 기준 `lastRecordedAt`, current 설명을 고쳐
  또 한 번 전체 게이트와 리뷰를 실행
- **근거**: 첫 리뷰에서 만료 READY를 current로 반환하는 서버 결함을 수정했지만, 다음 리뷰에서
  MSW가 같은 만료 READY를 계속 current로 반환하는 동일 기능 원인이 다시 P2로 판정됐다.
  목표 프롬프트의 “동일 원인으로 리뷰가 두 번 실패하면 막힘 처리” 조건에 해당한다
- **복구 상태**: server `dev@891cf885`, web feature `3ca5d40`. 남은 재현은 만료 READY가
  실서버에서는 `data: null`, MSW에서는 세션으로 반환되는 경로와, MSW `lastRecordedAt`이
  진행 중 세션까지 포함해 실서버의 완료 세션 기준과 갈리는 경로다
- **되돌리기**: server 반영을 취소해야 하면 `891cf885`를 revert. web dev에는 영향이 없다
- **뒤집힐 조건**: 위 두 MSW 회귀 테스트와 최소 수정, current 만료 설명을 반영한 뒤 전체 게이트와
  Opus 2개가 같은 라운드에서 모두 `NO_FINDINGS`를 낼 때

### D-13 · APP-282 · 노트 토픽은 단일 JVM simple broker 상한으로 먼저 연다
- **고른 것**: 노트별 STOMP session 100개, 30초 멤버십 재검증, outbound core 2 / max 4 /
  queue 1000과 CallerRuns backpressure로 현재 단일 인스턴스 범위를 닫는다
- **대안**: 처음부터 Redis/RabbitMQ broker relay와 공유 구독 인가 registry를 도입
- **근거**: 기준 1·2 — 현재 배포는 단일 인스턴스이고, relay는 운영 인프라·공유 상태를 늘린다.
  유한 상한과 producer backpressure를 계약에 공개하면 지금 필요한 안전 경계는 유지된다
- **되돌리기**: `note-topic` 설정, 전용 outbound executor, 구독 registry를 revert
- **뒤집힐 조건**: 서버를 2개 이상 띄우거나 노트 하나가 동시 STOMP session 100개에 근접할 때

### D-14 · APP-282 · 실시간 팬아웃은 AFTER_COMMIT best-effort이고 REST가 복구 기준이다
- **고른 것**: DB 변경 이벤트는 commit 뒤, stream 이벤트는 즉시 발행하되 broker 발행 실패가
  녹음·챗 원본 흐름을 중단시키지 않게 격리한다
- **대안**: transactional outbox와 재전송 가능한 event log로 전달을 보장
- **근거**: 기준 1·2 — 토픽은 영속 상태의 invalidate 신호이고 다음 소비자(APP-283)는 재연결 시
  REST를 다시 읽는다. partial·token은 유실 가능한 실시간 표현이라 outbox 비용과 맞지 않는다
- **되돌리기**: application event 발행과 `NoteTopicEventListener`를 revert
- **뒤집힐 조건**: 토픽 payload 자체가 유일한 상태원이 되거나 감사 가능한 전달 보장이 필요할 때

### D-15 · APP-282 · heartbeat scheduler 격리 원인이 재리뷰에서 반복돼 막는다
- **고른 것**: APP-282를 `dev`에 머지하지 않고 `feature/app-282-note-topic`에 보존한 채 다음 이슈로 이동
- **대안**: STOMP heartbeat bean에서 `taskScheduler` alias를 제거하고 일반 scheduler를 기본값으로
  둔 뒤 세 번째 검증 라운드 진행
- **근거**: 첫 리뷰의 “멤버십 재검증이 단일 heartbeat thread를 점유”를 전용 scheduler로 고쳤지만,
  재리뷰 두 개가 모두 기존 watchdog이 같은 heartbeat thread에 남는 동일 scheduler 격리 원인을
  다시 P1/P2로 판정했다. 목표 프롬프트의 반복 실패 조건에 해당한다
- **복구 상태**: server feature `5a5f3ca`. 전체 server 게이트, OpenAPI 생성, AsyncAPI 검증은
  통과했다. 남은 재현은
  `AnalysisWatchdogScheduler` 또는 `ToolApprovalWatchdogScheduler`가 느려질 때 10초 heartbeat가
  밀려 모든 STOMP 연결이 끊기는 경로다. outbound core 2가 공용 채널 처리량을 낮추는 P2도 남았다
- **되돌리기**: feature 브랜치를 삭제하면 `dev`에는 영향이 없다
- **뒤집힐 조건**: 일반 scheduler를 STOMP heartbeat와 분리하고 outbound 용량을 실제 공용 채널
  부하에 맞춘 뒤 전체 게이트와 Opus 2개가 같은 라운드에서 모두 `NO_FINDINGS`를 낼 때

### D-16 · APP-284 · 차단된 계약을 하위 이슈로 우회 반입하지 않는다
- **고른 것**: APP-284를 구현하지 않고 APP-281 web 계약이 `dev`에 들어올 때까지 막힘으로 남긴다
- **대안**: APP-281 feature의 계약·생성물을 APP-284 브랜치로 cherry-pick하거나, MSW 내부 필드와
  수동 타입 확장으로 화면만 먼저 구현
- **근거**: web `dev@433e6a2`의 목록 계약에는 `meetingStatus`·`meetingStartedAt`이 없고 상세 계약에도
  `meetingStartedAt`이 없다. 종료된 노트에도 `meetingStartedBy`가 남으므로 시작자만으로 진행 여부를
  추정할 수 없고, `lastRecordedAt`은 최초 회의 시작 시각이 아니다. 필요한 필드는 차단 보존 중인
  APP-281 web feature에만 있어 반입하면 상위 차단 규칙을 우회한다
- **복구 상태**: 제품 파일·Pencil 파일·브랜치는 변경하지 않았다. UI 통합 지점은 기존 52px 목록 행의
  우측 시간 슬롯, 목록 공용 시계, 목록 쿼리 옵션, 기존 `MeetingControls`로 확인했다
- **되돌리기**: 문서와 Linear의 막힘 기록만 제거하면 된다
- **뒤집힐 조건**: APP-281 web 계약 미러가 전체 게이트와 Opus 2개를 통과해 `dev`에 반영될 때

### D-17 · APP-283 · transport 골격만 먼저 만들지 않고 두 선행 이슈와 함께 막는다
- **고른 것**: APP-283을 구현하지 않고 APP-281 web 계약과 APP-282 노트 토픽이 모두 `dev`에 들어올
  때까지 막힘으로 남긴다
- **대안**: 받을 서버 토픽 없이 별도 STOMP client·재연결·query invalidation 골격만 먼저 구현하거나,
  두 feature 브랜치의 계약을 APP-283으로 복제
- **근거**: server `dev@891cf88`은 simple broker의 `/queue`만 열고 녹음자 전용 user queue로만
  발행한다. `/topic/notes/{noteId}`·구독 인가·회의/전사/공유 챗 팬아웃은 APP-282 feature에만 있다.
  또한 server final의 `transcriptionSessionId`를 web `dev` strict parser가 허용하지 않아 APP-281 web
  미러 없이는 정상 final도 거절한다. transport 골격만으로는 사용자 동작이 없고 payload를 추측하게 된다
- **복구 상태**: 제품 파일·Pencil 파일·브랜치는 변경하지 않았다. 안전한 mount, 기존 query key,
  transcript dedupe와 stalled chat 표면 등 재사용 지점만 확인했다
- **되돌리기**: 문서와 Linear의 막힘 기록만 제거하면 된다
- **뒤집힐 조건**: APP-281 web 계약과 APP-282 server topic/인가/fan-out/AsyncAPI가 각각 전체 게이트와
  Opus 2개를 통과해 `dev`에 반영될 때
