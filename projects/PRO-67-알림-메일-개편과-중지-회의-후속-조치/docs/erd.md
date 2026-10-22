# PRO-67 데이터 관계 변경 제안

> PRD: [`../prd.md`](../prd.md)

## 다루는 데이터

모두 `heymoa-server`가 소유하는 PostgreSQL 데이터다. 알림 행은 받는 사용자의 것이고, 원본(초대·노트·워크스페이스)이 지워져도 남는다. 알림 설정은 사용자의 것이다. 후속 행은 회의의 것이라 노트를 지우면 같이 지운다(노트는 물리 삭제이고 회의 소유 데이터는 FK `CASCADE`로 지우는 규칙, `DeleteNoteService`). 이메일 하루 카운터와 운영 플래그 표는 운영 보조 데이터다.

열 이름·길이·제약 이름은 제안이다. 정본은 구현 이슈의 Flyway 마이그레이션이다(파일 이름은 `V{yyyyMMdd}_{HHmm}__slug.sql`, 제약 이름은 `pk_`·`uk_`·`ck_`·`fk_`·`idx_` 관례, id는 `VARCHAR(13)` TSID, 시각은 `TIMESTAMP(6) WITH TIME ZONE`).

## 관계

```mermaid
erDiagram
    users ||--o{ notifications : "수신"
    users ||--o| notification_settings : "사용자 단위"
    users ||--o{ notification_preferences : "종류·채널별"
    users ||--o{ user_mail_daily_counters : "상한 묶음·KST 날짜별"
    notes ||--o{ paused_meeting_followups : "중지 한 번마다"

    notifications {
        varchar_13 id PK
        varchar_13 user_id FK
        varchar_30 type "CHECK 제거"
        varchar_13 resource_id "원본 id. FK 없음"
        jsonb payload "신규, 표시용 스냅샷"
        varchar_100 dedupe_key "신규, (user_id, dedupe_key) 유일"
        timestamptz read_at
        timestamptz created_at
    }
    notification_settings {
        varchar_13 user_id PK
        boolean mute_all
        boolean mute_email
    }
    notification_preferences {
        varchar_13 user_id PK
        varchar_30 type PK
        varchar_10 channel PK "WEB 또는 EMAIL"
        boolean enabled
    }
    paused_meeting_followups {
        varchar_13 id PK
        varchar_13 note_id FK "ON DELETE CASCADE"
        varchar_13 pause_session_id "FK 없음"
        timestamptz paused_at
        varchar_13 recipient_user_id
        timestamptz reminder_due_at "처음 도래 시각, 정렬 기준"
        varchar_10 reminder_status "PENDING SENT SKIPPED"
        varchar_40 reminder_reason "건너뜀 사유"
        varchar_20 reminder_defer_reason "마지막 이월 사유"
        timestamptz reminder_next_attempt_at "다음 시도 시각"
        timestamptz reminder_queued_at "outbox 접수 표식"
        timestamptz reminder_settled_at "SENT 또는 SKIPPED"
        timestamptz base_auto_end_due_at "고정"
        timestamptz auto_end_due_at "뒤로만 움직임"
        boolean auto_end_announced "예고 판정"
        varchar_10 auto_end_status "PENDING ENDED SKIPPED"
        varchar_40 auto_end_reason
        timestamptz auto_end_grace_at "완충을 쓴 시각, 한 번"
        timestamptz auto_ended_at
        varchar_10 notice_status "안내 메일 PENDING SENT SKIPPED"
        varchar_40 notice_reason
        timestamptz notice_next_attempt_at
        timestamptz notice_queued_at
        timestamptz notice_settled_at
        timestamptz closed_at "폐기"
        varchar_20 closed_reason "ended superseded"
    }
    followup_operational_flags {
        varchar_40 flag_key PK
        boolean enabled
        timestamptz value_at "eligible_since 같은 시각 값"
        timestamptz updated_at
    }
    user_mail_daily_counters {
        varchar_13 user_id PK
        varchar_30 cap_group PK "상한 묶음. 리마인더와 안내 메일이 같다"
        date day PK
        int sent_count
    }
```

## 각 테이블이 담는 것

### notifications (기존, 확장)

기존 열은 `id`, `user_id`, `type`(30자), `resource_id`(13자, NOT NULL), `read_at`, 감사 시각이다. 만든 마이그레이션은 V15 하나이고 이후 이 표를 바꾼 것이 없다.

