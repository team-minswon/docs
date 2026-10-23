# PRO-69 프로젝트 문서

> PRD: [`../prd.md`](../prd.md)

## 문서

| 문서 | 답하는 질문 |
|---|---|
| [`baseline.md`](baseline.md) | 2026-10-22 착수 시점에 데이터가 어디에 얼마나 남았고 AWS·외부 사업자·처리방침이 어땠는가(끝난 뒤 비교 기준) |
| [`legal-reference.md`](legal-reference.md) | 어떤 법령·조항이 이 프로젝트의 어느 결정과 걸리는가 |
| [`userflow.md`](userflow.md) | 탈퇴·워크스페이스 삭제·노트 삭제에서 사용자가 무엇을 고르고 보는가 |
| [`architecture.md`](architecture.md) | 삭제 책임이 server·ai 어디에 놓이고 어떤 불변식을 지키는가 |
| [`state.md`](state.md) | 워크스페이스·멤버·사용자의 삭제 상태와 전이, 경합 규칙 |
| [`contract.md`](contract.md) | 탈퇴·삭제 API, 아웃박스 이벤트, ai 삭제 메시지, OpenRouter 요청이 어떻게 바뀌는가 |
| [`data-flow.md`](data-flow.md) | 데이터별 정본·삭제 주체·보관 기간, 탈퇴 때 무엇을 지우고 남기는가, 삭제 검증 표 |
| [`security.md`](security.md) | 확인 입력·접근 차단·S3·AWS 설정을 어떻게 지키는가 |
| [`integration.md`](integration.md) | 외부 사업자의 보관·학습 정책(출처·확인일), 무보관 강제, 사람이 확인할 계정 설정 |
| [`rollout.md`](rollout.md) | 단계 1→4와 후속 운영 보안을 어떤 조건으로 켜고 무엇을 되돌릴 수 없는가 |
| [`risks.md`](risks.md) | 위험과 열린 결정 |
| [`policy-diff.md`](policy-diff.md) | 처리방침·약관이 무엇을 어떻게 바꿨는가(변경 전후 대조표, 시행 전에 채울 값) |
| [`customer-reply.md`](customer-reply.md) | 차다인 님 문의 답변 초안(2단계 뒤 발송) |
| [`issue-map.md`](issue-map.md) | 이슈가 어느 단계에 속하고 어떤 선행 관계를 갖는가 |

만들지 않은 문서: `erd.md`(새 엔터티 없음, 상태 열은 `state.md`), `migration.md`(스키마 이전 없음, 기존 음성 일괄 삭제는 `rollout.md`), `observability.md`(새 지표가 아웃박스 실패·체류 시간뿐이라 `state.md`·`rollout.md`에 둠), `qa.md`(공유 시나리오는 `data-flow.md`의 삭제 검증 표).

## 관계

```mermaid
flowchart LR
    BASE["baseline.md · 착수 시점"] --> PRD["PRD · 제품 범위"]
    LAW["legal-reference.md"] --> PRD
    PRD --> UF["userflow.md"]
    PRD --> ARCH["architecture.md"]
    ARCH --> STATE["state.md"]
    ARCH --> CON["contract.md"]
    ARCH --> DF["data-flow.md"]
    DF --> SEC["security.md"]
    PRD --> INT["integration.md"]
    INT --> REPLY["customer-reply.md"]
    STATE --> ROLL["rollout.md"]
    CON --> ROLL
    SEC --> RISK["risks.md"]
    ROLL --> RISK
    RISK --> ISSUES["issue-map.md · 구현 순서"]
```

## 근거와 한계

- 2026-10-22 조사: server `dev` 4bea4df04·360381366, ai `dev` 6bc99ae22, web `origin/main`, AWS 읽기 명령, 사업자 공개 정책. 이 문서가 다시 측정하지 않았다.
- 경로·이벤트·열 이름은 구현 이슈의 spec이 확정하는 제안이다.
- 이 PR은 `product/`·`architecture/`·`contracts/`·`adr/`를 고치지 않는다. 고칠 항목은 `architecture.md` 맨 아래에 있다.

## 아직 정하지 않은 것

PRD 「열린 결정」과 [`risks.md`](risks.md)에 있다. 착수 전에 닫아야 할 것은 `issue-map.md`의 「착수 조건」에 모았다.
