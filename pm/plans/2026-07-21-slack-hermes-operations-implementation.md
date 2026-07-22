# Hermes PM Profiles and Slack Operations Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Slack `#heymoa-pm`의 HeyMoa가 PM·Repo·Reviewer Profile을 위임하고, 요청 시 Alert 채널을 읽어 승인 가능한 작업으로 정리한다.

**Architecture:** Slack Gateway와 외부 쓰기는 `heymoa` Profile 하나만 소유한다. `pm`, `repo`, `reviewer`는 Hermes Kanban worker로 실행하며 결과는 HeyMoa가 역할별 관찰 채널에 중계한다. Alert는 상시 실행하지 않고 기존 Slack Bot Token으로 허용 채널의 최근 메시지만 읽는다.

**Tech Stack:** Hermes Agent v0.19.0, Hermes Profiles/Kanban, Slack Socket Mode/Web API, Python 3 standard library

## Global Constraints

- `#heymoa-pm`만 mention 없는 요청과 승인에 사용한다.
- Worker Profile은 Slack Gateway를 실행하지 않는다.
- Alert 메시지마다 Agent를 실행하지 않는다.
- Notion·Linear 쓰기는 Action ID와 Proposal ID 승인 후 `heymoa`만 실행한다.
- Cron, 별도 Adapter, 새 서비스, 상태 DB와 새 dependency를 추가하지 않는다.
- Slack token, raw payload와 내부 사고과정은 출력하지 않는다.

---

### Task 1: Canonical Skill과 Alert Reader

**Files:**
- Modify: `pm/hermes/skills/heymoa-pm/SKILL.md`
- Create: `pm/hermes/skills/heymoa-pm/scripts/slack_alerts.py`
- Create: `pm/hermes/skills/heymoa-pm/scripts/delegate_alerts.py`

**Interfaces:**
- Consumes: `SLACK_BOT_TOKEN`, 고정된 Alert 채널 ID 3개
- Produces: `channel`, `timestamp`, `severity`, `summary`, `url`만 포함한 JSON

- [x] **Step 1: Alert reader self-test가 아직 없음을 확인한다**

Run: `python3 pm/hermes/skills/heymoa-pm/scripts/slack_alerts.py --self-test`

Expected: file-not-found로 실패한다.

- [x] **Step 2: 표준 라이브러리 Alert reader를 작성한다**

Create the file with:

```python
#!/usr/bin/env python3
import argparse
import json
import os
import re
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

CHANNELS = {
    "server-alert": "C0BK32ZR3UH",
    "ai-alert": "C0BJKQ587EK",
    "web-alert": "C0BK330MAUR",
}


def severity(text: str) -> str:
    upper = text.upper()
    for level, words in (
        ("CRITICAL", ("CRITICAL", "SEV1", "P1")),
        ("ERROR", ("ERROR", "FAILED", "FAILURE", "DOWN", "FATAL")),
        ("WARNING", ("WARNING", "WARN", "DEGRADED")),
    ):
        if any(re.search(rf"\b{re.escape(word)}\b", upper) for word in words):
            return level
    return "INFO"


def redact(text: str) -> str:
    text = re.sub(r"xox[baprs]-[A-Za-z0-9-]+", "[REDACTED]", text)
    return re.sub(
        r"(?i)\b(token|password|secret|api[_-]?key)\s*[:=]\s*\S+",
        r"\1=[REDACTED]",
        text,
    )


def load_token(env_file: str) -> str:
    if token := os.environ.get("SLACK_BOT_TOKEN"):
        return token
    for line in Path(env_file).read_text().splitlines():
        if line.startswith("SLACK_BOT_TOKEN="):
            return line.partition("=")[2].strip().strip("\"'")
    raise SystemExit("SLACK_BOT_TOKEN is not configured")


def slack(token: str, method: str, params: dict) -> dict:
    url = f"https://slack.com/api/{method}?{urllib.parse.urlencode(params)}"
    request = urllib.request.Request(url, headers={"Authorization": f"Bearer {token}"})
    with urllib.request.urlopen(request, timeout=15) as response:
        payload = json.load(response)
    if not payload.get("ok"):
        raise RuntimeError(payload.get("error", "Slack API error"))
    return payload


def message_url(channel_id: str, timestamp: str) -> str:
    return f"https://slack.com/archives/{channel_id}/p{timestamp.replace('.', '')}"


def collect(token: str, hours: int, limit: int) -> dict:
    now = datetime.now(timezone.utc)
    result = {"generated_at": now.isoformat(), "hours": hours, "channels": []}
    oldest = now.timestamp() - hours * 3600
    for name, channel_id in CHANNELS.items():
        channel = {"channel": name, "channel_id": channel_id, "messages": []}
        try:
            payload = slack(
                token,
                "conversations.history",
                {"channel": channel_id, "oldest": oldest, "limit": limit},
            )
            for item in reversed(payload.get("messages", [])):
                timestamp = item["ts"]
                summary = " ".join(redact(item.get("text", "")).split())[:500]
                channel["messages"].append(
                    {
                        "timestamp": datetime.fromtimestamp(
                            float(timestamp), timezone.utc
                        ).isoformat(),
                        "severity": severity(summary),
                        "summary": summary,
                        "url": message_url(channel_id, timestamp),
                    }
                )
        except Exception as error:
            channel["error"] = str(error)
        result["channels"].append(channel)
    return result


def self_test() -> None:
    assert severity("SEV1 database down") == "CRITICAL"
    assert severity("worker failed") == "ERROR"
    assert severity("latency degraded") == "WARNING"
    assert severity("deploy complete") == "INFO"
    assert redact("token=xoxb-secret") == "token=[REDACTED]"
    assert message_url("C1", "123.456") == "https://slack.com/archives/C1/p123456"
    print("ok")


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--hours", type=int, default=24, choices=range(1, 169))
    parser.add_argument("--limit", type=int, default=50, choices=range(1, 101))
    parser.add_argument(
        "--env-file",
        default=str(Path.home() / ".hermes" / ".env"),
    )
    parser.add_argument("--self-test", action="store_true")
    args = parser.parse_args()
    if args.self_test:
        self_test()
        return
    print(json.dumps(collect(load_token(args.env_file), args.hours, args.limit), ensure_ascii=False))


if __name__ == "__main__":
    main()
```

