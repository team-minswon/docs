# 헬스체크와 내부 폴링을 트레이스에서 빼려면 OTel 선언적 설정으로 옮겨야 한다

> 목표에 닿는 마지막 한 걸음인데 **폭이 넓어 무인으로 못 한다.** 준비만 해 둔다.

- 이슈: [APP-655](https://linear.app/minswon/issue/APP-655)
- 프로젝트: [PRO-50](../../prd.md)
- 영향받는 서비스: heymoa-server
- 계약 변경: 없음 · 스키마 변경: 없음
- 선행: [APP-654](../APP-654/spec.md) 를 먼저 끝내야 한다

## 어디까지 왔나

| 단계 | 스팬/10분 | 바이트 | 월 환산 |
|---|---|---|---|
| 원본 | 45,297 | 34,800 B/s | ~90 GB |
| [APP-647](../APP-647/spec.md)·[APP-648](../APP-648/spec.md) | 33,899 | 27,159 | ~70 GB |
| [APP-652](../APP-652/spec.md) | 26,157 | **23,793** | **~62 GB** |
| 목표 | | ≤ 11,600 | ≤ 30 GB |

**아직 2배다.**

## 남은 것 — server 14,647/10분, 사용자 요청 스팬 0개

| | 10분 | 비중 |
|---|---|---|
| **ai 폴링** (`transcript-cursors` 1,156 · `transcript` 1,068 · `proposal-changes` 239 + 각 자식) | **~7,400** | **50%** |
| AgentChat 워치독 3스팬 | 3,588 | 24% |
| **`GET /actuator/health`** + `INFO` + 자식 | **~1,220** | 8% |
| 나머지 스케줄러 | ~1,100 | 8% |

**폴링 + 헬스 = 58%**, 그리고 이 둘은 **HTTP 서버 스팬**이라 url·route·status·user-agent 가 붙어 무겁다.
스팬 −23% 에 바이트가 −12% 밖에 안 줄어든 이유가 이것이고, **거꾸로 이 58% 를 빼면 바이트는 그 이상 떨어진다.**

## 막고 있는 것

**자바 에이전트에는 URL 제외 환경변수가 없다.**
`OTEL_INSTRUMENTATION_HTTP_SERVER_EXCLUDED_URLS` 는 **존재하지 않는 변수**다 — APP-648 에서 지어냈다가 배포 전에 잡았다.

유일한 길은 `OTEL_EXPERIMENTAL_CONFIG_FILE` 의 `rule_based_routing` 샘플러다.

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
        - action: DROP
          attribute: url.path
          pattern: /internal/v1/notes.*
```

**server 루트에서 DROP 하면 그 아래 JDBC 스팬도 같이 안 나간다** — 샘플링 결정은 트레이스 단위라,
APP-648 에서 틀렸던 「루트를 끊으면 자식도 없다」가 **샘플러에서는 실제로 참이다.**

> **비율 샘플러가 아니다.** 「내부 폴링 경로만 제외」다. 사용자 요청 트레이스는 100% 그대로 남는다.

## 사양 확인 (2026-09-18 밤, 공식 문서)

### ✅ 환경변수 치환은 된다

데이터 모델 사양이 `${VAR}` · `${env:VAR}` · `${VAR:-default}` 를 지원한다.

> Environment variable substitution MUST only apply to **scalar values**.
> Mapping keys are not candidates for substitution.

OTLP 헤더는 스칼라라 `${OTEL_EXPORTER_OTLP_HEADERS}` **로 옮길 수 있다.**

### 🔴 그런데 더 큰 구멍이 있다

> When a config file is specified, **environment variables and system properties are ignored,
> programmatic customization and SPIs are skipped.** The contents of the file alone dictate
> SDK configuration.

여기서 **답을 모르는 질문 둘**이 생긴다.

| 미확인 | 틀리면 무슨 일이 나나 |
|---|---|
| 에이전트의 `otel.instrumentation.<name>.enabled` 가 선언적 모드에서도 먹나 | 🔴 **안 먹으면 Hibernate·Spring 스케줄링 계측이 되살아난다.** [APP-648](../APP-648/spec.md)·[APP-652](../APP-652/spec.md) 가 통째로 되돌려진다 — **줄이려다 늘린다** |
| 「SPIs are skipped」 가 Micrometer 브리지에 닿나 | 🔴 닿으면 커스텀 지표 19개가 죽는다 — APP-405 재현 |

**문서를 더 읽어서 가리는 것보다 한 번 띄워 보는 게 빠르다.** 다만 띄울 곳이 운영뿐이라 낮에 한다.

### 풀린 질문 하나 ([APP-654](../APP-654/spec.md) 덕분)

「`management.metrics.enable.*` 이 globalRegistry 쪽에 안 닿을지 모른다」는 걱정은 **해소됐다.**
APP-654 배포로 셋이 실제로 사라졌고 OTel 쪽은 남았다. **필터는 실제 도달 경로에 먹는다.**

## 🔴 왜 오늘 밤에 안 했나

**그 파일을 켜면 환경변수 기반 OTel 설정을 전부 대체한다.** 지금 환경변수로 들어가는 것을 빠짐없이 옮겨야 한다.

| 지금 환경변수 | YAML |
|---|---|
| `OTEL_EXPORTER_OTLP_ENDPOINT` · `_PROTOCOL` | 리터럴 |
| `OTEL_EXPORTER_OTLP_HEADERS` | **Secrets Manager 에서 런타임에 온다** → `${env:...}` 치환 |
| `OTEL_SERVICE_NAME` · `OTEL_RESOURCE_ATTRIBUTES` | 리소스 절 |
| `OTEL_LOGS_EXPORTER` · `OTEL_BLRP_MAX_QUEUE_SIZE` | logger_provider |
| `OTEL_EXPORTER_OTLP_METRICS_DEFAULT_HISTOGRAM_AGGREGATION` | meter_provider |
| **`OTEL_INSTRUMENTATION_MICROMETER_ENABLED`** | 🔴 **여기가 위험하다** |
| `..._SPRING_SCHEDULING_ENABLED` · `..._HIBERNATE_ENABLED` | instrumentation |

> `${env:VAR}` 치환이 되므로 **「정적 YAML 로 못 옮긴다」는 APP-648 의 서술은 틀렸다.**
> 진짜 비용은 **OTel 설정 전체를 다시 쓰는 것**이다.

**한 줄이라도 빠뜨리면 그 신호가 통째로 끊긴다.** 장애는 아니지만 **눈이 먼다.**

특히 Micrometer 브리지가 APP-405 의 자리다 — 커스텀 지표 15개(당시 값, 지금은 19개)가 **열흘 동안 프로덕션에 한 건도 안 갔는데
로그·트레이스가 멀쩡해서 아무도 못 봤다.** 그리고 [APP-654](../APP-654/spec.md) 에서
**그 레지스트리 구조를 아직 못 가른 것이 드러났다.**

**이해하지 못한 설정을 무인으로 통째로 갈아엎지 않는다.**

## 하는 것 — 순서

1. **[APP-654](../APP-654/spec.md) 를 먼저 끝낸다.** 어느 레지스트리에 무엇이 앉아 있는지 런타임 증거를 잡는다.
   그걸 모르면 YAML 의 meter 절을 못 쓴다
2. YAML 을 쓰고 **랩이나 dev 에서 먼저 띄운다**
3. 네 신호를 하나씩 확인한다
   - 트레이스: 사용자 요청이 보이나 · `/actuator/health` 와 `/internal/v1/notes/*` 가 **안** 보이나
   - 로그: Loki 에 계속 들어오나
   - 메트릭: `transcription.*` 19개가 살아있나
   - 리소스: `deployment.environment=production` 이 붙나
4. 운영 배포 → **rolloutState COMPLETED 확인 → 30분 뒤** 재측정

## 예상

```
23,793 B/s → 10,000~12,000 B/s → 월 26~31 GB
```

**목표(30 GB)에 닿거나 아슬아슬하다.** 안 닿으면 남는 것은 AgentChat 워치독 24% 인데
그건 **동작 변경(폴링 주기) 영역이라 별도 판단이 필요하다.**

## 되돌리기

환경변수 하나만 빼면 옛 경로로 돌아간다. 되돌릴 대상은 **그 시점의 직전 리비전**이다 — APP-654 가 `:19` 로 올라갔으므로 `:18` 로 되돌리면 메트릭 설정까지 같이 풀린다.
