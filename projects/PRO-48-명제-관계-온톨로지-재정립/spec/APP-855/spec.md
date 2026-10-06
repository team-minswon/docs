# 부하 격리

> 회의·프로젝트 분석 일꾼을 실시간 lane·채팅과 다른 ECS 서비스로 떼고, 서비스마다 CPU로 태스크 수를 늘린다. 끝나면 무거운 분석이 같은 이벤트 루프의 실시간 회의와 채팅을 멈추지 않고, 동시 실시간 회의가 늘면 태스크가 따라 늘어난다.

- 이슈: [APP-855](https://linear.app/minswon/issue/APP-855)
- 프로젝트: [PRO-48 명제·관계 온톨로지 재정립](../../prd.md)
- 영향받는 서비스: heymoa-ai (ECS 서비스 `heymoa-ai`, 신규 `heymoa-ai-analysis`)
- 계약 변경: 없음
- 근거 계약·ADR: 없음(서버 계약을 건드리지 않는다)
- 읽은 문서: docs `origin/docs/pro-48/project-registration @ 76b111b` · heymoa-ai `dev @ 35069b18`

## 문제

### 실측

| 무엇 | 값 | 출처 |
|---|---|---|
| 운영 태스크 | 1 vCPU · 4GB, 2개 | `deploy/ecs/task-definition.json`, `aws ecs describe-services` |
| 회의 분석 한 건이 돌 때 CPU 최대 | 98%(10-03 12:55 KST), 85%(14:40) | CloudWatch `AWS/ECS CPUUtilization` |
| 평소 CPU | 2~4% | 같은 지표 7일 |
| 실시간 회의 동시 부하(5→10→20→30) | 30개에서 넘침 | 사용자 팀 측정(태스크당인지 서비스 전체인지 미확인) |

### 코드에서 확인한 사실

- 프로세스 하나(`uvicorn` 워커 없음, `infra/Dockerfile`)의 이벤트 루프에서 실시간 lane, 회의 분석 큐, 프로젝트 분석 큐, 노트 삭제 큐, 채팅이 함께 돈다(`infrastructure/container/__init__.py`).
- 각 lane은 환경 변수로 켜고 끈다: `LIVE_CONTEXT_ENABLED`, `SQS_CONSUMER_ENABLED`, `ANALYSIS_CONSUMER_ENABLED`, `PROJECT_CONSUMER_ENABLED`(`infrastructure/config/settings.py`). 운영에서는 환경 변수가 Secrets Manager보다 위다(같은 파일 `settings_customise_sources`).
- 채팅 요청은 ECS Service Connect의 `heymoa-ai` 이름으로만 들어온다(`aws ecs describe-services`의 `serviceConnectConfiguration`).
- 배포는 `workflow_dispatch`로 SHA를 받아 `task-definition.json` 하나를 `heymoa-ai` 서비스에 등록한다(`.github/workflows/deploy.yml`). ECS 서비스와 오토스케일링은 코드(IaC)로 관리하지 않는다.
- 분석 큐 일꾼은 큐마다 정책의 일꾼 수로 동시 처리가 묶여 있다(`infrastructure/workers/queue_consumer.py`의 `_workers`).
- Langfuse 4.14.1은 프로세스 전체에 샘플링 비율 하나를 받고(`sample_rate`, 환경 변수 `LANGFUSE_SAMPLE_RATE`), 우리 코드는 그 값을 넘기지 않는다(`infrastructure/observability/tracing.py`). 콜백 직렬화 비용은 재지 않았다.

## 설계

```mermaid
flowchart LR
    subgraph heymoa-ai["heymoa-ai (2~6)"]
      L[실시간 lane] & C[채팅] & D[노트 삭제 큐]
    end
    subgraph analysis["heymoa-ai-analysis (1~3)"]
      M[회의 분석 큐] & P[프로젝트 분석 큐]
    end
    S[heymoa-server] -->|Service Connect `heymoa-ai`| C
```

### 1. 분석 일꾼 배포 분리

- 같은 이미지, 같은 태스크 정의 원본(`deploy/ecs/task-definition.json`)에서 두 정의를 만든다. 분석용 정의를 파일로 따로 두지 않는다(두 벌이 어긋나지 않게).
  - `heymoa-ai-analysis`: family만 바꾸고 `ANALYSIS_CONSUMER_ENABLED=true`, `PROJECT_CONSUMER_ENABLED=true`, `LIVE_CONTEXT_ENABLED=false`, `SQS_CONSUMER_ENABLED=false`.
  - `heymoa-ai`: 분석 서비스가 있으면 `ANALYSIS_CONSUMER_ENABLED=false`, `PROJECT_CONSUMER_ENABLED=false`. 없으면 지금 그대로.
- 배포가 분석 서비스가 있는지 먼저 보고 위를 고른다. 분석 서비스가 생기기 전에 배포해도 분석이 멈추지 않는다.
- 분석 서비스는 Service Connect 클라이언트로만 붙고 `heymoa-ai` 이름을 게시하지 않는다. 그래서 채팅은 기존 서비스로만 간다.
- 변환은 셸 스크립트 하나(`deploy/ecs/`)가 맡고 `deploy.yml`과 로컬 테스트가 같은 스크립트를 쓴다.

### 2. 오토스케일링

- `heymoa-ai`: CPU 평균 목표 60%, 최소 2·최대 6. `heymoa-ai-analysis`: 같은 목표, 최소 1·최대 3(사용자 결정 10-03).
- 서비스 생성과 오토스케일링 등록은 같은 폴더의 스크립트로 둔다. 기본은 실행할 AWS 명령만 출력하고, 사람이 확인한 뒤 실행 인자로 적용한다. 운영 인프라 변경은 사람이 실행한다.

### 3. 실시간 동시 상한

- 태스크당 실시간 cycle 동시 수(`live.max_concurrency`, `application/policies/runtime.py`의 `LiveLanePolicy`)를 부하 측정의 꺾이는 지점 아래로 내린다. 넘는 회의는 다른 태스크와 늘어난 태스크가 받는다(열린 시도 하나로 회의를 나누는 지금 구조, ADR 2026-09-30).
- 꺾이는 지점이 태스크당인지 서비스 전체인지 확인하지 못해, 값은 plan이 보수적으로 정하고 배포 뒤 부하 재측정으로 고친다.

### 4. Langfuse 추적 축소

- 샘플링 비율을 서비스마다 환경 변수로 준다. `heymoa-ai`(채팅·실시간)는 일부만, `heymoa-ai-analysis`는 전부(사용자 결정 10-03: 채팅 일부, 회의 분석 전부). 실시간 lane도 같은 서비스라 같은 비율을 받는다.
- 노드 입출력 기록: 운영 크기의 채팅 state로 콜백 직렬화 시간을 먼저 잰다(plan). 턴 지연에 보일 만큼이면 `mask` 훅으로 그래프 state 입출력을 요약으로 바꾸고, 아니면 하지 않는다.

### 5. 부하 기반 수신

- 이벤트 루프 지연을 짧은 주기로 재고, 정책 문턱을 넘는 동안 분석 큐 일꾼이 새 메시지를 받지 않는다. 받은 메시지는 끝까지 처리한다.
- 루프 지연은 지표로도 남긴다. 지금 heymoa-ai는 CPU·루프 지표를 Grafana로 보내지 않는다.

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| 태스크를 2 vCPU로 키우기 | 이벤트 루프가 코어 하나만 쓴다. 무거운 분석이 같은 루프를 막는 문제는 그대로다 |
| 분석용 태스크 정의 파일을 따로 두기 | 원본이 두 벌이 되어 시크릿·환경 변수 변경이 한쪽만 들어간다 |
| 프로세스 풀로 분석을 루프 밖에서 돌리기 | 분석은 대부분 I/O(모델 호출)이고 CPU 구간이 흩어져 있어 넘길 자리가 많다. 배포 분리가 같은 격리를 코드 변경 없이 준다 |
| 분석 서비스 없이 오토스케일링만 | 늘어난 태스크도 분석과 실시간을 같은 루프에서 돌린다 |
| 부하 기반 수신을 빼기 | 일꾼 수가 이미 동시 처리를 묶어 효과가 작다. 다만 회의·프로젝트 분석이 겹칠 때의 순간 포화를 막고, 같은 장치가 루프 지연 지표를 준다(사용자: 빼지 말 것) |

## 범위 밖

- 채팅 체크포인트 messages 정리(다른 세션이 비용부터 잰다).
- RELATIONS 구조 개선(APP-856).
- 서버 쪽 변경.

## 실패와 되돌리기

- **분석이 멈추는 실패**: 분석 서비스에 도는 태스크가 없는데 기존 서비스의 분석 스위치가 꺼지면 분석이 멈춘다. 배포는 분석 서비스가 `ACTIVE`이고 도는 태스크가 1개 이상일 때만 나누고, 분석 서비스를 먼저 갱신해 안정된 뒤 기존 서비스를 바꾼다. 분석 서비스는 배포 서킷 브레이커로 기동 실패를 되돌린다(리뷰 1·3회차).
- **권한 확장 전 배포**: 배포 역할이 분석 서비스를 볼 수 없으면(권한 거부) 경고를 남기고 한 서비스로 배포한다. 그 밖의 조회 실패는 배포를 멈춘다(리뷰 2·4회차).
- **혼합 상태**: 첫 분리 배포에서 기존 서비스만 실패해 되돌아가면 두 서비스가 함께 분석 큐를 받는다. 메시지는 한 소비자에게만 가 잃지 않고 격리만 다음 배포까지 빠진다. 배포가 그 사실을 오류로 남긴다. 배포 뒤 운영 로그에서 `회의 분석 실행 시작`이 어느 서비스 로그 그룹에 나오는지로 본다.
- **채팅이 분석 서비스로 가는 실패**: 분석 서비스가 `heymoa-ai` 이름을 게시하면 생긴다. 생성 스크립트가 게시하지 않게 고정하고, 실행 전 출력으로 사람이 본다.
- **동시 상한이 너무 낮은 실패**: 회의가 다른 태스크로 넘어가 cycle이 늦어진다. 체감 지연 지표(`stage perceived`)로 보고 정책 값을 올린다.
- **기존 오토스케일 정책과 겹치는 실패**: 운영 `heymoa-ai`에는 이미 CPU 50% 목표 정책(`heymoa-ai-cpu-target-50`, 2~3대)이 있다. 생성 스크립트가 60% 정책(`cpu-60`)을 더하면 늘리기는 50%가, 줄이기는 둘 다의 동의가 정해 60%는 일하지 않는다. 적용 때 `heymoa-ai`의 `cpu-60`을 지우고 50%를 남긴다(10-03 배포 전 점검). 범위 2~6은 스크립트 값이 덮는다.
- **멈춘 일꾼이 하나 더 받는 실패**: 게이트로 쉬던 분석 일꾼이 멈춤 요청 뒤 게이트가 열리면 메시지를 하나 더 받았다. 일꾼 루프가 멈춤을 먼저 보게 고쳤다(tester).
- **되돌리기**: 분석 서비스를 0으로 줄이고 이전 SHA로 배포하면 한 서비스 구조로 돌아간다. 데이터 변경이 없다. 오토스케일링은 정책을 지우면 고정 수로 돌아간다.
- 수용한 위험: 분석 서비스 태스크 비용이 는다(사용자 결정).

## 열린 질문

- [ ] 사용자 팀 부하의 "30개"가 태스크당인지 서비스 전체인지. 배포 뒤 같은 부하를 다시 돌려 확인한다.
- [ ] 콜백 직렬화가 채팅 턴 지연에 보일 만큼인지. plan의 측정으로 정한다.

## 성공 기준

- [x] 변환 스크립트가 분석 서비스 유무에 따라 두 정의의 스위치를 기대대로 만든다(테스트).
- [x] 같은 이미지를 분석용 환경으로 띄우면 실시간 lane과 노트 삭제 큐를 띄우지 않고 분석 큐 둘만 띄운다(로컬 컨테이너 또는 조립 테스트).
- [x] 루프 지연이 문턱을 넘는 동안 분석 큐 일꾼이 새 메시지를 받지 않는다(테스트).
- [x] 생성·오토스케일링 스크립트가 기본으로 명령만 출력하고 AWS를 바꾸지 않는다(테스트).
- [x] 검사 넷과 짝 검사를 통과한다(heymoa-ai #242).
- [ ] 운영 적용 뒤: 회의 분석이 `heymoa-ai-analysis`에서만 돌고, 같은 부하 재측정에서 태스크가 늘어난다(관측, 사람이 인프라를 적용한 뒤).
