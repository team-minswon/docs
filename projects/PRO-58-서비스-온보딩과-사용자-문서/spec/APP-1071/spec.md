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
| `meeting_paused_reminder_sent` | (PRO-67, APP-1308 등록) 중지 회의 리마인더를 SES가 접수했을 때 | 수신자 | `workspace_id`, `idle_days`, `late` |
| `notification_mail_skipped` | (PRO-67, APP-1308 등록) 알림 메일을 건너뛰었을 때 | 수신자 | `kind`, `reason` (`no_recipient` · `no_email` · `not_member` · `muted` · `opted_out` · `recipient_invalid` · `delivery_failed`) |
| `email_unsubscribed` | (PRO-67, APP-1308 등록) 수신거부 토큰으로 설정이 바뀌었을 때 | 토큰의 사용자 | `kind`, `via` (`link` · `one_click`) |
| `notification_created` | (PRO-67, APP-1338 등록) 웹 알림 행을 만들었을 때 (`NotificationDispatcher`) | 수신자 | `workspace_id`, `type` (`workspace_invitation` · `analysis_ready`) |

- `meeting_analysis_completed`는 분석 단계(`stage`)마다 한 번씩 난다. 요약 단계 · 항목 보강 · 관계 재시도가 따로 오기 때문이다. 「분석 결과가 생성된 회의」를 셀 때는 요약 단계(`SUMMARY_FIRST`)만 고른다. 중복 콜백은 지금 코드가 이미 걸러 한 번만 난다.
- 화자 분리 실패 사유는 지금 한국어 자유문(`failureReason`)이라 그대로 보내지 않는다. 이벤트에는 실패 자리마다 정한 코드만 싣는다: `vendor_failed`(업체 상태 실패), `no_audio_plan`(합칠 오디오 계획 없음), `assembly_failed`(합본 실패), `stale`(오래 멈춘 잡 정리).
- `agent_first_used`는 MCP 요청이면 도구 호출이 아니어도(initialize · tools/list 등) 센다. 위임 단위로 한 번이다. 도구 호출로 좁히려면 사용 내역 조회가 하나 더 필요해 이번에는 하지 않는다.
- `invitation_email_sent`는 메일 발송이 꺼진 환경(no-op 발송자)에서도 같은 자리를 지난다. 운영은 메일이 켜져 있다.
- `workspace_id`를 바로 알 수 없는 자리(회의 분석 · 화자 분리)는 회의 → 프로젝트 → 워크스페이스를 트랜잭션 안에서 한 번 더 읽는다.

**보내지 않는 것**: web이 이미 보내는 사건(`summary_confirmed`, `invite_accepted`, web에서 연결한 연동)은 서버에서 다시 보내지 않는다. 같은 사건을 두 번 세면 숫자가 갈라진다.

### 속성의 기준

서버 로깅 규칙과 같다. 토큰 · 요청 본문 · 사용자가 쓴 글(전사 · 채팅 · 제목) · 이메일 · 이름은 싣지 않는다. id는 처리방침 7조가 적은 회원 · 워크스페이스 식별자만 쓰고, note_id 같은 새 식별자는 보내지 않는다. 나머지는 enum과 개수다.

APP-1308부터 이 기준을 코드가 검사한다. `ProductEventName`이 사건별 허용 속성(키 → enum 문자열 · 개수 · boolean)을 들 수 있고, 든 사건은 키 집합과 값이 맞아야 `ProductEvent`가 만들어진다. 키 이름에 `noteid` · `email` · `name` · `title`이 들어가면 모든 사건이 거절된다(`require` — 프로그래밍 오류). APP-1071의 아홉 사건은 키 집합 규칙을 아직 들지 않고 금지 키 검사만 받는다.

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

---

## Linear 원문 보존 (2026-10-16)

갱신: 2026-10-16

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1071/서버만-아는-사건분석-완료화자-분리녹음-끊김가입이-posthog에-없다)

Linear 삭제 검토를 위한 원문 보존이다. 상태 `Done`, 우선순위 `Low`는 조회 당시 값이다. 원문의 완료 주장·수치·설계는 현재 구현을 재검증한 사실이 아니다(미확인). 원문은 서식과 사용자 정의 태그까지 유지하기 위해 코드 블록에 넣었다. 첨부는 링크와 메타데이터를 보존했으며 파일 자체는 내려받지 않았다.

