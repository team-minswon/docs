# Hermes PM 팀 사용법

세 팀원이 Slack 또는 repo의 Codex·Claude에서 Hermes `pm` 역할에 업무를 요청하는 최소 절차다. 공개 API, Adapter, VPN과 SSH tunnel은 만들지 않는다.

```text
사람 → #heymoa-pm → heymoa Orchestrator → pm 역할
코딩 Agent → SSH one-shot CLI → pm 역할
```

## 1. Slack에서 요청

`#heymoa-pm`에서는 `@Hermes` 없이 바로 요청한다.

```text
APP-95와 pm 문서를 기준으로 남은 도입 작업을 정리해줘.
문서와 Linear가 다르면 원본별 차이를 먼저 보여줘.
```

```text
오늘 회의록에서 담당자와 기한이 있는 항목만 Linear 이슈 후보로 만들어줘.
기존 이슈와 중복이면 새로 만들지 말고 연결 후보를 보여줘.
```

요청과 결과는 같은 Slack thread에서 이어간다. 다른 안건은 새 메시지로 시작한다.

## 2. 팀원 SSH 최초 설정

팀원마다 개인키를 하나씩 만든다.

```bash
ssh-keygen -t ed25519 -f ~/.ssh/heymoa_pm -C "이름@heymoa-pm"
```

- `~/.ssh/heymoa_pm.pub`만 서버 관리자에게 전달한다.
- 개인키 `~/.ssh/heymoa_pm`는 공유하거나 저장소에 올리지 않는다.
- 호스트, 포트와 사용자 이름은 팀 내부 비공개 경로로 전달한다.

공개키가 등록되면 접속과 Hermes 버전을 확인한다.

```bash
ssh -p SSH_PORT -i ~/.ssh/heymoa_pm SSH_USER@SSH_HOST \
  '/home/soma/.local/bin/hermes --version'
```

처음 접속할 때 표시되는 서버 지문은 기존 접속자에게 확인한다. 검증을 생략하는 옵션은 사용하지 않는다.

## 3. 코딩 Agent에서 PM 호출

Codex·Claude가 가진 terminal에서 SSH one-shot 명령을 실행한다.

```bash
ssh -T -p SSH_PORT -i PRIVATE_KEY_PATH SSH_USER@SSH_HOST \
  '/home/soma/.local/bin/hermes -p pm chat -Q --source tool -q "APP-95의 현재 상태와 연결된 PM 문서를 조회해줘. 변경은 하지 말고 출처를 함께 보여줘."'
```

| 표기 | 넣을 값 |
|---|---|
| `SSH_PORT` | 전달받은 원격 SSH 포트 |
| `PRIVATE_KEY_PATH` | 자신의 개인키 절대 경로 |
| `SSH_USER` | 전달받은 격리 계정 이름 |
| `SSH_HOST` | 전달받은 원격 호스트 |

`-Q`는 배너와 진행 표시를 줄이는 programmatic mode이고, `--source tool`은 코딩 Agent 호출을 일반 사용자 세션과 구분하며, `-q`는 한 번 요청하고 결과를 반환한다. 초기 운영에서는 팀원 간 세션 충돌을 피하기 위해 `--continue`를 쓰지 않고 요청마다 repo, Linear issue, 작업 범위와 기대 결과를 포함한다.

코딩 Agent에게는 다음처럼 지시하면 된다.

```text
SSH로 Hermes pm에게 APP-95와 현재 repo 문서를 비교해 달라고 요청해.
변경은 하지 말고 차이와 다음 작업만 받아와서 나에게 보여줘.
```

## 4. 요청에 포함할 것

긴 양식은 쓰지 않는다. 아래 네 가지 중 필요한 것만 한 문장에 넣는다.

- 대상: repo, 문서, Notion 페이지 또는 Linear issue
- 목적: 무엇을 판단하거나 만들지
- 변경 범위: 조회만, 초안, 직접 수정 중 하나
- 완료 형태: 요약, 링크, comment, issue 또는 문서

원본의 책임은 유지한다.

- Notion: 왜 하는지, 무엇을 하는지
- Linear: 누가, 언제 하는지
- `docs`: 서비스와 운영이 어떻게 연결되는지
- 각 repo: 실제 구현과 검증 결과
- Slack: 요청, Proposal, 승인과 결과

## 5. 실행 기준

- `pm`은 terminal, Linear, Notion, docs와 repo의 설치된 도구를 사용할 수 있다.
- 조회, 문서 작성·수정과 일반 이슈 정리는 직접 수행할 수 있다.
- 삭제, 권한 변경, push, merge와 배포는 실행하지 않고 Action과 영향을 `#heymoa-pm`에 Proposal로 남긴다.
- 고위험 작업은 팀 승인 후 `heymoa`가 실행한다.
- 같은 내용을 여러 원본에 복제하지 않고 링크로 연결한다.

## 6. `hermes mcp serve`의 용도

`hermes mcp serve`는 PM Agent 호출 API가 아니다. Codex·Claude가 Hermes에 연결된 Slack 대화를 읽거나 메시지를 보내고 승인 요청을 처리하는 메시지 브리지다. Linear·Notion·terminal 도구를 외부 Client에 직접 노출하지 않는다.

따라서 초기 도입에는 필요하지 않다. Slack 대화 조회를 코딩 Agent에 붙일 필요가 생길 때만 `heymoa` Profile의 stdio MCP를 SSH로 연결한다. PM 업무 호출은 Slack 또는 `hermes -p pm chat -Q --source tool -q`를 사용한다.

동작 근거: [Hermes CLI](https://hermes-agent.nousresearch.com/docs/reference/cli-commands), [Hermes MCP server](https://github.com/NousResearch/hermes-agent/blob/main/website/docs/user-guide/features/mcp.md#running-hermes-as-an-mcp-server)

## 7. 문제 해결

| 증상 | 확인할 것 |
|---|---|
| `Permission denied` | 사용자, 포트, 개인키 경로와 공개키 등록 여부 |
| `Host key verification failed` | 서버 지문을 기존 접속자에게 확인한 뒤 다시 접속 |
| `hermes` 실행 실패 | `/home/soma/.local/bin/hermes` 절대 경로인지 확인 |
| 응답 없이 승인 입력을 기다림 | 요청한 작업이 고위험인지 확인하고 Slack Proposal 경로로 전환 |
| 여러 요청의 문맥이 섞임 | `--continue`를 제거하고 대상과 범위를 one-shot 요청에 포함 |
| SSH 사용 후 인터넷 문제 | 명령에 `-L`, `-R`, `-D`, VPN 또는 Proxy 변경이 없는지 확인 |

오류를 공유할 때는 Client 이름, 발생 시각과 오류 문구만 남긴다. 개인키와 인증 Token은 공유하지 않는다.
