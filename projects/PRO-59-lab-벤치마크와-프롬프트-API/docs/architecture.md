# 아키텍처 변경 제안

- 관련 정본: [`architecture/application-architecture/README.md`](../../../architecture/application-architecture/README.md), [`architecture/system-architecture/README.md`](../../../architecture/system-architecture/README.md)
- 영향받는 서비스: `heymoa-ai`, heymoa-lab, Langfuse(제거)

## 현재 책임

```mermaid
flowchart LR
    SERVER["heymoa-server"] -->|"폴링으로 회의·전사 제공"| LIVE["실시간 lane<br/>LiveDispatchService"]
    SQS["SQS 회의 분석 큐"] --> MEETING["회의 뒤 분석<br/>MeetingExecutionService"]
    MEETING -->|"준비 판정: 실시간 lane이 따라올 때까지 폴링"| LIVE
    PSQS["SQS 프로젝트 분석 큐"] --> PROJECT["프로젝트 분석"]
    LANGFUSE["Langfuse production 라벨"] -->|"LangfusePrompts (꺼지면 yml)"| LIVE & MEETING & PROJECT
    REPLAY["tests/replay<br/>프로세스 안 재생"] -.->|"실시간 lane만"| LIVE
```

세 작업은 서로 다른 방아쇠로 돈다. 실시간 lane은 서버를 폴링하고, 회의 뒤 분석과 프로젝트 분석은 각각 SQS 메시지로 깬다. 프롬프트는 `PromptSource` 포트 뒤의 `LangfusePrompts`가 Langfuse에서 당기고, 못 당기면 `prompts.yml`로 대신 돈다. 운영은 지금 Langfuse를 꺼서 `StaticPrompts`(yml)로 돈다.

운영 흐름을 다시 돌려 보는 길은 둘이다. 컨테이너 짝 검사는 실제 시계로 폴링해서 회의 길이만큼 걸린다. `tests/replay/`는 실시간 lane을 프로세스 안에서 돌리지만, 회의 뒤 분석으로 이어지지 않는다. 시계에 더하는 모델 소요도 실측값이라, 회차마다 배치 묶음이 달라질 수 있다.

## 바뀐 책임

```mermaid
flowchart LR
    LAB["heymoa-lab"] -->|"후보 등록·활성화"| PAPI["ai 내부 프롬프트 경로"]
    LAB -->|"실행 요청(데이터셋 회의 + 프롬프트 버전)"| BAPI["ai 내부 배치 실행 경로"]
    BAPI --> RUNNER["배치 실행 지휘<br/>가상 시계 · 단계 순서"]
    RUNNER --> LIVE["실시간 lane<br/>운영 서비스 그대로"]
    LIVE --> AGENDA["안건 확정"] --> MEETING["회의 뒤 분석 A · B"] --> PROJECT["프로젝트 분석"]
    RUNNER -.->|"서버 자리"| MEM["메모리 서버 어댑터<br/>전사 제공 · apply · callback 수신"]
    PAPI --> PDB[("ai DB 프롬프트 버전")]
    PDB -->|"DbPrompts (없으면 yml)"| LIVE & MEETING & PROJECT
    DEPLOY["배포 파이프라인"] -->|"yml이 바뀌었을 때만 등록·활성화"| PAPI
    RUNNER -->|"중간 단계 실패"| STOP["뒤 단계 건너뜀 · 멈춘 단계와 사유 기록"]
```

- **배치 실행 지휘**는 새 application 유스케이스다. 운영 서비스를 바꾸지 않고, 운영에서는 폴링·SQS·준비 대기가 맡던 "다음 단계를 언제 부르나"만 맡는다. 실시간 배치 경계는 운영 `select_batch`가 그대로 정한다. 가상 시계는 1초씩 밀지 않고, 다음 사건 시각으로 건너뛴다. 다음 사건 시각은 다음 발화 확정 시각, `WaitingTail.ready_at`, 앞 cycle에 고정 모델 소요를 더한 시각 가운데 가장 이른 것이다.
- **메모리 서버 어댑터**는 `tests/replay/`의 서버 대역을 제품 어댑터로 올린 것이다. 실시간 lane만이 아니라 회의 뒤 분석의 되묻기와 callback까지 받는다.
- **프롬프트 원천**은 `LangfusePrompts`에서 `DbPrompts`로 바뀐다. 실행 하나가 프롬프트 버전을 지정하면, 활성 버전 대신 그 버전으로 돈다.
- **배포 파이프라인**이 운영 프롬프트를 쓰는 유일한 주체가 된다. 지금 Langfuse로 등록하던 단계가 이 자리로 바뀐다.

