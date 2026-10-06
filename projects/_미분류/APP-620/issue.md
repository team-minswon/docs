# server 배포 때 Service Connect 가 기동 전 태스크로 트래픽을 보내 heymoa-ai 실시간 discovery 가 실패합니다

> Linear APP-620 · Done · infra, heymoa-server, Bug · 생성 2026-09-14 · 완료 2026-09-14
> 프로젝트: 없음
> 연결: [APP-620] discovery 일시 실패는 WARNING 으로 남깁니다 — https://github.com/team-minswon/heymoa-ai/pull/160

## 현상

server 를 롤링 배포할 때마다 heymoa-ai 에 `실시간 discovery 실패를 격리했습니다: error_type=LiveRetryableError` ERROR 가 터집니다(`live_client.py:181`, server 호출 실패). 2026-09-14 12:36 UTC 배포에서 10건, 같은 날 01:42 UTC 배포에서 158건. 배포 사이에는 0건입니다.

브라우저 경로(ALB → 8080)는 영향이 없습니다. ALB 타깃 그룹 헬스체크와 `healthCheckGracePeriodSeconds=120` 이 기동 중 태스크를 가립니다.

## 원인

`heymoa-server` 태스크 정의에 **컨테이너** `healthCheck` **가 없습니다** (`heymoa-server:9` 실측 `healthCheck: null`). Service Connect 는 태스크가 RUNNING 이 되는 즉시 엔드포인트로 올리고, 컨테이너 헬스체크가 없으니 JVM 이 뜨는 30초 동안(컨테이너 start 12:37:05 → Flyway 12:37:14 → ai 오류 12:37:09\~12:37:35) heymoa-ai 의 live-dispatch tick 이 그 태스크로 가서 연결이 거부됩니다. 옛 태스크가 멈출 때(12:40:42) 한 건 더 납니다 — 드레인 중 요청.

ai 쪽은 `_discover` 가 격리하고 다음 tick 에 회복하므로 데이터 유실은 없습니다. 다만 ERROR 레벨이라 배포마다 경보 소음이 됩니다.

## 무엇을 바꾸나

1. **heymoa-server 태스크 정의에 컨테이너 healthCheck 추가** — `CMD-SHELL curl -f http://localhost:8081/actuator/health/readiness || exit 1`, interval 10s, startPeriod 60s, retries 3. `deploy.yml` 이 현재 리비전을 복사해 이미지만 바꾸므로 한 번 넣으면 유지됩니다. Service Connect 는 HEALTHY 인 태스크에만 보내고, ECS 도 새 태스크가 HEALTHY 가 된 뒤에야 옛 태스크를 내립니다. (이미지에 curl 이 있는지 `deploy/app/Dockerfile` 확인 필요.)
2. **heymoa-ai** — `LiveRetryableError` 격리 로그를 ERROR 에서 WARN 으로. 격리되고 재시도되는 실패입니다.

## 안 하는 것

* 배포 전략 변경(blue/green). 롤링은 맞게 돌고 있습니다.
* 옛 태스크 드레인 시 1건은 Spring graceful shutdown(20s) 이 새 요청을 거부하는 정상 동작입니다.

## 다 됐다고 판단하는 기준

* 배포 한 번에 heymoa-ai `LiveRetryableError` 가 0\~1건.
* `aws ecs describe-tasks` 의 `healthStatus` 가 컨테이너 헬스체크에서 오고, 새 태스크가 HEALTHY 되기 전에는 Service Connect 트래픽이 가지 않음.

## 근거

Loki `{service_name="heymoa-ai"} |= "LiveRetryableError"` 24h, ECS `describe-task-definition heymoa-server:9`, `describe-services heymoa-server`, 태스크 createdAt/startedAt. [APP-599](https://linear.app/minswon/issue/APP-599/리프레시-회전-응답이-문서에-닿지-않으면-다음-갱신에서-말없이-로그아웃됩니다) 배포 중 발견.
