# HeyMoa docs

갱신: 2026-07-26

HeyMoa의 **제품 판단 · 도구 운영 · 서비스 계약**을 담는 공통 저장소. 코드는 각 구현 repo에, 구현 세부 설계는 그 repo의 `docs/`에 둔다.

> **문서를 찾을 때는 [INDEX.md](INDEX.md)부터.** 전체 검색보다 빠르다 — 각 폴더에도 같은 이름의 `INDEX.md`가 있어 하위로 좁혀 들어간다. 이 README는 "왜 이렇게 되어 있나"(경계 규칙·정본 관계·이관 이력)를 다룬다.
>
> 에이전트로 작업한다면 [AGENTS.md](AGENTS.md)를 먼저 읽는다 — 탐색 규칙과 **인덱스 갱신 의무**가 있다.

## 세 갈래

| 폴더 | 무엇 | 누가 볼 때 | 진입점 |
|---|---|---|---|
| **[pm/](pm/INDEX.md)** | 제품 관리 정본 — 비전·요구사항·화면·스토리·리서치·스프린트 + 도구 운영 | "무엇을 왜 만들고, 어떻게 굴리나" | [pm/INDEX.md](pm/INDEX.md) |
| **[superpowers/](superpowers/INDEX.md)** | 교차 서비스 설계 스펙·이슈 계획 | "구조를 어떻게 잡았나" | [superpowers/INDEX.md](superpowers/INDEX.md) |
| **[develop/](develop/INDEX.md)** | 구현 단계(MVP)별 아키텍처 + **통신 계약** (OpenAPI/AsyncAPI) | "실제로 어떻게 만들었고, 서비스가 어떻게 연결되나" | [develop/INDEX.md](develop/INDEX.md) |

경계 규칙 — 같은 사실을 두 곳에 복사하지 않는다.

```
pm/                        무엇을 왜 만드나 (제품 판단의 정본)
  └ pm/tools/              어떤 도구로 굴리나 (요청·승인·실행 원장) — 원본을 소유하지 않음
  ↓ 파생
superpowers/               교차 서비스 설계·이슈 분해
  ↓ 파생
develop/MVP{n}/            그 단계를 실제로 어떻게 만들었나
  ├ README.md              교차 서비스 정본 (흐름·데이터 소유권·공통 규약)
  ├ {ai,server,web}/       서비스별 책임 요약 + 구현 레포 영구 링크
  ├ contracts/             서비스가 어떻게 연결되나 (계약 registry)
  └ decision/              Linear Issue 단위 spec/plan
  ↓ 파생
각 구현 repo               코드·repo-local 설계·검증
```

충돌 시 우선순위: **pm/ > superpowers/specs > develop/MVP{n}/contracts** (계약은 구현을 비추는 산출물)

**`contracts/`가 왜 `develop/MVP{n}/` 아래인가** — 계약은 그 단계의 구현을 비추는 산출물이라 단계와 함께 나이를 먹는다. 최상위에 두면 MVP2 계약이 생겼을 때 어느 단계의 것인지가 경로에서 사라진다. 2026-07-26 이관(아래 원장).

## 폴더별 파일 목록

파일 단위 목록은 각 폴더의 INDEX가 정본이다. 이 README에 같은 표를 두 번 쓰지 않는다.