## 이슈 본문 원문

```markdown
## 현상

PostHog는 웹 브라우저가 보내는 이벤트만 받습니다(<issue id="957f5bc8-9dbc-4a49-9344-5780e060285f" href="https://linear.app/minswon/issue/APP-1068/posthog-키가-비어-있어-제품-분석-이벤트가-하나도-수집되지-않는다">APP-1068</issue>). 브라우저가 볼 수 없는 순간은 지금 어디에도 세지 않습니다.

* 회의 분석이 끝났는지 · 실패했는지
* 화자 분리가 됐는지
* 브라우저를 닫은 뒤 녹음 세션이 끊겼는지
* 가입(계정이 처음 생김)인지

그래서 제품 지표 「회의 결과 검토 완료율」의 분모(분석 결과가 생성된 회의)와 「초대 합류율」의 분모(정상 전달된 초대)를 잴 수 없습니다.

## 하는 일

후보와 근거는 docs 레포 `projects/PRO-58-서비스-온보딩과-사용자-문서/docs/analytics-and-search.md` 5절에 있습니다(<issue id="912f89e5-82a6-4370-8718-c3a2c2b3f7a0" href="https://linear.app/minswon/issue/APP-1070/분석-이벤트utm검색용-공개-페이지가-팀-문서에-정리돼-있지-않다">APP-1070</issue>).

1. 후보 가운데 무엇을 보낼지 고릅니다. 우선순위는 이렇습니다.
   * `user_signed_up`
   * `meeting_analysis_completed` · `_failed`
   * `diarization_completed` · `_failed`
   * `recording_interrupted`
   * `desktop_login_completed`
   * `agent_first_tool_called`
   * `invitation_email_sent`
2. heymoa-server에 PostHog 서버 SDK를 붙입니다.
   * 사람은 웹과 같은 userId(TSID 문자열)로 보냅니다.
   * 워크스페이스는 PostHog group으로 둡니다.
   * 커밋 뒤 비동기로 보내고, 시험 워크스페이스는 뺍니다.
3. 속성은 id · enum · 개수만 씁니다(서버 로깅 규칙과 같은 기준).

## 먼저 정할 것

* **이용자 거부**: 「이용 통계 보내기」 거부는 브라우저 localStorage에만 있어 서버가 모릅니다. 둘 중 하나를 정하고 처리방침을 맞춥니다.
  * 계정 단위 거부를 서버에 둔다
  * 서버 이벤트를 거부와 무관한 운영 지표로 정의한다
* 무료 요금제 상한(월 100만 이벤트) 안에서 빈도가 높은 사건은 첫 번째만 보냅니다.

## 하지 않는 것

* 웹과 겹치는 이벤트(`summary_confirmed`, `invite_accepted`, 웹 연동 연결)를 서버에서 다시 보내기

## 완료 기준

* 운영 PostHog에서 웹 이벤트와 같은 사람으로 묶인 서버 이벤트가 보인다.
* 「분석 결과가 생성된 회의 중 검토 완료한 비율」을 PostHog에서 계산할 수 있다.
```

## 댓글 원문

### 댓글 a8338961-d3fe-4e72-a60b-929f12a82165

```json
{
  "id": "a8338961-d3fe-4e72-a60b-929f12a82165",
  "attachments": [],
  "createdAt": "2026-10-12T06:56:27.679Z",
  "updatedAt": "2026-10-12T06:56:27.652Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "9fc83db1-4485-4e07-8473-a56682c5e20e",
    "name": "한지원"
  },
  "onBehalfOf": null
}
```

