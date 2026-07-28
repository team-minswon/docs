#!/usr/bin/env python3
"""HeyMoa repository freshness and one-way issue document mirror tool."""

from __future__ import annotations

import argparse
import hashlib
import json
import os
import re
import subprocess
import sys
import tempfile
from pathlib import Path, PurePosixPath


APP_RE = re.compile(r"(?<![A-Z0-9])APP-\d+(?!\d)", re.IGNORECASE)
DOCUMENT_SUFFIXES = {".md", ".html"}
PLAN_VERSION = 1
EXIT_OK = 0
EXIT_REVIEW_REQUIRED = 10
EXIT_FRESHNESS_ERROR = 20
EXIT_INTEGRITY_ERROR = 30
EXIT_HISTORY_REWRITE = 40
EXIT_BOOTSTRAP_REQUIRED = 50


def app_owners(value: str):
    return sorted({owner.upper() for owner in APP_RE.findall(value)})


def normalize_owner(owner: str) -> str:
    owners = app_owners(owner)
    if len(owners) != 1 or owners[0] != owner.upper():
        raise ValueError("owner must be one APP identifier")
    return owners[0]


def destination_for(current_root: str, repository: str, owner: str, target_name: str) -> str:
    owner = normalize_owner(owner)
    target = PurePosixPath(target_name)
    if target.is_absolute() or target.name != target_name or target_name in {"", ".", ".."}:
        raise ValueError("target_name must be a single relative filename")
    repository_path = PurePosixPath(repository)
    if (
        repository_path.is_absolute()
        or repository_path.name != repository
        or repository in {"", ".", ".."}
    ):
        raise ValueError("repository must be a single relative path component")
    return str(PurePosixPath(current_root) / repository / owner / target_name)


def mapping_destination(manifest, repository, mapping):
    if manifest.get("version") == 2:
        return destination_for(
            manifest["current_root"],
            repository["name"],
            mapping["owner"],
            mapping["target_name"],
        )
    return mapping["mirror"]


def git(repo: Path, *args: str, check: bool = True, binary: bool = False):
    result = subprocess.run(
        ["git", "-C", str(repo), *args],
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
    )
    if check and result.returncode:
        raise RuntimeError(result.stderr.decode("utf-8", "replace").strip())
    if binary:
        return result.stdout
    return result.stdout.decode("utf-8", "replace").strip()


def digest(body: bytes) -> str:
    return hashlib.sha256(body).hexdigest()


def read_json(path: Path, default=None):
    if not path.exists():
        return default
    return json.loads(path.read_text(encoding="utf-8"))


def write_json_atomic(path: Path, value) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    body = (json.dumps(value, ensure_ascii=False, indent=2, sort_keys=True) + "\n").encode()
    with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as handle:
        handle.write(body)
        temporary = Path(handle.name)
    os.replace(temporary, path)


def emit(report, exit_code=0):
    print(json.dumps(report, ensure_ascii=False, indent=2, sort_keys=True))
    return exit_code


def load_manifest(path: Path):
    manifest = read_json(path)
    if not isinstance(manifest, dict) or manifest.get("version") not in {1, 2}:
        raise ValueError("manifest version must be 1 or 2")
    return manifest


def checkout_state(repository):
    checkout = Path(repository["checkout"])
    branch = repository["branch"]
    remote = repository.get("remote", "origin")
    status = git(checkout, "status", "--porcelain")
    current = git(checkout, "branch", "--show-current")
    if status:
        return {"status": "dirty", "detail": status.splitlines()}
    if current != branch:
        return {"status": "wrong_branch", "expected": branch, "actual": current}
    try:
        git(checkout, "fetch", "--prune", remote)
    except RuntimeError as exc:
        return {"status": "fetch_failed", "detail": str(exc)}
    tracking = f"{remote}/{branch}"
    try:
        counts = git(checkout, "rev-list", "--left-right", "--count", f"HEAD...{tracking}")
    except RuntimeError as exc:
        return {"status": "missing_remote_branch", "detail": str(exc)}
    ahead, behind = (int(value) for value in counts.split())
    if ahead and behind:
        return {"status": "diverged", "ahead": ahead, "behind": behind}
    if ahead:
        return {"status": "ahead", "ahead": ahead, "behind": behind}
    if behind:
        return {"status": "behind", "ahead": ahead, "behind": behind}
    return {"status": "current", "sha": git(checkout, "rev-parse", "HEAD")}


