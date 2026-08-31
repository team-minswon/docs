# 아키텍처 변경 제안 — provider를 고르는 책임

- 관련 정본: [`architecture/application-architecture/`](../../../architecture/application-architecture/)
- 영향받는 서비스: `heymoa-ai` (다른 서비스의 책임과 서비스 간 경계는 바뀌지 않는다)

바뀌는 것은 한 서비스 안에서 **"이 호출을 누가 받을 것인가"를 정하는 자리**다. 지금은 모델 이름 하나가 그 답을 겸하고 있고, 게이트웨이가 들어오면 겸할 수 없게 된다.

## 현재 책임

```mermaid
flowchart LR
    POLICY["정책 yml · 모델 이름과 추론 강도"] --> BUILD["models.build"]
    BUILD -->|"이름이 bedrock/ 으로 시작"| BEDROCK["Bedrock 클라이언트"]
    BUILD -->|"그 밖"| OPENAI["OpenAI 클라이언트"]
    BEDROCK --> VENDOR1["Bedrock"]
    OPENAI --> VENDOR2["OpenAI"]
```

모델 이름이 provider를 담는다. `models.py`가 그 규칙을 한곳에 가둬 둔 것은 의도한 설계이고, provider가 둘일 때는 성립한다.

## 바뀐 책임

```mermaid
flowchart LR
    POLICY["정책 yml · 모델 슬러그 · 추론 강도 · 허용 provider"] --> BUILD["models.build"]
    BUILD -->|"전용 경로로 명시된 이름"| BEDROCK["Bedrock 클라이언트"]
    BUILD -->|"그 밖"| GW["게이트웨이 클라이언트"]
    GW --> ROUTE["게이트웨이 · 허용 목록 안에서 provider 선택"]
    ROUTE --> UP["upstream provider"]
    ROUTE -->|"허용 목록에 쓸 곳 없음 · 503"| FAIL["설정 실패로 즉시 중단"]
    BEDROCK --> VENDOR1["Bedrock"]
```

provider 선택이 두 층으로 갈린다. **어느 클라이언트로 나갈지**는 여전히 우리 코드가 정하고, **그 안에서 어느 upstream이 받을지**는 게이트웨이가 우리가 준 허용 목록 안에서 정한다.

이름만으로는 두 층을 못 가른다. 게이트웨이 슬러그도 `<provider>/<모델>` 모양이라 `bedrock/` 접두 판별과 같은 문자열 공간에서 겹치기 때문이다.

## 경계와 불변식

| 경계 | 책임 주체 | 반드시 지킬 것 |
|---|---|---|
| 클라이언트 선택 | `models.build` | 접두사 우연에 기대지 않는다. 전용 경로로 보낼 이름을 명시적으로 표시하고, 표시가 없으면 게이트웨이로 보낸다 |
| upstream 허용 범위 | 정책 yml | 회의 전사가 지나도 되는 provider만 담는다. 이 목록이 비어 통과되면 게이트웨이가 임의로 고른다 |
| 라우팅 실패 | `failures.py` | 허용 목록을 만족하는 곳이 없다는 응답(503)은 설정 실패다. 재시도하지 않는다 ([integration.md](integration.md)) |
| 비용의 출처 | 게이트웨이 응답 | 단가를 우리가 다시 계산하지 않는다. 응답이 실어 준 값을 그대로 기록한다 ([observability.md](observability.md)) |
| 모델 자체 | 이 프로젝트 밖 | 자리마다 어느 모델을 쓰는지는 바꾸지 않는다. 슬러그 표기만 바뀐다 |

## 선택한 이유

| 대안 | 선택하지 않은 이유 |
|---|---|
| 모델 이름 접두사로 게이트웨이도 구분한다 | 게이트웨이 슬러그가 이미 `<provider>/` 모양이라 `bedrock/`과 같은 규칙으로는 못 가른다. 새 접두사를 우리가 덧붙이면 슬러그가 벤더 표기와 달라져 카탈로그와 대조가 안 된다 |
| 허용 provider를 환경변수 하나로 둔다 | 자리마다 다른 범위를 줄 수 없다. 나중에 모델을 자리별로 점검할 때(후속 프로젝트) 그 자리만 열어 볼 방법이 없어진다 |
| 허용 provider를 코드 상수로 둔다 | 범위를 바꾸려면 배포해야 한다. 정책 yml이 이미 자리마다 모델과 추론 강도를 들고 있어서 같은 자리에 두는 편이 읽는 사람에게 일관된다 |
| 게이트웨이 라우팅을 안 묶고 기본값에 맡긴다 | 회의 전사가 어느 provider로 갔는지 통제되지 않는다 ([security.md](security.md)) |

**아직 안 정한 것**은 정책 yml 안에서의 단위다. 전역 기본값 하나로 둘지, 자리(profile·section)마다 덮어쓸 수 있게 할지. 지금은 모든 자리가 같은 provider를 쓰므로 전역 하나로 충분하고, 자리별은 후속 모델 점검을 위한 선투자다. 이슈 초안 전에 사용자가 정한다.

## 영향과 정본 반영

- 영향받는 호출자: 모델을 만드는 자리는 registry 한 곳을 지나므로 호출자 코드는 안 바뀐다. 정책 yml을 읽어 검증하는 스키마는 필드가 늘어난다
- 영향받는 테스트: Bedrock 경로와 게이트웨이 경로가 각각 의도한 클라이언트로 가는지 확인하는 테스트가 필요하다. 지금은 접두사 하나로 갈려서 그 테스트가 없어도 됐다
- 영향받는 배포 단위: 없다. 같은 프로세스 안의 변경이고 새 배포 대상이 생기지 않는다
- [ ] 합의 뒤 `architecture/application-architecture/`에 모델 호출이 게이트웨이를 지난다는 사실과 provider 선택이 두 층으로 갈린다는 점을 반영한다. 정본은 이 프로젝트에서 직접 고치지 않는다
- [ ] `heymoa-ai`에 provider 판별 규칙 변경을 결정으로 남긴다. 기존 결정 `responses-api-without-server-state`는 되돌리지 않으므로 그 문서는 건드리지 않는다
