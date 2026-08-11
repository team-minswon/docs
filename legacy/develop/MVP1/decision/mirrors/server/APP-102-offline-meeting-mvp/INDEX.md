# APP-102 — 오프라인 회의 중심 MVP (기획 v2) · 에픽

> **이 폴더에는 미러 파일이 없다.** APP-102는 에픽이고, heymoa-server 저장소에 이 에픽이 직접 소유하는 문서가 없다. 아래 Sub-issue 7건만 중첩돼 있다.

| 항목 | 값 |
|---|---|
| source repo | [`team-minswon/heymoa-server`](https://github.com/team-minswon/heymoa-server) |
| source SHA | `962f4a48423036d48424d9342841746a6fe7f5d3` |
| source branch | `dev` (origin) |
| synced_at | `2026-07-26` |
| parent_issue | `null` (Linear 확인 — APP-102는 최상위 에픽) |
| mirrored_files | **없음** — 에픽 자체의 server 문서가 원문에 없다 |
| linear_url | [APP-102](https://linear.app/minswon/issue/APP-102) |

## Sub-issue (server 라벨, 7건)

| Issue | 무엇을 정했나 | 미러 |
|---|---|---|
| [APP-104](APP-104-workspace-integration/INDEX.md) | 연동 워크스페이스 스코프 재작업 (개인 OAuth → 워크스페이스 자산) | spec · plan |
| [APP-105](APP-105-note-shared-chat/INDEX.md) | 노트 공유 챗봇 — 도메인 + 입력 잠금 + SSE 중계 | spec · plan |
| [APP-106](APP-106-personal-chat-scope/INDEX.md) | 개인 챗봇 — 활성 세션 + 컨텍스트 스코프 | spec · plan |
| [APP-107](APP-107-tool-approval-relay/INDEX.md) | 도구 승인 중계 — SSE 승인 이벤트 + 승인 응답 API | spec · plan |
| [APP-120](APP-120-meeting-state-machine/INDEX.md) | 회의 상태 머신 재작업 — PAUSED + 시작자 단독 조작권 | spec · plan |
| [APP-121](APP-121-internal-agent-context/INDEX.md) | AI 내부 조회 API — 워크스페이스 노트 목록 + 노트 컨텍스트 | spec · plan |
| [APP-122](APP-122-internal-api-auth-boundary/INDEX.md) | internal API 인증 경계 — 공유 시크릿 검증 (전 `/internal/*`) | spec · plan |

## 중첩 근거

**Linear `parentId` 조회 결과다.** APP-102의 자식 34건을 조회해 그중 `heymoa-server` 라벨이면서 이 저장소에 문서가 있는 7건을 중첩했다. 문서의 언급이나 번호 근접성이 아니라 Linear 필드가 근거다.

APP-102의 나머지 자식은 다른 서비스 소속이라 각 서비스 미러가 갖는다 — ai는 [`../../ai/`](../../ai/INDEX.md), web은 [`../../web/`](../../web/INDEX.md). 같은 에픽이 세 미러에 나뉘어 있다.

**server 라벨인데 여기 없는 APP-102 자식**: `APP-103`(계약 갱신 — docs 저장소 산출물) · `APP-128`(계약 갱신 — docs 저장소 산출물) · `APP-159`(Canceled, 문서 없음). 셋 다 heymoa-server 저장소에 문서가 없어 미러 대상이 아니다.

---

> 서비스 전체 목록: [../INDEX.md](../INDEX.md) · 미러 규약: [../../../INDEX.md](../../../INDEX.md)
