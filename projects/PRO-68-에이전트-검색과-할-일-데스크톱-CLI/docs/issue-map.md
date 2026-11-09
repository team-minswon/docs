# 이슈 지도

갱신: 2026-11-09

> 이 문서는 검토된 초안 ID와 Linear APP 번호의 대응을 관리합니다. 상태·담당·일정은
> Linear에서만 관리합니다.

## 구현 순서

아래 표가 관계의 정본입니다. Mermaid는 표를 읽기 쉽게 그린 것이므로 표가 바뀌면 함께
갱신합니다.

```mermaid
flowchart LR
    I01["PRO-68-I01 · ai 범위 검색 경로와 내부 인증"] --> I02["PRO-68-I02 · MCP 검색·요약·할 일 변경과 위임 범위"]
    I02 --> I03["PRO-68-I03 · 위임 범위 선택과 에이전트 변경 표시"]
```

## 초안

| 초안 | 제품 결과 | 대상 레포 | 선행 초안 | Linear |
|---|---|---|---|---|
| [`PRO-68-I01`](issues/PRO-68-I01-ai-internal-search.md) | server가 멤버의 허용 범위 안에서 챗봇과 같은 검색을 부르고, ai 내부 경로가 인증을 요구합니다 | heymoa-ai | 없음 | [APP-1367](https://linear.app/minswon/issue/APP-1367) |
| [`PRO-68-I02`](issues/PRO-68-I02-server-mcp-search-tasks.md) | 외부 에이전트가 MCP로 검색하고 회의 요약·안건을 읽으며, 상태 변경을 허용한 위임에서 할 일을 바로 바꿉니다 | heymoa-server | PRO-68-I01 | [APP-1368](https://linear.app/minswon/issue/APP-1368) |
| [`PRO-68-I03`](issues/PRO-68-I03-web-delegation-scope-agent-tasks.md) | 사용자가 연결할 때 할 일 변경 허용을 고르고, 에이전트가 바꾼 할 일을 화면에서 알아보고 되돌립니다 | heymoa-web | PRO-68-I02 | [APP-1369](https://linear.app/minswon/issue/APP-1369) |

## 제외한 초안

[`PRO-68-I04`](issues/PRO-68-I04-desktop-cli-navigation.md)·[APP-1370](https://linear.app/minswon/issue/APP-1370)의 Desktop CLI와 직접 화면 이동은 사용자 결정으로 현재 범위에서 제외했습니다. 초안 ID와 원안은 참조를 위해 보존하며, 위 구현 순서와 프로젝트 완료 기준에 포함하지 않습니다. 제외 범위의 정본은 [PRD](../prd.md)의 "안 하는 것"입니다.

## 착수 조건

아래는 현재 범위 초안의 착수 당시 확인 항목입니다. 확정한 설계는 각 이슈의 spec을 따릅니다.

| 초안 | 먼저 닫아야 할 결정·실측 |
|---|---|
| PRO-68-I01 | 운영 server가 ai 호출에 내부 토큰을 이미 보내는지 확인 |
| PRO-68-I02 | 외부 에이전트가 바꾼 할 일의 신뢰 등급, 기존 OAuth 연결의 쓰기 범위 재동의 여부 |
