# INDEX — develop/MVP1/decision/

> 갱신일 2026-07-31

MVP1 시점의 구현 구조와 의사결정 경계를 찾는 진입점이다. MVP1 아키텍처·계약은 이 단계 폴더에 스냅숏으로 보존하지만, 구현 저장소의 spec/plan mirror는 진행 중인 운영 자료이므로 Sprint 2 시작에 맞춰 [`sprint2/decision/mirrors/`](../../../sprint2/decision/mirrors/INDEX.md)로 이관했다. 이 폴더에는 mirror corpus를 중복 보관하지 않는다.

| 범위 | 문서 | 이럴 때 읽는다 |
|---|---|---|
| 제품 범위·우선순위 | [`pm/`](../../../pm/INDEX.md) | 무엇을 왜 만들었는지 판단할 때 |
| 교차 서비스 brainstorming·spec·plan | [`superpowers/`](../../../superpowers/INDEX.md) | 둘 이상의 서비스가 함께 바뀐 설계 근거를 볼 때 |
| 시스템·AWS·AA·IA·DA | [`architecture/`](../architecture/INDEX.md) | MVP1 전체 구조와 책임 경계를 볼 때 |
| server-web·server-ai 공통 규약 | [`interfaces/`](../interfaces/INDEX.md) | MVP1 통신 방식과 공통 규칙을 볼 때 |
| OpenAPI·AsyncAPI 스키마 | [`contracts/`](../contracts/INDEX.md) | MVP1 필드·enum·event 값을 볼 때 |
| 진행 중 구현 저장소 Issue 문서 | [`sprint2/decision/mirrors/`](../../../sprint2/decision/mirrors/INDEX.md) | 서비스별 spec·plan·판단의 최신 mirror를 찾을 때 |

이관 이력과 외부 참조 갱신 상태는 루트 [`README.md`](../../../README.md)의 이관 원장을 따른다.