def command_sync(manifest, apply):
    results = []
    failed = False
    for repository in manifest["repositories"]:
        state = checkout_state(repository)
        state["repository"] = repository["name"]
        if state["status"] == "behind" and apply:
            checkout = Path(repository["checkout"])
            remote = repository.get("remote", "origin")
            branch = repository["branch"]
            pull = subprocess.run(
                ["git", "-C", str(checkout), "pull", "--ff-only", remote, branch],
                stdout=subprocess.PIPE,
                stderr=subprocess.PIPE,
                text=True,
            )
            if pull.returncode:
                state = {
                    "repository": repository["name"],
                    "status": "ff_failed",
                    "detail": pull.stderr.strip(),
                }
                failed = True
            else:
                state = {
                    "repository": repository["name"],
                    "status": "fast_forwarded",
                    "sha": git(checkout, "rev-parse", "HEAD"),
                }
        elif state["status"] != "current":
            failed = True
        results.append(state)
    return emit({"command": "sync", "apply": apply, "repositories": results}, 1 if failed else 0)


def validate_mappings(manifest):
    errors = []
    seen = {}
    seen_repositories = set()
    mirror_root = PurePosixPath(manifest["mirror_root"])
    for repository in manifest["repositories"]:
        name = repository.get("name")
        repository_path = PurePosixPath(name) if isinstance(name, str) else None
        if (
            repository_path is None or repository_path.is_absolute()
            or repository_path.name != name or name in {"", ".", ".."}
        ):
            errors.append({"type": "invalid_repository", "repository": name})
        if name in seen_repositories:
            errors.append({"type": "duplicate_repository", "repository": name})
        seen_repositories.add(name)
        for mapping in repository["mappings"]:
            try:
                mirror = mapping_destination(manifest, repository, mapping)
            except (KeyError, ValueError) as exc:
                errors.append({
                    "type": "invalid_mapping",
                    "repository": repository["name"],
                    "source": mapping.get("source"),
                    "detail": str(exc),
                })
                continue
            destination = PurePosixPath(mirror)
            if destination != mirror_root and mirror_root not in destination.parents:
                errors.append({
                    "type": "outside_mirror_root",
                    "repository": repository["name"],
                    "mirror": mirror,
                })
            previous = seen.get(mirror)
            if previous is not None:
                errors.append({
                    "type": "destination_collision",
                    "mirror": mirror,
                    "sources": [previous, mapping["source"]],
                })
            seen[mirror] = mapping["source"]
            owners = app_owners(mapping["owner"])
            if not owners:
                errors.append({
                    "type": "missing_ownership",
                    "source": mapping["source"],
                })
            elif len(owners) != 1:
                errors.append({
                    "type": "ambiguous_ownership",
                    "source": mapping["source"],
                    "owners": owners,
                })
    return errors


def source_bytes(checkout: Path, sha: str, source: str):
    result = subprocess.run(
        ["git", "-C", str(checkout), "show", f"{sha}:{source}"],
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
    )
    if result.returncode:
        return None
    return result.stdout


def immutable_sha(repository):
    checkout = Path(repository["checkout"])
    branch = repository["branch"]
    remote_name = repository.get("remote", "origin")
    status = git(checkout, "status", "--porcelain")
    if status:
        raise ValueError(f"{repository['name']}: dirty source checkout")
    current_branch = git(checkout, "branch", "--show-current")
    if current_branch != branch:
        raise ValueError(
            f"{repository['name']}: wrong branch {current_branch!r}; expected {branch!r}"
        )
    git(checkout, "fetch", "--prune", remote_name)
    remote_ref = f"{remote_name}/{branch}"
    head = git(checkout, "rev-parse", "HEAD")
    remote = git(checkout, "rev-parse", remote_ref)
    if len(head) != 40 or head != remote:
        raise ValueError(f"{repository['name']}: checkout HEAD is not current {remote_ref}")
    return head


def discover_candidates(repository, sha, mapped_sources):
    checkout = Path(repository["checkout"])
    candidates = []
    errors = []
    inspected = set()
    for scope in repository.get("scopes", []):
        output = git(checkout, "ls-tree", "-r", "--name-only", sha, "--", scope)
        for source in output.splitlines():
            if not source or PurePosixPath(source).suffix.lower() not in DOCUMENT_SUFFIXES:
                continue
            if source in inspected:
                continue
            inspected.add(source)
            if source in mapped_sources:
                continue
            owners = app_owners(source)
            if len(owners) > 1:
                errors.append({
                    "type": "ambiguous_ownership",
                    "repository": repository["name"],
                    "source": source,
                    "owners": owners,
                })
            elif len(owners) == 1:
                candidates.append({
                    "repository": repository["name"],
                    "source": source,
                    "owner": owners[0],
                    "hierarchy": None,
                    "status": "unmapped_candidate",
                })
    return candidates, errors


