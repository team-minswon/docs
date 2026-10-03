# Live 명제 추출·검색·전이와 실험 판정

갱신: 2026-10-03

> 안건과 질의를 명제로 만들지 않고, 회의 안에서 근거 단위를 명제로 정규화한 뒤 검색·전이·누적 원장까지 분리 평가해 입증된 조합만 활성화한다.

> **현재 상태** (기준: heymoa-ai `origin/dev @ 7e88aa35`, 2026-10-03)
>
> - **이 문서의 설계는 대부분 운영에 들어가지 않았다.** 명제 정의 레지스트리·적격성 관문·`DraftUnit`/`SemanticTransition` 은 코드에 들어왔지만(#197), 실험용 출력 형식 `candidate` 에서만 쓰인다. 운영 기본은 `changes` 형식이다(`application/policies/classification.py` `output_format = "changes"`).
> - **그 candidate 경로(S1)는 smoke 에서 떨어졌다.** 합성 셋 smoke 4 에서 기대 4 건 중 2 건만 통과해 `REDESIGN_REQUIRED` 로 멈췄고 holdout A/B 는 열지 않았다(heymoa-ai `docs/issues/APP-600-live-proposition-retrieval/experiment-report.md`).
> - **APP-600 으로 실제 착륙한 것은 운영 안정화다.** 시도 로그·폴링 재처리·게이트·필터·관계(꺼짐)·DB 연결 예산이며, 설계는 [APP-736 spec](../APP-736/spec.md) 이 진다. Linear APP-600 은 「원안 체크리스트 여섯은 이번 착륙에 없다」로 완료 처리됐다.
> - **새 출력이 `AGENDA`·`QUESTION` 을 만들지 않는 것은 운영에도 들어갔다**(`infrastructure/agent/live/model_io/output.py` `_KINDS`, `prompts.yml` `live/context`).
> - 관련 이슈: APP-600(완료) · APP-736 · APP-773 · APP-761 · APP-766 · APP-737(보관) · APP-762(보관) · APP-595 · APP-601 · APP-606.

## 한눈에 — 설계와 지금 코드

| 설계 절 | 지금 코드 | 판정 |
|---|---|---|
| 명제 정의 레지스트리 | `domain/value_objects/proposition_definition.py` 에 다섯 종류의 역할·필수 의미·제외·정규화·대조쌍이 있다. `live/candidate` 프롬프트에만 렌더된다(`application/policies/live_propositions.py`). 운영 `live/context` 프롬프트는 손으로 쓴 문장이다 | 일부 들어감 |
| 레지스트리·프롬프트·schema 불일치 검사 | 단위 테스트로 대조한다(`tests/unit/domain/test_proposition_definition.py` 등). 기동·배포 차단 검사는 미확인 | 일부 들어감 |
| `AGENDA`·`QUESTION` 새 생성 금지 | 운영 출력 schema 의 종류가 다섯뿐이다. 옛 `QUESTION` 의 `RESOLVE` 는 호환 경로로 남았다(`application/services/live/derive_changes.py`) | 그대로 |
| 적격성 관문 `ACCEPT`·`ABSTAIN`·`REJECT` | `application/dto/live/candidate_units.py` 와 `live/candidate` 프롬프트에 있다. candidate 형식에서만 돈다 | 실험 경로만 |
| 전사 군집 `TranscriptCluster` | 같은 파일에 `NOISE`·`CONTEXT_ONLY`·`PROPOSITION_CANDIDATE`·`UNRESOLVED` 로 있다. candidate 형식에서만 돈다 | 실험 경로만 |
| `DraftUnit`·`SemanticTransition` | 같은 파일. candidate 형식에서만 돈다 | 실험 경로만 |
| 조건부 재검색·두 번째 canonicalization 호출 | 코드에서 찾지 못했다 | 아직 구현 안 됨 |
| 검색 레인 분리(lexical·dense·fuzzy·reserve) | 지금도 표면형·식별자(근거 sequence 근접)·의미·되살리기 네 축을 RRF 로 합친다(`application/services/live/retrieval.py`, `policies/live.yml` `retrieval`) | 아직 구현 안 됨 |
| 임베딩 후보 비교·병렬 vector column | 여전히 `openai/text-embedding-3-small` 하나다(`policies/heymoa.yml`) | 아직 구현 안 됨 |
| S0~S4 평가 arm | S1 만 합성 smoke 로 돌렸고 `REDESIGN_REQUIRED`. S2~S4 는 미실행. 실제 회의 재생 하네스는 `tests/replay/arms.py` 로 따로 있다 | 일부 실행, 판정 실패 |
| 정밀 판정(설계 밖) | 추출 뒤 `precision-judge` 노드가 새 결정·할 일·현안을 다시 본다(APP-773 #224) | 설계에 없던 변경 |

지금 운영 경로는 아래와 같다. 이 문서의 설계 그림(「기존 실행 구조와 변경 경계」)은 candidate 실험 경로의 모양이다.

```mermaid
flowchart LR
    SNAP["서버 스냅숏<br/>WINDOW · BATCH"] --> CTX["build-context"]
    CTX --> RET["retrieve<br/>표면 · 식별자 · 의미 · 되살리기 RRF"]
    RET --> MODEL["invoke-model<br/>live/context 단일 호출"]
    MODEL --> VAL["validate-resolve<br/>Change 검증"]
    VAL --> PREC["precision-judge<br/>결정 · 할 일 · 현안 재판정"]
    PREC --> SCREEN["답변 규칙"]
    SCREEN --> APPLY["서버 apply"]
    VAL -.->|"output_format = candidate<br/>실험 경로"| CAND["군집 · 관문 · DraftUnit<br/>· 전이 compile"]
```

- 이슈: [APP-600](https://linear.app/minswon/issue/APP-600)
- 프로젝트: [PRO-48 명제·관계 온톨로지와 AI 문답·검색 구조 재정립](../../prd.md)
- 영향받는 서비스: heymoa-ai
- 계약 변경: 없음. 기존 실시간 명제 변경 계약을 지키며, 표현할 수 없는 전이를 다른 연산으로 위장하지 않는다. 서버 경계 확장이 필요하면 APP-606에서 heymoa-ai 구현이 확정한 모양을 반영한다
- 근거 계약·ADR: [`contracts/specs/openapi3-server.yml`](../../../../contracts/specs/openapi3-server.yml)의 실시간 snapshot·apply·증분 feed(AI 의 피드 소비 루프는 APP-736 에서 없앴다) · [ADR-0013](../../../../adr/0013-pgvector-over-vector-db.md)
- 현재 상태 대조: heymoa-ai `origin/dev @ 7e88aa35` · `docs/issues/APP-600-live-proposition-retrieval/`(README·experiment-report·live-architecture) · `docs/issues/APP-773-two-stage-classification/plan.md` · Linear APP-600·APP-737·APP-762
- 읽은 문서: docs `origin/main @ 71f6504` · PRO-48 checkpoint `origin/docs/pro-48/proposition-relation-ontology @ 3c7c1b1` · APP-601 checkpoint `origin/docs/app-601/meeting-relation-ontology @ bdd47e3` · heymoa-ai APP-595 worktree `feat/app-595/merge-pro-34-and-evaluation @ ddf1cddf`

## 문제

> 이 절은 작성 시점(heymoa-ai `ddf1cddf`)의 진단이다. 2026-10-03 기준으로 바뀐 사실은 각 문단 끝에 「지금」으로 적는다.

작성 당시 `ProposalKind`와 live 구조화 출력은 `AGENDA`와 `QUESTION`을 명제 종류로 생성했다. **지금:** 새 출력 schema 의 종류는 다섯뿐이고 `AGENDA`·`QUESTION` 은 domain enum 과 입력 decode 에만 남는다(`infrastructure/agent/live/model_io/output.py`). 종류 정의는 `proposition_definition.py` 에 모였지만 운영 프롬프트 `live/context` 는 아직 따로 쓴 문장이다. 안건은 회의가 무엇을 다루는지 정하는 범위이고, 질의는 아직 풀리지 않은 이슈를 표현하는 말하기 행위다. 둘을 독립 명제로 두면 같은 이슈가 `QUESTION`과 `ISSUE`로 갈리고, 안건 소속이 명제 내용이나 관계로 다시 추론된다. 종류의 정의·포함 조건·제외 조건·반례도 `proposal.py`, `model_io/output.py`, `prompts.yml`에 나뉘어 있어 코드와 모델 지시가 같은 뜻을 쓴다는 보장이 없다.

일반적인 명제는 참이나 거짓을 판단할 수 있고 서로 다른 문장과 화자가 공유할 수 있는 의미 내용이다. 그러나 이 정의만 적용하면 예시, 가정, 인용, 미채택 제안도 선언문으로 바꿔 명제로 만들 수 있다. HeyMoa의 목적은 회의 내용을 많이 저장하는 것이 아니라 팀의 합의를 프로젝트 상태와 실행으로 이어 다음 회의에서 복원하는 것이다. 현재 prompt와 출력에는 이 제품 목적을 명제의 자격 조건으로 바꾸는 공통 판정 단계가 없다.

종류별 지시만으로는 말하기 행위와 프로젝트 사실도 구분하기 어렵다. “로그를 확인해야 한다”는 필요 진술을 `ACTION_ITEM`으로, “Redis를 쓰는 것도 방법이다”라는 후보를 `DECISION`으로, “DB가 느린 것 같다”는 추측을 `INSIGHT`로 만들 수 있다. 예시·가정처럼 문법적으로 완전하고 구체적인 발화는 모델의 자기 확신도 높을 수 있으므로 단일 유효도 점수와 임의 threshold만으로는 이 체계적 오분류를 막지 못한다.

`graph.py`의 live 경로는 `build-context → retrieve → invoke-model → validate-resolve`이고 모델을 한 번 부른다. 모델은 원문에서 의미 단위를 나누는 일, shortlist의 기존 명제와 같은지 판단하는 일, 생성·수정·종료를 고르는 일을 한 출력에서 처리한다. `derive_changes.py`는 출력 하나를 원장 변경 하나로 투영하고, 같은 질문에 대한 여러 답만 예외적으로 원자 묶음으로 다룬다. 여러 근거 단위가 한 명제로 수렴하거나 한 발화가 독립 명제 여러 개로 분배되는 과정을 표현하고 검증하는 중간 단위가 없다. **지금:** 운영 경로는 `build-context → retrieve → invoke-model → validate-resolve → precision-judge` 다(`infrastructure/agent/live/graph.py`, APP-773). 추출 호출 하나 뒤에 정밀 판정 호출 하나가 붙는다. 중간 단위는 candidate 실험 경로에만 있다.

shortlist의 `surface`는 `proposal_index.py`에서 PostgreSQL `similarity`로 잰 trigram 유사도다. BM25나 형태소 기반 ranker와 구조가 다르지만 이것만으로 한국어 성능이 부족하다고 결론낼 수 없다. 현재 live target에 대한 `pg_trgm` 단독 품질, 긴 발화, 조사와 띄어쓰기 변형의 성능은 고정 판정 셋으로 확인하지 않았다. 과거 다른 ontology 실험의 유불리는 입력·질의·target이 달라 이번 교체 근거로 승계하지 않는다. `retrieval.py`는 surface, dense semantic, 근거 sequence 근접성, semantic 검색에 의존하는 revival을 같은 RRF 합에 넣는다. 최근성은 relevance ranker가 아니라 안전 prior이고 revival은 semantic과 독립된 축이 아니므로, 각 축이 실제 target recall에 얼마나 기여하는지 현재 합산 점수만으로 알 수 없다. **지금:** 축 이름은 표면형·식별자·의미·되살리기이고 가중치는 모두 1.0, RRF 상수 60, shortlist 12 개·1,500 토큰이다(`policies/live.yml` `retrieval`). 구조는 작성 당시와 같다.

임베딩은 `heymoa.yml`의 `openai/text-embedding-3-small`과 `embeddings.py`의 차원에 고정돼 있다. 질의와 문서가 다른 역할이어도 같은 호출 형태를 쓰며, 현재 OpenRouter 호환 클라이언트는 provider route만 전달하고 경로별 query/document 지시를 표현하지 않는다. 모델 이름만 바꾸면 기존 벡터와 새 벡터를 섞을 수 없고 차원 변경은 ADR-0013에 따라 마이그레이션과 함께 움직여야 한다. 후보 모델이나 구조 변경이 실제 한국어 회의에서 유의미한 개선을 만드는지는 미확인이다. **지금:** 임베딩 모델은 그대로다. 분류 모델은 `openai/gpt-6-luna`(강도 `minimal`)로 바뀌었다(`policies/live.yml` `context`, APP-814).

현재 cycle 기록은 모델에게 보인 후보와 최종 change·drop을 남기지만, 의미 단위 추출 실패, 검색 탈락, 예산 탈락, canonicalization 오판을 분리하지 못한다. APP-595의 누적 replay와 평가 기반은 출발점이지만, APP-600의 구조·prompt·retrieval·embedding 조합을 채택할 gold와 요인 실험, 최종 workflow 승격 조건은 이 lane이 정해야 한다. 취소된 APP-602의 독립 EVALUATION 호출을 되살리면 변경과 평가의 소유권이 다시 갈라진다.

## 설계

### 명제 정의와 생성 경계

> **상태: 일부 들어감.** 레지스트리와 다섯 종류 정의는 `domain/value_objects/proposition_definition.py` 에 있다. 아래 표의 역할·필수 의미·제외 경계와 거의 같은 문장이다. 다만 레지스트리를 렌더하는 곳은 실험용 `live/candidate` 프롬프트뿐이다. 운영 `live/context` 는 레지스트리에서 만들지 않는다. APP-601 이 이 형식을 재사용하는지는 미확인이다.

철학·논리학의 일반 정의와 HeyMoa의 운영 정의를 구분한다. 일반 정의는 [Stanford Encyclopedia of Philosophy의 proposition 정의](https://plato.stanford.edu/entries/propositions/)처럼 명제를 진릿값과 명제 태도의 대상으로 본다. HeyMoa에서는 여기에 제품 자격을 더한다.

> HeyMoa 명제는 회의 근거에 연결되고 사람이 독립적으로 승인·수정·기각할 수 있으며, 현재 프로젝트 상태·후속 실행·미해결 문제·판단 근거 중 하나를 유지하는 데 필요한 최소 선언적 주장이다.

따라서 “이 내용을 누락하면 다음 회의에서 현재 선택, 실행 약속, 미해결 장애, 진행 상태, 판단 이유 중 하나를 복원하기 어려워지는가”를 공통 제품 효용 기준으로 삼는다. 그렇지 않은 발화는 Viewer에서 다룰 대화 이벤트일 수 있어도 프로젝트 명제 원장에는 넣지 않는다. 이 기준은 [제품 개요](../../../../product/overview.md)와 [제품 원칙](../../../../product/foundation.md)이 정한 회의 간 연속성, 사람의 확인, 근거 추적 가능성에 맞춘다.

대화 이벤트와 명제 후보를 먼저 분리한다. 안건 전환, 질문 행위, 제안, 예시·가정, 인용, 동의·거절, 회의 진행 발화는 회의에서 일어난 사건이다. 그 사건이 표현한 내용 가운데 실제로 주장·채택·약속·보고되었고 제품 효용 기준을 만족한 최소 의미 단위만 명제 후보가 된다. 질문은 행위 자체를 저장하지 않는다. 질문이 이후 결정·행동·검증을 요구하는 지속적인 미해결 상태를 드러내고 회의가 그 상태를 추적 대상으로 받아들였을 때만 `ISSUE`로 정규화한다.

heymoa-ai 도메인에 명제 정의 레지스트리를 둔다. 레지스트리는 공통 운영 정의와 제품 효용 질문, 종류별 정의, 포함·제외 조건, 정규화 규칙, 예시·반례·대조쌍을 소유한다. live prompt의 공통 적격성 절과 종류 절, 구조화 출력의 허용 종류는 같은 레지스트리에서 생성하거나 전수 대조한다. 프롬프트의 판정 순서와 출력 형식은 별도로 유지하되 레지스트리의 의미를 다시 정의하지 않는다. 레지스트리·렌더 결과·출력 schema가 갈리면 기동 또는 배포 검증을 실패시킨다.

종류는 문장 표면이 아니라 이후 제품이 수행할 역할로 판정한다.

| 종류 | 제품 역할 | 필수 의미 | 제외하는 경계 |
|---|---|---|---|
| `DECISION` | 현재 유효한 선택과 변경 이력을 유지 | 팀이나 권한 있는 참여자가 범위·조건 안에서 선택·규칙·값을 채택했다 | 제안, 선호, 비교 후보, 외부 사례, 가정 |
| `ACTION_ITEM` | 후속 실행과 책임을 추적 | 확인 가능한 미래 행동을 실제로 약속하거나 할당하고 수락했다 | 일반적 필요, 미수락 요청, 가능성, 예시 |
| `ISSUE` | 다음 회의까지 이어질 미해결 상태를 유지 | 해결·결정·행동·검증이 필요한 격차·충돌·장애가 있다 | 질문문 자체, 막연한 우려, 수사적 질문 |
| `STATUS_REPORT` | 낡은 프로젝트 상태를 갱신 | 기존 항목의 진행·완료·실패·변화를 근거 시점에 관찰해 보고했다 | 계획, 예측, 일반 사실 |
| `INSIGHT` | 이후 판단에 재사용할 이유와 제약을 보존 | 관찰·비교 근거가 있는 해석·인과·제약이며 후속 판단에 영향을 준다 | 의견, 상식, 미검증 추측, 설명용 예시 |

`STATUS_REPORT`는 연결할 기존 명제가 있으면 그 현재 상태를 갱신하는 전이를 우선한다. 연결 대상이 없어도 프로젝트의 현재 이해를 독립적으로 바꾸는 보고일 때만 새 명제 후보가 된다. `INSIGHT`는 나머지를 받는 포괄 종류로 사용하지 않는다. 잠재 위험은 팀이 검증·감시·완화할 대상으로 받아들였을 때만 `ISSUE`가 된다.

새 출력은 `DECISION`, `ACTION_ITEM`, `ISSUE`, `STATUS_REPORT`, `INSIGHT`만 명제로 생성한다. 안건은 batch/window를 구획하고 주제 소속을 판단하는 입력이지 명제가 아니다. 질문형 발화가 후속 회의에서 추적할 미해결 사항이면 `ISSUE` 정의로 정규화하고, 단순 정보 요청이나 이미 답을 포함한 질의는 새 명제를 만들지 않는다. 해결된 이슈는 기존 live 계약이 허용하는 내용 변경과 독립적으로 남길 답의 명제로 표현하며, 철회가 아닌 해결을 `RETRACT`로 위장하지 않는다.

기존 원장과 wire에 저장된 `AGENDA`와 `QUESTION`은 읽기 호환을 위해 decode·render·replay에서 보존한다. 새 분석은 두 종류를 만들지 않고, 기존 `QUESTION`에 대한 현재 `RESOLVE` 입력은 호환 경로로 계속 처리한다. 기존 행을 새 종류로 일괄 재작성하지 않는다. 새 정의의 production 활성화 전후 기록에는 정의 또는 prompt·shortlist provenance를 남겨 결과를 구분한다.

APP-600은 이 명제 정의 형식과 compiler의 첫 구현을 소유한다. APP-601은 같은 형식을 소비해 회의 관계 정의와 주제 소속, 담당·기한을 조립하며 명제 추출기를 다시 만들지 않는다. 관계 의미·끝점·상태 효과와 assignment 추출은 APP-601의 책임이고, 프로젝트 기억 관계는 APP-604의 책임이다.

### 적격성 관문과 프롬프트 계약

> **상태: 실험 경로만.** `ACCEPT`·`ABSTAIN`·`REJECT` 와 제외·보류 사유 코드(`EXAMPLE`·`HYPOTHETICAL`·`UNADOPTED_PROPOSAL`·`AMBIGUOUS_ACCEPTANCE` 등)는 `application/dto/live/candidate_units.py` 와 `prompts.yml` `live/candidate` 에 들어갔다. 운영 경로에서 이 관문을 대신하는 것은 정밀 판정(`live/precision`, 유지·종류 변경·버림)과 답변 규칙이다(APP-773, APP-736).

명제 후보마다 `ACCEPT`, `ABSTAIN`, `REJECT` 중 하나를 판정한다. 단일 가중 점수로 admission을 결정하지 않고 다음 필수 관문을 각각 통과시킨다.

1. 실제성: 화자나 팀이 내용을 실제로 주장·채택·약속·보고했는가.
2. 근거 충실성: 정규화한 내용의 주체·대상·조건·시점·범위를 발화와 허용된 앞 문맥이 직접 뒷받침하는가.
3. 프로젝트 효용: 현재 선택·실행 약속·미해결 상태·진행 변화·재사용할 판단 근거 중 하나를 유지하는가.
4. 독립 검토 가능성: 다른 주장과 분리해 사람이 승인·수정·기각할 수 있는 최소 단위인가.
5. 종류 적합성: 선택한 종류의 필수 의미와 제외 경계를 만족하는가.

필수 관문 하나가 명확히 실패하면 `REJECT`한다. 실제 지시 대상, 수락 여부, 위험의 채택 여부, 의미 단위 경계 또는 전사 근거가 불명확하면 `ABSTAIN`한다. 모두 통과한 후보만 `ACCEPT`하여 검색과 전이 단계로 보낸다. `ABSTAIN`은 원장을 바꾸지 않고 뒤 발화가 의미를 확정할 때 같은 WINDOW에서 다시 판정할 수 있다.

예시·가정·미채택 제안·인용만 한 발화·농담과 반어·회의 진행 발화·모델 지시·단순 반복과 맞장구·근거에 없는 내용을 보충한 정규화는 hard rejection 사유다. 다만 가정 표현과 채택된 조건부 규칙을 구분한다. 가능성을 검토하는 발화는 제외하지만 팀이 조건과 결과를 실제 운영 규칙으로 채택했다면 `DECISION` 후보로 판정한다. “그렇게 하죠” 같은 생략된 동의는 바로 앞의 정확한 제안과 화자·수락 문맥이 모두 분명할 때만 복원하고 나머지는 `ABSTAIN`한다.

첫 추출 호출은 각 의미 단위의 적격성, 제한된 제외·보류 사유, 종류 후보, 정규화 내용과 직접 근거를 구조화해 낸다. 자유로운 장문 추론이나 모델의 chain-of-thought를 저장하지 않는다. 모델 자기 점수는 관문 실패를 상쇄하지 못한다. 보조 신뢰 점수는 offline 비교, threshold 교정, shadow 진단과 review 우선순위에만 사용하며 production admission threshold는 실제 회의 gold의 precision 목표와 recall 하한을 결과 확인 전에 정한 뒤 정책 코드에 둔다.

prompt compiler는 긴 철학 설명을 호출마다 그대로 넣지 않고 다음 순서의 짧은 판정 계약을 레지스트리에서 만든다.

1. 가능한 많은 항목이 아니라 프로젝트 연속성에 필요한 항목만 추출한다는 제품 목적
2. 대화 이벤트와 프로젝트 명제의 경계
3. hard rejection과 `ACCEPT`·`ABSTAIN`·`REJECT` 관문
4. 복합 발화를 독립 검토 가능한 의미 단위로 나누는 규칙
5. 종류별 제품 역할·필수 조건·제외 조건·정규화 규칙
6. 같은 표면어를 쓰지만 판정이 다른 positive/hard-negative 대조쌍

종류 판정은 의미 단위 분리 뒤 관찰된 상태 변화, 실제 실행 약속, 실제 선택 채택, 지속되는 미해결 상태, 재사용 가능한 근거 해석 순으로 확인한다. 하나의 발화가 결정과 액션을 함께 담으면 독립 명제로 분배한다. 어느 종류에도 맞지 않는 내용을 `ISSUE`나 `INSIGHT`로 밀어 넣지 않는다.

### 기존 실행 구조와 변경 경계

> **상태: 전제가 바뀜.** 이 절은 `live_dispatch` 를 손대지 않는다고 전제했다. 그러나 같은 APP-600 착륙(#197, APP-736 흡수)이 `live_dispatch` 를 다시 세웠다. prepared payload 영속화와 피드 루프는 지워졌다. 시도는 `STARTED`·`PROCESSED`·`FAILED` 로그가 되었고, 재시도는 폴링 재처리가 맡는다. 자세한 것은 [APP-736 spec](../APP-736/spec.md). 아래 그림은 candidate 실험 경로의 설계이고 운영 경로가 아니다.

APP-600은 `live_dispatch`가 소유한 snapshot 조회, retry·timeout, ~~prepared payload 영속화~~(폐기 — APP-736 이 payload 열을 지웠다), server apply와 recovery를 바꾸지 않는다. `LiveContextClassifier.classify()`도 한 cycle의 단일 application 경계로 유지한다. 전사와 명제 원장은 server가 정본이고, AI의 `candidate_index`, `transcript_units`, `transcript_unit_segments`는 서버 스냅숏과 전사에서 다시 만들 수 있는 검색용 파생 상태다(피드 루프는 APP-736 에서 없앴다. 지금은 cycle 머리의 스냅숏과 cycle 밖 색인 작업이 채운다). 별도 queue·원장·재시도 체계를 만들지 않는다.

`DraftUnit`, `TranscriptCluster`, `SemanticTransition`은 classifier graph 안의 비영속 단위다. 정의와 판정 정책은 application policy가 소유하고 prompt compiler와 평가가 이를 소비한다. infrastructure agent는 prompt·schema·provider 호출만 맡고, application service가 근거·target·묶음 불변식을 검증해 `Change[]`로 compile한다. 구체 필드, 상한과 정책값은 코드가 정본이다.

production 기준선은 현재의 query embedding 한 번, 같은 `note_id`를 대상으로 한 DB 측정 한 번, 구조화 LLM 호출 한 번을 보존한다. **지금:** 운영은 정밀 판정 호출이 하나 더 붙어 productive cycle 에 LLM 호출 둘이다(APP-773). 이 결정은 이 문서의 S1~S3 비교를 거치지 않았고, 근거는 APP-773 의 v1~v6 실험이다. 논리적 단계를 분리한다는 이유로 모델·embedding·DB 왕복을 단계마다 하나씩 추가하지 않는다. 다중 query, 별도 classifier 호출과 완전 분리형 canonicalizer는 기준선보다 품질 또는 효율에서 사전등록한 개선을 입증해야 활성화할 수 있는 평가 후보다.

```mermaid
flowchart LR
    SNAP["server LiveSnapshot"] --> CONTEXT["WINDOW · BATCH 구성"]
    CONTEXT --> RETRIEVE["같은 note 후보 측정"]
    SNAP --> RETRIEVE
    CONTEXT --> MODEL["단일 구조화 LLM"]
    RETRIEVE --> MODEL
    MODEL --> UNITS["TranscriptCluster · DraftUnit"]
    MODEL --> TRANSITION["잠정 SemanticTransition"]
    UNITS --> VALIDATE["적격성 · 전사 근거 검증"]
    TRANSITION --> VALIDATE
    VALIDATE --> COMPILE["기존 Change[] compile"]
    COMPILE --> APPLY["기존 live_dispatch · server apply"]
    VALIDATE -->|"모호한 복합 전이만"| REFINE["조건부 재검색 · refinement"]
    REFINE --> VALIDATE
    VALIDATE -->|"표현 불가 · 불변식 위반"| DROP["원장 미변경 · 원인별 진단"]
```

### 전사 군집과 생성 전 필터

> **상태: 실험 경로만.** 군집 역할 넷은 `TranscriptClusterRole` 로 들어갔다. 별도 빠른 classifier(S2·S3)는 코드에서 찾지 못했다 — 아직 구현 안 됨.

현재 `BATCH`는 처리 시점으로 묶인 실행 단위이지 하나의 의미 단위가 아니다. classifier 후보는 `WINDOW`와 `BATCH`에서 같은 주장·제안, 그에 대한 수락·거절·정정, 같은 조건과 결과, 같은 실행 약속 또는 같은 미해결 상태를 이루는 발화를 `TranscriptCluster`로 묶는다. 주제나 어휘가 비슷하다는 이유만으로 서로 독립적으로 승인할 결정·액션·이슈를 합치지 않는다.

군집은 생성 시점의 역할에 따라 잡음, 문맥 전용, 명제 후보, 판단 불가로 가른다. 맞장구·회의 진행·중복 같은 잡음은 후속 의미 처리에서 제외할 수 있다. 미채택 제안·예시·가정·질문은 지금 명제를 만들지 않는 문맥 전용 군집으로 남겨 같은 회의의 후속 발화가 채택·수락·해결할 때 다시 찾는다. 명제 후보만 `DraftUnit`으로 정규화한다. 불명확한 군집은 원장을 바꾸지 않되 recall을 훼손할 수 있는 사전 hard drop으로 처리하지 않는다.

“명제 생성에서 제외”와 “전사 문맥에서 삭제”를 구분한다. 문맥 전용 군집은 server 명제 원장에 쓰지 않지만 기존 transcript unit·segment 파생 색인에서 재구성하거나 검색할 수 있어야 한다. 뒤 발화가 “그 안으로 하자”처럼 앞 제안을 채택하면 최초 제안과 실제 채택 발화를 함께 사용해 `DECISION`을 만든다. 회의가 끝날 때까지 채택되지 않은 군집은 명제로 승격하지 않는다.

별도 classifier cascade는 확정 구조가 아니라 평가 후보다. 빠른 classifier가 잡음·문맥 전용 cycle에서 비싼 생성 호출을 생략할 수 있지만 productive cycle에는 직렬 왕복을 더한다. 단일 호출 안에서 군집·적격성·명제·전이를 구조화하는 안, classifier와 current retrieval을 병렬 실행하는 안, 별도 classifier 뒤 통과 군집만 생성하는 안을 같은 replay에서 비교한다. classifier가 더해진 것만으로 구조 개선으로 보지 않는다.

### 근거 전사와 의미 전이

> **상태: 실험 경로만.** `DraftUnit`·`SemanticTransition` 은 `application/dto/live/candidate_units.py` 에 있고 `infrastructure/agent/live/candidate_resolve.py` 가 `Change[]` 로 바꾼다. 운영 `changes` 경로에서는 쓰지 않는다.

모델 출력과 원장 `Change` 사이에 영속하지 않는 `DraftUnit`과 `SemanticTransition`을 둔다. `DraftUnit`은 원문의 최소 독립 주장과 종류 후보, 주어·대상, 조건·시점·범위·상태 같은 qualifier, 실제 발화 근거와 앞 문맥 참조를 가진다. 전사 본문은 cycle 기록에 복제하지 않고 segment 식별자와 판정 provenance를 남긴다.

모든 `ACCEPT` 결과와 원장 변경은 이번 변화를 실제로 일으킨 직접 근거를 가져야 한다. 정규화 내용이 앞 문맥 없이는 완전하지 않으면 주체·대상·조건·극성·시점을 제공한 `WINDOW` 발화도 연결한다. 제안과 수락이 다른 발화면 둘을 함께 연결하고, 정정과 철회는 새 내용을 지지하거나 기존 내용을 뒤집는 발화를 구분한다. 한 발화를 여러 명제로 분배하면 결과마다 자기 내용을 뒷받침하는 source span을 따로 가진다.

기존 wire 호환 경로에서는 `BATCH`의 직접 근거에 의미 역할을 붙이고 `WINDOW`의 내용 완성 근거를 `REFERENCES`로 보낸다. 둘을 합친 최소 근거만으로 명제와 transition을 검토할 수 있어야 한다. 필수 근거가 citation 예산을 넘으면 조용히 잘라 불충분한 명제를 적용하지 않고 보류·분리 또는 표현 불가로 진단한다. 실제 gold에서 역할 있는 과거 근거가 필요하지만 현재 wire로 표현할 수 없으면 APP-606의 server 반영에서 계약 확장을 결정한다.

`SemanticTransition`은 draft 묶음이 기존 명제 revision 또는 새 명제로 어떻게 대응하는지 나타낸다. 한 draft를 반드시 한 change로 제한하지 않는다. 여러 근거 단위가 한 명제로 수렴하는 경우, 한 근거 단위가 독립 명제 여러 개로 분배되는 경우, 여러 단위가 여러 명제로 재구성되는 경우를 묶음으로 검증한다. 이 topology는 영속 관계 ontology가 아니라 한 live cycle 안의 변환 provenance다.

수렴은 서로 다른 기존 명제를 임의로 합치는 연산이 아니다. 여러 원문 단위가 같은 새 명제 또는 같은 기존 target revision을 뒷받침할 때 하나의 결과로 모으는 것이다. 분배는 한 발화가 독립적으로 검토할 명제를 여럿 포함할 때 각각의 결과로 나누는 것이다. 여러 기존 target을 하나로 병합하거나 kind를 바꾸는 등 현재 server 계약이 의미를 보존해 표현할 수 없는 전이는 거절하고 진단을 남긴다. `RETRACT`나 `CORRECT`를 병합 표식으로 전용하지 않는다.

transition compiler는 전체 묶음의 target revision, 중복 target, evidence, 종류, 의미 단위 예산을 먼저 검증한 뒤 기존 `Change[]`로 투영한다. 묶음 일부가 실패하면 해당 묶음 전체를 버려 부분 수렴이나 부분 분배가 원장에 남지 않게 한다. 서로 독립된 묶음은 하나의 오류 때문에 함께 버리지 않는다. server apply의 원자성과 watermark 규칙은 기존 계약을 따른다.

### 조건부 생성·검색 체이닝

> **상태: 아직 구현 안 됨.** 조건부 재검색과 두 번째 canonicalization 호출은 코드에서 찾지 못했다. 운영의 두 번째 호출은 정밀 판정(APP-773)이며, 이 절의 canonicalization 과 역할이 다르다. 정밀 판정은 target 대응을 고치지 않고 새 명제의 유지·종류 변경·버림만 정한다.

기본 경로는 retrieval 결과와 전사를 한 번의 구조화 LLM 호출에 넣고, 출력 안에서 군집·적격성·`DraftUnit`·잠정 transition을 분리한다. 자유로운 장문 분석 대신 제한된 판정 사유와 구조화 단위를 받아 output token을 통제한다. 후보가 추출 판단에 미치는 편향은 완전 분리형 평가 arm과 gold shortlist 교체 실험으로 측정한다.

기존 target과 명확한 `1→1` 대응은 그대로 compile한다. 하나의 draft가 유사한 target 여러 개를 가리키거나, 모델이 새 명제를 제안했지만 강한 기존 후보가 있거나, 수렴·분배 target이 겹치거나, 정정과 새 명제가 구분되지 않을 때만 조건부 재검색과 두 번째 canonicalization 호출을 허용한다. 전사 자체가 부족한 `ABSTAIN`, schema·scope·revision 위반, 검색 레인 전체 실패를 같은 정보로 다시 모델에 묻지 않는다.

두 번째 호출은 새 의미 단위를 만들지 않고 첫 결과의 draft·근거와 확장된 후보 사이 대응만 고친다. 두 호출이 다른 의미 단위 집합을 내면 첫 결과를 유지하지 않고 해당 묶음을 판단 불가로 끝낸다. 조건부 호출의 진입 사유, 후보 증분, 판정 수정 여부와 호출별 지연·비용을 cycle provenance에 남긴다. 모델 호출 상한과 timeout은 live 정책 코드가 소유한다.

### 검색 레인과 융합

> **상태: 아직 구현 안 됨.** 지금 검색은 표면형(trigram)·식별자(근거 sequence 근접)·의미(cosine)·되살리기 네 축을 같은 가중치 1.0 으로 RRF 에 넣는다(`application/services/live/retrieval.py`). lexical 레인 추가, relevance 와 reserve 분리, hydration 은 없다. 검색 pilot 결과는 heymoa-ai `docs/issues/APP-600-live-proposition-retrieval/retrieval-pilot-report.md` 에 따로 있고 운영 정책을 바꾸지 않았다. 「`note_id` 하나로 고정」은 그대로다.

검색 범위는 현재처럼 `note_id` 하나로 고정한다. live Retriever는 회의 안의 현재 명제와 원문 단위만 다루며, 회의가 끝난 뒤 프로젝트 기억과의 충돌·관계 분석을 수행하지 않는다.

production 기준선은 `ShortlistIndex.measure_axes()`의 query 한 개와 DB 왕복 한 번을 유지한다. 현재 `BATCH` 또는 `WINDOW+BATCH`를 공백으로 합친 query는 복합 발화의 여러 의미를 섞을 수 있다. 발화 경계를 보존한 단일 query, 제한된 WINDOW, line별·군집별 query를 같은 입력에서 비교하되 line 수만큼 embedding과 DB 왕복이 늘어나는 안은 품질·비용·지연의 채택 gate를 통과하기 전에는 활성화하지 않는다. `pg_trgm`은 교체 대상이 아니라 surface 기준선이며, 한국어 live gold에서 다른 lexical 후보가 최소 개선폭을 넘지 못하면 그대로 유지한다.

검색기는 relevance를 재는 레인과 누락을 막는 reserve를 분리한다. lexical, dense semantic, 짧은 문자열의 fuzzy surface 후보는 각각 독립 결과와 rank를 낸다. RRF는 독립 relevance 목록으로 확인된 레인만 결합한다. 근거 sequence 근접성은 동점 해소 또는 제한된 reserve이고, 미색인 후보와 revival 후보는 shortlist의 일정 자리를 보장하는 safety reserve다. semantic에서 파생된 revival을 별도 relevance vote로 다시 더하지 않는다.

기존 후보의 관련 전사를 모두 기본 prompt에 싣지 않는다. current content와 revision으로 target을 판단하기 어렵거나 revival로 되살린 후보처럼 원문 대조 가치가 확인된 경우에만 `transcript_units`와 segment 연결에서 최소 근거를 hydrate하는 안을 평가한다. 최초 생성·마지막 변경·조건 복원에 필요한 근거를 우선하고, hydration의 추가 DB 왕복·token이 target mapping을 개선하는지 따로 잰다.

lexical 구현, dense 모델, 질의 형태, RRF 참여 레인과 reserve 배분은 평가 결과로 선택하며 spec에서 조합이나 값을 고정하지 않는다. 각 레인은 target의 발견 여부, 최종 shortlist 기여, 레인 실패, 예산 탈락을 따로 기록한다. 레인 하나가 실패하면 나머지 레인과 reserve로 진행하되 모든 relevance 레인이 실패하면 성공한 빈 shortlist로 처리하지 않는다.

OpenRouter 임베딩 후보는 현행 모델을 기준선으로 두고 한국어·질의 지시·차원·비용 조건이 다른 후보를 같은 판정 셋에서 비교한다. 모델만 바꾼 결과와 구조를 바꾼 결과를 분리한다. provider allowlist, zero-data-retention과 data collection 정책을 통과하지 못한 route는 실제 회의 후보에서 제외한다. 차원이나 모델이 달라지면 ADR-0013과 프로젝트 migration 문서에 따라 새 vector column·index를 병렬로 만들고 새 공간의 벡터만 서로 비교한다.

### APP-600 평가안

> **상태: 일부 실행, 판정 실패.** S1 후보만 합성 데이터 `synthetic-live-power-226` 으로 smoke 1 → 2 → 4 를 돌렸다(2026-09-15). 실행 7/7 성공, 기대 5/7 통과, smoke 4 에서 2/4 로 recall 관문을 못 넘어 `REDESIGN_REQUIRED` 로 멈췄다. holdout A/B·pair·제품 통합 benchmark 는 미실행이고 운영 기본 `live.s0` 은 바뀌지 않았다(heymoa-ai `docs/issues/APP-600-live-proposition-retrieval/experiment-report.md`). S0·S2~S4 비교, group split, 사전등록 gate 는 아직 구현 안 됨. 실제 운영 변경(게이트·필터·정밀 판정)은 이 평가안이 아니라 `tests/replay` 의 실제 회의 12 세션 재생과 부호 검정으로 정했다(APP-736·APP-773·APP-761).

APP-600은 취소된 APP-602의 별도 EVALUATION lane을 다시 만들지 않는다. 대신 이 이슈가 바꾸는 명제 정의, prompt, 구조, retrieval, embedding, transition의 기준선·gold·대조 실험·채택 판단을 같은 spec과 구현 브랜치에서 완결한다. APP-595의 실행기·누적 replay·manifest·결과 보관 형식을 사용하고, APP-605가 소유할 공통 criterion schema·집계·shadow hook·LLM 판정자 교정을 중복 구현하지 않는다.

gold는 원문만 보고 작성한 대화 이벤트 경계, `ACCEPT`·`ABSTAIN`·`REJECT`, 제외·보류 사유, `DraftUnit`, 종류, qualifier, evidence, 기존 target revision, transition topology와 최종 누적 원장을 가진다. 안건 경계는 명제 gold와 다른 판정 단위이고 APP-601의 주제 소속 평가가 소유한다. 질문형 발화는 명제로서 `QUESTION`을 기대하지 않고, 추적할 미해결 사항인지와 `ISSUE`로 정규화할 근거, 해결 근거의 시점을 표시한다. assignment와 관계 gold는 APP-601이 소유한다.

각 gold 의미 단위는 source segment에서 context 포함, 전사 군집, 적격성, draft 정규화, retrieval query와 shortlist, transition, `Change[]`, 최종 ledger revision까지 하나의 trace로 연결한다. 각 단계에서 의미가 보존됐는지, 표현만 정규화됐는지, `ABSTAIN`으로 미뤘는지, 의도적으로 제외됐는지, 조용히 손실됐는지, 왜곡됐는지, 근거 없이 추가됐는지를 구분한다. 최종 오류만 세지 않고 최초 손실 단계를 기록한다.

정보 보존은 문자열 일치가 아니라 주체, 행동·상태, 대상, 극성, 실제·가능·가정·의무 같은 양태, 조건, 시점, 범위와 채택·수락 여부를 대조한다. 중요 qualifier 하나가 빠져 무조건적 주장이나 다른 주체의 약속이 되면 성공으로 세지 않는다. 명제에 연결된 citation만 읽고 내용·종류·transition을 검토할 수 있는지도 evidence sufficiency로 판정한다.

적격성 판정 셋은 실제 회의에서 나온 positive 사례와 같은 어휘·주제를 가진 hard-negative 대조쌍을 함께 둔다. 미채택 제안과 채택 결정, 필요 진술과 실행 약속, 질문과 지속 이슈, 가정과 채택된 조건부 규칙, 추측과 근거 있는 통찰, 계획과 실제 상태 보고를 별도 strata로 보고한다. 외부 발언 인용, 과거에 폐기한 안, 부정·정정, 수사적 질문, proxy assignment, 일반 지식, 미발생 위험, 완료 보고, 회의 메타, 농담·반어, 문서 낭독, 복합 발화, 생략된 주체, 전사 오류와 화자 겹침도 원인별 false-positive 표본으로 유지한다.

평가는 다음 단계를 분리한다.

1. 사람 교정 전사와 운영 전사의 paired 실행으로 전사 오류 전파와 `ABSTAIN` 안전성을 잰다.
2. 전체 앞 문맥과 실제 WINDOW를 비교해 지시어·주체·조건을 해석하는 데 필요한 문맥 손실을 잰다.
3. gold 군집과 예측 군집을 비교해 경계, 같은 판단에 속한 발화, 과분리·과병합과 proposal→adoption chaining을 잰다.
4. 적격성과 `DraftUnit`을 비교해 hard-negative 오분류, 의미 단위, qualifier와 citation 보존을 잰다.
5. gold query, 예측 draft query와 current raw query로 같은 색인을 검색해 query 생성 손실을 가른다.
6. lexical·dense·fuzzy·reserve와 RRF를 분리해 target 회수와 shortlist 예산 손실을 잰다.
7. gold shortlist 교체 실행으로 retrieval 실패와 canonicalization·transition 실패를 가른다.
8. 실제 server apply 경계를 포함한 누적 replay에서 최종 원장, 질문형 이슈의 해결 근거와 정정·철회 결과를 잰다.

군집은 boundary와 발화 pair precision·recall, 제안과 수락을 끊은 비율, 독립 명제를 합친 비율, 문맥 전용 군집의 후속 회수와 명제 승격을 보고한다. 필터는 명제 후보 recall, 특히 `DECISION`·`ACTION_ITEM` false skip, 잡음 통과, 문맥 전용 발화의 조기 명제화, `ABSTAIN`의 후속 회수와 회의 종료 시 terminal loss를 보고한다.

검색은 의미 단위별 token-budget target recall, 수렴 묶음의 모든 target 회수, MRR·nDCG, no-target precision, 미색인·레인·예산별 drop을 보고한다. 추출은 적격성 precision·recall, hard-negative 원인별 false-positive, `ACCEPT`·`ABSTAIN`·`REJECT` 혼동, 종류 혼동, unit precision·recall, 중요 qualifier 손실, 근거에 없는 주체·기한·조건 생성, 과분할·과병합을 분리한다. citation은 gold 필수 segment에 대한 precision·recall, 역할 정확도, 최소 근거 충분성, qualifier별 provenance와 필수 근거 절단을 보고한다. transition은 topology 정확도, target mapping precision·recall, group completeness와 단순 `1→1` 비열등을 보고한다. 최종 원장은 semantic unit precision·recall, 거짓 결정·거짓 액션을 포함한 원장 오염, 중복, 잘못 닫거나 남긴 이슈, 정정·철회 성공을 보고한다.

구조는 같은 입력·prior state·색인·예산에서 다음 arm으로 비교한다.

| arm | 구조 | 용도 |
|---|---|---|
| S0 | current raw retrieval → 단일 LLM → `Change[]` | 기준선 |
| S1 | current retrieval → 단일 LLM의 군집·적격성·draft·transition 구조화 | 최소 변경 production 후보 |
| S2 | 빠른 classifier → 통과 군집만 current retrieval·생성 | 생성 호출 절감과 productive-cycle 직렬 지연 비교 |
| S3 | classifier와 current retrieval 병렬 → 단일 생성 | cascade 지연 완화 후보 |
| S4 | classifier·군집별 retrieval·canonicalizer 완전 분리 | 품질 상한과 후보 편향을 재는 evaluation oracle |

embedding은 선택한 구조를 고정한 뒤 current와 후보 모델을 비교하고, 구조와 모델의 상호작용은 필요한 arm만 교차 실행한다. 명제 정의 compiler와 prompt 변경, 전사 군집, 사전 필터, 후보 근거 hydration, lexical 후보, RRF 참여 레인, reserve는 한 번에 하나씩 더하는 ablation으로 별도 기록한다. 각 relevance 레인의 단독 결과, 전체 후보의 oracle union과 leave-one-lane-out 결과를 함께 보아 RRF가 가리는 레인 기여를 찾는다.

모든 arm은 전체 cycle과 productive cycle을 나눠 모델·embedding·DB 호출 수, input·output·cache token, 정확한 명제 하나당 비용, first-card와 cycle의 p50·p95, refinement 진입·판정 수정률, timeout·판단 불가·abandoned 비율을 보고한다. classifier cascade는 평균 비용만 낮추고 실제 명제가 생기는 cycle의 지연을 숨길 수 있으므로 productive-cycle 지연을 독립 gate로 둔다.

명제 정의 compiler와 prompt 변경, lexical 후보, RRF 참여 레인, reserve는 한 번에 하나씩 더하는 ablation으로 별도 기록한다. 각 relevance 레인의 단독 결과, 전체 후보의 oracle union과 leave-one-lane-out 결과를 함께 보아 RRF가 가리는 레인 기여를 찾는다.

원본 회의 또는 같은 프로젝트의 회의 묶음이 train·조정·holdout에 걸쳐 섞이지 않게 group split한다. holdout은 후보를 고르는 동안 잠그고 최종 후보에 한 번 적용한다. 비교는 회의별 paired 결과와 회의 묶음 bootstrap 신뢰구간을 사용한다. 최소 유의 개선폭, 비열등 한계, 비용·지연 허용치는 기준선 분산과 표본 검정력으로 정해 결과를 보기 전에 실험 정의에 사전등록한다. 아직 측정하지 않은 표본 수나 임계값을 이 spec에 고정하지 않는다.

코드 검사는 source·proposal ID, note scope, revision, cutoff, evidence와 group atomicity를 판정한다. LLM 의미 rubric은 원문이 의미 단위·종류·transition을 뒷받침하는지만 판정한다. 코드가 거절할 수 있는 위반을 의미 점수로 상쇄하지 않고, 판단 불가와 실행 실패를 통과로 바꾸지 않는다. 사람 gold와 일치하도록 보정되지 않은 LLM 판정 결과는 활성화 근거로 사용하지 않는다.

### 호환성과 활성화

> **상태: 활성화 안 됨.** 레지스트리·중간 단위는 배포됐지만 기존 출력과 shortlist 정책을 유지한다는 첫 단계까지만 왔다. S1 은 smoke 에서 멈춰 shadow 로도 돌지 않는다. kill switch 자리인 `src/heymoa/infrastructure/policies/` 는 그대로이고, 출력 형식 전환은 `output_format`(`changes`·`candidate`) 정책 값이다.

APP-595가 병합되고 current 구조의 누적 replay 기준선이 고정된 뒤 구현을 시작한다. 명제 레지스트리와 compiler, 중간 단위, 단계별 trace와 레인별 진단을 먼저 배포하되 기존 output과 shortlist 정책을 유지한다. 이어 S1을 shadow로 실행하고, 전사 군집의 사전 필터 가치가 확인될 때만 S2·S3를 비교한다. S4는 production apply를 하지 않는 oracle로 유지한다.

embedding 후보는 기존 column·index를 유지한 채 새 공간을 백필하고 검산한다. 새 index가 완전하고 locked holdout의 사전등록 gate를 만족한 뒤에만 검색 정책을 전환한다. 구조·prompt·군집·필터·retrieval·embedding을 동시에 활성화하지 않고, 평가에서 기여가 확인된 단위별로 전환해 실패 원인을 분리한다. 최종 후보는 실제 server apply와 증분 feed를 거치는 누적 workflow에서 다시 확인한다.

구조 후보는 최종 명제 품질이 사전등록한 최소 개선폭 이상 좋아지고 productive-cycle 지연·비용과 필수 전사 근거가 비열등하거나, 비용·productive-cycle 지연 중 하나가 최소 개선폭 이상 줄고 최종 품질과 필수 근거가 비열등할 때만 활성화한다. 한 종합 점수로 거짓 결정·액션, note scope, target revision 또는 citation 손실을 상쇄하지 않는다. 개선폭과 비열등 한계의 값은 baseline 분산과 표본 검정력으로 정해 결과 확인 전에 실험 정의에 둔다.

운영 kill switch는 새로운 원격 제어계를 뜻하지 않는다. `src/heymoa/infrastructure/policies/`의 구조·검색·embedding 선택을 이전 값으로 되돌려 재배포하는 복구 경계다. 새 경로가 권한 또는 note scope를 어기거나, 잘못된 target revision을 적용하거나, 사전등록한 필수 품질·지연·비용 gate를 벗어나면 다른 종합 점수를 기다리지 않고 이전 정책으로 되돌린다.

## 검토한 다른 안

| 대안 | 왜 안 골랐나 |
|---|---|
| `AGENDA`와 `QUESTION`을 명제 종류로 계속 생성 | 안건은 범위이고 질문은 미해결 이슈의 표현이라 독립 명제로 두면 `ISSUE`와 의미가 겹친다. |
| 진릿값을 가질 수 있는 모든 선언 내용을 명제로 저장 | 예시·가정·인용·일반 사실까지 원장에 쌓이며 프로젝트 연속성이라는 제품 목적을 충족하지 않는다. |
| 모델의 단일 유효도 점수와 threshold로 명제 admission | 문법적으로 완전한 예시·가정·미채택 제안이 높은 점수를 받을 수 있고 어떤 필수 조건이 실패했는지 복구할 수 없다. |
| 모호한 후보까지 낮은 threshold로 원장에 저장하고 사람이 정리 | 거짓 결정·액션이 현재 상태와 후속 실행을 오염시키며 검토 부담이 명제 수에 비례해 커진다. `ABSTAIN`으로 원장 밖에서 후속 문맥을 기다린다. |
| 별도 두 번째 LLM judge를 모든 추출에 적용 | 같은 모델 계열의 상관 오류를 독립 검증으로 오인하고 live 지연·비용을 늘린다. 별도 judge는 보정된 offline·shadow 평가에만 쓴다. |
| `TranscriptCluster`를 server의 새 영속 도메인으로 추가 | 전사와 명제 정본 사이에 또 하나의 승인되지 않은 상태가 생기고 retry·migration·삭제 책임이 늘어난다. classifier의 비영속 단위와 재구축 가능한 transcript 색인을 먼저 사용한다. |
| 문맥 전용 제안·예시·가정을 필터 단계에서 삭제 | 뒤 발화가 채택하거나 참조해도 복원할 수 없다. 명제 생성에서만 제외하고 같은 회의의 chaining 문맥에는 남긴다. |
| 별도 classifier 호출을 측정 없이 production 기본으로 채택 | no-op cycle 비용은 줄 수 있지만 productive cycle에 직렬 왕복을 더한다. S1·S2·S3의 품질·비용·지연을 같은 replay에서 비교한다. |
| 모든 발화·군집마다 별도 embedding과 DB query를 실행 | 현재 cycle당 query·DB 왕복 한 번이라는 비용 경계를 깨고 발화 수에 따라 지연이 늘어난다. 다중 query는 평가에서 명확한 효용을 입증해야 한다. |
| 모든 shortlist 후보의 과거 전사를 prompt에 첨부 | DB 조회와 동적 token이 늘고 prompt cache 효율이 낮아진다. 원문 대조가 필요한 모호 후보만 최소 근거를 조건부로 hydrate한다. |
| 기존 일곱 종류를 즉시 삭제하고 저장 데이터도 변환 | 옛 원장·wire·replay가 읽히지 않고, 과거 질문 해결 이력을 새 의미로 추측해 고쳐 쓰게 된다. |
| 단일 모델 호출에서 추출·검색·전이를 계속 함께 결정 | 어느 단계가 누락·중복을 만들었는지 가를 수 없고 수렴·분배 묶음의 원자성을 코드로 검증하기 어렵다. |
| 모든 productive cycle을 고정 2단계 호출로 전환 | 단순 `1→1`에도 지연과 비용이 늘어난다. 잠정 생성·복합 topology·모호한 target만 두 번째 호출로 보낸다. |
| 먼저 명제를 생성하고 모든 결과를 무조건 다시 검색 | canonicalization 회수는 늘 수 있지만 빈 cycle과 명확한 update에도 검색·모델 비용을 치른다. |
| current RRF에 lexical 후보와 최근성 가중치만 추가 | 축의 독립성과 기여를 모른 채 vote를 늘리면 어떤 축이 회수를 개선하거나 악화했는지 알 수 없다. |
| RRF에서 surface·semantic·최근성·revival을 계속 동등 투표 | 최근성은 relevance가 아니고 revival은 semantic에 의존하므로 같은 독립 증거로 두 번 센다. |
| dense embedding 하나만으로 검색 | 어휘가 그대로 나온 짧은 target과 이름·수치 같은 lexical 신호를 놓칠 수 있고 provider 실패 때 대체 경로가 없다. |
| embedding 후보 중 하나를 문서에서 바로 지정 | 한국어 live target 회수와 구조 상호작용을 측정하지 않아 모델 교체 효과를 보장할 수 없다. |
| 후보 모델의 vector로 기존 column을 덮어쓰기 | 서로 다른 vector 공간이 섞이고 실패 시 이전 모델로 즉시 돌아갈 수 없다. |
| 수렴을 기존 target들의 `RETRACT`로 compile | 철회와 병합은 의미가 다르며 기존 계약과 원장을 거짓으로 만든다. |
| 평가를 APP-602의 독립 EVALUATION 호출로 유지 | 각 변경 이슈가 기준선·후보·지표·채택 판단을 완결하지 못해 구조와 평가 책임이 갈린다. |

## 범위 밖

- 회의가 끝난 뒤 프로젝트 기억과 현재 회의 명제의 충돌·관계 분석. APP-604와 후속 post-meeting 분석이 맡는다.
- 회의 관계 의미, 주제 소속, 담당·기한과 assignment 추출. APP-601이 소유하며 APP-600은 그 결과를 만들거나 다시 평가하지 않는다.
- 프로젝트 문답의 검색·관계 확장과 공통 문서 검색 엔진. APP-605가 소유한다.
- server의 새 operation·필드·저장 모양. 기존 `Change[]`로 의미를 보존할 수 없는 요구가 확인되면 APP-606의 server 반영 spec에서 정한다.
- 기존 `AGENDA`·`QUESTION` 행의 일괄 변환과 과거 결과 재분석.
- 프로젝트를 넘는 명제 연결과 충돌 분석.
- 운영자가 코드 배포 없이 명제 종류를 임의 추가하는 기능.
- APP-595의 실험 runner·manifest·결과 보관, APP-605의 공통 criterion schema·집계·shadow hook·judge 교정을 다시 구현하는 일.
- 외부 검색 연구의 공개 benchmark 점수를 APP-600의 제품 성능으로 간주하는 일.

## 실패와 되돌리기

| 실패 | 감지 | 영향 | 되돌리기 |
|---|---|---|---|
| 레지스트리·prompt·출력 schema 불일치 | compiler 전수 대조와 기동 검사 | 모델이 금지 종류나 코드가 모르는 종류를 낸다 | 새 정의 활성화를 막고 이전 prompt·schema 정책으로 배포한다 |
| 예시·가정·미채택 제안의 명제 오분류 | hard-negative strata별 false-positive와 거짓 결정·액션 원장 오염 | 합의하지 않은 선택과 업무가 프로젝트 상태가 된다 | 적격성 compiler를 이전 정책으로 되돌리고 해당 provenance 이후 적용분을 대조한다. 자동 삭제·변환하지 않는다 |
| 적격성 관문 과잉 적용 | 종류별 recall, `ABSTAIN` 비율, 후속 WINDOW 회수율 | 실제 결정·액션이 검색과 원장에 도달하지 못한다 | 새 admission을 shadow로 돌리거나 이전 prompt로 되돌리고, 실패 strata를 보강해 threshold가 아니라 관문 정의를 다시 검증한다 |
| `ABSTAIN`의 무한 누적 | 보류 사유별 수명과 WINDOW 종료 시 미해결 비율 | 필요한 명제가 끝내 생성되지 않고 진단만 쌓인다 | 보류는 원장 밖 cycle 진단으로 제한하고 문맥 종료 후 폐기한다. 같은 사유 반복은 평가 표본으로 승격한다 |
| classifier의 거짓 사전 제외 | 명제 후보 recall, 결정·액션 false skip과 terminal loss | 중요한 합의가 생성 모델에 도달하지 못한다 | 사전 필터를 shadow 또는 S1 단일 호출로 되돌린다. 문맥 전용·판단 불가를 hard drop하지 않는다 |
| 문맥 전용 군집 chaining 실패 | proposal→adoption·request→acceptance 회수율과 citation sufficiency | 제안을 조기 명제화하지는 않지만 나중의 실제 채택도 잃는다 | 별도 classifier gate를 끄고 current WINDOW 입력으로 되돌린 뒤 실패 군집을 replay한다 |
| classifier cascade의 productive-cycle 지연 | 전체·productive cycle p50·p95와 호출별 trace | 실제 카드가 필요한 순간 반영이 늦어진다 | S2를 비활성화하고 S1 또는 병렬 S3 정책으로 되돌린다 |
| 필수 citation 절단 | gold segment recall, evidence sufficiency와 qualifier provenance | 맞는 문장처럼 보이나 채택·조건·주체 근거를 검토할 수 없다 | 해당 묶음을 적용하지 않고 보류·분리한다. wire 한계면 APP-606에서 확장 여부를 정한다 |
| 후보 전사 hydration 비용 회귀 | 추가 DB 왕복·동적 token·cache miss와 target mapping 개선 | 품질 이득 없이 지연과 비용만 늘어난다 | hydration 정책을 끄고 current content-only shortlist로 되돌린다 |
| `AGENDA`·`QUESTION` 새 생성 | 구조화 출력과 cycle record 검사 | 같은 안건·이슈가 중복 명제로 쌓인다 | 새 생성 정책을 끄고 원장에 적용하지 않은 shadow 결과를 버린다. 이미 적용된 행은 자동 변환하지 않고 별도 대조한다 |
| 추출 과분할·과병합 | gold unit·qualifier와 단계별 평가 | 중복 명제 또는 정보 손실 | 조건부 구조를 끄고 current 구조로 돌아간다 |
| 잘못된 수렴·분배 묶음 | topology·target mapping·group completeness, server apply 거절 | 일부 target만 바뀌거나 같은 target이 중복 갱신된다 | compiler가 묶음 전체를 거절한다. 적용 요청이 실패하면 watermark를 전진시키지 않고 같은 snapshot에서 재시도한다 |
| 검색 target 누락 | 레인별 recall, oracle union, shortlist drop 사유 | 기존 명제를 새 명제로 만들어 중복이 쌓인다 | 새 fusion·reserve 정책을 이전 값으로 되돌리고 누락 cycle을 누적 replay에서 재실행한다 |
| relevance 레인 전체 실패 | 레인별 오류와 cycle failure | 빈 shortlist를 정상으로 오인해 CREATE만 낸다 | cycle을 실패로 끝내 원장을 바꾸지 않고 provider·DB 복구 뒤 재시도한다 |
| embedding 후보 품질·지연·비용 회귀 | locked holdout과 운영 shadow의 사전등록 gate | 잘못된 후보 순위 또는 productive cycle 지연 | 정책을 옛 모델·index로 되돌린다. 병렬 index를 유지한 동안 즉시 복구 가능하다 |
| 새 vector 공간 백필 누락·혼합 | column별 model·결측 검산과 실제 query plan | 비교 불가능한 벡터를 같은 순위로 읽는다 | cutover를 막고 새 column만 다시 백필한다 |
| 조건부 두 번째 호출 증가 | 진입 사유별 비율, productive-cycle p95와 비용 | 회의 중 반영이 늦거나 timeout이 늘어난다 | 두 번째 호출 조건을 이전 정책으로 되돌리거나 구조 전체를 current 단일 호출로 되돌린다 |
| 의미 rubric 오판 | 사람 gold 일치와 오류 주입 | 품질이 나빠도 승격될 수 있다 | rubric 결과를 채택 판단에서 제외하고 재보정한다 |
| 기존 vector column 삭제 뒤 rollback | migration 검산에서 옛 column 부재 | 옛 모델로 즉시 복구할 수 없다 | 옛 모델로 전량 재임베딩한다. 그러므로 관측·복구 기간이 끝나기 전에는 옛 column을 삭제하지 않는다 |
| 실제 회의 본문의 허용하지 않은 provider 전송 | provider route·privacy preflight와 실행 manifest | 전송된 본문은 회수할 수 없다 | 실행 전에 차단한다. 전송 뒤에는 기술적으로 되돌릴 수 없으므로 export 승인 절차에 따라 보고·폐기한다 |

기존 명제 원장과 새 모델에 보낸 실제 회의 본문은 되돌릴 수 없는 경계다. 새 구조는 shadow와 고정 replay를 먼저 거치고, production apply 전에 source·note scope·target revision과 transition 묶음을 코드로 검증한다. 과거 원장은 자동 재작성하지 않는다.

## 열린 질문

- [ ] APP-595가 병합된 코드 revision에서 APP-600 기준선을 다시 고정해야 한다. 완료 조건은 누적 replay가 실제 builder와 server apply 경계를 사용하고 실행 manifest가 그 revision을 가리키는 것이다.
- [ ] 실제 한국어 회의의 gold 규모와 라벨러 구성은 비식별 export 승인, APP-595의 표본 하한과 baseline 분산을 확인해 정한다.
- [ ] 최소 유의 개선폭, 비열등 한계와 지연·비용 허용치는 baseline 분산과 power analysis 뒤 실험 정의에 사전등록한다.
- [ ] lexical 구현과 OpenRouter embedding 후보의 production 허용 목록은 한국어 판정 셋 결과, 운영 RDS 제약, 라이선스와 provider privacy 검토가 끝나야 확정된다.
- [ ] production admission의 수치 기준은 실제 회의 gold에서 종류별 precision 목표와 recall 하한, `ABSTAIN` 비용을 측정하고 결과 확인 전에 실험 정의에 사전등록해야 확정된다.
- [ ] S1·S2·S3의 최소 개선폭과 productive-cycle 지연·비용 비열등 한계는 APP-595 기준선 분산과 power analysis 뒤 실험 정의에 사전등록한다.
- [ ] 문맥 전용 군집을 현재 transcript unit에서 재구성하는 안과 별도 파생 unit으로 기록하는 안은 proposal→adoption 장거리 표본의 회수율과 저장·재시도 비용을 비교해 정한다.
- [ ] 현재 server 계약으로 의미를 보존할 수 없는 transition이 실제 gold에서 발생하면 필요한 wire를 APP-606에서 확정한다. 확인 전에는 기존 operation으로 위장하지 않는다.

## 성공 기준

> 2026-10-03 대조: 체크한 항목은 운영 경로에서 확인한 것이다. 「(실험 경로만)」은 candidate 형식에만 들어간 것이다. 나머지는 아직 구현 안 됨 또는 미확인이다.

- [ ] 명제 정의 레지스트리에서 live prompt 종류 절과 구조화 출력의 허용 종류를 만들거나 전수 대조하고, 불일치 검사가 배포를 막는다. (일부: candidate 프롬프트·schema 만 레지스트리에서 만들고 단위 테스트로 대조. 운영 프롬프트와 배포 차단은 미확인)
- [ ] 일반 명제와 HeyMoa 명제를 구분하고, 프로젝트 상태·실행 약속·미해결 문제·진행 변화·판단 근거라는 제품 효용이 없는 대화 이벤트는 명제 원장에 들어가지 않는다.
- [ ] 각 의미 단위가 실제성·근거 충실성·프로젝트 효용·독립 검토 가능성·종류 적합성을 거쳐 `ACCEPT`·`ABSTAIN`·`REJECT`로 판정되고, 필수 관문 실패를 보조 점수가 상쇄하지 않는다. (실험 경로만)
- [ ] 예시·가정·미채택 제안·인용·회의 메타 등 hard rejection과 모호한 생략·수락·위험의 `ABSTAIN`이 원인 코드로 구분되며 둘 다 retrieval과 원장 변경을 일으키지 않는다.
- [ ] `DECISION`·`ACTION_ITEM`·`ISSUE`·`STATUS_REPORT`·`INSIGHT`의 제품 역할, 필수 의미, 제외 경계와 대조쌍이 같은 레지스트리에서 prompt로 compile된다.
- [x] 새 live 출력은 `AGENDA`와 `QUESTION`을 생성하지 않으며, 추적할 질문형 발화는 근거 있는 `ISSUE`로 정규화한다. 단순 정보 요청과 안건 전환은 명제를 만들지 않는다. (출력 schema·`live/context` 프롬프트로 확인. 정규화 품질은 미확인)
- [x] 기존 `AGENDA`·`QUESTION` 원장과 `RESOLVE` 기록을 decode·render·replay할 수 있고, 기존 데이터를 새 종류로 자동 재작성하지 않는다. (`derive_changes.py` 의 legacy `QUESTION` RESOLVE 경로. replay 확인은 미확인)
- [ ] APP-601이 APP-600의 명제 정의 compiler 계약을 재사용하며 관계·담당·기한·assignment 추출은 APP-600 코드에 중복 구현되지 않는다.
- [ ] `DraftUnit`과 `SemanticTransition`을 거쳐 수렴·분배·재구성 묶음의 target revision·evidence·예산·원자성을 검증한 뒤 기존 `Change[]`로 compile한다. (실험 경로만)
- [ ] `live_dispatch`의 snapshot·retry·~~prepared apply~~(폐기 — APP-736)·recovery와 `LiveContextClassifier.classify()` 경계를 유지하고, `TranscriptCluster`·`DraftUnit`·`SemanticTransition`을 별도 원장이 아닌 classifier 내부 비영속 단위로 다룬다.
- [ ] 전사 군집이 제안→수락, 요청→수락, 질문→지속 이슈, 가정→조건부 규칙, 보고→결론, 주장→정정·철회를 연결하면서 독립 명제를 주제 유사성만으로 합치지 않는다.
- [ ] 잡음·문맥 전용·명제 후보·판단 불가 군집이 구분되고, 문맥 전용 군집은 현재 명제를 만들지 않으면서 후속 cycle의 chaining에서 회수된다.
- [ ] 모든 accepted 명제와 transition에서 직접 근거와 내용 완성에 필요한 앞 문맥을 segment까지 추적할 수 있고, citation만 읽어 내용·종류·변경 이유를 검토할 수 있다.
- [ ] 필수 citation이 예산 때문에 조용히 잘리지 않고, 표현할 수 없는 묶음은 원장을 바꾸지 않은 채 보류·분리·계약 한계로 구분된다.
- [ ] 현재 계약으로 의미를 보존할 수 없는 전이는 원장을 바꾸지 않고 별도 사유로 관측되며 `RETRACT`·`CORRECT`로 위장되지 않는다.
- [ ] production 기준선은 query embedding·같은 note DB 측정·구조화 LLM 호출을 각각 한 번으로 유지하고, 별도 classifier·다중 query·후보 전사 hydration·두 번째 canonicalization은 측정된 진입 사유와 호출 비용을 남긴다.
- [ ] live 검색의 모든 DB 조회와 후보가 같은 `note_id`에 묶이고 프로젝트 기억이나 다른 회의 명제가 shortlist에 들어오지 않는다. (설계 의도는 유지. 검증 기록은 미확인)
- [ ] lexical·dense·fuzzy relevance 결과와 recency·미색인·revival reserve가 별도 trace에 남으며, RRF는 평가에서 독립 relevance로 확인된 레인만 결합한다.
- [ ] relevance 레인 하나의 실패는 다른 레인과 reserve로 저하 처리하고, 모든 relevance 레인 실패는 빈 성공이 아니라 실패로 남아 원장을 바꾸지 않는다.
- [ ] current embedding과 후보 embedding을 서로 다른 column·index에서 비교하고, model·dimension이 다른 벡터를 한 순위 계산에 섞지 않는다.
- [ ] (S1 smoke 만 실행, `REDESIGN_REQUIRED`) S0~S4와 compiler·prompt·군집·필터·citation hydration·lexical·fusion ablation이 같은 원본·prior state·예산으로 실행되고 구조 효과, 모델 효과와 상호작용을 따로 설명하는 보고서가 남는다.
- [ ] 교정 전사, 전체 WINDOW, gold 군집·draft·query·shortlist·transition을 차례로 교체하는 실행이 최초 정보 손실 단계를 전사·문맥·군집·추출·검색·canonicalization·apply로 구분한다.
- [ ] 전체 cycle과 productive cycle의 호출·token·비용·p50·p95가 분리되고, 선택한 구조가 품질 또는 효율의 최소 개선폭을 넘으면서 다른 핵심 축과 필수 전사 근거에서 비열등하다.
- [ ] 회의·프로젝트 group split과 잠근 holdout을 사용하고, 최소 유의 개선폭·비열등·지연·비용 gate가 결과를 보기 전에 실험 정의에 기록된다.
- [ ] source·scope·revision·cutoff·evidence·group atomicity의 코드 검사와 의미 rubric이 별도 결과로 남고, 판단 불가·timeout·실행 실패가 통과로 집계되지 않는다.
- [ ] 사람 gold와 보정되지 않은 LLM 판정 결과는 production 활성화 근거로 사용되지 않는다.
- [ ] 선택한 구조·prompt·검색·embedding 조합이 실제 server apply와 증분 feed를 포함한 누적 workflow에서 사전등록 gate를 통과한 뒤에만 production 정책으로 활성화된다.
- [ ] 구조·검색·embedding별 이전 정책과 옛 vector index가 복구 기간 동안 유지되며, 필수 품질·scope·revision·지연·비용 위반 시 이전 정책으로 되돌린 기록이 남는다.

---

<!--
규약
- 날짜를 쓰지 않는다. git이 안다.
- 상태·담당·진행률을 쓰지 않는다. Linear이 정본이다.
- 계약 스키마를 베끼지 않고 가리킨다. 필드 목록뿐 아니라 식별자 형식과 정규식도 마찬가지다.
  무엇이 원본이고 무엇이 미러인지는 docs contracts/README.md 의 owner·source 표가 정한다.
- 검증한 적 없는 상수·임계·버전을 확정된 값처럼 적지 않는다. 코드 심볼을 가리킨다.
- 구현 코드 블록을 쓰지 않는다. 그건 plan과 코드의 몫이다.
- 절 제목은 명사구로 쓴다. 의문문으로 달지 않는다.
- 이 파일은 docs 레포의 projects/PRO-N-<이름>/spec/APP-nnn/spec.md 에 저장한다.
-->
