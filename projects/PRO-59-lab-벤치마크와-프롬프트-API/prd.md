# PRO-59 lab 벤치마크와 프롬프트 API

> **변경 요약**: 프롬프트를 고치면 배포하거나 Langfuse UI를 거쳐야 하고, 고친 프롬프트로 실시간부터 회의 뒤 분석까지 다시 돌려 보려면 컨테이너를 띄워 회의 길이만큼 기다려야 한다 → lab에서 프롬프트 후보를 API로 등록하고, 그 버전으로 회의 한 벌을 실시간 lane부터 프로젝트 분석까지 순서대로 빠르게 돌린 뒤, 단계별 산출과 루브릭 판정을 보고서 한 장으로 읽는다

- 영향받는 제품·서비스: `heymoa-ai`, `heymoa-lab`(개발·실험 환경, 새 GitHub 저장소), Grafana Cloud, Langfuse(제거)
- 변경되는 계약: `contracts/specs/openapi3-ai.yml`(내부 프롬프트 경로와 내부 배치 실행 경로 추가. 경로 이름은 spec이 정한다)
- 근거 문서: [ADR-0009 Langfuse 선택](../../adr/0009-langfuse-over-langsmith.md), [ADR-0014 프롬프트를 Langfuse로](../../adr/0014-prompts-in-langfuse.md), [ADR-0017 OTLP 직접 전송](../../adr/0017-direct-otlp-push.md), [공통 품질 원칙](../../product/definition/quality.md)

## 왜 지금

이 프로젝트의 사용자는 heymoa 개발자와 운영자다. 회의 분석의 품질을 바꾸는 가장 잦은 작업이 프롬프트 수정인데, 지금은 고친 뒤 결과를 확인하기까지의 길이 길고 끊겨 있다.

**프롬프트 추적이 꺼져 있다.** Langfuse 무료 사용량을 넘기자 2026-10-08 저녁부터 trace 내보내기가 403으로 실패했고, 하룻밤 사이 1,092건이 error 알림으로 울렸다(heymoa-ai `docs/decisions/2026-07-22-observability-tool.md`). 2026-10-09에 운영 Langfuse를 껐고, 2026-10-12 Langfuse API 조회로는 2026-10-08 09:35Z 이후 운영 trace가 0건이다. 지금 운영은 레포의 `prompts.yml`이 곧 프롬프트다.

**프롬프트 정본이 둘이다.** ADR-0014가 프롬프트를 Langfuse로 옮기면서 코드 상수와 Langfuse production 라벨에 정본이 둘 생겼고, ADR 스스로 「UI에서 고치는 순간 갈라진다」고 적었다. 이를 잡으려고 배포 때 등록하는 단계와 주기 대조(drift) 경고까지 붙었지만, 두 곳이라는 구조는 그대로다.

**고친 프롬프트를 운영과 같은 흐름으로 돌려 볼 수단이 느리다.** 실시간 lane을 운영 경로로 재생하는 방법은 둘이다. 컨테이너를 띄워 실제 시계로 1초마다 폴링하는 짝 검사는 회의 길이만큼 걸린다. 프로세스 안 재생(`tests/replay/`)은 실시간 lane에서 멈추고, 회의 뒤 분석과 프로젝트 분석으로 이어지지 않는다. 회의 하나를 처음부터 끝까지 돌리는 데 실제로 얼마나 걸리는지는 미확인이다.

**결과를 읽을 자리가 없다.** 벤치마크 실행 기록(케이스별 산출, 판정, 이유)은 로컬 JSONL로만 남고, 발행 보고서에는 재배포 가능한 데이터셋의 예시 몇 개만 실린다. 판정에 쓴 루브릭 원문을 결과 옆에서 함께 볼 수 없다.

**lab이 어디에도 기록되어 있지 않다.** 개발·실험 환경인 heymoa-lab은 EC2 인스턴스 안에만 있고 저장소가 없다. 바뀐 API와 lab이 쓰는 API가 어디서 어긋나는지 확인할 수 없다.

## 사용자 결과

