# 이슈 지도

> 이 문서는 검토할 초안 ID 와 Linear APP 번호의 대응을 관리합니다. 상태·담당·일정은 Linear 에서만 관리합니다.

갱신: 2026-10-05 — 1단계 확장 후속 이슈를 적고 I09 의 응답 상한 실측을 닫았다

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
    subgraph S15["1단계 확장 — 회의 전사 읽기"]
        I09["I09<br/>회의 목록 · 전사 도구 (server)"]
        I10["I10<br/>전사 읽기 안내 (web)"]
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
    I03 --> I09
    I06 --> I10
    I10 -.->|"운영 배포 전"| I09
    I02 --> I07
    I03 --> I07
    I06 --> I08
    I07 --> I08
```

I05 는 선행이 없어 언제든 시작할 수 있다. I04 와는 주소 모양만 맞추면 된다.

**1단계 확장(I09·I10)은 2단계 앞에 한다.** 둘 다 1단계가 끝난 위에서 바로 시작할 수 있다(I03 = APP-805, I06 = APP-804 병합됨). 코드끼리 선행은 없지만 **I10 의 안내가 I09 보다 먼저 운영에 나가야 한다** — 안내 없이 전사가 읽히는 기간을 만들지 않는다. 2단계는 I09 의 도구를 그대로 쓰므로 I09 에 다시 손대지 않는다.

**2단계(I07·I08) Linear 이슈는 아직 만들지 않는다.** 초안은 계획을 보이려고 함께 두지만, 인가 서버 구현체와 클라이언트 등록 방식은 I02 의 실측과 ADR 뒤에야 정해진다. 1단계 확장이 끝나면 두 초안을 다시 다듬고 그때 Linear 이슈를 만든다.

## 초안 → APP

| 초안 | 대상 | 제품 결과 | 선행 | APP |
|---|---|---|---|---|
| [`PRO-54-I01`](issues/PRO-54-I01-delegation-and-personal-token.md) | heymoa-server | 워크스페이스 위임과 개인 토큰을 만들고 회수한다 | 없음 | [APP-801](https://linear.app/minswon/issue/APP-801) |
| [`PRO-54-I02`](issues/PRO-54-I02-mcp-endpoint-and-auth.md) | heymoa-server | MCP 엔드포인트를 열고 요청마다 권한을 다시 판정한다 | I01 | [APP-803](https://linear.app/minswon/issue/APP-803) |
| [`PRO-54-I03`](issues/PRO-54-I03-read-tools.md) | heymoa-server | 프로젝트 기억을 출처·신뢰 등급과 함께 읽는다 | I02 | [APP-805](https://linear.app/minswon/issue/APP-805) |
| [`PRO-54-I04`](issues/PRO-54-I04-open-screen-tool.md) | heymoa-server | 화면 열기 요청에 주소만 돌려준다 | I02 | [APP-806](https://linear.app/minswon/issue/APP-806) |
| [`PRO-54-I05`](issues/PRO-54-I05-web-deep-links.md) | heymoa-web | 근거 발화와 새 회의로 바로 들어온다 | 없음 | [APP-802](https://linear.app/minswon/issue/APP-802) |
| [`PRO-54-I06`](issues/PRO-54-I06-web-connection-settings.md) | heymoa-web | 연결을 만들고 보고 회수한다 | I01 | [APP-804](https://linear.app/minswon/issue/APP-804) |
| [`PRO-54-I09`](issues/PRO-54-I09-meeting-transcript-tools.md) | heymoa-server | (1단계 확장) 에이전트가 회의 목록과 회의 하나의 확정 전사를 화자와 함께 읽는다 | I03 | [APP-843](https://linear.app/minswon/issue/APP-843) |
| [`PRO-54-I10`](issues/PRO-54-I10-web-transcript-notice.md) | heymoa-web | (1단계 확장) 연결을 만들 때 전사도 읽힌다는 것을 알고 위임한다 | I06 | [APP-844](https://linear.app/minswon/issue/APP-844) |
| [`PRO-54-I07`](issues/PRO-54-I07-oauth-authorization-server.md) | heymoa-server | (2단계) 인가 서버가 같은 위임에 묶인 토큰을 발급한다 | I02 · I03 | 미정 |
| [`PRO-54-I08`](issues/PRO-54-I08-web-consent-screen.md) | heymoa-web | (2단계) 「연결」이 로그인·위임 화면으로 이어진다 | I06 · I07 | 미정 |

1단계 후속으로 초안 없이 바로 만든 이슈: APP-825(server, 사용 내역 조회) · APP-826 · APP-828(web, 사용 내역 · 지난 연결 접기).

1단계 확장 후속으로 초안 없이 바로 만든 이슈(2026-10-03 운영에서 「가장 긴 회의」를 물었다가 드러남): APP-850(회의 목록의 녹음 길이·발화 수) · APP-851(전사 `fromMs`) · APP-852(요청 상한 1분 60 → 150) · APP-853(근거 발화 `atMs`, APP-851 다음) — 모두 server · APP-867(web, 사용 내역 8개씩 · 회의 도구 이름).

## 착수 조건

| 초안 | 먼저 닫아야 할 결정·실측 |
|---|---|
| I09 | ~~한 응답 상한 값~~ 닫음(2026-10-03 운영 실측) — Claude Code 2.1.285 에서 300발화 쪽 셋(32,137·40,905·44,118자)이 모두 파일로 넘어가지 않고 그대로 들어왔다. 300 을 유지한다. 가장 큰 쪽은 25,000 토큰 한도 근처라 발화가 잘게 끊긴 회의에서는 넘을 수 있다 — 넘어도 잘리지 않고 파일로 저장된다 |

## 묶을 수 있는 것

같은 파일을 만지고 같은 시험으로 검증되는 초안은 Linear 이슈 하나로 묶어도 된다. 후보는 I03·I04(같은 도구 등록 자리, 같은 권한 판정 시험)다. 묶을지는 Linear 이슈를 만들 때 정한다. I09·I10 은 레포가 달라 묶지 않는다.
