# APP-552 — ai 를 Fargate 한 대로 옮기고 server 가 Service Connect 이름으로 부른다

저장소 `heymoa-ai` · 브랜치 `feat/app-552/ecs-fargate` (base `dev`) · [PRO-43 prd](../../prd.md) · [APP-534](../APP-534/spec.md)(server 를 옮긴 틀)
인프라 변경은 AWS 콘솔이 아니라 CLI 로 했고 무엇을 만들었는지는 §3 이 정본이다.

---

## 0. 한 줄

ai 를 EC2 `t4g.micro` 한 대(SSM 손 배포, 스왑 중)에서 ECS Fargate 한 대로 옮긴다. server 는 사설 IP 시크릿 대신
**ECS Service Connect** 이름 `heymoa-ai:8000` 으로 부른다. 코드는 `dev` 그대로 — 인프라 이전과 PRO-44 배포를 섞지 않는다.

## 1. 실측 (2026-09-03, 읽기 전용)

| | 값 |
|---|---|
| ECS 클러스터 `heymoa` | 서비스 `heymoa-server` 하나. Service Connect 기본값 없음, Cloud Map 네임스페이스 없음 |
| server 서비스 | FARGATE · 공용 서브넷 둘(`subnet-0b7a79a21fbaf14df` 2a, `subnet-0677c2d75152dc14a` 2b) · 공용 IP · SG `heymoa-ecs-task-sg`(`sg-089179d9e8038f959`) · ALB 타깃 8080 · 서킷 브레이커 롤백 |
| server 태스크 정의 `heymoa-server:4` | ARM64 · 1 vCPU · 4 GiB · 실행 롤 `heymoa-ecs-execution-role` · 태스크 롤 `heymoa-ecs-task-role` · `logConfiguration` 없음 · `stopTimeout 30` |
| server → ai | 시크릿 `heymoa/server/prod` 의 `ANALYSIS_AI_BASE_URL = http://10.30.16.181:8000` |
| ai | EC2 `i-08691b15dcf1359d5` `t4g.micro`, SG `heymoa-ai-sg`(8000 from task SG), 공용 서브넷 2b. compose 가 `APP_SECRET_ID`·`RDS_SECRET_ID`·`DATABASE_URL_TEMPLATE`·`SERVER_BASE_URL=https://api.heymoa.app`·OTel 환경을 든다. `deploy.sh` 가 시크릿의 `GRAFANA_CLOUD_OTLP_TOKEN` 을 `OTEL_EXPORTER_OTLP_HEADERS` 로 넘긴다 |
| SG 인바운드 | Valkey 6379 ← task SG 만. RDS 5432 ← ai-sg, task SG |
| 실행 롤 시크릿 | `heymoa/server/prod-*` · `heymoa/valkey/auth-*` · `rds!db-…-*` |
| 태스크 롤 | S3 `heymoa-audio` · SES 뿐. secretsmanager 없음 |
| GitHub OIDC | `heymoa-ai-deploy-role`(SSM SendCommand 만) · `heymoa-server-deploy-role`(ECR push + ECS 배포) |
| ai 이미지 | `infra/Dockerfile`, `uv` 베이스, `opentelemetry-instrument uvicorn … --port 8000`, `/health` |

## 2. 정한 것

| | 결정 | 왜 |
|---|---|---|
| 이름 풀이 | **Service Connect**. 네임스페이스 `heymoa`(Cloud Map HTTP), ai 가 `heymoa-ai:8000` | 내부 ALB 는 과하다. server 와 같은 클러스터라 SC 가 제일 작다 |
| SG | ai 태스크도 **`heymoa-ecs-task-sg`** 그대로 + 자기 참조 8000 인바운드 | Valkey·RDS 가 이 SG 를 이미 허용한다. 새 SG 를 만들면 둘에 규칙을 또 더해야 한다 |
| 서브넷·IP | server 와 같이 공용 서브넷 · 공용 IP | NAT 가 없다. OpenRouter·Grafana·Langfuse 로 나가야 한다 |
| 크기 | 1 vCPU · 4 GiB · ARM64 | prd 의 「위로 가는 이전」. server 와 같은 판 |
| 시크릿 | ai 는 지금처럼 **기동 때 스스로** `heymoa/ai/prod`·`rds!db` 를 읽는다(태스크 롤 `heymoa-ai-task-role` 신설). ECS 주입은 **프로세스 시작 전에 필요한 둘**만 — `OTEL_EXPORTER_OTLP_HEADERS`(시크릿에 키 추가) · `VALKEY_PASSWORD`(`heymoa/valkey/auth` 통째) | `opentelemetry-instrument` 가 시작 시점에 헤더를 읽는다. 나머지는 코드가 이미 읽는다 |
| 로그 | `awslogs` → `/ecs/heymoa-ai`, 14일 | server 는 안 켰지만(APP-534 ③) 첫 기동 실패를 볼 자리가 없다. 비용이 없다. 파일 로그(`LOG_DIR`)는 Fargate 에 자리가 없어 뺀다 |
| `stopTimeout` | 120 | 드레인 상한. PRO-44 의 전제 |
| 마이그레이션·프롬프트 등록 | 서비스 갱신 전후에 **run-task** 로 (`alembic upgrade head` · `python -m scripts.register_prompts`) | 컨테이너 CMD 에 안 넣는다(둘이 동시에 돌면 밟는다). deploy.sh 가 하던 순서 그대로 |
| 배포 트리거 | ~~`dev` push 에 CD 가 배포까지~~ → **server 와 같게** `image.yml` 이 이미지만 자동으로 올리고 `deploy.yml` 을 사람이 SHA 로 누른다 (2026-09-03 사용자 지시로 바꿈) | 자동 배포는 사람 게이트가 없다. 되돌리기도 같은 칸 |
| EC2 | 전환 확인 뒤 **정지**. 종료는 사람이 | 되돌릴 자리 |