```mermaid
flowchart LR
    EDIT["개발자가 lab에서<br/>프롬프트 후보를 등록"] --> RUN["후보 버전으로 데이터셋 회의 N개를<br/>실시간 lane → 안건 확정 → 회의 뒤 분석 → 프로젝트 분석 순으로 실행"]
    RUN --> REPORT["보고서 한 장에서<br/>단계별 산출 · 판정 · 루브릭 원문을 읽음"]
    REPORT -->|"기준선보다 낫다"| SHIP["prompts.yml PR → 배포가<br/>운영 프롬프트로 등록·활성화"]
    RUN -->|"중간 단계 실패"| PARTIAL["보고서에 어느 단계에서 왜 멈췄는지와<br/>건너뛴 뒤 단계가 남음"]
    REPORT -->|"루브릭이 다른 결과끼리 비교"| BLOCK["비교를 거절하고 루브릭 해시 차이를 보여 줌"]
```

개발자는 lab에서 프롬프트 후보를 등록하고, 그 버전 하나를 지정해 회의 여러 개를 돌린다. 회의마다 운영과 같은 서비스가 같은 순서로 돌고, 단계 사이는 기다림 없이 바로 이어진다. 결과는 보고서 한 장으로 나온다. 통과한 후보는 `prompts.yml` PR로 운영에 간다. 운영 프롬프트를 바꾸는 길은 이것 하나다.

## 현재와 목표

| 관점 | 현재 | 프로젝트 완료 뒤 | 근거·검증 |
|---|---|---|---|
| 개발자 | 프롬프트를 고치면 배포하거나 Langfuse UI를 거친다. 운영 흐름으로 다시 돌려 보려면 회의 길이만큼 기다린다 | lab에서 후보를 등록하고, 명령 하나로 실행부터 채점 보고서까지 얻는다 | lab에서 실제로 한 번 돌려 보고서가 나오는지 |
| 개발자 | 결과는 로컬 JSONL. 루브릭은 따로 연다 | 보고서에서 케이스별 입력, 단계별 산출, 정답, 판정과 이유, 루브릭 원문과 해시를 함께 읽는다 | 보고서 한 장 대조 |
| 운영자 | 프롬프트 정본이 `prompts.yml`과 Langfuse 둘. 운영 추적은 꺼져 있다 | 운영 정본은 `prompts.yml` 하나. 배포가 yml이 바뀌었을 때만 ai의 프롬프트 버전을 등록·활성화한다 | 배포 로그, ai DB의 버전 이력 |
| 시스템 | 운영 LLM 호출의 프롬프트 연결은 Langfuse에만 있다 | 모델 호출이 프롬프트 이름과 버전을 Grafana 메트릭과 trace 속성으로 남긴다. 본문은 보내지 않는다 | Grafana에서 버전별 토큰·실패 조회 |
| 시스템 | 운영 회의는 벤치마크에 쓸 수 없다 | 동의받은 내부 운영 회의를 정제한 데이터셋으로 재생한다. 운영에서 실제로 묶인 배치 경계로도 재생한다 | 데이터셋 카드, 재생 보고서 |

## 하는 것

- lab에서 프롬프트 후보를 API로 등록하고, 버전을 지정해 실행할 수 있다. 등록과 활성화는 별개다.
- 회의 한 벌을 운영과 같은 서비스로 실시간 lane부터 프로젝트 분석까지 순서대로, 실제 시간을 기다리지 않고 실행한다. 실시간 배치 경계는 운영의 묶음 규칙으로 정해져서, 같은 입력이면 같은 묶음이 나온다. 중간 단계가 실패하면 뒤 단계를 건너뛰고, 어디서 왜 멈췄는지 남긴다.
- 실행마다 단계별 산출, 판정, 루브릭 원문과 해시를 담은 보고서 한 장이 lab 저장소(S3)에 남는다. 루브릭이 다른 결과끼리는 비교하지 않는다.
- 동의받은 내부 운영 회의를 화자 가명화와 식별 패턴 제거를 거친 데이터셋으로 만들어 재생하고, 정답 없이 계열이 다른 판정자 둘로 채점한다.
- 운영 프롬프트의 정본은 `prompts.yml` 하나다. 배포만 운영 프롬프트 버전을 바꾸고, Langfuse 의존은 남지 않는다.
- heymoa-lab의 환경 구성과 실행 지휘를 GitHub `team-minswon/heymoa-lab` private 저장소로 옮긴다. 저장소 등록은 이 프로젝트의 이슈로 추적하고, 등록 뒤 lab 안의 일상 손질은 하네스처럼 이슈 없이 한다.

## 안 하는 것

