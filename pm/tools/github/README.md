# GitHub·repo 운영 검토

> 파일 목록: [INDEX.md](INDEX.md) — 문서를 추가·이동·삭제하면 INDEX.md를 같은 커밋에서 갱신한다.

- 조사 기준: 2026-07-22
- 조사 범위: GitHub 플러그인으로 연결된 `team-minswon` 저장소, 최근 commit·branch·PR·Actions, repo 문서와 홈서버 checkout
- 원칙: 아래의 **현재 운영 방식**과 **관찰된 문제**는 확인한 사실이고, **집중할 지점** 이후는 개선 제안이다.

GitHub와 각 repo는 구현·검증 근거의 원본이다. 다만 현재 조직 전체의 운영 방식은 하나가 아니다. 최소한의 공통 연결 규칙을 정하고, 제품 상태는 Linear, 구현 근거는 GitHub, 교차 서비스 계약은 `docs/contracts`, 장기 결정은 Notion, 요청·승인은 Slack이 맡는 편이 가장 단순하다.

## 현재 운영 방식

### 저장소 구성

| 저장소 | 기본 branch | 확인된 역할과 방식 |
|---|---|---|
| [`heymoa-web`](https://github.com/team-minswon/heymoa-web) | `dev` | Web 구현. `AGENTS.md`가 PR·GitHub Issue·CI를 쓰지 않고 feature branch를 로컬 squash-merge해 `dev`, 이후 `main`으로 올리도록 명시한다. 검증은 `pnpm test:run && pnpm lint && pnpm build`이다. |
| [`heymoa-server`](https://github.com/team-minswon/heymoa-server) | `dev` | Kotlin/Spring 서버. `feature/app-{번호}-{설명}` → PR 방식이며 PR 제목·본문·검증 규칙이 `AGENTS.md`와 template에 정의돼 있다. Actions는 PR과 `main`/`dev` push에서 `spotlessCheck`와 `build`를 실행한다. |
| [`heymoa-ai`](https://github.com/team-minswon/heymoa-ai) | `dev` | FastAPI/LangGraph 내부 서비스. `CLAUDE.md`에서 Linear `Todo`를 착수 기준으로 삼고 이슈 1개 = worktree 1개 = branch 1개 = PR 1개로 운영한다. 첫 draft PR [#1](https://github.com/team-minswon/heymoa-ai/pull/1)에서 CI와 구현 기반을 추가 중이다. |
| [`heymoa-infra`](https://github.com/team-minswon/heymoa-infra) | `main` | Terraform과 legacy monitoring. 확인된 branch는 `main`뿐이고 최근 commit에는 Linear 식별자나 PR 근거가 없다. |
| [`docs`](https://github.com/team-minswon/docs) | `main` | 교차 서비스 계약과 PM 문서. `contracts/`가 통신 계약 registry이며 최근 변경은 `main`에 직접 commit됐다. |
| `heymoa-transcription-worker`, `stt_model_test` | `main` | GitHub에서 archived 상태다. |
| `heymoa-stt` | `main` | 크기 0인 빈 저장소다. |
| `.github` | `main` | 공개 조직 profile 저장소다. 공통 workflow/template의 실제 적용 근거는 확인하지 못했다. |

### Linear 연결 관행

- server는 branch·PR 제목·PR의 `Related Issue`에 `APP-{번호}`를 넣는다. 최근 merge PR [#78](https://github.com/team-minswon/heymoa-server/pull/78)은 `[APP-67]` 제목, Linear URL, 실행한 검증과 영향 범위를 함께 남겼다.
- server commit은 `[APP-67] ... (#78)`처럼 issue를 포함하기도 하지만 conventional commit만 있는 변경도 있어 일관적이지 않다.
- ai는 `feat/app-69/fastapi-scaffold`, `[APP-69] ...`처럼 branch와 PR에서 연결하고 commit은 conventional commit으로만 쓰는 규칙이다. `app-69` 전체 식별자가 필요하다는 검증 기록도 남겼다.
- web은 `[APP-52]` commit도 있지만 최근 favicon·정리 commit처럼 APP 식별자가 없는 변경도 많다. PR을 쓰지 않으므로 Linear↔GitHub 연결 근거가 commit에만 의존한다.
- infra의 최근 commit에는 APP 식별자가 없고, docs는 APP 식별자가 있는 계약 변경과 없는 문서 변경이 섞여 있다.
- server PR template의 기본 문구는 GitHub Issue용 `Closes #`인 반면 실제 PR은 Linear URL도 함께 쓴다. 두 이슈 시스템의 역할 경계가 template 수준에서 고정돼 있지 않다.

### 구현 문서 위치

| 대상 | 현재 위치 | 성격 |
|---|---|---|
| 교차 서비스 계약 | `docs/contracts/` | 서비스 사이 계약 registry. server REST·STOMP는 생성물 미러, server→ai REST와 agent SSE는 수기 계약이다. |
| web 구조·설계 | `heymoa-web/AGENTS.md`, `DESIGN.md`, `docs/frontend-architecture.md`, `docs/superpowers/{specs,plans}/` | 실제 코드와 함께 바뀌어야 하는 구현 규칙·설계·계획이다. |
| server 구조·설계 | `heymoa-server/AGENTS.md`, 중첩 `AGENTS.md`, `docs/superpowers/{specs,plans}/`, root `asyncapi.yml` | 구현·테스트 규칙과 기능별 설계. REST OpenAPI는 build에서 생성한 뒤 docs repo로 미러한다. |
| ai 구조·설계 | `heymoa-ai/CLAUDE.md`, `docs/superpowers/specs/`, `contracts/`, `.harness/` | 구현 규칙, 기반 설계, 계약 미러와 에이전트 감사 기록이다. 기본 `dev`에는 `AGENTS.md`가 없다. |
| 제품·조직 문서 | `docs/pm/tools/` 및 Notion | 코드 세부보다 운영 정책·결정·요약을 두는 영역이다. |

APP-67 설계·계획은 처음 docs repo에 작성됐다가 server repo의 `docs/superpowers/`로 이동했다. 구현 가까이에 설계 문서를 두려는 방향은 확인되지만, 이동 전후 링크를 누가 갱신하는지에 대한 공통 규칙은 확인하지 못했다.

### PR·CI·review 현황 snapshot

- server PR #78은 `dev`에 merge됐고 PR 본문에 280개 이상 테스트, OpenAPI 생성과 docs mirror commit을 기록했다.
- server PR [#79](https://github.com/team-minswon/heymoa-server/pull/79)는 통합 feature branch를 base로 둔 open PR이며 Actions run 86은 성공했다. 조회 시점에 GitHub review 제출 기록은 없었다.
- ai PR #1은 `dev` 대상 draft이며 Actions run 7은 성공했다. CI는 lint·format·type·layer dependency·test를 한 job에서 실행한다. 이 workflow는 아직 PR branch에만 있고 기본 `dev`에는 없다.
- web·infra·docs에서는 같은 검색 범위에서 PR을 찾지 못했다. web은 repo 규칙상 의도적으로 PR을 쓰지 않는다.
- GitHub의 combined commit status 응답은 비어 있었지만 commit별 Actions run 조회에서는 server와 ai 모두 성공을 확인했다. 따라서 status 한 종류만 보고 CI 없음으로 단정하면 안 된다.

### 홈서버 checkout 상태

| checkout | 조사 시 HEAD | GitHub 최신과 비교 |
|---|---|---|
| `/home/soma/Project/heymoa-web` | `66ede1a` | GitHub `dev`의 `b7e3715`보다 뒤다. |
| `/home/soma/Project/heymoa-server` | `527ca0b` | GitHub `dev`의 `b4b450c`보다 뒤다. |
| `/home/soma/Project/heymoa-ai` | commit 없는 `main`, upstream gone | GitHub의 `dev`와 draft PR 구현을 반영하지 못한다. |
| `/home/soma/Project/docs` | `110b751` | GitHub `main`의 `840acee`보다 뒤다. |

각 checkout의 `git status`는 로컬에 저장된 `origin/*`과는 일치한다고 표시했다. 이는 원격 fetch 전의 결과이므로 최신성 근거가 아니다. 홈서버에 docs checkout이 없다는 이전 기록도 현재는 사실이 아니다.

## 관찰된 문제

1. **repo마다 변경 승인 경로가 다르다.** web은 PR·CI가 없고, server는 PR·CI가 있으며, ai는 그 방식을 도입 중이고, infra/docs는 main 직접 commit이다. 조직 수준에서 “완료”를 같은 근거로 판정할 수 없다.
2. **Linear 연결 키가 일관되지 않다.** server의 한글 포함 `feature/app-*`, ai의 ASCII `feat/app-*/slug`, web의 선택적 commit 표기, infra의 미연결 변경이 공존한다.
3. **GitHub Issue와 Linear의 경계가 흐리다.** server template은 `Closes #`를 기본으로 요구하지만 실제 제품 작업은 Linear APP 이슈를 사용한다. 이중 backlog가 생길 여지가 있다.
4. **문서의 원본과 mirror가 여러 방향이다.** server REST/AsyncAPI는 구현 repo에서 생성해 docs로 보내고, ai 계약은 docs에서 수기로 정한 뒤 ai repo로 가져온다. 파일별 소유권을 모르면 잘못된 mirror를 직접 수정하기 쉽다.
5. **홈서버 snapshot이 오래됐다.** 네 checkout 모두 현재 GitHub 상태를 신뢰성 있게 반영하지 못한다. `git status`만으로는 이 드리프트가 드러나지 않는다.
6. **review 증거가 약하다.** 조사 시점 open PR 두 개 모두 review 제출 기록이 없었다. PR checklist의 “사람이 검토”와 GitHub review 승인 기록은 같은 근거가 아니다.
7. **web 검증 결과가 지속되지 않는다.** 로컬 검증 명령은 명시돼 있지만 Actions나 PR record가 없어 나중에 같은 commit의 검증 성공을 조회할 수 없다.
8. **진입 문서가 통일되지 않았다.** web/server/docs 기본 branch에는 root README가 없고, web/server는 `AGENTS.md`, ai는 `CLAUDE.md`가 중심이다. 사람과 서로 다른 coding agent가 같은 시작점을 찾기 어렵다.

## 집중할 지점

우선순위는 도구를 하나로 합치는 것이 아니라, 도구 사이에 하나의 추적 사슬을 만드는 것이다.

1. **P0 — 작업 식별자:** `APP-{번호}`가 Linear 이슈 → branch → PR → merge commit → 배포 기록까지 끊기지 않게 한다.
2. **P0 — 계약 소유권:** `docs/contracts/README.md`의 파일별 원본·mirror 방향을 모든 repo가 참조하게 하고, mirror drift를 검증한다.
3. **P0 — 최신성:** 홈서버 checkout 대신 GitHub connector를 우선 조회한다. checkout을 사용할 때는 fetch 시각과 정확한 HEAD를 근거에 포함한다.
4. **P1 — 완료 증거:** 모든 제품 코드 변경에서 최소한 검증 명령, 결과, commit/PR 링크를 동일한 형식으로 남긴다.
5. **P1 — 구현 문서 위치:** 기능별 설계·계획은 소유 repo에 두고, 교차 서비스 계약·운영 정책만 docs repo에 둔다.
6. **P2 — 승인과 배포:** `dev` 통합과 `main` 승격의 승인 조건을 repo별 암묵 규칙이 아니라 공통 최소 규칙으로 만든다.

## 개선 방향

### 1. 최소 공통 Git 규칙

- 제품 작업의 canonical issue는 Linear 하나로 정하고 GitHub Issue는 보안·외부 버그 등 별도 용도가 없으면 만들지 않는다.
- branch는 전 repo에서 `<type>/app-<번호>/<ascii-slug>`로 통일한다. 예: `feat/app-69/fastapi-scaffold`.
- PR 제목은 `[APP-69] 제목`, commit은 conventional commit으로 통일한다. APP 키는 branch와 PR에 필수, commit에는 선택으로 둔다.
- PR 본문은 [공통 PR 양식](templates/pull-request.md)의 `변경 / 검증 / 참고`만 사용한다. 실행하지 않은 검증은 성공처럼 표시하지 않는다.
- stacked PR이 필요하면 Linear parent/sub-issue와 GitHub base PR을 Notes에 명시한다. 통합 branch만으로 관계를 표현하지 않는다.

### 2. repo별 최소 보완

- **web:** 현재 로컬 squash 방식 대신 Linear 작업은 PR을 남기고 `test:run`, `lint`, `build`를 Actions 한 job으로 실행한다. 이 한 변경만으로 server/ai와 완료 근거가 맞춰진다.
- **server:** 현재 PR·CI 방식을 유지하되 template의 `Closes #` 기본값을 Linear URL로 바꾼다. 계약 생성·mirror 갱신은 PR checklist에서 계속 확인한다.
- **ai:** PR #1을 merge한 뒤에만 CI 도입 완료로 본다. 범용 진입점은 `AGENTS.md`로 두고 필요하면 `CLAUDE.md`가 이를 참조하게 해 web 방식과 맞춘다.
- **infra:** production 영향 변경에만 PR과 `terraform fmt/validate/plan` 근거를 요구한다. 모든 작은 변경에 복잡한 절차를 추가하지 않는다.
- **docs:** 계약 변경에는 PR과 YAML validation을 적용하고, 일반 PM 문서는 직접 commit을 허용해도 된다. 계약과 일반 문서를 같은 강도로 운영할 필요는 없다.

### 3. 계약 registry를 실제 허브로 만들기

- `docs/contracts/README.md`를 파일별 owner와 sync 방향의 단일 표로 유지한다.
- 생성물 mirror인 `heymoa-server.openapi.yml`과 `transcription.asyncapi.yml`은 docs에서 직접 수정하지 않는다.
- 수기 원본인 ai OpenAPI와 agent-chat AsyncAPI는 docs에서 먼저 바꾸고 관련 server/ai PR이 같은 계약 commit을 참조한다.
- 자동화는 처음부터 큰 bot을 만들지 않는다. 우선 PR template에 `contract commit` 필드를 추가하고 CI에서 mirror diff만 검사한다.

### 4. 홈서버는 원본이 아니라 cache로 취급

- PM 조사는 GitHub MCP를 먼저 사용하고, 파일 전체나 로컬 도구가 필요한 경우에만 홈서버 checkout을 보완 근거로 쓴다.
- checkout 근거에는 `fetched_at`, branch, HEAD SHA를 함께 남긴다. fetch하지 않았다면 `stale 가능`으로 표시한다.
- commit 없는 heymoa-ai checkout은 갱신 전까지 운영 조사 대상에서 제외한다.

## 다른 도구와 연결 규칙

| 도구 | 원본으로 맡길 것 | GitHub와 연결할 값 |
|---|---|---|
| Linear | scope, owner, priority, status, acceptance criteria | `APP-{번호}`, PR URL, merge commit, 검증 요약. GitHub 변화만으로 자동 완료하지 않고 acceptance criteria를 확인한다. |
| Notion | 회의 결정, 제품 정책, 장기 맥락 | Linear issue와 대표 PR/계약 링크만 남긴다. diff와 구현 세부를 복사하지 않는다. |
| Slack | 질문·변경 제안·승인·알림 | APP 키와 GitHub URL을 포함한다. Slack 승인만으로 상태를 바꾸지 않고 승인된 결과를 Linear/Notion에 반영한다. |
| GitHub | code, repo-local 설계, diff, review, CI·build 근거 | Linear APP 키를 모든 작업의 공통 join key로 사용한다. |
| `docs/contracts` | 교차 서비스 interface와 sync 방향 | 계약 commit SHA를 관련 server/web/ai PR에 기록한다. |

구현 근거는 Linear 이슈와 [공통 PR 양식](templates/pull-request.md)에 남긴다. PM 보고에는 APP 번호, PR URL과 검증 결과만 포함한다.

## 검증 근거

### GitHub 플러그인/MCP

- 설치된 저장소 목록과 metadata: 기본 branch, archived 여부, visibility, code search index 상태
- 최근 commit과 branch: web/server/ai/infra/docs
- PR metadata: server #78·#79, ai #1
- commit별 Actions run: server #79 head의 CI run 86 성공, ai #1 head의 CI run 7 성공
- repo 파일: web/server `AGENTS.md`, ai `CLAUDE.md`, PR templates, server CI, ai PR branch CI, package/toolchain 파일

### 로컬·홈서버 읽기 전용 확인

- 로컬 `git status`, `git log`, `contracts/README.md`, 기존 PM 문서
- `ssh swmteam`에서 네 checkout의 `git status`, tracked file 목록, HEAD SHA

### 조사 한계

- GitHub code search index는 대부분 저장소에서 비활성 상태여서 전체 코드 검색보다 알려진 파일 경로와 홈서버 tracked file 목록을 사용했다.
- GitHub branch protection, required review 수, deployment environment 설정은 이번 연결에서 확인하지 못했다.
- Actions 성공은 해당 workflow가 실행한 명령의 성공을 뜻한다. 실제 production 배포나 수동 검증까지 완료됐다는 뜻은 아니다.
- 홈서버에서는 fetch·pull을 실행하지 않았다. checkout 상태는 읽기 전용 snapshot이며 최신 GitHub 상태는 MCP 결과를 기준으로 비교했다.
