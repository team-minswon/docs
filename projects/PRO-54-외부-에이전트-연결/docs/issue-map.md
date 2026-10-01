# 이슈 지도

> 이 문서는 검토할 초안 ID 와 Linear APP 번호의 대응을 관리합니다. 상태·담당·일정은 Linear 에서만 관리합니다.

갱신: 2026-10-01 — 1단계 APP 번호를 채웠다

## 구현 순서

```mermaid
flowchart LR
    subgraph S1["1단계 — 개인 토큰"]
        subgraph SRV["heymoa-server"]
            I01["I01<br/>위임 · 개인 토큰"]
            I02["I02<br/>MCP 엔드포인트 · 인증"]
            I03["I03<br/>읽기 도구"]
            I04["I04<br/>화면 열기"]
        end
        subgraph WEB["heymoa-web"]
            I05["I05<br/>근거 · 새 회의 주소"]
            I06["I06<br/>연결 화면"]
        end
    end
    subgraph S2["2단계 — OAuth 2.1"]
        I07["I07<br/>인가 서버 (server)"]
        I08["I08<br/>위임 화면 (web)"]
    end
    I01 --> I02
    I02 --> I03
    I02 --> I04
    I05 -.->|"주소 모양"| I04
    I01 --> I06
    I02 --> I07
    I03 --> I07
    I06 --> I08
    I07 --> I08
```

I05 는 선행이 없어 언제든 시작할 수 있다. I04 와는 주소 모양만 맞추면 된다.

**Linear 이슈는 1단계(I01~I06)만 먼저 만든다.** 2단계(I07·I08) 초안은 계획을 보이려고 함께 두지만, 인가 서버 구현체와 클라이언트 등록 방식은 I02 의 실측과 ADR 뒤에야 정해진다. 1단계가 끝나면 두 초안을 다시 다듬고 그때 Linear 이슈를 만든다.

## 초안 → APP

| 초안 | 대상 | 제품 결과 | 선행 | APP |
|---|---|---|---|---|
| [`PRO-54-I01`](issues/PRO-54-I01-delegation-and-personal-token.md) | heymoa-server | 워크스페이스 위임과 개인 토큰을 만들고 회수한다 | 없음 | [APP-801](https://linear.app/minswon/issue/APP-801) |
| [`PRO-54-I02`](issues/PRO-54-I02-mcp-endpoint-and-auth.md) | heymoa-server | MCP 엔드포인트를 열고 요청마다 권한을 다시 판정한다 | I01 | [APP-803](https://linear.app/minswon/issue/APP-803) |
| [`PRO-54-I03`](issues/PRO-54-I03-read-tools.md) | heymoa-server | 프로젝트 기억을 출처·신뢰 등급과 함께 읽는다 | I02 | [APP-805](https://linear.app/minswon/issue/APP-805) |
| [`PRO-54-I04`](issues/PRO-54-I04-open-screen-tool.md) | heymoa-server | 화면 열기 요청에 주소만 돌려준다 | I02 | [APP-806](https://linear.app/minswon/issue/APP-806) |
| [`PRO-54-I05`](issues/PRO-54-I05-web-deep-links.md) | heymoa-web | 근거 발화와 새 회의로 바로 들어온다 | 없음 | [APP-802](https://linear.app/minswon/issue/APP-802) |
| [`PRO-54-I06`](issues/PRO-54-I06-web-connection-settings.md) | heymoa-web | 연결을 만들고 보고 회수한다 | I01 | [APP-804](https://linear.app/minswon/issue/APP-804) |
| [`PRO-54-I07`](issues/PRO-54-I07-oauth-authorization-server.md) | heymoa-server | (2단계) 인가 서버가 같은 위임에 묶인 토큰을 발급한다 | I02 · I03 | 미정 |
| [`PRO-54-I08`](issues/PRO-54-I08-web-consent-screen.md) | heymoa-web | (2단계) 「연결」이 로그인·위임 화면으로 이어진다 | I06 · I07 | 미정 |

## 묶을 수 있는 것

같은 파일을 만지고 같은 시험으로 검증되는 초안은 Linear 이슈 하나로 묶어도 된다. 후보는 I03·I04(같은 도구 등록 자리, 같은 권한 판정 시험)다. 묶을지는 Linear 이슈를 만들 때 정한다.
