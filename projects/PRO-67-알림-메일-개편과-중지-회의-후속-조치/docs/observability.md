# PRO-67 관측 계획

> PRD: [`../prd.md`](../prd.md)

제품 분석 이벤트(PostHog), 운영 지표(Micrometer → Grafana), 구조화 로그(Loki), 외부 지표(SES의 CloudWatch)는 서로 다른 도구와 목적을 가진다. 섞지 않는다.

## 알고 싶은 것

| 질문 | 신호 | 분모 | 경보 조건 |
|---|---|---|---|
| 중지 회의 후보가 얼마나 있고 얼마나 오래됐는가(시험 모드) | 틱마다 후보 건수·경과 분포·대상 사용자 수 로그와 게이지 | 중지 상태 노트 | 해당 없음(사람이 본다) |
| 리마인더가 기한에 나갔는가 | 후속 행의 `reminder_settled_at − reminder_due_at` 분포 | 기한 도래 행 | 지연이 정한 허용 범위를 넘으면(범위는 시험 모드 뒤 정한다) |
| 리마인더를 왜 건너뛰었는가 | `mail.send`와 같은 방식의 `skipped` 카운터(`reason` 라벨), 제품 사건 `notification_mail_skipped` | 접수한 리마인더 | `recipient_invalid`·`delivery_failed` 급증 |
| 하루 상한 때문에 이월된 메일이 있는가 | 이월 횟수 카운터(Micrometer. 제품 사건은 만들지 않는다. 이월은 건너뜀이 아니다) | 접수한 리마인더 | 눈에 띄게 쌓이면 시간창 묶음을 검토한다. 이월되면 자동 종료 기한도 밀리므로 이월 후 처리 지연도 본다 |
| 자동 종료가 실행됐고 분석 접수까지 갔는가 | 종료 완료 카운터, 분석 접수 완료 카운터(기존 분석 요청 행으로 셈) | 자동 종료한 노트 | 종료 뒤 N시간이 지나도 접수가 없는 노트가 있으면(N은 시험 모드 뒤 정한다) |
| 자동 종료를 왜 하지 않았는가 | `no_analysis_requester`·`not_announced` 건너뜀, 사유별 닫힘·보류 카운터 | 기한 도래 행 | 해당 없음 |
| 후속 행이 멈췄는가 | **스케줄러 마지막 성공 틱 시각**, **기한이 지났는데 처리되지 않은 행 수**, 가장 오래 기다린 `PENDING` 행의 나이, `reminder_queued_at`이 오래 남은 행 수 | 전체 행 | 스케줄러 정지·큐 적체 경보. 두 지표가 모두 있어야 「돌고 있는데 못 한다」와 「돌지 않는다」를 가른다 |
| DLQ에 메시지가 들어갔는가 | DLQ 신규 유입, 오래된 `PENDING`, 소스 큐 적체(`ApproximateAgeOfOldestMessage`) | 메일 큐 | 신규 유입 1건부터 경보. 사람이 해당 행을 `SKIPPED(delivery_failed)`로 마감하는 절차를 따른다 |
| SES가 우리 쪽 결함으로 거절했는가 | `recipient_invalid`(받는 주소 탓)와 `request_or_content_rejected`(요청·내용 탓)를 나눈 거절 카운터 | 접수한 메일 | 뒤의 것은 지표와 경보를 따로 둔다 |
| 자동 종료 안내 메일이 나갔는가 | 안내 메일의 접수·건너뜀·이월 카운터(`mail.send{kind=MEETING_AUTO_END_NOTICE}`), 제품 사건 `meeting_auto_end_notice_sent` | 자동 종료한 노트 | 메일 실패가 종료를 되돌리지 않는다는 점을 확인한다 |
| 리마인더가 효과가 있었는가 | 후속 행으로 센 결과(아래 「효과 판단」) | 기한에 도달한 중지 | 해당 없음(사람이 본다) |
| 메일 전달 품질은 괜찮은가 | SES 계정 수준 CloudWatch 지표(`Send`, `Delivery`, `Reputation.BounceRate`, `Reputation.ComplaintRate`) | SES 발송 | 중단선(AWS 계정 검토 기준보다 낮게, 값은 이슈에서 정함). 1단계는 절대 건수 |
| 리마인더가 초대 메일을 밀고 있는가 | 아웃박스 가장 오래된 대기 나이(기존 `observeOldestPending`), SQS `ApproximateAgeOfOldestMessage`, DLQ 깊이 | 초대 메일 | 지연이 기준을 넘으면 접수를 멈춘다 |
| 이벤트 스트림이 건강한가 | 연결 수 게이지(`events.stream.active`), 닫힘(`events.stream.closed{reason}`), 힌트 발행·배달·실패·버림(`events.hint.published{kind}`, `events.hint.delivered{kind}`, `events.hint.publish.failure{reason}`, `events.hint.dropped{reason}`), 재동기화(`events.stream.resync{reason}`). 이름은 제안 | 연결 | 발행 실패율·버림 급증, 재연결 폭증 |
| 폴링이 줄었는가 | 전환한 4종 쿼리(분석 흐름·최신 분석, 채팅 목록, 노트 목록, 알림 개수)의 요청 수를 전환 전후 같은 방식으로 비교한다. 서버의 `http.server.request.duration`(OTel)을 경로별로 센다(Micrometer `http_server_requests_*`는 꺼져 있다) | 같은 시나리오 | 해당 없음(검증용) |
| 알림 깔때기가 어디서 새는가 | PostHog 깔때기(아래) | 알림 생성 | 해당 없음 |
| 사람들이 알림을 끄는가 | `notification_setting_changed(enabled=false)`, `email_unsubscribed` | 알림 받은 사람 | 급증하면 빈도·문구 재검토 |

