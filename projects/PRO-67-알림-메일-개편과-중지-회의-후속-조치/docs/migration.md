# PRO-67 마이그레이션

> PRD: [`../prd.md`](../prd.md)

## 대상과 기준선

옮기는 데이터는 기존 `notifications` 행 하나뿐이다. 새 테이블은 빈 채로 시작하고 백필하지 않는다. 중지된 옛 회의의 후속 행도 만들지 않는다(`rollout.md`의 `eligible_since`).

## 트랙별 마이그레이션 순서

| 트랙 | 스키마 변화 | 비고 |
|---|---|---|
| A-1 | 새 테이블 `paused_meeting_followups`(리마인더·자동 종료·안내 메일·닫힘 열 전부), `followup_operational_flags`, `user_mail_daily_counters`, `notification_settings`, `notification_preferences` | 모두 새 테이블이라 옛 인스턴스·롤백에 영향이 없다. 자동 종료·안내 열은 만들어 두되 실행기는 A-2가 켠다. `notifications`는 건드리지 않는다 |
| B | `notifications` 일반화(`payload`·`dedupe_key`·CHECK 제거), 백필, 조회 전환 | 아래 1~5단계. 롤백 하한이 생긴다 |
| C | 없음 | 스키마 변화 없이 Valkey 채널과 SSE만 더한다 |

아래 「단계」는 트랙 B의 `notifications` 전환이다.

| 항목 | 값 |
|---|---|
| 기존 알림 행 수, 안 읽은 수 | `미확인`. 운영 DB에서 아직 세지 않았다 |
| 원본(초대·워크스페이스·초대자)이 사라져 지금 목록에서 숨겨진 행과 그 가운데 안 읽은 수 | `미확인`. 초대·워크스페이스·사용자를 지우는 경로가 코드에 없어 0일 것으로 추정한다(운영 SQL로만 확인할 수 있다). 0이 아니면 조인을 없앨 때 그 미읽음이 배지에 나타난다 |
| 알림 종류 | `WORKSPACE_INVITATION` 하나(DB CHECK `ck_notifications_type`) |
| 기존 조회 | 초대·워크스페이스·초대자를 inner join. 개수 조회도 같은 조인(`NotificationQueryDaoImpl`). 응답 DTO는 `invitation`을 필수 필드로 갖고, `ExposedEnumContractTest`가 종류를 `WORKSPACE_INVITATION` 하나로 못박는다. 읽기 경로 전체가 「알림 = 초대」를 전제한다 |

기준선 두 값은 **첫 단계 착수 전에** 읽기 전용으로 센다(운영 DB는 점검용 lab 경유, 개수만 집계).

## 단계

```mermaid
flowchart LR
    BASE["0. 기준선 측정(읽기 전용)"] --> SCHEMA["1. 호환 스키마 + 새 종류를 읽는 reader"]
    SCHEMA --> BACKFILL["2. 기존 행 백필"]
    BACKFILL --> VERIFY["3. 검산"]
    VERIFY --> CUT["4. 목록·개수 조회 전환"]
    CUT --> PRODUCE["5. 새 종류 생산(플래그)"]
    VERIFY -->|"불일치"| FIX["백필을 다시 돌린다(멱등)"]
    CUT -->|"문제"| BACK["조회 코드를 이전 판으로"]
    PRODUCE -->|"문제"| OFF["생산 플래그를 끈다"]
```

운영 ECS 서비스의 server 배포는 **롤링**이다(최소 100%, 최대 200%, 서킷 브레이커, 한 번의 롤아웃 약 6분, desired 2에 오토스케일 2~3). `deploy/app/README.md`의 정지 후 시작 서술은 낡았다. 그러므로 옛 인스턴스와 새 인스턴스가 함께 뜨는 시간이 있고 호환 단계가 필요하다. 브라우저는 옛 web 번들로 새 server를, 새 번들로 옛 server를 부르는 구간이 있다. 컬럼 추가와 제약 완화를 먼저 하고, 새 종류를 읽을 수 있는 코드가 모든 인스턴스에 퍼진 뒤에야 새 종류를 만든다.

