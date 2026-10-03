# PRO-48 프로젝트 문서

> PRD: [`../prd.md`](../prd.md)

갱신: 2026-09-18. 코드 근거는 heymoa-ai `origin/dev`(`128d0f49`)와 `pro-34/meeting-results-project-links`(`caabd042`), heymoa-server `pro-34/회의-결과-확정과-프로젝트-연결`의 `V46__pro_34_meeting_results_and_project_knowledge.sql`이다. 계약 근거는 docs `origin/main`에서 2026-09-18에 확인했다. PRD가 **무엇을 왜** 바꾸는지를 정하고, 이 폴더의 문서가 **어떻게** 바꾸는지를 정한다.

최신 요구와 실행 범위는 [요구사항 검토](research/requirements-review.md) → [8개 lane 이슈 지도](issue-proposals/README.md) 순서로 읽는다. LIVE·RELATIONS·EVALUATION·SUMMARY·PROJECT·AGENT·SERVER·WEB마다 이슈와 구현 브랜치 하나를 사용한다. 아래 기술 문서의 영역·실험 번호는 lane 내부 작업을 가리키며 추가 이슈·브랜치를 뜻하지 않는다.

## 문서

| 문서 | 답하는 질문 |
|---|---|
| [요구사항 검토](research/requirements-review.md) | 원문 정보손실·루브릭·공통 benchmark·8개 lane 소유권을 어떻게 판단하는가 |
| [8개 lane 이슈 지도](issue-proposals/README.md) | 실제 실행 이슈와 lane별 상세 참고는 무엇인가 |
| [Evaluation 자료 검토](research/evaluation-document-review.md) | 지정 평가 자료에서 무엇을 채택하고 어떤 분모·예제를 보정하는가 |
| [`architecture.md`](architecture.md) | 관계 제안·재판정·이력 저장의 책임이 AI·server·후속 PRO-50 사이에서 어떻게 나뉘는가 |
| [`contract.md`](contract.md) | 실시간 반영 요청의 관계 사건과 관계 이력 조회를 어떤 경계·실패 규칙·배포 순서로 더하는가 |
| [`erd.md`](erd.md) | 관계 사건 이력과 파생 현재 상태가 명제 정체성·판, 기존 승인 관계와 어떻게 이어지는가 |
| [`data-flow.md`](data-flow.md) | 명제 변화가 관계 표시·부분 재판정·회의 끝 재판정으로 어떻게 전파되고 어디서 멈추는가 |
| [`state.md`](state.md) | 관계 한 건이 제안·재확인·무효·철회·사람 판단 상태를 어떻게 오가는가 |
| [`integration.md`](integration.md) | OpenRouter·Langfuse·RDS 확장·네이티브 라이브러리를 어떻게 부르고 실패하면 어떻게 되는가 |
| [`security.md`](security.md) | 읽기 하위 에이전트의 범위, 실제 회의 본문, 외부로 나가는 텍스트, 라이선스를 어떻게 지키는가 |
| [`migration.md`](migration.md) | 기존 회의 뒤 관계와 승인 관계를 관계 사건 이력의 시작점으로 어떻게 옮기는가 |
| [`rollout.md`](rollout.md) | 관계 이력 저장·회의 끝 비교·회의 중 제안을 어떤 순서로 켜고 되돌리는가 |
| [`observability.md`](observability.md) | 관계 재확인 대기·재판정 비용·사람 판단 차이와 덮어쓰기 위반을 어떤 신호로 보는가 |
| [`qa.md`](qa.md) | 관계 변화·겹침·판정자 차이·후보 손실·설정 계약 일치를 어떻게 검증하는가 |

## 관계

