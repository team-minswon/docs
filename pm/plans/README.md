# AI 개발 워크플로 구현 계획

설계 기준: [`AI 개발 워크플로 통합 설계`](../designs/2026-07-21-ai-development-workflow-design.md)

PM 문서 입구: [`HeyMoa PM 문서`](../README.md)

현재 Hermes PM 운영 기준: [`Hermes PM 운영 문서`](../hermes/README.md)

| 순서 | Linear | 계획 | 결과 |
|---|---|---|---|
| 1 | [APP-92](https://linear.app/minswon/issue/APP-92/pm-운영-문서-구조와-재사용-템플릿-정의) | [`PM 문서·템플릿`](2026-07-21-pm-documentation-implementation.md) | 사람이 쓰고 Agent가 읽는 공통 PM 문서 체계 |
| 2 | [APP-93](https://linear.app/minswon/issue/APP-93/agent-gateway-기반-대화형정기-운영-자동화-설계) | [`Slack–Hermes 운영`](2026-07-21-slack-hermes-operations-implementation.md) | Slack 대화·승인과 Hermes MCP 자동화 |
| 3 | [APP-95](https://linear.app/minswon/issue/APP-95/저장소별-codexclaude-개발-agent-연동-표준-정의) | [`코딩 Agent 표준·파일럿`](2026-07-21-coding-agent-standard-implementation.md) | 공통 작업 패킷과 Codex 파일럿 |

1번을 먼저 완료한다. 이후 2번 Slack 운영과 3번 저장소 표준은 병렬로 진행한다. 별도 Adapter와 Linear Native Agent는 구현하지 않는다.
