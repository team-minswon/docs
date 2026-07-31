# INDEX — docs/

HeyMoa 공통 문서 저장소의 **라우팅 표**. 문서를 찾을 때 전체 grep 전에 여기부터 본다.
각 폴더에도 같은 이름의 `INDEX.md`가 있고, 하위로 내려가며 좁혀 들어간다.

## 최상위 폴더

| 폴더 | 담는 것 | 이럴 때 |
|---|---|---|
| [pm/](pm/INDEX.md) | 제품 관리 정본 — 비전·PRD·화면·스토리·리서치·스프린트 + 도구 운영 | 무엇을 왜 만드나 / 어떻게 굴리나 |
| [superpowers/](superpowers/INDEX.md) | 교차 서비스 설계 스펙·이슈 계획 | 3-서비스 구조·SSE·계약의 설계 근거 |
| [develop/](develop/INDEX.md) | 구현 단계(MVP)별 아키텍처 + **통신 계약** — 서비스별 책임 요약, 구현 레포 영구 링크, OpenAPI·AsyncAPI 원본·미러 | 실제로 어떻게 만들어졌나 / 어느 레포가 무엇을 소유하나 / API·이벤트 스키마 |
| [sprint2/](sprint2/INDEX.md) | 진행 중 Sprint 2 교차 서비스 설계·판단 + 구현 저장소 spec/plan mirror | Sprint 2 작업과 서비스별 최신 이슈 문서를 찾을 때 |

> **`contracts/`는 최상위가 아니다.** 2026-07-26에 [develop/MVP1/contracts/](develop/MVP1/contracts/INDEX.md)로 내려갔다 — 계약은 그 단계의 구현을 비추는 산출물이라 단계 폴더 안에 둔다. 이관 이력은 [README.md](README.md)의 이관 원장.

## 루트 파일

| 파일 | 내용 |
|---|---|
| [README.md](README.md) | 저장소 성격·경계 규칙·구현 repo 관계·**이관 원장** (사람용 서술) |
| [AGENTS.md](AGENTS.md) | 에이전트 작업 규칙 — INDEX 기반 탐색, 인덱스 갱신 의무, 금지 사항 |
| INDEX.md | 이 파일 |

## 자주 찾는 문서

| 찾는 것 | 문서 |
|---|---|
| 제품 한 줄 정의·원칙 7 | [pm/1-vision/vision-and-principles.md](pm/1-vision/vision-and-principles.md) |
| 기능 요구사항 FR-1~9와 구현 상태 | [pm/2-product/functional-requirements.md](pm/2-product/functional-requirements.md) |
| 도메인 규칙 (회의 상태·권한·ACTIVE 정의) | [pm/2-product/domain-model.md](pm/2-product/domain-model.md) |
| 지금 무엇을 만드는 단계인가 | [pm/1-vision/roadmap.md](pm/1-vision/roadmap.md) · [pm/6-sprints/mvp-2-plan.md](pm/6-sprints/mvp-2-plan.md) |
| Sprint 2 설계·판단·구현 repo mirror | [sprint2/](sprint2/INDEX.md) · [sprint2/decision/mirrors/](sprint2/decision/mirrors/INDEX.md) |
| 단계 전환 조건 | [pm/2-product/release-gates.md](pm/2-product/release-gates.md) |
| 알려진 불일치·미결 이슈 | [pm/2-product/open-issues.md](pm/2-product/open-issues.md) |
| 화면이 무엇을 해야 하는가 | [pm/3-screens/](pm/3-screens/INDEX.md) |
| 인수 조건 (Given/When/Then) | [pm/4-user-stories/](pm/4-user-stories/INDEX.md) |
| API 스키마·SSE 이벤트 | [develop/MVP1/contracts/](develop/MVP1/contracts/INDEX.md) |
| 3-서비스가 어떻게 엮이나 | [develop/MVP1/README.md](develop/MVP1/README.md) |
| branch·PR·CI 규칙 | [pm/tools/github/README.md](pm/tools/github/README.md) |
| Linear 이슈 형식·상태 판단 | [pm/tools/linear/README.md](pm/tools/linear/README.md) |
| 스프린트 계획·회고 양식 | [pm/0-operations/INDEX.md](pm/0-operations/INDEX.md) |

---

> **인덱스 갱신 의무** — 이 폴더의 문서를 추가·이동·삭제·개명하면 **같은 커밋에서** 위 표를 고친다. 상위 폴더 INDEX의 항목 수·설명도 함께 본다. 규칙: [AGENTS.md](AGENTS.md)
