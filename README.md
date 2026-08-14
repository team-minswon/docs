# HeyMoa docs

갱신: 2026-08-14

HeyMoa의 **제품 판단 · 서비스 계약 · 아키텍처**를 담는 공통 저장소. 코드는 각 구현 repo에, 구현 세부 설계는 그 repo의 `docs/`에 둔다.

> 에이전트로 작업한다면 [AGENTS.md](AGENTS.md), 프로젝트 전제는 [CLAUDE.md](CLAUDE.md)를 먼저 읽는다.

## 지금 구조

2026-08-11에 **기존 문서 전부를 `legacy/`로 내리고 `product/`를 새로 쓰기 시작했다.** 아래 두 폴더가 전부다.

| 폴더 | 무엇 | 상태 |
|---|---|---|
| **[product/](product/README.md)** | 제품의 의도 — 비전·로드맵·유저플로우·요구사항·결정 원장 | 문서 완성 · 제안 결정 최종 검토 대기 |
| **legacy/** | 2026-08-10까지의 `pm/`·`develop/` 전부 | **동결.** 참조는 하되 갱신하지 않는다 |

### 이관 배경

`pm/` 한 폴더에 여섯 가지 역할이 다 들어 있었다 — 의도(비전)·약속(요구사항)·근거(리서치)·실행(스프린트)·원장(결정)·운영(도구). 그래서 파일이 210개까지 늘었고 아무도 전체를 읽지 못하게 됐다.

더 큰 문제는 **`pm/`이 `develop/`을 읽지 않았다**는 것이다. `pm/2-product/system-context.md`와 `develop/MVP{n}/architecture/`가 같은 사실을 각자 적었다. 둘 다 정본을 자처했고 어긋나도 아무도 몰랐다. 같은 숫자가 세 문서에서 달랐다 — 기능 요구사항 개수가 `pm/README`에서는 9개, `2-product/README`에서는 8개, `2-product/INDEX`에서는 11개였다 (실제는 11개).

그래서 **의도와 사실을 한 저장소 안에 두고 한 PR에서 함께 고치게** 만든다. 링크가 깨지면 검증에서 잡히고, 잡히면 고쳐진다. 규칙으로 지키게 하는 대신 구조가 강제하게 했다.

### 인덱스 제외 원칙

`INDEX.md`를 폴더마다 두던 방식을 **폐기했다.** 문서를 추가할 때마다 사람이 표를 고쳐야 했다. 고치지 않으면 인덱스가 조용히 거짓말을 했다 — 실제로 이관 직전 네 곳이 낡아 있었다.

탐색은 **소스 바깥에서 나중에 붙인다.** 폴더마다 `README.md` 하나만 두고 목록·순서·사이드바는 발행 계층이 생성한다. 소스에는 사람이 읽는 산문만 남는다.

## 구현 repo

| repo | 역할 | 이 저장소와의 관계 |
|---|---|---|
| `heymoa-web` | Next.js 클라이언트 | `openapi3-server.yml` → orval 생성 |
| `heymoa-server` | Kotlin Spring — 유일한 public edge | REST·AsyncAPI를 빌드에서 생성해 계약 폴더로 미러 |
| `heymoa-ai` | FastAPI + LangGraph — 내부 전용 AI | `openapi3-ai.yml`을 계약 폴더에서 받아 구현 |
| `heymoa-infra` | monitoring | — |

`heymoa-stt`는 **만들지 않는다** (`S-014`, 2026-08-01). STT는 외부 API를 쓴다.

## 이관 원장

경로 변경 이력. 다른 repo의 `AGENTS.md`·`CLAUDE.md`나 Notion·Linear·홈서버 설정에 옛 경로가 남아 있을 수 있으므로 **필요할 때 이 표를 보고 순차적으로 갱신한다.** 한 번에 전부 고치지 않는다.

| 구 경로 | 신 경로 | 이관일 | 저장소 외부 참조처 갱신 |
|---|---|---|---|
| `product/definition/domains/`의 영문 폴더·파일명<br>`team-project-space/` · `meeting-record/` · `meeting-outcomes/` · `meeting-support/` · `project-memory/` · `project-qa/` · `external-tools-execution/` | 같은 자리의 한글 기능명<br>`팀-프로젝트-공간/` · `회의-기록/` · `회의-결과-정리/` · `회의-지원/` · `프로젝트-기억/` · `프로젝트-문답/` · `외부-연결-실행/`<br>하위 기능 문서 17개도 함께 옮겼다 | 2026-08-14 | [ ] Hermes `heymoa-docs-retrieval` 인덱싱 경로 |
| `pm/` (전체) | `legacy/pm/` | 2026-08-11 | [ ] 각 repo `AGENTS.md`·`CLAUDE.md` · [ ] Hermes `heymoa-docs-retrieval` 인덱싱 경로 · [ ] Notion 문서 지도 · [ ] Linear 이슈 본문 링크 |
| `develop/` (전체) | `legacy/develop/` | 2026-08-11 | [ ] heymoa-server 계약 미러 출력 경로 · [ ] heymoa-web 계약 동기화 절차 · [ ] heymoa-ai 계약 참조 · [ ] 각 repo PR 템플릿·CI |
| `INDEX.md` | `legacy/INDEX.md` | 2026-08-11 | 없음 (저장소 내부 참조만) |
| `superpowers/` | (삭제) — 설계 근거는 `develop/MVP{n}/architecture/`, 제품 기획은 `pm/2-product/feature-specs/` | 2026-08-03 | [ ] Hermes brain corpus 경로 · [ ] Notion 문서 지도 |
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

2026-08-11 이관으로 위 표의 `pm/`·`develop/`로 시작하는 신 경로는 모두 앞에 `legacy/`가 붙는다. 행을 고치지 않고 이 문장으로 대신한다 — **옛 경로로 찾아오는 사람이 아직 있다.**

### 이관 규칙

- 저장소 **내부** 상대 링크는 이관과 같은 커밋에서 고친다. 깨진 링크를 남기지 않는다.
- 저장소 **외부** 참조(다른 repo, Notion, Linear, 홈서버 설정)는 위 체크박스로 추적하고 **그 도구를 만질 일이 생겼을 때 함께** 고친다. 이관만을 위한 별도 작업을 만들지 않는다.
- 새 이관이 생기면 이 표에 행을 추가한다. **행을 지우지 않는다** — 옛 경로를 기억하는 사람이 찾아온다.
- 폴더 이동은 `git mv`로 한다 (이력 보존).
- 이관 직후 상대 링크를 전수 검증한다 (마크다운·HTML의 모든 상대 링크가 실제 파일로 해석되는지).

## 변경 이력

| 날짜 | 변경 |
|---|---|
| 2026-08-11 | **`pm/`·`develop/` 497개 파일을 `legacy/`로 내리고 `product/` 착수.** 순수 `git mv`라 내용 변경은 0. `legacy/` 안에서 루트를 가리키던 상대 링크 53개를 한 단계 보정했고, 이관 전후 링크를 전수 대조해 새로 깨진 것이 없음을 확인했다. **폴더별 `INDEX.md` 방식을 폐기** — 탐색은 소스 바깥에서 생성한다 |
| 2026-08-02 | **브랜치를 `main` 하나로 합침.** `dev`가 계약 미러만 받고 `main`이 PM 문서만 받아 두 달 가까이 갈라져 있었다 — 어느 쪽을 봐야 하는지가 문서마다 달랐다. `dev`를 병합하고 지웠다. **이제 이 저장소는 `main`에 바로 push한다** |
| 2026-08-02 | `develop/MVP2/` 착수 — 계약과 interfaces를 MVP1에서 복사해 옮기고 MVP1 사본은 동결. 루트에 떠 있던 `sprint2/` 5개 문서를 `develop/MVP2/decision/`으로 내림 |
| 2026-07-26 | `develop/` 신설 — 구현 단계(MVP)별 아키텍처 문서 도입. `contracts/`를 `develop/MVP1/contracts/`로 내려 계약을 단계에 귀속시킴. 최상위 세 갈래는 `pm/` · `superpowers/` · `develop/` |
| 2026-07-26 | 폴더별 `INDEX.md` 20개 신설 + `AGENTS.md` 신설 — INDEX 기반 탐색과 인덱스 갱신 의무를 규칙화. README는 서술, INDEX는 파일 라우팅으로 역할 분리 |
| 2026-07-26 | `proposal/` → `pm/` 흡수, 구 `pm/` 루트의 도구 문서 → `pm/tools/`로 내림, 이관 원장 도입 |