```markdown
PR: https://github.com/team-minswon/heymoa-server/pull/455 (dev `54c69353`) · web 처리방침 `2959477`(dev·main, 운영 반영 확인)

**된 것**
- 서버만 아는 사건 9종을 web과 같은 userId로 PostHog에 보냅니다.
  - `user_signed_up`
  - `meeting_analysis_completed` · `_failed`
  - `diarization_completed` · `_failed`
  - `recording_interrupted`
  - `desktop_login_completed`
  - `agent_first_used`
  - `invitation_email_sent`
- 속성은 `workspace_id`와 enum · 개수만 씁니다.
- 커밋 뒤 전용 단일 스레드 풀에서 HTTP 한 번이고, 실패는 WARN 한 줄로 끝납니다. 본 요청에는 영향이 없습니다.
- 키는 prod 프로필 문서에만 있어 local · dev · test에서는 꺼집니다. 시험 워크스페이스 사건은 뺍니다.
- 처리방침 5조에 「서버에서 처리된 기록은 이용 통계 설정과 별개로 보낸다」를 더해 운영에 반영했습니다.
- 검증
  - Docker JDK 25 `spotlessCheck build`: 1828건 중 3건이 실패했습니다. 손대지 않은 dev에서도 같은 환경에서 똑같이 실패하는 시간 정밀도 시험이라 이번 변경과 무관합니다.
  - 새 단위 시험 4개와 MockWebServer IT를 더했고, PR CI(Build and format)를 통과했습니다.
  - codex 지적 1건(공통 설정의 키)은 사실이 아님을 확인해 PR에 근거를 적었습니다.

**안 된 것**
- **운영 배포 전입니다.** `deploy.yml`을 사람이 눌러야 합니다. 배포 뒤 PostHog Activity에서 `$lib = heymoa-server` 사건이 보이는지 확인해야 완료 기준을 채웁니다.
- 「분석 결과가 생성된 회의 중 검토 완료한 비율」 insight는 아직 만들지 않았습니다. 사건이 쌓인 뒤 `meeting_analysis_completed`(summary=true) → `summary_confirmed`로 만듭니다.
- 가입 · 데스크톱 로그인 사건은 워크스페이스가 없어 시험 계정을 서버에서 거르지 못합니다. PostHog 쪽에서 거릅니다.

**설계와 달라진 것**
- `stage` 속성 대신 `summary`(참·거짓)를 보냅니다. 전송 풀은 MDC를 옮기지 않습니다(③ 댓글).
```

### 댓글 f71fec19-4deb-4be9-82a0-de17b91ce58a

```json
{
  "id": "f71fec19-4deb-4be9-82a0-de17b91ce58a",
  "attachments": [],
  "createdAt": "2026-10-12T06:47:48.492Z",
  "updatedAt": "2026-10-12T06:47:48.474Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "9fc83db1-4485-4e07-8473-a56682c5e20e",
    "name": "한지원"
  },
  "onBehalfOf": null
}
```

```markdown
spec과 다르게 간 곳이 둘 있습니다.

1. **`meeting_analysis_completed`의 `stage` 속성을 `summary`(참·거짓)로 바꿨습니다.** 분석 요청 행은 단계 이름을 따로 들고 있지 않고, 요청한 영역 목록만 있습니다. 「분석 결과가 생성된 회의」를 세는 데 필요한 것은 요약을 요청했는지뿐이라, 영역에 SUMMARY가 들어 있으면 `summary=true`로 보냅니다. 성공·실패 영역 수(`succeeded_regions` · `failed_regions`)는 spec대로 실었습니다.
2. **전송 풀은 MDC(requestId)를 옮기지 않습니다.** 어댑터가 `shared` 패키지라 `common`의 MDC 데코레이터를 import하면 층 규칙(BoundaryRuleTest)에 걸립니다. 전송 실패 WARN에는 사건 이름만 남습니다.

그 밖에 화자 분리 실패 사유를 코드로 보내려고 `DiarizationJobStateHandler.finish`에 `failureCode` 인자를 더했습니다. 기본값은 `assembly_failed`이고 복구 스윕은 `stale`입니다. spec이 정한 코드 목록 그대로입니다.
```

### 댓글 107aad09-fe9f-4b9e-bd28-cb7afa2e9459

```json
{
  "id": "107aad09-fe9f-4b9e-bd28-cb7afa2e9459",
  "attachments": [],
  "createdAt": "2026-10-12T06:25:13.265Z",
  "updatedAt": "2026-10-12T06:25:13.248Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "9fc83db1-4485-4e07-8473-a56682c5e20e",
    "name": "한지원"
  },
  "onBehalfOf": null
}
```

