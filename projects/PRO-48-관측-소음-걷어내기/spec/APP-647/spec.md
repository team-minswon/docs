# heymoa-ai 트레이스에서 헬스체크와 pool pre-ping 을 안 만든다

> ai 가 10분에 21,191 스팬을 낸다. 도는 회의는 0건이었고, 그중 **37%가 `pool_pre_ping` 이다.**

- 이슈: [APP-647](https://linear.app/minswon/issue/APP-647)
- 프로젝트: [PRO-48](../../prd.md)
- 영향받는 서비스: heymoa-ai
- 계약 변경: 없음 · 스키마 변경: 없음

## 문제

| 스팬 | 10분 | 정체 |
|---|---|---|
| `connect` | 3,938 | `pool_pre_ping=True` (`infrastructure/persistence/engine.py:34`) |
| `;` | 3,937 | 같은 pre-ping 의 빈 문장 |
| `GET /health` + `GET /health http send` | 120 | 컨테이너 헬스체크 |

`connect` 와 `;` 가 **1:1(3,938 : 3,937)** 이다. **커넥션 누수가 아니라 풀이 꺼낼 때마다 살았는지
찔러보는 정상 동작**이다 — 그래서 계측을 꺼도 **증상을 숨기는 것이 아니다.**

### 헬스체크가 왜 신호가 아닌가

```json
"healthCheck": {
  "command": ["CMD-SHELL", "python -c \"...urlopen('http://127.0.0.1:8000/health')\" || exit 1"],
  "interval": 30, "timeout": 5, "retries": 3
}
```

**ECS 컨테이너 헬스체크가 컨테이너 안에서 자기를 부른다.** 로그의 `127.0.0.1:56092` 가 그 증거다.

- 성공하면 → **`200 OK` 한 줄이 말해주는 것이 없다**
- 실패하면 → `retries: 3` 을 넘겨 **ECS 가 태스크를 교체하고 그것이 서비스 이벤트에 남는다**

**쓸모없을 때만 시끄럽다.** 2026-09-18 장애를 추적한 단서도 이 줄이 아니라 server 의
`DataSourceHealthIndicator` 소요 시간(10~18초)이었다. 거기엔 **시간이 찍혀 있었다.**

로그도 같다 — 최근 5분 ai 로그 **75줄 중 20줄(27%)** 이 `/health` 다.
로그는 120.9 MB / 50 GB 라 **용량 문제가 아니라 신호 대 소음 문제**다.

## 하는 것

| # | 무엇 | 어디 |
|---|---|---|
| 1 | `/health` 를 트레이스에서 제외 | 태스크 정의 `OTEL_PYTHON_EXCLUDED_URLS` |
| 2 | `/health` 접근 로그 제외 | uvicorn access 로거 필터. **접근 로그 자체는 끄지 않는다** |
| 3 | psycopg pre-ping 계측 제외 | `connect` · `;` 가 스팬이 되지 않게 |

## 안 하는 것

- **`pool_pre_ping=False` 로 바꾸지 않는다.** 관측이 시끄럽다고 동작을 바꾸지 않는다
- 접근 로그를 `--no-access-log` 로 통째로 끄지 않는다. 실제 요청 로그는 쓸모가 있다
- 비율 샘플러를 걸지 않는다 ([PRO-48](../../prd.md) 참조)

## 검증

배포 뒤 같은 TraceQL 로 ai 스팬 수를 다시 적는다.

```
{ } | count_over_time() by (resource.service.name)
{ } | count_over_time() by (name)
```

그리고 CloudWatch 에서 `/health` 로그가 사라졌는지 본다.