## 3. 만든 것 (AWS)

| 무엇 | 값 |
|---|---|
| ECR | `heymoa-ai`, IMMUTABLE, 수명주기 = server 것 복사 |
| 로그 그룹 | `/ecs/heymoa-ai`, 14일 |
| SG 규칙 | `heymoa-ecs-task-sg` 인바운드 tcp 8000 ← `heymoa-ecs-task-sg` |
| IAM | `heymoa-ai-task-role`(secretsmanager:GetSecretValue on `heymoa/ai/prod-*`·`rds!db-*`·`heymoa/valkey/auth-*`) · `heymoa-ecs-execution-role` 인라인에 `heymoa/ai/prod-*` 추가 · `heymoa-ai-deploy-role` 인라인 둘(`heymoa-ai-ecr-push` · `heymoa-ai-ecs-deploy`: RegisterTaskDefinition, UpdateService on `heymoa/heymoa-ai`, RunTask on `heymoa-ai:*`, PassRole 둘) |
| 시크릿 | `heymoa/ai/prod` 에 `OTEL_EXPORTER_OTLP_HEADERS` 키 추가(`Authorization=Basic ` + 기존 토큰). 기존 키는 그대로 |
| Cloud Map | HTTP 네임스페이스 `heymoa`. 클러스터 `heymoa` 의 Service Connect 기본 네임스페이스 |
| 태스크 정의 | `heymoa-ai` — §4 |
| 서비스 | `heymoa-ai` 1 태스크, Service Connect 서버(포트 이름 `ai`, 검색 이름 `heymoa-ai`, 별칭 8000) |
| server 서비스 | Service Connect 클라이언트 켬. `ANALYSIS_AI_BASE_URL = http://heymoa-ai:8000` |

## 4. 태스크 정의 (정본은 `heymoa-ai/deploy/ecs/task-definition.json`)

```
family heymoa-ai · FARGATE · awsvpc · ARM64 · cpu 1024 · memory 4096
executionRole heymoa-ecs-execution-role · taskRole heymoa-ai-task-role
container heymoa-ai: image {ECR}/heymoa-ai:{sha} · port 8000 (name "ai") · stopTimeout 120
  environment: APP_ENV=prod · AWS_REGION · APP_SECRET_ID=heymoa/ai/prod · RDS_SECRET_ID · DATABASE_URL_TEMPLATE
               SERVER_BASE_URL=https://api.heymoa.app · LANGFUSE_ENVIRONMENT=production · LOG_LEVEL=INFO
               VALKEY_URL=rediss://master.heymoa-valkey.d1trbd.apn2.cache.amazonaws.com:6379/0
               OTEL_* (compose.yml 과 같은 값들)
  secrets:     OTEL_EXPORTER_OTLP_HEADERS ← heymoa/ai/prod:OTEL_EXPORTER_OTLP_HEADERS
               VALKEY_PASSWORD ← heymoa/valkey/auth (통째)
  healthCheck: python urllib GET http://127.0.0.1:8000/health, 30s/5s/3, start 20s
  logConfiguration: awslogs /ecs/heymoa-ai, prefix ecs
```

## 5. 순서

1. §3 의 만드는 것 (되돌릴 수 있는 것부터)
2. `dev` 이미지를 ARM64 로 구워 ECR 에 (첫 번은 로컬 buildx, 그 뒤는 CD)
3. 태스크 정의 등록 → 마이그레이션 run-task(같은 스키마라 no-op 이어야 한다) → 서비스 생성 → 태스크 HEALTHY 확인 (`/ecs/heymoa-ai` 로그)
4. server 서비스에 Service Connect 켜기 + 시크릿 `ANALYSIS_AI_BASE_URL` 교체 → server 새 배포 → server 가 새 ai 를 부르는지 ai 로그로 확인
5. EC2 정지 → 확인 뒤 **종료** (2026-09-03 종료했다. `heymoa-ai-sg` · RDS SG 의 그 규칙 · `heymoa-ai-ec2-role` 과 인스턴스 프로파일 · `heymoa-ai-deploy-role` 의 SSM 정책도 지웠다)
6. ai 저장소 PR: `deploy/ecs/task-definition.json` · `image.yml`(ECR 빌드) · `deploy.yml`(run-task 마이그레이션 → update-service → run-task 프롬프트, 사람이 SHA 로 실행) · `deploy/README.md`. EC2 파일 셋은 지웠다

## 6. 되돌리기

- ~~server 시크릿을 `http://10.30.16.181:8000` 으로 되돌리고 server 를 다시 배포, EC2 를 다시 켠다~~ — EC2 를 종료해 이 길은 없다. 되돌리기는 ai 서비스의 이전 리비전으로 `update-service`
- 만든 것들은 남겨 둬도 해가 없다

## 7. 확인

| 무엇 | 어떻게 |
|---|---|
| ai 태스크가 뜬다 | `describe-tasks` healthStatus HEALTHY, `/ecs/heymoa-ai` 에 기동 로그 |
| server 가 이름으로 부른다 | 채팅 한 턴 또는 분석 요청 뒤 ai 로그에 `/internal/v1/…` 요청. EC2 에는 안 온다 |
| Valkey 에 닿는다 | PRO-44 ai 를 올린 뒤 첫 `XADD`. 이 이슈에서는 SG·환경변수까지만 |
| 롤백 | §6 을 한 번 손으로 밟아 본다(시간이 있으면) |