```markdown
착수합니다. 설계는 docs `projects/PRO-58-서비스-온보딩과-사용자-문서/spec/APP-1071/spec.md`(docs#211 병합)입니다.

**정한 것**
- 「이용 통계 보내기」 거부는 서버 계정까지 넓히지 않습니다. 서버 이벤트는 그 설정과 별개로 userId로 보내고, 처리방침 5조에 그 사실을 한 줄 더합니다(사용자 결정 10/12).
- 이벤트는 9개입니다.
  - `user_signed_up`
  - `meeting_analysis_completed` · `_failed`
  - `diarization_completed` · `_failed`
  - `recording_interrupted`
  - `desktop_login_completed`
  - `agent_first_used`
  - `invitation_email_sent`
- 속성은 `workspace_id`와 enum · 개수만 씁니다. note_id 같은 새 식별자는 보내지 않습니다.
- 구조는 core 포트 → 커밋 뒤 → `infra/posthog` 전용 실행기에서 HTTP 한 번입니다. 키가 비면 꺼지고 시험 워크스페이스는 뺍니다.

**일부러 안 한 것**
- 계정 단위 거부
- PostHog SDK 추가
- MCP 도구 호출 매번 보내기
- 가입 이벤트의 web · desktop 구분

**순서**
1. server 구현과 테스트, PR
2. web 처리방침 한 줄
3. server 병합
4. server 배포(사람)
```

## 이슈 메타데이터와 관계

```json
{
  "id": "APP-1071",
  "uuid": "8e542d6c-d53c-4ece-878b-1913182bc099",
  "title": "서버만 아는 사건(분석 완료·화자 분리·녹음 끊김·가입)이 PostHog에 없다",
  "priority": {
    "value": 4,
    "name": "Low"
  },
  "url": "https://linear.app/minswon/issue/APP-1071/서버만-아는-사건분석-완료화자-분리녹음-끊김가입이-posthog에-없다",
  "gitBranchName": "feature/app-1071-서버만-아는-사건분석-완료화자-분리녹음",
  "createdAt": "2026-10-12T05:52:58.918Z",
  "updatedAt": "2026-10-12T06:55:53.306Z",
  "archivedAt": null,
  "completedAt": "2026-10-12T06:55:53.280Z",
  "startedAt": "2026-10-12T06:25:12.048Z",
  "canceledAt": null,
  "dueDate": null,
  "slaStartedAt": null,
  "slaMediumRiskAt": null,
  "slaHighRiskAt": null,
  "slaBreachesAt": null,
  "status": "Done",
  "statusType": "completed",
  "labels": [
    "heymoa-server"
  ],
  "attachments": [
    {
      "id": "b96203c8-9670-4173-a729-96514cb12e28",
      "title": "[APP-1071] 서버만 아는 제품 사건을 PostHog로 보낸다",
      "subtitle": null,
      "url": "https://github.com/team-minswon/heymoa-server/pull/455"
    }
  ],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "1a84957b-42f3-41b0-a825-cb56849ce7b3",
        "name": "Backlog",
        "type": "backlog"
      },
      "startedAt": "2026-10-12T05:52:58.918Z",
      "endedAt": "2026-10-12T06:25:12.067Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-12T06:25:12.067Z",
      "endedAt": "2026-10-12T06:55:53.299Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-12T06:55:53.299Z",
      "endedAt": null
    }
  ],
  "createdBy": "한지원",
  "createdById": "9fc83db1-4485-4e07-8473-a56682c5e20e",
  "assignee": "한지원",
  "assigneeId": "9fc83db1-4485-4e07-8473-a56682c5e20e",
  "project": "[PRO-58] 서비스 온보딩과 사용자 문서",
  "projectId": "47278488-4a39-48a7-83e3-f376bd2852fa",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "f09e9835-8f5f-4b1f-8fce-05bfd7f1139c",
  "relations": {
    "blocks": [],
    "blockedBy": [],
    "relatedTo": [
      {
        "id": "APP-1068",
        "title": "PostHog 키가 비어 있어 제품 분석 이벤트가 하나도 수집되지 않는다"
      },
      {
        "id": "APP-1070",
        "title": "분석 이벤트·UTM·검색용 공개 페이지가 팀 문서에 정리돼 있지 않다"
      },
      {
        "id": "APP-1072",
        "title": "화자 지정·결과 수정·외부 실행 승인·할 일 완료 같은 핵심 행동이 분석 이벤트에 없다"
      }
    ],
    "duplicateOf": null
  }
}
```
