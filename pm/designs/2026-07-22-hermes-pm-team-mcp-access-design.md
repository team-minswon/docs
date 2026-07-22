# Hermes PM 3인 팀 MCP 접근 설계

- 날짜: 2026-07-22
- Linear: APP-95
- 결정: 기존 `pm` Profile을 SSH stdio MCP로 공유한다.

## 목표

세 팀원이 공개 HTTPS 터널 없이 기존 원격 SSH 계정과 포트로 Hermes PM을 Codex·Claude 등 MCP Client에서 사용한다. 새 Proxy, 웹 서비스와 상시 터널은 만들지 않는다.

## 구조

```text
팀원 MCP Client
  → 기존 SSH 호스트·포트
  → hermes -p pm mcp serve
  → terminal·Linear·Notion·docs·repo 전체 도구
  → 일반 작성·수정은 직접 실행
  → 고위험 작업은 #heymoa-pm Proposal → heymoa 실행
```

`hermes mcp serve`는 네트워크 포트를 열지 않는 stdio 서버다. MCP Client가 필요할 때 SSH 프로세스를 시작하고 종료하면 연결도 끝난다. 기존 HTTPS GUI와 OAuth callback 포트는 이 경로에 사용하지 않는다.

## SSH 접근

- Unix 계정은 기존 격리 계정을 공유한다.
- 세 팀원은 서로 다른 SSH 키를 사용한다.
- 각 공개키는 `authorized_keys`의 강제 명령으로 `hermes -p pm mcp serve`만 실행한다.
- 해당 키의 PTY, port forwarding, agent forwarding과 X11 forwarding을 차단한다.
- 팀원 한 명을 제외할 때는 그 공개키 한 줄만 제거한다.
- 개인키는 서버·Slack·Notion·Linear와 저장소에 보관하지 않는다.

## Hermes 권한 경계

- 새 Profile을 만들지 않고 현재 `pm` Profile과 Linear·Notion 연결을 재사용한다.
- `pm`에 terminal, Linear, Notion, repo와 설치된 MCP 도구 전체를 제공한다.
- 별도 tool allowlist·denylist와 read-only Profile을 추가하지 않는다.
- Agent가 실행할 수 있는 상한은 공유 Unix 계정과 각 외부 Connector가 가진 실제 권한이다.
- 조회·작성·수정·Git 작업은 기존 도구로 직접 수행할 수 있다.
- 삭제, 권한 변경, push, merge와 배포처럼 되돌리기 어렵거나 외부 영향이 큰 작업은 Action·Proposal ID와 Slack 승인을 유지한다.
- `pm`은 Slack 자격증명이 없으므로 고위험 Proposal을 MCP 호출자에게 반환하고, 호출자가 `#heymoa-pm`에서 승인하면 `heymoa`가 실행한다.

SSH 강제 명령은 일반 원격 셸만 차단한다. MCP로 시작된 Hermes의 terminal 도구와 Connector 권한은 축소하지 않는다. 세 팀원이 신뢰된 운영자라는 현재 조건이 바뀔 때만 Profile 또는 tool 권한을 분리한다.

## 팀원 설정

각 MCP Client는 다음 실행 정보만 가진다.

```json
{
  "command": "ssh",
  "args": [
    "-T",
    "-p", "SSH_PORT",
    "-i", "PRIVATE_KEY_PATH",
    "SSH_USER@SSH_HOST"
  ]
}
```

`SSH_PORT`, `PRIVATE_KEY_PATH`, `SSH_USER`, `SSH_HOST`는 각 팀원이 자신의 접속 정보로 바꾸는 표기다.

강제 명령이 서버 공개키 항목에 있으므로 Client 설정에 Hermes 경로를 반복하지 않는다. 호스트, 포트, 사용자와 개인키 경로는 팀원 로컬 설정에만 둔다.

## 실패 처리

- SSH 접속 실패는 해당 MCP 연결 실패로만 표시하고 시스템 Proxy나 기본 route를 바꾸지 않는다.
- 원격 Hermes 명령을 시작하지 못하면 외부 데이터를 변경하지 않고 MCP 연결 오류를 반환한다.
- 고위험 작업의 승인 요청과 실행 결과는 `#heymoa-pm`에 남긴다.
- 팀원별 키를 사용하므로 한 키의 폐기나 교체가 다른 팀원 연결에 영향을 주지 않는다.

## 검증

1. 세 공개키가 각각 MCP handshake에 성공한다.
2. 각 팀원이 APP-95와 관련 문서를 조회할 수 있다.
3. SSH 셸, PTY와 port forwarding이 차단된다.
4. 일반 인터넷과 기존 Slack Gateway가 영향을 받지 않는다.
5. `pm`에서 terminal과 Linear·Notion write tool을 사용할 수 있다.
6. 고위험 작업은 Proposal에서 멈추고 승인 후 결과 링크를 남긴다.

## 제외

- HTTPS MCP Proxy와 public API
- Tailscale, VPN과 상시 SSH tunnel
- 새 Adapter, runner와 상태 DB
- 별도 `team-pm` Profile
- 팀원 공용 개인키
