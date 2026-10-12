# 이슈 지도

> 이 문서는 검토할 초안 ID 와 Linear APP 번호의 대응을 관리합니다. 상태·담당·일정은 Linear 에서만 관리합니다.

갱신: 2026-10-07 — 2단계 보강(워크스페이스 관리자 통제) 초안 셋을 Linear 에 발행했다(I15 = APP-939 · I16 = APP-940 · I17 = APP-941)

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
        I07["I07<br/>인가 골격 · 자체 등록 (server)"]
        I11["I11<br/>동의 위임 · access 토큰 (server)"]
        I14["I14<br/>refresh 교체 · 재사용 감지 (server)"]
        I08["I08<br/>동의 화면 (web)"]
        I12["I12<br/>연결 목록 · 안내 전환 (web)"]
    end
    I13["I13<br/>CIMD (server, 발행 보류)"]
    subgraph S2B["2단계 보강 — 워크스페이스 관리자 통제"]
        I15["I15<br/>허용 켜기·끄기 (server)"]
        I16["I16<br/>관리자 목록 · 회수 (server)"]
        I17["I17<br/>관리 화면 · 막힘 표시 (web)"]
    end
    A933["APP-933<br/>운영 OAuth 안내 켜기 (web)"]
    I01 --> I02
    I02 --> I03
    I02 --> I04
    I05 -.->|"주소 모양"| I04
    I01 --> I06
    I03 --> I09
    I06 --> I10
    I10 -.->|"운영 배포 전"| I09
    I02 --> I07
    I07 --> I11
    I11 --> I14
    I06 --> I08
    I11 --> I08
    I08 --> I12
    I11 --> I12
    I14 --> I12
    I07 -.->|"발행 조건이 생기면"| I13
    I15 --> I17
    I16 --> I17
    I12 --> A933
    I17 -->|"운영 반영 뒤"| A933
