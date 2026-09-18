# RDS 페일오버가 15분 늦었고, 우리 구성이 그것을 전면 장애로 키웠다

> 2026-09-18 16:31~16:47, 서버가 약 16분간 응답하지 못했다. RDS MultiAZ 프라이머리가 응답 불능에 빠졌는데 **AWS 는 15분 뒤에야 페일오버했다.** 그 사이 헬스체크가 DB 를 직접 찌르는 탓에 멀쩡한 태스크 둘이 unhealthy 로 판정돼 동시에 교체됐고, 기동이 Flyway 로 DB 에 전면 의존하는 탓에 **교체 태스크는 뜰 수 없었다.** 원인 사슬은 다 확인했지만 **무엇을 고칠지는 아직 정하지 않았다.**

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
| 16:31 | RDS MultiAZ 프라이머리가 "busy and unresponsive" 상태로 들어감 |
| 16:31~ | `DataSourceHealthIndicator` 가 10,013 / 18,579 / 17,247 / 11,581 / 11,129 / 14,148 ms 소요 |
| 16:36:06 | ALB 가 두 태스크를 모두 unhealthy 로 판정 → ECS 가 **둘 다 교체** |
| 16:36~ | 교체 태스크가 기동 실패 — `BeanCreationException` → `flywayInitializer` → `SQL State 08001` |
| 16:46:14~16:46:53 | AWS 가 그제서야 페일오버 수행 |
| 16:47 | 복구 |

새 인스턴스라는 근거: `CPUCreditBalance` 277.91 → 288.00 (t4g.micro 최대치), `EBSIOBalance%` 62.67 → 99.00 으로 메트릭이 초기화됐다.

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