- `type`의 DB CHECK(`ck_notifications_type`)를 없애고 코드의 정책 표와 `ExposedEnumContractTest`가 허용 종류를 지킨다. 가장 긴 새 종류(`MEETING_PAUSED_REMINDER`, 23자)가 30자에 들어간다.
- `resource_id`는 원본을 가리키는 id다(초대 id, 노트 id). 외래키를 걸지 않는다. 사용자 FK(`fk_notifications_user`, `ON DELETE` 없음)는 그대로 둔다.
- `payload`는 목록을 그리는 데 필요한 표시용 값을 알림이 만들어진 순간의 값으로 담는다(JSONB, null 허용, 크기 상한을 CHECK로 둔다). **사람 이름은 어느 종류에도 담지 않고 사람 id만 보존한다.** 문장은 담지 않는다. 문장은 web의 문구 파일이 만든다(언어 설정이 있어 payload에 문장을 넣으면 번역이 안 된다).

| 종류 | payload에 담는 값 | 목록이 현재 원본에서 읽는 값 |
|---|---|---|
| `WORKSPACE_INVITATION`(기존) | 초대 id, 워크스페이스 id·이름, 초대자 id | 초대 상태(대기·수락·거절·취소·만료)와 초대자의 그 워크스페이스 표시 이름. 원본이 없으면 읽지 못하고 payload만 보인다 |
| `ANALYSIS_READY`(신규) | 워크스페이스 id·이름, 노트 id·제목, 자동 종료 여부(`autoEnded`), 자동 종료일 때 중지 영업일 수 | 없음 |

- **노트 제목과 워크스페이스 이름은 알림이 만들어진 순간의 사본이고, 노트를 지워도 지우지 않는다**(결정 6 유지). 개인정보 처리방침의 「노트 삭제가 처리되면 지체 없이 파기」와의 차이는 처리방침 개정에서 고지로 푼다: 서비스 알림·메일에 회의 제목이 들어가고, 발송된 메일은 회수할 수 없고, 알림 이력은 계정 삭제 때까지 보관된다(`security.md`, 트랙 A 출시 조건).
- `dedupe_key`는 같은 사건의 알림이 두 번 생기지 않게 한다(100자). 형식은 `<type>:<원본 id>`를 제안한다(`ANALYSIS_READY:<noteId>`, `WORKSPACE_INVITATION:<invitationId>`). 유일성은 `(user_id, dedupe_key)`에 건다. 키에 사용자를 넣지 않아도 되고, 같은 사건을 두 사람에게 보낼 수 있다. `NULL`인 옛 행끼리는 충돌하지 않는다.
- 조회 축은 지금처럼 `(user_id, created_at DESC, id DESC)`이다. 안 읽은 개수와 안 읽음 탭, 모두 읽음 일괄 갱신을 위해 부분 인덱스 `(user_id) WHERE read_at IS NULL`을 더한다.
- 중지 리마인더는 메일만이라 `notifications` 행을 만들지 않는다.

### notification_settings, notification_preferences (신규)

- `notification_settings`는 사용자 한 명당 최대 한 행이다. 행이 없으면 둘 다 꺼짐이 아닌 상태(`mute_all=false`, `mute_email=false`)다.
- `notification_preferences`는 사용자가 정책 표의 기본값과 다르게 고른 (종류, 채널)만 담는다. 채널 CHECK는 `WEB`·`EMAIL`뿐이고 종류에는 CHECK를 두지 않는다. 행이 없으면 정책 표의 기본값이므로 새 종류를 더해도 백필이 필요 없다.
- 유효 설정 계산은 다음과 같다. 필수 알림은 설정을 무시한다.

```text
웹으로 받음  = 필수 또는 (종류의 웹 선택 그리고 mute_all 아님)
메일로 받음  = 필수 또는 (종류의 메일 선택 그리고 mute_email 아님)
```

