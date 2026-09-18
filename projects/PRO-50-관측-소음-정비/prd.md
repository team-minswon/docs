# PRO-50 관측 소음 정비

> **무엇을 바꾸는가**: 트레이스 30 GB 가 헬스체크·스케줄러·pre-ping 으로 찬다 → 그것들을 애초에 안 만든다

- 닿는 곳: server · ai
- 계약 변경: 없음
- 코드 변경: 없음 (환경변수와 로깅 필터)
- 관련 ADR: `keep-full-trace-sampling` · `log-reduction-first` (둘 다 [PRO-15](../PRO-15-관측-스택-Grafana-이관/prd.md))

## 왜 지금

Grafana Cloud 사용량에서 **Traces Write 가 월 30.01 GB** 다. 무료 한도 50 GB 의 **60%** 이고,
같은 달 Logs 는 **120.9 MB**(0.2%)다. 트레이스가 로그의 **250배**다.

2026-09-18 12:40~12:50 UTC 에 **도는 회의 0건**으로 재니 **45,297 스팬 / 10분 = 초당 75개**였다.
하루 요청이 5~8천인 서비스에서 **하루 650만 스팬**이 나간다. 사용자 트래픽으로 생긴 것은 사실상 없다.

`AW-051` 에서 「ai→server 가 24시간 **7,681±10건/h 로 완전 평탄**한데 같은 시간 ALB 는 5~725건」이라
**사용자와 무관한 유령 트래픽**이라고 적어 뒀다. 지금 `transcript-cursors` 가 1,161/10분 = **6,966/h** 다.
**같은 것이고, 정체는 실시간 lane 의 1초 폴링이었다.**

## 실측

| 서비스 | 10분 스팬 |
|---|---|
| heymoa-server | 24,106 |
| heymoa-ai | 21,191 |

### 큰 것부터

| 스팬 | 10분 | 정체 |
|---|---|---|
| `SELECT heymoa_ai` + `SELECT` (ai) | **10,632** | **중복 계측** — sqlalchemy 와 psycopg 가 같은 쿼리를 두 번 낸다(5,316 : 5,316) |
| `connect` + `;` (ai) | **7,875** | `pool_pre_ping=True`. 둘이 **1:1** 이라 누수가 아니라 정상 동작 |
| `AgentChatTurnWatchdogScheduler` 계열 4종 | **4,792** | 1 Hz × 2대. **도는 턴이 없어도** 매초 스팬 4개 |
| `Transaction.commit` | 2,880 | 위 스케줄러들의 자식 |
| `GET /internal/v1/notes/{noteId}/transcript` 계열 | 2,282 | 실시간 lane 폴링 |
| `GET /internal/v1/notes/transcript-cursors` | 1,161 | 같은 폴링의 discovery |
| `TranscriptAnalysisPublishScheduler` 계열 | 1,040 | |
| `GET /actuator/health` + `INFO` (server) | 720 | 헬스체크 |
| `TranscriptionKeepaliveScheduler.run` | 400 | |
| `GET /health` 계열 (ai) | 120 | 컨테이너 헬스체크 |

**tick 하나가 스팬 4~5개로 번진다.**

```
AgentChatTurnWatchdogScheduler.run              1,198
 └ AgentChatTurnJpaRepository.findAllByStatus   1,198
    └ SELECT com.heymoa.agentchat.domain.AgentChatTurn   1,198
       └ SELECT postgres.agent_chat_turns               1,198
          └ Transaction.commit
```

## 흐름 — 「낮춘다」가 아니라 「안 만든다」

[PRO-15](../PRO-15-관측-스택-Grafana-이관/prd.md) 가 이미 정해 뒀다.

> 「트레이스 샘플링을 낮추지 않는다. Collector 가 없어 tail sampling 이 안 되므로 **낮추면 에러 트레이스도 같이 깎인다.**
> egress 실측과 샘플링률 결정(APP-257)은 Canceled 로 닫혀 **재검토 대상으로 남았다**」

**그 판단을 그대로 지킨다.** 비율 샘플러를 걸면 [APP-646](../_미분류/APP-646/spec.md) 에서 로그로 드러나게 만든
그 실패의 트레이스도 같이 90% 사라진다. 대신 같은 프로젝트의 `log-reduction-first` 를 트레이스에 적용한다 —
**신호를 깎는 대신 소음을 안 만든다.**

