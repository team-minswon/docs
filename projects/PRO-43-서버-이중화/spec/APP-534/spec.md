# ECR·OIDC·ECS 를 세우고 server 를 Fargate 한 대로 옮긴다

- 이슈: [APP-534](https://linear.app/minswon/issue/APP-534) · **인프라** (라벨 `infra` · `heymoa-server`)
- 프로젝트: [PRO-43 서버 이중화](../../prd.md)
- 산출물이 **코드 저장소에 안 남는다** — 콘솔·CLI. **PR 이 없다.** 완료 댓글에 만든 것을 적는다
- 계약 변경: 없음
- 선행: 🔴 [APP-532](../APP-532/spec.md) — 돌릴 이미지가 있어야 한다
- 같이 나간다: [APP-536](../APP-536/spec.md) — 8단계 전에 ai 의 주소가 이름이어야 한다 (🔴 2026-09-02: 묶는 것은 사설 호스팅 영역이 아니라 **문자열 계약**이다 — 아래 「7단계」)

## 무엇이 문제인가

없다. **이 이슈는 문제를 고치는 것이 아니라 자리를 옮기는 것이다.**
한 대인 채로 옮겨서, 2대로 늘릴 때([APP-537](../APP-537/spec.md)) **바뀌는 변수를 하나로 줄인다.**

현재: ECS 클러스터 **0개**, NAT **0개** (2026-09-01 실측).
✅ **태스크 SG 는 있다** — `heymoa-ecs-task-sg` (`sg-089179d9e8038f959`). 3단계를 미리 했다.

## 만드는 순서

**앞의 여섯은 트래픽이 안 걸린다.** 만들다 말아도 EC2 가 그대로 서비스한다.
트래픽이 걸리는 자리는 **8단계 하나뿐**이고, 그래서 되돌리기도 거기만 진짜다.

| # | 만든다 | 이게 없으면 다음이 안 된다 | 되돌리기 |
|---|---|---|---|
| ~~1~~ | ✅ **ECR 저장소** — [APP-532](../APP-532/spec.md) 가 가져갔다. 2026-09-01 완료 | — | — |
| ~~2~~ | ✅ **GitHub OIDC 역할** `heymoa-server-deploy-role` — 마찬가지로 APP-532 가 가져갔다. 2026-09-01 완료 | — | — |
| ~~3~~ | ✅ **완료 (2026-09-01).** `heymoa-ecs-task-sg` `sg-089179d9e8038f959` — 인바운드 `8080`·`8081` ← `heymoa-alb-sg`. `heymoa-valkey-sg` 에 `6379 ←` 도 더했다 (`sgr-07930736fa210cbe6`). **옛 규칙 `sgr-039ba9662ee69b1b5` 는 9단계까지 안 지운다.** ⚠️ `8080 ← heymoa-ai-sg` 는 **일부러 뺐다** — 태스크는 IP 가 바뀌어 사설 IP 호출이 성립을 안 한다. [APP-536](../APP-536/spec.md) 이 답이다 | — | 규칙을 지운다 |
| 3-1 | 🔴 **태스크 실행 역할에 ECR pull** — `AmazonECSTaskExecutionRolePolicy` 가 덮지만 **확인하고 넘어간다** | 태스크가 이미지를 못 받아 `CannotPullContainerError` 로 죽는다 | 정책을 뗀다 |
| ~~4~~ | ✅ **완료 (2026-09-02).** `heymoa-app-fargate-tg` — `TargetType: ip` · 헬스 `/actuator/health` **포트 8081**. 값 전수는 아래 「✅ 만든 것」. **리스너는 안 건드렸고 등록된 대상이 0 이다** | 🔴 `heymoa-app-tg` 는 `instance` 타입이라 **awsvpc 태스크를 못 받는다** | 빈 대상 그룹은 무해하다. 지운다 |
| ~~5~~ | ✅ **완료 (2026-09-02).** `heymoa-server:1` → **`:2`** (ACTIVE) — 아래 표 그대로. 🔴 **다만 `stopTimeout` 이 30 이고 OTel 리소스 검출을 안 켰다** (아래 정정 둘) | — | revision 은 쌓이기만 한다. 되돌릴 것이 없다 |
| ~~6~~ | ✅ **완료 (2026-09-02).** 클러스터 `heymoa` · 서비스 `heymoa-server` `desiredCount: 1`. 🔴 **첫 태스크가 기동 15초에 `exit 1` 로 죽었다** — 원인은 `application-prod.yml` 의 중복 `spring:` 키. 아래 「6단계 실측」 | — | `desiredCount: 0` 또는 서비스 삭제. **여기까지 트래픽은 여전히 EC2 다** |
| ~~7~~ | ~~**사설 호스팅 영역** `api.heymoa.app` → ALIAS → `heymoa-alb`~~ 🔴 **안 만든다** (2026-09-02) — 아래 「7단계」 | — | — |
| 8 | 🔴 **ALB 리스너 기본 동작을 새 대상 그룹으로** | 여기가 전환이다 | **기본 동작을 `heymoa-app-tg` 로 되돌린다. 몇 초다** (아래) |
| ~~9~~ | ✅ **완료 (2026-09-02).** 🔴 **30일을 안 기다렸다** — 사용자가 「아직 많이 안 써서 어느 정도 끊어져도 상관없다」로 판단했다. 지운 것 전수는 아래 「9단계 실측」 | — | **없다** |

> 🔴 **2026-09-02 정정 — 9단계를 같은 날 했다.** 위 ⚠️ 가 「이번 이슈에서 안 한다」였고
> 30일을 두기로 했는데, 사용자가 **「사람들이 아직 많이 안 써서 어느 정도 끊어져도 상관없다」**
> 로 판단해 앞당겼다. 판단의 근거가 기술이 아니라 **사용자 수**라는 것을 남겨 둔다 — 사용자가
> 늘면 같은 계산이 안 나온다.

### ✅ 9단계 실측 — 2026-09-02 19:42

```
리스너 우선순위 100 다크 규칙        삭제
EC2 i-0364e2cd1bbbd3ad8              terminated
대상 그룹 heymoa-app-tg              삭제
heymoa-app-sg 참조 규칙 셋           valkey 6379 · rds 5432 · ai 8000
heymoa-app-sg                        삭제
heymoa-ec2-role + 인스턴스 프로파일  삭제 (인라인 정책 6개 · SSM 관리형 분리)
```

지우는 동안·직후 `api.heymoa.app` 은 계속 **401**(정상 응답)이었다.

**남긴 것과 이유.** `heymoa-ai-ec2-role` 은 ai 가 쓴다 — `heymoa-ec2-role` 과 별개다.
남은 heymoa 역할 다섯(`ai-deploy`·`ai-ec2`·`ecs-execution`·`ecs-task`·`server-deploy`)은
전부 쓰이고, 미부착 고객 관리형 정책은 0개다.

**보안 그룹 전수 확인** — `heymoa-app-sg` 참조가 하나도 안 남았다.

| SG | 인바운드 |
|---|---|
| `heymoa-alb-sg` | 80·443 ← `0.0.0.0/0` |
| `heymoa-ecs-task-sg` | 8080·8081 ← `heymoa-alb-sg` |
| `heymoa-database-sg` | 5432 ← `heymoa-ai-sg` · `heymoa-ecs-task-sg` |
| `heymoa-ai-sg` | 8000 ← `heymoa-ecs-task-sg` |
| `heymoa-valkey-sg` | 6379 ← `heymoa-ecs-task-sg` |

#### 🔴 되돌리기가 바뀌었다

지금까지 안전망이 **「리스너를 EC2 로 되돌린다」**였는데 **그 박스가 없다.**

이제 되돌리기는 `Deploy` 워크플로에 직전 SHA 를 넣는 것 하나이고, 그것은 **Fargate 안에서의**
되돌리기다. Fargate 자체가 서면 대안이 없다. [플랫폼 선택](../../docs/인프라와-배포/플랫폼-선택.md)
의 되돌리기 서술이 이 전제에 걸려 있으므로 그쪽도 낡았다.

#### 같이 걷어낸 것 — 파일 로그 appender

`logback-spring.xml` 이 prod 에서 `/var/log/heymoa` 로도 쓰고 있었다. 근거가
**「배포가 컨테이너를 교체하므로 컨테이너 밖(호스트 바인드 마운트)에 남아야 한다」**였는데
**그 호스트가 없다.**

Fargate 에서 이 appender 는 태스크 임시 저장소에 쓴다 — 읽을 방법이 없고, 태스크가 죽으면
사라지고, `totalSizeCap 1GB` 가 **합본 조립과 같은 20 GiB 를 나눠 쓴다.** 위 「조립 임시 공간」
에서 새 상한이라고 적은 바로 그 자원이다. **읽을 수 없는 로그가 병목을 먹고 있었다.**

보존은 OTLP 하나가 맡는다. MDC 는 `OTEL_INSTRUMENTATION_LOGBACK_APPENDER_EXPERIMENTAL_CAPTURE_MDC_ATTRIBUTES=*`
로 로그 속성이 되어 Loki 에서도 requestId·trace_id 로 걸린다.

지우고 나니 `prod` 와 `!prod` 블록이 같아져 `springProfile` 분기도 없앴다.

📌 함께 사라진 것 — `/var/log/heymoa` 의 롤링 로그 300K(8/19~). Grafana 에 같은 레코드가
OTLP 로 있어 실질 손실이 없다.

## task definition — 한 표

| 필드 | 값 | 왜 |
|---|---|---|
| `image` | `heymoa-server:<커밋SHA>` — ✅ 등록한 값은 `f325db7ebe2f488937b0c11ffb7d460120de7104` | `latest` 를 안 쓴다 — 되돌릴 대상을 지운다 ([APP-532](../APP-532/spec.md)) |
| `runtimePlatform` | `LINUX` · **`ARM64`** | 지금 이미지가 ARM 이다. x86 이미지를 올리면 `exec format error` |
| `cpu` / `memory` | **1024 / 4096** (1 vCPU / 4 GiB) | CPU 는 놀고 있다 — 메모리로 잡았다 ([플랫폼 선택](../../docs/인프라와-배포/플랫폼-선택.md)) |
| `JAVA_OPTS` | **`-Xmx2g`** | 명시 안 하면 컨테이너 크기에서 파생된다. **박스 크기가 곧 힙 크기인 상태**를 끝낸다 |
| `portMappings` | **8080 · 8081** | ALB 헬스가 **8081** 로 간다 ([배포 재설계](../../docs/인프라와-배포/배포-재설계.md)). 8080 만 열면 헬스가 안 붙는다 |
| 🔴 `stopTimeout` | ~~**`120`** (Fargate 최대)~~ → 🔴 **등록된 값은 `30`** (2026-09-02) | 기본 30초. 아래 「✅ 만든 것」의 정정 |
| `secrets` | ~~`heymoa/server/prod` 각 키 · **`heymoa/valkey/auth`**~~ → ✅ **시크릿 셋에서 24개** (2026-09-02) | 🔴 ~~둘이다~~ **셋이다.** 아래 「✅ 만든 것」 |
| `environment` | `SERVER_BASE_URL` = `ANALYSIS_AI_CALLBACK_BASE_URL` = `https://api.heymoa.app` · `ANALYSIS_AI_BASE_URL` = `http://10.30.16.181:8000` **그대로** | ⚠️ 앞의 둘이 scheme·host·port 까지 **정확히 같은 문자열**이어야 한다. 어긋나면 **분석 요청이 전량 400.** 🔴 `ANALYSIS_AI_BASE_URL` 은 **ai 가 Fargate 로 갈 때 다시 바뀐다** — 그 이슈가 이름을 만든다. ✅ 등록한 `environment` 는 **16개**이고 `REDIS_HOST`·`REDIS_PORT`·`DB_PORT`·`INVITATION_EMAIL_ENABLED` 가 새로 들어갔다 (아래) |
| OTel | ~~**ECS resource detector 를 켠다**~~ → 🔴 **안 켰다** (2026-09-02) | ~~task ARN 이 붙는다~~ → 🔴 **`service.instance.id` 가 없다.** [APP-537](../APP-537/spec.md) 의 선행 조건이 됐다 — 아래 정정과 [관측](../../docs/관측.md) |
| ~~`logConfiguration`~~ | ✅ **안 켠다** (2026-09-02). 나중에 리비전 하나로 — 아래 「정한 것 ③」 |

### ✅ 만든 것 — 2026-09-02 실측

**① 대상 그룹**

```
heymoa-app-fargate-tg
arn:aws:elasticloadbalancing:ap-northeast-2:110080810555:targetgroup/heymoa-app-fargate-tg/d72d6e2b8b84df7b
```

기존 `heymoa-app-tg` 를 **그대로 베끼고 `TargetType` 만 `instance` → `ip`** 로 바꿨다.
HTTP/8080 · 헬스 `/actuator/health` **포트 8081** · interval 10 · timeout 5 · healthy 2 ·
unhealthy 2 · matcher 200 · `deregistration_delay` **300s** · stickiness false.

**리스너는 안 건드렸고 등록된 대상이 0 이다.** 그래서 8단계 전까지 트래픽이 안 걸린다.

⚠️ `dereg` 를 **300s 그대로 둔 것이 의도다** — 60s 로 줄이는 것은
[APP-537](../APP-537/spec.md) 이고 [APP-535](../APP-535/spec.md) 가 먼저다. 옛 대상 그룹과
같은 값으로 시작하는 것이 이 이슈의 「바뀌는 변수를 하나로 줄인다」다.

**② task definition — `heymoa-server:1` (ACTIVE)**

| | 값 |
|---|---|
| 크기 | `cpu 1024` / `memory 4096` · **ARM64** |
| 포트 | `portMappings` **8080 · 8081** |
| 이미지 | `…/heymoa-server:f325db7ebe2f488937b0c11ffb7d460120de7104` |
| 🔴 `stopTimeout` | **30** — 계획은 120 이었다 (아래) |
| `secrets` | **24** |
| `environment` | **16** |

✅ **셈이 맞는다.** compose 의 `environment` **37줄** + Redis **3줄**(`REDIS_HOST` ·
`REDIS_PORT` · `REDIS_PASSWORD`) = **40** 이고, `24 + 16 = 40` 이다.

⚠️ **그런데 그 셈이 `JAVA_OPTS` 를 안 남긴다.** 40 은 compose 37줄에서 온 것이고
`JAVA_OPTS` 는 compose 에도 `Dockerfile` 에도 **없던 값**이다(2026-09-02 확인). 위 표가
`-Xmx2g` 를 요구하는데 **그것이 이 16 안에 있는지는 미확인이다** — 없으면 아래
「어떻게 실패하나」의 「`-Xmx` 미지정」 줄이 그대로 성립한다. **리비전을 다음에 볼 때 같이 본다.**

> 🔴 **정정 — `stopTimeout` 이 30 으로 등록됐다.** 위 표와
> [실행 순서](../../docs/실행-순서.md) 가 **120** 을 적어 뒀는데 `heymoa-server:1` 은 **기본값
> 30** 이다. ⚠️ 그래서 아래 「어떻게 실패하나」의 「`stopTimeout` 기본값」 줄이 **지금 그
> 상태다** — 배포마다 밀린 세션의 **소리**를 잃을 수 있다. 고치는 비용은 **리비전 하나**이고,
> 언제 올릴지는 아직 안 정했다.

#### `secrets` 24 의 출처가 **셋**이다

**값을 복사하지 않았다.** 기존 시크릿의 JSON 키를 `valueFrom` 으로 **지목**한다.

| 시크릿 | 개수 | 형식 |
|---|---|---|
| `heymoa/server/prod` | **21** | `…:secret:heymoa/server/prod:<키>::` |
| `rds!db-6e699368-…` | **2** | `:username::` · `:password::` |
| `heymoa/valkey/auth` | **1** (`REDIS_PASSWORD`) | 🔴 **평문이라 키 없이 ARN 만** |

🔴 **위 「시크릿 권한이 둘이다」가 이제 셋이다.** 실행 역할이 **세 ARN 을 다 읽어야 한다** —
하나라도 빠지면 컨테이너가 아예 시작을 안 한다(`ResourceInitializationError`).

#### `INVITATION_EMAIL_ENABLED` 를 시크릿 밖으로 꺼냈다

`environment` **16** 에 새로 들어간 것 넷이다.

| 이름 | 값 |
|---|---|
| `REDIS_HOST` | `master.heymoa-valkey.d1trbd.apn2.cache.amazonaws.com` |
| `REDIS_PORT` | `6379` |
| `DB_PORT` | `5432` |
| 🔴 `INVITATION_EMAIL_ENABLED` | **`true`** |

마지막 것이 **원래 시크릿 안에 있었다.** 그래서 **프로덕션이 어느 값으로 도는지 아무도
몰랐다** — 위 「compose 의 `:-` 6줄」이 「초대 메일이 안 간다 — 조용하다」로 적어 둔 자리가
그것이다. `environment` 로 옮기면 값이 **리비전에 박히고 바뀔 때 기록이 남는다.**
**기능 플래그는 비밀이 아니다.**

✅ **태스크 역할에 `ses:SendEmail` 이 있는 것은 확인했다** — 켜 둔 값과 권한이 짝이 맞는다.

### 🔴 `GRAFANA_CLOUD_OTLP_TOKEN` 을 지웠다 — `compose.yml` 이 깨졌다 (2026-09-02)

**ECS `secrets` 는 값을 조합할 수 없다.** `valueFrom` 은 시크릿의 키 하나를 **그대로** 꺼내
줄 뿐이라 `Authorization=Basic <토큰>` 처럼 **앞에 문자열을 붙인 형태**를 만들 자리가 없다.
그래서 `heymoa/server/prod` 에 **완성된 헤더 문자열**을 담은 `OTEL_EXPORTER_OTLP_HEADERS`
키를 새로 넣고, 옛 `GRAFANA_CLOUD_OTLP_TOKEN` 키를 **지웠다.**

**그 결과 EC2 배포 경로가 깨졌다.**

```yaml
# heymoa-server/deploy/app/compose.yml:67
OTEL_EXPORTER_OTLP_HEADERS: Authorization=Basic ${GRAFANA_CLOUD_OTLP_TOKEN:?GRAFANA_CLOUD_OTLP_TOKEN is required}
```

`deploy.sh` 가 시크릿의 키를 **전부 셸에 `export`** 하는데 그 키가 이제 없다. `:?` 라
**`deploy.sh` 가 그 자리에서 크게 죽는다** — 조용한 실패가 아니다.

⚠️ **`heymoa-ai` 는 무관하다.** ai 는 `heymoa/ai/prod` 를 따로 읽고
(`heymoa-ai/deploy/deploy.sh:86`) **그 시크릿의 키는 살아 있다. ai 배포는 그대로 된다.**

🔴 **그래서 EC2 배포가 막힌 이유가 이제 둘이다** — [APP-533](../APP-533/spec.md) 이 넣은
`${REDIS_HOST}`(compose 에 `REDIS_` 가 **0줄**)와 이것. **결정은 그대로 「전환까지 EC2 배포를
안 한다」이고 바뀐 것이 없다.** 🔴 **다만 되돌리기는 안 막힌다** — 아래 「8단계」.

### 🔴 `service.instance.id` 가 없다 — [APP-537](../APP-537/spec.md) 의 선행 조건

등록한 리비전의 OTel 설정은 `OTEL_SERVICE_NAME=heymoa-server` 와
`OTEL_RESOURCE_ATTRIBUTES`(namespace · environment) **뿐이다. 인스턴스를 가르는 속성이 없다.**

한 대일 때는 암묵으로 성립했다. **2대가 되면 지표·트레이스·로그가 구분 없이 섞인다.**
이 프로젝트는 알람을 안 두기로 했으므로 사람이 대시보드로 「반만 죽은 것」을 봐야 하는데,
**그때 어느 태스크가 아픈지 못 가린다.**

🔴 **해결 방법은 아직 미확정이다.** OTel Java agent 가 ECS 메타데이터
(`ECS_CONTAINER_METADATA_URI_V4`)를 읽어 `aws.ecs.*` 를 붙일 수 있는 것으로 **보이나**,
**agent 2.30.0 의 기본값과 정확한 플래그 이름을 확인 못 했다.** 별도로 조사 중이다.

**실측 계획:** 다음 단계(6단계 — 클러스터·서비스)에서 태스크가 **트래픽 없이 어둡게 처음 뜰
때 Grafana 에 어떤 리소스 속성이 도착하는지** 본다. 전문은 [관측](../../docs/관측.md).

> 🔴 2026-09-02 실측 — **쟀다.** 리비전 2 가 `OTEL_RESOURCE_PROVIDERS_AWS_ENABLED=true` 로
> 어둡게 떴고, 죽기 전에 로그를 하나 보냈다. 결과 셋.
>
> | 속성 | 결과 |
> |---|---|
> | `cloud_availability_zone` | ✅ `ap-northeast-2b` — **색인 라벨로 붙는다.** 검출을 켠 것이 맞았다 |
> | `aws_ecs_task_arn` · `aws_ecs_task_revision` | ⚠️ **온다. 다만 Structured metadata 다** — Grafana Cloud 가 색인으로 승격하지 않는다. 라벨로는 못 가른다 |
> | `service_instance_id` | ⚠️ `4e1dcb5c-…` **랜덤 UUID.** `ServiceInstanceIdResourceProvider` 가 항상 채운다 |
>
> **그래서 「없다」는 제목이 부정확했다.** 값은 처음부터 있었다. 진짜 문제는 **그 UUID 를 어느
> 태스크인지 되짚을 수 없다**는 것이다. 재기동마다 새 UUID 가 뜨고 ECS 태스크 id 와 이어지지 않는다.
>
> `host_name` 은 `ip-10-30-24-225…` 로 **ENI 사설 IP** 였다. 태스크 id 가 아니다.

### 🔴 `compose.yml` 이 들고 있던 것을 전수로 옮긴다

`deploy.sh` 와 `compose.yml` 은 Fargate 로 가면 없어지고 `Dockerfile` 하나만 남는다.
**그러면 compose 가 들고 있던 설정이 갈 곳을 잃는다.** 빠뜨려도 대부분 오류가 안 나므로
목록을 여기 둔다 — 2026-09-02 에 `heymoa-server/deploy/app/compose.yml` 의 `api-server`
서비스를 **직접 세었다.**

| compose 의 무엇 | task definition 의 어디 | 빠뜨리면 무슨 일이 |
|---|---|---|
| `environment` **37줄** | `environment[]` + `secrets[]` 로 **갈라서** 적는다 | 아래 세 줄로 나눠 적는다 |
| ┗ `:?` **19줄** — `OAUTH2_*` 6 · `ACCESS_TOKEN_SECRET` · `REFRESH_TOKEN_HASH_SECRET` · `INTEGRATION_*` 3 · `INTERNAL_API_TOKEN` · `DB_HOST`·`DB_NAME`·`DB_USERNAME`·`DB_PASSWORD` · `ANALYSIS_AI_*` 2 · `OTEL_EXPORTER_OTLP_HEADERS`(값이 `GRAFANA_CLOUD_OTLP_TOKEN`) | 시크릿류는 `secrets[].valueFrom`, 주소 둘(`ANALYSIS_AI_*`)은 `environment` | 🔴 **compose 의 `:?` 가 하던 방어가 사라진다.** compose 는 비면 배포를 통째로 막았다. task definition 에는 그런 장치가 없어 **그냥 안 뜨거나**(`ResourceInitializationError`) **런타임에 죽는다** |
| ┗ `:-` **6줄** — `SONIOX_API_KEY` · `PYANNOTE_API_KEY` · `PYANNOTE_WEBHOOK_SECRET` · `AUDIO_S3_BUCKET` · `DB_PORT` · `INVITATION_EMAIL_ENABLED` | 같은 자리 | ⚠️ **오류가 안 난다.** 전사 연결이 거절되거나(`SONIOX_API_KEY`), 소리가 안 쌓이거나(`AUDIO_S3_BUCKET`), 초대 메일이 안 간다(`INVITATION_EMAIL_ENABLED`) — 셋 다 조용하다 |
| ┗ 고정값 **12줄** — `SPRING_PROFILES_ACTIVE` · `SERVER_PORT` · `DIARIZATION_TMP_DIR` · OTel 9 | `environment[]` | 아래 두 행 |
| **OTel 10줄** — `OTEL_SERVICE_NAME` · `OTEL_RESOURCE_ATTRIBUTES` · `OTEL_EXPORTER_OTLP_ENDPOINT` · `..._PROTOCOL` · `..._HEADERS` · `..._METRICS_DEFAULT_HISTOGRAM_AGGREGATION` · `OTEL_INSTRUMENTATION_MICROMETER_ENABLED` · `OTEL_LOGS_EXPORTER` · `OTEL_BLRP_MAX_QUEUE_SIZE` · `OTEL_INSTRUMENTATION_LOGBACK_APPENDER_EXPERIMENTAL_CAPTURE_MDC_ATTRIBUTES` | `environment[]` (헤더 한 줄만 `secrets[]`) | 🔴 **하나만 빠져도 관측이 조용히 죽는다.** `MICROMETER_ENABLED` 기본이 `false` 라 손으로 만든 계측 15종이 통째로 사라지고(APP-405 를 다시 밟는다), `..._HISTOGRAM_AGGREGATION` 이 빠지면 무료 티어 series 한도를 태우고, `..._MDC_ATTRIBUTES` 가 빠지면 Loki 에 `requestId` 가 안 온다. **앱은 정상으로 보인다** ([관측](../../docs/관측.md)) |
| 볼륨 `diarization-tmp:/var/tmp/diarization` | 🔴 **볼륨이 아니라 `ephemeralStorage`** | 아래 절 |
| 볼륨 `/var/log/heymoa:/var/log/heymoa` (호스트 바인드) | ❌ **옮길 곳이 없다** — Fargate 에 호스트가 없다 | 롤링 로그 파일 사본이 사라진다. 이것이 위 「무엇을 포기했나」의 로그 보존이 걸린 자리다 |
| `stop_grace_period: 30s` | `stopTimeout` (위 표에서 **120**) | 배포마다 밀린 세션의 **소리**를 잃는다 |
| `logging: json-file` (`max-size 10m` · `max-file 3`) | `logConfiguration` | ✅ **안 켠다** (「정한 것 ③」). `docker logs` 자리도 같이 없어진다는 것만 알고 넘어간다 |
| `ports: 8080·8081` | `portMappings` (위 표) | 8081 을 빼면 헬스가 안 붙는다 |
| `image: ${APP_IMAGE:?}` | `image` (위 표) | — |
| `restart: unless-stopped` | 서비스의 `desiredCount` 가 대신한다 | 옮길 것이 없다 |

**시크릿을 넣는 주체가 바뀐다.** 지금은 `deploy.sh` 가 Secrets Manager 를 읽어 `export` 하고
compose 가 `${VAR}` 로 보간한다. ECS 에서는 `secrets[].valueFrom` 으로 **ECS 가 컨테이너 밖에서
직접 넣는다.** ✅ **앱 코드는 한 줄도 안 바뀐다** — 컨테이너 안에서는 여전히 환경변수다.
`heymoa-ecs-execution-role` 에 시크릿 읽기를 붙이는 것이 이것 때문이다 (위 「🔴 시크릿 권한이
**둘**이다」와 아래 「시크릿 전달을 여기서 바꾼다」).

### 🔴 `diarization-tmp` 는 볼륨이 아니라 **크기**로 푼다

`Dockerfile` 주석이 이유를 적어 뒀다 — 「합본 임시 파일이 사는 곳. **root overlay 를 쓰면
조립 하나가 API 까지 멈춘다.** compose 가 여기에 전용 볼륨을 물린다」. 합본 FLAC
조립(APP-419)이 쓰는 자리다.

**Fargate 에는 전용 볼륨을 물릴 자리가 없다.** 태스크가 ephemeral storage 하나를 통째로
쓰므로 「조립이 채우면 API 까지 멈춘다」가 **그대로 성립한다.** 격리로 풀던 문제가
**`ephemeralStorage.sizeInGiB` 하나로 푸는 문제**가 된다.

| | |
|---|---|
| 기본 | **20 GiB** (태스크당) |
| 최대 | **200 GiB** |
| compose 주석이 적어 둔 소비 | 「회의 시간당 약 290MB」, 조립이 끝나면 `finally` 가 지운다 |

🔴 **회의 길이 분포를 안 쟀다.** 동시 조립 수도 안 쟀다. **20 GiB 로 충분한지 모른다** —
안 잰 값 위에 크기를 정할 수 없으므로 **기본값으로 시작하고 첫 조립 뒤에 남는 공간을 본다.**
🔴 차면 조용히 안 깨진다 — 조립이 아니라 **API 가 같이 멈춘다.**

### `deploy.sh`·`compose.yml` 이 없어지는 시점 — **9단계다**

리스너를 넘긴 8단계 직후가 아니다. **전환 중에는 둘 다 산다.** Fargate 가 문제를 내면
되돌아갈 길이 EC2 이고, 그 길은 박스에 체크아웃된 코드와 `deploy.sh`·`compose.yml` 이
그대로 있어야 성립한다. 9단계(옛 EC2 정리, 30일 뒤)에서 EC2 와 함께 없어지고, 남는 것은
`Dockerfile` 하나다 — CI 가 그것으로 이미지를 굽는다
([배포 재설계](../../docs/인프라와-배포/배포-재설계.md)).

⚠️ **그 사이에 두 벌을 같이 고쳐야 하는 설정이 생긴다.** 위 표의 무엇이든 바꾸면
`compose.yml` 과 task definition 양쪽을 고친다 — 한쪽만 고치면 되돌아간 EC2 가 옛 설정으로
뜬다. 되돌림 창을 사는 값에 이것이 포함된다. 🔴 지금 실제로 그 자리에 있는 것이
[APP-533](../APP-533/spec.md) 의 `REDIS_HOST` 다 — **그 이슈 맨 앞의 경고를 보라.**

**서비스 쪽 `networkConfiguration`** — task definition 이 아니라 서비스에 붙는다.

| | 값 |
|---|---|
| 서브넷 | **public1(2a) · public2(2b)** — private 에 인터넷 출구가 없다 (NAT 0개) |
| 🔴 `assignPublicIp` | **`ENABLED` 를 명시한다.** 아래 |
| SG | 3단계의 태스크 SG |
| `healthCheckGracePeriodSeconds` | **안 쟀다** — 앱 기동 시간을 모른다. 첫 배포에서 재고 맞춘다 |

### 🔴 `assignPublicIp: ENABLED` 를 빠뜨리면 조용히 안 뜬다

public 서브넷 **둘 다 `MapPublicIpOnLaunch: False`** 다 (실측). 이름만 public 이고 자동 할당이
꺼져 있다. 빠뜨리면 태스크가 공인 IP 없이 떠서 **ECR 이미지를 못 당기고**
`CannotPullContainerError` 로 죽는다. 서브넷 이름이 `public` 이라 원인이 눈에 안 들어온다.

### 🔴 `stopTimeout` 기본 30초가 모자랄 수 있다

`@PreDestroy flushOnShutdown()` 이 열린 세션을 **`forEach` 로 순차** 순회하며 S3 PUT 을 하고
각각이 SDK 재시도를 단다. 넘으면 SIGKILL 이고 **밀린 세션들의 소리가 사라진다**
([기동과 종료](../../docs/실시간-연결/기동과-종료.md)).

### 🔴 시크릿 권한이 **둘**이다

`heymoa/server/prod-*` 만 넣으면 **태스크가 뜨고 나서 Valkey 인증에서 죽는다.**
[APP-527](../APP-527/spec.md) 에서 EC2 인스턴스 역할이 정확히 그것으로 `READ_DENIED` 를 냈다 —
`heymoa-server-secret-read` 가 `heymoa/server/prod-*` ARN 하나로 좁혀져 있었다.

✅ **실행 역할이다** — 확인했다. server 는 Secrets Manager SDK 를 **안 쓴다.** `compose.yml` 이
전부 환경변수로 받고(`OAUTH2_*` · `ACCESS_TOKEN_SECRET` · `PYANNOTE_WEBHOOK_SECRET` …)
`deploy.sh` 가 시크릿을 읽어 `.env` 로 넣는 구조다. Fargate 에서는 task definition 의
`secrets` 가 그 자리를 대신하고, **`valueFrom` 을 해석하는 것은 실행 역할**이다.

⚠️ **태스크 역할에도 붙일 이유가 하나 남는다** — S3(`heymoa-audio`)·SES 는 앱이 SDK 로 직접
부르므로 지금 EC2 인스턴스 역할이 하던 일(`heymoa-s3-audio` · `heymoa-ses-send`)을
**태스크 역할**이 이어받아야 한다. 시크릿 읽기와는 별개다.

🔴 **틀린 쪽에 붙이면 증상이 갈린다** — 실행 역할이 못 읽으면 컨테이너가 **아예 시작을 안 하고**
(`ResourceInitializationError`), 태스크 역할이 모자라면 **뜬 뒤에** S3 업로드에서 죽는다.

### ✅ 6단계 실측 — 2026-09-02

**클러스터·서비스는 섰다.**

```
클러스터  heymoa                     ACTIVE
서비스    heymoa-server              desired 1 · 0/100 · grace 120s
          서브넷 2a·2b · sg-089179d9e8038f959
리스너 443  기본        → heymoa-app-tg          (EC2, 안 건드렸다)
           우선순위 100 → heymoa-app-fargate-tg  (Host: fargate.heymoa.app)
```

**리스너 규칙을 하나 더한 이유**는 `create-service` 가 「대상 그룹에 로드밸런서가 안 붙어
있다」로 거부하기 때문이다. 규칙의 호스트 이름 `fargate.heymoa.app` 은 **DNS 레코드가 없다.**
공개로는 아무도 못 닿고, ALB DNS 에 `Host` 헤더를 실어야만 간다.

```bash
curl -k -H "Host: fargate.heymoa.app" \
  https://heymoa-alb-652813857.ap-northeast-2.elb.amazonaws.com/actuator/health
```

#### 만들면서 걸린 것 둘

| | |
|---|---|
| `Unable to assume the service linked role` | `create-cluster` 가 `AWSServiceRoleForECS` 를 만드는 중이었다. 경합이라 재시도로 끝났다 |
| `target group … does not have an associated load balancer` | 위의 다크 리스너 규칙으로 풀었다 |

#### 🔴 첫 태스크가 기동 15초에 죽었다

```
17:24:45  컨테이너 시작
17:25:01  exit 1   EssentialContainerExited
```

원인은 인프라가 아니라 **코드**였다. `application-prod.yml` 에 `spring:` 이 두 번 있었다 —
17행의 기존 블록과, Redis 설정을 파일 끝에 붙이며 새로 연 73행 블록. SnakeYAML 이
`DuplicateKeyException` 을 던진다.

**여기까지 통과한 것들이 같이 확인됐다.** 시크릿 24개 주입(`ResourceInitializationError` 가
아니었다), ARM 이미지 실행(`host_arch: aarch64`), 태스크 실행 역할의 Secrets Manager 권한.
**RDS·Valkey 접속은 아직 못 봤다** — YAML 파싱에서 죽어 거기까지 못 갔다.

수정은 heymoa-server [#188](https://github.com/team-minswon/heymoa-server/pull/188). Redis 블록을
기존 `spring:` 안으로 옮기고, **`application*.yml` 셋을 파서에 통과시키는 검사**를 같이 넣었다.

📌 **로컬도 통합 검사도 prod 프로파일을 안 켠다.** PR 템플릿의 Impact 주석이 이미
「`application-prod.yml` 은 CI·테스트가 안 봅니다」라고 적어 두고 있었다. **경고가 있었고 밟았다.**

#### 🔴 두 번째 실패 — RDS 접속 타임아웃 (리비전 3)

수정한 이미지로 다시 띄우니 **다른 데서 죽었다.** 이번엔 43초를 살았다.

```
Caused by: java.net.SocketTimeoutException: Connect timed out
  at org.postgresql.core.PGStream.createSocket
  ← flywayInitializer ← entityManagerFactory
```

원인은 **보안 그룹이다.** RDS `sg-0c8a1a612ac37eb15` 의 5432 인바운드에 이 둘만 있었다.

```
sg-0a843aea6be0446df   heymoa-app-sg   (EC2)
sg-0102d12c9b555e3a6   heymoa-ai-sg
                       ← heymoa-ecs-task-sg 가 없다
```

3단계에서 태스크 SG 를 만들 때 **Valkey `6379 ←` 는 넣고 RDS `5432 ←` 는 빠뜨렸다.** 인바운드
(ALB → 태스크)만 챙기고 나가는 쪽 목적지를 한 군데만 봤다. 위 「만드는 순서」 3단계 항목에도
Valkey 만 적혀 있다.

📌 **`Connection refused` 가 아니라 timeout 인 것이 SG 라는 신호다.** SG 가 막으면 패킷이
조용히 버려지고, 거절 응답이 안 온다.

**고침:** `sgr-0eb2f644e059e3150` — `5432 ← sg-089179d9e8038f959`. 기존 둘은 안 건드렸다.
태스크 SG 아웃바운드는 `0.0.0.0/0` 전체 열림이라 나가는 쪽은 막힌 데가 없었다.

📌 **「다 됐다고 판단하는 기준」에 RDS 가 없었다.** 「Valkey 를 실제로 눌러 본다」는 있는데
RDS 는 EC2 때부터 되던 것이라 당연하게 뒀다. **자리를 옮기면 당연하던 것이 안 당연해진다.**

#### ✅ 서킷 브레이커가 실제로 작동했다

```
18:28:29  (service heymoa-server) deployment failed: tasks failed to start.
          rolloutState = FAILED · failedTasks = 3
```

**임계 3회를 정확히 세고 멈췄다.** 그리고 예고대로 되돌아갈 `COMPLETED` 배포가 없어
**롤백이 아니라 정지**했다. 무한 재기동을 막았으므로 목적은 달성했다.

SG 를 고친 뒤 다시 밀 때는 **`--force-new-deployment` 가 맞다** — 태스크 정의가 안 바뀌고
같은 리비전을 다시 시도하는 것이기 때문이다. 이미지가 바뀔 때 쓰는 것이 아니라 **정확히
이럴 때** 쓰는 플래그다.

#### ✅ 떴다 — 기동 시간 실측 (2026-09-02 19:00)

```
18:59:52.844  Starting ApplicationKt
19:00:10.245  Flyway — 42개 검증
19:00:10.588  ✅ v42 적용
19:00:38.751  Tomcat 8080
19:00:39.273  Tomcat 8081
19:00:41.880  Started ApplicationKt in 52.124 seconds (process running for 62.263)
19:01:09      대상 그룹 healthy
```

| | |
|---|---|
| 앱 기동 | **52.1초** |
| 프로세스 전체 | **62.3초** |
| 컨테이너 시작 → healthy | **72초** |

**`healthCheckGracePeriodSeconds: 120` 은 그대로 둔다.** 48초 여유이고, 줄여서 얻는 것이 없다.
[실행 순서](../../docs/실행-순서.md) 가 이 값을 재고 정하라고 남겨 뒀던 자리다 — 쟀고, 유지가 답이다.

여기서 한꺼번에 확인된 것: RDS(Flyway 42개 검증) · Valkey TLS·AUTH(Redis 빈 생성 통과) ·
ARM(`host_arch: aarch64`) · 헬스 8081 · 시크릿 24개.

#### 🔴 「앞의 여섯은 트래픽이 안 걸린다」가 절반만 맞았다

위 「만드는 순서」 머리말이 **「만들다 말아도 EC2 가 그대로 서비스한다」**고 적어 뒀는데,
**Flyway 를 빼먹은 서술이다.**

```
19:00:10.383  Migrating schema "public" to version "42 - add heartbeat timeout end reason"
```

**어둡게 뜬 태스크가 프로덕션 DB 스키마를 실제로 바꿨다.** 트래픽은 안 받았지만 상태는 건드렸다.

이번은 컬럼 추가라 EC2 의 옛 이미지와 하위 호환이었다. **그건 운이지 구조가 아니다.**
파괴적 마이그레이션(컬럼 삭제·타입 변경)이 섞인 리비전을 어둡게 띄우면 **EC2 가 그 자리에서
깨진다.**

📌 **되돌리기의 범위를 다시 적는다.** 「리스너를 안 건드렸으니 사용자에게 안 보인다」는 맞다.
「되돌릴 것이 없다」는 **틀렸다** — DB 는 앞서간다.

#### 로그에서 Fargate 만 거르는 법

`cloud_region` 은 **Fargate 에만 붙는다.** EC2 에는 리소스 검출을 안 켰다.

```logql
{service_name="heymoa-server", cloud_region="ap-northeast-2"}
```

`aws_ecs_task_revision` 은 Structured metadata 라 셀렉터로 못 쓴다.

### ✅ 배포 워크플로 — `deploy.yml` (2026-09-02)

**전환보다 먼저 있어야 한다.** 리스너를 넘긴 뒤에 배포할 방법이 없으면 남은 수단이 롤백뿐이다.

`workflow_dispatch` 하나에 입력은 커밋 SHA 40자. 하는 일 셋.

```
① ECR 에 그 SHA 의 이미지가 있나        없으면 여기서 끊는다
② 지금 리비전을 복사해 이미지만 바꿔 등록
③ update-service → rolloutState 를 15초마다 본다
```

#### `--force-new-deployment` 를 안 쓴다

태그가 커밋 SHA 라 이미지 URI 가 매번 달라지고, 그러면 task definition 자체가 달라져
`update-service` 만으로 새 배포가 뜬다. 그 플래그는 task definition 이 **안** 바뀔 때
(같은 리비전 재시도) 쓰는 것이다 — 오늘 SG 를 고친 뒤 다시 민 것이 정확히 그 경우였다.

`:latest` + `force` 가 안티패턴인 이유는 릴리스 불변성이 깨지기 때문이다. 리비전 N 이 무슨
커밋인지 어디에도 안 남고, 롤백이 「이전 리비전 지목」이 아니라 「이전 커밋 다시 빌드」가 된다.

#### 🔴 시크릿·환경변수를 워크플로에 다시 적지 않는다

`describe-task-definition` 으로 **지금 붙어 있는 리비전을 통째로 읽어** read-only 필드만
걷어내고 `image` 만 갈아 끼운다.

```bash
jq --arg img "$new_image" '
  del(.taskDefinitionArn, .revision, .status, .requiresAttributes,
      .compatibilities, .registeredAt, .registeredBy, .deregisteredAt)
  | .containerDefinitions[0].image = $img
' current.json > next.json
```

**워크플로에 값을 적으면 콘솔에서 고친 것이 배포 때마다 조용히 되돌아간다.** 시크릿 24개와
환경변수 17개를 워크플로가 들고 있으면 그 파일이 곧 진실의 두 번째 사본이 된다.

📌 이 `jq` 가 **오늘 손으로 만든 `heymoa-server:3` 과 바이트 단위로 같은 것을 대조로 확인했다.**

#### `aws ecs wait services-stable` 을 안 쓴다

그건 실패해도 10분을 채우고 나서야 알려주는데, 서킷 브레이커가 켜져 있어 ECS 는 훨씬 일찍
`FAILED` 를 안다. **전환 창에서 10분을 모르고 서 있는 것이 열 줄짜리 폴링보다 비싸다.**
`rolloutState` 를 15초마다 보고 `FAILED` 면 즉시 죽으며 Grafana 셀렉터를 같이 찍는다.

#### 배포 역할에 ECS 권한을 더했다

`heymoa-server-deploy-role` 은 ECR push 만 있었다. 인라인 정책 `heymoa-server-ecs-deploy` 추가.

| Sid | 액션 | 대상 |
|---|---|---|
| `RegisterRevision` | `ecs:RegisterTaskDefinition`·`DescribeTaskDefinition` | `*` — **리소스 지정이 안 되는 액션이다** |
| `UpdateThisServiceOnly` | `ecs:UpdateService`·`DescribeServices` | `…:service/heymoa/heymoa-server` 하나 |
| `PassOnlyTheseTwoRolesToEcsTasks` | `iam:PassRole` | 실행 역할·태스크 역할 **둘만** + `iam:PassedToService: ecs-tasks.amazonaws.com` |

🔴 **`iam:PassRole` 이 제일 조심할 자리다.** `Resource: "*"` 로 열면 이 역할을 쥔 쪽이 계정의
아무 역할이나 태스크에 붙일 수 있어 **권한 상승 경로**가 된다. 두 개로 못 박고 조건까지 걸었다.

시뮬레이션으로 양쪽을 확인했다 — 필요한 셋은 `allowed`, 자기 자신에게 `iam:PassRole` 과
`ecs:DeleteService` 는 `implicitDeny`.

#### 되돌리기

**같은 워크플로를 직전 SHA 로 다시 돌린다.** 리비전은 쌓이기만 하고 옛 이미지는 ECR
수명주기(30개)가 지울 때까지 남는다. 롤백 절차가 배포 절차와 **같은 것**이 요점이다 —
급할 때 외울 것이 하나뿐이다.

### 7단계 — 사설 호스팅 영역은 왜 필요한가

> 🔴 **2026-09-02 정정 — 안 만든다. 이 단계가 통째로 없어진다.**
>
> 아래 관측은 참이다. **틀린 것은 그것을 새로 생기는 노출로 셈한 것이다** — 브라우저의 모든
> 트래픽이(사용자 인증 토큰 포함) **이미** Cloudflare 를 지나므로 `X-Internal-Token` 은
> **새 경계를 만드는 것이 아니라 이미 있는 경계에 합류**한다. 그리고 **ai 도 곧 ECS 로 간다** —
> 지금 만들면 그 이전 뒤에 다시 볼 구조물이 하나 는다.
>
> **남는 대가 셋**: 지연 한 홉(**안 쟀다**) · 데이터 전송료(**안 봤다**) ·
> Cloudflare 가 죽으면 `ai ↔ server` 도 끊긴다.
> **다시 볼 신호**와 전문은 [안 하는 것 A](../../docs/안-하는-것.md).

`api.heymoa.app` 은 **Cloudflare** 로 풀린다 (`104.21.91.46` · `server: cloudflare` ·
Route53 호스팅 영역 **0개**, 2026-09-01 실측). 그대로 두면 ai → server 호출이
**제3자 CDN 을 통과**하고 `/internal/**` 을 지키는 `X-Internal-Token` 이 **거기서 복호화된다**
([플랫폼 선택](../../docs/인프라와-배포/플랫폼-선택.md)).

레코드 **하나**면 VPC 안에서 그 이름이 ALB 로 직접 풀린다. **코드 변경 0 · 환경변수 문자열 변경 0** —
ACM 인증서가 `api.heymoa.app` 이라 SNI 도 그대로 통과한다.

### 8단계 — 전환은 여기 하나뿐이다

**리스너 기본 동작을 새 대상 그룹으로 바꾸는 것**이 전환의 전부다. 옛 `heymoa-app-tg` 는
**EC2 를 등록한 채 그대로 둔다** — 그래서 되돌리기가 기본 동작을 되돌리는 것 하나다.

- 🔴 **전환 직전에 옛 대상 그룹이 여전히 healthy 인지 본다.** 되돌릴 곳이 healthy 가 아니면 되돌리기가 없다
- ⚠️ `deregistration_delay` 는 **300s 그대로 둔다** — 60s 로 줄이는 것은 [APP-537](../APP-537/spec.md) 이고 [APP-535](../APP-535/spec.md) 가 먼저다
- ⚠️ 되돌리는 순간 **진행 중인 회의는 끊긴다.** 재연결이 아직 없다. 사용자가 적을 때 전환한다
- 🔴 **「EC2 배포가 막혔다」와 「되돌릴 수 없다」는 다른 말이다.** 되돌리기는 `deploy.sh` 를 다시 도는 것이 **아니라 리스너 기본 동작을 옛 대상 그룹으로 되돌리는 것**이고, **EC2 컨테이너는 그동안 계속 돌고 있다.** 막힌 것은 EC2 에 **새 코드를 올리는** 길이고, 되돌리기는 **이미 도는 것**으로 트래픽을 되보내는 길이다 (위 「`GRAFANA_CLOUD_OTLP_TOKEN`」 · [APP-533](../APP-533/spec.md))

### ai 주소 — **이 이슈 안에서는 안 바꾼다**

> 🔴 **2026-09-02 정정.** 이 절이 *"`heymoa-ai` 는 EC2 로 남아 `10.30.16.181` 이 고정"* 을
> 전제로 쓰였다. **ai 도 Fargate 로 옮기기로 했다** (PRD 참고). 그러면 그 IP 가 안 고정이고
> `server → ai` 도 이름이 필요해진다.

**이 이슈 범위 안에서는 그대로다.** ai 가 아직 EC2 에 있는 동안 `10.30.16.181` 이 유효하고,
깨지는 것은 **ai → server** 한 방향뿐이라 [APP-536](../APP-536/spec.md) 이 이름으로 바꾼다.

🔴 **ai 를 옮기는 이슈가 `server → ai` 이름을 만든다** — 내부 ALB 또는 Service Connect.
어느 쪽인지는 위 「정한 것 ⑥」에 조건이 있다. **이 이슈에서는 안 만든다.**

## ✅ 정한 것 — 2026-09-02

### ① 배포 설정 `0/100` — 한 대여도 배포 중엔 두 대다

ECS 롤링 기본값이 `minimumHealthyPercent: 100` · `maximumPercent: 200` 이다.
**`desiredCount: 1` 이어도 새 태스크를 먼저 띄우고 옛 것을 떼므로 그 사이 둘이 산다.**
그동안 ALB 가 둘에 나눠 보내므로 [APP-533](../APP-533/spec.md) 없이는 **배포마다
조용한 정지**가 난다.

```
minimumHealthyPercent: 0
maximumPercent: 100
```

겹침이 없는 대신 **수십 초 내려간다** — 지금 EC2 배포(`up -d` 로 컨테이너 교체)도
다운타임이 있으므로 **더 나빠지지 않는다.** ~~533 이 들어간 뒤 `100/200` 으로 되돌린다.~~

> 🔴 **2026-09-02 정정 — 533 만으로는 못 되돌린다.** APP-533 의 범위가 **① 노트 토픽**으로
> 좁아졌고 채팅 팬아웃은 [PRO-44](../../../PRO-44-AgentChat-기능-Redis-Streams-로-개선/prd.md)(APP-541)
> 로 갔다. 겹침이 생기면 **채팅도 같이 조용히 멈춘다.** `100/200` 으로 되돌리는 조건은
> **533 과 PRO-44 가 둘 다 들어간 뒤**다.

#### 🔴 그 「수십 초」를 실측했다 — 2026-09-02 19:26

첫 배포에서 heymoa-ai 로그에 이게 찍혔다.

```
19:26:38  실시간 discovery 실패를 격리했습니다: error_type=LiveRetryableError
          scope_name=heymoa.application.services.live_dispatch.service
```

ECS 이벤트와 나란히 놓으면 원인이 한 줄이다.

```
19:26:25  has stopped 1 running tasks            ← 옛 태스크 중지
19:26:36  deregistered / begun draining
19:26:38  ai: LiveRetryableError                 ← ★ 대상 그룹에 살아 있는 백엔드 0개
          새 태스크 기동 52초 + 헬스체크
```

**`graceful shutdown` 은 이걸 못 막는다.** `server.shutdown: graceful` 과
`timeout-per-shutdown-phase: 20s` 는 켜져 있고 제 일을 한다 — **처리 중인 요청을 끝내고**
죽는다. 그러나 19:26:38 의 폴링은 **그 뒤에 새로 도착한** 요청이었고, 보낼 곳이 없었다.
나가는 쪽 문제가 아니라 **들어올 곳이 없는** 문제다.

> 🔴 **아래 「70~90초」를 처음에 그렇게 적었는데 틀렸다. 실측은 7분 26초다.** 빠뜨린 항이
> `deregistration_delay` 였다 — 아래 「진짜 길이」.

| | |
|---|---|
| 창의 길이(처음 추정) | ~~70~90초 — 드레인 + 기동 52.1초 + 헬스체크~~ |
| **실측** | **7분 26초** (19:26:36 → 19:34:02) |
| ai 폴링 주기 | 초당 1회 (`live_dispatch`) |
| 그래서 | 배포 한 번에 **수백 줄**이 찍힌다 |

#### 🔴 진짜 길이는 `deregistration_delay` 가 정한다

`heymoa-app-fargate-tg` 의 `deregistration_delay.timeout_seconds` 가 **기본값 300** 이었다.

```
19:26:25  has stopped 1 running tasks
19:26:36  begun draining              ← 여기서 300초를 센다
19:31:3x  드레인 끝 → 태스크 실제 종료
19:33:31  새 태스크 RUNNING           ← maximumPercent 100 이라 그전엔 못 띄운다
19:34:02  healthy · HTTP 401 회복
```

**`0/100` 과 `deregistration_delay: 300` 이 곱해진다.** 겹침을 금지했으니 옛 태스크가 완전히
사라져야 새것이 뜨고, 그 「완전히 사라지는」 시간을 드레인이 정한다. 둘을 따로 보면
「수십 초」로 보이지만 같이 보면 **5분이 바닥값**이다.

**→ `60` 으로 내렸다** (2026-09-02 19:32). [APP-537](../APP-537/spec.md) 이 하려던 것을
앞당겨 가져왔다 — 2대가 되기 전에 이미 아팠다.

`0` 으로 안 내리는 이유는 진행 중인 요청 때문이다. SSE·업로드가 끊긴 채로 남는다.
Spring 의 `timeout-per-shutdown-phase: 20s` 보다는 넉넉해야 한다.

📌 **`0/100` 을 고른 판단 자체는 그대로다.** 다만 대가를 「수십 초」로 적어 둔 것이
**실제의 6분의 1** 이었다. 값 하나를 안 본 탓이고, 그 값은 target group 쪽에 있어
배포 설정만 보면 안 보인다.

📌 **버그가 아니라 청구서다.** ai 가 「격리했습니다」라고 적는 것은 이 실패를 예상하고
재시도로 삼켰다는 뜻이다. 회의 중이었다면 실시간 분석이 그만큼 늦어질 뿐 죽지는 않는다.

📌 **`graceful shutdown` 을 더 길게 잡아도 소용없다.** 고치는 길은 `100/200` 하나뿐이고,
그 조건이 위의 「533 과 PRO-44 가 둘 다」다. **APP-541 은 2대의 선행일 뿐 아니라
배포 무중단의 선행이기도 하다** — 같은 문제의 두 얼굴이다.

### ② 크기 — server·ai 둘 다 **1 vCPU / 4 GiB**

| | 지금 | 후 |
|---|---|---|
| server | `t4g.small` (2 vCPU / **2 GiB**) | 1 vCPU / **4 GiB** |
| ai | `t4g.micro` (2 vCPU / **1 GiB**) | 1 vCPU / **4 GiB** |

**메모리가 진짜 이유다.** ai 는 1 GiB 에서 469 MB 를 스왑하고 있어 4 GiB 면 스왑이
사라진다. ⚠️ **Fargate 엔 스왑이 없어 넘으면 죽는다** — 그래서 위로 간다. 메모리는
GB 당 월 $2.99 라 싸다.

> 🔴 **2026-09-02 정정 — 「vCPU 가 2 → 1 로 준다」가 틀렸다.**
>
> `t4g` 는 버스터블이라 **기준선만 지속 가능**하다: `t4g.small` 0.4 · `t4g.micro` 0.2.
> **1 vCPU 는 각각 2.5배·5배다.** 줄어드는 것은 순간 버스트 천장 하나뿐이다.

**14일 CloudWatch 실측** (2026-09-02):

| | 평균 CPU | 최대 | 크레딧 잔고 | 초과 사용 |
|---|---|---|---|---|
| `heymoa-app` | **0.80%** | 93.99% | **575.98 / 576 (만땅)** | **0** |
| `heymoa-ai` | **0.75%** | 44.18% | **288 / 288 (만땅)** | **0** |

**크레딧이 상한에 붙은 채 14일 내내 안 움직였다.** 기준선조차 거의 안 쓴다는 뜻이고,
`CPUSurplusCreditBalance` 가 0 이라 **빌린 적도 없다.**

⚠️ 최대 93.99% 는 2 vCPU 기준이라 약 1.88 vCPU 순간이었다. 1 vCPU 면 그 작업이 **2배
오래 걸린다** — 정체는 **박스에서 도는 Gradle 빌드**(APP-532 로 떠났다)이거나 FLAC 합본
인코딩이고, 둘 다 배경 작업이라 2배 느려도 된다.

📌 **0.5 vCPU 도 지속 능력이 지금보다 크다**(0.4 → 0.5). 태스크당 월 $39.13 → $25.54.
⚠️ **Spring 기동 시간을 안 쟀다** — 0.5 에서 느려지면 `healthCheckGracePeriodSeconds` 에
걸려 뜨고 죽기를 반복할 수 있다. **1 로 시작해서 재고 내린다.**

### ③ `logConfiguration` — **안 켠다** (나중에)

배포마다 새 리비전을 등록하므로 나중에 다섯 줄 얹으면 된다. 비용이 거의 0이다.

🔴 **대가는 시점이다. 로그는 소급이 안 된다.**

| | 어디서 보나 |
|---|---|
| 앱이 뜬 뒤 | ✅ Grafana Cloud (OTel javaagent 가 이미지에 구워져 있다) |
| `CannotPullContainerError` · OOM kill | ✅ ECS 태스크 중지 사유 |
| 🔴 **기동 실패** (시크릿 누락·DB 자격증명) | ❌ **여기가 구멍이다** |

기동 중에 죽으면 `BatchLogRecordProcessor` 가 배치를 못 내보내고 프로세스가 사라진다.
**첫 Fargate 배포에서 가장 흔한 실패 모양이다.**

**→ 첫 실행 전에 같은 이미지·같은 env 로 로컬에서 한 번 띄워 보는 것으로 대신한다.**

> 🔴 2026-09-02 정정 — **위 표의 「기동 실패는 안 보인다」가 틀렸다.** 첫 태스크가 YAML 오류로
> 죽었고, 그 스택트레이스가 **Grafana 에 그대로 왔다.** 로컬 재현도 필요 없었다.
>
> 이유는 「기동 중」이 곧 「강제 종료」가 아니기 때문이다. Spring 이 `Application run failed` 를
> **Logback 으로** 남기고 JVM 이 **정상 종료 경로**를 타므로, OTel SDK 의 shutdown hook 이
> 배치를 마지막에 밀어낸다. `BatchLogRecordProcessor` 가 못 내보내는 건 그 경로를 못 탈 때다.
>
> **그래서 여전히 안 보이는 것은 좁아졌다** — SIGKILL, JVM 크래시, `exec format error` 처럼
> agent 초기화 **전에** 죽는 경우, 그리고 로깅 프레임워크를 안 거친 raw stdout. 앞의 둘은
> ECS 태스크 중지 사유가 대신 말해 준다.
>
> **결정은 안 바뀐다.** `awslogs` 는 여전히 안 켠다 — 구멍이 예상보다 작다는 것이 확인됐다.

### ⑦ 배포 컨트롤러는 `ECS` 롤링 — CodeDeploy 를 안 쓴다 (2026-09-02)

ECS 배포 컨트롤러는 셋이다 — `ECS`(기본), `CODE_DEPLOY`(블루/그린 전용), `EXTERNAL`.

**신규에 CodeDeploy 를 고를 이유가 없어졌다.** 2025-07-17 에 `ECS` 컨트롤러의 네이티브
블루/그린이 GA 됐고(`deploymentConfiguration.strategy: BLUE_GREEN` · bake time · 라이프사이클
훅), 2025-10-30 에 linear·canary 가 붙어 트래픽 전환 기능이 같아졌다. AWS 문서의 CodeDeploy
페이지 자체가 네이티브 권고로 바뀌었다.

**오히려 CodeDeploy 로 가면 잃는다.**

| | `ECS` | `CODE_DEPLOY` |
|---|---|---|
| 서킷 브레이커 · 알람 롤백 | ✅ | ❌ |
| Service Connect | ✅ | ❌ |
| 훅 타임아웃 | 24시간 | 1시간 |
| 필요한 것 | 대상 그룹 1(롤링) | CodeDeploy 앱·배포 그룹·AppSpec·IAM 역할·대상 그룹 2 |

남은 CodeDeploy 의 자리는 여러 서비스·리전·계정을 한 릴리스로 묶는 오케스트레이션뿐이다.
**1인 1서비스에 해당이 없다.**

전략은 **서비스 속성이지 파이프라인 속성이 아니다.** 나중에 블루/그린이 필요하면 대상 그룹
하나와 리스너 규칙만 더하고 `strategy` 를 바꾼다 — **배포 워크플로는 한 줄도 안 바뀐다.**

### ⑧ 서킷 브레이커를 켠다 (2026-09-02)

```
deploymentCircuitBreaker = { enable: true, rollback: true }
```

새 배포가 기동에 실패하면 직전 `COMPLETED` 배포로 되돌린다. 실패를 세는 방식은 두 단계다 —
① 태스크가 `RUNNING` 에 못 닿으면 +1, ② `RUNNING` 이 생긴 뒤로는 ALB·Cloud Map·컨테이너
헬스체크 실패가 +1. 임계값은 기본 `desiredCount × 50%` 이되 **최소가 3** 이라, `desiredCount: 1`
인 지금은 **3번 죽으면 `FAILED`** 다.

🔴 **첫 실패는 롤백이 아니라 정지다.** 이 서비스에는 아직 `COMPLETED` 인 배포가 없고, 문서가
「`COMPLETED` 를 못 찾으면 새 태스크를 안 띄우고 배포가 멈춘다」고 못박는다. **그래도 낫다** —
지금은 죽은 컨테이너를 무한히 다시 띄우고 그 초가 전부 Fargate 요금이다.

**요금은 없다.** 서비스 기능이고 리소스를 안 쓴다. 오히려 실패 루프를 3번에서 끊어 아낀다.

⚠️ **롤링 전용이다.** 블루/그린으로 가면 서킷 브레이커가 아니라 bake time·알람·훅이 그 일을
한다. 블루/그린이 더 안전한 건 옛 세트가 살아 있어 **되돌릴 것이 없기** 때문이고, 그 이득이
실제로 커지는 건 [APP-537](../APP-537/spec.md) 로 2대가 된 뒤다.

### ④ 전환 순서 — 트래픽이 2대보다 **먼저**다

```
① Fargate 1대씩 세운다 (트래픽 0)
② 확인
③ 리스너를 새 대상 그룹으로       ← EC2 → Fargate. 여기가 전환
④ EC2 끈다
──────── 여기서 멈춰도 값이 있다 ────────
⑤ APP-533 Pub/Sub (노트 토픽)
⑤-2 PRO-44 / APP-541 채팅 스트림     ← 2026-09-02 에 늘었다
⑥ desiredCount 2
```

🔴 **③ 전에 `pro-43` 이 `dev` 에 있어야 한다.** 재연결([APP-535](../APP-535/spec.md) +
재개 재시도)이 프로덕션에 없으면 전환할 때 열려 있던 녹음이 그냥 죽는다.

### ⑤ 소켓은 Service Connect 와 무관하다

| 소켓 | 경로 |
|---|---|
| 브라우저 → server (STOMP) | 브라우저 → Cloudflare → **ALB** → 태스크 |
| server → Soniox (`wss://`) | 태스크 → **인터넷** |
| server ↔ ai | HTTP + SSE. **WebSocket 이 없다** |

**Service Connect 는 ECS 서비스끼리만 다룬다.** 소켓 걱정은 ALB 쪽이고, `idle_timeout`
기본 60초를 STOMP 하트비트 10초와 SSE 하트비트가 갱신한다 — **지금 EC2 도 같은 ALB 라
이미 검증돼 있다.**

⚠️ 진짜 위험은 타임아웃이 아니라 **드레이닝**이다. 8단계에서 옛 대상이 드레인되면 열려
있던 WebSocket 이 끊긴다. `stopTimeout` 상한이 120초라 30분 녹음을 못 지킨다.

### ⑥ `server → ai` 전송은 **ai 를 옮길 때 정한다**

리서치 결론은 **내부 ALB** 였고, 1번 근거가 「ai 가 EC2 라 Service Connect 네임스페이스에
못 낀다」였다. **ai 도 ECS 로 가면 그 근거가 사라진다.**

남는 근거는 SSE 다 — SC 의 `perRequestTimeout` 기본 15초가 **응답 완료까지의 절대 시각**
이라 하트비트로 못 늘리고, `0` 으로 끄면 그 서비스의 모든 요청이 무제한이 된다.

🔴 **그런데 [PRO-44](../../../PRO-44-AgentChat-기능-Redis-Streams-로-개선/prd.md) 가 그
긴 SSE 를 없앤다** — 명령/이벤트를 가르면 `server → ai` 가 즉시 반환이 된다.

| 시점 | `server → ai` |
|---|---|
| 지금 (ai EC2) | 사설 IP. **SC 불가** |
| ai → ECS, PRO-44 **전** | SC 가능하나 15초를 서비스 전체로 꺼야 함 |
| ai → ECS, PRO-44 **후** | ✅ **SC 가 깔끔해진다** |

~~✅ 지금 만드는 **사설 호스팅 영역(`ai → server`)은 어느 쪽이든 안 버려진다.**~~

> 🔴 **2026-09-02 정정.** 사설 호스팅 영역을 **안 만든다**(위 「7단계」). 그래서 이 표의 결론은
> `server → ai` 하나에만 걸린다 — `ai → server` 는 Cloudflare 를 경유하는 채로 둔다.

> 🔴 **2026-09-29 정정 ([APP-754](https://linear.app/minswon/issue/APP-754)).** 위 「15초 상한은
> `server → ai` 에만 걸린다」는 틀렸다. server 서비스가 `heymoa-server:8080` 을 publish 하면서
> ALB 대상 포트 8080 이 Service Connect Envoy(ingress)를 지나게 됐고, **ALB → server 로 들어오는
> 모든 요청에도 요청 15초 상한이 걸렸다.** 채팅 SSE 가 스트림을 연 지 16초에 끊기고, 느린 일반
> API 가 15초에 504 로 끊겼다. server 서비스에 `timeout.perRequestTimeoutSeconds: 1800` 을 넣었다 —
> 값·이유·곁효과는 [클라우드 아키텍처 「요청 상한」](../../../../architecture/cloud-architecture/README.md).

## 무엇을 포기했나

**로그 보존.** `logConfiguration` 을 안 붙이면 컨테이너 stdout 이 버려지고, 파일 사본과
`docker logs` 가 태스크와 함께 사라져 **OTLP 하나만 남는다.**

> 🔴 2026-09-02 정정 — 뒤에 이어 붙어 있던 「그러면 컨테이너는 떴는데 애플리케이션이 죽는
> 구간이 안 보인다」는 **실측으로 틀렸다.** 그 구간이 바로 보였다. 근거는 위 ③ 의 정정.

📌 **`logConfiguration`(awslogs) 다섯 줄만 떼어 살릴지는 열린 결정이다.** CloudWatch 를
통째로 하는 것과는 다른 크기다 ([안 하는 것 B](../../docs/안-하는-것.md)).

**되돌림 창을 EC2 유지 비용으로 산다.** 9단계를 30일 미루는 동안 EC2 한 대가 놀며 켜져 있다.
**요율은 안 봤다** — Pricing API 가 조직 SCP 로 막혀 있어 금액은 미확인이다.

## 범위 밖

- 2대로 늘리는 것 · `dereg` 60s · RDS Multi-AZ — [APP-537](../APP-537/spec.md)
- ai 의 `SERVER_BASE_URL` 교체 — [APP-536](../APP-536/spec.md) (**8단계 전에 같이 나간다** — 묶는 것은 ~~7단계~~ **문자열 계약**이다)
- 알람 · CloudWatch 통합 — 📌 [안 하는 것](../../docs/안-하는-것.md)
- IaC — task definition 이 생기므로 **거기서부터 코드로 남는다.** 이번엔 콘솔·CLI 다
- 9단계(옛 EC2 삭제) — 목록만 적어 두고 30일 뒤에 한다

## 어떻게 실패하나

| | |
|---|---|
| `assignPublicIp` 누락 | `CannotPullContainerError` |
| 대상 그룹을 `instance` 로 만든다 | awsvpc 태스크를 못 받는다. **4단계에서 안 잡으면 6단계에서 막힌다** |
| 헬스 체크 포트를 8080 으로 둔다 | 헬스가 안 붙어 롤아웃이 영원히 안 끝난다. 관리 포트는 **8081** |
| 시크릿 권한을 하나만 준다 | 태스크가 뜨고 나서 **Valkey 인증에서 죽는다** ([APP-527](../APP-527/spec.md)) |
| `-Xmx` 미지정 | 컨테이너 메모리에서 파생되는 값이 4 GiB 기준으로 잡혀 힙이 과하게 커진다 |
| `stopTimeout` 기본값 | 배포마다 최대 30초 × 세션 수의 **소리**를 잃는다 (전사는 안 잃는다) |
| ~~사설 호스팅 영역 없이 [APP-536](../APP-536/spec.md) 만 나간다~~ | ~~`X-Internal-Token` 이 **Cloudflare 에서 복호화되어 지나간다**~~ |
| 세 주소 문자열이 어긋난다 | **분석 요청이 전량 400** |
| 옛 EC2 를 먼저 지운다 | 8단계를 되돌릴 곳이 없다 |
| 옛 valkey-sg 규칙을 3단계에서 지운다 | 되돌린 EC2 가 Valkey 에 못 붙는다 |

> 🔴 **2026-09-02 정정 — 위 표의 「사설 호스팅 영역 없이 536 만 나간다」는 실패 모양이 아니다.**
> 그것이 **정한 모양**이다(위 「7단계」). 복호화 자체는 여전히 일어나지만, 브라우저 트래픽이
> 이미 같은 경계를 지나므로 **새로 노출되는 것이 아니다.**

## 다 됐다고 판단하는 기준

**「healthy」는 기준이 아니다.** 대상 그룹이 초록인데 앱이 반만 사는 경우가 이 이전의 사고 지점이다.

1. **태스크가 떠 있고 죽지 않는다** — 서비스 이벤트와 stopped task reason 을 본다. 이미지 pull 실패와
   시크릿 해석 실패는 여기 남는다 (CloudWatch 없이도 보인다, [관측](../../docs/관측.md))
2. **ALB DNS 로 직접** `curl https://api.heymoa.app/actuator/health` → `UP`
3. ~~**VPC 안에서 이름이 어디로 푸는가** — `heymoa-ai` 에서 SSM 으로 `dig api.heymoa.app`.
   **Cloudflare IP(`104.21.*`·`172.67.*`)가 나오면 7단계가 안 먹은 것이다**~~
   🔴 **2026-09-02 뒤집혔다 — Cloudflare IP 가 나오는 것이 정상이다.** 대신 `heymoa-ai` 에서
   SSM 으로 `curl -o /dev/null -w '%{http_code}' https://api.heymoa.app/actuator/health` →
   **`200`**. VPC 밖으로 나갔다 오는 그 경로가 실제로 뚫리는지를 본다 — 4번이 그 위에 얹힌다
4. **한 바퀴를 돈다** — 녹음 → 자막이 화면에 흐른다 → 정지 → 분석이 끝난다 → 채팅 답이 흐른다.
   분석이 끝나는 것이 **ai → server 콜백 200** 의 증거다
5. **Valkey 를 실제로 눌러 본다** — 시크릿 권한은 태스크가 뜬 뒤에 드러난다. 인증 실패 로그가 없어야 한다
6. **연결 수를 잰다** — `SHOW max_connections;` · `SELECT count(*) FROM pg_stat_activity;`.
   **`db.t4g.micro` 의 `max_connections` 를 잰 적이 없다** — 여기서 잰다 ([실행 순서](../../docs/실행-순서.md))
7. **되돌아간다** — `update-service --task-definition <이전 revision>` 으로 이전 이미지가 실제로 뜬다
8. **8단계를 되돌려 본다** — 리스너를 `heymoa-app-tg` 로 되돌렸을 때 EC2 가 트래픽을 받는다.
   ⚠️ 이것을 **전환 당일에** 확인한다. 나중에 필요할 때 처음 해 보는 일이 되면 안 된다

---

## 시크릿 전달을 여기서 바꾼다 — 2026-09-01 검토

**지금은 셸을 지나 컨테이너 env 로 들어간다.** 앱은 Secrets Manager 를 **직접 안 부른다**
(`src/main` 에 `secretsmanager` 참조 0건, `spring-cloud-aws` 의존 없음).

```
deploy.sh  →  GetSecretValue ×2  →  export ×24  →  compose ${VAR}  →  컨테이너 env
```

### 실측 — 컨테이너 env 에 평문으로 있다

SSM 으로 박스에서 확인했다 (2026-09-01, **값은 안 읽고 개수만 셌다**).

```
docker inspect heymoa-app --format '{{range .Config.Env}}{{println .}}{{end}}' \
  | grep -c -E '^DB_PASSWORD=|^ACCESS_TOKEN_SECRET=|^INTERNAL_API_TOKEN='
→ 3        (전체 env 43개 중)
```

**`ssm:SendCommand` 권한이 있는 사람은 누구나 읽는다.** 이 프로젝트에서 실제로 그 경로로
RDS 에 붙은 적이 있다 — 가정이 아니라 해 본 일이다.

### Fargate 로 가면 거의 공짜로 고쳐진다

task definition 이 `environment` 대신 `secrets` 를 쓴다.

```json
"secrets": [
  { "name": "DB_PASSWORD",
    "valueFrom": "arn:aws:secretsmanager:…:secret:rds!db-…:password::" },
  { "name": "ACCESS_TOKEN_SECRET",
    "valueFrom": "arn:aws:secretsmanager:…:secret:heymoa/server/prod:ACCESS_TOKEN_SECRET::" }
]
```

> 🔴 **2026-09-01 정정 — 앞 판이 `secrets` 의 공을 잘못 돌렸다.**
> `docker inspect` 로 못 보는 것은 **Fargate 라서**지 `secrets` 라서가 아니다. 호스트가
> 없으니 `environment` 로 둬도 못 본다. **`secrets` 가 실제로 막는 것은 다른 구멍이다.**

| | 값이 평문으로 남는 곳 | 그걸 보려면 |
|---|---|---|
| 지금 (EC2 + env) | 컨테이너 env | 박스에 SSM 셸 |
| 🔴 Fargate + `environment` | **task definition** | `ecs:DescribeTaskDefinition` |
| ✅ Fargate + `secrets` | 아무 데도 (ARN 만) | Secrets Manager 읽기 권한 |

**가운데 줄이 지금보다 나쁘다.** `DescribeTaskDefinition` 은 읽기 권한이라 셸 접근보다
훨씬 넓게 주는 권한이고, 콘솔에서 태스크 정의를 열면 그냥 보인다. **그래서 `secrets` 는
개선이 아니라 회귀를 막는 쪽이다** — Fargate 로 옮기면서 `environment` 를 그대로 들고 가면
노출이 오히려 넓어진다.

| | 지금 (EC2) | Fargate `secrets` |
|---|---|---|
| 값이 지나는 곳 | 셸 → compose → env | **ECS 에이전트가 컨테이너 밖에서 주입** |
| `deploy.sh` | 시크릿 스물넷을 export | **그 코드가 통째로 사라진다** |
| 컨테이너 안에서는 | env | **여전히 env** — 앱은 차이를 모른다 |

⚠️ **자동이 아니다.** task definition 에 `secrets` 배열을 직접 쓰고 실행 역할에 권한을
붙여야 한다. 「거의 0」이라고 한 것은 **task definition 을 어차피 쓰기 때문**이지 ECS 가
알아서 해준다는 뜻이 아니다.

🔴 **실행 역할에 `secretsmanager:GetSecretValue` 가 있어야 한다.** 이것이 3-1 의
ECR pull 과 **같은 함정**이다 — `AmazonECSTaskExecutionRolePolicy` 는 ECR·로그만 덮고
**Secrets Manager 는 안 덮는다.** 시크릿 두 개의 ARN 으로 좁힌 인라인 정책을 따로 붙인다.

✅ KMS 는 추가로 안 걸린다 — `heymoa/server/prod` 의 `KmsKeyId` 가 `null` 이라 AWS 관리형
키(`aws/secretsmanager`)를 쓴다. 고객 관리 키였으면 `kms:Decrypt` 도 필요했다.

### ⚠️ 이걸로도 안 풀리는 것 — 회전

`secrets` 도 **태스크가 뜰 때 한 번** 주입한다. 도는 중에 값이 바뀌면 모른다.

🔴 **그리고 `deploy.sh` 의 주석이 지금 거짓이다.**

```
# RDS 마스터 자격증명은 7일마다 회전한다. 앱 시크릿에 복사해두면 회전 즉시 낡으므로
# 매 배포에 관리형 Secret에서 직접 읽는다.
```

**회전이 꺼져 있다** (2026-09-01 실측: `RotationEnabled: false`, 마지막 회전
2026-08-02). `AutomaticallyAfterDays: 7` 규칙은 있지만 안 돈다. 한 달째 같은 값이다.

그래서 지금은 **문제가 안 나는데, 켜는 순간 난다** — 배포 때 구운 비밀번호가 3일 뒤
낡고, 살아 있는 커넥션 풀은 버티는데 **새 커넥션만 실패해서** 증상이 천천히 이상하게 온다.

📌 **회전을 켤지는 이 이슈가 정하지 않는다.** 켠다면 태스크를 회전에 맞춰 다시 띄우는
장치가 같이 필요하고, 그건 별건이다. **다만 주석이 거짓인 것은 지금 고친다.**

### 리서치 — Spring 에서 Secrets Manager 를 쓰는 길 넷 (2026-09-01)

**지금은 앱이 Secrets Manager 를 아예 모른다.** 셸이 읽어서 env 로 넣어 준다. 바꾸는 길이
넷인데 **푸는 문제가 서로 다르다.**

| | 무엇을 푸나 | 회전을 푸나 | 비용 |
|---|---|---|---|
| **A. ECS `secrets` valueFrom** | env 노출 · `deploy.sh` 스물넷 | ❌ 태스크 기동 시 1회 | **거의 0** — 이 이슈에서 어차피 task definition 을 쓴다 |
| B. Spring Cloud AWS 프로퍼티 소스 | 위와 같음 | ❌ 기동 시 1회 | 의존 하나 + 기동 시 네트워크 호출 |
| **C. AWS Advanced JDBC Wrapper** | **DB 자격증명만** | ✅ **제대로** | 드라이버 교체 |
| D. RDS IAM 인증 | DB 비밀번호를 **없앤다** | ✅ (토큰이 15분) | C + DB 쪽 `rds_iam` 부여 |

#### 🔴 B 를 안 고른다 — A 와 같은 것을 풀면서 더 비싸다

`spring.config.import=aws-secretsmanager:heymoa/server/prod` 한 줄이면 JSON 키가 그대로
프로퍼티가 된다. 깔끔해 보이지만 **A 와 푸는 문제가 같다** — 둘 다 「기동 시 1회 주입」이다.

그런데 B 만 더 무는 것이 셋이다.

- 의존이 하나 는다 (`spring-cloud-aws-starter-secrets-manager`, Boot 3.5 와 맞는 3.x 계열.
  ⚠️ **정확한 버전 조합은 안 봤다**)
- **기동 경로에 네트워크 호출이 생긴다.** Secrets Manager 가 느리면 기동이 느려진다
- 🔴 **Fargate 에서 권한 주체가 갈린다** — A 는 **실행 역할**이 태스크 밖에서 받아 주입하고,
  B 는 **태스크 역할**로 앱이 직접 받는다. 둘을 헷갈리면 3-1 과 같은 함정을 한 번 더 밟는다

A 를 쓰면 **애플리케이션 코드가 한 줄도 안 바뀐다.** `${DB_PASSWORD}` 를 읽는 자리가 그대로다.

#### C 는 회전을 켤 때만 — 그리고 그때는 이것뿐이다

`awsSecretsManager2` 플러그인이 자격증명을 캐시하고 **stale-while-revalidate** 로 갱신한다.
핵심은 뒷부분이다: **캐시된 값으로 로그인이 실패하면 동기로 다시 받아 재시도한다.**

```
secretsManagerSecretId          rds!db-…
secretsManagerRegion            ap-northeast-2
secretsManagerExpirationTimeSec (최소 300)
```

**A·B 로는 이게 안 된다.** 둘 다 기동 시 주입이라, 도는 중에 회전하면 **새 커넥션만
실패해서** 증상이 천천히 이상하게 온다.

⚠️ **Aurora 전용이 아니다** — 일반 RDS PostgreSQL 에서도 쓴다. 다만 드라이버를 래퍼로
바꾸는 일이라 **이 이슈 범위 밖**이다.

#### 그래서 이 이슈가 하는 것 / 안 하는 것

| | |
|---|---|
| ✅ **A 를 쓴다** | task definition 이 `environment` 대신 `secrets`. 실행 역할에 `GetSecretValue` |
| ❌ B | A 와 겹치고 더 비싸다 |
| 📌 C·D | **회전을 켤 때** 별건으로. 지금은 회전이 꺼져 있어 살 것이 없다 |

**순서가 이렇게 되는 이유:** 지금 진짜로 깨져 있는 것은 회전이 아니라 `deploy.sh` 주석이
거짓인 것 하나다. 회전을 켜기로 정하면 그때 C 가 필요하고, **A 를 먼저 해 둬도 C 가
버려지지 않는다** — A 는 전달 경로이고 C 는 DB 자격증명 하나의 갱신이라 층이 다르다.
