# ai DB 프롬프트 버전과 배포 등록 경로

> 이 설계가 끝나면 heymoa-ai가 모델을 부를 때 쓰는 프롬프트를 자기 DB에서 읽는다. 운영 활성 버전은 배포 태스크만 바꾸고, lab은 내부 경로로 후보를 올린 뒤 실행마다 그 버전을 지정해 돌린다.

- 이슈: [APP-1082](https://linear.app/minswon/issue/APP-1082) — 부모 없음
- 프로젝트: [PRO-59 lab 벤치마크와 프롬프트 API](../../prd.md)
- 영향받는 서비스: heymoa-ai · heymoa-lab
- 계약 변경: `contracts/specs/openapi3-ai.yml` 에 `GET /internal/v1/prompts` · `POST /internal/v1/prompts` 추가(호환)
- 근거 계약·ADR: `contracts/specs/openapi3-ai.yml`(owner heymoa-ai, 구현 → 계약) · [ADR-0014](../../../../adr/0014-prompts-in-langfuse.md) · [ADR-0017](../../../../adr/0017-direct-otlp-push.md)
- 읽은 문서: docs `origin/main @ 051780d`

## 문제

- 운영 ai는 `LANGFUSE_ENABLED=false` 로 돈다. `build_prompts`(`heymoa.infrastructure.container.adapters`)가 이때 `StaticPrompts` 를 골라 `prompts.yml` 본문이 곧 프롬프트다.
- 배포의 `Register prompts` 단계(`.github/workflows/deploy.yml`)는 `scripts.register_prompts` 를 서비스 교체 **뒤에** 돌린다. 이 스크립트는 Langfuse 전용이라 운영에서는 아무것도 하지 않고 `0` 으로 끝난다. 배포에서 프롬프트를 등록하는 단계가 이름만 남아 있다.
- 프롬프트 후보를 올려 그 버전으로 실행할 자리가 없다. 후보를 시험하려면 yml을 고쳐 배포하거나 브랜치에서 돌려야 한다.
- `PromptSource.resolve(name)` 에는 실행 문맥이 없다. 같은 프로세스 안에서 한 실행만 다른 프롬프트로 돌릴 수 없다.
- ai 내부 경로에는 수신 인증이 없다. 망 안에서만 닿는다는 사실에 기댄다. 운영 프롬프트를 바꾸는 HTTP 경로를 열면 망 안의 호출자 누구나 운영 프롬프트를 바꿀 수 있게 된다.

## 설계

### 누가 무엇을 하나

| 주체 | 할 수 있는 것 | 수단 |
|---|---|---|
| 배포 파이프라인 | 운영 버전 등록·활성화 | 일회성 ECS 태스크 `scripts.activate_prompts --commit <배포 SHA>`. 마이그레이션 바로 뒤, 서비스 교체 앞에 돈다 |
| heymoa-lab | 후보 등록, 실행마다 버전 지정 | `POST /internal/v1/prompts`. lab ai에서만 열린다 |
| 누구나(망 안) | 이름별 활성 버전·본문·버전 이력 조회 | `GET /internal/v1/prompts`. 운영에서도 열린다 |
| ai 실행 | 프롬프트 읽기 | `DbPrompts`(`PromptSource` 구현) |

**활성화는 HTTP 경로로 열지 않는다.** 운영 활성화는 배포 태스크가 유스케이스를 직접 부르고, lab은 실행마다 버전을 지정하므로 활성 버전을 바꿀 필요가 없다. 그래서 "운영 활성 버전은 배포만 바꾼다"는 조건은 인증이 아니라 **활성화 경로가 없다는 사실**로 지켜진다.

```mermaid
flowchart LR
    MIG["마이그레이션"] --> ACT["활성화 태스크<br/>yml 전체 등록·활성화"]
    ACT -->|"성공"| ROLL["서비스 교체"]
    ACT -->|"exit ≠ 0"| STOP["배포 중단<br/>서비스 그대로"]
    LAB["heymoa-lab"] -->|"POST /internal/v1/prompts<br/>(lab만 열림)"| DB[("ai DB<br/>프롬프트 버전·활성 이력")]
    ACT --> DB
    DB --> DBP["DbPrompts"]
    YML["prompts.yml"] -->|"활성 없음 · DB 못 읽음"| DBP
    DBP --> CALL["모델 호출"]
```

### 저장

- 버전은 (이름, 본문 해시)로 식별한다. 해시 표기는 지금 trace에 쓰는 `ResolvedPrompt.version` 과 같다(UTF-8 본문의 sha256). 같은 이름에 같은 본문을 다시 등록하면 새 행을 만들지 않고 기존 버전을 돌려준다.
- 버전 행은 이름, 본문, 해시, 출처(`yml`·`lab`), 등록 시각을 갖는다. 행은 바꾸지 않는다.
- 활성화 이력은 덧붙이기만 한다. 한 줄에 이름, 버전, 배포 커밋, 시각을 남긴다. 활성화는 배포만 하므로 출처 칸을 두지 않고 배포 커밋을 필수로 둔다. 이름별 활성 버전은 그 이름의 마지막 활성화 줄이다.
- 마이그레이션은 테이블 추가만 한다. 기존 테이블을 바꾸지 않는다.

### 활성화 태스크

- `scripts.activate_prompts` 는 `prompts.yml` 의 모든 이름을 등록하고 활성화한다. 본문이 같으면 버전도, 활성 대상도 바뀌지 않는다. 이미 활성인 버전이면 이력 줄을 더하지 않는다. 그래서 같은 yml로 다시 배포해도 아무것도 늘지 않고, 결과적으로 "yml이 바뀐 이름만" 새 버전이 된다.
- 등록과 활성화는 한 트랜잭션이다. 중간에 실패하면 하나도 바뀌지 않는다. 문장 수는 이름 수와 상관없이 셋(버전 일괄 등록, 지금 활성 조회, 바뀐 이름의 이력 일괄 추가)이다.
- 배포 단계는 체크아웃한 커밋에 `scripts/activate_prompts.py` 가 있을 때만 돈다. 이 이슈 이전 커밋으로 되돌리면 단계를 건너뛰고, 그 코드는 프롬프트를 yml에서 바로 읽는다.
- 배포 커밋은 `run_once.sh … --commit ${{ inputs.sha }}` 인자로 받는다. 태스크 정의와 환경 변수는 건드리지 않는다.
- yml에서 빠진 이름은 그대로 둔다. 코드가 그 이름을 부르지 않으므로 활성 행이 남아도 해가 없다.
- 등록이나 활성화가 하나라도 실패하면 0이 아닌 코드로 끝낸다. `deploy.yml` 의 `Register prompts` 단계를 이 태스크로 바꾸고 `Run migrations` 바로 뒤로 옮긴다. 실패하면 `Update the services` 에 닿지 않는다.
- 배포의 `Register prompts` 단계는 지운다. 옛 `scripts.register_prompts` 파일은 남겨 둔다. Langfuse와 함께 [APP-1083](https://linear.app/minswon/issue/APP-1083)이 지운다.

### 읽기 — `DbPrompts`

- `build_prompts` 가 `StaticPrompts`·`LangfusePrompts` 대신 `DbPrompts` 를 고른다. yml 본문(`Policies.prompt_fallbacks`)을 대체 값으로 받는다. **DB 원천을 끄는 설정 스위치는 두지 않는다**(검토한 다른 안 참고).
- 이름별 활성 버전은 처음 성공한 조회를 프로세스가 끝날 때까지 캐시한다. 운영 활성 버전은 서비스 교체 전에만 바뀌므로, 새 태스크는 처음부터 이번 커밋의 버전을 읽는다. 읽기 실패와 "활성 없음"은 캐시하지 않고 다음 호출에서 다시 읽는다. 동시에 들어온 첫 호출들은 진행 중인 조회 하나를 함께 기다리고, 실패도 같이 받는다. 그 조회는 성공·실패·취소 어느 쪽이든 끝나면 지운다.
- yml 대체 경고는 이름마다 사유가 바뀔 때만 남기고, DB나 지정 버전으로 돌아오면 접기를 푼다. 호출 수는 메트릭(`heymoa.prompt.resolve`, `source` 라벨)이 센다.
- 활성 버전이 없거나 DB를 못 읽으면 yml 본문으로 돈다. 이때 프롬프트 원천 메트릭(원천 DB·yml)을 올리고 경고 로그를 남긴다. 메트릭과 경보 경로는 PRO-59 `docs/observability.md` 의 "yml로 돌았나" 행을 따른다.
- 모델 호출 span과 메트릭에 붙는 버전은 지금처럼 `ResolvedPrompt.version` 이다. 본문이 yml이든 DB든 실제로 쓴 본문의 해시라서, Grafana에서 버전을 맞대 볼 수 있다.

### 실행별 버전 지정

- 실행 하나가 `{이름: 버전}` 맵을 `ContextVar` 에 넣으면 `DbPrompts.resolve` 가 그것부터 본다. 맵에 없는 이름은 활성 버전을 쓴다. 관례는 `heymoa.application.dto.turn_lease` 의 `ContextVar` 와 같다. `resolve` 를 부르는 기존 호출 자리의 시그니처는 바꾸지 않는다.
- asyncio 태스크마다 문맥이 복사되므로, 지정한 실행과 지정하지 않은 실행은 서로의 프롬프트를 바꾸지 않는다. 지정 버전은 캐시하지 않고 호출마다 읽는다. lab 실행에서만 쓰는 경로라 상한 있는 캐시를 따로 둘 이유가 없다.
- **지정한 버전을 찾지 못하면 yml로 대체하지 않고 실패한다.** 대체하면 lab이 후보를 돌렸다고 믿는 보고서가 실제로는 운영 프롬프트로 나온다. 맵에 값을 넣는 쪽(배치 실행)은 [APP-1084](https://linear.app/minswon/issue/APP-1084)가 만든다. 이 이슈는 맵을 읽는 쪽과 테스트만 갖는다.

### 내부 경로

| 경로 | 하는 일 | 운영 | lab |
|---|---|---|---|
| `GET /internal/v1/prompts` | 이름마다 활성 버전과 그 본문, 버전 이력(버전·출처·등록 시각), 활성화 이력(버전·배포 커밋·시각). 세 표를 읽기 전용 SERIALIZABLE 한 트랜잭션에서 읽어 한 시점의 모습을 준다 | 열림 | 열림 |
| `POST /internal/v1/prompts` | 이름과 본문을 받아 후보 버전을 등록한다. 같은 본문이면 기존 버전과 "새로 안 만듦"을 돌려준다. 활성 버전은 바꾸지 않는다 | **없음** | 열림 |

- 프롬프트 이름에 `/` 가 들어간다(`prompts.yml` 의 키). 그래서 이름을 경로 매개변수로 받지 않고 본문으로 받는다.
- `POST` 는 lab 경로 스위치가 열린 프로세스에만 라우터에 붙는다. **스위치의 기본값은 닫힘이다.** [APP-1084](https://linear.app/minswon/issue/APP-1084)의 배치 실행 경로도 같은 스위치를 쓴다. 스위치 이름과 위치는 설정 코드가 정한다.
- 수신 인증은 붙이지 않는다. 운영에는 시크릿으로 막을 쓰기 경로가 없고, 조회는 기존 내부 경로와 같은 기준을 따른다.
- 응답 봉투와 오류 표현은 `openapi3-ai.yml` 의 기존 내부 경로를 따른다. 필드 이름은 구현과 함께 `openapi3-ai.yml` 에 수기로 올린다. 이 레포가 그 파일의 owner이고 원칙은 "구현 → 계약"이다. 이슈 본문의 "미러를 구현보다 먼저"는 구현 PR 안에서 계약 PR을 함께 연다는 뜻으로 읽는다.
- PRO-59 `docs/contract.md` 의 "프롬프트 활성화" 행(lab·배포 → ai 경로)은 이 설계에서 경로 없는 배포 태스크로 바뀐다. 마감할 때 그 문서를 고친다.

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| 배포가 HTTP로 등록·활성화 경로를 부른다 | GitHub runner는 VPC 밖이라 ai 내부 경로에 닿지 않는다. 배스천이나 중계 태스크가 또 필요하다. 마이그레이션이 이미 `run_once.sh` 일회성 태스크로 돌므로 같은 길을 쓴다 |
| 활성화를 HTTP 경로로 연다(`POST …/prompt-activations`) | 운영에서 쓰는 주체는 배포 태스크뿐이고 lab은 실행별 지정으로 충분하다. 열면 "운영은 배포만"을 막을 수단이 스위치 하나로 줄어든다 |
| 경로를 등록·활성화·조회 셋으로 나눈다 | 활성화 경로가 빠지면 자원 하나에 메서드 둘로 충분하다 |
| `/prompts/{name}` 처럼 이름을 경로에 둔다 | 이름에 `/` 가 들어가 경로 매개변수에 `/` 를 허용해야 한다. 계약과 라우팅이 함께 지저분해진다 |
| DB 원천을 끄는 설정 스위치를 둔다 | 활성 없음·DB 실패면 이미 yml로 돈다. 스위치가 막아 줄 장애가 없고, 두 경로를 모두 테스트해야 한다. 되돌리기는 이전 태스크 정의로 한다 |
| 모델 호출마다 DB를 읽는다 | `prompts.resolve` 를 부르는 자리가 실시간·회의 뒤·채팅에 걸쳐 여럿이다. 호출마다 DB 왕복이 생긴다. 운영 활성 버전은 프로세스가 도는 동안 바뀌지 않는다 |
| TTL 캐시 | lab 활성화를 재시작 없이 보이게 하려는 것인데, 활성화 경로를 열지 않으므로 이유가 없다. 정책 값 하나가 늘 뿐이다 |
| 실행마다 `PromptSource` 를 새로 만들어 주입한다 | 그래프가 컨테이너에서 한 번 조립된다. 실행마다 그래프를 다시 만들어야 한다 |
| `resolve(name, run)` 처럼 인자를 늘린다 | 호출 자리와 그 위 경로를 전부 고쳐야 한다. 문맥으로 흐르는 값이라 `ContextVar` 가 맞다 |
| 버전 식별자로 이름별 순번(1, 2, 3…)을 쓴다 | lab DB와 운영 DB에서 같은 본문에 다른 번호가 붙어 서로 맞대 볼 수 없다. trace의 `ResolvedPrompt.version` 과도 달라진다 |
| `scripts.register_prompts` 를 DB용으로 고쳐 쓴다 | Langfuse 코드 제거가 이 이슈로 당겨져 rollout.md의 1·2단계 분리가 깨진다 |
| ai 수신 경로에 `INTERNAL_API_TOKEN` 검사를 붙인다 | 운영에는 막을 쓰기 경로가 없다. lab이 그 값을 받을 공급 경로가 확인되지 않았다. 전 경로에 붙이면 server가 헤더를 실어야 해서 두 레포짜리 일이 된다 |
| Grafana에서 프롬프트 조회·변경, 실행 계측 대시보드 | 망 안 에이전트(Private Data Source Connect), 폼 플러그인, 수신 인증이 함께 있어야 동작한다. 최소 구현에서 뺐다. 범위 밖 참고 |

## 범위 밖

- **Langfuse 코드·패키지·drift 대조 제거, Grafana 프롬프트 버전 라벨 패널**: [APP-1083](https://linear.app/minswon/issue/APP-1083). 이 이슈가 운영에서 한 번 이상 안정된 뒤에 한다
- **배치 실행이 `{이름: 버전}` 맵을 넣는 경로와 lab 경로 스위치를 쓰는 배치 경로**: [APP-1084](https://linear.app/minswon/issue/APP-1084)
- **배치 실행 계측(점수·토큰·비용·소요)의 누적과 보고서 링크**: [APP-1084](https://linear.app/minswon/issue/APP-1084)·[APP-1085](https://linear.app/minswon/issue/APP-1085). lab ai DB의 실행 결과에 남긴다
- **Grafana에서 프롬프트 변경, 계측 대시보드, 보고서 임베드**: 하지 않는다. 다시 꺼내려면 Grafana Cloud에서 망 안으로 닿는 길(PDC)을 먼저 확인한다. 그때 ai 수신 인증을 server와 함께 정한다
- **lab에서 활성 버전 바꾸기**: 실행별 지정으로 대신한다
- **yml에서 빠진 이름의 비활성화, Langfuse 옛 버전 이력 이관**: 하지 않는다. 정본은 이미 `prompts.yml` 이다
- **ADR-0009·0014 superseded 표시와 대체 ADR**: PRO-59 `docs/architecture.md` 체크리스트의 정본 갱신이다. 이 spec 브랜치에서 하지 않는다

## 실패와 되돌리기

| 실패 | 감지 | 영향 | 복구 |
|---|---|---|---|
| 활성화 태스크 실패(DB 접속, 마이그레이션 누락 등) | `run_once.sh` 가 태스크 exit code를 그대로 돌려준다. 배포 워크플로 단계가 실패한다 | 서비스 교체 전에 멈추므로 운영은 이전 태스크 정의로 계속 돈다 | 원인을 고쳐 같은 SHA로 다시 배포한다 |
| 운영 중 DB를 못 읽음 | 프롬프트 원천 메트릭에서 yml 비율이 0이 아니게 되고, 경고 로그가 heymoa error logs 경보 경로로 간다 | 이번 커밋의 yml로 돈다. 활성 버전도 같은 yml에서 왔으므로 본문은 같다 | DB 연결부터 본다. 서비스는 멈추지 않는다 |
| 활성 버전과 배포 커밋 yml이 다름 | 배포 뒤 `GET /internal/v1/prompts` 의 해시를 배포 커밋 yml의 해시와 맞댄다 | 운영이 다른 본문으로 돈다 | 이전 커밋 yml로 다시 배포한다. 운영에서 손으로 활성화하지 않는다 |
| 지정 버전이 없음 | 해당 실행이 실패로 끝난다 | 그 실행만 멈춘다. 다른 실행과 활성 버전은 그대로다 | lab이 등록 결과를 확인하고 다시 요청한다 |
| lab 경로 스위치가 운영에서 열림 | 운영 ai 라우터에 `POST /internal/v1/prompts` 가 보인다 | 망 안 호출자가 운영 DB에 후보를 쌓을 수 있다. 활성 버전은 바뀌지 않는다 | 기본값이 닫힘이라 열려면 설정을 넣어야 한다. 운영 태스크 정의에서 그 설정을 뺀다 |

- **코드 되돌리기**: 옛 SHA로 다시 배포한다. 이 이슈 이후 커밋이면 그 배포가 옛 yml을 다시 활성화하고, 이전 커밋이면 활성화 단계를 건너뛰고 yml로 돈다.
- **서킷 브레이커가 이전 리비전으로 되돌린 경우**: 활성 버전은 새 커밋 것으로 남아 옛 코드가 새 지시를 받는다. 배포 워크플로가 실패로 끝나므로 사람이 다시 배포한다. 활성화를 교체 뒤로 미룰 수 없는 까닭은 태스크가 처음 읽은 활성 버전을 끝까지 쓰기 때문이다. 사용자가 받아들인 위험이다.
- **DB 무응답**: 엔진에 연결 시한이 없어 DB가 패킷을 버리면 프롬프트 조회도 다른 DB 호출처럼 매달린다. DB 층 전체의 결정이라 이번 범위에서 걸지 않았다. 그때는 채팅·실시간 lane·분석도 같은 연결에서 먼저 멈춘다.
- **마이그레이션을 사이에 둔 SHA 되돌리기**: 옛 이미지의 `alembic upgrade head` 가 모르는 revision이라 실패한다. 이 이슈 전부터 모든 마이그레이션 배포에 있던 성질이다.
- **데이터**: 버전·이력 테이블은 추가뿐이다. 남겨 둬도 이전 버전이 읽지 않으므로 못 되돌리는 지점은 없다.
- **수용한 위험**: ai 수신 인증이 없어서 운영 조회 경로(프롬프트 본문 포함)는 망 안의 누구나 읽을 수 있다. 본문은 프롬프트 지시문뿐이고 회의 내용이 없어서 이 위험을 받는다(사용자 확인, 선택지 (a)).

## 열린 질문

없습니다. DB가 돌아온 뒤 다음 호출부터 활성 버전으로 넘어가는 것은 테스트로 고정했다(`test_db_prompts.py`).

## 성공 기준

- [x] 배포 뒤 `GET /internal/v1/prompts` 의 이름별 활성 버전이 배포 커밋 `prompts.yml` 의 이름별 본문 해시와 모두 같다
- [x] 같은 yml로 다시 배포해도 버전 행과 활성화 이력 줄이 늘지 않는다
- [x] DB를 끊은 상태에서 ai가 yml 본문으로 돌고, 프롬프트 원천 메트릭의 yml 값이 오른다(테스트)
- [x] 버전을 지정한 실행과 지정하지 않은 실행을 동시에 돌려도 서로의 프롬프트를 바꾸지 않는다(테스트)
- [x] 지정한 버전이 없으면 yml로 대체하지 않고 실패한다(테스트)
- [x] lab 경로 스위치가 기본값이면 `POST /internal/v1/prompts` 가 라우터에 없다(테스트)
- [x] 활성화 태스크가 실패하면 배포가 서비스 교체 전에 멈춘다(`deploy.yml` 의 단계 순서)
- [x] 검사 넷과 `pair` 짝 검사를 통과한다

---

## Linear 원문 보존 (2026-10-16)

갱신: 2026-10-16

[PRD](../../prd.md) · [Linear 원본](https://linear.app/minswon/issue/APP-1082/ai-db-프롬프트-버전과-배포-등록-경로)

Linear 삭제 검토를 위한 원문 보존이다. 상태 `Done`, 우선순위 `Medium`는 조회 당시 값이다. 원문의 완료 주장·수치·설계는 현재 구현을 재검증한 사실이 아니다(미확인). 원문은 서식과 사용자 정의 태그까지 유지하기 위해 코드 블록에 넣었다. 첨부는 링크와 메타데이터를 보존했으며 파일 자체는 내려받지 않았다.

## 이슈 본문 원문

````markdown
## 배경

운영은 지금 Langfuse를 꺼 둔 채 `prompts.yml`을 그대로 프롬프트로 씁니다. 그런데 배포의 `Register prompts` 단계는 여전히 Langfuse에 등록하고, 그마저 서비스를 교체한 **뒤에** 돕니다. lab에서 프롬프트 후보를 올려 그 버전으로 돌려 볼 자리도 없습니다.

이 이슈가 끝나면 ai는 자기 DB에서 프롬프트 버전을 읽고, lab은 내부 경로로 후보를 올립니다. 운영 활성 버전을 바꾸는 것은 배포뿐입니다.

```mermaid
flowchart LR
    MIG["마이그레이션"] --> REG["yml이 바뀐 이름만<br/>등록·활성화"] --> ROLL["서비스 교체"]
    REG -->|"실패"| STOP["배포 중단"]
    LAB["lab"] -->|"후보 등록"| DB[("ai DB<br/>프롬프트 버전")]
    REG --> DB
    DB -->|"없거나 못 읽으면 yml"| AI["ai 실행"]
```

## 하는 것

- [ ] ai DB에 프롬프트 버전(이름, 본문, 본문 해시, 출처, 등록 시각)과 이름별 활성 버전을 저장합니다. 마이그레이션은 테이블 추가만 합니다
- [ ] `PromptSource` 뒤에 `DbPrompts`를 둡니다. 활성 버전이 없거나 DB를 못 읽으면 yml로 돌고, 그 사실을 메트릭과 경고 로그로 남깁니다
- [ ] 실행 하나가 버전을 지정하면 그 실행에만 그 버전을 씁니다
- [ ] 내부 경로 셋을 엽니다: 버전 등록(같은 본문이면 같은 버전), 활성화, 이름별 활성 버전과 이력 조회. `openapi3-ai.yml` 미러를 구현보다 먼저 올립니다
- [ ] `deploy.yml`의 순서를 마이그레이션 → 등록·활성화 → 서비스 교체로 바꾸고, 등록이 실패하면 배포를 멈춥니다
- [ ] 운영 ai에 쓰는 주체를 배포로 한정하고, 활성화 이력에 출처와 배포 커밋을 남깁니다

## 안 하는 것

* Langfuse 코드·패키지·drift 대조 제거: 이 이슈가 운영에서 한 번 이상 안정된 뒤 <issue id="bba3b21a-12a6-4c86-bf2a-0da5286b5638" href="https://linear.app/minswon/issue/APP-1083/langfuse-제거와-grafana-프롬프트-버전-관측">APP-1083</issue>이 합니다
* 배치 실행에서 버전을 받는 경로: <issue id="439ed0ad-ebb5-419b-b83b-692d5a060688" href="https://linear.app/minswon/issue/APP-1084/실시간-lane부터-프로젝트-분석까지-순차-배치-실행">APP-1084</issue>가 이 이슈의 "실행별 버전 지정"을 씁니다
* Langfuse에 쌓인 옛 버전 이력 이관: 정본이 이미 `prompts.yml`입니다

## 완료 기준

- [ ] 배포 뒤 이름별 활성 버전이 배포 커밋의 `prompts.yml` 본문 해시와 모두 같습니다
- [ ] 같은 yml로 다시 배포해도 새 버전이 생기지 않습니다
- [ ] DB가 끊겨도 ai가 yml로 돌고, yml 대체 메트릭이 오릅니다(테스트)
- [ ] 버전을 지정한 실행과 지정하지 않은 실행이 서로의 프롬프트를 바꾸지 않습니다(테스트)
- [ ] 검사 넷과 `pair` 짝 검사를 통과합니다

## 위험과 열린 질문

* DB 원천을 끄는 설정 스위치를 둘지는 spec에서 정합니다
* 등록 단계가 내부 경로를 HTTP로 부를지, 같은 유스케이스를 일회성 태스크로 돌릴지도 spec에서 정합니다. 어느 쪽이든 쓰는 주체는 배포 하나입니다

---

* 선행: 없음 · 후속: <issue id="bba3b21a-12a6-4c86-bf2a-0da5286b5638" href="https://linear.app/minswon/issue/APP-1083/langfuse-제거와-grafana-프롬프트-버전-관측">APP-1083</issue>, <issue id="439ed0ad-ebb5-419b-b83b-692d5a060688" href="https://linear.app/minswon/issue/APP-1084/실시간-lane부터-프로젝트-분석까지-순차-배치-실행">APP-1084</issue>
* 우선순위: 판단할 근거가 없어 3 Medium으로 두었습니다
* PRD: docs `projects/PRO-59-lab-벤치마크와-프롬프트-API/prd.md`
* 이슈 지도: docs `projects/PRO-59-lab-벤치마크와-프롬프트-API/docs/issue-map.md`

Source: PRO-59-I01 · docs `projects/PRO-59-lab-벤치마크와-프롬프트-API/docs/issues/PRO-59-I01-prompt-versions-api.md` @ `ed90e5f`
````

## 댓글 원문

### 댓글 0898f5d0-4055-4cd8-b01c-2c0a87952f45

```json
{
  "id": "0898f5d0-4055-4cd8-b01c-2c0a87952f45",
  "attachments": [],
  "createdAt": "2026-10-15T06:36:16.526Z",
  "updatedAt": "2026-10-15T06:36:16.495Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "3977c146-6f60-4340-89c5-9d1331c41711",
    "name": "이민형"
  },
  "onBehalfOf": null
}
```

```markdown
## ⑤ 완료

반영: 코드 `pro-59/lab-벤치마크와-프롬프트-API` @ `36f2de1e` · docs `docs/pro-59/specs` @ `be55698`(spec·PRO-59 contract.md·`openapi3-ai.yml` 미러)

**된 것**
- ai가 모델을 부를 때 DB의 활성 프롬프트를 읽습니다(`DbPrompts`). DB가 비었거나 못 읽으면 yml로 돌고 `heymoa.prompt.resolve{source=yml}`와 경고 로그를 남깁니다. 경고는 사유가 바뀔 때만 남깁니다
- 배포가 마이그레이션 바로 뒤에 `scripts.activate_prompts --commit <SHA>`로 yml 전체를 한 트랜잭션으로 등록·활성화하고, 실패하면 서비스를 교체하기 전에 멈춥니다. 이 이슈 이전 커밋으로 되돌릴 때는 이 단계를 건너뜁니다
- `GET /internal/v1/prompts`(조회)와 lab 전용 `POST /internal/v1/prompts`(후보 등록, `LAB_ROUTES_ENABLED` 기본 꺼짐)를 열었습니다. 실행별 버전 지정(`PINNED_PROMPT_VERSIONS`)도 동작합니다
- 검증: 검사 넷 `4616 passed`, 짝 검사 `84 passed`(활성 해시 = 이미지 yml 해시 확인), 실패 경로 테스트 10개는 코드를 일부러 망가뜨려 잡는지 확인했습니다. Codex 교차 리뷰 5회차, 남은 P1·P2는 0건입니다(`docs/issues/APP-1082-prompt-versions/review.md`)

**안 된 것**
- 운영 배포는 PRO-59가 dev로 갈 때 함께 나갑니다
- **평가 주의**: 배포가 더 이상 Langfuse에 프롬프트를 올리지 않습니다. 그런데 `tests/evaluation/chatbot/deployed.py`는 Langfuse 키가 있으면 Langfuse production 프롬프트를 읽습니다. 이 변경이 배포된 뒤에는 키가 있는 환경의 평가가 옛 본문으로 조용히 돕니다. APP-1083 전까지는 Langfuse 키를 비우고 평가해 주세요. APP-1083에도 같은 내용을 남겼습니다
- 리뷰에서 반려한 기존 위험 둘은 별도 결정이 필요합니다. 마이그레이션을 사이에 둔 옛 SHA 되돌리기가 이미 동작하지 않는 것, DB 엔진에 연결 시한이 없는 것입니다

**설계와 달라진 것**
- 활성화 이력에 출처 칸을 두지 않고 배포 커밋을 필수로 했습니다. 활성화하는 주체가 배포뿐이기 때문입니다
- 지정 버전은 캐시하지 않습니다. 카탈로그는 한 시점에서 읽습니다. 배포 단계는 태스크가 있는 커밋에서만 돕니다
- spec에 모두 반영했습니다
```

### 댓글 d23db39c-8faa-428d-8ebf-b571908d76d4

```json
{
  "id": "d23db39c-8faa-428d-8ebf-b571908d76d4",
  "attachments": [],
  "createdAt": "2026-10-15T03:50:46.464Z",
  "updatedAt": "2026-10-15T03:50:46.440Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "3977c146-6f60-4340-89c5-9d1331c41711",
    "name": "이민형"
  },
  "onBehalfOf": null
}
```

```markdown
## ① 착수

plan을 `feat/app-1082/prompt-versions` @ `d5a366ff`(`docs/issues/APP-1082-prompt-versions/plan.md`)에 올렸습니다. base는 이번에 새로 만든 `pro-59/lab-벤치마크와-프롬프트-API`입니다.

작업 순서입니다.
1. 저장소(마이그레이션 0030)
2. 유스케이스
3. `DbPrompts`와 실행별 지정
4. 활성화 태스크와 배포 순서
5. 내부 경로 둘과 lab 스위치
6. 짝 검사

spec의 열린 질문이던 "DB 복구 뒤 원천 전환"은 3단계에 테스트 하나로 고정합니다.
```

### 댓글 96767a0d-df6e-4e3c-a174-26dda8054e05

```json
{
  "id": "96767a0d-df6e-4e3c-a174-26dda8054e05",
  "attachments": [],
  "createdAt": "2026-10-15T03:46:09.665Z",
  "updatedAt": "2026-10-15T03:46:09.564Z",
  "parentId": null,
  "resolvedAt": null,
  "quotedText": null,
  "author": {
    "id": "3977c146-6f60-4340-89c5-9d1331c41711",
    "name": "이민형"
  },
  "onBehalfOf": null
}
```

```markdown
## ② 설계 확정

프롬프트 정본은 `prompts.yml`로 그대로 두고, ai는 자기 DB에서 프롬프트 버전을 읽습니다. 운영 활성 버전은 배포 태스크만 바꾸고, lab은 후보를 올린 뒤 실행마다 버전을 지정합니다.

| 정한 것 | 내용 |
|---|---|
| 배포 등록 | 일회성 태스크 `scripts.activate_prompts --commit <SHA>`를 마이그레이션 바로 뒤, 서비스 교체 앞에 둡니다. 실패하면 배포가 멈춥니다 |
| 경로 | `GET /internal/v1/prompts`(조회, 운영에서도 열림) · `POST /internal/v1/prompts`(후보 등록, lab에서만 열림). 활성화 경로는 없습니다 |
| 버전 | (이름, sha256 본문 해시). 본문이 같으면 새 버전을 만들지 않습니다 |
| 읽기 | `DbPrompts`가 프로세스 동안 캐시합니다. 활성 버전이 없거나 DB를 못 읽으면 yml로 돌고 메트릭과 경고 로그를 남깁니다 |
| 실행별 지정 | `ContextVar`의 `{이름: 버전}` 맵으로 넘깁니다. 지정한 버전이 없으면 yml로 대체하지 않고 실패합니다 |
| 인증 | 붙이지 않습니다. 운영에는 쓰기 경로가 없습니다 |

**일부러 안 하는 것**: DB 원천을 끄는 스위치, lab에서 활성화 바꾸기, Grafana에서 프롬프트 조회·변경, 계측 대시보드(최소 구현에서 뺐습니다). Langfuse 제거는 APP-1083, 배치 실행이 버전을 넣는 경로와 계측 누적은 APP-1084·1085가 맡습니다.

PRO-59 `docs/contract.md`의 "프롬프트 활성화" 행은 경로 없는 배포 태스크로 바뀝니다. 마감할 때 고치겠습니다.

- spec: docs `docs/app-1082/prompt-versions` @ `46a9a76` · `projects/PRO-59-lab-벤치마크와-프롬프트-API/spec/APP-1082/spec.md`
```

## 이슈 메타데이터와 관계

```json
{
  "id": "APP-1082",
  "uuid": "a46a5067-b489-4be1-a0b9-1cdce6913cef",
  "title": "ai DB 프롬프트 버전과 배포 등록 경로",
  "priority": {
    "value": 3,
    "name": "Medium"
  },
  "url": "https://linear.app/minswon/issue/APP-1082/ai-db-프롬프트-버전과-배포-등록-경로",
  "gitBranchName": "feature/app-1082-ai-db-프롬프트-버전과-배포-등록-경로",
  "createdAt": "2026-10-13T05:10:53.138Z",
  "updatedAt": "2026-10-15T06:36:18.205Z",
  "archivedAt": null,
  "completedAt": "2026-10-15T06:36:18.185Z",
  "startedAt": "2026-10-15T03:49:41.647Z",
  "canceledAt": null,
  "dueDate": null,
  "slaStartedAt": null,
  "slaMediumRiskAt": null,
  "slaHighRiskAt": null,
  "slaBreachesAt": null,
  "status": "Done",
  "statusType": "completed",
  "labels": [
    "heymoa-ai",
    "Feature"
  ],
  "attachments": [],
  "documents": [],
  "stateHistory": [
    {
      "state": {
        "id": "441d7d56-f5e5-4d82-a87f-65ebe1320b2e",
        "name": "Todo",
        "type": "unstarted"
      },
      "startedAt": "2026-10-13T05:10:53.138Z",
      "endedAt": "2026-10-15T03:49:41.674Z"
    },
    {
      "state": {
        "id": "8ec8ad64-2bce-4301-b1b2-045fe3e6e0e9",
        "name": "In Progress",
        "type": "started"
      },
      "startedAt": "2026-10-15T03:49:41.674Z",
      "endedAt": "2026-10-15T06:36:18.200Z"
    },
    {
      "state": {
        "id": "04041e59-5a13-4241-913b-7cb4f6b45a71",
        "name": "Done",
        "type": "completed"
      },
      "startedAt": "2026-10-15T06:36:18.200Z",
      "endedAt": null
    }
  ],
  "createdBy": "이민형",
  "createdById": "3977c146-6f60-4340-89c5-9d1331c41711",
  "assignee": "이민형",
  "assigneeId": "3977c146-6f60-4340-89c5-9d1331c41711",
  "project": "[PRO-59] lab 벤치마크와 프롬프트 API",
  "projectId": "15763a54-6e06-42b0-92e8-c7d7d5bf77f7",
  "team": "App",
  "teamId": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
  "cycleId": "f09e9835-8f5f-4b1f-8fce-05bfd7f1139c",
  "relations": {
    "blocks": [
      {
        "id": "APP-1084",
        "title": "실시간 lane부터 프로젝트 분석까지 순차 배치 실행"
      },
      {
        "id": "APP-1083",
        "title": "Langfuse 제거와 Grafana 프롬프트 버전 관측"
      }
    ],
    "blockedBy": [],
    "relatedTo": [],
    "duplicateOf": null
  }
}
```