```mermaid
flowchart LR
    PRD["PRD · 제품 범위"] --> ARCH["architecture<br/>책임 · 병렬 영역"]
    ARCH --> CONTRACT["contract"]
    ARCH --> STATE["state"]
    ARCH --> INTEG["integration"]
    ARCH --> SEC["security"]
    ARCH --> ERD["erd"]
    ARCH --> LIFE["관계 제안 · 재판정"]
    LIFE --> STATE
    LIFE --> CONTRACT
    LIFE --> ERD
    ERD --> FLOW["data-flow"]
    FLOW --> MIG["migration"]
    CONTRACT --> ROLLOUT["rollout"]
    MIG --> ROLLOUT
    STATE --> OBS["observability"]
    ROLLOUT --> OBS
    LIFE --> FUTURE["PRO-50 예정<br/>감독 상태 · 알림"]
    OBS --> QA["qa · 판정 셋 · 실험"]
    SEC --> QA
    QA --> ISSUES["이슈 지도"]
```

요구사항 검토와 8개 lane 지도를 읽은 뒤 `architecture.md`의 「병렬로 바꿀 수 있는 영역」에서 기술 경계를 확인한다. 영역 ID(`R1`·`O1`·`A1`·`S1`…)와 실험 ID(`E1`…)는 유지하며, 실행 소유권은 lane 지도에 따른다. 기존 설계의 단정적 선택도 새 비교 실험에서 채택·기각을 확인한다.

## 이 문서들이 쓰는 이름

| 이름 | 뜻 | 코드에서 |
|---|---|---|
| 답을 쓰는 에이전트 | 문답 턴에서 최종 답을 쓰는 오케스트레이터 | `orchestrate` 노드 |
| 읽기 하위 에이전트 | 무엇을 몇 번 읽을지 정하고 근거 묶음을 돌려주는 하위 에이전트 | 새 provider. 이름은 제안 |
| 위임 | 답을 쓰는 에이전트가 하위 에이전트에게 일을 넘기는 호출 | `handoff_*` 도구, `branches/handoff/` |
| 근거 묶음 | 하위 에이전트가 돌려주는 번호 붙은 원문 발췌·항목·관계와 읽지 못한 범위 | 지금은 `SUMMARY` 문자열 |
| 명제 원장 | 실시간 lane이 쌓은 명제의 현재 목록. server가 정본 | 계약 `candidateLedger` |
| 사건 집합 · 기억 집합 | 회의에서 벌어진 일의 종류와, 확정 뒤 프로젝트에 남는 항목의 종류 | 지금은 `ProposalKind` 하나 |
| 진입점 → 관계 확장 | 질의와 가까운 승인 항목을 색인에서 고른 뒤 저장된 관계로 넓히는 읽기 | `ProjectCandidates` + `GraphRetriever` |
| 커뮤니티 | 프로젝트 승인 그래프를 계층 Leiden으로 나눈 묶음. 파생 데이터 | 없음 (PRO-34 결정) |
| 표면 축 · 의미 축 · term 가중 축 | 글자 겹침, 임베딩 거리, 희귀어 가중으로 순위를 매기는 검색 레인 | `RetrievalChannel` |
| 판정 셋 (qrels) | 질의마다 관련 발화를 사람이 표시한 평가 자료 | `datasets/store/<이름>/qrels.parquet` |

## 아직 정하지 않은 것

- PRD 제목은 넓어졌지만 폴더 이름은 `PRO-48-명제-관계-온톨로지-재정립`이다. 옮길지는 docs PR을 열기 전에 정한다.
- PRO-34 프로젝트 문서의 커뮤니티·승인 지식 색인 결정은 `docs/pro-34/specs` 브랜치에만 있다. 이 폴더는 필요한 결정을 요약해 적었고, PRO-34 문서가 main에 병합되면 링크로 바꾼다.
- 문서마다 `제안`으로 표시한 필드·지표·도구 이름은 계약 합의와 이슈 spec에서 확정한다.
- [다른 명제에 의한 대체를 무엇으로 알아챌까](../prd.md#열린-결정) — 관계 어휘 확정 전에 정한다.
- [사람이 승인한 관계의 끝점이 철회되면 무엇이 앞서나](../prd.md#열린-결정) — 관계 사건 계약 전에 정한다.
- [재확인 표시를 관계 이력의 사건으로 남길까](../prd.md#열린-결정) — 관계 사건 계약 전에 정한다.
- [재판정 대기가 넘칠 때 무엇을 먼저 처리할까](../prd.md#열린-결정) — 회의당 재판정 실측 뒤 정한다.
