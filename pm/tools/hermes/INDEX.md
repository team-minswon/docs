# INDEX — pm/tools/hermes/

Hermes는 원본을 소유하지 않고 **연결·비교·실행**한다. 일반 조회·작성은 바로 수행하고, 삭제·권한 변경·push·merge·배포는 Proposal과 승인을 거친다.

| 파일 | 내용 | 이럴 때 읽는다 |
|---|---|---|
| [README.md](README.md) | 핵심 원칙 · 현재 상태 표 · **적용 상태와 다음 순서** (2026-07-22 홈서버 확인) | Hermes 운영 상태를 확인할 때 |
| [operating-model.md](operating-model.md) | PM Agent 운영 모델 — Profile 위임, 회의 준비, 승인과 실패 처리 | 회의 준비 자동화·승인 흐름 설계 |
| [team-agent-usage.md](team-agent-usage.md) | 3인 팀 사용법 — Slack 요청, 팀원별 SSH 키, 코딩 Agent 호출 | 팀원이 Hermes를 호출할 때 |
| [knowledge-graph/](knowledge-graph/INDEX.md) | Codex one-shot 지식 그래프 launcher·계약·운영 gate | graph 갱신, pilot, cron 또는 발행 복구를 운영할 때 |
| [repository-mirror/](repository-mirror/INDEX.md) | 구현 repo freshness 검증 + Issue 문서의 exact-SHA 단방향 mirror CLI·manifest·테스트 | source checkout을 안전하게 맞추고 구조화 plan을 검토·적용할 때 |

## 설치된 스킬 (`skills/heymoa-pm/`)

| 파일 | 내용 |
|---|---|
| [skills/heymoa-pm/SKILL.md](skills/heymoa-pm/SKILL.md) | Slack에서 온 PM 요청으로 Notion 회의와 Linear 작업을 대조하는 스킬 |
| [skills/heymoa-docs-retrieval/SKILL.md](skills/heymoa-docs-retrieval/SKILL.md) | 프로젝트·코드베이스 질문을 docs/main에서 먼저 인출하는 스킬 |
| [skills/heymoa-knowledge-capture/SKILL.md](skills/heymoa-knowledge-capture/SKILL.md) | 공유된 외부 자료를 `pm/5-research/insights/`의 사람용 지식으로 저장하는 스킬 |
| [skills/heymoa-pm/scripts/slack_alerts.py](skills/heymoa-pm/scripts/slack_alerts.py) | Alert 채널 읽기 helper |
| [skills/heymoa-pm/scripts/delegate_alerts.py](skills/heymoa-pm/scripts/delegate_alerts.py) | named PM Profile 위임 helper |

> **적용 상태 구분**: 이 폴더는 승인된 운영 설계를 기록한다. 문서에 적힌 MCP 제한·Slack 채널·Cron은 **실제 홈서버 설정을 변경한 뒤에만** 적용된 것으로 간주한다.

---

> **인덱스 갱신 의무** — 이 폴더의 문서를 추가·이동·삭제·개명하면 **같은 커밋에서** 위 표를 고친다. 상위 폴더 INDEX의 항목 수·설명도 함께 본다. 규칙: [AGENTS.md](../../../AGENTS.md)