- 두 전체 끄기는 채널별로 서로 독립이다(2026-10-22, APP-1353). `mute_all` 은 「인앱 알림 모두 끄기」라 웹(인앱)만, `mute_email` 은 「메일 모두 끄기」라 메일만 가린다. 열 이름 `mute_all` 은 마이그레이션 없이 그대로 둔다.
- 「인앱 알림 모두 끄기」는 종류별 값을 지우지 않고 가려서, 풀면 이전 선택이 돌아온다. 「기본값으로 되돌리기」는 그 사용자의 `notification_preferences` 행을 지우고 `notification_settings`를 초기화한다. 두 번 해도 결과가 같다.
- 쓰기는 `INSERT … ON CONFLICT … DO UPDATE` 한 문장이다. 메일 수신거부(서명 링크)도 같은 문장으로 `(사용자, 종류, EMAIL, enabled=false)`를 쓴다.
- 서버의 다른 사용자 설정 선례는 `users.language`(조건부 네이티브 UPDATE 한 문장)와 `PATCH /v1/users/me`다. 알림 설정에는 쓸 수 있는 저장소가 아니고, 종류×채널이 늘어도 열이 늘지 않도록 별도 표를 쓴다.

### paused_meeting_followups (신규)

- 행 하나는 **중지 한 번**이다. 유일 키는 `(note_id, pause_session_id)`이다. 같은 중지에 후보를 두 번 읽어도 행이 하나다. 재개했다가 다시 녹음하고 중지하면 새 세션이 생기므로 새 행이 생긴다. 이 유일 제약은 노트 FK의 선두 열 인덱스 요건(`IndexCoverageIT`)도 채운다. 같은 열의 일반 인덱스를 따로 두지 않는다(접두사 중복 검사에 걸린다).
- `pause_session_id`는 중지를 만든 세션(`started_at`이 있는 마지막 세션)의 id이고 세션에 FK를 걸지 않는다. 세션도 노트와 함께 사라지고, FK를 걸면 노트 삭제 `CASCADE` 사슬에 이중 경로가 생긴다. `paused_at`은 그 세션 `ended_at`의 사본이다.
- `recipient_user_id`는 만들 때 정한다(그 세션의 `started_by_user_id`, 없으면 노트의 `meeting_started_by_user_id`). 이메일은 담지 않고 소비 때 사용자 테이블에서 읽는다. 워크스페이스 id는 담지 않는다(노트 → 프로젝트 조인으로 구한다).
- 리마인더: `reminder_due_at`은 만들 때 한 번 계산하는 처음 도래 시각이고, 대기 행을 **가장 오래 기다린 순서**로 고르는 정렬 기준이다. `reminder_status`는 `PENDING`·`SENT`·`SKIPPED` 셋뿐이다. 이월은 상태가 아니라 `PENDING`에 `reminder_next_attempt_at`(다음 시도 시각)과 `reminder_defer_reason`(마지막 이월 사유)을 적는 것이다. `reminder_queued_at`은 outbox에 접수한 시각의 표식이다(상태가 아니다). `reminder_reason`은 `SKIPPED`의 사유 코드이고, `reminder_settled_at`은 `SENT` 또는 `SKIPPED`로 마감한 시각이다(마감 전에는 null이라는 CHECK를 건다). **이월 중인 행은 마감 시각을 채우지 않는다.** 접수 시각과 발송 시각을 따로 남겨도 된다.
- 자동 종료: `base_auto_end_due_at = paused_at + 3영업일`은 행을 만들 때 한 번 정하고 바꾸지 않는다. `auto_end_due_at`은 처음에 base와 같고, 리마인더가 마감되면 `max(현재 값, reminder_settled_at + 1영업일)`로, 완충이 쓰이면 `max(현재 값, 최근 세션 생성 시각 + 24시간)`로 올라간다. **줄어드는 갱신은 없다**(앱 코드와 테스트가 지킨다). `auto_end_announced`는 리마인더를 마감할 때 한 번 정하는 예고 판정이고 거짓이면 같은 트랜잭션에서 `auto_end_status`를 `SKIPPED`(사유 `not_announced`)로 닫는다. `auto_end_status`는 `PENDING`·`ENDED`·`SKIPPED`, `auto_ended_at`은 `ENDED`일 때만 값이 있다(CHECK). `auto_end_grace_at`은 완충을 쓴 시각이고 값이 있으면 다시 쓰지 않는다.
- 안내 메일(`notice_*`): 자동 종료가 `ENDED`가 되는 트랜잭션에서 `notice_status`를 `PENDING`으로 만들고 리마인더와 같은 모델(`SENT`·`SKIPPED`, 이월은 `notice_next_attempt_at` 이동, `notice_queued_at` 표식)을 따른다. 메일 결과는 `auto_end_status`를 바꾸지 않는다.
- `closed_at`과 `closed_reason`(`ended` 사람이 종료함, `superseded` 실제 녹음이 시작된 더 새로운 세션이 생김)가 **행을 닫는다.** 닫힌 행은 두 축 모두 처리하지 않는다. 노트가 삭제되면 행이 `CASCADE`로 사라지므로 닫힘 사유가 아니다. 재개 시도 중·기능 꺼짐·허용 목록 밖·기한 전은 닫지 않고 **보류**(행을 건드리지 않음)하므로 열 값이 없다.
- 부분 인덱스: `reminder_next_attempt_at WHERE closed_at IS NULL AND reminder_status = 'PENDING' AND reminder_queued_at IS NULL`, `auto_end_due_at WHERE closed_at IS NULL AND auto_end_status = 'PENDING' AND reminder_status <> 'PENDING'`. 마감·닫힘 행은 인덱스에서 빠지므로 행이 쌓여도 틱이 느려지지 않는다. 후보 쿼리를 위해 `notes (id) WHERE meeting_status = 'PAUSED'`도 더한다(`notes`에는 프로젝트 기준 인덱스뿐이다).
- 노트 응답의 「자동 종료 예정 시각」과 「자동 종료 사유」는 이 행에서 읽는다. 노트 테이블에 열을 더하지 않는다. **예정 시각은 행이 있고 `auto_end_announced`가 참이며 상태가 `PENDING`일 때만 내려준다.** 시험 모드와 예고하지 않은 행은 행이 없거나 예고가 거짓이므로 null이다. 마감 뒤에도 행을 남기는 것은 지표 근거와 `ANALYSIS_READY`의 `autoEnded` 판정 때문이다.
- 시험 모드는 행을 만들지 않고 후보와 계산한 기한만 운영자 로그·지표로 남긴다(공개 필드에는 나가지 않는다). 행 생성도 상태 변경이어서, 시험 모드를 끄는 순간 그동안 쌓인 행이 일제히 실행되는 일을 막는다.
- 효과 판단은 이 행으로 한다(`observability.md`). 분모는 기한에 도달한 중지, 결과는 `closed_reason`·`reminder_status`·`auto_end_status`·재개 여부의 조합이다. 제품 분석 사건에는 노트 id를 보내지 않으므로 이 행이 정본이다.

