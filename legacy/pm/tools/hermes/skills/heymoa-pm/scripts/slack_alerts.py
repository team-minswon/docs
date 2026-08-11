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
    print(
        json.dumps(
            collect(load_token(args.env_file), args.hours, args.limit),
            ensure_ascii=False,
        )
    )


if __name__ == "__main__":
    main()
