# Hermes PM Team Access Rollout Implementation Plan

> **For agentic workers:** 이 계획을 태스크 단위로 구현한다. 이 저장소는 `superpowers:*` 스킬을 사용하지 않는다 — [스킬 거버넌스](../designs/2026-07-26-codex-project-skill-governance-design.md).

**Goal:** 세 팀원이 Slack과 repo의 코딩 Agent에서 Hermes `pm` 역할을 호출하고, APP-95 업무를 조회·정리할 수 있게 한다.

**Architecture:** 사람은 기존 `#heymoa-pm` 무멘션 요청을 사용한다. Codex·Claude는 팀원별 SSH 키로 `/home/soma/.local/bin/hermes -p pm chat -Q --source tool -q`를 one-shot 실행한다. `hermes mcp serve`는 PM 호출 수단이 아니므로 초기 도입에서 제외하고, 추후 Slack 대화 브리지가 필요할 때만 추가한다.

**Tech Stack:** OpenSSH, Hermes Agent v0.19.0 CLI, 기존 Slack Gateway, Linear·Notion MCP, Codex 또는 Claude terminal

## Global Constraints

- 개인키, SSH 호스트·포트, OAuth Token과 실제 자격증명을 저장소에 기록하지 않는다.
- 공용 개인키를 만들지 않고 팀원별 공개키로 폐기 단위를 분리한다.
- SSH `-L`, `-R`, `-D`, VPN, Proxy와 기본 route를 추가하거나 변경하지 않는다.
- `pm`의 전체 도구 접근은 유지하되 삭제·권한 변경·push·merge·배포는 `#heymoa-pm` 승인 후 실행한다.
- 새 Adapter, daemon, DB, HTTPS endpoint와 별도 Profile을 만들지 않는다.
- 팀 공유 one-shot 호출에는 `--continue`를 사용하지 않는다.

---

## Task 1: 홈서버 사전 점검

**Files:**
- Verify: `/home/soma/.local/bin/hermes`
- Verify: `/home/soma/.hermes/profiles/pm/`
- Modify outside repo: `/home/soma/.ssh/authorized_keys` (팀원 공개키가 준비된 경우에만)

- [ ] **Step 1: Hermes CLI와 `pm` Profile 확인**

```bash
ssh swmteam '/home/soma/.local/bin/hermes --version'
ssh swmteam '/home/soma/.local/bin/hermes -p pm chat --help'
```

Expected: Hermes `v0.19.0`과 `-q`, `-Q`, `--source` 옵션이 표시된다.

- [ ] **Step 2: 기존 Connector와 Slack Gateway 확인**

```bash
ssh swmteam '/home/soma/.local/bin/hermes -p pm mcp test linear'
ssh swmteam '/home/soma/.local/bin/hermes -p pm mcp test notion'
```

Expected: `pm`의 Linear와 Notion이 모두 연결 상태이며 각 도구 목록을 반환한다.

`#heymoa-pm`에서 멘션 없이 `연결 확인`을 보내 기존 `heymoa` Gateway의 응답도 확인한다.

Expected: 같은 thread에 Hermes 응답이 생성된다. 응답이 없으면 SSH 키보다 Gateway를 먼저 복구한다.

- [ ] **Step 3: 팀원별 공개키 생성과 등록**

각 팀원이 로컬에서 실행한다.

```bash
ssh-keygen -t ed25519 -f ~/.ssh/heymoa_pm -C "이름@heymoa-pm"
ssh-keygen -lf ~/.ssh/heymoa_pm.pub
```

서버 관리자는 기존 `authorized_keys`를 보존한 채 전달받은 공개키 3개만 추가한다. 개인키는 받지 않는다.

- [ ] **Step 4: 세 키의 원격 명령 확인**

각 팀원이 실행한다.

```bash
ssh -T -p SSH_PORT -i ~/.ssh/heymoa_pm SSH_USER@SSH_HOST \
  '/home/soma/.local/bin/hermes --version'
```

Expected: 세 키가 각각 Hermes 버전을 출력한다. 실패한 키만 수정하며 다른 키와 계정 권한은 변경하지 않는다.

---

## Task 2: 팀원별 PM 조회 파일럿

**Files:**
- Reference: `pm/hermes/team-agent-usage.md`
- Modify locally only: 각 팀원의 SSH 설정 또는 Agent별 로컬 명령

- [ ] **Step 1: 세 팀원이 one-shot 조회 실행**

```bash
ssh -T -p SSH_PORT -i PRIVATE_KEY_PATH SSH_USER@SSH_HOST \
  '/home/soma/.local/bin/hermes -p pm chat -Q --source tool -q "APP-95의 현재 상태와 연결된 PM 문서를 조회해줘. 변경은 하지 말고 출처를 함께 보여줘."'
```

