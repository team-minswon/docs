# INDEX — decision/mirrors/ai/

> 갱신일 **2026-07-26** · 원본 `team-minswon/heymoa-ai` `dev` [`28323d2`](https://github.com/team-minswon/heymoa-ai/tree/28323d25329109d0fe893ea63f8dc71d42562847/) · synced_at **2026-07-26**

heymoa-ai가 `docs/issues/`에 남긴 이슈 판단 기록의 **미러**입니다. **이슈 24건 · 미러 파일 65개** — 이슈 폴더가 소유한 파일을 전부 복사합니다.

| 파일 종류 | 개수 | 무엇 |
|---|---|---|
| `plan.md` | 20 | 어떻게 갈 것인가 |
| `spec.md` | 17 | 무엇을 왜 만드나 |
| `decisions.md` | 14 | 사람 대신 내린 판단 |
| `artifact.html` | 11 | 그 이슈가 산출한 리뷰·설명 아티팩트 |
| `report.md` · `goal-prompt.md` · `dogfood.md` | 각 1 | 무인 구간 리포트·목표 프롬프트·도그푸딩 기록 |

**여기서 내용을 고치지 않습니다.** 위 커밋의 byte-identical 사본이고 정본은 구현 레포입니다.

상위: [mirrors/](../INDEX.md) · 동기화·충돌·삭제 규칙의 정본: [decision/INDEX.md](../../INDEX.md)

## 무엇을 미러하고 무엇을 안 하나

기준 커밋의 `docs/` 전체에서 `APP-[0-9]+`가 경로나 본문에 나오는 Markdown·HTML **76개**를 후보로 훑었습니다.

| 분류 | 개수 | 미러 | 왜 |
|---|---|---|---|
| `docs/issues/APP-*/` 안의 파일 | 65 | **전부 한다** | 그 이슈가 소유하고 이슈와 함께 굳는 산출물이다 |
| `docs/decisions/` ADR (APP 번호 있음) | 4 | 링크만 | 이슈보다 오래 살고 뒤집힐 때 원본이 갱신된다. 사본을 두면 갈라진다 |
| `docs/decisions/` ADR (APP 번호 없음) | 3 | 링크만 (아래 표) | 위와 같다. 소속 이슈를 추측하지 않는다 |
| `docs/design/` · `docs/llmops/` | 4 | **안 한다** | 지금 시스템의 모습을 적는 지속 문서다. 코드가 바뀌면 같이 고친다 |
| 임시·바이너리 | 0 | — | `docs/issues/`에는 `.md`·`.html` 말고 아무것도 없다 |

## 폴더 구조 — Linear 계층 그대로

```
mirrors/ai/
  APP-96-transcript-analysis/
  APP-98-error-contract/
    APP-123-observability/
  APP-102-chat-agent/
    APP-76-agent-chat-loop/
    APP-78-transcript-embedding/
    APP-79-tool-approval/
    APP-108-agent-tools/
    APP-129-langfuse-prompt/
      APP-131-eval-langfuse-datasets/
      APP-132-trace-prompt-version-link/
  APP-135-harness-v2/
  APP-140-local-convention-hook/
  APP-141-creating-issues-skill/
  APP-149-real-embedding-retrieval-eval/
  APP-150-ragas-generation-quality-eval/
  APP-151-self-improving-harness-loop/
  APP-161-callback-path-validation/
  APP-163-harness-work-skill/
  APP-165-work-claim/
  APP-168-harness-workflow-engineer-v003/
  APP-170-sse-keepalive/
  APP-171-contract-file-rename/
  APP-178-hook-integration-branch-skip/
```

**깊이 상한을 두지 않습니다.** Linear의 `parentId` 사슬을 그대로 폴더로 옮깁니다 — APP-102 → APP-129 → APP-131·APP-132가 3단계인 것이 실제 계층이라 그대로 뒀습니다. 부모가 확인되지 않은 이슈만 루트에 둡니다.

## 이슈 24건

| 이슈 | 제목 | 부모 | 상태 | 미러 파일 | 미러 위치 | 정본 (SHA 고정) |
|---|---|---|---|---|---|---|
| [APP-76](APP-102-chat-agent/APP-76-agent-chat-loop/INDEX.md) | agent 채팅 루프 — SSE · checkpointer · profile · 이벤트 매핑 | APP-102 | Done | `spec.md` · `plan.md` · `decisions.md` | `APP-102-chat-agent/APP-76-agent-chat-loop/` | [원본](https://github.com/team-minswon/heymoa-ai/tree/28323d25329109d0fe893ea63f8dc71d42562847/docs/issues/APP-76-agent-chat-loop) |
| [APP-78](APP-102-chat-agent/APP-78-transcript-embedding/INDEX.md) | 전사 임베딩 적재 (pgvector) | APP-102 | Done | `spec.md` · `decisions.md` | `APP-102-chat-agent/APP-78-transcript-embedding/` | [원본](https://github.com/team-minswon/heymoa-ai/tree/28323d25329109d0fe893ea63f8dc71d42562847/docs/issues/APP-78-transcript-embedding) |
| [APP-79](APP-102-chat-agent/APP-79-tool-approval/INDEX.md) | 쓰기 도구 승인 흐름 + 외부 도구 실행 (Linear·GitHub) | APP-102 | Done | `spec.md` · `decisions.md` | `APP-102-chat-agent/APP-79-tool-approval/` | [원본](https://github.com/team-minswon/heymoa-ai/tree/28323d25329109d0fe893ea63f8dc71d42562847/docs/issues/APP-79-tool-approval) |
| [APP-96](APP-96-transcript-analysis/INDEX.md) | LangGraph 전사 분석 파이프라인 (overview / action items / insights) | — | Done | `spec.md` · `plan.md` | `APP-96-transcript-analysis/` | [원본](https://github.com/team-minswon/heymoa-ai/tree/28323d25329109d0fe893ea63f8dc71d42562847/docs/issues/APP-96-transcript-analysis) |
| [APP-98](APP-98-error-contract/INDEX.md) | 내부 API 기반 정리 (에러 계약 · 관측성 · 설정) | — | Done | `spec.md` · `plan.md` | `APP-98-error-contract/` | [원본](https://github.com/team-minswon/heymoa-ai/tree/28323d25329109d0fe893ea63f8dc71d42562847/docs/issues/APP-98-error-contract) |
| [APP-102](APP-102-chat-agent/INDEX.md) | 오프라인 회의 중심 MVP (기획 v2) | — | In Progress | `spec.md` · `report.md` · `goal-prompt.md` | `APP-102-chat-agent/` | [원본](https://github.com/team-minswon/heymoa-ai/tree/28323d25329109d0fe893ea63f8dc71d42562847/docs/issues/APP-102-chat-agent) |
| [APP-108](APP-102-chat-agent/APP-108-agent-tools/INDEX.md) | agent 도구 레지스트리 + 노트 검색 도구 3종 | APP-102 | Done | `spec.md` · `decisions.md` | `APP-102-chat-agent/APP-108-agent-tools/` | [원본](https://github.com/team-minswon/heymoa-ai/tree/28323d25329109d0fe893ea63f8dc71d42562847/docs/issues/APP-108-agent-tools) |
| [APP-123](APP-98-error-contract/APP-123-observability/INDEX.md) | 배포 후 로그·트레이스 관측성 | APP-98 | Done | `spec.md` · `plan.md` | `APP-98-error-contract/APP-123-observability/` | [원본](https://github.com/team-minswon/heymoa-ai/tree/28323d25329109d0fe893ea63f8dc71d42562847/docs/issues/APP-123-observability) |
| [APP-129](APP-102-chat-agent/APP-129-langfuse-prompt/INDEX.md) | 프롬프트·평가 Langfuse 이관 | APP-102 | Backlog | `plan.md` | `APP-102-chat-agent/APP-129-langfuse-prompt/` | [원본](https://github.com/team-minswon/heymoa-ai/tree/28323d25329109d0fe893ea63f8dc71d42562847/docs/issues/APP-129-langfuse-prompt) |
| [APP-131](APP-102-chat-agent/APP-129-langfuse-prompt/APP-131-eval-langfuse-datasets/INDEX.md) | 평가 Langfuse 데이터셋·스코어 이관 | APP-129 | Done | `spec.md` · `plan.md` · `decisions.md` · `artifact.html` | `APP-102-chat-agent/APP-129-langfuse-prompt/APP-131-eval-langfuse-datasets/` | [원본](https://github.com/team-minswon/heymoa-ai/tree/28323d25329109d0fe893ea63f8dc71d42562847/docs/issues/APP-131-eval-langfuse-datasets) |
| [APP-132](APP-102-chat-agent/APP-129-langfuse-prompt/APP-132-trace-prompt-version-link/INDEX.md) | trace ↔ 프롬프트 버전 링크 | APP-129 | Done | `plan.md` · `decisions.md` · `artifact.html` | `APP-102-chat-agent/APP-129-langfuse-prompt/APP-132-trace-prompt-version-link/` | [원본](https://github.com/team-minswon/heymoa-ai/tree/28323d25329109d0fe893ea63f8dc71d42562847/docs/issues/APP-132-trace-prompt-version-link) |
| [APP-135](APP-135-harness-v2/INDEX.md) | harness v2 — commit 전 리뷰 skill · merge 전 애니메이션 아티팩트 skill | — | Done | `spec.md` · `plan.md` · `dogfood.md` | `APP-135-harness-v2/` | [원본](https://github.com/team-minswon/heymoa-ai/tree/28323d25329109d0fe893ea63f8dc71d42562847/docs/issues/APP-135-harness-v2) |
| [APP-140](APP-140-local-convention-hook/INDEX.md) | 규약 검사를 로컬 hook으로 앞당김 | — | Done | `plan.md` · `decisions.md` · `artifact.html` | `APP-140-local-convention-hook/` | [원본](https://github.com/team-minswon/heymoa-ai/tree/28323d25329109d0fe893ea63f8dc71d42562847/docs/issues/APP-140-local-convention-hook) |
| [APP-141](APP-141-creating-issues-skill/INDEX.md) | 이슈 생성 워크플로우 skill 정의 | — | Done | `spec.md` · `plan.md` | `APP-141-creating-issues-skill/` | [원본](https://github.com/team-minswon/heymoa-ai/tree/28323d25329109d0fe893ea63f8dc71d42562847/docs/issues/APP-141-creating-issues-skill) |
| [APP-149](APP-149-real-embedding-retrieval-eval/INDEX.md) | 실물 임베딩 기반 검색 품질 eval 테스트 | — | Done | `plan.md` | `APP-149-real-embedding-retrieval-eval/` | [원본](https://github.com/team-minswon/heymoa-ai/tree/28323d25329109d0fe893ea63f8dc71d42562847/docs/issues/APP-149-real-embedding-retrieval-eval) |
| [APP-150](APP-150-ragas-generation-quality-eval/INDEX.md) | ragas 기반 생성 품질(faithfulness·answer relevancy) eval 도입 | — | Done | `spec.md` · `plan.md` · `decisions.md` · `artifact.html` | `APP-150-ragas-generation-quality-eval/` | [원본](https://github.com/team-minswon/heymoa-ai/tree/28323d25329109d0fe893ea63f8dc71d42562847/docs/issues/APP-150-ragas-generation-quality-eval) |
| [APP-151](APP-151-self-improving-harness-loop/INDEX.md) | 하네스 자기개선 루프 1단계 — 세션 재할당 워커와 codex 리뷰 findings 원장 | — | Done | `spec.md` · `plan.md` · `artifact.html` | `APP-151-self-improving-harness-loop/` | [원본](https://github.com/team-minswon/heymoa-ai/tree/28323d25329109d0fe893ea63f8dc71d42562847/docs/issues/APP-151-self-improving-harness-loop) |
| [APP-161](APP-161-callback-path-validation/INDEX.md) | 분석 callbackUrl 경로·analysisId를 계약과 일치 검증 | — | Done | `spec.md` · `plan.md` · `decisions.md` · `artifact.html` | `APP-161-callback-path-validation/` | [원본](https://github.com/team-minswon/heymoa-ai/tree/28323d25329109d0fe893ea63f8dc71d42562847/docs/issues/APP-161-callback-path-validation) |
| [APP-163](APP-163-harness-work-skill/INDEX.md) | 하네스 work 전후를 세션 skill로 이관해 LINEAR_API_KEY 의존 제거 | — | Done | `plan.md` | `APP-163-harness-work-skill/` | [원본](https://github.com/team-minswon/heymoa-ai/tree/28323d25329109d0fe893ea63f8dc71d42562847/docs/issues/APP-163-harness-work-skill) |
| [APP-165](APP-165-work-claim/INDEX.md) | work 루프의 이슈 선점 — 동시 실행 시 중복 처리 방지 | — | Done | `spec.md` · `plan.md` · `decisions.md` · `artifact.html` | `APP-165-work-claim/` | [원본](https://github.com/team-minswon/heymoa-ai/tree/28323d25329109d0fe893ea63f8dc71d42562847/docs/issues/APP-165-work-claim) |
| [APP-168](APP-168-harness-workflow-engineer-v003/INDEX.md) | harness-workflow-engineer 직군과 워크플로 skill 4종, 하네스 v003 승격 | — | Done | `spec.md` · `plan.md` · `decisions.md` · `artifact.html` | `APP-168-harness-workflow-engineer-v003/` | [원본](https://github.com/team-minswon/heymoa-ai/tree/28323d25329109d0fe893ea63f8dc71d42562847/docs/issues/APP-168-harness-workflow-engineer-v003) |
| [APP-170](APP-170-sse-keepalive/INDEX.md) | 채팅 SSE keepalive comment 발행 (승인 대기 중 스트림 유지) | — | Done | `plan.md` · `decisions.md` · `artifact.html` | `APP-170-sse-keepalive/` | [원본](https://github.com/team-minswon/heymoa-ai/tree/28323d25329109d0fe893ea63f8dc71d42562847/docs/issues/APP-170-sse-keepalive) |
| [APP-171](APP-171-contract-file-rename/INDEX.md) | 계약 파일명 갱신과 정합 테스트 복구 | — | Done | `plan.md` · `decisions.md` · `artifact.html` | `APP-171-contract-file-rename/` | [원본](https://github.com/team-minswon/heymoa-ai/tree/28323d25329109d0fe893ea63f8dc71d42562847/docs/issues/APP-171-contract-file-rename) |
| [APP-178](APP-178-hook-integration-branch-skip/INDEX.md) | 규약 hook이 하네스 원장 커밋과 통합 브랜치를 막는 문제 | — | Done | `spec.md` · `plan.md` · `decisions.md` · `artifact.html` | `APP-178-hook-integration-branch-skip/` | [원본](https://github.com/team-minswon/heymoa-ai/tree/28323d25329109d0fe893ea63f8dc71d42562847/docs/issues/APP-178-hook-integration-branch-skip) |

부모 열과 폴더 위치가 전부 일치합니다. 예외는 없습니다.

## ADR 7건 — 링크만

| ADR | 무엇을 정했나 | scope | 연결된 이슈 |
|---|---|---|---|
| [2026-07-22-analysis-execution-engine.md](https://github.com/team-minswon/heymoa-ai/blob/28323d25329109d0fe893ea63f8dc71d42562847/docs/decisions/2026-07-22-analysis-execution-engine.md) | 분석은 in-process 큐 + LangGraph fan-out으로 돌린다 | service | [APP-96](APP-96-transcript-analysis/INDEX.md) |
| [2026-07-22-observability-tool.md](https://github.com/team-minswon/heymoa-ai/blob/28323d25329109d0fe893ea63f8dc71d42562847/docs/decisions/2026-07-22-observability-tool.md) | LLM 실행 추적은 Langfuse로 한다 (LangSmith를 뒤집음) | service | [APP-123](APP-98-error-contract/APP-123-observability/INDEX.md) |
| [2026-07-23-embedding-in-mvp.md](https://github.com/team-minswon/heymoa-ai/blob/28323d25329109d0fe893ea63f8dc71d42562847/docs/decisions/2026-07-23-embedding-in-mvp.md) | 전사 임베딩을 MVP에 넣습니다 (기획 v2 §4 보류를 뒤집음) | service | [APP-102](APP-102-chat-agent/INDEX.md) · [APP-78](APP-102-chat-agent/APP-78-transcript-embedding/INDEX.md) · [APP-108](APP-102-chat-agent/APP-108-agent-tools/INDEX.md) |
| [2026-07-23-experimental-review-artifact-skills.md](https://github.com/team-minswon/heymoa-ai/blob/28323d25329109d0fe893ea63f8dc71d42562847/docs/decisions/2026-07-23-experimental-review-artifact-skills.md) | 선제 리뷰·아티팩트 skill 도입과 되돌림 조건 | harness | [APP-135](APP-135-harness-v2/INDEX.md) · [APP-151](APP-151-self-improving-harness-loop/INDEX.md) |
| [2026-07-22-harness-layout.md](https://github.com/team-minswon/heymoa-ai/blob/28323d25329109d0fe893ea63f8dc71d42562847/docs/decisions/2026-07-22-harness-layout.md) | 하네스 원본은 `harness/v00N-<날짜>/`, `.claude/`는 포인터 | harness | **없음** — 본문에 이슈 번호가 없다 |
| [2026-07-22-strip-premature-harness.md](https://github.com/team-minswon/heymoa-ai/blob/28323d25329109d0fe893ea63f8dc71d42562847/docs/decisions/2026-07-22-strip-premature-harness.md) | 설계 전에 만든 하네스를 전부 걷어낸다 | harness | **없음** — 본문에 이슈 번호가 없다 |
| [2026-07-25-specialist-roster.md](https://github.com/team-minswon/heymoa-ai/blob/28323d25329109d0fe893ea63f8dc71d42562847/docs/decisions/2026-07-25-specialist-roster.md) | 누구를 쓸지는 orchestrator가 고르고, 새 직군만 사람이 승인한다 | harness | **없음** — 본문에 이슈 번호가 없다 |

연결 기준은 **ADR 본문에 이슈 번호가 적혀 있는가** 하나입니다.

## 미러 본문의 링크는 풀리지 않습니다

복사한 파일 안의 상대 링크는 원본 레포 기준입니다. **byte-identical이 우선이라 고치지 않습니다.** 링크 검사도 각 폴더의 `INDEX.md`만 대상으로 합니다.

## 다시 동기화할 때

1. 원본 `origin/dev`의 새 SHA를 확인한다.
2. `docs/issues/APP-*/`를 **폴더 통째로** 다시 복사한다. 내용은 손대지 않는다.
3. 각 이슈 `INDEX.md`의 `source_sha`·`synced_at`·`mirrored_files`·`mirror_depth`와 이 파일의 표를 같은 커밋에서 고친다.
4. Linear `parentId` 사슬이 바뀌었으면 폴더를 옮긴다. 확인되지 않은 이슈만 루트에 둔다.
5. 원본에서 사라진 파일은 미러에서도 지운다. 양방향 대조를 같이 돌린다.

---

> **인덱스 갱신 의무** — 이 폴더의 문서를 추가·이동·삭제·개명하면 **같은 커밋에서** 위 표를 고친다. 상위 폴더 INDEX의 항목 수·설명도 함께 본다. 규칙: [AGENTS.md](../../../../../../AGENTS.md)