## 하는 것

| 이슈 | 어디 | 무엇 |
|---|---|---|
| [APP-647](spec/APP-647/spec.md) | ai | `/health` 트레이스·접근 로그 제외 · psycopg pre-ping 계측 제외 |
| [APP-648](spec/APP-648/spec.md) | server | Spring 스케줄링 계측 끄기. **헬스체크 제외는 못 했다** — 자바 에이전트에 그 환경변수가 없고, 유일한 길인 선언적 설정은 Secrets Manager 헤더와 안 맞는다 |

둘 다 **환경변수와 로깅 필터고, 동작 코드는 안 건드린다.**

배포는 **ai 먼저, 숫자를 확인한 뒤 server** 다. 2026-09-18 에 RDS 장애로 server 두 대가
같이 죽었던 날이라([APP-644](../_미분류/APP-644/spec.md)) 같은 날 두 번째 롤아웃이 된다.

## 안 하는 것

- **비율 샘플러를 걸지 않는다.** 소음을 지운 뒤 남은 것을 **다시 재고** 그때 숫자로 판단한다
- **tail sampling · Collector 를 넣지 않는다.** PRO-15 의 「서비스 3개 이상이 되돌리는 기준」에 아직 안 닿았다
- **폴링·스케줄러 주기를 바꾸지 않는다.** 턴 워치독 `PT1S` 는 「탭을 닫은 답이 히스토리에 나타나기까지」를 정하는 값이다 —
  **관측 비용 문제를 동작 변경으로 풀지 않는다**
- **`pool_pre_ping` 을 끄지 않는다.** 관측이 시끄럽다고 동작을 바꾸지 않는다
- **로그 용량을 줄이지 않는다.** 120.9 MB / 50 GB 라 용량은 문제가 아니다.
  헬스체크 로그를 빼는 것은 **신호 대 소음** 때문이다
- **알람을 붙이지 않는다.** APP-646 에서 「먼저 로그가 있어야 건다」로 미뤄 뒀고, 이 프로젝트 다음이다
- **server 의 `/actuator/health` 를 빼지 않는다.** 자바 에이전트에 URL 제외 환경변수가 없고,
  유일한 길인 `OTEL_EXPERIMENTAL_CONFIG_FILE` 은 **환경변수 설정을 전부 대체**하는데 OTLP 헤더가
  Secrets Manager 에서 런타임에 온다. 10분에 720 스팬(3%)이라 그 위험을 감수할 값이 아니다

## 다 됐다고 판단하는 기준

끄고 나서 **같은 TraceQL 을 다시 돌려** 스팬 수와 구성을 적는다.

```
{ } | count_over_time() by (resource.service.name)
{ } | count_over_time() by (name)
```

남은 것이 **사용자 요청과 실제 작업 위주**면 끝이다. 그때 비율 샘플러가 필요한지 **숫자로** 판단한다.

## 결과 — 기준 미달 (2026-09-18 15:20\~15:30 UTC 재측정)

| | 전 | 후 | |
|---|---|---|---|
| heymoa-ai | 21,191 | **11,788** | −44% ✅ |
| heymoa-server | 24,106 | **22,111** | **−8%** ❌ |
| 합 | 45,297 | **33,899** | −25% |

수신 바이트도 같은 폭이다 — 배포 전 34,800 B/s → **27,159 B/s (−22%)**.
월 환산 **~70 GB** 로 **무료 한도 50 GB 를 여전히 넘는다.**

> ⚠ **뒤집힌 수치.** 배포 직후 「45,297 → 12,705 (−72%)」로 보고했는데 **틀렸다.**
> 롤링 배포 중 태스크가 절반만 떠 있는 창을 쟀다. 재측정 값이 위의 33,899 다.

### ai 는 됐다

| 스팬 | 전 | 후 |
|---|---|---|
| `SELECT heymoa_ai` + `SELECT` | 10,632 | **5,304** (중복 계측 제거) |
| `connect` + `;` | 7,875 | **3,927** (`;` 만 사라짐, `connect` 는 남음) |
| `GET /health` 계열 | 120 | **0** |

### 🔴 server 는 안 됐다 — 전제가 틀렸다

