#!/usr/bin/env python3
"""Launch the bounded knowledge-graph Codex run from the docs repository."""

from __future__ import annotations

import argparse
import fcntl
import json
import shutil
import subprocess
import sys
from contextlib import contextmanager
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Iterator
from zoneinfo import ZoneInfo


DOCS_ROOT = Path(__file__).resolve().parents[4]
DEFAULT_CONFIG = Path(__file__).with_name("config.json")
APPROVED_PROMPT_PATH = "pm/tools/hermes/knowledge-graph/prompt.md"
APPROVED_RESULT_SCHEMA_PATH = "pm/tools/hermes/knowledge-graph/result.schema.json"
EXPECTED_REPOSITORIES = [
    {"name": "heymoa-server", "path": "/home/soma/Project/heymoa-server", "branch": "dev"},
    {"name": "heymoa-web", "path": "/home/soma/Project/heymoa-web", "branch": "dev"},
    {"name": "heymoa-ai", "path": "/home/soma/Project/heymoa-ai", "branch": "dev"},
]
OPERATING_TIMEZONE = ZoneInfo("Asia/Seoul")
CODEX_TIMEOUT_SECONDS = 4 * 60 * 60


class LauncherError(ValueError):
    """Raised when launcher inputs cannot safely produce a run."""


class AlreadyRunningError(LauncherError):
    """Raised when the single-run lock is already held."""


