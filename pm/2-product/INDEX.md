# INDEX — pm/2-product/

**정확히 무엇을 만드는가.** 기능·비기능 요구사항과 릴리스 경계의 정본. 구현 세부 설계는 각 repo, 통신 계약은 [contracts/](../../develop/MVP1/contracts/INDEX.md)가 정본이다.

| 파일 | 내용 | 이럴 때 읽는다 |
|---|---|---|
| [README.md](README.md) | 폴더 요약 + 문서별 갱신 트리거 | 진입점 |
| [system-context.md](system-context.md) | 서비스 구성(web·server·ai) · 데이터 소유권 · 통신 원칙 | 어느 서비스가 무엇을 소유하나 |
| [domain-model.md](domain-model.md) | 계층·권한 · **회의 상태와 ACTIVE 정의** · 챗봇 2종 · 도구 승인 | 규칙을 코드로 옮기기 전 **필수** |
| [functional-requirements.md](functional-requirements.md) | **FR-1~9** + 구현 상태(✅🔧📋❌). 번호 영구 불변 | 기능 범위·현재 상태 확인 |
| [quality-requirements.md](quality-requirements.md) | NFR — 보안·성능·가용성·관측성 | 비기능 기준이 필요할 때 |
| [release-gates.md](release-gates.md) | MVP 단계별 진입/종료 조건 · **판정 근거 규격** · 문서·실물 일치 감사 · red-team/pre-mortem 시점 | 단계 전환 판정, 검증 시나리오 작성 |
| [open-issues.md](open-issues.md) | 미결·열린 이슈 원장 + **등재 규격 4요소** | 불일치를 발견했을 때, 알려진 문제 확인 |

---

> **인덱스 갱신 의무** — 이 폴더의 문서를 추가·이동·삭제·개명하면 **같은 커밋에서** 위 표를 고친다. 상위 폴더 INDEX의 항목 수·설명도 함께 본다. 규칙: [AGENTS.md](../../AGENTS.md)
