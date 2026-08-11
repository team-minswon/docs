# INDEX — legacy/ (동결)

> **2026-08-11에 동결된 기록이다.** 이 파일이 설명하는 `pm/`·`develop/`는 그날 통째로 `legacy/` 아래로 내려왔고, 그 뒤로 갱신하지 않는다. 지금 유효한 구조와 이관 배경은 [README.md](../README.md)에 있다.
>
> 아래 본문은 이관 당시 그대로다. 경로는 전부 이 폴더(`legacy/`) 기준으로 읽는다.

---

# INDEX — docs/

HeyMoa 공통 문서 저장소의 **라우팅 표**. 문서를 찾을 때 전체 grep 전에 여기부터 본다.
각 폴더에도 같은 이름의 `INDEX.md`가 있고, 하위로 내려가며 좁혀 들어간다.

## 최상위 폴더

| 폴더 | 담는 것 | 이럴 때 |
|---|---|---|
| [pm/](pm/INDEX.md) | 제품 관리 정본 — 비전·PRD·화면·스토리·리서치·스프린트 + 도구 운영 | 무엇을 왜 만드나 / 어떻게 굴리나 |
| [develop/](develop/INDEX.md) | 구현 단계(MVP)별 아키텍처 + **통신 계약** — 서비스별 책임 요약, 구현 레포 영구 링크, OpenAPI·AsyncAPI 원본·미러 | 실제로 어떻게 만들어졌나 / 어느 레포가 무엇을 소유하나 / API·이벤트 스키마 |

> **`contracts/`는 최상위가 아니다.** 2026-07-26에 `develop/MVP1/contracts/`로 내려갔고 2026-08-02에 [develop/MVP2/contracts/](develop/MVP2/contracts/INDEX.md)로 옮겼다 — 계약은 그 단계의 구현을 비추는 산출물이라 단계 폴더 안에 둔다. 이관 이력은 [README.md](../README.md)의 이관 원장.

## 루트 파일

| 파일 | 내용 |
|---|---|
| [CLAUDE.md](../CLAUDE.md) | ⭐ **프로젝트 전제 (메모리)** — MVP 1 = PoC라는 단계 인식, PM 문서=최종 기획 / MVP=파생물, 작업 규칙, 하지 말 것 |
| [README.md](../README.md) | 저장소 성격·경계 규칙·구현 repo 관계·**이관 원장** (사람용 서술) |
| [AGENTS.md](../AGENTS.md) | 에이전트 작업 규칙 — INDEX 기반 탐색, 인덱스 갱신 의무, 금지 사항 |
| INDEX.md | 이 파일 |

## 자주 찾는 문서

| 찾는 것 | 문서 |
|---|---|
| ⭐ **결정 정본** ("이거 왜 이렇게 정했지") | [pm/DECISIONS.md](pm/DECISIONS.md) |
| ⭐ **가설·확인된 사실** (근거를 대야 할 때) | [pm/HYPOTHESES.md](pm/HYPOTHESES.md) |
| ⭐ **경쟁 분석 현행 회차** | [pm/5-research/competitive/2026-08-01/](pm/5-research/competitive/2026-08-01/INDEX.md) |
| 경쟁 분석 좌표계 (축 A1~A9·X1~X5) | [pm/5-research/competitive/2026-08-01/06-capability-axes.md](pm/5-research/competitive/2026-08-01/06-capability-axes.md) |
| 시장 규모 TAM/SAM/SOM | [pm/5-research/market-sizing.md](pm/5-research/market-sizing.md) |
| 기록·인덱싱 규약 (새 산출물을 만들 때) | [pm/0-operations/records-and-indexing.md](pm/0-operations/records-and-indexing.md) |
| 제품 한 줄 정의·원칙 7 | [pm/1-vision/vision-and-principles.md](pm/1-vision/vision-and-principles.md) |
| 기능 요구사항 FR-1~9와 구현 상태 | [pm/2-product/functional-requirements.md](pm/2-product/functional-requirements.md) |
| 도메인 규칙 (회의 상태·권한·ACTIVE 정의) | [pm/2-product/domain-model.md](pm/2-product/domain-model.md) |
| 지금 무엇을 만드는 단계인가 | [pm/1-vision/roadmap.md](pm/1-vision/roadmap.md) · [pm/6-sprints/mvp-2-plan.md](pm/6-sprints/mvp-2-plan.md) |
| 단계 전환 조건 | [pm/2-product/release-gates.md](pm/2-product/release-gates.md) |
| 알려진 불일치·미결 이슈 | [pm/2-product/open-issues.md](pm/2-product/open-issues.md) |
| 화면이 무엇을 해야 하는가 | [pm/3-screens/](pm/3-screens/INDEX.md) |
| 인수 조건 (Given/When/Then) | [pm/4-user-stories/](pm/4-user-stories/INDEX.md) |
| API 스키마·SSE 이벤트 | [develop/MVP2/contracts/](develop/MVP2/contracts/INDEX.md) |
| 3-서비스가 어떻게 엮이나 | [develop/MVP1/README.md](develop/MVP1/README.md) |
| branch·PR·CI 규칙 | [pm/tools/github/README.md](pm/tools/github/README.md) |
| Linear 이슈 형식·상태 판단 | [pm/tools/linear/README.md](pm/tools/linear/README.md) |
| 스프린트 계획·회고 양식 | [pm/0-operations/INDEX.md](pm/0-operations/INDEX.md) |

---

> **인덱스 갱신 의무** — 이 폴더의 문서를 추가·이동·삭제·개명하면 **같은 커밋에서** 위 표를 고친다. 상위 폴더 INDEX의 항목 수·설명도 함께 본다. 규칙: [AGENTS.md](../AGENTS.md)