1. **호환 스키마와 reader (server 배포 1)**
   - `notifications`에 `payload jsonb`(null 허용, 크기 상한 CHECK)와 `dedupe_key`(null 허용)를 더하고 `ck_notifications_type` CHECK를 없앤다. `UNIQUE (user_id, dedupe_key)`를 건다. PostgreSQL에서 `NULL`끼리는 충돌하지 않으므로 옛 행에 영향이 없고 부분 인덱스가 필요 없다. 안 읽은 개수와 모두 읽음을 위한 부분 인덱스 `(user_id) WHERE read_at IS NULL`을 같이 만든다(인덱스 생성은 `lock_timeout`을 앞에 둔다).
   - 엔티티가 `type`을 enum 문자열로 읽는다(`NotificationEntity`). 옛 코드는 알 수 없는 문자열을 가진 행을 불러오는 순간 예외가 날 것으로 추정한다(실행으로 확인하지 못했다). 옛 목록·개수는 inner join이 새 종류 행을 SQL에서 걸러 영향이 없지만, 옛 코드가 새 종류 행의 id로 읽음 처리를 받으면 실패할 수 있다. 그래서 알 수 없는 종류를 만나도 요청이 깨지지 않는 reader를 먼저 배포한다. 옛 인스턴스는 초대 알림만 만들고 `payload`·`dedupe_key`를 비워 둔다.
   - 이 단계에서는 어떤 새 종류도 만들지 않는다.
2. **백필 (server 배포 2의 Flyway)**
   - 기존 행의 `dedupe_key`를 `WORKSPACE_INVITATION:<resource_id>`로, `payload`를 초대 id·워크스페이스 id·이름·초대자 id로 채운다. 원본이 사라진 행은 복원할 수 없으므로 `payload`를 비워 두고 목록이 일반 문구로 보이게 한다. 사람 이름은 어디에도 담지 않는다. 덮어쓰는 값이 없고 `NULL` 칸만 채우므로 원본 보존 문제가 없다.
   - 멱등이다. `payload`나 `dedupe_key`가 비어 있는 행만 갱신한다. Flyway는 한 번만 돌므로 **롤링이 끝난 뒤 같은 갱신을 한 번 더 돌리는 운영 절차**를 배포 점검표에 둔다(구 인스턴스가 `NULL` 칸으로 만든 행). 읽기 모델은 `payload`·`dedupe_key`가 `NULL`인 초대 행도 원본 조회로 보여 주는 폴백을 갖는다.
3. **검산** (아래 표)
4. **목록·개수 조회 전환 (같은 배포)**: 원본 inner join을 없애고 알림 행을 먼저 읽은 뒤 종류별로 필요한 원본만 배치 조회(또는 outer join)해 붙인다. 초대 카드는 초대 상태와 초대자의 워크스페이스 표시 이름이 살아 있는 값이어야 하므로 payload만으로 그리지 못한다. 응답에서 `invitation`은 초대 행에 한해 지금처럼 채워 옛 web이 깨지지 않게 하고, 새 종류 행에는 `payload`를 채운다. 필수 필드를 지우는 계약 변경은 새 web이 나간 뒤에 한다. 개수 조회도 같은 기준으로 바꾼다. 숨어 있던 미읽음이 있다면 이때 나타난다.
5. **새 종류 생산 (DB 플래그)**: 호환 reader가 서버 **전체 인스턴스**에 나가고 web이 새 종류를 그릴 수 있게 배포된 뒤에 `ANALYSIS_READY`를 만들기 시작한다(`rollout.md`의 트랙 B 게이트). 같은 이유로 새 메일 종류(리마인더·안내)의 outbox 메시지를 옛 인스턴스의 큐 리스너가 받으면 알 수 없는 이벤트 종류로 던져 재배달되고 3번 뒤 DLQ로 간다. 롤링이 모든 인스턴스에 끝난 뒤에 생산 플래그를 켠다. 발행 쪽은 알 수 없는 이벤트 종류의 행을 재시도로 세지 않고 1분 미룬다.

## 검산

| 확인할 것 | 명령·질의(읽기 전용) | 통과 기준 |
|---|---|---|
| 숨겨진 행과 숨겨진 미읽음 수(단계 0) | 아래 질의 1 | 값을 기록한다. 많으면 4단계 전에 처리 방침을 정한다 |
| `(user_id, resource_id)` 중복 | 아래 질의 2 | 0행. 유일 인덱스를 만들 수 있다 |
| 백필이 빈 곳 | 아래 질의 3 | 원본이 있는 행은 0행 |
| 배지와 목록이 같은 기준 | 같은 사용자의 안 읽은 개수와 `filter=UNREAD` 목록 길이를 대조(테스트) | 일치 |

