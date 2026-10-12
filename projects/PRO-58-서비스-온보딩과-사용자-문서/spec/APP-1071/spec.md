# 서버만 아는 사건을 PostHog로 보낸다

- 이슈: [APP-1071](https://linear.app/minswon/issue/APP-1071) — 관련 [APP-1068](https://linear.app/minswon/issue/APP-1068)(PostHog 켬) · [APP-1072](https://linear.app/minswon/issue/APP-1072)(web 이벤트 28개) · [APP-1070](https://linear.app/minswon/issue/APP-1070)(이벤트 문서)
- 프로젝트: PRO-58 서비스 온보딩과 사용자 문서 — 이벤트 전체 목록은 [분석 이벤트 · UTM · 검색 노출](../../docs/analytics-and-search.md)
- 영향받는 서비스: heymoa-server, heymoa-web(개인정보 처리방침 문구 한 줄)
- 계약 변경: 없음
- 읽은 코드: heymoa-server `origin/dev @ e944ab24` · heymoa-web `dev @ 4e83bb3`

## 무엇이 문제인가

PostHog는 브라우저가 보내는 이벤트만 받는다. 브라우저가 볼 수 없는 순간은 지금 어디에도 세지 않는다.

- 회의 분석이 끝났는지 · 실패했는지. 결과는 heymoa-ai가 서버로 콜백한다.
- 화자 분리가 됐는지. pyannote가 서버로 웹훅을 보낸다.
- 녹음 세션이 서버 쪽에서 끊겼는지. heartbeat 시간 초과처럼 브라우저가 이미 떠난 경우다.
- 가입인지 재로그인인지. 웹은 신규 여부를 받지 못해 「사람마다 첫 `login_completed`」로 추정한다.
- 데스크톱 앱 로그인, 외부 AI 앱(MCP)의 첫 사용, 초대 메일 발송.

그래서 [제품 지표](../../../../product/definition/metrics.md)의 두 분모를 잴 수 없다.

- 「회의 결과 검토 완료율」의 분모: 분석 결과가 생성된 회의
- 「초대 합류율」의 분모: 정상 전달된 초대

서버에는 분석 SDK가 없다. 비슷한 자리에 Micrometer 지표(`TranscriptionMetrics` 등)와 상태 전이 로그(`MeetingAnalysisLifecycleLog`)가 있지만, 둘 다 사람(userId)을 싣지 않아 웹 이벤트와 같은 사람으로 묶을 수 없다.

## 이렇게 만든다

### 보내는 이벤트

이름은 web과 같은 과거형 snake_case다. 사람은 web이 `identify`에 쓰는 것과 같은 userId(TSID 13자 문자열, 엔티티 `id` 그대로)로 보낸다. 워크스페이스는 web 이벤트와 같은 이름의 속성 `workspace_id`로 싣는다.

| 이벤트 | 언제 (서버 코드의 자리) | 사람 | 속성 |
|---|---|---|---|
| `user_signed_up` | OAuth 로그인에서 계정이 처음 생길 때. `ResolveOAuthUserHandler`의 신규 분기, 기존 `userMetrics.signedUp`과 같은 자리 | 새 사용자 | `provider` |
| `meeting_analysis_completed` | 회의 분석 콜백이 종결됐을 때 (`ReceiveMeetingAnalysisCallbackService`) | 분석 요청자 `requestedBy` | `workspace_id`, `stage`, `succeeded_regions`, `failed_regions` |
| `meeting_analysis_failed` | 분석 요청이 거절됐을 때(`RecordMeetingAnalysisRejectionHandler`), 시한이 지나 만료됐을 때(`RecordExpiredAnalysisRequestsHandler`) | 분석 요청자 | `workspace_id`, `reason` (`rejected` · `expired`) |
| `diarization_completed` | 화자 분리 결과를 받았을 때 (`ReceiveDiarizationResultHandler`의 두 성공 자리) | 회의를 시작한 사람 `meetingStartedById` | `workspace_id` |
| `diarization_failed` | 화자 분리가 실패로 끝났을 때 (같은 Handler의 실패 자리, `DiarizationJobStateHandler.finish` FAILED) | 회의를 시작한 사람 | `workspace_id`, `reason` (아래 코드) |
| `recording_interrupted` | 서버가 녹음 세션을 끊었을 때 (`InterruptOpenTranscriptionSessionHandler`, realtime `TranscriptionStreamHandler`의 interrupt 자리) | 세션을 시작한 사람 `startedByUserId` | `workspace_id`, `reason` (`TranscriptionSessionEndReason`) |
| `desktop_login_completed` | 데스크톱 로그인 교환이 성공했을 때 (`DesktopAuthHandler.exchange`) | 로그인한 사람 | — |
| `agent_first_used` | 외부 AI 앱 위임으로 들어온 첫 요청 (`ResolveAgentDelegationHandler.markUsed`에서 touch 전 `lastUsedAt == null`) | 위임한 사람 | `workspace_id` |
| `invitation_email_sent` | 초대 메일 발송 처리가 끝났을 때 (`InvitationEmailConsumer`) | 초대한 사람 | `workspace_id` |

- `meeting_analysis_completed`는 분석 단계(`stage`)마다 한 번씩 난다. 요약 단계 · 항목 보강 · 관계 재시도가 따로 오기 때문이다. 「분석 결과가 생성된 회의」를 셀 때는 요약 단계(`SUMMARY_FIRST`)만 고른다. 중복 콜백은 지금 코드가 이미 걸러 한 번만 난다.
- 화자 분리 실패 사유는 지금 한국어 자유문(`failureReason`)이라 그대로 보내지 않는다. 이벤트에는 실패 자리마다 정한 코드만 싣는다: `vendor_failed`(업체 상태 실패), `no_audio_plan`(합칠 오디오 계획 없음), `assembly_failed`(합본 실패), `stale`(오래 멈춘 잡 정리).
- `agent_first_used`는 MCP 요청이면 도구 호출이 아니어도(initialize · tools/list 등) 센다. 위임 단위로 한 번이다. 도구 호출로 좁히려면 사용 내역 조회가 하나 더 필요해 이번에는 하지 않는다.
- `invitation_email_sent`는 메일 발송이 꺼진 환경(no-op 발송자)에서도 같은 자리를 지난다. 운영은 메일이 켜져 있다.
- `workspace_id`를 바로 알 수 없는 자리(회의 분석 · 화자 분리)는 회의 → 프로젝트 → 워크스페이스를 트랜잭션 안에서 한 번 더 읽는다.

**보내지 않는 것**: web이 이미 보내는 사건(`summary_confirmed`, `invite_accepted`, web에서 연결한 연동)은 서버에서 다시 보내지 않는다. 같은 사건을 두 번 세면 숫자가 갈라진다.

### 속성의 기준

서버 로깅 규칙과 같다. 토큰 · 요청 본문 · 사용자가 쓴 글(전사 · 채팅 · 제목) · 이메일 · 이름은 싣지 않는다. id는 처리방침 7조가 적은 회원 · 워크스페이스 식별자만 쓰고, note_id 같은 새 식별자는 보내지 않는다. 나머지는 enum과 개수다.

### 구조

```
각 훅 자리 (core · api · realtime)
  └─ ProductEvents(event)            core shared/application — 시험 트래픽이면 버리고, afterCommit 으로 넘긴다
       └─ ProductEventPort.capture   core shared/application — 포트
            └─ PostHogProductEventSender   infra/posthog — 전용 실행기에서 HTTP 한 번
```

- **포트는 `core`의 `shared/application`에 둔다.** 여러 도메인이 같은 포트를 쓰고, 구현은 api와 realtime 둘 다에서 불리므로 `infra/posthog/`에 둔다.
- **본 요청을 절대 실패시키지 않는다.** 훅 자리에서는 `afterCommit`으로 커밋 뒤에만 넘기고, 롤백되면 보내지 않는다. 구현은 전용 실행기(작은 고정 풀, 큐가 차면 버리고 WARN)에서 PostHog `POST /i/v0/e/`를 한 번 부른다. 실패는 WARN 한 줄로 남기고 던지지 않는다. 요청 스레드에서 외부 호출을 하지 않는 기존 규칙(`OutboxCommitKick`)과 같다.
- **키가 비면 꺼진다.** `analytics.posthog.api-key`(기본값 빈 문자열)가 비면 구현이 아무것도 하지 않는다. 키는 브라우저에 실리는 공개 프로젝트 키라 prod 프로필에 값으로 둔다. local · 랩 · 테스트는 비어 있어 보내지 않는다.
- **시험 트래픽은 뺀다.** 서버에 이미 있는 시험 워크스페이스 목록(`app.metrics.test-workspace-ids`, `TestTraffic`)에 든 워크스페이스의 사건은 보내지 않는다.
- **API 키는 본문에 싣는다.** 바깥 호출 로그는 host와 path만 남기므로 쿼리에 실으면 안 된다.
- SDK를 더하지 않는다. 이벤트 하나에 HTTP 한 번이고, 기존 `RestClient` 빌더를 쓰면 바깥 호출 지표 · 로그 · 시간 제한이 그대로 붙는다.

### 이용자의 거부와 처리방침 (heymoa-web)

web의 「이용 통계 보내기」 거부는 브라우저 localStorage에만 있어 서버가 모른다. **서버 이벤트는 이 설정과 별개로 보낸다**(사용자 결정, 2026-10-12). 거부 설정을 서버 계정까지 넓히지 않는다.

그래서 개인정보 처리방침 5조의 거부 안내 바로 뒤에 한 줄을 더한다.

> 회의 분석 완료, 화자 분리 결과, 녹음 연결 끊김처럼 서버에서 처리된 기록은 서비스 운영과 개선을 위해 이 설정과 별개로 PostHog로 보냅니다. 이때도 회원 식별자와 워크스페이스 식별자, 사건의 종류만 보냅니다.

처리방침 개정은 서버 이벤트를 켜기 전에 운영에 나가야 한다. 순서는 web(처리방침) 병합 → server 병합 → server 배포다. server 배포는 사람이 누른다.

### 시험

- 단위(Kotest · MockK)
  - `ProductEvents`: 시험 워크스페이스면 포트를 부르지 않는다. 트랜잭션이 롤백되면 부르지 않는다.
  - 훅 자리마다: 정해진 이름 · 사람 · 속성으로 한 번 부른다. 거르는 조건을 지킨다(신규가 아닌 로그인은 `user_signed_up` 없음, 이미 쓴 위임은 `agent_first_used` 없음).
- 통합(`MockWebServer`, 루트 `src/test`): 키가 있으면 `/i/v0/e/`에 `api_key` · `event` · `distinct_id` · `properties`가 담긴 본문이 도착한다. 키가 비면 아무 요청도 가지 않는다. PostHog가 500을 돌려도 예외가 밖으로 나오지 않는다.
- `afterCommit` 호출 자리가 늘어나므로 `event-listener-timing.txt` 기준선을 같은 PR에서 갱신한다.

## 무엇을 포기했나

| 대안 | 왜 안 골랐나 |
|---|---|
| 「이용 통계 보내기」 거부를 서버 계정에 저장해 서버 이벤트도 막는다 | server(DB · API) · 계약 · web 세 곳이 바뀐다. 처리방침 필수 사항은 자동 수집 장치(쿠키 등)의 거부 방법이고 서버 처리 기록은 해당하지 않아, 처리방침에 별개로 보낸다고 적는 것으로 정했다 |
| 사람 없이 워크스페이스 단위로만 보낸다 | 거부와 부딪히지 않지만 웹 이벤트와 같은 사람으로 묶이지 않아 개인별 퍼널에 못 쓴다 |
| `MeetingAnalysisLifecycle` 포트에 구현을 하나 더 붙인다 | 그 포트는 분석만 덮고 userId · workspaceId가 없으며, 만료는 개수만 받는다 |
| PostHog Java SDK를 더한다 | 배치 · 재시도가 필요할 만큼 양이 많지 않다. 기존 `RestClient`에 바깥 호출 지표 · 로그가 이미 붙어 있다 |
| MCP 도구 호출을 매번 보낸다 | 위임당 분당 최대 150회라 무료 요금제 상한(월 100만 이벤트)을 위협한다. 첫 요청만 보낸다 |
| `user_signed_up`에 web · desktop 구분(`client`)을 싣는다 | 로그인 명령에 채널 필드가 없어 OAuth 흐름을 고쳐야 한다. 녹음 세션에도 클라이언트 구분이 없다 |

## 범위 밖

- 외부 도구(Linear · GitHub)에 이슈가 실제로 만들어졌는지. heymoa-ai가 실행해 서버가 결과를 아는지 미확인이다.
- 프로젝트 요약 생성(`ReceiveProjectSummaryCallbackService`), 멤버 나가기 · 내보내기. 지금 지표가 쓰지 않는다.
- PostHog 대시보드 · insight 만들기. 이벤트가 쌓인 뒤 사람이 만든다.
