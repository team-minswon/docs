#!/usr/bin/env python3
"""Validate Codex staging and optionally promote it to the durable graph store."""

from __future__ import annotations

import argparse
import json
import os
import re
import sys
from pathlib import Path
from typing import Any


DOCS_ROOT = Path(__file__).resolve().parents[4]
GRAPH_ROOT = Path("pm/tools/hermes/knowledge-graph/graphs")
SCHEMA_PATH = Path(__file__).with_name("result.schema.json")
REPOSITORIES = ("heymoa-server", "heymoa-web", "heymoa-ai")
REQUIRED_UA_FILES = (
    "knowledge-graph.json",
    "meta.json",
    "fingerprints.json",
    ".understandignore",
    "intermediate/scan-result.json",
)
JSON_UA_FILES = ("knowledge-graph.json", "meta.json", "fingerprints.json", "intermediate/scan-result.json")
RUN_ID_PATTERN = re.compile(r"[0-9]{8}T[0-9]{6}Z")
SHA_PATTERN = re.compile(r"[0-9a-f]{40}")


class PublisherError(ValueError):
    """Raised when an untrusted Codex result cannot be promoted safely."""


def parse_args(argv: list[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--result", type=Path, required=True, help="Codex result JSON inside the docs worktree")
    parser.add_argument("--promote", action="store_true", help="promote validated staging; default is validation-only")
    return parser.parse_args(argv)


def publish(result_path: Path, *, docs_root: Path = DOCS_ROOT, promote: bool = False) -> dict[str, object]:
    """Validate one Codex result and optionally move its staged artifacts into durable storage.

    This boundary deliberately has no GitHub or Slack integration. External publication remains
    disabled regardless of whether durable graph promotion was explicitly requested.
    """
    root = docs_root.resolve()
    result = _load_json(result_path, "result")
    schema = _load_json(SCHEMA_PATH, "result schema")
    run_id, repositories = _validate_result(result, schema, root)
    manifest_path = root / GRAPH_ROOT / "manifest.json"
    plan: dict[str, object] = {
        "externalPublication": "disabled",
        "manifestPath": str(manifest_path),
        "promoted": False,
        "runId": run_id,
        "status": "validated",
    }
    if not promote:
        return plan

    durable_roots = _durable_roots(root, run_id)
    if any(path.exists() for path in durable_roots.values()):
        raise PublisherError("durable destination already exists for this runId")

    for name in REPOSITORIES:
        source = _staging_ua_root(root, run_id, name)
        destination = durable_roots[name]
        destination.parent.mkdir(parents=True, exist_ok=True)
        os.replace(source, destination)
        source.parent.rmdir()

    (_staging_ua_root(root, run_id, REPOSITORIES[0]).parents[1]).rmdir()

    _write_manifest(manifest_path, run_id, repositories)
    plan["promoted"] = True
    return plan


def _load_json(path: Path, description: str) -> dict[str, Any]:
    try:
        value = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as error:
        raise PublisherError(f"cannot read {description}: {path}") from error
    if not isinstance(value, dict):
        raise PublisherError(f"{description} must be a JSON object")
    return value


def _validate_result(result: dict[str, Any], schema: dict[str, Any], docs_root: Path) -> tuple[str, dict[str, dict[str, Any]]]:
    if schema.get("properties", {}).get("schemaVersion", {}).get("const") != "1.0":
        raise PublisherError("unsupported result schema")
    required = {"schemaVersion", "runId", "mode", "status", "manifestPromoted", "repositories"}
    if not required <= set(result) or set(result) - set(schema.get("properties", {})):
        raise PublisherError("result does not satisfy the top-level schema contract")
    run_id = result.get("runId")
    if not isinstance(run_id, str) or RUN_ID_PATTERN.fullmatch(run_id) is None:
        raise PublisherError("result runId is invalid")
    if result.get("schemaVersion") != "1.0" or result.get("mode") not in {"incremental", "full"}:
        raise PublisherError("result schema version or mode is invalid")
    if result.get("status") != "success" or result.get("manifestPromoted") is not False:
        raise PublisherError("only an unpromoted successful staging result may be promoted")

    entries = result.get("repositories")
    if not isinstance(entries, list) or len(entries) != len(REPOSITORIES):
        raise PublisherError("result must contain all three repositories")
    by_name = {entry.get("name"): entry for entry in entries if isinstance(entry, dict)}
    if set(by_name) != set(REPOSITORIES):
        raise PublisherError("result must contain exactly the three approved repositories")
    if not any(entry.get("changed") is True for entry in by_name.values()):
        raise PublisherError("successful promotion requires at least one changed repository")

    for name in REPOSITORIES:
        entry = by_name[name]
        _validate_repository_entry(name, entry, run_id, docs_root)
    return run_id, by_name


def _validate_repository_entry(name: str, entry: dict[str, Any], run_id: str, docs_root: Path) -> None:
    required = {"name", "branch", "sourceSha", "status", "changed", "validation", "artifacts"}
    if set(entry) != required:
        raise PublisherError(f"{name} result does not satisfy the repository schema contract")
    if entry["branch"] != "dev" or entry["status"] != "success" or not isinstance(entry["changed"], bool):
        raise PublisherError(f"{name} repository result is invalid")
    if not isinstance(entry["sourceSha"], str) or SHA_PATTERN.fullmatch(entry["sourceSha"]) is None:
        raise PublisherError(f"{name} source SHA is invalid")
    validation = entry["validation"]
    if not isinstance(validation, dict) or validation.get("status") != "passed":
        raise PublisherError(f"{name} validation did not pass")
    artifacts = entry["artifacts"]
    if not isinstance(artifacts, dict) or set(artifacts) != {"runId", "graphPath", "baselinePath"}:
        raise PublisherError(f"{name} artifacts are invalid")
    if artifacts["runId"] != run_id:
        raise PublisherError(f"{name} artifact runId does not match result runId")

    staging_root = _staging_ua_root(docs_root, run_id, name)
    expected_baseline = _staging_relative_path(run_id, name)
    expected_graph = expected_baseline / "knowledge-graph.json"
    if artifacts["baselinePath"] != str(expected_baseline) or artifacts["graphPath"] != str(expected_graph):
        raise PublisherError(f"{name} artifacts must use the allowlisted staging path")
    _validate_complete_ua_set(staging_root, name)


def _validate_complete_ua_set(root: Path, repository: str) -> None:
    if not root.is_dir() or any(not (root / name).is_file() for name in REQUIRED_UA_FILES):
        raise PublisherError(f"{repository} does not have a complete staging .ua set")
    for name in JSON_UA_FILES:
        try:
            json.loads((root / name).read_text(encoding="utf-8"))
        except (OSError, json.JSONDecodeError) as error:
            raise PublisherError(f"{repository} staging {name} is not valid JSON") from error


def _staging_relative_path(run_id: str, repository: str) -> Path:
    return GRAPH_ROOT / ".staging" / run_id / repository / ".ua"


def _staging_ua_root(docs_root: Path, run_id: str, repository: str) -> Path:
    return docs_root / _staging_relative_path(run_id, repository)


def _durable_roots(docs_root: Path, run_id: str) -> dict[str, Path]:
    return {name: docs_root / GRAPH_ROOT / name / "runs" / run_id / ".ua" for name in REPOSITORIES}


def _write_manifest(path: Path, run_id: str, repositories: dict[str, dict[str, Any]]) -> None:
    manifest = {
        "schemaVersion": "1.0",
        "activeRunId": run_id,
        "publication": {
            "branchPrefix": "automation/knowledge-graph-",
            "targetBranch": "main",
            "promotionPolicy": "all-three-successful-same-run-id",
            "externalPublication": "disabled-until-pilot-gate",
        },
        "repositories": [
            {
                "name": name,
                "branch": "dev",
                "runId": run_id,
                "sourceSha": repositories[name]["sourceSha"],
                "graphPath": str(GRAPH_ROOT / name / "runs" / run_id / ".ua/knowledge-graph.json"),
                "baselinePath": str(GRAPH_ROOT / name / "runs" / run_id / ".ua"),
                "validationStatus": "passed",
            }
            for name in REPOSITORIES
        ],
    }
    path.parent.mkdir(parents=True, exist_ok=True)
    temporary = path.with_name(f".{path.name}.{run_id}.tmp")
    temporary.write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    os.replace(temporary, path)


def main(argv: list[str] | None = None) -> int:
    try:
        args = parse_args(argv)
        print(json.dumps(publish(args.result, promote=args.promote), ensure_ascii=False, sort_keys=True))
        return 0
    except PublisherError as error:
        print(f"error: {error}", file=sys.stderr)
        return 2


if __name__ == "__main__":
    raise SystemExit(main())
