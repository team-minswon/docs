#!/usr/bin/env python3
import argparse
import hashlib
import json
import os
import subprocess

from slack_alerts import collect, load_token

HERMES = "/home/soma/.local/bin/hermes"
BOARD = "heymoa-ops"
CHANNEL = "C0BK15A6UEN"


def create_command(body: str, key: str) -> list[str]:
    return [
        HERMES,
        "-p",
        "heymoa",
        "kanban",
        "--board",
        BOARD,
        "create",
        "Recent Slack alert brief",
        "--body",
        body,
        "--assignee",
        "pm",
        "--max-runtime",
        "10m",
        "--idempotency-key",
        key,
        "--json",
    ]


def run(command: list[str]) -> str:
    env = os.environ.copy()
    env["PATH"] = f"/home/soma/.local/bin:{env.get('PATH', '')}"
    return subprocess.run(
        command,
        check=True,
        capture_output=True,
        text=True,
        env=env,
    ).stdout


def delegate(env_file: str, hours: int, limit: int) -> dict:
    alerts = collect(load_token(env_file), hours, limit)
    normalized = json.dumps(alerts, ensure_ascii=False)
    body = (
        "Classify this normalized Slack alert data as new, repeated, resolved, "
        "or action-needed. Search Linear before proposing an issue. Do not write "
        f"Slack, Linear, or Notion. Include source URLs.\n\n{normalized}"
    )
    key = "alerts-" + hashlib.sha256(body.encode()).hexdigest()[:16]
    task = json.loads(run(create_command(body, key)))
    run(
        [
            HERMES,
            "-p",
            "heymoa",
            "kanban",
            "--board",
            BOARD,
            "notify-subscribe",
            task["id"],
            "--platform",
            "slack",
            "--chat-id",
            CHANNEL,
            "--notifier-profile",
            "heymoa",
        ]
    )
    return {"task_id": task["id"], "status": task["status"], "channel": "agent-pm"}


def self_test() -> None:
    command = create_command("body", "key")
    assert command[0] == HERMES
    assert command[command.index("--assignee") + 1] == "pm"
    assert command[command.index("--idempotency-key") + 1] == "key"
    assert CHANNEL == "C0BK15A6UEN"
    print("ok")


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--env-file", required=False)
    parser.add_argument("--hours", type=int, default=24, choices=range(1, 169))
    parser.add_argument("--limit", type=int, default=30, choices=range(1, 101))
    parser.add_argument("--self-test", action="store_true")
    args = parser.parse_args()
    if args.self_test:
        self_test()
        return
    if not args.env_file:
        parser.error("--env-file is required")
    print(json.dumps(delegate(args.env_file, args.hours, args.limit), ensure_ascii=False))


if __name__ == "__main__":
    main()