```

I05 는 선행이 없어 언제든 시작할 수 있다. I04 와는 주소 모양만 맞추면 된다.

**1단계 확장(I09·I10)은 2단계 앞에 한다.** 둘 다 1단계가 끝난 위에서 바로 시작할 수 있다(I03 = APP-805, I06 = APP-804 병합됨). 코드끼리 선행은 없지만 **I10 의 안내가 I09 보다 먼저 운영에 나가야 한다** — 안내 없이 전사가 읽히는 기간을 만들지 않는다. 2단계는 I09 의 도구를 그대로 쓰므로 I09 에 다시 손대지 않는다.

**2단계는 I07 → I11 → I14 → I08 → I12 순서다.** I14 와 I08 은 레포가 달라 나란히 해도 된다. 1단계 확장과 그 후속(APP-850~853·867)이 끝나 2026-10-05 초안을 다시 나눴다. 인가 서버 구현은 Spring Authorization Server(SAS)를 쓰고 토큰 저장은 HeyMoa 테이블로 바꾸는 쪽으로, 실측 근거와 SAS 기본값을 바꿀 자리는 I07·I11 의 「위험과 열린 질문」에 있다. 클라이언트 등록은 DCR(자체 등록)로 시작한다 — 연결 대상 네 클라이언트가 모두 DCR 로 붙는다.

- **server 는 PR 셋이다.** I07 은 동의 화면 앞까지(찾기 정보·자체 등록·인가 요청), I11 은 동의 뒤(위임 생성·access 토큰·`/mcp` 수용), I14 는 refresh 토큰 교체와 재사용 감지다. 재사용 감지는 보안 판단이 따로 필요해 리뷰·되돌림 단위를 나눴다
- **I07 의 OAuth 설정은 I11·I14·I08 이 운영에 나간 뒤 켠다.** 켜기 전에는 401 이 지금과 같아 개인 토큰 연결이 그대로다. 먼저 켜면 개인 토큰이 만료된 Claude Code 가 401 안내를 보고 아직 없는 동의 화면으로 사용자를 데려간다
- **I12 의 안내는 그 설정을 켠 뒤 운영에 나간다.** 안내가 먼저 나가면 사용자가 아직 붙지 않는 방법을 따라 하게 된다
- **I13(CIMD)은 초안만 두고 발행하지 않는다.** 발행 조건은 아래 「착수 조건」이다

**2단계 보강은 I15·I16 → I17 → APP-933 순서다.** 2026-10-07 운영에서 OAuth 를 켰다(APP-932). 그다음 일인 OAuth 안내 켜기(APP-933)로 연결이 늘기 전에, ADMIN 이 통로를 보고 끊고 막을 수 있게 한다(PRD 「정한 것」 7).

- **server 는 PR 둘이다.** I15 는 허용 켜기·끄기다. 끄면 전부 회수하고 생성 두 길을 막는데, 끄기와 생성의 경합 판단이 따로 필요해 나눴다. I16 은 관리자 목록과 회수다. 둘 사이 코드 선행은 없어 나란히 해도 된다. 회수 사유 enum 을 둘 다 늘리므로 나중에 합치는 쪽이 충돌을 푼다
- **web 은 I17 하나다.** 관리 화면(허용·목록·회수)과 팀원 쪽(새 회수 사유 문구, 막힌 워크스페이스 표시)이 같은 계약 변경을 받는다
- **운영 반영은 server(I15·I16) → web(I17)이다.** 새 회수 사유는 관리 화면(I17)으로만 생기므로, server 가 먼저 나가도 web 이 모르는 사유를 보이는 기간은 사실상 없다
- **APP-933 은 I17 이 운영에 나간 뒤 한다.** APP-932 와 함께 2단계 운영 전환으로 초안 없이 만든 이슈다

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
| [`PRO-54-I07`](issues/PRO-54-I07-oauth-authorization-server.md) | heymoa-server | (2단계) 주소만 등록한 에이전트가 스스로 등록하고 사람을 로그인·동의 화면 앞까지 데려온다 | I02 | [APP-885](https://linear.app/minswon/issue/APP-885) |
| [`PRO-54-I11`](issues/PRO-54-I11-oauth-token-and-delegation.md) | heymoa-server | (2단계) 허락하면 위임이 하나 생기고 그 위임에 묶인 access 토큰으로 도구를 쓴다 | I07 | [APP-886](https://linear.app/minswon/issue/APP-886) |
| [`PRO-54-I14`](issues/PRO-54-I14-oauth-refresh-rotation.md) | heymoa-server | (2단계) 만료 뒤 다시 로그인하지 않고 이어 쓰고, 이미 교체된 refresh 토큰이 다시 쓰이면 연결이 끊긴다 | I11 | [APP-887](https://linear.app/minswon/issue/APP-887) |
| [`PRO-54-I08`](issues/PRO-54-I08-web-consent-screen.md) | heymoa-web | (2단계) 로그인 뒤 동의 화면에서 워크스페이스를 골라 허락·거절한다 | I06 · I11 | [APP-888](https://linear.app/minswon/issue/APP-888) |
| [`PRO-54-I12`](issues/PRO-54-I12-web-oauth-connection-guide.md) | heymoa-web | (2단계) 연결 목록에 OAuth 연결이 보이고 안내가 OAuth 기본으로 바뀐다 | I08 · I11 · I14 | [APP-889](https://linear.app/minswon/issue/APP-889) |
| [`PRO-54-I13`](issues/PRO-54-I13-oauth-cimd.md) | heymoa-server | (2단계 이후) 클라이언트 정보 문서(CIMD)로 등록 없이 붙는다 | I07 | 발행 보류 |
| [`PRO-54-I15`](issues/PRO-54-I15-workspace-agent-access-toggle.md) | heymoa-server | (2단계 보강) ADMIN 이 끄면 그 워크스페이스의 연결이 모두 끊기고, 꺼진 동안 새 연결이 막힌다 | 없음 | [APP-939](https://linear.app/minswon/issue/APP-939) |
| [`PRO-54-I16`](issues/PRO-54-I16-admin-connection-list-and-revoke.md) | heymoa-server | (2단계 보강) ADMIN 이 살아 있는 연결을 사용 내역 없이 보고 하나를 회수한다 | 없음 | [APP-940](https://linear.app/minswon/issue/APP-940) |
| [`PRO-54-I17`](issues/PRO-54-I17-web-admin-agent-controls.md) | heymoa-web | (2단계 보강) ADMIN 이 설정에서 허용·목록·회수를 쓰고, 팀원은 끊긴 이유와 막힌 워크스페이스를 본다 | I15 · I16 | [APP-941](https://linear.app/minswon/issue/APP-941) |

1단계 후속으로 초안 없이 바로 만든 이슈: APP-825(server, 사용 내역 조회) · APP-826 · APP-828(web, 사용 내역 · 지난 연결 접기).

2단계 운영 전환으로 초안 없이 만든 이슈: APP-932(server, 운영 OAuth 켜기와 에이전트별 확인, 2026-10-07 완료) · APP-933(web, 운영 OAuth 안내 켜기 — I17 뒤).

1단계 확장 후속으로 초안 없이 바로 만든 이슈(2026-10-03 운영에서 「가장 긴 회의」를 물었다가 드러남): APP-850(회의 목록의 녹음 길이·발화 수) · APP-851(전사 `fromMs`) · APP-852(요청 상한 1분 60 → 150) · APP-853(근거 발화 `atMs`, APP-851 다음) — 모두 server · APP-867(web, 사용 내역 8개씩 · 회의 도구 이름).

## 착수 조건

| 초안 | 먼저 닫아야 할 결정·실측 |
|---|---|
| I13 | 발행 조건 — 연결 대상 클라이언트 중 하나가 DCR 을 받지 않거나, 동의 화면의 에이전트 이름 사칭·쓰지 않는 등록 누적이 실제 문제가 될 때. 발행할 때 동의 화면에 `client_id` 도메인을 보이는 web 초안을 함께 만든다. 착수 때 AWS 에서 `claude.ai` 클라이언트 문서를 가져올 수 있는지 실측한다 |
| I09 | ~~한 응답 상한 값~~ 닫음(2026-10-03 운영 실측) — Claude Code 2.1.285 에서 300발화 쪽 셋(32,137·40,905·44,118자)이 모두 파일로 넘어가지 않고 그대로 들어왔다. 300 을 유지한다. 가장 큰 쪽은 25,000 토큰 한도 근처라 발화가 잘게 끊긴 회의에서는 넘을 수 있다 — 넘어도 잘리지 않고 파일로 저장된다 |

## 묶을 수 있는 것

같은 파일을 만지고 같은 시험으로 검증되는 초안은 Linear 이슈 하나로 묶어도 된다. 후보는 I03·I04(같은 도구 등록 자리, 같은 권한 판정 시험)다. 묶을지는 Linear 이슈를 만들 때 정한다. I09·I10 은 레포가 달라 묶지 않는다. I07·I11·I14 는 같은 레포지만 리뷰 단위가 커서 나눠 둔다.
