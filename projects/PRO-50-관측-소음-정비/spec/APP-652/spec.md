# heymoa-server 트레이스의 절반이 Hibernate·JDBC 이중 계측이다

> [APP-648](../APP-648/spec.md) 로 스케줄러 계측을 껐는데 **server 는 −8% 밖에 안 줄었다.**
> 전제가 틀렸고, 진짜 덩어리는 따로 있었다.

- 이슈: [APP-652](https://linear.app/minswon/issue/APP-652)
- 프로젝트: [PRO-50](../../prd.md)
- 영향받는 서비스: heymoa-server
- 계약 변경: 없음 · 스키마 변경: 없음
- 근거 계약·ADR: [PRO-15](../../../PRO-15-관측-스택-Grafana-이관/prd.md) 의 `keep-full-trace-sampling`

## 예상한 것

APP-648 에 이렇게 썼다.

> 스케줄러 tick 이 루트 스팬이 되지 않으면 **그 아래 JPA·SELECT·commit 스팬도 같이 안 생긴다.**

스케줄러 계열 4,792 + 그 자식 `Transaction.commit` 2,880 = **7,672 이 사라질 것**으로 봤다.

## 실제 (2026-09-18 15:20\~15:30 UTC)

| | 전 | 후 | |
|---|---|---|---|
| heymoa-ai | 21,191 | 11,788 | −44% ✅ |
| heymoa-server | 24,106 | **22,111** | **−8%** ❌ |
| 합 | 45,297 | 33,899 | −25% |

**전제가 거짓이었다.** OTel Java 에이전트는 **부모가 없어도 자식 계측이 각자 루트를 만든다.**

| 스팬 | 전 | 후 |
|---|---|---|
| `AgentChatTurnWatchdogScheduler.run` | 1,198 | **0** ✅ |
| `AgentChatTurnJpaRepository.findAllByStatus` | 1,198 | **1,197** |
| `SELECT com.heymoa.agentchat.domain.AgentChatTurn` | 1,198 | **1,197** |
| `SELECT postgres.agent_chat_turns` | 1,198 | **1,197** |

Tempo 의 Trace Name 에 `AgentChatTurnJpaRepository.findAllByStatus` 가 **루트로** 찍힌다.
**스팬 하나(server 의 5%)만 지웠다.**

> ⚠ 「45,297 → 12,705 (−72%)」로 보고했던 값은 **폐기한다.**
> 원인은 「롤링 중에 쟀다」가 아니라 **heymoa-ai 한 줄(11,707\~13,867)을 총합으로 읽은 것**이다.
> 하루치를 10분 단위로 훑어도 총합이 12,705 였던 구간은 없다 — 최저가 33,400 이고, 롤아웃은 14:06 UTC 에 COMPLETED 였다.

### 진짜 덩어리 — server 22,111 / 10분

| | 10분 | 비중 |
|---|---|---|
| `SELECT postgres` 2,790 + `SELECT` 2,776 + `postgres` 2,296 + `Transaction.commit` 2,940 | **10,802** | **49%** |
| AgentChat 워치독 3종 | 3,591 | 16% |
| ai 폴링 (`transcript-cursors` 1,156 · `transcript` 1,139 + 자식) | ~3,600 | 16% |
| `GET /actuator/health` + `INFO` | 716 | 3% |

**한 쿼리가 Hibernate 와 JDBC 양쪽에서 각각 스팬이 된다.**
ai 에서 sqlalchemy↔psycopg 로 잡았던 것과 **같은 병**인데 server 쪽은 보지 못했다.

## 하는 것

`deploy/app/Dockerfile` 에 한 줄.

```dockerfile
ENV OTEL_INSTRUMENTATION_HIBERNATE_ENABLED=false
```

| 사라지는 것 | 남는 것 |
|---|---|
| `SELECT com.heymoa.*.domain.*` · `Session.find …` · `Transaction.commit` | **`SELECT postgres.<table>`** — JDBC 층이라 실제 쿼리는 계속 보인다 |

**정보 손실 0 이다.** 중복 계층만 걷는다.

APP-648 과 같은 자리(Dockerfile `ENV`)에 넣는 이유도 같다 — server 의 OTEL 환경변수가 git 에 없고,
`deploy.yml` 이 현재 td 를 복사하므로 td 에서 바꾸면 추적되지 않는 수동 조작이 된다.

## 안 하는 것

| 안 함 | 왜 |
|---|---|
| `OTEL_INSTRUMENTATION_JDBC_ENABLED=false` | 더 크게 줄지만 **실제 요청의 쿼리가 사라진다** |
| 폴링 주기 변경 | 워치독 `PT1S` 는 「탭을 닫은 답이 히스토리에 나타나기까지」를 정하는 값이다. **관측 비용 문제를 동작 변경으로 풀지 않는다** |
| `/actuator/health` 제외 | APP-648 의 이유 그대로 — 자바 에이전트에 URL 제외 환경변수가 없고, 유일한 길인 선언적 설정이 Secrets Manager 헤더와 안 맞는다. 3% 다 |

## 다음 개선 방향

끄고 **같은 TraceQL 로 다시 잰다.** 이번엔 **롤아웃이 COMPLETED 된 뒤** 10분을 잰다.

```
{ } | count_over_time() by (resource.service.name)
{ resource.service.name = "heymoa-server" } | count_over_time() by (name)
```

| 재측정 | 그 다음 |
|---|---|
| 월 환산 ≤ 50 GB | 끝. 샘플러 안 건다 |
| 넘음 | **비율 샘플러를 건다.** PRO-50 이 배제했지만 그 근거가 「소음을 지우면 충분하다」였고, **지금 그게 틀린 것으로 드러났다** |

현재 수신 바이트 27,159 B/s → **월 환산 ~70 GB, 한도 50 GB 초과.**
