# DB 를 「살아 있음」의 기준으로 쓴 자리 셋이 동시에 뒤집혔다

> 2026-09-18 16:30~16:47, RDS 프라이머리가 죽었고 우리 첫 증상부터 페일오버 시작까지 15분 15초가 걸렸다. RDS MultiAZ 프라이머리가 응답 불능에 빠졌는데 **AWS 는 15분 뒤에야 페일오버했다.** 그 사이 헬스체크가 DB 를 직접 찌르는 탓에 멀쩡한 태스크 둘이 unhealthy 로 판정돼 동시에 교체됐고, 기동이 Flyway 로 DB 에 전면 의존하는 탓에 **교체 태스크는 뜰 수 없었다.** 원인 사슬은 다 확인했지만 **무엇을 고칠지는 아직 정하지 않았다.**

- 이슈: [APP-644](https://linear.app/minswon/issue/APP-644)
- 프로젝트: 없음 (`_미분류`)
- 영향받는 서비스: heymoa-server, AWS (RDS·ECS·ALB)
- 계약 변경: 없음
- 코드 변경: **없음.** 대응 방향이 아직 결정되지 않았다
- 근거 계약·ADR: 없음
- 읽은 문서: docs `origin/main @ de89e49`

## 문제

### 시각표 (KST)

| 시각 | 일 |
|---|---|
| 16:25 | RDS CloudWatch 지표의 마지막 버킷 — **이후 15분 전 지표 결측** (DB 가 앱보다 최소 59초 먼저 죽었다는 증거) |
| 16:30:59 | **진짜 첫 증상** — `HikariPool-1 - Failed to validate connection` (2a). 11초 뒤 2b 도. 느려짐이 아니라 **끊김**이 먼저였다 |
| 16:31~ | `DataSourceHealthIndicator` 가 10,013 / 18,579 / 17,247 / 11,581 / 11,129 / 14,148 ms 소요 |
| 16:32:47 | 전사 워치독이 살아 있는 회의를 끊는다 (`0RN9V53BS1MZX`) — 9초 뒤 다른 인스턴스가 **또** 닫는다 |
| 16:36:06 | ECS 가 **새 태스크 둘을 띄운다** (옛 태스크는 그대로 — `minimumHealthyPercent: 100` 준수) |
| 16:36~ | 교체 태스크가 기동 실패 — `BeanCreationException` → `flywayInitializer` → `SQL State 08001` |
| 16:46:14~16:46:53 | AWS 가 그제서야 페일오버 수행 |
| 16:38:04 | **2a 교체 태스크가 DB 에 붙어 Flyway 실행** — 페일오버 8분 전 |
| 16:39:05 | ECS `STEADY STATE` — 소란은 **2분 59초**로 끝났다 |
| 16:47 | 복구 (⚠️ server 로그는 16:40:50 에 끊기고 100건 캡이라 미확인) |

승격된 대기 인스턴스라는 근거: `CPUCreditBalance` **277.90**(16:15~16:25 3점 평균) → 288.00, `EBSIOBalance%` 62.67 → 99.00.

> 🔴 **2026-09-19 정정 셋.** ① `277.91` 은 단일 데이터포인트가 아니라 **세 점의 평균**이다(실제 `16:15` 행은 278.27). ② **`CPUCreditUsage 1.33 → 0.22` 는 삭제한다 — `metrics.txt` 에 그 지표가 없다.** 출처 없는 수치였다. ③ 「새 인스턴스」가 아니라 **「승격된 대기 인스턴스」**다.
>
> 대신 **대안을 배제하는 산술**을 넣는다: t4g.micro 의 크레딧 적립은 시간당 12 이므로 결측 15분 동안 완전히 놀았어도 최대 **+3**(277.5 → 280.5)이다. 실측은 **+10.5(→288.00 상한)** — 같은 인스턴스가 쉬어서 도달할 수 없는 값이다.

### 배제한 것

연결 고갈이 아니다 — 최대 동시 연결 38/76, `idle in transaction` 0건, "too many clients" 로그 0건.

### 증폭 사슬

```
RDS 느려짐
   → DataSourceHealthIndicator 가 10~18초 걸림
   → ALB 가 살아 있는 앱을 unhealthy 로 판정
   → ECS 가 태스크 둘을 동시에 교체
   → Flyway 가 DB 를 못 잡아 교체 태스크가 기동 실패
   → 띄울 수 있는 태스크가 0
```

**DB 가 15분 아픈 동안, 우리 구성이 그것을 16분짜리 전면 장애로 키웠다.** DB 가 느린 것과 앱이 죽은 것을 구분하지 못한 것이 핵심이다.

## 아직 정하지 않은 것

문제는 셋으로 보이지만 어느 것을 어떻게 고칠지는 미정이다.

1. **AWS 의 페일오버 판정이 15분 늦었다.** 우리가 못 고치는 자리일 수 있다 — 질문은 「그 15분을 우리가 버틸 수 있었나」다
2. **헬스체크가 DB 를 직접 찌른다.** `readiness` 와 `liveness` 를 갈라 DB 는 readiness 에만 두는 안
3. **기동이 DB 에 전면 의존한다.** Flyway 가 기동 시점에 DB 를 잡는 한, DB 없는 동안 교체 태스크는 절대 못 뜬다

부수로 확인할 것:

- ECS `minimumHealthyPercent` 가 100 인데도 둘 다 교체된 경위
- ALB unhealthy 문턱·타임아웃을 DB 느려짐보다 길게 잡을 수 있는지
- 인스턴스 등급(`db.t4g.micro`)이 관련 있는지
- **경보가 0개다.** RDS 이벤트·ALB unhealthy·ECS 태스크 실패 어느 것도 알리지 않아, 이 장애를 아무도 즉시 몰랐다
  - **부분 해소 (2026-09-18).** [APP-651](../APP-651/spec.md) 로 **ERROR 로그 → Slack `#alert`** 이 붙었다.
    이 장애에서도 ERROR 는 났으므로 **같은 일이 지금 나면 Slack 이 울린다.**
    다만 **RDS 이벤트 · ALB unhealthy · ECS 태스크 실패는 여전히 알람이 없다** —
    앱이 로그를 남길 수 없는 죽음(기동 실패·태스크 교체)은 아직 조용하다. CloudWatch 알람 0개는 그대로다

## 증거

`heymoa/09181630/` — `raw/aws-evidence.txt`, `raw/metrics.txt`, `raw/loki-errors-warns.txt`, `raw/rds-connections.txt`.

## 관련

- [APP-643](https://linear.app/minswon/issue/APP-643) — 이 장애가 만든 포기 구간 2건이 회의 `0RN8YWVR05MYD` 의 사후 분석을 막았다
- [APP-645](https://linear.app/minswon/issue/APP-645) — 같은 날 기록한 별개 장애(벤치마크가 운영 키를 공유)


## 2026-09-19 재검토 — 이 문서는 상당 부분 틀렸다

서브에이전트로 반박하게 한 결과다. **결론의 뼈대(RDS 가 먼저 죽었다)는 맞고, 그 위의 서술 절반이 증거와 어긋났다.**

### 🔴 「16분 전면 장애」는 근거가 없다

- **ECS 소란은 2분 59초**다 (16:36:06 ~ 16:39:05 `STEADY STATE`).
- 16:36:06 이벤트는 **`started`** 다. 같은 시각 옛 태스크에 대한 `stopped` 가 없고, 수집 시점 생존 태스크 둘은 **2026-09-16 23:44 기동분**이다.
- `metrics.txt` 에 **ALB 지표가 한 줄도 없다** (`HealthyHostCount`·`5XX`·`TargetResponseTime`). **사용자가 실제로 못 썼는지는 확인 불가.**

### 🔴 `minimumHealthyPercent: 100` 은 위반된 적이 없다 — 오히려 서비스를 살렸다

ECS 는 가드를 지켜 **새것을 먼저 띄웠고**(4대 동시 = `maximumPercent: 200` 안), 새것이 healthy 가 안 되자 **옛것을 안 내렸다.** 「100인데도 둘 다 교체된 경위」는 **조사 항목이 아니라 삭제할 문장**이다.

### 🔴 「교체 태스크는 뜰 수 없었다」도 틀렸다

```
16:37:51  2b  Application run failed              ← 하나는 자멸
16:38:04  2a  Flyway: PostgreSQL 18.4 …           ← 다른 하나는 DB 에 붙었다
16:38:30  2a  DbMigrate: outOfOrder mode is active
```

문제는 「DB 가 없어서 절대 못 뜬다」가 아니라 **「첫 시도에 실패하면 끝」**이었다. `spring.flyway.connect-retries` 기본값이 **0** 이고 설정 어디에도 없다.

### 🔴 「지표로는 안 보이는 고장」은 철회한다

정확히는 **무너지기 전 값은 정상이었고, 무너지는 동안은 값이 아예 없었다.** 후자는 값 문턱으로는 안 잡히지만 **결측 알람으로는 3분 안에 잡힌다.** 「안 보이는 고장」으로 적어 두면 **가장 싸고 확실한 알람을 스스로 포기하게 된다** — 이 문장이 실무적으로 가장 해로웠다.

### 「AWS 가 15분 늦었다」는 측정이 아니라 추론이다

`busy and unresponsive` 이벤트는 페일오버 **시작보다 39초 뒤**에 찍혔다. AWS 가 그 시각에 그렇게 판단했다는 뜻이지 16:31부터 그랬다는 뜻이 아니다. **측정할 수 있는 것은 「우리 첫 증상(16:30:59) → 페일오버 시작(16:46:14) = 15분 15초」**다. AWS 내부 탐지 시각은 **확인 불가**.

그리고 시각표의 RDS 이벤트 4줄은 **`raw/aws-evidence.txt` 에 없다** — 수집이 페일오버 13초 전이었다.

### 🔴 진짜 피해 — 워치독이 살아 있는 회의를 끊었다

「`ActiveTranscriptionSessionException` 과 유니크 위반은 같은 사건의 두 얼굴」로 치운 것이 **틀렸다.**

1. **둘은 상호 배타적인 분기다.** 가드가 발동하면 INSERT 에 도달하지 못한다. 유니크 위반이 났다는 것은 **가드를 통과했는데도 DB 에 열린 행이 있었다**는 뜻 — 잠금/가시성이 무너진 것이다.
2. **같은 세션을 두 인스턴스가 9초 차로 닫았다** (16:32:47 2a, 16:32:56 2b). `interrupt()` 의 `require` 와 `isStale()` 을 보면 첫 close 가 커밋됐다면 두 번째가 불가능하다 → **첫 트랜잭션이 롤백됐다.**
3. **그리고 여기가 핵심이다.** 워치독의 판정 근거 `lastChunkAt` 이 **DB 쓰기**다.

> DB 가 멈추면 `lastChunkAt` 이 멈춘다 → 60초 뒤 워치독이 살아 있는 회의를 「클라이언트 이탈」로 판정한다 → 녹음을 끊고 `TRUNCATED` 로 봉인한다. **60초 넘는 DB 장애는 진행 중인 모든 녹음 세션을 자동으로 끊는다.**

끊긴 노트는 **`0RN8YWVR05MYD`** — APP-643 에서 회의록이 막힌 바로 그 회의다. **이 장애는 진행 중이던 녹음을 끊고 그 회의의 회의록까지 막았다.**

곁다리로: `CloseStaleTranscriptionSessionsService.invoke()` 가 `@Transactional` 로 stale 세션 전부를 한 트랜잭션에서 `forEach` 한다. 한 건이 실패하면 전부 되돌아가고 1분 뒤 다시 시도하며 이벤트를 재발행한다 — DB 가 흔들릴 때 진동한다. **보고만 한다.**

## 그래서 고칠 것 — 우선순위

### ① 헬스체크에서 DB 분리 — 최우선, 코드 0줄

`probes.enabled: true` 가 **이미 켜져 있다.** 기본 liveness 그룹은 `livenessState` 만 포함하므로 `db` 가 안 들어간다. 바꿀 것은 태스크 정의 한 줄:

```diff
- "curl -fsS http://127.0.0.1:8081/actuator/health || exit 1"
+ "curl -fsS --max-time 3 http://127.0.0.1:8081/actuator/health/liveness || exit 1"
```

(ALB 타깃그룹 경로도 같이. **현재 TG 설정은 raw 에 없어 확인 불가.**)

### ② Flyway 재시도 — yml 2줄

```yaml
spring:
  flyway:
    connect-retries: 20
    connect-retries-interval: 15s
```

**「Flyway 를 기동에서 뗀다」는 하지 말 것** — `ddl-auto: validate` 가 어차피 기동을 막는다. 실패 지점만 옮겨가고 운영 절차가 는다.

### ③ ALB·ECS 문턱 조정 — **하지 말 것**

**(a)** 15분을 버티려면 진짜 죽은 앱이 15분 넘게 트래픽을 받는다. 현실적 조정폭(2→5 = 50초)은 근처도 못 간다. **(b)** 이번 건은 문턱이 짧아서 터진 게 아니다 — 첫 증상 → 교체가 **5분 7초**인데 컨테이너 헬스체크(10초×3)면 30초여야 한다. **그 사이 통과와 실패를 오갔다**는 뜻이고, 늘리면 더 오래 흔들린 뒤 같은 자리에서 터진다.

### ④ 전사 워치독이 DB 장애와 클라이언트 이탈을 구분하게 한다

가장 피해가 컸던 자리인데 처음 판에 없었다.

## 경보 — 무엇을 걸 것인가

**server 의 ERROR 는 100건 중 네 줄뿐이고, DB 장애를 말해 주는 것은 `16:37:51 Application run failed` 하나**(첫 증상 6분 52초 뒤 — 🔴 아래 정정 참조). **Hikari 39건도 헬스체크 지연 11건도 전부 `WARN`** 이라 ERROR 필터를 통과하지 못한다.

### 🔴 정정 — 서버만 세서 틀렸다 (2026-09-19 실측)

「첫 유의미한 알림이 6분 52초 뒤」는 **heymoa-server 만 센 결과**다. **heymoa-ai 가 온셋 30초 만에 ERROR 를 쏟았다.**

```
16:30:59  첫 증상 (Hikari, WARN)
16:31:29  heymoa-ai  실시간 note 처리 격리: TimeoutError   ← ERROR, 온셋 +30초
16:31:48  heymoa-server  STOMP parse 실패 (ERROR)
```

사건 창 16분의 ERROR 분포:

| 서비스 | scope | 건수 |
|---|---|---|
| **heymoa-ai** | `live_dispatch.service` | **22** |
| heymoa-ai | `proposal_changes` | 3 |
| heymoa-server | `GlobalExceptionHandler` · `SqlExceptionHelper` · `SpringApplication` · `Stomp` | 각 1 |

### APP-651 규칙은 형태가 맞다 — 다만 그날은 없었다

```logql
sum by (service_name, scope_name) (
  count_over_time({service_name=~"heymoa-ai|heymoa-server"} | detected_level="error" [5m])
)
```

`| detected_level="error"` 로 **제대로 적혀 있고** 두 서비스를 다 본다. `for: 0s`, `group_wait: 30s`.
**「스트림 라벨로 썼으면 0건이 된다」는 우려는 이 규칙에 해당하지 않는다.**

```
규칙 v1 생성  2026-09-18 23:58 KST   (minswon)
사고 온셋     2026-09-18 16:30 KST
차이          7시간 27분 — 사고 이후에 만들어졌다
```

→ **「경보 0개」는 그 시점에 정확했다.** 그리고 지금은 있다. 재발하면 **약 1분 안에** 울린다.

### 그래도 남는 구멍 둘

**① 알림이 원인을 말하지 않는다.** 내용은 「`heymoa-ai ERROR · live_dispatch.service` — 최근 5분 ERROR 22건」이다. **DB 가 죽었다는 말은 어디에도 없다.** 뭔가 났다는 것은 알지만 어디를 볼지는 모른다.

**② 서버 단독이었으면 늦었다.** 서버의 실질 신호는 여전히 **WARN** 이다 — Hikari 39건, 헬스체크 지연 11건이 전부 규칙 밖이다. ai 가 같이 안 죽었으면 첫 ERROR 는 STOMP parse(16:31:48)인데 **DB 와 무관해 보인다.**

→ 그래서 아래 **알람 1번(RDS `DatabaseConnections` + `TreatMissingData: breaching`)** 이 여전히 값어치가 있다. 그것만이 **「DB 다」라고 말해 주는** 신호다.


> ✅ **2026-09-19 확인 완료 — 라벨 구멍은 아니었다. 대신 더 나쁜 것이 나왔다.**
>
> 수집 파일의 23줄(전부 2a)에 레벨이 빈 것은 **수집 스크립트의 파싱 artifact** 였다. Loki 원본에는 2a 도 레벨이 있다. 사건 창 16분 집계:
>
> ```
> 2a   info 93   warn 24   error  0
> 2b   info 85   warn 38   error  4
> ```
>
> **그런데 ERROR 4건이 전부 2b 다. 2a 는 진짜로 0건이다.** 라벨 문제가 아니라 사실이고, 「ERROR 만 보는 규칙」이 얼마나 얇은지를 더 분명히 보여 준다 — **DB 가 죽은 16분 동안 AZ 하나는 ERROR 를 한 줄도 안 냈다.**
>
> 🔴 **그리고 `level` 은 스트림 라벨이 아니다.** 스트림 라벨은 `service_name`·`cloud_availability_zone`·`service_instance_id`·`container_name`·`deployment_environment`·`cloud_region`·`service_namespace` 뿐이고, `detected_level`·`severity_text` 는 **structured metadata** 다.
>
> ```logql
> {service_name="heymoa-server", level="ERROR"}             ← 아무것도 안 잡힌다
> {service_name="heymoa-server"} | detected_level="error"   ← 이렇게 써야 한다
> ```
>
> **APP-651 의 「ERROR 로그 → Slack」 규칙이 앞의 형태로 적혀 있으면 조용히 0건이다.** 울릴 줄 알았는데 안 울리는 것이 가장 나쁜 경우다 — **그 규칙의 LogQL 을 확인해야 한다.**

**돈 안 드는 둘 먼저:** RDS Event Subscription(`failover`·`availability`) → SNS → Slack (무료), EventBridge `aws.ecs` `ECS Service Action` → SNS → Slack (규칙 무료).

**그 위에 알람 셋 (합계 약 $0.30/월):**

| # | 지표 | 통계 | Period | 조건 | TreatMissingData | 이번 건 |
|---|---|---|---|---|---|---|
| 1 | `AWS/RDS` `DatabaseConnections` | Average | 60s | `< 1`, 3/3 | **`breaching`** | **16:33경 발화** |
| 2 | `AWS/ApplicationELB` `HealthyHostCount` | Minimum | 60s | `< 2`, 2/2 | `breaching` | 발화 여부 **확인 불가** — 그게 문제다 |
| 3 | Loki `\|= "HikariPool-1 - Failed to validate"` | count_over_time 5m | — | `> 5` | — | **16:31:29 발화** — 가장 이른 신호 |

**넣지 말 것:** RDS CPUUtilization·FreeableMemory 문턱 알람. 이번 건에서 둘 다 정상이었다.

## 증거 위생

`raw/metrics.txt` 헤더의 **「표기는 UTC」는 틀렸다 — 라벨은 KST 다.** 근거: ECS CPUUtilization Max 가 16:35·16:40 에 100% 두 봉우리(16:36:06 태스크 기동과 일치), MemoryUtilization Avg 가 같은 구간에 골짜기(태스크 2→4→2 와 일치). 실제 범위는 13:00~16:45 KST.
