#!/usr/bin/env python3
"""NUL-safe incremental Git planner for repository mirrors."""

from __future__ import annotations

import argparse
import hashlib
import json
import os
import re
import subprocess
import tempfile
from pathlib import Path, PurePosixPath
from typing import NamedTuple


APP_RE = re.compile(r"(?<![A-Z0-9])APP-\d+(?!\d)", re.IGNORECASE)

EXIT_OK = 0
EXIT_REVIEW_REQUIRED = 10
EXIT_FRESHNESS_ERROR = 20
EXIT_INTEGRITY_ERROR = 30
EXIT_HISTORY_REWRITE = 40
EXIT_BOOTSTRAP_REQUIRED = 50


class Change(NamedTuple):
    status: str
    paths: tuple[str, ...]
    score: int | None = None


def _git(repo: Path, *args: str, check: bool = True) -> bytes:
    result = subprocess.run(
        ["git", "-C", str(repo), *args],
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
    )
    if check and result.returncode:
        raise RuntimeError(result.stderr.decode("utf-8", "replace").strip())
    return result.stdout


def parse_name_status_z(raw: bytes) -> list[Change]:
    if not isinstance(raw, bytes):
        raise TypeError("Git name-status input must be bytes")
    fields = raw.split(b"\0")
    if fields and fields[-1] == b"":
        fields.pop()
    changes = []
    index = 0
    while index < len(fields):
        token = fields[index].decode("ascii")
        index += 1
        status = token[:1]
        if status not in {"A", "M", "D", "R", "C"}:
            raise ValueError(f"unsupported Git status: {token}")
        path_count = 2 if status in {"R", "C"} else 1
        if index + path_count > len(fields):
            raise ValueError("truncated NUL-delimited Git output")
        paths = tuple(
            fields[position].decode("utf-8", "surrogateescape")
            for position in range(index, index + path_count)
        )
        index += path_count
        score = int(token[1:]) if token[1:].isdigit() else None
        changes.append(Change(status, paths, score))
    return changes


def read_name_status_z(repo: Path, base_sha: str, head_sha: str, scopes) -> tuple[bytes, list[Change]]:
    raw = _git(
        repo,
        "diff",
        "--name-status",
        "-z",
        "--find-renames",
        "--find-copies",
        "--find-copies-harder",
        f"{base_sha}..{head_sha}",
        "--",
        *scopes,
    )
    return raw, parse_name_status_z(raw)