## 경계와 불변식

| 경계 | 책임 주체 | 반드시 지킬 것 |
|---|---|---|
| 배치 실행과 운영 서비스 | 배치 실행 지휘 | 운영 서비스 코드를 배치용으로 분기하지 않는다. 바뀌는 것은 시계, 서버 자리, 방아쇠뿐이다 |
| 배치 경계 | 운영 `select_batch` | 같은 입력, 같은 고정 소요, 같은 프롬프트 버전이면 같은 배치 묶음이 나온다 |
| 배치 실행과 운영 데이터 | 배치 실행 지휘 | 배치 실행은 운영 lane 상태(워터마크, 임대, 시도 기록)를 읽지도 쓰지도 않는다. 운영 ai에서는 배치 경로를 꺼 둔다 |
| 중간 실패 | 배치 실행 지휘 | 실패한 단계 뒤는 건너뛰고, 멈춘 단계와 사유를 실행 결과에 남긴다. 성공한 앞 단계 산출은 지우지 않는다 |
| 준비 판정 | 회의 뒤 분석 | 배치에서도 그대로 태운다. 통과하지 못하면 배치 구성이 운영과 어긋났다는 신호로 실패 처리한다 |
| 프롬프트 활성화 | 운영은 배포 파이프라인, lab은 lab | 운영 정본은 `prompts.yml` 하나다. 활성 버전이 없거나 DB를 못 읽으면 yml로 돈다 |
| 프롬프트 지정 | 배치 실행 요청 | 지정한 버전은 그 실행에만 쓰이고, 다른 실행의 활성 버전을 바꾸지 않는다 |
| 채점·루브릭 | heymoa-ai `benchmarks/` | lab 저장소로 옮기지 않는다. 보고서마다 루브릭 해시를 남긴다 |

## 선택한 이유

| 대안 | 선택하지 않은 이유 |
|---|---|
| 컨테이너 짝 검사를 lab에서 반복 실행 | 실제 시계로 1초마다 폴링해서 회의 길이만큼 걸린다 |
| `tests/replay/`를 그대로 넓히기 | 테스트 폴더는 API로 부를 수 없다. 시계에 실측 소요를 더해서 회차마다 묶음이 달라진다 |
| 고정 크기로 배치 자르기 | 운영 묶음 규칙(TOKEN·TIME·QUIET·종료·줄 상한)을 타지 않아 프롬프트가 운영과 다른 입력을 본다 |
| 실제 모델 응답 시간으로 가상 시계 움직이기 | 묶음이 응답 시간에 따라 흔들려 조건 비교와 카세트 재생이 깨진다 |
| Langfuse 유지 또는 자체 호스팅 | 사용량 한도와 이중 정본 문제가 남는다. 자체 호스팅은 운영할 서비스를 하나 늘린다 |
| 운영 ai 프롬프트를 API로 직접 수정 | ADR-0014가 남긴 정본 분기가 돌아온다 |

## 영향과 정본 반영

- `heymoa-ai`: 내부 경로 둘, 배치 실행 지휘, 메모리 서버 어댑터, `DbPrompts`, 프롬프트 버전 테이블 마이그레이션이 생긴다. `tests/replay/`의 서버 대역은 제품 어댑터로 옮겨지고, `docs/design/experiments.md`의 "아직 없는 것" 첫 줄(제품 cycle 루프를 옮기는 실시간 adapter)이 해소된다.
- `benchmarks/`와 `tests/evaluation/`: Langfuse production 프롬프트를 읽는 경로가 사라지고, 버전을 지정하는 경로로 바뀐다.
- 배포: `deploy.yml`의 `Register prompts` 단계가 바뀐다. 순서는 [`rollout.md`](rollout.md)에 있다.
- 검증 위험: 메모리 서버 어댑터가 운영 HTTP 어댑터와 다르게 굴면, 배치 결과가 운영과 어긋난다. 같은 회의를 짝 검사와 배치 실행으로 돌려 산출을 대조하는 검사를 둔다.
- [ ] 합의 뒤 `architecture/application-architecture/`의 ai 구성도에 배치 실행 지휘와 프롬프트 원천 교체를 반영한다.
- [ ] ADR-0009·0014를 superseded로 표시하고, 대체 ADR(프롬프트 정본은 yml, 런타임 원천은 ai DB, 추적은 Grafana)을 더한다.