| 폴더 | INDEX |
|---|---|
| 제품 관리 전체 | [pm/INDEX.md](pm/INDEX.md) |
| ├ 문서 운영 절차·템플릿 | [pm/0-operations/INDEX.md](pm/0-operations/INDEX.md) |
| ├ 비전·방향성 | [pm/1-vision/INDEX.md](pm/1-vision/INDEX.md) |
| ├ 제품 요구사항 (PRD) | [pm/2-product/INDEX.md](pm/2-product/INDEX.md) |
| ├ 화면 요구·수용 기준 | [pm/3-screens/INDEX.md](pm/3-screens/INDEX.md) |
| ├ 유저 스토리 | [pm/4-user-stories/INDEX.md](pm/4-user-stories/INDEX.md) |
| ├ 시장·경쟁 리서치 | [pm/5-research/INDEX.md](pm/5-research/INDEX.md) |
| ├ 스프린트 기록·백로그 | [pm/6-sprints/INDEX.md](pm/6-sprints/INDEX.md) |
| ├ HTML 레퍼런스 | [pm/7-reference/INDEX.md](pm/7-reference/INDEX.md) |
| ├ 외부 스킬 채택 판정 | [pm/skills/INDEX.md](pm/skills/INDEX.md) |
| └ 도구 운영 | [pm/tools/INDEX.md](pm/tools/INDEX.md) — [slack](pm/tools/slack/INDEX.md) · [linear](pm/tools/linear/INDEX.md) · [notion](pm/tools/notion/INDEX.md) · [github](pm/tools/github/INDEX.md) · [hermes](pm/tools/hermes/INDEX.md) · [plans](pm/tools/plans/INDEX.md) |
| 교차 서비스 설계 | [superpowers/INDEX.md](superpowers/INDEX.md) |
| 구현 단계별 아키텍처 | [develop/INDEX.md](develop/INDEX.md) |
| ├ MVP1 (동결) | [develop/MVP1/INDEX.md](develop/MVP1/INDEX.md) — [ai](develop/MVP1/ai/INDEX.md) · [server](develop/MVP1/server/INDEX.md) · [web](develop/MVP1/web/INDEX.md) · [features](develop/MVP1/features/INDEX.md) · [decision](develop/MVP1/decision/INDEX.md) |
| └ MVP2 (현재) | [develop/MVP2/INDEX.md](develop/MVP2/INDEX.md) — [contracts](develop/MVP2/contracts/INDEX.md) · [interfaces](develop/MVP2/interfaces/INDEX.md) · [analytics](develop/MVP2/analytics/measurement-schema.md) · [decision](develop/MVP2/decision/INDEX.md) |

`pm/`의 숫자 접두어(0~7)는 **읽는 순서가 있는 제품 문서 층위**다. 숫자 없는 폴더(`skills/`·`tools/`)는 그 층위를 지탱하는 지원 체계다.
`0-operations/`는 **이 문서 체계를** 유지하는 절차, `tools/`는 **제품을** 굴리는 도구 운영이다 — 둘 다 "운영"이지만 대상이 다르다.

## 구현 repo

| repo | 역할 | 이 저장소와의 관계 |
|---|---|---|
| `heymoa-web` | Next.js 클라이언트 | `openapi3-server.yml` → orval 생성 |
| `heymoa-server` | Kotlin Spring — 유일한 public edge | REST·AsyncAPI를 빌드에서 생성해 `develop/MVP2/contracts/`로 미러 |
| `heymoa-agent` | FastAPI + LangGraph — 내부 전용 AI | `openapi3-ai.yml`을 `develop/MVP2/contracts/`에서 받아 구현 |
| `heymoa-infra` | terraform · monitoring | — |
| `heymoa-stt` | (예정) STT 자체 서빙 | — |

기능별 설계·계획은 각 repo의 `docs/superpowers/`에 둔다. 교차 서비스 계약과 운영 정책만 이 저장소에 둔다 ([pm/tools/github/README.md](pm/tools/github/README.md) "구현 문서 위치").

## 이관 원장

경로 변경 이력. 다른 repo의 `AGENTS.md`·`CLAUDE.md`나 Notion·Linear·홈서버 설정에 옛 경로가 남아 있을 수 있으므로, **필요할 때 이 표를 보고 순차적으로 갱신한다.** 한 번에 전부 고치지 않는다.