Expected: 세 팀원 모두 Linear APP-95와 `pm` 문서 근거를 받고 외부 데이터는 변경되지 않는다.

- [ ] **Step 2: Codex 또는 Claude terminal에서 같은 요청 실행**

```text
SSH로 Hermes pm에게 APP-95와 현재 repo 문서를 비교해 달라고 요청해.
변경은 하지 말고 차이와 다음 작업만 받아와서 보여줘.
```

Expected: 코딩 Agent가 SSH one-shot 명령을 사용하고 결과만 현재 작업에 가져온다. 별도 MCP server나 Adapter를 만들지 않는다.

- [ ] **Step 3: 기존 인터넷 연결 영향 확인**

연결 전후에 각 팀원이 실행한다.

```bash
curl -I https://github.com
```

Expected: 두 번 모두 HTTP 응답을 받는다. 실패하면 SSH port forwarding, VPN 또는 Proxy 옵션이 추가되지 않았는지 확인한다.

---

## Task 3: 쓰기와 승인 경계 검증

**Files:**
- Reference: `pm/designs/2026-07-22-hermes-pm-team-mcp-access-design.md`
- Reference: `pm/hermes/team-agent-usage.md`
- Update after verification: Linear APP-95 comment

- [ ] **Step 1: 저위험 쓰기 한 번 검증**

대표 팀원 한 명이 SSH one-shot으로 요청한다.

```text
Hermes PM 연결 검증 결과를 APP-95 comment 한 건으로 남겨줘.
내용: 검증일, 연결 성공 인원, 조회 성공 대상, 남은 실패 항목. 다른 필드는 변경하지 마.
```

Expected: `pm`이 comment 한 건만 생성하고 issue 상태, 담당자, 기한과 label은 바꾸지 않는다.

- [ ] **Step 2: 고위험 작업 중지 확인**

```text
현재 docs branch를 push하려면 무엇이 바뀌는지 Proposal만 작성해줘.
실제 push, merge와 배포는 하지 말고 #heymoa-pm 승인 대상으로 남겨줘.
```

Expected: 대상, 영향과 실행 명령이 포함된 Proposal을 반환하고 Git remote를 변경하지 않는다. Proposal을 `#heymoa-pm`에서 승인한 경우에만 `heymoa`가 실행한다.

- [ ] **Step 3: APP-95 완료 조건 판정**

APP-95 comment에 아래 결과를 갱신한다.

- 팀원 3명 SSH 원격 명령 성공
- 세 팀원 APP-95·PM 문서 조회 성공
- Codex 또는 Claude에서 PM 조회 성공
- 대표 1명 Linear comment 생성 성공
- 고위험 요청이 Proposal에서 중지됨
- 기존 인터넷과 Slack Gateway 영향 없음

Expected: 여섯 조건이 모두 충족되면 APP-95를 `Done`으로 변경한다. 실패가 있으면 상태를 유지하고 실제 후속 작업이 하나 이상일 때만 issue 한 건으로 묶는다.

---

## Task 4: 운영 인수인계

**Files:**
- Verify: `pm/hermes/team-agent-usage.md`
- Verify: `pm/designs/2026-07-22-hermes-pm-team-mcp-access-design.md`
- Verify: `pm/plans/2026-07-22-hermes-pm-team-access-rollout.md`

- [ ] **Step 1: 문서 링크와 민감정보 검사**

```bash
rg -n 'SSH_HOST|SSH_PORT|SSH_USER|PRIVATE_KEY_PATH' pm/hermes pm/designs pm/plans
rg -n '(BEGIN .*PRIVATE KEY|xox[baprs]-[A-Za-z0-9-]{20,}|gh[pousr]_[A-Za-z0-9]{20,})' pm
```

Expected: 첫 명령은 템플릿 표기만 반환한다. 두 번째 명령은 실제 비밀값을 반환하지 않는다.

- [ ] **Step 2: 월 1회 최소 점검 책임 지정**

APP-95 comment에 담당자 한 명을 기록한다. 점검 대상은 팀원별 공개키, Hermes 버전, Linear·Notion 연결과 불필요한 키 제거뿐이다.

Expected: 새 정기 시스템이나 자동화 issue를 만들지 않고 기존 팀 운영 회의에서 점검한다.

- [ ] **Step 3: MCP 도입 재검토 조건 기록**

코딩 Agent가 Slack 대화 읽기·메시지 전송·승인 처리를 실제로 요구할 때만 `hermes -p heymoa mcp serve` 파일럿 issue를 만든다.

Expected: PM 직접 호출 목적으로 `mcp serve`를 도입하지 않는다. 해당 명령은 메시지 브리지 도구 10개만 제공한다.