[APP-648](spec/APP-648/spec.md) 의 **「tick 이 루트가 아니게 되면 그 아래 JPA·SELECT·commit 도 같이 안 생긴다」가 거짓이었다.**
OTel Java 에이전트는 **부모가 없어도 자식 계측이 각자 루트를 만든다.**

| 스팬 | 전 | 후 |
|---|---|---|
| `AgentChatTurnWatchdogScheduler.run` | 1,198 | **0** ✅ |
| `AgentChatTurnJpaRepository.findAllByStatus` | 1,198 | **1,197** |
| `SELECT com.heymoa.agentchat.domain.AgentChatTurn` | 1,198 | **1,197** |
| `SELECT postgres.agent_chat_turns` | 1,198 | **1,197** |

**스팬 하나(전체의 5%)만 지우고 나머지 셋을 그대로 뒀다.**

### 지금 server 에 남은 것 (22,111 / 10분)

| | 10분 | 비중 |
|---|---|---|
| `SELECT postgres` 2,790 + `SELECT` 2,776 + `postgres` 2,296 + `Transaction.commit` 2,940 | **10,802** | **49%** |
| AgentChat 워치독 3종 | 3,591 | 16% |
| ai 폴링 (`transcript-cursors` 1,156 · `transcript` 1,139 + 자식) | ~3,600 | 16% |
| `GET /actuator/health` + `INFO` | 716 | 3% |

**절반이 Hibernate 와 JDBC 의 이중 계측이다.** ai 에서 잡은 것과 같은 병이 server 에도 있었는데 못 봤다.

## 다음 수 — 아직 정하지 않았다

| | 무엇 | 얻는 것 | 잃는 것 |
|---|---|---|---|
| **C** | `OTEL_INSTRUMENTATION_HIBERNATE_ENABLED=false` | `SELECT com.heymoa.*` · `Session.find` · `Transaction.commit` 제거. JDBC 의 `SELECT postgres.table` 이 남아 **쿼리는 계속 보인다** | 없음 — 중복 계층만 걷는다 |
| B | `OTEL_INSTRUMENTATION_JDBC_ENABLED=false` | 더 크게 줄어듦 | **실제 요청의 쿼리도 사라진다** |
| A | 비율 샘플러 | 확실히 한도 아래 | 아래 「안 하는 것」에서 배제했는데 **그 근거가 틀린 것으로 드러났다** |

「비율 샘플러를 걸지 않는다 — 소음을 지운 뒤 남은 것을 다시 재고 그때 숫자로 판단한다」고 썼다.
**다시 쟀고, 숫자는 한도를 넘는다.** 그러니 A 도 다시 후보다.

**C 를 [APP-652](spec/APP-652/spec.md) 로 판다.** 끄고 재측정한 뒤 A 를 다시 본다.

## 로그와 메트릭 — 2026-09-18 실측

이 프로젝트는 트레이스로 열었지만 같은 날 셋을 다 쟀다.

| 신호 | 사용량 | 한도 대비 | 판정 |
|---|---|---|---|
| 트레이스 | 27,159 B/s → 월 ~70 GB | 50 GB **초과** | 🔴 [APP-652](spec/APP-652/spec.md) |
| 로그 | 52.7 B/s → 월 136 MB | 0.27% | 용량은 문제 없음. **신호 대 소음**이 문제 → [APP-653](spec/APP-653/spec.md) |
| 메트릭 | active series **2,377** | 10,000 의 **24%** | ⬜ 손댈 것 없음 |

**로그**: 24시간 25.5k 줄 중 **10,501줄(41%)이 「옆 태스크가 락을 쥐어서 아무것도 안 했다」**는
1초마다의 보고다. 레벨을 DEBUG 로 내린다 — [APP-653](spec/APP-653/spec.md).

**메트릭**: 이전에 「6,672 계열(67%)」로 본 것은 **배포 롤링 중 옛·새 인스턴스 계열이 겹친 구간**이었다.
트레이스의 −72% 오측과 **같은 원인**이다.

> **이번 프로젝트에서 두 번 같은 실수를 했다: 롤아웃이 끝나기 전에 쟀다.**
> 앞으로 재측정은 `aws ecs describe-services … deployments[0].rolloutState == COMPLETED` 를 확인한 뒤에 한다.
