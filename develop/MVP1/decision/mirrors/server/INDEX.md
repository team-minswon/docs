# INDEX — decision/mirrors/server/

heymoa-server의 **이슈별 판단 기록 미러**. 원문은 구현 레포가 소유하고, 이 폴더는 특정 SHA 시점의 byte-identical 사본이다.

> **여기서 문서를 고치지 않는다.** 고치면 원본과 갈라지고 다음 동기화에서 덮인다. 내용을 바꾸려면 heymoa-server에서 고친 뒤 새 SHA로 다시 미러한다.

## 동기화 기준

| 항목 | 값 |
|---|---|
| source repo | [`team-minswon/heymoa-server`](https://github.com/team-minswon/heymoa-server) |
| source paths | `docs/superpowers/specs/` · `docs/superpowers/plans/` · `docs/` |
| source SHA | [`962f4a48423036d48424d9342841746a6fe7f5d3`](https://github.com/team-minswon/heymoa-server/tree/962f4a48423036d48424d9342841746a6fe7f5d3) |
| source branch | `dev` (origin) |
| synced_at | `2026-07-26` |
| 규모 | 이슈 **15건** · 콘텐츠 파일 **30개** (spec 15 · plan 14 · 리뷰 1) |
| byte mismatch | **0** — 양방향 대조 완료 |
| 계층 근거 | Linear `parentId` 조회 (추정 없음) |

## 계층

```text
mirrors/server/
  APP-102-offline-meeting-mvp/     ← 에픽 (server 문서 없음, 폴더만)
    APP-104 · 105 · 106 · 107 · 120 · 121 · 122
  APP-63 · 67 · 68 · 72 · 73 · 74 · 146 · 166   ← parentId 없음 (Linear 확인)
```

## 이슈 목록

### APP-102 하위 — [`APP-102-offline-meeting-mvp/`](APP-102-offline-meeting-mvp/INDEX.md)

| Issue | 무엇을 정했나 | spec | plan | 원문 (정본) |
|---|---|---|---|---|
| [APP-104](APP-102-offline-meeting-mvp/APP-104-workspace-integration/INDEX.md) | 연동 워크스페이스 스코프 재작업 | [spec](APP-102-offline-meeting-mvp/APP-104-workspace-integration/spec.md) | [plan](APP-102-offline-meeting-mvp/APP-104-workspace-integration/plan.md) | [specs](https://github.com/team-minswon/heymoa-server/blob/962f4a48423036d48424d9342841746a6fe7f5d3/docs/superpowers/specs/2026-07-22-app-104-workspace-integration-design.md) · [plans](https://github.com/team-minswon/heymoa-server/blob/962f4a48423036d48424d9342841746a6fe7f5d3/docs/superpowers/plans/2026-07-22-app-104-workspace-integration-plan.md) |
| [APP-105](APP-102-offline-meeting-mvp/APP-105-note-shared-chat/INDEX.md) | 노트 공유 챗봇 — 도메인·입력 잠금·SSE 중계 | [spec](APP-102-offline-meeting-mvp/APP-105-note-shared-chat/spec.md) | [plan](APP-102-offline-meeting-mvp/APP-105-note-shared-chat/plan.md) | [specs](https://github.com/team-minswon/heymoa-server/blob/962f4a48423036d48424d9342841746a6fe7f5d3/docs/superpowers/specs/2026-07-22-app-105-note-shared-chat-design.md) · [plans](https://github.com/team-minswon/heymoa-server/blob/962f4a48423036d48424d9342841746a6fe7f5d3/docs/superpowers/plans/2026-07-22-app-105-note-shared-chat-plan.md) |
| [APP-106](APP-102-offline-meeting-mvp/APP-106-personal-chat-scope/INDEX.md) | 개인 챗봇 — 활성 세션·컨텍스트 스코프 | [spec](APP-102-offline-meeting-mvp/APP-106-personal-chat-scope/spec.md) | [plan](APP-102-offline-meeting-mvp/APP-106-personal-chat-scope/plan.md) | [specs](https://github.com/team-minswon/heymoa-server/blob/962f4a48423036d48424d9342841746a6fe7f5d3/docs/superpowers/specs/2026-07-22-app-106-personal-chat-scope-design.md) · [plans](https://github.com/team-minswon/heymoa-server/blob/962f4a48423036d48424d9342841746a6fe7f5d3/docs/superpowers/plans/2026-07-22-app-106-personal-chat-scope-plan.md) |
| [APP-107](APP-102-offline-meeting-mvp/APP-107-tool-approval-relay/INDEX.md) | 도구 승인 중계 — SSE 이벤트·승인 응답 API | [spec](APP-102-offline-meeting-mvp/APP-107-tool-approval-relay/spec.md) | [plan](APP-102-offline-meeting-mvp/APP-107-tool-approval-relay/plan.md) | [specs](https://github.com/team-minswon/heymoa-server/blob/962f4a48423036d48424d9342841746a6fe7f5d3/docs/superpowers/specs/2026-07-23-app-107-tool-approval-relay-design.md) · [plans](https://github.com/team-minswon/heymoa-server/blob/962f4a48423036d48424d9342841746a6fe7f5d3/docs/superpowers/plans/2026-07-23-app-107-tool-approval-relay-plan.md) |
| [APP-120](APP-102-offline-meeting-mvp/APP-120-meeting-state-machine/INDEX.md) | 회의 상태 머신 — PAUSED·시작자 단독 조작권 | [spec](APP-102-offline-meeting-mvp/APP-120-meeting-state-machine/spec.md) | [plan](APP-102-offline-meeting-mvp/APP-120-meeting-state-machine/plan.md) | [specs](https://github.com/team-minswon/heymoa-server/blob/962f4a48423036d48424d9342841746a6fe7f5d3/docs/superpowers/specs/2026-07-22-app-120-meeting-state-machine-design.md) · [plans](https://github.com/team-minswon/heymoa-server/blob/962f4a48423036d48424d9342841746a6fe7f5d3/docs/superpowers/plans/2026-07-22-app-120-meeting-state-machine-plan.md) |
| [APP-121](APP-102-offline-meeting-mvp/APP-121-internal-agent-context/INDEX.md) | AI 내부 조회 API — 노트 목록·컨텍스트 | [spec](APP-102-offline-meeting-mvp/APP-121-internal-agent-context/spec.md) | [plan](APP-102-offline-meeting-mvp/APP-121-internal-agent-context/plan.md) | [specs](https://github.com/team-minswon/heymoa-server/blob/962f4a48423036d48424d9342841746a6fe7f5d3/docs/superpowers/specs/2026-07-22-app-121-internal-agent-context-design.md) · [plans](https://github.com/team-minswon/heymoa-server/blob/962f4a48423036d48424d9342841746a6fe7f5d3/docs/superpowers/plans/2026-07-22-app-121-internal-agent-context-plan.md) |
| [APP-122](APP-102-offline-meeting-mvp/APP-122-internal-api-auth-boundary/INDEX.md) | internal API 인증 경계 — 공유 시크릿 검증 | [spec](APP-102-offline-meeting-mvp/APP-122-internal-api-auth-boundary/spec.md) | [plan](APP-102-offline-meeting-mvp/APP-122-internal-api-auth-boundary/plan.md) | [specs](https://github.com/team-minswon/heymoa-server/blob/962f4a48423036d48424d9342841746a6fe7f5d3/docs/superpowers/specs/2026-07-23-app-122-internal-api-auth-boundary-design.md) · [plans](https://github.com/team-minswon/heymoa-server/blob/962f4a48423036d48424d9342841746a6fe7f5d3/docs/superpowers/plans/2026-07-23-app-122-internal-api-auth-boundary-plan.md) |

### 부모 없음 (Linear `parentId` = null 확인)

| Issue | 무엇을 정했나 | spec | plan | 그 밖 | 원문 (정본) |
|---|---|---|---|---|---|
| [APP-63](APP-63-workspace-invitation-notification/INDEX.md) | 워크스페이스 멤버 초대 + 인앱 알림 MVP | [spec](APP-63-workspace-invitation-notification/spec.md) | [plan](APP-63-workspace-invitation-notification/plan.md) | — | [specs](https://github.com/team-minswon/heymoa-server/blob/962f4a48423036d48424d9342841746a6fe7f5d3/docs/superpowers/specs/2026-07-21-app-63-workspace-invitation-notification-design.md) · [plans](https://github.com/team-minswon/heymoa-server/blob/962f4a48423036d48424d9342841746a6fe7f5d3/docs/superpowers/plans/2026-07-21-app-63-workspace-invitation-notification-plan.md) |
| [APP-67](APP-67-meeting-end-analysis/INDEX.md) | 회의 종료 + 분석 잡 생성 + AI 디스패치 | [spec](APP-67-meeting-end-analysis/spec.md) | [plan](APP-67-meeting-end-analysis/plan.md) | — | [specs](https://github.com/team-minswon/heymoa-server/blob/962f4a48423036d48424d9342841746a6fe7f5d3/docs/superpowers/specs/2026-07-21-app-67-meeting-end-analysis-design.md) · [plans](https://github.com/team-minswon/heymoa-server/blob/962f4a48423036d48424d9342841746a6fe7f5d3/docs/superpowers/plans/2026-07-21-app-67-meeting-end-analysis-dispatch.md) |
| [APP-68](APP-68-tool-oauth-integration/INDEX.md) | Linear/GitHub OAuth 연동 + 토큰 보관 | [spec](APP-68-tool-oauth-integration/spec.md) | [plan](APP-68-tool-oauth-integration/plan.md) | — | [specs](https://github.com/team-minswon/heymoa-server/blob/962f4a48423036d48424d9342841746a6fe7f5d3/docs/superpowers/specs/2026-07-22-app-68-tool-oauth-integration-design.md) · [plans](https://github.com/team-minswon/heymoa-server/blob/962f4a48423036d48424d9342841746a6fe7f5d3/docs/superpowers/plans/2026-07-22-app-68-tool-oauth-integration.md) |
| [APP-72](APP-72-analysis-callback-persistence/INDEX.md) | 분석 callback 수신 + 결과 영속화 + 알림 | [spec](APP-72-analysis-callback-persistence/spec.md) | [plan](APP-72-analysis-callback-persistence/plan.md) | — | [specs](https://github.com/team-minswon/heymoa-server/blob/962f4a48423036d48424d9342841746a6fe7f5d3/docs/superpowers/specs/2026-07-21-app-72-analysis-callback-persistence-design.md) · [plans](https://github.com/team-minswon/heymoa-server/blob/962f4a48423036d48424d9342841746a6fe7f5d3/docs/superpowers/plans/2026-07-21-app-72-analysis-callback-persistence.md) |
| [APP-73](APP-73-analysis-watchdog/INDEX.md) | 분석 잡 워치독 (타임아웃 + 재시도) | [spec](APP-73-analysis-watchdog/spec.md) | [plan](APP-73-analysis-watchdog/plan.md) | — | [specs](https://github.com/team-minswon/heymoa-server/blob/962f4a48423036d48424d9342841746a6fe7f5d3/docs/superpowers/specs/2026-07-22-app-73-analysis-watchdog-design.md) · [plans](https://github.com/team-minswon/heymoa-server/blob/962f4a48423036d48424d9342841746a6fe7f5d3/docs/superpowers/plans/2026-07-22-app-73-analysis-watchdog.md) |
| [APP-74](APP-74-agent-chat-sse-relay/INDEX.md) | agent 채팅 세션 + SSE 중계 | [spec](APP-74-agent-chat-sse-relay/spec.md) | [plan](APP-74-agent-chat-sse-relay/plan.md) | — | [specs](https://github.com/team-minswon/heymoa-server/blob/962f4a48423036d48424d9342841746a6fe7f5d3/docs/superpowers/specs/2026-07-22-app-74-agent-chat-sse-relay-design.md) · [plans](https://github.com/team-minswon/heymoa-server/blob/962f4a48423036d48424d9342841746a6fe7f5d3/docs/superpowers/plans/2026-07-22-app-74-agent-chat-sse-relay.md) |
| [APP-146](APP-146-openapi-spec-quality/INDEX.md) | OpenAPI 스펙 품질 교정 (bare object 제거 + AppError 추출) | [spec](APP-146-openapi-spec-quality/spec.md) | **없음** | — | [specs](https://github.com/team-minswon/heymoa-server/blob/962f4a48423036d48424d9342841746a6fe7f5d3/docs/superpowers/specs/2026-07-24-app-146-openapi-spec-quality-design.md) |
| [APP-166](APP-166-server-coverage-gap/INDEX.md) | 커버리지 갭 테스트 보강 (kover 도입 + 핵심 분기) | [spec](APP-166-server-coverage-gap/spec.md) | [plan](APP-166-server-coverage-gap/plan.md) | [codex 리뷰](APP-166-server-coverage-gap/codex-review-app-166.md) | [specs](https://github.com/team-minswon/heymoa-server/blob/962f4a48423036d48424d9342841746a6fe7f5d3/docs/superpowers/specs/2026-07-24-app-166-server-coverage-gap-design.md) · [plans](https://github.com/team-minswon/heymoa-server/blob/962f4a48423036d48424d9342841746a6fe7f5d3/docs/superpowers/plans/2026-07-24-app-166-server-coverage-gap.md) · [리뷰](https://github.com/team-minswon/heymoa-server/blob/962f4a48423036d48424d9342841746a6fe7f5d3/docs/codex-review-app-166.md) |

## 포함 기준

**Issue 단위 spec/plan/decisions와 그 Issue가 직접 산출한 리뷰만 포함한다.** 우산·공통 문서는 복사하지 않고 링크만 둔다.

| 판정 | 대상 | 근거 |
|---|---|---|
| 포함 | `docs/superpowers/specs|plans/`의 `app-{번호}-*` 문서 29건 | Issue 하나의 spec/plan |
| 포함 | `docs/codex-review-app-166.md` | APP-166이 **직접 산출한** 리뷰 기록 (이슈 본문 "로컬 codex exec review 게이트"의 산출물) |
| 제외 | `docs/superpowers/{specs,plans}/` 2026-07-11~07-15 문서 **33건** | 파일명·본문 어디에도 APP 번호가 없다 (번호 부여 이전 시기) |
| 제외 | `AGENTS.md` (본문 `APP-51`) | 저장소 **공통 규약** 문서. PR 제목 예시로 번호가 나올 뿐 Issue 산출물이 아니다 → [원문](https://github.com/team-minswon/heymoa-server/blob/962f4a48423036d48424d9342841746a6fe7f5d3/AGENTS.md) |
| 제외 | `deploy/app/README.md` (본문 `APP-68`·`APP-190`) | **운영 절차** 문서. 연동 환경변수 설명에 번호가 나올 뿐 Issue 산출물이 아니다 → [원문](https://github.com/team-minswon/heymoa-server/blob/962f4a48423036d48424d9342841746a6fe7f5d3/deploy/app/README.md) |
| 제외 | `.github/pull_request_template.md`, `src/test/**/AGENTS.md` 2건 | APP 번호 없음 |

## 이 저장소에 문서가 없는 APP-102 자식 (server 라벨)

| Issue | 왜 없나 |
|---|---|
| `APP-103` · `APP-128` | 계약 갱신 이슈 — 산출물이 docs 저장소의 `contracts/`다. [contracts/](../../../contracts/INDEX.md) |
| `APP-159` | Canceled. 문서 없음 |

---

> **인덱스 갱신 의무** — 이슈를 추가·이동·삭제하면 **같은 커밋에서** 위 표를 고친다. 새 SHA로 재동기화하면 동기화 기준 표의 SHA·`synced_at`과 각 Issue INDEX를 함께 갱신한다. 규칙: [../../INDEX.md](../../INDEX.md)
