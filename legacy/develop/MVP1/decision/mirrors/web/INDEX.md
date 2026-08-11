# INDEX — decision/mirrors/web/

heymoa-web의 **Issue별 결정 문서 미러**. 원문은 구현 레포가 소유하고, 이 폴더는 특정 커밋에 고정된 **byte-identical 사본**이다. **여기서 내용을 고치지 않는다.**

| 항목 | 값 |
|---|---|
| source repo | [team-minswon/heymoa-web](https://github.com/team-minswon/heymoa-web) |
| source ref | `origin/dev` — `chore: Prettier 포맷 정리 (102 파일)` (2026-07-26 12:04 KST) |
| commit SHA | [`2095ee53d76d99b7702f9e26a27becfd7c30ac4e`](https://github.com/team-minswon/heymoa-web/commit/2095ee53d76d99b7702f9e26a27becfd7c30ac4e) |
| synced_at | `2026-07-26` |
| Issue | **18** (에픽 APP-102 폴더 포함 시 19 폴더) |
| 미러 파일 | **59** (INDEX.md 제외) |
| byte mismatch | **0** / 59 |

## 계층

Linear API(`get_issue`의 `parentId`, `list_issues(parentId)`)로 **전수 확인**했다. 문서 본문 추론이 아니다.

```
APP-52                       parentId 없음 (최상위)
APP-102  (에픽, 미러 파일 없음)
 ├ APP-110 · 111 · 112 · 113 · 114 · 115 · 116 · 117
 ├ APP-144 · 145
 └ APP-152 · 153 · 154 · 155 · 156 · 157 · 162
```

## 이슈 표

| Issue | 부모 | 무엇 | 미러 문서 (파일 수) |
|---|---|---|---|
| [APP-52](APP-52/INDEX.md) | **없음** | 워크스페이스·실시간 전사 UI/UX 및 라우팅 안정성 개선 | frontend-architecture (1) |
| **[APP-102](APP-102/INDEX.md)** | 없음 (에픽) | 오프라인 회의 중심 MVP (기획 v2) | — (0) |
| ↳ [APP-110](APP-102/APP-110/INDEX.md) | APP-102 | 계약 반영 — openapi3.yml + orval + MSW 상태 목 | spec · plan · codex-review · generated-api-map · linear-rearrangement · 우산 spec/plan (7) |
| ↳ [APP-111](APP-102/APP-111/INDEX.md) | APP-102 | 회의 종료 + 분석 결과 UI (전사/요약 탭) | spec · plan · codex-review (3) |
| ↳ [APP-112](APP-102/APP-112/INDEX.md) | APP-102 | 공유 챗봇 UI — ACTIVE 게이트·입력 잠금·아카이브 | spec · plan · codex-review (3) |
| ↳ [APP-113](APP-102/APP-113/INDEX.md) | APP-102 | 개인 챗봇 UI — 플로팅·스코프·SSE | spec · plan · codex-review (3) |
| ↳ [APP-114](APP-102/APP-114/INDEX.md) | APP-102 | 도구 승인 UX — 승인 카드·관전자 대기 | spec · plan · codex-review (3) |
| ↳ [APP-115](APP-102/APP-115/INDEX.md) | APP-102 | 워크스페이스 연동 설정 UI (ADMIN 연결/해제) | spec · plan · codex-review (3) |
| ↳ [APP-116](APP-102/APP-116/INDEX.md) | APP-102 | 알림 벨 (초대 수락/거절 인라인) | spec · plan · codex-review (3) |
| ↳ [APP-117](APP-102/APP-117/INDEX.md) | APP-102 | 설정 멤버 탭 (멤버 목록 + 초대 관리) | spec · plan · codex-review (3) |
| ↳ [APP-144](APP-102/APP-144/INDEX.md) | APP-102 | API 맥락 맵 + shadcn 매핑표 | spec · plan · codex-review · api-surface (4) |
| ↳ [APP-145](APP-102/APP-145/INDEX.md) | APP-102 | mvp.pen v4 계약 정합성 감사 (에이전트 6개) | spec · plan · codex-review · design-decisions-v4 · design 행 6종 (10) |
| ↳ [APP-152](APP-102/APP-152/INDEX.md) | APP-102 | mvp.pen v5 — 전체 화면 재디자인 | spec · plan · design-decisions · v5-spec-notes (4) |
| ↳ [APP-153](APP-102/APP-153/INDEX.md) | APP-102 | 디자인 토큰·공용 셸 정합 (DESIGN.md 제품편) | spec · plan (2) |
| ↳ [APP-154](APP-102/APP-154/INDEX.md) | APP-102 | 워크스페이스 셸 — 좌측 사이드바 재구성 | spec · plan (2) |
| ↳ [APP-155](APP-102/APP-155/INDEX.md) | APP-102 | 노트 상세 재디자인 | spec · plan (2) |
| ↳ [APP-156](APP-102/APP-156/INDEX.md) | APP-102 | 챗봇 2종 재구성 + MSW 응답 풀 | spec · plan (2) |
| ↳ [APP-157](APP-102/APP-157/INDEX.md) | APP-102 | 알림 표면 재배치 | spec · plan (2) |
| ↳ [APP-162](APP-102/APP-162/INDEX.md) | APP-102 | 노트 허브 목록 행 flat 재구성 + 필터 칩 | spec · plan (2) |

## 포함 판정 방법

`origin/dev`의 `docs/` 아래 Markdown/HTML **77개**를 후보로 놓고 두 단계로 걸렀다.

1. **APP 번호 스캔** — 파일명·경로·본문에서 `APP-[0-9]+` 검색 → **52개 적중 / 25개 미적중**
2. **소유 근거 확인** — 적중분은 소유 이슈를 확정하고, 미적중분은 *생성 커밋 메시지*와 *plan/spec의 산출물 선언*으로 소유 근거를 찾았다

소유 근거의 우선순위: ① 생성 커밋의 `[APP-NNN]` 접두어 → ② plan의 `Goal`/`Create`/`산출` 선언 → ③ 본문 첫 문장의 자기 귀속. 셋이 충돌하면 ①이 이긴다.

**APP 번호가 파일 안에 없어도 포함한 7개** (규칙: Issue 직접 산출 design/artifact):

| 파일 | 소유 | 근거 |
|---|---|---|
| `docs/design/` 5종 (`integrations-notifications-members` · `meeting-end-summary` · `note-hub-side-panel` · `personal-chat` · `shared-chat`) | APP-145 | 생성 커밋 `[APP-145]`, plan "에이전트는 `docs/design/{행}.md`에만 쓴다 / 산출: `docs/design/{행}.md`" |
| `docs/generated-api-map.md` | APP-110 | 생성 커밋 `[APP-110]`, plan "새 태그 8개 생성, `docs/generated-api-map.md` 기록" |
| `docs/frontend-architecture.md` | APP-52 | 생성 커밋 `[APP-52]` |

**APP 번호는 있으나 소유 이슈가 파일명과 다른 5개:**

| 파일 | 소유 | 근거 |
|---|---|---|
| `docs/api-surface.md` | APP-144 | 생성 커밋 `[APP-144]`, plan "**Goal:** `docs/api-surface.md` 하나를 만든다" |
| `docs/design-decisions.md` | APP-152 | 본문 첫 문장 "APP-152 전체 재디자인의 결과다", APP-152 plan Task 8 |
| `docs/design-decisions-v4.md` | APP-145 | 본문 첫 문장 "APP-145 계약 정합성 감사의 결과다" (APP-152가 `git mv`로 개명) |
| `docs/design/v5-spec-notes.md` | APP-152 | 생성 커밋 `[APP-152]`, plan Task 7 "SPEC 노트 4개"와 본문 목차 일치 |
| `docs/linear-rearrangement-2026-07-23.md` · 우산 spec/plan `2026-07-23-web-contract-sync-and-v4-design.md` 2종 | APP-110 | 생성 커밋 `[APP-110]` |

## 제외 18개 — 전부 같은 사유

`docs/superpowers/{specs,plans}/`의 **2026-07-11 ~ 07-15자 초기 문서 18개**. APP 번호가 파일명·경로·본문 어디에도 없고, **생성 커밋 메시지도 `[APP-NNN]` 접두어를 쓰지 않는다**(`docs: add meeting notes mock mvp plan` 형태). Linear 이슈 워크플로 도입 이전 산출물이라 귀속시킬 이슈가 존재하지 않는다.

<details>
<summary>제외 파일 목록</summary>

`2026-07-11-meeting-notes-mock-mvp` · `2026-07-11-meeting-notes-contract-design` · `2026-07-12-contract-mock-workspace-refinement`(spec/plan) · `2026-07-12-editorial-workspace-audio-meter`(spec/plan) · `2026-07-12-heymoa-saas-layout-design` · `2026-07-12-workspace-note-app-shell`(spec/plan) · `2026-07-15-api-realtime-product-sync`(spec/plan) · `2026-07-15-live-transcript-presentation`(spec/plan) · `2026-07-15-restore-meeting-surfaces`(spec/plan) · `2026-07-15-single-recording-session`(spec/plan) · `2026-07-15-workspace-redesign-design`

</details>

`docs/`의 PNG 59개는 Markdown/HTML이 아니라 감사 범위 밖이다.

## 양방향 대조 결과

- **원문 → 미러**: 포함 대상 59개 전부 미러에 존재. 누락 0.
- **미러 → 원문**: 미러 59개 전부 원문에 대응 경로 존재. 고아 0.
- **byte 대조**: 59/59 sha256 일치. **mismatch 0.**

## 파일명 규칙

- **날짜형 spec/plan** → `spec.md` · `plan.md` (내용 무변경)
- 한 이슈에 spec/plan이 둘인 경우(APP-110) 우산 문서만 `spec-web-contract-sync-and-v4.md` · `plan-web-contract-sync-and-v4.md`로 구분
- 그 밖의 문서 → **원본 파일명 유지**

---

> **미러 갱신 규칙** — 원문이 바뀌면 이 폴더를 **다시 복사**하고 위 SHA·`synced_at`을 함께 고친다. 미러를 손으로 고치면 원문과 갈라진다. 문서를 추가·이동·삭제하면 같은 커밋에서 위 표를 고친다. 규칙: [AGENTS.md](../../../../../../AGENTS.md)
