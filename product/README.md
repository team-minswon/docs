# product — 제품 기획 정본

갱신: 2026-08-11

프로젝트 회의의 **결정·변경·Action Item을 근거와 함께 축적**하고 이전 결정과의 **충돌을 감지**하며 승인된 업무를 외부 도구에 실행하는 **한국어 AI Project Agent** — 이 폴더는 그 제품의 **의도**를 담는다. 무엇이 어떻게 구현돼 있는지가 아니라 무엇을 왜 만들기로 했는지다. 둘은 자주 어긋나고, 어긋났을 때 여기가 맞다.

**처음이면 [overview.md](overview.md)부터 읽는다.** 전체의 2쪽 요약이고, 각 절 끝의 링크가 상세 문서로 이어진다.

## 문서 지도

계층의 정의·고정 목차·문체·절차·품질 게이트는 [standard.md](standard.md)가 정본이다. 여기는 어디에 무엇이 있는지만 안내한다.

| 계층 | 질문 | 문서 |
|---|---|---|
| 개요 | 이 제품이 무엇이고 왜 지금인가 | [overview.md](overview.md) |
| 기반 | 왜 만드나 — 목표·문제·사용자·지향 | [foundation.md](foundation.md) |
| 시장 | 바깥은 어디까지 왔고 우리는 무엇으로 다른가 | [market/landscape.md](market/landscape.md) · [market/strategy.md](market/strategy.md) · [market/competitors/](market/competitors/README.md) |
| 정의 | 무엇을 만드나 — 여정·구조·기능·공통 품질·지표 | [definition/journey.md](definition/journey.md) · [definition/model.md](definition/model.md) · [definition/features/](definition/features/README.md) · [definition/quality.md](definition/quality.md) · [definition/metrics.md](definition/metrics.md) |
| 계획 | 언제 무엇을 검증하나 | [roadmap/](roadmap/README.md) |
| 원장 | 왜 그렇게 정했나 | [ledger/decisions.md](ledger/decisions.md) · [ledger/hypotheses.md](ledger/hypotheses.md) |
| 규격 | 문서를 어떻게 쓰나 | [standard.md](standard.md) |

### 계층 의존

```
개요 ← 요약           (개요는 아래 전부의 요약이다. 개요에만 있는 사실은 없어야 한다)
기반 → 시장 → 정의 → 계획   (내용 의존은 이 방향으로만)
원장 ↔ 전 계층         (어디서든 참조, 원장은 아무것도 전제하지 않는다)
```

내용 의존은 왼쪽에서 오른쪽으로만 흐른다. 정의는 기반을 전제할 수 있지만 기반이 정의를 전제하면 안 된다 — 허용하는 순간 "일정이 빠듯하니 정체성을 바꾸자"는 역방향 추론이 열린다. 같은 이유로 기획 문서에는 단계를 쓰지 않는다. 단계는 [roadmap/](roadmap/README.md)이 독점한다.

## 수록 제외 대상

여기는 판단과 그 판단이 딛는 결론만 진다. **결론·수치는 본문에 직접 쓰고 원 출처명(조사 기관·연구자·날짜)을 병기한다 — legacy 링크로 근거를 미루지 않는다** (2026-08-11 사용자 지시로 이전의 "legacy를 링크하고 결론 한 줄 인용" 규칙을 대체). legacy는 각 문서 말미의 "원본(동결)" 표기로만 남는다.

| 대상 | 위치 |
|---|---|
| 현재 구현의 동작 서술 (Feature Spec) | 별도 작업 — 분류 체계는 이 폴더 확정 후 결정 |
| 시스템 구성·기술 결정 (Architecture·ADR) | 별도 브랜치 |
| DDL·테이블 스키마·API 시그니처·라이브러리 선택 | 각 구현 repo |
| 시장 규모·회의 유형 조사·설문 설계 등 조사 원자료 | `legacy/pm/5-research/` |
| 도구 운영·스프린트 기록 | `legacy/pm/tools/` · `legacy/pm/6-sprints/` |

## 여러 세션 동시 작업

이 저장소는 여러 세션이 워킹 트리 하나를 공유하기도 한다. 전체 규칙은 [AGENTS.md](../AGENTS.md) 5절.

- 파일을 만지기 시작하면 **어느 경로인지 먼저 알리고**, 커밋 직전에 한 번 더 알린다.
- 커밋은 `git add <경로>`로 자기가 만진 파일만 스테이징한다. `git add -A`·`commit -a` 금지.

## 미확인

- 문서 규격 자체가 **적용 중** 상태다 — 원장 등재는 확정 대기다 ([근거](ledger/decisions.md#문서-표준-규격)).
- Feature Spec의 분류 체계가 미정이다 — 이 폴더 확정 후 결정한다.