- 운영 지표는 `Metrics.globalRegistry`에 기록하고(주입받은 `MeterRegistry`는 OTel로 나가지 않는다), 라벨 조합마다 0을 먼저 더해 드문 사건이 `increase()`에서 사라지지 않게 한다. 기존 `MailMetrics`(`mail.send{kind,outcome}`)와 `NoteTopicMetrics`가 같은 방식이다. 메일 종류가 늘면 `MailKind`에 더한다.
- 라벨은 enum 값만 쓴다. 노트 id·사용자 id를 라벨로 쓰지 않는다.

### 서버 지표 이름 (APP-1307, 정본은 server `MeetingFollowupMetrics`)

| 지표 | 뜻 |
|---|---|
| `meeting_followup.scan.since_success_seconds` | 스캔이 마지막으로 성공한 뒤 지난 초. 기동 시각에서 시작하므로 한 번도 안 돌아도 자란다. 경보: 예) 5분 초과 |
| `meeting_followup.reminder.overdue.rows` | 기한(`reminder_next_attempt_at`)이 지났는데 접수(`reminder_queued_at`)되지 않은 열린 `PENDING` 행 수 |
| `meeting_followup.reminder.pending.oldest_age_seconds` | 그중 가장 오래 기다린 행의 `reminder_due_at` 이후 나이 |
| `meeting_followup.rows.created`, `meeting_followup.rows.closed{reason=superseded\|ended}` | 행 생성·닫힘 카운터 |
| `meeting_followup.scan.excluded{reason=test_workspace\|outside_allowlist\|low_utterances\|before_eligible_since}` | 마지막 틱에서 후보 조건은 채웠지만 행을 만들지 않은 중지 수(게이지) |
| `meeting_followup.dry_run.candidates`, `meeting_followup.dry_run.users` | 시험 모드 후보 수·대상 사용자 수 |

시험 모드 로그 한 줄(요약이 바뀔 때만): `중지 회의 후속 시험 계산 완료: candidateCount=, userCount=, excluded=, elapsedBusinessDays=(경과 영업일:건수, 10은 10 이상), utterancesP50P90Max=, requesterNotMemberCount=(분석 요청자를 현재 멤버로 풀 수 없는 건수 — 자동 분석과 같은 해소기, APP-1306), mailsPerUserDay=(하루 n통:사용자·날짜 수), resumeAfterDeadlineRate=(1·2·3·5영업일 기한별, 최근 90일 중지 중 그 기한이 지난 뒤에야 재개된 비율)`.

보류 사유별 건수는 보류가 일어나는 소비·실행 경로(I17·I18)에서 단다. 스캔에는 보류가 없다.

### 메일·자동 종료 지표 (APP-1315·1316·1318, 정본은 server `MeetingFollowupMetrics`)