| 구 경로 | 신 경로 | 이관일 | 저장소 외부 참조처 갱신 |
|---|---|---|---|
| `proposal/` | `pm/` | 2026-07-26 | [ ] 각 repo `AGENTS.md`·`CLAUDE.md` · [ ] Notion `현재 MVP` |
| `pm/README.md` | `pm/tools/README.md` | 2026-07-26 | [ ] Notion 운영 페이지 |
| `pm/slack/` | `pm/tools/slack/` | 2026-07-26 | [ ] Hermes 프로필 설정 |
| `pm/linear/` | `pm/tools/linear/` | 2026-07-26 | [ ] Linear 이슈 본문 링크 |
| `pm/notion/` | `pm/tools/notion/` | 2026-07-26 | [ ] Notion 운영 페이지 |
| `pm/github/` | `pm/tools/github/` | 2026-07-26 | [ ] 각 repo PR 템플릿 |
| `pm/hermes/` | `pm/tools/hermes/` | 2026-07-26 | [ ] 홈서버 `heymoa-pm` 스킬 경로 |
| `pm/designs/` | `pm/tools/designs/` | 2026-07-26 | 없음 (저장소 내부 참조만) |
| `pm/plans/` | `pm/tools/plans/` | 2026-07-26 | 없음 (저장소 내부 참조만) |
| `automation/knowledge-graph/` | `pm/tools/hermes/knowledge-graph/` | 2026-07-26 | [ ] Hermes cron/wrapper 경로 |
| `knowledge-graphs/` | `pm/tools/hermes/knowledge-graph/graphs/` | 2026-07-26 | [ ] Hermes graph 조회 경로 |
| `contracts/heymoa-server.openapi.yml` | `contracts/openapi3-server.yml` | 2026-07-25 | [ ] server 빌드의 미러 출력 경로 |
| `contracts/heymoa-ai.openapi.yml` | `contracts/openapi3-ai.yml` | 2026-07-25 | [ ] ai repo 미러 경로 |
| `contracts/agent-chat.*.asyncapi.yml`<br>`contracts/transcription.asyncapi.yml` | `contracts/asyncapi-web-server.yml`<br>`contracts/asyncapi-server-ai.yml` | 2026-07-25 | [ ] server AsyncAPI 생성 경로 |
| `contracts/` (폴더 전체) | `develop/MVP1/contracts/` | 2026-07-26 | [ ] heymoa-server `AGENTS.md` 미러 복사 경로 · [ ] heymoa-web `openapi3.yml` 동기화 절차 · [ ] heymoa-ai 계약 참조 · [ ] 각 repo PR 템플릿·CI의 계약 경로 · [ ] Hermes `heymoa-docs-retrieval` 인덱싱 경로 |
| `develop/MVP1/contracts/`<br>`develop/MVP1/interfaces/` | `develop/MVP2/contracts/`<br>`develop/MVP2/interfaces/` | 2026-08-02 | [ ] heymoa-server `AGENTS.md` 미러 복사 경로 · [ ] heymoa-web 계약 동기화 절차 · [ ] Hermes 인덱싱 경로 |
| `sprint2/` | `develop/MVP2/decision/` | 2026-08-02 | 없음 (어느 INDEX도 안 가리키던 자리) |

`pm/tools/` 아래 문서 본문의 `docs/pm/` 표기는 이제 이 저장소의 `pm/tools/`를 가리킨다 — 문서를 손댈 때 함께 정정한다.

### 이관 규칙

- 저장소 **내부** 상대 링크는 이관과 같은 커밋에서 고친다. 깨진 링크를 남기지 않는다.
- 저장소 **외부** 참조(다른 repo, Notion, Linear, 홈서버 설정)는 위 체크박스로 추적하고 **그 도구를 만질 일이 생겼을 때 함께** 고친다. 이관만을 위한 별도 작업을 만들지 않는다.
- 새 이관이 생기면 이 표에 행을 추가한다. **행을 지우지 않는다** — 옛 경로를 기억하는 사람이 찾아온다.
- 폴더 이동은 `git mv`로 한다 (이력 보존).
- 이관 직후 상대 링크를 전수 검증한다 (마크다운·HTML의 모든 상대 링크가 실제 파일로 해석되는지).

## 변경 이력

| 날짜 | 변경 |
|---|---|
| 2026-08-02 | **브랜치를 `main` 하나로 합침.** `dev`가 계약 미러만 받고 `main`이 PM 문서만 받아 두 달 가까이 갈라져 있었다 — 어느 쪽을 봐야 하는지가 문서마다 달랐다. `dev`를 병합하고 지웠다. **이제 이 저장소는 `main`에 바로 push한다** |
| 2026-08-02 | `develop/MVP2/` 착수 — 계약과 interfaces를 MVP1에서 복사해 옮기고 MVP1 사본은 동결. 루트에 떠 있던 `sprint2/` 5개 문서를 `develop/MVP2/decision/`으로 내림 |
| 2026-07-26 | `develop/` 신설 — 구현 단계(MVP)별 아키텍처 문서 도입. `contracts/`를 `develop/MVP1/contracts/`로 내려 계약을 단계에 귀속시킴. 최상위 세 갈래는 `pm/` · `superpowers/` · `develop/` |
| 2026-07-26 | 폴더별 `INDEX.md` 20개 신설 + `AGENTS.md` 신설 — INDEX 기반 탐색과 인덱스 갱신 의무를 규칙화. README는 서술, INDEX는 파일 라우팅으로 역할 분리 |
| 2026-07-26 | `proposal/` → `pm/` 흡수, 구 `pm/` 루트의 도구 문서 → `pm/tools/`로 내림, 이관 원장 도입 |