- **운영 ai의 프롬프트를 API로 직접 고치기.** 정본이 둘로 갈라지는 ADR-0014의 문제를 되살린다. 긴급 수정도 yml을 고치고 다시 배포한다.
- **Grafana로 프롬프트·응답 본문 보내기.** 전사가 바깥 서비스로 나가고, OTLP 수신 한도에도 걸린다. 본문이 필요한 분석은 lab 재생으로 다시 만든다.
- **lab에서 루브릭 고치기.** 루브릭은 비교의 기준이라, 실험 도중 바꾸면 회차 간 비교가 성립하지 않는다. 고치는 것은 heymoa-ai `benchmarks/grading/rubrics/` PR로 한다.
- **채점·루브릭·데이터셋 로더를 lab 저장소로 옮기기.** 제품 어휘를 직접 쓰기 때문에, 옮기면 계약이 바뀔 때마다 두 저장소를 같이 고쳐야 한다. heymoa-ai `benchmarks/`에 둔다.
- **heymoa-server·heymoa-web 변경, 관리자 화면, lab 상시 뷰어, 새 대시보드.** lab이 ai 내부 API를 직접 부르므로 필요하지 않다. Grafana는 기존 ai 행에 패널을 더하는 데서 그친다.
- **실제 지연과 재시도 대기의 재현.** 배치 실행은 모델 소요를 고정값으로 두므로 꼬리 지연과 재시도 대기로 생기는 밀림을 재현하지 않는다. 이것은 운영 Grafana 지표로 본다.

## 영향과 위험

| 대상 | 바뀌는 것 | 발생할 수 있는 문제 | 확인 방법 |
|---|---|---|---|
| heymoa-ai 실시간 lane | 서버 자리를 대신하는 메모리 어댑터가 테스트 대역에서 제품 코드로 올라온다 | 운영 HTTP 어댑터와 동작이 어긋나면 배치 결과가 운영과 다르다 | 같은 회의를 짝 검사와 배치 실행으로 돌려 산출 대조 |
| Grafana Cloud | 메트릭에 프롬프트 버전 라벨이 붙는다 | 활성 시계열 한도(ADR-0017)를 넘길 수 있다 | 라벨을 단 메트릭 수와 cardinality 대시보드 |
| 배포 워크플로 | Langfuse 등록 단계가 ai 프롬프트 API 등록으로 바뀐다 | 등록이 실패하면 운영이 옛 버전으로 돈다 | 배포 단계 실패 처리와 활성 버전 조회 |
| 운영 회의 데이터 | 동의된 내부 회의를 lab으로 옮긴다 | 정제를 빠뜨린 본문이 lab 밖으로 나간다 | 데이터셋 카드 `redistributable: false`, S3에만 보관, git 커밋 금지 |
| ADR-0009·0014 | Langfuse 선택과 Langfuse 정본 결정이 뒤집힌다 | 옛 ADR을 믿고 Langfuse 경로를 다시 붙인다 | 대체 ADR과 superseded 표시 |

## 관련 문서

- [ADR-0009 LLM 실행 추적은 Langfuse로](../../adr/0009-langfuse-over-langsmith.md)
- [ADR-0014 프롬프트 정본을 Langfuse로](../../adr/0014-prompts-in-langfuse.md)
- [ADR-0017 관측 신호는 OTLP로 직접 push](../../adr/0017-direct-otlp-push.md)
- [공통 품질 원칙](../../product/definition/quality.md) — 조용한 유실 금지, 실패 범위 보존
- heymoa-ai `docs/design/experiments.md` — 지금의 실험 모드, 카세트, 보고서 발행

## 다 됐다고 판단하는 기준

- [ ] lab에서 명령 하나로 프롬프트 후보 등록, 데이터셋 회의 N개 배치 실행, 채점 보고서 생성까지 이어진다
- [ ] replay 모드에서 회의 하나가 모델 호출 없이 1분 안에 실시간 lane부터 프로젝트 분석까지 끝난다(목표. 첫 실측으로 고친다)
- [ ] 같은 입력과 같은 프롬프트 버전으로 두 번 돌리면 실시간 배치 경계가 같다
- [ ] 보고서에서 케이스별 단계 산출, 판정과 이유, 루브릭 원문과 해시를 읽을 수 있다
- [ ] 동의된 내부 운영 회의 데이터셋을 기록된 배치 경계와 규칙 재계산 경계 두 방식으로 재생한다
- [ ] 운영 ai에 Langfuse 패키지·설정·배포 단계가 남아 있지 않고, 운영 프롬프트 활성 버전이 배포 커밋의 `prompts.yml`과 같다
- [ ] 배치 실행이 중간에 실패하면 보고서와 실행 조회에서 멈춘 단계와 사유를 확인할 수 있다
- [ ] heymoa-lab의 환경 구성과 실행 지휘가 `team-minswon/heymoa-lab` private 저장소에 있고, 비밀값은 저장소에 없다