def check_checkpoint(repo: Path, base_sha: str | None, head_sha: str) -> str:
    if not base_sha:
        return "bootstrap_required"
    if base_sha == head_sha:
        return "no_change"
    result = subprocess.run(
        ["git", "-C", str(repo), "merge-base", "--is-ancestor", base_sha, head_sha],
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    return "ready" if result.returncode == 0 else "history_rewrite"


def audit_manifest(previous_hash: str | None, current_hash: str) -> str:
    return "ready" if previous_hash == current_hash else "full_audit_required"


def manifest_sha256(manifest) -> str:
    body = json.dumps(
        manifest, ensure_ascii=False, sort_keys=True, separators=(",", ":")
    ).encode("utf-8")
    return hashlib.sha256(body).hexdigest()


def validate_manifest(manifest) -> list[dict]:
    errors = []
    if manifest.get("version") != 2:
        return [{"type": "invalid_manifest_version", "expected": 2,
                 "actual": manifest.get("version")}]
    seen_repositories = set()
    seen_destinations = {}
    for repository in manifest.get("repositories", []):
        name = repository.get("name")
        if name in seen_repositories:
            errors.append({"type": "duplicate_repository", "repository": name})
        seen_repositories.add(name)
        for mapping in repository.get("mappings", []):
            try:
                destination = destination_for(
                    manifest["current_root"], name, mapping["owner"], mapping["target_name"]
                )
            except (KeyError, TypeError, ValueError) as exc:
                errors.append({"type": "invalid_mapping", "repository": name,
                               "detail": str(exc)})
                continue
            if destination in seen_destinations:
                errors.append({
                    "type": "destination_collision",
                    "current": destination,
                    "sources": [seen_destinations[destination], mapping.get("source")],
                })
            seen_destinations[destination] = mapping.get("source")
    return errors


def read_object(repo: Path, head_sha: str, source: str) -> bytes:
    return _git(repo, "show", f"{head_sha}:{source}")


def destination_for(current_root, repository, owner, target_name):
    target = PurePosixPath(target_name)
    owners = {value.upper() for value in APP_RE.findall(owner)}
    if len(owners) != 1 or next(iter(owners)) != owner.upper():
        raise ValueError("invalid owner")
    if target.is_absolute() or target.name != target_name or target_name in {"", ".", ".."}:
        raise ValueError("unsafe target_name")
    repository_path = PurePosixPath(repository)
    if (
        repository_path.is_absolute()
        or repository_path.name != repository
        or repository in {"", ".", ".."}
    ):
        raise ValueError("unsafe repository name")
    return str(PurePosixPath(current_root) / repository / owner.upper() / target_name)


def classify_changed_paths(
    changes, repository, current_root, head_sha, body_reader, docs_root=None, state=None
):
    by_source = {mapping["source"]: mapping for mapping in repository["mappings"]}
    actions = []
    candidates = []
    errors = []
    destinations = {}
    for mapping in repository["mappings"]:
        destination = destination_for(
            current_root, repository["name"], mapping["owner"], mapping["target_name"]
        )
        if destination in destinations:
            errors.append({
                "type": "destination_collision",
                "current": destination,
                "sources": [destinations[destination], mapping["source"]],
            })
        destinations[destination] = mapping["source"]

    for change in changes:
        old_path = change.paths[0]
        if change.status == "D":
            if old_path in by_source:
                errors.append({
                    "type": "source_deleted", "source": old_path,
                    "current": destination_for(
                        current_root, repository["name"], by_source[old_path]["owner"],
                        by_source[old_path]["target_name"],
                    ),
                    "retained": True,
                })
            continue
        if change.status == "R":
            errors.append({
                "type": "rename_review_required",
                "old_source": change.paths[0],
                "new_source": change.paths[1],
            })
            continue
        path = change.paths[-1]
        mapping = by_source.get(path)
        if mapping and change.status in {"A", "M"}:
            current = destination_for(
                current_root, repository["name"], mapping["owner"], mapping["target_name"]
            )
            if docs_root is not None:
                destination = Path(docs_root) / current
                mirror_root = (Path(docs_root) / PurePosixPath(current_root).parent).resolve()
                try:
                    destination.resolve().relative_to(mirror_root)
                except ValueError:
                    errors.append({"type": "outside_mirror_root", "current": current})
                    continue
                baseline = (state or {}).get("mappings", {}).get(current)
                actual = hashlib.sha256(destination.read_bytes()).hexdigest() if destination.exists() else None
                expected = baseline.get("mirror_sha256") if baseline else None
                if actual != expected:
                    errors.append({
                        "type": "manual_drift", "current": current,
                        "expected": expected, "actual": actual,
                    })
                    continue
            body = body_reader(Path(repository["checkout"]), head_sha, path)
            actions.append({
                "action": "write",
                "repository": repository["name"],
                "owner": mapping["owner"],
                "source": path,
                "source_sha": head_sha,
                "source_sha256": hashlib.sha256(body).hexdigest(),
                "current": current,
                "body": body,
            })
            continue
        if change.status in {"A", "C"}:
            owners = sorted({value.upper() for value in APP_RE.findall(path)})
            if len(owners) == 1:
                candidates.append({
                    "type": "candidate_review_required",
                    "repository": repository["name"],
                    "source": path,
                    "owner": owners[0],
                    "copied_from": change.paths[0] if change.status == "C" else None,
                })
            else:
                errors.append({
                    "type": "missing_ownership" if not owners else "ambiguous_ownership",
                    "source": path,
                    "owners": owners,
                })
    return {"actions": actions, "candidates": candidates, "errors": errors}


def build_incremental_plan(
    repository, checkpoint, head_sha, manifest, body_reader=read_object,
    docs_root=None, state=None,
):
    status = check_checkpoint(Path(repository["checkout"]), checkpoint, head_sha)
    report = {
        "repository": repository["name"],
        "base_sha": checkpoint,
        "head_sha": head_sha,
        "status": status,
        "actions": [],
        "candidates": [],
        "errors": [],
    }
    if status != "ready":
        return report
    raw, changes = read_name_status_z(
        Path(repository["checkout"]), checkpoint, head_sha, repository.get("scopes", [])
    )
    classified = classify_changed_paths(
        changes, repository, manifest["current_root"], head_sha, body_reader,
        docs_root=docs_root, state=state,
    )
    report.update(classified)
    report["diff_sha256"] = hashlib.sha256(raw).hexdigest()
    if classified["errors"] or classified["candidates"]:
        report["status"] = "review_required"
    else:
        report["status"] = "changed" if classified["actions"] else "no_change"
    return report


def _write_json_atomic(path: Path, value) -> None:
    body = (json.dumps(value, ensure_ascii=False, indent=2, sort_keys=True) + "\n").encode()
    path.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as handle:
        handle.write(body)
        temporary = Path(handle.name)
    os.replace(temporary, path)


def advance_checkpoint_after_success(latest_path, repository, head_sha, apply_and_verify):
    latest = json.loads(Path(latest_path).read_text(encoding="utf-8"))
    apply_and_verify()
    updated = json.loads(json.dumps(latest))
    updated["repositories"][repository]["last_synced_sha"] = head_sha
    _write_json_atomic(Path(latest_path), updated)
    return updated


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--manifest", required=True, type=Path)
    parser.add_argument("--latest", required=True, type=Path)
    parser.add_argument("--state", required=True, type=Path)
    parser.add_argument("--docs-root", type=Path, default=Path.cwd())
    parser.add_argument("--output", type=Path)
    args = parser.parse_args()
    manifest = json.loads(args.manifest.read_text(encoding="utf-8"))
    latest = json.loads(args.latest.read_text(encoding="utf-8"))
    state = json.loads(args.state.read_text(encoding="utf-8"))
    current_hash = manifest_sha256(manifest)
    manifest_errors = validate_manifest(manifest)
    schema_valid = latest.get("version") == 1 and state.get("version") == 2
    audit = audit_manifest(latest.get("manifest_sha256"), current_hash)
    if manifest_errors or not schema_valid:
        audit = "full_audit_required"
    reports = []
    if audit == "ready":
        for repository in manifest["repositories"]:
            repo_path = Path(repository["checkout"])
            remote = repository.get("remote", "origin")
            head = _git(
                repo_path, "rev-parse", f"{remote}/{repository['branch']}"
            ).decode().strip()
            checkpoint = (
                latest.get("repositories", {})
                .get(repository["name"], {})
                .get("last_synced_sha")
            )
            reports.append(build_incremental_plan(
                repository, checkpoint, head, manifest,
                docs_root=args.docs_root, state=state,
            ))
    serializable = []
    for report in reports:
        clean = dict(report)
        clean["actions"] = [
            {key: value for key, value in action.items() if key != "body"}
            for action in report["actions"]
        ]
        serializable.append(clean)
    result = {
        "version": 1,
        "dry_run": True,
        "manifest_status": audit,
        "errors": manifest_errors + ([] if schema_valid else [{
            "type": "schema_mismatch",
            "latest_version": latest.get("version"),
            "state_version": state.get("version"),
        }]),
        "repositories": serializable,
        "summary": {
            "write": sum(len(report["actions"]) for report in reports),
            "candidates": sum(len(report["candidates"]) for report in reports),
            "errors": sum(len(report["errors"]) for report in reports),
        },
    }
    if args.output:
        _write_json_atomic(args.output, result)
    print(json.dumps(result, ensure_ascii=False, indent=2, sort_keys=True))
    statuses = {report["status"] for report in reports}
    if audit != "ready":
        return EXIT_INTEGRITY_ERROR
    if "history_rewrite" in statuses:
        return EXIT_HISTORY_REWRITE
    if "bootstrap_required" in statuses:
        return EXIT_BOOTSTRAP_REQUIRED
    if result["summary"]["errors"] or result["summary"]["candidates"]:
        return EXIT_REVIEW_REQUIRED
    return EXIT_OK


if __name__ == "__main__":
    raise SystemExit(main())
