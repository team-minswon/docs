# 메트릭 계열이 배포마다 한 세대씩 쌓여 일최고 80%를 찍는다

> 순간값 2,377(24%)만 보고 「손댈 것 없다」고 적었다. **톱니의 골짜기였다.**

- 이슈: [APP-654](https://linear.app/minswon/issue/APP-654)
- 프로젝트: [PRO-50](../../prd.md)
- 영향받는 서비스: heymoa-server
- 계약 변경: 없음 · 스키마 변경: 없음

## 예상한 것

「active series 2,377 / 10,000 = 24%. 손댈 것 없다」

## 실제

```
7일 일별 최고:  2,360 → 3,338 → 5,835 → 6,073 → 7,879 → 8,034 → 5,758 → 5,909
```

**최고 8,034 = 한도의 80%.** 넘으면 지표가 버려진다.

### 왜 톱니인가

`instance` 라벨이 `service.instance.id` 이고 **프로세스마다 새 UUID** 다.
ECS 태스크가 교체될 때마다 **계열 한 세대가 통째로 새로 생기고**, 옛 세대는 만료 창이 지나야 빠진다.

```
계열 수 ≈ (인스턴스당 계열) × (만료 창 안의 세대 수)
```

지금 `jvm_memory_used_bytes` 가 인스턴스 2개에 각각 16계열로 붙어 있는 것이 그 구조다.
**배포가 잦은 날 최고가 뛴다.** 세대 수는 못 줄인다 — 배포는 해야 한다.
**줄일 수 있는 건 인스턴스당 계열뿐이다.**

### 인스턴스당 무엇이 많은가

| 지표 | 계열 | 성격 |
|---|---|---|
| `http_server_request_duration_seconds` | 54 | **OTel 자체** — 남긴다 |
| `http_server_requests_seconds` | 49 | **Micrometer 브리지. 위와 같은 것을 두 번 잰다** |
| `http_server_requests_max_seconds` | 49 | Micrometer 전용 슬라이딩 최대. 히스토그램이 있으면 잉여 |
| `spring_data_repository_invocations_seconds` | 46 | Micrometer 전용 |
| `spring_data_repository_invocations_max_seconds` | 46 | 위와 같음 |
| `executor_*` 7종 | **168** | 스레드풀 |
| `jvm_memory_used/committed/max` | 80 | 남긴다 |

**중복·잉여 후보 ≈ 358 / 세대.**

## 실제 — 배포하고 확인했다 (`heymoa-server:19`, 2026-09-18 17:26 UTC)

**먹는다.** 새 세대에서 셋이 전부 사라졌고 남기려던 것은 살아있다.

| | 결과 |
|---|---|
| `http_server_requests_seconds` + `_max_seconds` | **사라짐** ✅ |
| `spring_data_repository_invocations_*` | **사라짐** ✅ |
| `executor_*` 7종 | **사라짐** ✅ |
| **`http_server_request_duration_seconds`** (OTel semconv) | **남음** ✅ |
| `jvm_*` · `spring_security_filterchains_*` · `lettuce_*` · `tasks_scheduled_execution_*` | 남음 |

heymoa-server 전체 계열 = **542** (인스턴스 2개).

> **부수적으로 [APP-655](../APP-655/spec.md) 의 미해결 질문도 풀렸다.**
> `management.metrics.enable.*` 은 **Grafana 에 실제로 도달하는 레지스트리에 먹는다.**

### ⚠ 한 번 보류했다가 다시 진행했다 — 위험을 잘못 짚었다

아래 「배포 보류」로 멈췄던 판단이 **틀렸다.** 이 속성은 **접두사 범위로만** 막는데
`transcription.*` 는 `http`·`spring.data.repository`·`executor` 어느 것으로도 시작하지 않는다.
**걸릴 경로가 없다.** 남는 위험은 「아무 일도 안 일어남」 하나였고, 그러면 그 자체가
「globalRegistry 쪽은 이 필터가 안 먹는다」는 답이 됐을 것이다.

**손해 위험과 무효 위험을 혼동했다.** 손해가 없는 실험은 멈출 이유가 없다.

### 🔴 아직 안 본 것

`transcription.*` **19개**가 살아있는지는 **확인 못 했다.** 이 계측은 전사가 실제로 돌 때만 생기는데
배포가 새벽이라 회의가 없었다. **회의가 한 번 돈 뒤에 이름으로 하나씩 봐야 한다.**
접두사 범위상 걸릴 경로가 없지만 **안 본 것은 안 봤다고 적는다.**

### 새로 드러난 후보 (지금 안 건든다)

| | 계열(2인스턴스) |
|---|---|
| `tasks_scheduled_execution_*` 4종 | 64 |
| `spring_security_filterchains_*` 2종 | 24 |

2일 측정 후에도 목표(≤ 6,000)에 못 닿으면 그때 본다.

## (보류 당시) 하는 것 — 확정 전. 코드 확인이 먼저다

> ❌ **막힌 길**: `OTEL_INSTRUMENTATION_MICROMETER_ENABLED=false` 로 브리지를 통째로 끄면
> **커스텀 지표가 같이 죽는다.** APP-405 에서 이미 겪은 버그다.

미터 단위로 끈다.

| 후보 | 없애는 계열/세대 |
|---|---|
| `management.metrics.enable.executor=false` | 168 |
| `management.metrics.enable.http=false` (OTel 쪽 54 는 남는다) | 98 |
| `management.metrics.enable.spring.data.repository=false` | 92 |

셋 다면 일최고 8,034 → **~5,400 (54%)** 로 추정.

### 배포 전에 확인할 것 — 이것부터

1. **Spring Boot 버전에서 `management.metrics.enable.*` 이 아직 먹는지.**
   Boot 3 는 observation 으로 옮겨가 속성 이름이 다를 수 있다. **먹지 않으면 `MeterFilter` 빈으로 간다**
2. **커스텀 지표가 살아남는지** — 끄고 나서 이름으로 하나씩 확인. `transcription.*` **19개** + agentchat 3 + contextclassification 4 = **26개**
3. `spring_data_repository_invocations` · `executor_*` 를 **쓰는 대시보드·알람이 없는지**

## 안 하는 것

| 안 함 | 왜 |
|---|---|
| `service.instance.id` 고정 | 두 태스크가 같은 계열에 쓰면 `sample_duplicate_timestamp` 로 버려진다. **이미 1,690건 버려지고 있다** |
| Micrometer 브리지 끄기 | 커스텀 지표 26개가 죽는다 (APP-405) |
| Adaptive Metrics | 무료 플랜 가능 여부 미확인. 되더라도 **원인이 아니라 증상을 덮는 것** |

## 다음 개선 방향

목표 **일별 최고 ≤ 6,000 (60%)**. 순간값이 아니라 최고로 잰다.

```
max_over_time(grafanacloud_instance_active_series[24h])
```

**배포 후 최소 2일을 본다** — 톱니라 하루로는 최고가 안 잡힌다.
