# heymoa-server 트레이스에서 헬스체크와 스케줄러 tick 을 안 만든다

> server 가 10분에 24,106 스팬을 낸다. 도는 회의도 턴도 0건인데 **tick 하나가 스팬 4~5개로 번진다.**

- 이슈: [APP-648](https://linear.app/minswon/issue/APP-648)
- 프로젝트: [PRO-50](../../prd.md)
- 영향받는 서비스: heymoa-server
- 계약 변경: 없음 · 스키마 변경: 없음

## 문제

```
AgentChatTurnWatchdogScheduler.run              1,198
 └ AgentChatTurnJpaRepository.findAllByStatus   1,198
    └ SELECT com.heymoa.agentchat.domain.AgentChatTurn   1,198
       └ SELECT postgres.agent_chat_turns               1,198
          └ Transaction.commit                  (2,880 중)
```

`1,198 ≈ 600초 × 2대` — **1 Hz 다.** 도는 턴이 하나도 없는데 매초 이 다섯 줄이 두 대에서 나간다.

| 스케줄러 | 10분 스팬(계열 합) |
|---|---|
| `AgentChatTurnWatchdogScheduler` (PT1S) | **4,792** |
| `TranscriptAnalysisPublishScheduler` | 1,040 |
| `TranscriptionKeepaliveScheduler` | 400 |
| `OutboxPublishScheduler` (PT10S) | 240 |
| `DiarizationScheduler` (PT1M) | 90 |
| `TranscriptionWatchdogScheduler` (PT1M) | 80 |
| `Transaction.commit` (위의 자식) | 2,880 |

여기에 헬스체크 `GET /actuator/health` **360** + `INFO` **360** 이 붙는다.

## 하는 것

**Spring 스케줄링 계측을 끈다** — `OTEL_INSTRUMENTATION_SPRING_SCHEDULING_ENABLED=false`.

> 🔴 **이 문장은 틀렸다 (2026-09-18 재측정).** 아래 취소선 그은 전제로 이 이슈를 진행했고, 결과는 −8% 였다.
>
> ~~스케줄러 tick 이 루트 스팬이 되지 않으면 그 아래 JPA·SELECT·commit 스팬도 같이 안 생긴다.~~
>
> **OTel Java 에이전트는 부모가 없어도 자식 계측이 각자 루트를 만든다.** 실측:
> `AgentChatTurnWatchdogScheduler.run` 1,198 → **0**, 그런데
> `AgentChatTurnJpaRepository.findAllByStatus` 1,198 → **1,197**,
> `SELECT com.heymoa.agentchat.domain.AgentChatTurn` 1,198 → **1,197**,
> `SELECT postgres.agent_chat_turns` 1,198 → **1,197**.
> Tempo 의 Trace Name 에 `AgentChatTurnJpaRepository.findAllByStatus` 가 **루트로** 찍힌다.
>
> 남긴 이유: **무엇을 왜 틀렸는지가 다음 판단에 쓸모가 있다.** 후속은 [PRO-50 prd 의 「다음 수」](../../prd.md)에.

JDBC 계측을 끄는 것이 아니라 뿌리를 끊는 것이라, **실제 요청의 쿼리는 그대로 보인다.**
(뿌리를 끊어도 자식이 남는다는 것이 위 정정이다.)

### 🔴 헬스체크는 못 뺐다 — 처음 계획이 틀렸다

처음에 `OTEL_INSTRUMENTATION_HTTP_SERVER_EXCLUDED_URLS` 로 빼려 했는데 **그런 환경변수가 없다.**
자바 에이전트에서 URL 제외의 유일한 길은 `OTEL_EXPERIMENTAL_CONFIG_FILE` 의
`rule_based_routing` 샘플러다.

```yaml
tracer_provider:
  sampler:
    rule_based_routing:
      fallback_sampler: { always_on: }
      span_kind: SERVER
      rules:
        - action: DROP
          attribute: url.path
          pattern: /actuator.*
```

**그런데 그 파일을 켜면 환경변수 설정을 전부 대체한다.** server 의 `OTEL_EXPORTER_OTLP_HEADERS` 는
Secrets Manager 에서 **런타임에** 오므로 정적 YAML 로 못 옮긴다.

> ⚠ **이 마지막 문장은 틀렸다.** 선언적 설정은 `${env:VAR}` 치환을 지원하므로 **옮길 수 있다.**
> 진짜 비용은 헤더 하나가 아니라 **OTel 설정 전체를 YAML 로 다시 쓰는 것**이다 — [APP-655](../APP-655/spec.md).

10분에 **720 스팬 = server 의 3%** 다. 그 값을 위해 관측 설정을 통째로 옮길 이유가 없다.
**안 한 것으로 남기고, 나중에 선언적 설정으로 옮길 때 같이 한다.**

### 어디에 넣나 — Dockerfile `ENV`

**server 의 OTEL 환경변수가 git 에 하나도 없다.** 라이브 태스크 정의에만 있고,
`deploy.yml` 은 현재 td 를 복사해 이미지만 바꾼다. 그래서 지금 이 값을 바꾸려면
**추적되지 않는 수동 조작**이 된다.

`deploy/app/Dockerfile` 에 `ENV` 로 넣는다.

- **git 에 남는다** — 지금 보이지 않던 설정이 보이게 된다
- `ci.yml` → 이미지 → `deploy.yml` 의 **정상 경로**를 탄다
- 태스크 정의 환경변수가 **Dockerfile `ENV` 를 덮으므로** 나중에 td 에서 조정할 여지도 남는다

## 안 하는 것

- **스케줄러 주기를 바꾸지 않는다.** 턴 워치독 `PT1S` 는 「탭을 닫은 답이 히스토리에 나타나기까지」를
  정하는 값이다 — **관측 비용 때문에 사용자 경험을 바꾸지 않는다**
- **JDBC 계측을 통째로 끄지 않는다.** 실제 요청의 쿼리는 봐야 한다
- 비율 샘플러를 걸지 않는다 ([PRO-50](../../prd.md) 참조)

## ⚠ 배포 주의

2026-09-18 16:31~16:47 에 RDS 프라이머리가 굳어 **server 두 대가 같이 죽었고**
([APP-644](../../../_미분류/APP-644/spec.md)), 교체 태스크가 Flyway 로 기동에 실패했다.
**같은 날 두 번째 롤아웃**이 된다.

- ai([APP-647](../APP-647/spec.md))를 **먼저** 배포해 숫자를 확인하고 server 를 뒤에 올린다
- 롤아웃이 `COMPLETED` 인지, 태스크 2대가 다 뜨는지 확인한다

## 검증

배포 뒤 같은 TraceQL 로 server 스팬 수와 구성을 다시 적는다. 남은 것이
**사용자 요청과 실제 작업 위주**면 끝이고, 그때 비율 샘플러가 필요한지 **숫자로** 판단한다.