API 오류는 채널별 `error`로 남기고 다른 채널 조회를 계속한다.

- [x] **Step 3: PM Skill에 Profile 라우팅과 Alert 규칙을 추가한다**

다음 규칙을 추가한다.

```markdown
## Profiles

- `heymoa`: classify requests, handle approvals, and perform approved writes.
- `pm`: compare Notion, Linear, and normalized Slack alerts; return proposals only.
- `repo`: update clean default branches with `git pull --ff-only` and report changes.
- `reviewer`: inspect GitHub PR, commit, diff, and verification evidence; never submit reviews.

Use an explicitly assigned Kanban task for multi-source analysis. Keep one-link reads in `heymoa`.

## Alert Brief

Run `python3 scripts/slack_alerts.py --env-file /home/soma/.hermes/profiles/heymoa/.env` only when a PM request or meeting brief asks for alerts. Never run once per incoming alert. Pass normalized JSON to `pm`, classify items as new, repeated, resolved, or action-needed, and search Linear before proposing a new issue.
```

- [x] **Step 4: 로컬 검증을 실행한다**

Run:

```bash
python3 pm/hermes/skills/heymoa-pm/scripts/slack_alerts.py --self-test
rtk rg -n '## Profiles|## Alert Brief|C0BK32ZR3UH|C0BJKQ587EK|C0BK330MAUR' pm/hermes/skills/heymoa-pm
rtk git diff --check -- pm
```

Expected: self-test `ok`, 모든 ID와 섹션이 검색되고 diff check가 성공한다.

### Task 2: Profiles, Kanban과 Slack Gateway

**Files:**
- Deploy: `/home/soma/.hermes/profiles/heymoa/skills/heymoa-pm/`
- Create through CLI: profiles `heymoa`, `pm`, `repo`, `reviewer`
- Create through CLI: board `heymoa-ops`

**Interfaces:**
- Consumes: Task 1 canonical Skill, 기존 `default` Profile 연결 정보
- Produces: `heymoa` 단일 Gateway와 역할별 Kanban workers

- [x] **Step 1: Profile을 기존 연결에서 복제하고 역할 설명을 고정한다**

Run:

```bash
hermes profile create heymoa --clone-from default --clone --description "Slack gateway and HeyMoa orchestrator. Routes work, owns approvals, and performs approved Notion and Linear writes."
hermes profile create pm --clone-from default --clone --description "PM analyst. Compares Notion, Linear, and normalized Slack alerts; returns evidence and proposals without external writes."
hermes profile create repo --clone-from default --clone --description "Repository analyst. Pulls only clean default branches with fast-forward-only and reports source and docs changes without commits or pushes."
hermes profile create reviewer --clone-from default --clone --description "Read-only reviewer. Inspects GitHub PRs, commits, diffs, and verification evidence without submitting reviews or merging."
```

Expected: `hermes profile list`에 네 Profile이 보이고 Gateway는 아직 `default`만 실행 중이다.

- [x] **Step 2: Worker의 Slack credential을 제거한다**