## 열린 결정

| 질문 | 현재 선택지와 근거 | 결정 시점 |
|---|---|---|
| 고정 모델 소요의 기본값을 어디서 읽나 | 정책 값으로 두고 운영 p50으로 갱신 / 실행할 때 Grafana에서 읽기. 실행이 바깥 조회에 기대지 않는 정책 값이 유력 | spec |
| lab 인스턴스 안에 무엇이 있나 | SSM 읽기가 자동 모드에서 막혀 미확인. 저장소로 옮기기 전에 사람이 목록을 뜬다 | 저장소 이관 전 |

---

## Linear 원문 보존 (2026-10-16)

갱신: 2026-10-16

Linear 프로젝트의 설명을 보존한 문서다. 현재 구현·제품 결정의 유효성은 미확인이다. 이번 이관은 아래 100개 선정 이슈에 한정하며 프로젝트 전체 이슈를 이관했다는 뜻은 아니다.

## 프로젝트 요약 원문

```markdown
lab에서 프롬프트 후보를 등록하고 실시간부터 프로젝트 분석까지 순차 배치로 돌려 보고서 한 장으로 읽는다. 운영 정본은 prompts.yml, Langfuse 제거
```

## 프로젝트 설명 원문

````markdown
> **무엇을 바꾸는가**: 프롬프트를 고치면 배포하거나 Langfuse UI를 거쳐야 하고, 고친 프롬프트로 운영 흐름을 다시 돌려 보려면 회의 길이만큼 기다려야 합니다 → lab에서 프롬프트 후보를 API로 등록하고, 그 버전으로 회의 한 벌을 실시간 lane부터 프로젝트 분석까지 기다림 없이 돌린 뒤, 단계별 산출과 루브릭 판정을 보고서 한 장으로 읽습니다

## 왜 지금

Langfuse 무료 사용량을 넘기면서 10-08 저녁 trace 내보내기 403이 1,092건 울렸고, 운영 Langfuse를 꺼서 지금은 프롬프트 추적이 없습니다. 프롬프트 정본도 `prompts.yml`과 Langfuse 둘로 나뉘어 있습니다(ADR-0014가 남긴 문제). 고친 프롬프트를 운영 흐름으로 다시 돌리는 방법은 회의 길이만큼 기다리거나 실시간 lane에서 끊깁니다. 결과와 루브릭을 함께 읽을 자리도 없습니다.

## 사용자 결과

* 개발자는 lab에서 프롬프트 후보를 등록하고, 명령 하나로 회의 N개 실행부터 채점 보고서까지 얻습니다
* 보고서 한 장에서 케이스별 입력, 단계별 산출, 정답, 판정과 이유, 루브릭 원문과 해시를 함께 읽습니다
* 중간 단계가 실패하면 멈춘 단계와 사유가 남고 뒤 단계는 건너뜁니다. 루브릭이 다른 결과끼리는 비교하지 않습니다
* 운영 프롬프트의 정본은 `prompts.yml` 하나이고, 운영 활성 버전은 배포만 바꿉니다

## 범위와 경계

**하는 것**

* ai DB 프롬프트 버전과 내부 등록·활성화·조회 경로, 배포 등록 단계 교체
* 실시간 lane → 안건 확정 → 회의 뒤 분석 → 프로젝트 분석을 운영 서비스 그대로, 가상 시계로 순차 실행
* 실행별 정적 HTML 보고서(lab S3)
* 동의된 내부 운영 회의의 정제 데이터셋과 기록 경계 재생
* Langfuse 제거와 Grafana 프롬프트 버전 관측
* heymoa-lab을 GitHub `team-minswon/heymoa-lab` private 저장소로 등록(등록 뒤 일상 손질은 이슈 없이 합니다)

**하지 않는 것**

