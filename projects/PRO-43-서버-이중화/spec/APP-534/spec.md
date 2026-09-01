# ECR·OIDC·ECS 를 세우고 server 를 Fargate 한 대로 옮긴다

- 이슈: [APP-534](https://linear.app/minswon/issue/APP-534) · **인프라** (라벨 `heymoa-server`)
- 프로젝트: [PRO-43 서버 이중화](../../prd.md)
- 산출물이 **코드 저장소에 안 남는다** — 콘솔·CLI. 완료 댓글에 만든 것을 적는다
- 계약 변경: 없음
- 선행: 🔴 [APP-532](../APP-532/spec.md) — 돌릴 이미지가 있어야 한다

## 무엇이 문제인가

없다. **이 이슈는 문제를 고치는 것이 아니라 자리를 옮기는 것이다.**
한 대인 채로 옮겨서, 2대로 늘릴 때 **바뀌는 변수를 하나로 줄인다.**

현재: ECS 클러스터 **0개**, NAT **0개**, 태스크 SG **없음** (2026-09-01 실측).

## 이렇게 만든다

| | 값 |
|---|---|
| 클러스터 · 서비스 | `desiredCount: 1` · ALB 대상 그룹을 태스크로 전환 |
| task definition | ARM64 · 1 vCPU / 4 GiB · **`-Xmx2g` 명시** · secrets |
| 서브넷 | **public1 · public2** — private 에 인터넷 출구가 없다 (NAT 0개) |
| 🔴 `assignPublicIp` | **`ENABLED` 를 명시한다** |
| 🔴 `stopTimeout` | **`120`** |
| 태스크 SG | 새로 만든다. `heymoa-valkey-sg` 인바운드의 소스가 된다 |
| ECR · OIDC 역할 | `heymoa-server` 저장소 · [APP-532](../APP-532/spec.md) 가 push 한다 |
| 🔴 **새 대상 그룹** | `heymoa-app-tg` 는 `TargetType: instance` 라 **Fargate(awsvpc) 에 못 쓴다.** `ip` 타입으로 새로 만든다 |
| 🔴 **사설 호스팅 영역** | `api.heymoa.app` → ALIAS → `heymoa-alb`. 안 만들면 ai 호출이 **Cloudflare 를 통과**한다 ([플랫폼 선택](../../docs/인프라와-배포/플랫폼-선택.md)) |
| 🔴 **태스크 역할 시크릿 권한** | `heymoa/server/prod-*` 와 **`heymoa/valkey/auth-*`** 둘 다. 안 넣으면 태스크가 뜨고 나서 Valkey 인증에서 죽는다 ([APP-527](../APP-527/spec.md)) |

### 🔴 `assignPublicIp: ENABLED` 를 빠뜨리면 조용히 안 뜬다

public 서브넷 **둘 다 `MapPublicIpOnLaunch: False`** 다 (실측). 이름만 public 이고 자동 할당이
꺼져 있다. 빠뜨리면 태스크가 공인 IP 없이 떠서 **ECR 이미지를 못 당기고**
`CannotPullContainerError` 로 죽는다. 서브넷 이름이 `public` 이라 원인이 눈에 안 들어온다.

### 🔴 `stopTimeout` 기본 30초가 모자랄 수 있다

`@PreDestroy flushOnShutdown()` 이 열린 세션을 **`forEach` 로 순차** 순회하며 S3 PUT 을 하고
각각이 SDK 재시도를 단다. 넘으면 SIGKILL 이고 **밀린 세션들의 소리가 사라진다**
([기동과 종료](../../docs/실시간-연결/기동과-종료.md)).

### ai 주소는 **안 바꾼다**

`heymoa-ai` 는 EC2 로 남아 `10.30.16.181` 이 고정이다. 깨지는 것은 **ai → server** 한 방향뿐이고
이미 있는 public ALB 이름으로 풀린다. **내부 ALB 를 만들지 않는다.**

## 무엇을 포기했나

**로그 보존.** `logConfiguration` 을 안 붙이면 컨테이너 stdout 이 버려지고, 파일 사본과
`docker logs` 가 태스크와 함께 사라져 **OTLP 하나만 남는다.** 그러면 「컨테이너는 떴는데
애플리케이션이 죽는」 구간이 안 보인다 — 하필 Fargate 첫 이전에서 제일 많이 밟는 자리다.

📌 **`logConfiguration`(awslogs) 다섯 줄만 떼어 살릴지는 열린 결정이다.** CloudWatch 를
통째로 하는 것과는 다른 크기다 ([안 하는 것 B](../../docs/안-하는-것.md)).

## 범위 밖

- 2대로 늘리는 것 — [APP-527](../APP-527/spec.md)
- ai 의 주소 교체 — [APP-536](../APP-536/spec.md)
- 알람 · CloudWatch — [안 하는 것](../../docs/안-하는-것.md)
- ECS resource detector(task ARN) 는 **여기서 같이 켠다** — UUID 가 재시작마다 바뀐다

## 어떻게 실패하나

| | |
|---|---|
| `assignPublicIp` 누락 | `CannotPullContainerError` |
| `-Xmx` 미지정 | 컨테이너 메모리에서 파생되는 값이 4 GiB 기준으로 잡혀 힙이 과하게 커진다 |
| `stopTimeout` 기본값 | 배포마다 최대 30초 × 세션 수의 **소리**를 잃는다 (전사는 안 잃는다) |
| [APP-536](../APP-536/spec.md) 을 같이 안 낸다 | 태스크 IP 가 안 고정이라 **ai 콜백이 깨진다** |

## 다 됐다고 판단하는 기준

- 태스크 1개로 ALB 대상이 **healthy**
- 녹음 → 전사 → 분석 → 채팅 한 바퀴가 돈다
- `update-service --force-new-deployment` 로 배포했을 때 **되돌릴 이미지가 있다**
