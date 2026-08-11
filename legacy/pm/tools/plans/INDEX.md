# INDEX — pm/tools/plans/

[운영 설계](../INDEX.md#운영-설계-designs)를 실제로 도입하는 실행 계획. 각 계획은 체크박스 단위로 실행하며, 완료 여부는 계획 문서와 Linear가 함께 근거가 된다.

| 파일 | 내용 | Linear |
|---|---|---|
| [README.md](README.md) | 계획 순서·Linear 대응·결과 표 | — |
| [2026-07-21-pm-documentation-implementation.md](2026-07-21-pm-documentation-implementation.md) | PM 문서·템플릿 4종과 운영 규칙 작성 | APP-92 |
| [2026-07-21-coding-agent-standard-implementation.md](2026-07-21-coding-agent-standard-implementation.md) | Slack Hermes → Codex → 격리 worktree 최소 개발 흐름 검증 | APP-91 |
| [2026-07-21-slack-hermes-operations-implementation.md](2026-07-21-slack-hermes-operations-implementation.md) | Hermes Profile(pm·repo·reviewer)과 Slack 운영 · Alert 정규화 | APP-91/93 |
| [2026-07-22-hermes-pm-team-access-rollout.md](2026-07-22-hermes-pm-team-access-rollout.md) | 3인 팀 Slack·SSH one-shot PM 호출 개방 | APP-95 |
| [2026-07-26-hermes-knowledge-graph-harness.md](2026-07-26-hermes-knowledge-graph-harness.md) | Hermes native cron·Codex staging·deterministic docs publication으로 세 구현 repo의 지식 그래프를 중앙 갱신하는 하네스 | — |

---

> **인덱스 갱신 의무** — 이 폴더의 문서를 추가·이동·삭제·개명하면 **같은 커밋에서** 위 표를 고친다. 상위 폴더 INDEX의 항목 수·설명도 함께 본다. 규칙: [AGENTS.md](../../../../AGENTS.md)