### followup_operational_flags (신규)

- 리마인더 생산(`reminder_produce`), 리마인더 소비(`reminder_consume`, 안내 메일 소비를 포함), 자동 종료 실행(`auto_end_execute`) 세 켜짐 값을 담는 작은 표다. 실행 직전에 읽으므로 **재시작이나 배포 없이** 바뀐다. 환경 변수는 이 행이 없을 때의 기본값일 뿐이고, 행이 있으면 행이 이긴다(`rollout.md`).
- `value_at`은 시각 값을 담는다. `eligible_since`는 처음 실제로 켤 때 한 번 써 넣고 이후 갱신하지 않는다(갱신하지 않는다는 점은 앱 코드와 테스트가 지킨다).
- 표가 작아 읽기 비용은 틱당·소비당 한 번의 기본 키 조회다. 이 코드베이스에 같은 성격의 선례는 없다(`미확인`). 바꾸는 방법은 운영 절차로 둔다(lab 경유 RDS 접근, `rollout.md`).

### user_mail_daily_counters (신규)

- 사용자당 하루 메일 상한을 지키는 카운터다(사용자, 상한 묶음, KST 날짜). 중지 리마인더와 자동 종료 안내는 같은 묶음으로 함께 센다. 읽고 세고 넣는 방식은 인스턴스가 둘이면 상한이 깨지므로 한 문장의 조건부 갱신으로 올린다.

```sql
INSERT INTO user_mail_daily_counters (user_id, cap_group, day, sent_count, updated_at)
VALUES (:userId, :capGroup, :day, 1, now())
ON CONFLICT (user_id, cap_group, day)
DO UPDATE SET sent_count = user_mail_daily_counters.sent_count + 1, updated_at = now()
WHERE user_mail_daily_counters.sent_count < :limit
RETURNING sent_count;   -- 행이 돌아오지 않으면 상한이다
```