* 운영 ai 프롬프트를 API로 직접 수정, Grafana로 본문 전송, lab에서 루브릭 수정, 채점 코드의 lab 이관
* heymoa-server·heymoa-web 변경, 관리자 화면, lab 상시 뷰어, 새 대시보드, 실제 지연·재시도 대기 재현

## 주요 결정

* 운영 정본은 `prompts.yml`입니다. 배포가 yml이 바뀐 이름만 등록·활성화하고, 그 단계를 서비스 교체 **앞으로** 옮깁니다
* 배치 경계는 운영 `select_batch`가 정하고, 가상 시계는 다음 사건 시각으로 건너뜁니다. 모델 소요는 고정값이라 같은 입력이면 같은 묶음이 나옵니다
* 운영 회의는 화자 가명화와 식별 패턴 제거 뒤 `redistributable: false`로 S3에만 둡니다. 판정은 계열이 다른 판정자 둘로 하고, 엇갈리면 "불확실"로 분리합니다

## 완료 기준

- [ ] lab에서 명령 하나로 후보 등록, 회의 N개 배치 실행, 채점 보고서 생성까지 이어집니다
- [ ] replay 모드에서 회의 하나가 실시간 lane부터 프로젝트 분석까지 1분 안에 끝납니다(목표, 첫 실측으로 고칩니다)
- [ ] 같은 입력과 같은 프롬프트 버전이면 실시간 배치 경계가 같습니다
- [ ] 운영 ai에 Langfuse 의존이 남지 않고, 운영 활성 버전이 배포 커밋의 `prompts.yml`과 같습니다
- [ ] 배치 실행이 중간에 실패하면 멈춘 단계와 사유를 확인할 수 있습니다
- [ ] heymoa-lab의 환경 구성과 실행 지휘가 private 저장소에 있고 비밀값은 빠져 있습니다

## 구현 순서

```mermaid
flowchart LR
    A1082["APP-1082<br/>프롬프트 버전과 배포 등록"] --> A1083["APP-1083<br/>Langfuse 제거 · Grafana 관측"]
    A1082 --> A1084["APP-1084<br/>순차 배치 실행"]
    A1084 --> A1085["APP-1085<br/>채점과 보고서"]
    A1084 --> A1086["APP-1086<br/>운영 회의 데이터셋"]
    A1085 --> A1086
    A1087["APP-1087<br/>heymoa-lab 저장소 등록"]
```

| 이슈 | 제품 결과 | 선행 |
| -- | -- | -- |
| <issue id="a46a5067-b489-4be1-a0b9-1cdce6913cef" href="https://linear.app/minswon/issue/APP-1082/ai-db-프롬프트-버전과-배포-등록-경로">APP-1082</issue> | ai가 DB에서 프롬프트 버전을 읽고, lab은 후보를 올리고, 운영 활성 버전은 배포만 바꿉니다 | 없음 |
| <issue id="bba3b21a-12a6-4c86-bf2a-0da5286b5638" href="https://linear.app/minswon/issue/APP-1083/langfuse-제거와-grafana-프롬프트-버전-관측">APP-1083</issue> | Langfuse 의존이 사라지고 Grafana에서 버전별 호출·토큰을 봅니다 | <issue id="a46a5067-b489-4be1-a0b9-1cdce6913cef" href="https://linear.app/minswon/issue/APP-1082/ai-db-프롬프트-버전과-배포-등록-경로">APP-1082</issue> |
| <issue id="439ed0ad-ebb5-419b-b83b-692d5a060688" href="https://linear.app/minswon/issue/APP-1084/실시간-lane부터-프로젝트-분석까지-순차-배치-실행">APP-1084</issue> | 회의 한 벌을 운영 서비스 그대로 실시간 lane부터 프로젝트 분석까지 기다림 없이 돌립니다 | <issue id="a46a5067-b489-4be1-a0b9-1cdce6913cef" href="https://linear.app/minswon/issue/APP-1082/ai-db-프롬프트-버전과-배포-등록-경로">APP-1082</issue> |
| <issue id="234c036a-c26d-4d09-830e-30bc9d483481" href="https://linear.app/minswon/issue/APP-1085/배치-실행-채점과-단계별-보고서">APP-1085</issue> | lab 명령 하나로 실행·채점·보고서까지 나옵니다 | <issue id="439ed0ad-ebb5-419b-b83b-692d5a060688" href="https://linear.app/minswon/issue/APP-1084/실시간-lane부터-프로젝트-분석까지-순차-배치-실행">APP-1084</issue> |
| <issue id="4320fa57-9a7c-4172-ac56-20ebf1e62701" href="https://linear.app/minswon/issue/APP-1086/운영-회의-정제-데이터셋과-기록-경계-재생">APP-1086</issue> | 동의된 내부 운영 회의를 정제해 기록 경계와 규칙 경계로 재생합니다 | <issue id="439ed0ad-ebb5-419b-b83b-692d5a060688" href="https://linear.app/minswon/issue/APP-1084/실시간-lane부터-프로젝트-분석까지-순차-배치-실행">APP-1084</issue>, <issue id="234c036a-c26d-4d09-830e-30bc9d483481" href="https://linear.app/minswon/issue/APP-1085/배치-실행-채점과-단계별-보고서">APP-1085</issue> |
| <issue id="13d66885-fb1a-4d9a-ade0-d1e7af306aa4" href="https://linear.app/minswon/issue/APP-1087/heymoa-lab-github-private-저장소-등록">APP-1087</issue> | lab의 환경 구성과 실행 지휘가 private 저장소에 남습니다 | 없음 |

