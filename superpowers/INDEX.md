# INDEX — superpowers/

**교차 서비스** 설계 스펙과 이슈 계획. 한 repo 안에서 끝나는 설계는 여기가 아니라 그 repo의 `docs/superpowers/`에 둔다.

제품 방향과 충돌하면 [pm/](../pm/INDEX.md)이 우선한다.

## 설계 스펙 (`specs/`)

| 파일 | 내용 | 상태 |
|---|---|---|
| [specs/2026-08-01-feature-contract-documentation-design.md](specs/2026-08-01-feature-contract-documentation-design.md) | Web→Server→Agent 전체 왕복을 사용자 기능 6개로 나누는 계약 문서화 설계 | 구현 전 |
| [specs/2026-07-22-offline-meeting-product-design.md](specs/2026-07-22-offline-meeting-product-design.md) | **기획 v2** — 오프라인 회의 중심 제품 기획 (도메인 구조·챗봇 2종·승인 실행) | 현행 |
| [specs/2026-07-21-heymoa-service-contracts-design.md](specs/2026-07-21-heymoa-service-contracts-design.md) | 3-서비스 아키텍처·통신 계약 설계 (SSE passthrough·tee·callback) | **일부 대체** — 상단 경고 참조 |
| [specs/2026-07-23-hermes-default-gateway-notion-document-style-design.md](specs/2026-07-23-hermes-default-gateway-notion-document-style-design.md) | Hermes 진입점을 `#헤르메스`로 통합, Profile을 `default` 하나로 | 현행 |

## 이슈 계획 (`plans/`)

| 파일 | 내용 |
|---|---|
| [plans/2026-08-01-feature-contract-documentation.md](plans/2026-08-01-feature-contract-documentation.md) | 사용자 기능 6개의 Web→Server→Agent 전체 왕복 계약·시각화·예제·오류 문서 작성 계획 |
| [plans/2026-07-22-offline-meeting-mvp-issue-plan.md](plans/2026-07-22-offline-meeting-mvp-issue-plan.md) | 기획 v2를 기능 단위로 분해한 Linear 이슈 재편성의 단일 출처 |
| [plans/2026-07-26-mvp1-architecture-docs.md](plans/2026-07-26-mvp1-architecture-docs.md) | MVP1 교차 서비스 아키텍처·레포별 참조·decision 계층 정리 실행 계획 |

---

> **인덱스 갱신 의무** — 이 폴더의 문서를 추가·이동·삭제·개명하면 **같은 커밋에서** 위 표를 고친다. 상위 폴더 INDEX의 항목 수·설명도 함께 본다. 규칙: [AGENTS.md](../AGENTS.md)