- **예약은 소비자가 발송 직전에 같은 트랜잭션에서 한다.** 발송이 던지면 롤백돼 예약도 돌아간다. 스케줄러가 접수 때 예약하면 큐 지연 때 날짜가 어긋난다. 기존 속도 제한(Valkey `INCR`)은 롤백이 없어 이 요구에 맞지 않는다.
- 예약하지 못하면(상한 초과) 메일을 건너뛰지 않고 후속 행의 `reminder_next_attempt_at`을 다음 영업일 10시로 옮긴다(이월, `reminder_defer_reason = daily_cap`). 마감하지 않으므로 `reminder_settled_at`은 채우지 않고, 처리 순서는 `reminder_due_at`이 앞선 행부터다. 날짜는 `SERVICE_ZONE`(Asia/Seoul)의 날짜다. 7일이 지난 행은 정리 작업이 지워도 된다.

## 불변식

| 불변식 | 강제하는 곳 | 위반 감지 |
|---|---|---|
| 같은 사건의 알림은 사용자당 한 행이다 | DB: `(user_id, dedupe_key)` 유일 | 유일 제약 위반 로그, `notification_created` 대비 행 수 |
| 알림 행은 원본이 지워져도 남는다 | 외래키·연쇄 삭제를 걸지 않는다 | 원본 삭제 후 알림 목록 조회 테스트 |
| 중지 한 번에 후속 행은 하나다 | DB: `(note_id, pause_session_id)` 유일, `ON CONFLICT DO NOTHING` | 유일 제약 위반 로그 |
| 후속 행은 노트와 같이 사라진다 | DB: `note_id` FK `ON DELETE CASCADE` | 노트 삭제 테스트 |
| 리마인더가 마감(`SENT`·`SKIPPED`)됐으면 마감 시각이 있고 아니면 없다. 이월은 마감이 아니다 | DB CHECK | 제약 위반 |
| `auto_end_due_at`은 줄어들지 않고 `base_auto_end_due_at`은 바뀌지 않는다 | 앱 코드(갱신 문장에 `GREATEST`)와 테스트 | 기한이 줄어드는 갱신이 없다는 테스트 |
| 자동 종료는 리마인더 마감 전에 일어나지 않고, 예고하지 않은 행은 종료하지 않는다 | 자동 종료 경로의 조건 | 마감 안 된 행·미예고 행이 종료된 적이 없다는 테스트 |
| 켜짐 값은 실행 직전에 읽는다 | 틱과 소비자 | 플래그를 끈 뒤 한 틱 안에 멈춘다는 시험 |
| 한 사용자에게 하루 상한을 넘겨 보내지 않는다 | DB: 조건부 갱신 한 문장 | `sent_count`가 상한을 넘은 행이 없다 |
| 필수 알림은 설정으로 끌 수 없다 | 코드: 정책 표의 필수 표시 | 설정 API가 필수 종류에 거절을 낸다는 테스트 |

## 생성·변경·삭제

| 행 | 만드는 주체 | 바꾸는 주체 | 지우는 주체 |
|---|---|---|---|
| `notifications` | 디스패처(초대는 초대 트랜잭션 안) | 읽음 처리 API만 `read_at`을 바꾼다 | 아무도 지우지 않는다. 계정 삭제 기능이 생기면 그 사용자의 행만 지운다(사용자 FK에 `ON DELETE`가 없어 알림을 먼저 지워야 한다) |
| `notification_settings`·`notification_preferences` | 설정 API(처음 바꿀 때) | 설정 API, 수신거부 API | 기본값으로 되돌리기가 지운다 |
| `paused_meeting_followups` | api 스케줄러(스캔) | 스케줄러(기한 도래), 소비자(발송 결과·이월), 자동 종료 경로 | 노트 삭제의 `CASCADE` |
| `followup_operational_flags` | 마이그레이션(기본 행) | 운영자(SQL) | 아무도 지우지 않는다 |
| `user_mail_daily_counters` | 메일 소비자(예약) | 같은 예약 | 정리 작업(필요할 때) |

## 기존 데이터

기존 `notifications` 행에는 `payload`와 `dedupe_key`가 없다. 이전 순서와 검산은 [`migration.md`](migration.md)에 있다. 새 테이블은 빈 채로 시작한다.