라벨 `kind` 는 `PAUSED_MEETING_REMINDER`·`MEETING_AUTO_END_NOTICE` 다. 모든 계열을 0 으로 미리 낸다.

| 지표 | 뜻 |
|---|---|
| `mail.send{kind, outcome=sent\|failed}` | SES 접수·실패(기존 `MailMetrics`) |
| `meeting_followup.mail.queued{kind}` | 아웃박스 접수 |
| `meeting_followup.mail.skipped{kind, reason=no_recipient\|no_email\|not_member\|muted\|recipient_invalid\|delivery_failed}` | 건너뜀 마감 |
| `meeting_followup.mail.deferred{kind, reason=outside_window\|daily_cap\|feature_off}` | 이월 횟수(제품 사건 없음) |
| `meeting_followup.mail.held{kind, reason=open_session\|outside_allowlist}` | 보류 |
| `meeting_followup.mail.rejected{kind, reason=recipient_invalid\|request_or_content_rejected}` | SES 거절. **`request_or_content_rejected` 는 1건부터 경보**(우리 쪽 결함) |
| `meeting_followup.auto_end.ended` | 자동 종료 완료 |
| `meeting_followup.auto_end.skipped{reason=not_announced\|no_analysis_requester}`, `meeting_followup.auto_end.held{reason}` | 종료하지 않은 이유 |
| `meeting_followup.auto_end.unrequested.rows` | 자동 종료한 지 2시간(`auto-end-analysis-alert-after`)이 지났는데 `meeting_analysis_requests` 행이 없는 노트 수. **0 보다 크면 경보**. 해소 뒤 이탈로 거절된 접수는 기존 `analysis.request.requester_left` 로 센다 |

로그(INFO): `중지 회의 메일 접수 완료`·`발송 완료`·`이월 완료`·`건너뜀`(`noteId`·`followupId`·`kind`·`reason`), `중지 회의 후속 행 닫기 완료`, `회의 자동 종료 완료`·`건너뜀`·`미룸`(`noteId`·`followupId`·`reason`). `userId`·이메일·회의 제목은 싣지 않는다.

### 사람이 행을 마감하는 절차 (APP-1315)

DLQ 로 간 메시지의 행은 접수 표식이 15분 지나면 접수 틱이 `SKIPPED(delivery_failed)` 로 마감한다. 틱이 멈춰 있거나(스케줄러 정지 경보) 플래그가 꺼진 채로 남은 행을 닫아야 할 때만 사람이 lab 경유로 다음을 한다(플래그 변경과 같은 기록 규칙).

```sql
-- 확인: 접수 표식이 오래 남은 리마인더
SELECT id, note_id, reminder_queued_at FROM paused_meeting_followups
WHERE closed_at IS NULL AND reminder_status = 'PENDING' AND reminder_queued_at < now() - interval '15 minutes';

-- 마감(리마인더). 예고 판정이 없으므로 자동 종료도 함께 닫는다
UPDATE paused_meeting_followups
SET reminder_status = 'SKIPPED', reminder_reason = 'delivery_failed', reminder_queued_at = NULL,
    reminder_settled_at = now(), auto_end_announced = false,
    auto_end_status = 'SKIPPED', auto_end_reason = 'not_announced', updated_at = now()
WHERE id = :id AND reminder_status = 'PENDING';
```

종료 후보 수(자동 종료를 켜기 전 확인): `SELECT count(*) FROM paused_meeting_followups WHERE closed_at IS NULL AND auto_end_status = 'PENDING' AND reminder_status <> 'PENDING' AND auto_end_announced`.

## 경보의 주인

경보는 담당자 한 명과 Slack 채널 하나를 정해 보낸다(이름은 운영 문서에 적고, 이 문서에는 옮기지 않는다). 경보 규칙을 만든 뒤 **장애 주입으로 사람이 실제로 받았는지** 확인한다: 스케줄러를 멈춘다, DLQ에 시험 메시지를 넣는다, 시험 주소(SES 메일박스 시뮬레이터)로 반송을 일으킨다. 받지 못했으면 리마인더 활성화 게이트(`rollout.md`)를 통과하지 못한다.

## 효과 판단

노트 id는 분석 도구에 보내지 않으므로 효과를 제품 사건으로 판단할 수 없다. 효과 판단의 정본은 서버의 후속 행(`paused_meeting_followups`)이고 제품 사건은 보조다. 켠 뒤 4주 동안 전수로 추적한다. PRO-64의 배포일과 리마인더의 배포일을 나눠 본다.

