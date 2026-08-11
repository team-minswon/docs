# INDEX — pm/2-product/

**정확히 무엇을 만드는가.** 기능·비기능 요구사항과 릴리스 경계의 정본. 구현 세부 설계는 각 repo, 통신 계약은 [contracts/](../../develop/MVP2/contracts/INDEX.md)가 정본이다.

| 파일 | 내용 | 이럴 때 읽는다 |
|---|---|---|
| [README.md](README.md) | 폴더 요약 + 문서별 갱신 트리거 | 진입점 |
| [prd-mvp2.md](prd-mvp2.md) | **MVP 2 PRD (조립형)** — 목표·**비목표**·중단 조건·성공 지표 3개·범위·가설 | **이번 단계에 무엇을 왜 만드나** — 팀·외부 설명의 진입점 |
| [feature-specs/](feature-specs/INDEX.md) | **세부 기능 명세** — 기능별 가치·동작·제약·예외·인수 조건·미결 (FR과 코드 사이의 층) | 기능을 구현하기 전, 제품 판단이 필요한 지점 확인 |
| [feature-value-map.md](feature-value-map.md) | **기존 기능 전수 재판정** — 유지/축소/변형/연기/폐기/신규 · 우선순위 4단계 · **버리는 것 8개** | 무엇을 만들지·버릴지 정할 때 |
| [analytics-spec.md](analytics-spec.md) | **제품 계측** — `analytics_event` 스키마 · 이벤트 **15개** · **조회 SQL 4개** · 개인정보 처리 · 첫날 체크리스트 | 지표를 구현할 때, "그 숫자 어떻게 뽑았나" 답할 때 |
| [functional-requirements.md](functional-requirements.md) | **FR-1~11** + 구현 상태(✅🔧📋❌) · 단계 배정 · 제외 근거. 번호 영구 불변 | 기능 범위·현재 상태 확인 |
| [domain-model.md](domain-model.md) | 계층·권한 · **회의 상태와 ACTIVE 정의** · 챗봇 2종 · 도구 승인 | 규칙을 코드로 옮기기 전 **필수** |
| [decision-ontology.md](decision-ontology.md) | **Decision 시간축 스키마** · decision key 판정 · **conflict taxonomy 5종** · 안건 연결 규칙 | F8-5 착수 전 · 충돌 감지를 설계할 때 |
| [system-context.md](system-context.md) | 서비스 구성(web·server·ai) · 데이터 소유권 · 통신 원칙 | 어느 서비스가 무엇을 소유하나 |
| [quality-requirements.md](quality-requirements.md) | NFR — 보안·성능·가용성·관측성 | 비기능 기준이 필요할 때 |
| [release-gates.md](release-gates.md) | MVP 단계별 진입/종료 조건 · **판정 근거 규격** · 문서·실물 일치 감사 · red-team/pre-mortem 시점 | 단계 전환 판정, 검증 시나리오 작성 |
| [open-issues.md](open-issues.md) | 미결·열린 이슈 원장 + **등재 규격 4요소** · **2026-08-01 코드 대조 발견 6건** | 불일치를 발견했을 때, 알려진 문제 확인 |

---

> **인덱스 갱신 의무** — 이 폴더의 문서를 추가·이동·삭제·개명하면 **같은 커밋에서** 위 표를 고친다. 상위 폴더 INDEX의 항목 수·설명도 함께 본다. 규칙: [AGENTS.md](../../../AGENTS.md)
