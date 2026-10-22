# 이슈 지도

> 이 문서는 검토된 초안 ID와 Linear APP 번호의 대응을 관리합니다. 상태·담당·일정은
> Linear에서만 관리합니다.

## 구현 순서

아래 표가 관계의 정본입니다. Mermaid는 표를 읽기 쉽게 그린 것이므로 표가 바뀌면 함께
갱신합니다.

```mermaid
flowchart LR
    I01["PRO-68-I01 · ai 범위 검색 경로와 내부 인증"] --> I02["PRO-68-I02 · MCP 검색·요약·할 일 변경과 위임 범위"]
    I02 --> I03["PRO-68-I03 · 위임 범위 선택과 에이전트 변경 표시"]
    I02 --> I04["PRO-68-I04 · heymoa CLI와 Desktop 화면 이동"]
```

## 초안

| 초안 | 제품 결과 | 대상 레포 | 선행 초안 | Linear |
|---|---|---|---|---|
| [`PRO-68-I01`](issues/PRO-68-I01-ai-internal-search.md) | server가 멤버의 허용 범위 안에서 챗봇과 같은 검색을 부르고, ai 내부 경로가 인증을 요구합니다 | heymoa-ai | 없음 | [APP-1367](https://linear.app/minswon/issue/APP-1367) |
| [`PRO-68-I02`](issues/PRO-68-I02-server-mcp-search-tasks.md) | 외부 에이전트가 MCP로 검색하고 회의 요약·안건을 읽으며, 상태 변경을 허용한 위임에서 할 일을 바로 바꿉니다 | heymoa-server | PRO-68-I01 | [APP-1368](https://linear.app/minswon/issue/APP-1368) |
| [`PRO-68-I03`](issues/PRO-68-I03-web-delegation-scope-agent-tasks.md) | 사용자가 연결할 때 할 일 변경 허용을 고르고, 에이전트가 바꾼 할 일을 화면에서 알아보고 되돌립니다 | heymoa-web | PRO-68-I02 | [APP-1369](https://linear.app/minswon/issue/APP-1369) |
| [`PRO-68-I04`](issues/PRO-68-I04-desktop-cli-navigation.md) | Desktop과 함께 설치된 `heymoa` 명령으로 검색·할 일 변경을 하고 Desktop 창을 필요한 화면으로 엽니다 | heymoa-web | PRO-68-I02 | [APP-1370](https://linear.app/minswon/issue/APP-1370) |

## 착수 조건

| 초안 | 먼저 닫아야 할 결정·실측 |
|---|---|
| PRO-68-I01 | 운영 server가 ai 호출에 내부 토큰을 이미 보내는지 확인 |
| PRO-68-I02 | 외부 에이전트가 바꾼 할 일의 신뢰 등급, 기존 OAuth 연결의 쓰기 범위 재동의 여부 |
| PRO-68-I04 | CLI 위임 토큰의 범위, Desktop이 꺼져 있을 때의 동작, Windows 동시 출시, CLI 실행 방식 |
