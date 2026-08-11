# INDEX — pm/tools/

**제품을 어떤 도구로 굴리는가** — Slack 요청·승인, Linear 실행 원장, Notion 결정 기록, GitHub 구현 근거, Hermes 제어 계층.

도구는 원본을 소유하지 않는다. 제품 판단·요구사항·스토리는 [상위 층위](../INDEX.md)(`1-vision`~`6-sprints`)가 정본이다.

## 도구별 운영

| 폴더 | 담당 | 원본으로 소유하는 것 |
|---|---|---|
| [slack/](slack/INDEX.md) | 채널·스레드·승인 형식·Gateway | 사람의 요청, 변경 제안, 승인·보류 |
| [linear/](linear/INDEX.md) | 이슈 형식·상태 판단·MCP 범위 | 담당자·기한·우선순위·상태·의존성 |
| [notion/](notion/INDEX.md) | 초기 구조·회의록·자동화 단계 | 제품 문제, 현재 MVP, 결정 이유 |
| [github/](github/INDEX.md) | branch·PR·CI 최소 규칙 | 코드·repo-local 설계·diff·review·CI |
| [hermes/](hermes/INDEX.md) | PM Agent 운영 모델·프로필·팀 접근 | **없음** — 원본을 소유하지 않고 연결·비교·실행 |
| [plans/](plans/INDEX.md) | 위 운영의 도입 실행 계획 4건 | — |

## 이 폴더의 파일

| 파일 | 내용 |
|---|---|
| [README.md](README.md) | 운영 검토 종합 — 결론·현재 상태·**P0 최우선 조치**·목표 경계·공통 연결 규칙·매일 13시 회의 운영·도입 순서 | 
| INDEX.md | 이 파일 |

## 운영 설계 (`designs/`)

| 파일 | 내용 | Linear |
|---|---|---|
| [designs/2026-07-21-ai-development-workflow-design.md](designs/2026-07-21-ai-development-workflow-design.md) | AI 개발 워크플로 통합 — PM 문서 운영·Linear–Hermes 연동·정기 자동화·repo별 코딩 Agent 표준 | APP-91 |
| [designs/2026-07-22-pm-standards-and-template-governance-design.md](designs/2026-07-22-pm-standards-and-template-governance-design.md) | 3인 팀 PM 문서·규약 — 적게 쓰고 원본을 링크한다 | APP-92 |
| [designs/2026-07-22-hermes-pm-sync-workflow-design.md](designs/2026-07-22-hermes-pm-sync-workflow-design.md) | Hermes PM 연동·동기화 워크플로 | APP-93 |
| [designs/2026-07-22-hermes-pm-team-mcp-access-design.md](designs/2026-07-22-hermes-pm-team-mcp-access-design.md) | 3인 팀 접근 — Slack + SSH CLI, MCP server는 필요할 때만 | APP-95 |
| [designs/2026-07-26-codex-project-skill-governance-design.md](designs/2026-07-26-codex-project-skill-governance-design.md) | Codex 프로젝트 스킬 선택·플러그인 설치 경계 | — |

> 주의: 과거 설계에는 폐기된 결정(Linear 단일 승인 창구, Adapter 설계)이 남아 있을 수 있다. **현재 운영 판단은 [README.md](README.md)와 각 도구 README가 우선한다.**

---

> **인덱스 갱신 의무** — 이 폴더의 문서를 추가·이동·삭제·개명하면 **같은 커밋에서** 위 표를 고친다. 상위 폴더 INDEX의 항목 수·설명도 함께 본다. 규칙: [AGENTS.md](../../../AGENTS.md)
