# 헬스 프로브 분리와 태스크 정의 이관

> 두 헬스체크가 서로 다른 질문을 하게 하고, 태스크 정의를 AWS 라이브 상태에서 저장소로 옮긴다.

- 이슈: [APP-660](https://linear.app/minswon/issue/APP-660)
- 프로젝트: 없음 (미분류)
- 영향받는 서비스: heymoa-server
- 계약 변경: 없음
- 근거 계약·ADR: 없음
- 읽은 문서: docs `origin/main @ f7cc73c`

## 문제

ECS 컨테이너 헬스체크와 ALB 타겟그룹이 **같은 포트·같은 경로·같은 주기**로 집계 엔드포인트를 본다.

| | 대상 | 실패하면 |
|---|---|---|
| ALB 타겟그룹 | `8081/actuator/health` | LB 에서 뗀다 |
| 컨테이너 healthCheck | `curl -fsS http://127.0.0.1:8081/actuator/health` | **태스크를 죽인다** |

### 의존성 장애가 재시작 폭풍이 된다

`/actuator/health` 는 집계이고, 헬스 인디케이터를 끄거나 그룹을 나눈 설정이 없어 Spring 기본대로 `db`·`redis`·`diskSpace` 가 전부 들어간다. **DB 가 흔들리면 집계가 503 이 되고 컨테이너 헬스체크가 30초 안에 태스크를 죽인다.** 두 대 모두. 재시작으로 고쳐지는 문제가 아닌데 재시작한다.

### 중복이 안전망이 아니라 단일 실패점이었다

APP-659 배포에서 실제로 터졌다. `eclipse-temurin:25-jre` 에 `curl` 이 없어 컨테이너 헬스체크 **명령 자체가** 실행되지 않았고 새 태스크 4개가 전부 걷혔다. 그때 **ALB 헬스체크는 통과하고 있었다** — 서비스 이벤트에 `registered 2 targets` 만 있고 ALB unhealthy 이벤트가 없다. ALB 는 컨테이너 **밖에서** 두드리므로 이미지 내용물과 무관하다.

### 그 명령을 추적되는 자리에서 고칠 수 없었다

`deploy.yml` 이 라이브 리비전을 복사해 이미지 태그만 갈아 끼운다. **태스크 정의의 유일본이 AWS 라이브 상태다.** 그래서 APP-659 의 수정이 헬스체크가 아니라 `Dockerfile` 쪽으로 갔다 — git 에 있는 것이 그쪽뿐이었다.

기존 `deploy.yml` 주석이 그 선택을 이렇게 적어 뒀다.

> 시크릿·환경변수·크기·역할을 여기서 다시 적지 않는 것이 중요합니다 — 적으면 콘솔에서 고친 값이 배포 때마다 조용히 되돌아갑니다.

**의도된 결정이었고, 이 spec 은 그것을 뒤집는다.**

## 설계

### 두 검사가 서로 다른 질문을 한다

| 층 | 묻는 것 | 보는 것 | 실패하면 |
|---|---|---|---|
| ALB 타겟그룹 | 트래픽을 받을 수 있나 | `/actuator/health/readiness` | LB 에서 뗀다 |
| 컨테이너 healthCheck | 되살릴 수 없게 망가졌나 | `/actuator/health/liveness` | 죽이고 다시 띄운다 |

`management.endpoint.health.probes.enabled` 는 **이미 켜져 있다.** 두 경로가 이미 존재하는데 아무도 쓰지 않던 것이다.

**`liveness` 는 손대지 않는다.** 기본 구성원이 `livenessState` 하나뿐이라 의존성이 안 들어간다 — 그게 원하는 성질이고, 검사가 그것을 확인했다.

**`readiness` 는 명시한다.** 기본이 `readinessState` 하나라 DB 가 죽어도 UP 이고, 그러면 못 쓰는 인스턴스가 트래픽을 계속 받는다. 구성원은 `application.yml` 이 정본이다.

### 태스크 정의를 저장소로 옮긴다

`deploy/ecs/taskdef.json` 이 정본이 되고 `deploy.yml` 이 이미지 태그만 갈아 끼워 등록한다. 가르는 기준은 **무엇과 짝인가**다 — healthCheck 경로는 앱의 actuator 설정과, 포트는 `server.port`·`management.server.port` 와, env·secret 이름은 앱이 읽는 프로퍼티 키와, 이미지 태그는 앱의 커밋과 짝이다. 넷 다 앱에 묶여 있다.

인프라 저장소는 없다 — 레지스트리에 `heymoa-infra` 가 선언돼 있었지만 삭제된 지 오래다(별건으로 레지스트리에서 뺐다).

**시크릿은 값이 아니라 ARN 이라 커밋해도 비밀이 아니다.** 24개 전부 `arn:aws:secretsmanager` 로 시작하는 것을 확인했고, environment 17개는 포트·호스트명·OTel 설정뿐이다.

### 배포할 커밋을 체크아웃한다

`deploy.yml` 이 레포를 **체크아웃하지 않고 있었다.** AWS CLI 만 썼기 때문이다. `ref` 는 `github.ref` 가 아니라 `inputs.sha` 를 쓴다 — 그래야 이미지와 태스크 정의가 같은 커밋이다. 되돌리기에서 특히 중요하다.

### 드리프트는 알리기만 한다

라이브가 커밋본과 다르면 `::notice::` 를 찍고 **덮는다. 막지 않는다.**

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| 컨테이너 헬스체크를 없애고 ALB 에만 맡긴다 | ALB 가 못 하는 것이 하나 있다 — **프로세스가 데드락에 빠진 것을 죽이는 일.** ALB 는 트래픽만 뗀다 |
| 드리프트를 게이트로 둔다 | 셋 다 틀렸다. ① 왕복이 항등이 아니다 — AWS 가 기본값을 채워 돌려줘서(`mountPoints`·`volumesFrom`·`systemControls` 가 빈 배열로 붙는다) 제외 목록을 영원히 관리해야 하고 AWS 가 필드를 더할 때마다 가짜 실패가 난다 ② 장애 중 콘솔 편집이 있으면 **복구 배포가 거부된다** ③ 파일이 정본이면 덮는 것이 올바른 동작이다 |
| 태스크 정의를 Terraform 으로 | 인프라 저장소가 없다. 있었더라도 이미지 태그가 매 배포마다 바뀌어 **배포마다 `terraform apply`** 가 된다 |
| `curl` 을 빼고 `bash` 의 `/dev/tcp` 로 | 포트 열림만 보거나 HTTP 를 손으로 짜야 한다. `curl` 은 이미 이미지에 있다(APP-659) |
| 라이브 복사를 유지한다 | 그 대가가 **태스크 정의에 이력이 없는 것**이고, APP-659 에서 그 대가를 실제로 치렀다 |

## 범위 밖

- `diskSpace`·`ssl` 을 readiness 에 넣을지. 지금 문제는 DB·Redis 다
- 컨테이너 헬스체크의 주기·재시도 조정
- heymoa-ai 의 같은 구조 — 이 이슈는 server 만 본다

## 실패와 되돌리기

### 감지

`HealthProbeGroupTest` 가 네 성질을 단언한다 — 멀쩡할 때 둘 다 UP, DB 가 죽으면 liveness 만 UP, Redis 도 마찬가지. `liveness` 에 의존성이 들어가거나 `readiness` 에서 빠지면 빨개진다. `probes.enabled` 가 꺼져 그룹 자체가 사라지는 것도 잡는다.

배포 자체는 롤아웃 상태와 `runningCount` 로 본다. APP-659 의 교훈대로 **`rolloutState == COMPLETED` 이고 `failedTasks == 0`** 을 판정 기준으로 쓴다.

### 되돌리기

| | |
|---|---|
| `application.yml` | 커밋 되돌리고 재배포. 데이터 영향 없음 |
| `taskdef.json`·`deploy.yml` | 되돌리면 라이브 복사 방식으로 돌아간다. **다만 그 시점 라이브 리비전이 새 healthCheck 를 들고 있으므로**, 되돌리려면 리비전도 옛 것으로 지정해야 한다 |

### 수용한 위험

- **콘솔 편집이 다음 배포에서 덮인다.** 이것이 의도다. 기존 주석이 반대 결정을 적어 뒀으므로 이 spec 이 그것을 대체한다
- **`deploy/` 는 어떤 도구도 안 본다**(AGENTS.md 명시). 이 변경의 검증은 배포 한 번이다 — 그래서 로컬에서 워크플로의 jq 파이프라인을 실제 라이브 정의로 돌려 보고 읽기전용 필드 0개와 차이 한 곳을 확인했다

## 열린 질문

- [ ] ALB 타겟그룹의 `HealthCheckPath` 변경은 **AWS 콘솔·CLI 작업이고 git 밖이다.** 인프라 저장소가 없어 추적할 자리가 없다. 이 구멍은 이 이슈가 안 닫는다
- [ ] DB 를 실제로 끊고 태스크가 안 죽는지는 **운영에서 못 한다.** dev 환경이 없고 랩은 구성이 다르다. 검사가 프로브 구성을 단언하는 것까지가 이번 범위다

## 성공 기준

- [ ] `HealthProbeGroupTest` 네 건이 통과한다
- [ ] `./gradlew spotlessCheck build` 통과
- [ ] `deploy/ecs/taskdef.json` 이 저장소에 있고 `deploy.yml` 이 그것을 렌더해서 등록한다
- [ ] 배포 뒤 `rolloutState == COMPLETED`, `failedTasks == 0`, `runningCount` 가 목표치
- [ ] 배포 뒤 컨테이너 헬스체크가 `/actuator/health/liveness` 를, ALB 가 `/actuator/health/readiness` 를 본다
- [ ] 배포 뒤 5xx 와 ERROR 로그가 배포 전 수준을 넘지 않는다