`pm`, `repo`, `reviewer`의 `.env`에서 `SLACK_BOT_TOKEN`, `SLACK_APP_TOKEN`, `SLACK_HOME_CHANNEL`, `SLACK_HOME_CHANNEL_THREAD_ID` 네 항목만 제거한다. `heymoa`에는 유지한다.

Linear·Notion OAuth cache는 `heymoa`와 읽기 비교가 필요한 `pm`에만 권한 보존 복사한다. `repo`, `reviewer`에는 복사하지 않는다.

Expected: Worker `.env` grep은 결과가 없고 `heymoa`에는 네 key 이름이 남는다. 값은 출력하지 않는다.

- [x] **Step 3: HeyMoa 설정과 Skill을 배포한다**

`heymoa/config.yaml`의 Slack 설정을 다음 값으로 고정한다.

```yaml
slack:
  require_mention: true
  free_response_channels: C0BJWFVE06M
  allowed_channels: C0BJWFVE06M
  strict_mention: false
  reply_in_thread: true
  channel_skill_bindings:
    - id: C0BJWFVE06M
      skill: heymoa-pm
```

Task 1 Skill 폴더를 `heymoa` Profile에 복사하고 checksum을 확인한다.

- [x] **Step 4: Kanban board를 만든다**

Run:

```bash
hermes kanban boards create heymoa-ops --name "HeyMoa Operations" --description "PM, repository, and review work delegated by HeyMoa" --default-workdir /home/soma/Project --switch
```

Expected: current board가 `heymoa-ops`이고 assignee 목록에 Profile 네 개가 보인다.

- [x] **Step 5: Gateway를 중복 없이 이전한다**

`default` Gateway를 중지한 뒤 `heymoa` Gateway를 설치·시작한다. 동시에 두 Gateway를 실행하지 않는다.

Expected: `heymoa gateway status`는 running, `hermes gateway status`는 stopped이고 Slack Socket Mode 연결 오류가 없다.

named non-multiplex Profile의 Kanban 알림이 현재 adapter를 사용하도록 Hermes 로컬 commit `8c9e8b52d`를 적용했다. 관련 authz·notifier 테스트 16개가 통과했다.

### Task 3: Slack 채널과 재현 검증

**Files:**
- External: Slack channels and messages
- Verify: Hermes profiles, Kanban board, Slack Gateway

**Interfaces:**
- Consumes: Tasks 1–2
- Produces: mention 없는 PM 요청, 역할별 관찰 로그, Alert 요약 근거

- [x] **Step 1: 역할·Alert 채널을 만들고 팀원 3명과 Hermes를 초대한다**

```text
#agent-pm C0BK15A6UEN
#agent-repo C0BJUTGU7FV
#agent-review C0BJUTJB9M1
#server-alert C0BK32ZR3UH
#ai-alert C0BJKQ587EK
#web-alert C0BK330MAUR
```

- [x] **Step 2: 각 채널에 한 줄 운영 안내를 게시한다**

Agent 채널은 작업 ID·담당·terminal 결과·링크만, Alert 채널은 해당 서비스 원본 Alert만 게시한다고 안내한다. 명령과 승인은 `#heymoa-pm`에서만 받는다.

- [x] **Step 3: mention 없는 PM 요청을 검증한다**

Send in `#heymoa-pm`:

```text
APP-93의 현재 상태를 원본 링크와 함께 알려줘. 변경하지 마.
```

Expected: mention 없이 같은 thread에 조회 결과가 오고 Linear·Notion은 변경되지 않는다.

- [x] **Step 4: Profile 위임과 Alert 조회를 검증한다**

세 task를 만들고 대응 채널을 terminal 알림 대상으로 연결한다.

```bash
heymoa kanban --board heymoa-ops create "APP-93 PM 상태 요약" --assignee pm --json
heymoa kanban --board heymoa-ops create "docs 저장소 상태 확인" --assignee repo --json
heymoa kanban --board heymoa-ops create "APP-93 구현 근거 검토" --assignee reviewer --json
```

각 JSON에 출력된 실제 task ID로 `notify-subscribe`를 한 번씩 실행하여 `pm→C0BK15A6UEN`, `repo→C0BJUTGU7FV`, `reviewer→C0BJUTJB9M1`로 연결한다. 각 task는 대응 Agent 채널에 terminal 결과만 알린다. Alert reader는 빈 채널도 오류 없이 빈 목록으로 반환한다.

- [x] **Step 5: 최종 상태를 기록한다**

`pm/hermes/README.md`와 `pm/slack/README.md`에 실제 Profile, Gateway, board, 채널 ID와 검증 결과만 반영한다. 실패한 검증은 완료로 쓰지 않는다.