| 구분 | 정의 |
|---|---|
| 분모 | 리마인더 기한에 도달한 중지 |
| 결과 | 재개(`closed_reason=superseded`), 직접 종료(`closed_reason=ended`), 여전히 중지, 삭제(삭제 시점에 센 건수), 권한 변화(`SKIPPED(not_member)`) |
| 가치 | 직접 종료 뒤 분석이 만들어진 건수, 검토 회의가 열린 건수 |
| 해악 | 잘못된 수신자, 재개·종료 뒤에 나간 발송, 불만·문의 |

「중지 회의가 하루 1통에도 못 미친다」는 재고와 사건 수로 추론할 수 없다. 사용자별 하루 건수는 시험 모드에서 직접 센다. 읽기 전용 질의는 운영 DB에 점검용 lab 경유로만 돌린다.

### 효과 판단 질의 (APP-1307)

읽기 전용이고 운영 DB에 lab 경유로만 돌린다. `:since`는 켠 날, 분모는 리마인더 기한에 도달한 중지다.

```sql
SELECT
  CASE
    WHEN f.closed_reason = 'superseded' THEN 'resumed'
    WHEN f.closed_reason = 'ended' THEN 'ended_by_person'
    WHEN f.auto_end_status = 'ENDED' THEN 'auto_ended'
    WHEN f.reminder_reason = 'not_member' THEN 'permission_changed'
    WHEN n.meeting_status = 'PAUSED' THEN 'still_paused'
    ELSE 'other'
  END AS outcome,
  f.reminder_status,
  count(*) AS pauses
FROM paused_meeting_followups f
JOIN notes n ON n.id = f.note_id
WHERE f.reminder_due_at >= :since AND f.reminder_due_at <= now()
GROUP BY 1, 2
ORDER BY 1, 2;
```

- 삭제된 노트의 행은 `CASCADE`로 사라져 이 질의에 안 나온다. 삭제 건수는 삭제 시점 지표가 필요하다(아직 없음 — 노트 삭제 경로에 걸 훅이 분석 요청 id 수집용 `NoteDeletionContributor`뿐이라 이 이슈에서 달지 않았다).
- 리마인더 지연: `reminder_settled_at - reminder_due_at` 분포(`reminder_status = 'SENT'`).

## 제품 사건 (PostHog)

새 사건은 PostHog로만 보낸다. GA4는 유입·광고 전환 네 가지(`login_started`, `desktop_download_clicked`, `sign_up`, `first_recording`)만 유지한다. 이름은 과거형 snake_case다.

**이름 등록이 먼저다.** web은 `AnalyticsEvent` 타입과 `WebEventProperties`에, server는 `ProductEventName` enum에 등록하지 않으면 보낼 수 없다. 등록과 같은 PR에서 docs의 사건 목록([`analytics-and-search.md`](../../PRO-58-서비스-온보딩과-사용자-문서/docs/analytics-and-search.md) 3절·5절)과 사건 spec([APP-1071](../../PRO-58-서비스-온보딩과-사용자-문서/spec/APP-1071/spec.md))을 갱신한다.

속성은 enum과 개수뿐이다. `noteId`·이메일·이름·제목은 싣지 않는다. 사람은 web `identify`와 같은 `userId`이고 워크스페이스는 `workspace_id` 속성이다. 서버 사건은 커밋 뒤에 자기 실행기에서 보내고 실패해도 본 요청을 막지 않으며, 시험 워크스페이스의 사건은 버린다(`ProductEvents`).

### 서버 사건 (heymoa-server `ProductEvents`)