def build_plan(manifest, docs_root: Path, state):
    errors = validate_mappings(manifest)
    candidates = []
    actions = []
    source_shas = {}
    state_entries = (state or {}).get("mappings", {})
    for repository in manifest["repositories"]:
        checkout = Path(repository["checkout"])
        try:
            sha = immutable_sha(repository)
        except (RuntimeError, ValueError) as exc:
            errors.append({
                "type": "freshness_error",
                "repository": repository["name"],
                "detail": str(exc),
            })
            continue
        source_shas[repository["name"]] = sha
        mapped_sources = {mapping["source"] for mapping in repository["mappings"]}
        found, discovery_errors = discover_candidates(repository, sha, mapped_sources)
        candidates.extend(found)
        errors.extend(discovery_errors)
        for mapping in repository["mappings"]:
            source = mapping["source"]
            mirror = mapping_destination(manifest, repository, mapping)
            body = source_bytes(checkout, sha, source)
            destination = docs_root / mirror
            baseline = state_entries.get(mirror)
            current_hash = digest(destination.read_bytes()) if destination.exists() else None
            if body is None:
                errors.append({
                    "type": "source_deleted",
                    "repository": repository["name"],
                    "source": source,
                    "mirror": mirror,
                    "retained": destination.exists(),
                })
                continue
            source_hash = digest(body)
            if baseline:
                if current_hash != baseline["mirror_sha256"]:
                    errors.append({
                        "type": "manual_drift",
                        "mirror": mirror,
                        "expected": baseline["mirror_sha256"],
                        "actual": current_hash,
                    })
                    continue
            elif current_hash is not None:
                errors.append({
                    "type": "manual_drift",
                    "mirror": mirror,
                    "expected": None,
                    "actual": current_hash,
                    "detail": "existing destination has no generated baseline",
                })
                continue
            action = "unchanged" if current_hash == source_hash else "write"
            actions.append({
                "action": action,
                "repository": repository["name"],
                "source": source,
                "source_sha": sha,
                "source_sha256": source_hash,
                "mirror": mirror,
                "expected_destination_sha256": current_hash,
                "owner": mapping["owner"],
            })
    summary = {
        "write": sum(item["action"] == "write" for item in actions),
        "unchanged": sum(item["action"] == "unchanged" for item in actions),
        "candidates": len(candidates),
        "errors": len(errors),
    }
    return {
        "version": PLAN_VERSION,
        "source_shas": source_shas,
        "actions": actions,
        "candidates": candidates,
        "errors": errors,
        "summary": summary,
    }


def command_plan(manifest, docs_root, state_path, output):
    report = build_plan(manifest, docs_root, read_json(state_path, {"version": 1, "mappings": {}}))
    if output:
        write_json_atomic(output, report)
    return emit(report, 1 if report["errors"] else 0)


