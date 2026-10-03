# PRO-48 프로젝트 문서

갱신: 2026-10-03 · 기준 코드: heymoa-ai `origin/dev` @ `7e88aa35`, 채팅은 `origin/feat/app-605/agent-lane` @ `9d6570bf`

> PRD가 **무엇을 왜** 바꾸는지 정하고, 이 폴더가 **어떻게** 바꾸는지와 **어떻게 재는지**를 적는다. 상태·담당·일정은 [Linear](https://linear.app/minswon/project/pro-48-명제관계-온톨로지와-ai-workflow-품질-고도화-c91ebaa34884)가 정본이다.

## 어디부터 읽나

```mermaid
flowchart LR
    PRD["../prd.md<br/>무엇을 · 왜"] --> MAP["issue-map.md<br/>레인 → 이슈"]
    PRD --> MET["metrics.md<br/>무엇을 어떻게 재나"]
    MAP --> SPEC["../spec/APP-nnn/<br/>레인별 설계"]
    SPEC --> DES["설계 문서<br/>architecture · state · …"]
    DES -.-> HIS["history/<br/>09-14~18 원안"]
    DES -.-> RES["research/<br/>조사 자료"]
```

처음 읽는 사람은 **PRD → 이슈 지도 → 실험 지표** 세 장이면 프로젝트 전체를 안다. 레인 하나를 맡으면 그 레인의 spec으로 간다.

## 문서

### 지금 기준 (2026-10-03)

| 문서 | 답하는 질문 |
|---|---|
| [PRD](../prd.md) | 무엇을 왜 바꾸나, 언제 끝났다고 보나 |
| [이슈 지도](issue-map.md) | 레인마다 어떤 이슈가 있고 어떤 순서로 가나 |
| [실험 지표](metrics.md) | 레인마다 무엇을 어떤 데이터로 재고, 언제 채택하나 |

### 레인별 설계 (spec)

| spec | 레인 |
|---|---|
| [APP-600](../spec/APP-600/spec.md) · [APP-736](../spec/APP-736/spec.md) | ① 실시간 명제 |
| [APP-601](../spec/APP-601/spec.md) | ② 회의 관계 |
| [APP-603](../spec/APP-603/spec.md) | ② 회의 요약 |
| [APP-604](../spec/APP-604/spec.md) | ③ 프로젝트 분석 |
| [APP-605](../spec/APP-605/spec.md) | ④ 에이전트 채팅 |

각 spec 맨 위의 「현재 상태」 블록이 그 설계가 코드에 그대로 들어갔는지, 다르게 들어갔는지, 아직인지를 적는다.

### 설계 문서 (09-14~18에 쓰고 10-03에 코드와 맞춤)

| 문서 | 답하는 질문 |
|---|---|
| [architecture.md](architecture.md) | 관계 제안·재판정·이력 저장의 책임이 AI·server 사이에서 어떻게 나뉘나 |
| [state.md](state.md) | 관계 한 건이 제안·재확인·무효·철회·사람 판단 상태를 어떻게 오가나 |
| [data-flow.md](data-flow.md) | 명제 변화가 관계로 어떻게 전파되고 어디서 멈추나 |
| [erd.md](erd.md) | 관계 사건 이력과 현재 상태가 명제·승인 관계와 어떻게 이어지나 |
| [contract.md](contract.md) | 관계 사건과 이력 조회를 어떤 경계·실패 규칙으로 더하나 |
| [migration.md](migration.md) | 기존 관계를 사건 이력의 시작점으로 어떻게 옮기나 |
| [rollout.md](rollout.md) | 무엇을 어떤 순서로 켜고 되돌리나 |
| [observability.md](observability.md) | 어떤 신호로 운영을 보나 |
| [qa.md](qa.md) | 무엇을 어떻게 검증하나 |
| [integration.md](integration.md) | 외부 서비스(OpenRouter·Jev·Langfuse 등)를 어떻게 부르고 실패하면 어떻게 되나 |
| [security.md](security.md) | 읽기 범위, 회의 본문, 외부로 나가는 텍스트를 어떻게 지키나 |
| [issue-proposals/](issue-proposals/) | 09-14 레인별 변경안. 각 문서 머리에 채택·기각·미착수를 표시했다 |

각 문서 맨 위의 「현재 상태」 블록을 먼저 읽는다. 관계 원장처럼 **결정이 바뀐 곳**(server 원장 → heymoa-ai DB `relation_events`)은 본문에 표시했다.

### 기록과 조사

| 문서 | 무엇 |
|---|---|
| [history/prd-2026-09-18.md](history/prd-2026-09-18.md) | 처음 기획한 온톨로지·관계 생애주기·검색 설계 전문. 관계 생애주기 열린 결정의 원문이 여기 있다 |
| [history/lane-map-2026-09-14.md](history/lane-map-2026-09-14.md) | 처음의 8개 레인 지도 |
| [research/](research/) · [../research/](../research/) | 요구사항 검토, 평가 자료 검토, 추출·묶음 문헌 조사, 어휘·데이터 목록 |

## 이 문서들이 쓰는 이름

| 이름 | 뜻 |
|---|---|
| 레인(lane) | 한 갈래의 작업 단위. Linear 마일스톤 하나 |
| 명제 | 회의 중 실시간 분류가 뽑은 결정·할 일·이슈 같은 항목 |
| 분류 바퀴(cycle) | 발화 묶음을 한 번 분류하는 단위 |
| 배치 게이트 | 발화를 모아 한 번에 분류하려고 기다리는 문턱 |
| 작업 원장(`relation_events`) | 실시간 관계 사건을 덧붙여만 쌓는 heymoa-ai DB 표 |
| 정밀 판정 | 추출된 결정·할 일·현안을 다시 보고 버림·유지·종류 변경하는 단계(APP-773) |
| 탐색 agent | 채팅에서 찾기 → 고르기 → 한 걸음 조회 → 대조를 반복하는 하위 에이전트(APP-764) |
| 짝 검사(pair) | server·ai를 함께 띄워 계약대로 동작하는지 보는 검사 |
| 판정자 | 실험에서 결과에 등급을 매기는 모델. [실험 지표](metrics.md#3-판정자를-먼저-검증한다) 참고 |