def parse_args(argv: list[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--dry-run", action="store_true", help="print the plan without running Codex")
    parser.add_argument("--config", type=Path, default=DEFAULT_CONFIG, help="launcher JSON configuration")
    parser.add_argument("--now", help="UTC ISO-8601 timestamp for deterministic verification")
    return parser.parse_args(argv)


def load_config(path: Path) -> dict[str, Any]:
    try:
        parsed = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as error:
        raise LauncherError(f"cannot read config: {path}") from error
    if not isinstance(parsed, dict):
        raise LauncherError("config must be a JSON object")
    return parsed


def _path_inside_docs_root(value: Any, field_name: str) -> Path:
    if not isinstance(value, str) or not value:
        raise LauncherError(f"{field_name} must be a non-empty path")
    candidate = Path(value)
    if not candidate.is_absolute():
        candidate = DOCS_ROOT / candidate
    candidate = candidate.resolve(strict=False)
    try:
        candidate.relative_to(DOCS_ROOT.resolve())
    except ValueError as error:
        raise LauncherError(f"{field_name} must be inside the docs root") from error
    return candidate


def validate_config(config: dict[str, Any]) -> None:
    if config.get("repositories") != EXPECTED_REPOSITORIES:
        raise LauncherError("repositories must be exactly the three approved dev inputs")
    _path_inside_docs_root(config.get("output_root"), "output_root")
    _path_inside_docs_root(config.get("event_log_root"), "event_log_root")
    _path_inside_docs_root(config.get("prompt_path"), "prompt_path")
    _path_inside_docs_root(config.get("result_schema_path"), "result_schema_path")
    if config.get("prompt_path") != APPROVED_PROMPT_PATH:
        raise LauncherError(f"prompt_path must be exactly {APPROVED_PROMPT_PATH}")
    if config.get("result_schema_path") != APPROVED_RESULT_SCHEMA_PATH:
        raise LauncherError(f"result_schema_path must be exactly {APPROVED_RESULT_SCHEMA_PATH}")


def parse_now(value: str | None) -> datetime:
    if value is None:
        return datetime.now(timezone.utc)
    normalized = value[:-1] + "+00:00" if value.endswith("Z") else value
    try:
        parsed = datetime.fromisoformat(normalized)
    except ValueError as error:
        raise LauncherError("--now must be an ISO-8601 timestamp") from error
    if parsed.tzinfo is None:
        raise LauncherError("--now must include a timezone")
    return parsed.astimezone(timezone.utc)


def build_plan(config: dict[str, Any], now: datetime) -> dict[str, Any]:
    run_id = now.strftime("%Y%m%dT%H%M%SZ")
    local_now = now.astimezone(OPERATING_TIMEZONE)
    day = local_now.strftime("%Y-%m-%d")
    mode = "full" if local_now.weekday() == 6 else "incremental"
    result_path = _path_inside_docs_root(config["output_root"], "output_root") / day / f"{run_id}.result.json"
    event_log_path = _path_inside_docs_root(config["event_log_root"], "event_log_root") / day / f"{run_id}.events.jsonl"
    staging_root = DOCS_ROOT / "pm/tools/hermes/knowledge-graph/graphs/.staging" / run_id
    disposable_root = Path("/tmp") / f"knowledge-graph-{run_id}"
    schema_path = DOCS_ROOT / APPROVED_RESULT_SCHEMA_PATH
    runtime_context = {
        "eventLogPath": str(event_log_path),
        "mode": mode,
        "repositories": config["repositories"],
        "resultPath": str(result_path),
        "resultSchemaPath": APPROVED_RESULT_SCHEMA_PATH,
        "runId": run_id,
        "stagingRoot": "pm/tools/hermes/knowledge-graph/graphs/.staging/" + run_id,
    }
    instruction = (
        f"Read {APPROVED_PROMPT_PATH} and follow it. Runtime context: "
        f"{json.dumps(runtime_context, ensure_ascii=False, sort_keys=True)}."
    )
    return {
        "argv": [
            "codex",
            "exec",
            "--json",
            "--ephemeral",
            "--sandbox",
            "workspace-write",
            "-C",
            str(DOCS_ROOT),
            "--add-dir",
            str(disposable_root),
            "--output-schema",
            str(schema_path),
            "--output-last-message",
            str(result_path),
            instruction,
        ],
        "eventLogPath": str(event_log_path),
        "codexCwd": str(DOCS_ROOT),
        "disposableRoot": str(disposable_root),
        "mode": mode,
        "resultPath": str(result_path),
        "runId": run_id,
        "stagingRoot": str(staging_root),
        "timeoutSeconds": CODEX_TIMEOUT_SECONDS,
    }


@contextmanager
def exclusive_lock(lock_path: Path) -> Iterator[None]:
    lock_path.parent.mkdir(parents=True, exist_ok=True)
    with lock_path.open("a+", encoding="utf-8") as lock_file:
        try:
            fcntl.flock(lock_file.fileno(), fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError as error:
            raise AlreadyRunningError("another knowledge-graph run is already active") from error
        try:
            yield
        finally:
            fcntl.flock(lock_file.fileno(), fcntl.LOCK_UN)


def write_event(event_log_path: Path, run_id: str, returncode: int) -> None:
    event_log_path.parent.mkdir(parents=True, exist_ok=True)
    with event_log_path.open("a", encoding="utf-8") as stream:
        stream.write(json.dumps({"event": "codex.completed", "returncode": returncode, "runId": run_id}) + "\n")


def reserve_result_path(result_path: Path) -> None:
    result_path.parent.mkdir(parents=True, exist_ok=True)
    try:
        with result_path.open("x", encoding="utf-8"):
            pass
    except FileExistsError as error:
        raise LauncherError("result path already exists for this runId") from error


def execute(plan: dict[str, Any]) -> int:
    result_path = Path(plan["resultPath"])
    with exclusive_lock(result_path.parent.parent / "run.lock"):
        reserve_result_path(result_path)
        Path(plan["stagingRoot"]).mkdir(parents=True, exist_ok=True)
        Path(plan["disposableRoot"]).mkdir(parents=True, exist_ok=False)
        event_log_path = Path(plan["eventLogPath"])
        event_log_path.parent.mkdir(parents=True, exist_ok=True)
        try:
            try:
                with event_log_path.open("w", encoding="utf-8") as events:
                    completed = subprocess.run(
                        plan["argv"],
                        cwd=Path(plan["codexCwd"]),
                        stdin=subprocess.DEVNULL,
                        stdout=events,
                        stderr=subprocess.DEVNULL,
                        check=False,
                        timeout=plan["timeoutSeconds"],
                    )
            except subprocess.TimeoutExpired:
                write_event(event_log_path, plan["runId"], 124)
                return 124
            except OSError:
                write_event(event_log_path, plan["runId"], 127)
                return 127
        finally:
            shutil.rmtree(plan["disposableRoot"], ignore_errors=True)
        write_event(event_log_path, plan["runId"], completed.returncode)
        return completed.returncode


def main(argv: list[str] | None = None) -> int:
    try:
        args = parse_args(argv)
        config = load_config(args.config)
        validate_config(config)
        plan = build_plan(config, parse_now(args.now))
        if args.dry_run:
            print(json.dumps(plan, ensure_ascii=False, sort_keys=True))
            return 0
        return execute(plan)
    except LauncherError as error:
        print(f"error: {error}", file=sys.stderr)
        return 2


if __name__ == "__main__":
    raise SystemExit(main())
