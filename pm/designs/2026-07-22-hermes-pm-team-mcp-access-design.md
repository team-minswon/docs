# Hermes PM 3인 팀 접근 설계

- 날짜: 2026-07-22
- Linear: APP-95
- 결정: PM 호출은 Slack과 SSH CLI를 사용하고, Hermes MCP server는 메시지 브리지가 필요할 때만 도입한다.

## 목표

세 팀원이 공개 HTTPS 터널 없이 Hermes PM을 사람과 코딩 Agent 양쪽에서 사용한다. 새 Proxy, 웹 서비스와 상시 tunnel은 만들지 않는다.

## 구조

```text
사람
  → #heymoa-pm
  → heymoa Orchestrator → pm 역할

Codex·Claude
  → 팀원별 SSH 키
  → hermes -p pm chat -Q --source tool -q
  → pm 역할
  → terminal·Linear·Notion·docs·repo 도구

일반 작업 → pm이 직접 처리
고위험 작업 → #heymoa-pm Proposal → 승인 → heymoa 실행
```

## 왜 MCP가 기본 경로가 아닌가

`hermes mcp serve`가 외부 Client에 제공하는 것은 Hermes Agent 호출 도구가 아니라 메시지·대화·승인 브리지 도구 10개다. Slack 대화를 읽고 메시지를 보내는 데는 쓸 수 있지만 Linear·Notion·terminal 도구를 외부에 직접 노출하거나 `pm` Agent를 실행하지 않는다.

따라서 초기 도입에서는 PM을 실제 실행하는 one-shot CLI를 SSH로 호출한다. `--source tool`로 코딩 Agent 호출을 사용자 세션과 구분한다. 추후 코딩 Agent가 Slack 대화 조회·알림·승인 처리를 해야 할 때만 `heymoa` Profile의 `mcp serve`를 추가한다. 별도 Adapter를 만들지 않는 조건에서 기능 경계를 가장 단순하고 정확하게 유지하는 방식이다.

## SSH 접근

- Unix 계정은 기존 비관리자 격리 계정을 공유한다.
- 세 팀원은 서로 다른 SSH 키를 사용한다.
- 기존 SSH 셸과 계정 권한을 그대로 유지한다.
- 팀원 한 명을 제외할 때는 그 공개키 한 줄만 제거한다.
- 개인키는 서버·Slack·Notion·Linear와 저장소에 보관하지 않는다.
- port forwarding, VPN, Proxy와 기본 route를 변경하지 않는다.

## Hermes 권한 경계

- 새 Profile을 만들지 않고 현재 `pm` Profile과 Linear·Notion 연결을 재사용한다.
- `pm`에 terminal, Linear, Notion, repo와 설치된 MCP 도구 전체를 제공한다.
- 별도 tool allowlist·denylist와 read-only Profile을 추가하지 않는다.
- Agent가 실행할 수 있는 상한은 공유 Unix 계정과 각 Connector의 실제 권한이다.
- 조회·작성·수정과 일반 Git 작업은 `pm`이 직접 수행할 수 있다.
- 삭제, 권한 변경, push, merge와 배포는 Action·영향과 Proposal을 남기고 `#heymoa-pm` 승인 후 `heymoa`가 실행한다.

세 팀원이 신뢰된 운영자이고 공유 계정이 격리 계정이라는 현재 조건을 전제로 한다. 이 조건이 바뀔 때만 Unix 계정, Profile 또는 tool 권한을 분리한다.

## 세션 기준

- 초기 팀 공유 호출은 `hermes -p pm chat -Q --source tool -q` one-shot만 사용한다.
- `--continue`는 팀원의 최근 세션이 섞일 수 있으므로 사용하지 않는다.
- 요청마다 repo, Linear issue, 조회·변경 범위와 기대 결과를 짧게 포함한다.
- 지속 세션이 실제로 필요해지면 팀원별 `--resume <session_id>` 관리 방식을 별도 검토한다.

## 실패 처리

- SSH 접속 실패는 해당 팀원의 호출 실패로만 처리하고 네트워크 설정은 변경하지 않는다.
- Linear·Notion 연결 실패 시 외부 데이터를 변경하지 않고 Connector 재인증 대상으로 반환한다.
- CLI가 고위험 승인 입력을 기다리면 실행을 중단하고 `#heymoa-pm` Proposal로 전환한다.
- 팀원별 키를 사용하므로 한 키의 폐기나 교체가 다른 팀원 연결에 영향을 주지 않는다.

## 검증

1. 세 공개키가 각각 원격 Hermes 버전 확인에 성공한다.
2. 세 팀원이 APP-95와 관련 문서를 one-shot으로 조회한다.
3. Codex 또는 Claude terminal에서 같은 조회를 실행한다.
4. 대표 한 명이 Linear comment 한 건을 생성한다.
5. 고위험 작업은 Proposal에서 멈추고 승인 후에만 실행된다.
6. 일반 인터넷과 기존 Slack Gateway가 영향을 받지 않는다.

## 제외

- HTTPS MCP Proxy와 public API
- Tailscale, VPN과 상시 SSH tunnel
- 새 Adapter, runner와 상태 DB
- 별도 `team-pm` Profile
- 팀원 공용 개인키
- PM 직접 호출 용도의 `hermes mcp serve`

## 향후 MCP 도입 조건

다음 중 하나가 실제 요구가 될 때만 `hermes -p heymoa mcp serve`를 파일럿한다.

- 코딩 Agent가 Slack 대화 목록과 기록을 읽어야 한다.
- 코딩 Agent가 Hermes를 통해 Slack 메시지를 보내야 한다.
- 코딩 Agent가 열린 승인 요청을 조회·응답해야 한다.

이때도 MCP는 메시지 브리지이고 PM 호출은 아니라는 경계를 유지한다.