def command_apply(manifest, docs_root, state_path, plan_path):
    plan = read_json(plan_path)
    errors = []
    repositories = {item["name"]: item for item in manifest["repositories"]}
    if not isinstance(plan, dict) or plan.get("version") != PLAN_VERSION:
        errors.append({
            "type": "invalid_plan_version",
            "expected": PLAN_VERSION,
            "actual": plan.get("version") if isinstance(plan, dict) else None,
        })
        plan = plan if isinstance(plan, dict) else {}
    if plan.get("errors"):
        errors.append({"type": "plan_has_errors", "errors": plan["errors"]})

    manifest_errors = validate_mappings(manifest)
    if manifest_errors:
        errors.extend(manifest_errors)

    planned_shas = plan.get("source_shas")
    if not isinstance(planned_shas, dict):
        errors.append({"type": "invalid_source_shas"})
        planned_shas = {}
    unknown_sha_repositories = sorted(set(planned_shas) - set(repositories))
    for name in unknown_sha_repositories:
        errors.append({"type": "unknown_repository", "repository": name})
    missing_sha_repositories = sorted(set(repositories) - set(planned_shas))
    for name in missing_sha_repositories:
        errors.append({"type": "missing_repository_sha", "repository": name})

    current_shas = {}
    for name, repository in repositories.items():
        try:
            actual = immutable_sha(repository)
            current_shas[name] = actual
        except (RuntimeError, ValueError) as exc:
            errors.append({
                "type": "freshness_error",
                "repository": name,
                "detail": str(exc),
            })
            continue
        expected = planned_shas.get(name)
        if expected != actual:
            errors.append({
                "type": "stale_source_sha",
                "repository": name,
                "planned": expected,
                "head": actual,
            })

    docs_root_resolved = docs_root.resolve()
    mirror_root = docs_root / manifest["mirror_root"]
    mirror_root_resolved = mirror_root.resolve()
    try:
        mirror_root_resolved.relative_to(docs_root_resolved)
    except ValueError:
        errors.append({
            "type": "outside_docs_root",
            "mirror_root": manifest["mirror_root"],
        })

    allowed = {}
    for repository in manifest["repositories"]:
        for mapping in repository["mappings"]:
            mirror = mapping_destination(manifest, repository, mapping)
            key = (
                repository["name"],
                mapping["source"],
                mirror,
                mapping["owner"],
            )
            allowed[key] = mapping

    actions = plan.get("actions")
    if not isinstance(actions, list):
        errors.append({"type": "invalid_actions"})
        actions = []
    seen_destinations = set()
    seen_actions = set()
    validated_actions = []
    required_action_fields = {
        "action",
        "repository",
        "source",
        "source_sha",
        "source_sha256",
        "mirror",
        "expected_destination_sha256",
        "owner",
    }
    for action in actions:
        if not isinstance(action, dict):
            errors.append({"type": "invalid_action", "action": action})
            continue
        missing_fields = sorted(required_action_fields - set(action))
        if missing_fields:
            errors.append({
                "type": "invalid_action",
                "missing_fields": missing_fields,
            })
            continue
        repository_name = action.get("repository")
        action_name = action.get("action")
        mirror = action.get("mirror")
        if repository_name not in repositories:
            errors.append({"type": "unknown_repository", "repository": repository_name})
        if action_name not in {"write", "unchanged"}:
            errors.append({"type": "unknown_action", "action": action_name})
        key = (
            repository_name,
            action.get("source"),
            mirror,
            action.get("owner"),
        )
        if key not in allowed:
            errors.append({
                "type": "non_manifest_action",
                "repository": repository_name,
                "source": action.get("source"),
                "mirror": mirror,
                "owner": action.get("owner"),
            })
        action_key = (action_name, key)
        if mirror in seen_destinations:
            errors.append({"type": "duplicate_destination", "mirror": mirror})
        if action_key in seen_actions:
            errors.append({"type": "duplicate_action", "mirror": mirror})
        seen_destinations.add(mirror)
        seen_actions.add(action_key)
        if isinstance(mirror, str):
            destination = docs_root / mirror
            try:
                destination.relative_to(mirror_root)
                destination.resolve().relative_to(mirror_root_resolved)
            except ValueError:
                errors.append({"type": "outside_mirror_root", "mirror": mirror})
            else:
                validated_actions.append((action, destination))

    prepared = []
    for action, destination in validated_actions:
        current_hash = digest(destination.read_bytes()) if destination.exists() else None
        if current_hash != action["expected_destination_sha256"]:
            errors.append({
                "type": "manual_drift",
                "mirror": action["mirror"],
                "expected": action["expected_destination_sha256"],
                "actual": current_hash,
            })
            continue
        repository = repositories.get(action["repository"])
        if repository is None or action.get("source_sha") != current_shas.get(action["repository"]):
            continue
        body = source_bytes(Path(repository["checkout"]), action["source_sha"], action["source"])
        if body is None or digest(body) != action["source_sha256"]:
            errors.append({
                "type": "stale_source_sha",
                "repository": action["repository"],
                "source": action["source"],
            })
            continue
        prepared.append((action, destination, body))
    if errors:
        return emit({"command": "apply", "applied": 0, "errors": errors}, 1)
    state = read_json(state_path, {"version": 1, "generated": True, "mappings": {}})
    applied = 0
    for action, destination, body in prepared:
        if action["action"] == "write":
            destination.parent.mkdir(parents=True, exist_ok=True)
            with tempfile.NamedTemporaryFile(dir=destination.parent, delete=False) as handle:
                handle.write(body)
                temporary = Path(handle.name)
            os.replace(temporary, destination)
            applied += 1
        state["mappings"][action["mirror"]] = {
            "mirror_sha256": action["source_sha256"],
            "source": action["source"],
            "source_sha": action["source_sha"],
            "repository": action["repository"],
        }
    write_json_atomic(state_path, state)
    return emit({"command": "apply", "applied": applied, "errors": []}, 0)


def parser():
    result = argparse.ArgumentParser()
    result.add_argument("--manifest", type=Path, required=True)
    result.add_argument("--docs-root", type=Path, default=Path.cwd())
    result.add_argument("--state", type=Path)
    subcommands = result.add_subparsers(dest="command", required=True)
    sync = subcommands.add_parser("sync")
    sync.add_argument("--apply", action="store_true")
    plan = subcommands.add_parser("plan")
    plan.add_argument("--output", type=Path)
    apply = subcommands.add_parser("apply")
    apply.add_argument("--plan", type=Path, required=True)
    return result


def main():
    args = parser().parse_args()
    try:
        manifest = load_manifest(args.manifest)
        state_path = args.state or args.manifest.with_name("state.json")
        if args.command == "sync":
            return command_sync(manifest, args.apply)
        if args.command == "plan":
            return command_plan(manifest, args.docs_root, state_path, args.output)
        return command_apply(manifest, args.docs_root, state_path, args.plan)
    except (OSError, RuntimeError, ValueError, json.JSONDecodeError) as exc:
        return emit({"errors": [{"type": "tool_error", "detail": str(exc)}]}, 2)


if __name__ == "__main__":
    sys.exit(main())