바로 시작할 수 있는 것은 <issue id="a46a5067-b489-4be1-a0b9-1cdce6913cef" href="https://linear.app/minswon/issue/APP-1082/ai-db-프롬프트-버전과-배포-등록-경로">APP-1082</issue>와 <issue id="13d66885-fb1a-4d9a-ade0-d1e7af306aa4" href="https://linear.app/minswon/issue/APP-1087/heymoa-lab-github-private-저장소-등록">APP-1087</issue>이고, <issue id="bba3b21a-12a6-4c86-bf2a-0da5286b5638" href="https://linear.app/minswon/issue/APP-1083/langfuse-제거와-grafana-프롬프트-버전-관측">APP-1083</issue>과 <issue id="439ed0ad-ebb5-419b-b83b-692d5a060688" href="https://linear.app/minswon/issue/APP-1084/실시간-lane부터-프로젝트-분석까지-순차-배치-실행">APP-1084</issue>는 <issue id="a46a5067-b489-4be1-a0b9-1cdce6913cef" href="https://linear.app/minswon/issue/APP-1082/ai-db-프롬프트-버전과-배포-등록-경로">APP-1082</issue> 뒤에 나란히 할 수 있습니다.

## 관련 문서

* PRD: docs `projects/PRO-59-lab-벤치마크와-프롬프트-API/prd.md`
* 프로젝트 문서: docs `projects/PRO-59-lab-벤치마크와-프롬프트-API/docs/README.md`
* 이슈 지도: docs `projects/PRO-59-lab-벤치마크와-프롬프트-API/docs/issue-map.md`
* Source: PRO-59 @ `ed90e5f`
````

## 프로젝트 메타데이터

```json
{
  "id": "P-APP-68",
  "uuid": "15763a54-6e06-42b0-92e8-c7d7d5bf77f7",
  "icon": null,
  "color": "#5e6ad2",
  "name": "[PRO-59] lab 벤치마크와 프롬프트 API",
  "url": "https://linear.app/minswon/project/pro-59-lab-벤치마크와-프롬프트-api-8f18542724c7",
  "resourceCount": 0,
  "createdAt": "2026-10-13T05:09:41.186Z",
  "updatedAt": "2026-10-13T11:14:59.596Z",
  "startedAt": null,
  "completedAt": null,
  "canceledAt": null,
  "startDate": null,
  "startDateResolution": null,
  "targetDate": null,
  "targetDateResolution": null,
  "priority": {
    "value": 0,
    "name": "No priority"
  },
  "labels": [],
  "initiatives": [],
  "lead": {
    "id": "3977c146-6f60-4340-89c5-9d1331c41711",
    "name": "이민형"
  },
  "leadTeam": {
    "id": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
    "name": "App",
    "key": "APP"
  },
  "status": {
    "id": "ec53fb0d-6101-4681-a6dc-d6b80eb59fba",
    "name": "Backlog",
    "type": "backlog"
  },
  "teams": [
    {
      "id": "bfbeed8f-6d5a-4f20-ace1-9465dfd9e139",
      "name": "App",
      "key": "APP"
    }
  ],
  "milestones": []
}
```