| 이름 | 언제 | 누구로 | 속성 |
|---|---|---|---|
| `meeting_paused_reminder_sent` | 리마인더 메일을 보냈을 때 | 수신자 | `workspace_id`, `idle_days`(실제 중지 일수), `late`(켜는 날 이미 지난 늦은 리마인더인가) |
| `meeting_auto_ended` | 시스템이 중지된 회의를 종료했을 때(A-2) | 분석 요청자 | `workspace_id`, `idle_days`, `reminded`(리마인더를 보냈는가) |
| `meeting_auto_end_notice_sent` | 자동 종료 안내 메일을 보냈을 때(A-2) | 수신자 | `workspace_id`, `idle_days` |
| `notification_created` | 알림 행을 만들었을 때 | 수신자 | `type` |
| `notification_mail_skipped` | 메일을 건너뛰었을 때 | 수신자 | `kind`, `reason`(`no_recipient`, `no_email`, `not_member`, `muted`, `opted_out`, `recipient_invalid`, `delivery_failed`) |
| `email_unsubscribed` | 수신거부 토큰으로 설정이 바뀌었을 때 | 토큰의 사용자 | `kind`, `via`(`link`, `one_click`) |
| `meeting_analysis_completed`(기존) | 기존대로 | 분석 요청자 | `auto_ended` 속성 추가를 검토한다(자동 종료분과 일반 분석 구분) |

- 「sent」는 SES 접수이고 도착이 아니다. 도착 여부는 구성 세트 이벤트와 3층 지표로 본다.
- 리마인더는 중지 한 번에 한 통뿐이므로 몇 번째 리마인더인지를 가르는 `stage` 속성은 두지 않는다.
- `mail.send{kind,outcome=sent}`는 SES가 받은 수를 센다. 계정 억제 목록은 보통 접수 뒤 폐기로 처리하므로 억제된 주소로의 발송도 `sent`에 들어갈 수 있다(추정). 도착 여부는 3층의 SES 지표로 본다.
- `utm_campaign`의 값 규칙은 `analytics-and-search.md` 4절(소문자, 구분은 `-`)과 이 프로젝트의 메일 종류 이름(`meeting_paused_reminder`)이 어긋난다. 어느 쪽으로 맞출지 spec이 정한다.

### web 사건 (`track()`)

| 이름 | 속성 | 언제 |
|---|---|---|
| `notifications_opened` | `unread_count` | 알림 모달을 열었을 때 |
| `notification_clicked` | `type`, `was_unread` | 알림 행을 눌러 이동했을 때 |
| `notifications_all_read_clicked` | `count` | 모두 읽음을 눌렀을 때 |
| `settings_tab_opened`(기존) | 기존 `section`에 `notifications`를 더하고 `from`(`modal`, `settings`)을 추가 | 알림 설정 탭을 열었을 때(모달의 이동 버튼 포함) |
| `notification_setting_changed` | `scope`(`all`, `email`, `type`), `type`, `channel`, `enabled` | 스위치를 바꿨을 때 |
| `notification_settings_reset` | 없음 | 기본값으로 되돌렸을 때 |
| `timeline_hint_shown` | `role`(`recorder`, `viewer`) | 타임라인 안내 말풍선을 띄웠을 때 |
| `timeline_hint_clicked` | `role` | 말풍선을 눌러 타임라인으로 이동했을 때 |
| `timeline_hint_dismissed` | `reason`(`auto`, `close`) | 자동으로 닫히거나 ×로 닫았을 때 |
| `note_opened`(기존) | 기존 `workspace_id`·`view`에 `source`(`list`, `notification`, `mail`)를 더함 | 지금은 노트 목록 행을 눌렀을 때만 나간다. 메일 링크(`utm_medium=email`)나 알림 모달 이동으로 노트 주소를 직접 여는 경로에는 이 사건이 없으므로 **노트 라우트 진입에 새 발화 지점**을 만든다. 목록 클릭과 이중으로 세지 않게 한 진입에 한 번만 보낸다 |

기존 `settings_tab_opened`의 속성 이름은 `section`이다(`WebEventProperties`). 새 `notifications` 값은 이 이름 아래 더한다.

### 보려는 깔때기

| 목적 | 순서 |
|---|---|
| 리마인더 | `meeting_paused_reminder_sent` → `note_opened(source=mail)` → `recording_start_clicked` 또는 `meeting_ended` |
| 자동 종료 | `meeting_auto_ended` → `meeting_analysis_completed` → `note_opened(source=notification)` → `summary_confirmed` |
| 알림 | `notification_created` → `notifications_opened` → `notification_clicked` |
| 끄는 비율 | `notification_setting_changed(enabled=false)`, `email_unsubscribed` |
| 타임라인 안내 | `timeline_hint_shown` → `timeline_hint_clicked`, 효과는 기존 `note_tab_opened(tab=context)` 비율 |

