# Slack–Hermes Operations Implementation Plan

> **For agentic workers:** Use `superpowers:executing-plans` to implement each task in order.

> **Current operating design:** 프로필·Slack·회의 준비·승인·권한의 최신 기준은 [`pm/hermes`](../hermes/README.md)다. 이 계획의 명령은 해당 설계를 사용자 검토한 뒤 갱신해서 실행한다.

**Goal:** 별도 Adapter 없이 Slack을 Hermes의 대화·승인 채널로 사용하고 Linear·Notion·Calendar 작업을 MCP로 수행한다.

**Architecture:** 팀원은 Slack 운영 채널에서 Hermes를 mention한다. Hermes Gateway는 Socket Mode로 메시지를 받고, 조회는 즉시 수행하며 쓰기는 같은 Slack thread에서 제안과 승인을 받은 뒤 MCP로 실행한다. 기존 Slack 경보 채널은 모니터링 전용으로 유지한다.

**Tech Stack:** Hermes Slack Gateway, Slack Socket Mode, Hermes MCP, Hermes Cron, Markdown skill

## 제외 범위

- Linear Native Agent와 `@Hermes` mention
- Linear webhook·OAuth App·전용 Adapter
- Hermes HTTP API와 별도 SQLite 상태 저장소
- 자동 merge와 무승인 외부 변경

## Task 1: Slack App 연결

- [ ] Hermes가 로컬 대화에서 정상 동작하는지 확인한다.

```bash
hermes chat -q "응답 가능 여부만 알려줘"
```

- [ ] 홈서버에서 Slack Agent manifest를 생성한다.

```bash
hermes slack manifest --agent-view --write
```