```sql
-- 1. 숨겨진 행과 그 가운데 안 읽은 행
SELECT count(*) AS hidden_total,
       count(*) FILTER (WHERE n.read_at IS NULL) AS hidden_unread
FROM notifications n
WHERE NOT EXISTS (
  SELECT 1 FROM workspace_invitations i
  JOIN workspaces w ON w.id = i.workspace_id
  JOIN users u ON u.id = i.inviter_user_id
  WHERE i.id = n.resource_id);

-- 2. 유일 인덱스가 깨질 중복
SELECT user_id, resource_id, count(*) FROM notifications
GROUP BY user_id, resource_id HAVING count(*) > 1;

-- 3. 백필 뒤에도 비어 있는 행(원본이 있는데 payload 또는 dedupe_key가 null)
SELECT count(*) FROM notifications n
WHERE (n.payload IS NULL OR n.dedupe_key IS NULL)
  AND EXISTS (SELECT 1 FROM workspace_invitations i WHERE i.id = n.resource_id);
```

운영 DB에는 읽기 전용 질의만 한다. 백필은 Flyway 마이그레이션이 하고, 사람이 운영 DB를 직접 고치지 않는다.

## 되돌리기

- 단계 1(스키마)의 컬럼 추가는 되돌릴 필요가 없다(옛 코드가 모르는 null 허용 열은 남긴다는 레포 관례). 새 종류의 행이 한 건이라도 생기면 `ck_notifications_type`을 다시 걸 수 없으므로, CHECK를 되돌리려면 새 종류 행을 먼저 지우거나 `NOT VALID`로 걸어야 한다. 새 종류를 만들기 전에는 되돌릴 수 있다.
- 단계 2(백필)는 값을 채울 뿐이라 되돌릴 필요가 없다.
- 단계 4(조회 전환)는 코드를 이전 판으로 돌린다. 이전 코드는 초대 join이 되는 행만 읽으므로 새 종류 행은 보이지 않고 세지도 않는다. 단, 새 종류 행의 id로 읽음 처리를 요청하면 이전 코드는 enum을 읽지 못한다. 새 종류를 만들기 전에 되돌리면 이 경우가 없다.
- 단계 5는 생산 플래그를 끄면 멈춘다. 이미 만든 행은 남고 목록에 보인다.
- **롤백 하한**: 새 종류 행이 한 건이라도 생긴 뒤에는 1단계의 호환 reader보다 오래된 server 판으로 되돌리지 않는다. 옛 판은 알 수 없는 종류의 행을 불러오는 순간 enum 변환 실패로 단일 조회·읽음 요청이 500이 될 것으로 추정한다. 배포 점검표에 이 문장을 적고, 새 종류 행 존재 여부를 롤백 전에 확인하는 질의를 둔다.
- 복구 시간과 백업 위치는 이 마이그레이션이 데이터를 지우지 않으므로 별도 백업을 요구하지 않는다. 마이그레이션 적용 전 RDS 스냅샷 확보 여부는 운영 절차를 따른다(`미확인`).

## 기존 클라이언트

| 조합 | 허용 | 이유 |
|---|---|---|
| 옛 web + 새 server(단계 1~4) | 허용 | 옛 web은 초대 알림만 보고 `invitation` 필드를 그대로 받는다. 새 종류가 아직 없다 |
| 옛 web + 새 server(단계 5 이후) | 옛 번들에는 새 종류를 내지 않는다 | 새 web이 요청에 붙이는 스키마 표식이 있을 때만 새 종류를 목록·개수에 포함한다. 표식이 없는 옛 번들은 초대 알림만 본다. 옛 번들이 열린 탭에서 새 종류 행 때문에 목록 전체가 실패하는 일을 막는다. 옛 번들 응답 스키마 고정 픽스처로 시험한다 |
| 새 web + 옛 server | 허용(되돌림 대비) | 새 web은 새 경로가 없으면 지금 간격의 폴링과 초대 알림 목록만으로 돈다 |
| 옛 server 인스턴스 + 새 스키마(롤링 중) | 허용 | 컬럼은 null 허용이고 CHECK는 이미 없다 |