효과 측정은 앞 두 줄의 첫 단계에서 둘째 단계로 가는 비율이다. 이 비율이 어느 값이어야 성공인지는 프로젝트 시작 시점에 정하지 않았다(`미확인`).

## 메일 추적 세 층

[`integration.md`](integration.md)가 전체를 설명한다. 관측 쪽 요약은 다음과 같다.

| 층 | 신호 | 한계 |
|---|---|---|
| 1. 서버 사건 | 위 서버 사건과 `mail.send` 지표(성공은 SES 접수) | 메일 앱에서 열렸는지, 도착했는지는 모른다 |
| 2. 도착지 측정 | 링크의 고정 UTM과 `note_opened(source=mail)` | 링크를 눌렀을 때만 센다. 열람 수는 모른다 |
| 3. 전달 품질 | SES 구성 세트의 전달·반송·컴플레인 이벤트와 계정 수준 CloudWatch 지표 | 일부 사업자의 스팸 신고는 돌아오지 않아 컴플레인 0건이 불만 없음이 아니다 |

열람 확인용 픽셀과 SES 클릭 링크 재작성은 쓰지 않는다. 구성 세트와 이벤트 대상은 **리마인더를 켜는 활성화 게이트**이고 I12가 만든다. 현재 사실: 코드는 구성 세트를 지정하지 않고, 계정 억제 목록이 BOUNCE·COMPLAINT에 켜져 있으며, 최근 14일 실제 발송은 5통이다(2026-10-21).

## 신호 흐름

```mermaid
flowchart LR
    APP["server api"] --> METRIC["Micrometer(globalRegistry)"] --> GRAFANA["Grafana 패널"] --> ALERT["경보"]
    APP --> LOG["구조화 로그(Loki)"] --> INVESTIGATE["원인 확인"]
    APP -->|"커밋 뒤, 자기 실행기"| PH["PostHog(서버 사건)"]
    WEB["heymoa-web"] -->|"track()"| PH
    SES["SES"] --> CW["CloudWatch 계정 수준 지표"] --> GRAFANA
    SQS["SQS · DLQ"] --> CW
```

CloudWatch 지표를 Grafana에서 볼 수 있는지(데이터소스 설정)는 확인하지 못했다(`미확인`). 보이지 않으면 콘솔에서 보는 절차를 운영 문서에 적는다.

## 실패 식별자

- 후속 행 id와 노트 id가 서비스를 가로지르는 키다: 스케줄러 로그 → outbox 행 → 큐 메시지 → 소비자 로그 → SES `messageId`. 로그에는 `noteId`, `followupId`, `reason`, `exception`만 남기고 이메일·이름·회의 제목은 남기지 않는다(`harness/rules/logging.md`).
- 알림은 `notificationId`, 스트림 연결은 연결 id(사용자 id와 별개)를 로그의 키로 쓴다.
- 대시보드와 경보가 읽는 기존 로그 문구(`APP-861`의 보호 목록)는 바꾸지 않는다. 새 로그는 한글 동사구 + `key={}` 형식으로 더한다.

## 확인과 대응

| 정상 기준선 | 이상 감지 | 담당자의 첫 조치 |
|---|---|---|
| 시험 모드 후보 수가 실측 규모(중지 상태 12개, 2026-10-21)와 크게 다르지 않다 | 후보가 급증하거나 `eligible_since`보다 오래된 후보가 보인다 | `eligible_since`와 후보 쿼리를 확인한다 |
| 리마인더 처리 지연이 허용 범위 안이다 | 지연 급증, 접수 표식 체류 | 스케줄러·큐·SES 순으로 확인한다. 큐가 막혔으면 접수를 멈춘다 |
| 반송·컴플레인이 없다 | 1건이라도 원인 불명, 또는 비율이 중단선을 넘음 | DB 운영 플래그를 끄고 대상 주소·템플릿을 확인한다 |
| 종료 완료 ≈ 분석 접수 완료 | 종료는 있는데 접수가 없는 노트 | 요청자 조건·분석 접수 로그(`회의 분석 자동 요청 건너뜀`의 `reason`)를 본다 |
| 스트림 연결이 배포 때만 끊기고 곧 돌아온다 | 연결 수가 회복되지 않거나 발행 실패율 상승 | Valkey 상태를 보고, 끊긴 쿼리가 지금 간격의 폴링으로 돌아가 화면을 지탱하는지 확인한다 |