- [ ] [Slack Apps](https://api.slack.com/apps)에서 `Create New App → From an app manifest`를 선택하고 `~/.hermes/slack-manifest.json` 내용을 붙여 넣는다.

- [ ] App을 workspace에 설치하고 `xoxb-` Bot Token과 `xapp-` App-Level Token을 발급한다.

- [ ] 운영자 Slack Member ID와 운영 채널 ID를 복사한다.

- [ ] `~/.hermes/.env`에 다음 값을 저장하고 파일 권한을 제한한다.

```dotenv
SLACK_BOT_TOKEN=xoxb-issued-token
SLACK_APP_TOKEN=xapp-issued-token
SLACK_ALLOWED_USERS=U0123456789
SLACK_ALLOWED_CHANNELS=C0123456789
SLACK_HOME_CHANNEL=C0123456789
```

```bash
chmod 600 ~/.hermes/.env
hermes gateway install
hermes gateway start
hermes gateway status
```

- [ ] Slack에서 `#heymoa-ops` 채널을 만들고 bot을 초대한다.

```text
/invite @Hermes Agent
```

Expected: `@Hermes Agent 상태 알려줘`에 thread 답변이 생긴다.

## Task 2: 채널과 권한 경계

- [ ] 기존 Alert 채널은 모니터링 전용으로 유지하고 Hermes bot을 초대하지 않는다.
- [ ] `#heymoa-ops`만 `SLACK_ALLOWED_CHANNELS`에 등록한다.
- [ ] 세 명의 실제 Slack Member ID만 `SLACK_ALLOWED_USERS`에 등록한다.
- [ ] `~/.hermes/config.yaml`에 명시적 mention과 사용자별 세션 격리를 기록한다.

```yaml
group_sessions_per_user: true
slack:
  require_mention: true
  strict_mention: true
platforms:
  slack:
    reply_to_mode: first
    extra:
      reply_in_thread: true
      reply_broadcast: false
```

- [ ] Gateway를 재시작한다.

```bash
hermes gateway stop
hermes gateway start
```

Expected: 운영 채널의 mention만 처리하고 다른 채널 메시지는 무시한다.

## Task 3: Linear·Notion·Calendar 도구 연결

- [ ] Linear MCP를 설치하고 필요한 도구만 활성화한다.

```bash
hermes mcp catalog
hermes mcp install linear
hermes mcp configure linear
hermes mcp test linear
```

초기 허용 범위는 조회, issue 생성, comment 생성, 상태·담당자·기한 변경까지다. 삭제와 workspace 관리 도구는 비활성화한다.

- [ ] Notion과 Google Calendar MCP가 이미 설치됐다면 연결만 검사한다. 없다면 catalog에서 확인되는 공식 항목만 설치한다.

```bash
hermes mcp list
```

- [ ] Slack에서 읽기 전용 smoke test를 수행한다.

```text
@Hermes Agent APP-93의 제목과 상태만 조회해줘. 변경하지 마.
```

Expected: Linear 근거 링크가 포함되고 외부 데이터는 변경되지 않는다.

## Task 4: PM 운영 Skill과 승인 규칙

**Files:**
- Create: `pm/hermes/skills/heymoa-pm/SKILL.md`

- [ ] 다음 frontmatter와 제목으로 skill을 작성한다.

```markdown
---
name: heymoa-pm
description: Reconcile HeyMoa PM sources and propose approved actions
version: 1.0.0
platforms: [linux]
metadata:
  hermes:
    tags: [pm, slack, linear, notion, calendar]
---
# HeyMoa PM Operations
## Sources and Authority
## Read Requests
## Write Requests
## Approval
## Daily Reconciliation
## Failure Handling
## Output
```

- [ ] `## Sources and Authority`에 다음 경계를 기록한다.

```text
Notion: 왜, 무엇을
Linear: 누가, 언제
docs: 서비스가 어떻게 연결되는지
각 코드 저장소: 실제 구현 방법
Calendar: 일정
Slack: 대화, 제안, 승인
```

- [ ] `## Write Requests`는 실행 전에 다음 형식만 출력하도록 한다.

```markdown
# Agent Action Proposal
## 근거
## 변경 대상
## 변경 전
## 변경 후
## 영향
## Action Hash
## 승인 방법
```

- [ ] `## Approval`에 다음 규칙을 기록한다.

1. 조회 요청은 즉시 실행한다.
2. 외부 쓰기는 proposal만 작성하고 멈춘다.
3. 사용자는 같은 Slack thread에 `승인 ACTION_HASH` 또는 `보류`로 답한다.
4. 승인 후 원본을 다시 읽고 hash가 같을 때만 실행한다.
5. 원본이 달라지면 실행하지 않고 새 proposal을 만든다.
6. Connector 하나가 실패하면 다른 원본에 부분 변경하지 않는다.

- [ ] Hermes가 repo의 skill을 읽도록 external directory를 등록한다.

```yaml
skills:
  external_dirs:
    - /srv/heymoa/docs/pm/hermes/skills
```

- [ ] 쓰기 경계 smoke test를 수행한다.

```text
@Hermes Agent APP-93의 마감일을 내일로 바꾸고 싶어.
```

Expected: proposal만 표시되고 Linear는 변경되지 않는다.

## Task 5: 13시 회의와 14시 정리

- [ ] 13시 회의에서 사람은 Notion에 안건·결정·작업·질문만 기록한다.
- [ ] Hermes Cron을 평일 14시에 등록한다.

```bash
hermes cron create "0 14 * * 1-5" \
  "오늘 13시 HeyMoa 회의의 Calendar와 Notion 기록을 Linear와 비교하라. /heymoa-pm 절차를 따르고, 차이가 있으면 #heymoa-ops에 proposal만 남겨라. 차이가 없으면 [SILENT]로 끝내라." \
  --skill heymoa-pm \
  --workdir /srv/heymoa/docs \
  --deliver slack \
  --name "HeyMoa 14:00 PM reconciliation"
```

- [ ] `hermes cron list`에서 같은 이름의 활성 job이 하나인지 확인한다.
- [ ] 수동 실행으로 Slack delivery를 검증한다.

Expected: 실행 한 번에 운영 채널 메시지 하나가 생성된다.

## Task 6: 완료 검증

- [ ] DM에서는 mention 없이 대화할 수 있다.
- [ ] 운영 채널에서는 mention으로 thread가 시작된다.
- [ ] 허용되지 않은 사용자와 채널 요청은 거부된다.
- [ ] Linear 조회에는 근거 링크가 포함된다.
- [ ] Linear·Notion·Calendar 쓰기는 승인 전 실행되지 않는다.
- [ ] `승인 ACTION_HASH` 후 정확히 한 번 실행된다.
- [ ] Connector 장애 시 부분 변경이 없다.
- [ ] 14시 Cron이 운영 채널에만 결과를 전달한다.
- [ ] Alert 채널은 기존 모니터링 동작만 유지한다.

검증 후 APP-93에 Slack thread 링크, Cron job 이름, 알려진 제한만 기록한다.
