#!/usr/bin/env python3
"""One-time hierarchical mirror layout migration; dry-run by default."""

from __future__ import annotations

import argparse
import hashlib
import json
import os
import tempfile
from pathlib import Path, PurePosixPath


def digest(body: bytes) -> str:
    return hashlib.sha256(body).hexdigest()


def write_json_atomic(path: Path, value) -> None:
    body = (json.dumps(value, ensure_ascii=False, indent=2, sort_keys=True) + "\n").encode()
    path.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as handle:
        handle.write(body)
        temporary = Path(handle.name)
    os.replace(temporary, path)


def _contained(root: Path, path: Path) -> bool:
    try:
        path.resolve().relative_to(root.resolve())
        return True
    except ValueError:
        return False


def build_layout_plan(docs_root: Path, manifest, state):
    if manifest.get("version") != 2 or state.get("version") != 2:
        raise ValueError("layout migration requires v2 manifest and state")
    mirror_root = docs_root / manifest["mirror_root"]
    actions = []
    errors = []
    legacy_directories = set()
    allowed_destinations = set()
    for repository in manifest.get("repositories", []):
        name = repository.get("name")
        repository_path = PurePosixPath(name) if isinstance(name, str) else None
        if (
            repository_path is None or repository_path.is_absolute()
            or repository_path.name != name or name in {"", ".", ".."}
        ):
            errors.append({"type": "unsafe_repository", "repository": name})
            continue
        for mapping in repository.get("mappings", []):
            owner = mapping.get("owner")
            target_name = mapping.get("target_name")
            target = PurePosixPath(target_name) if isinstance(target_name, str) else None
            if (
                not isinstance(owner, str) or not owner.startswith("APP-")
                or not owner[4:].isdigit() or owner != owner.upper()
                or target is None or target.is_absolute()
                or target.name != target_name or target_name in {"", ".", ".."}
            ):
                errors.append({"type": "unsafe_mapping", "repository": name, "owner": owner})
                continue
            destination = str(
                PurePosixPath(manifest["current_root"]) / name / owner / target_name
            )
            if destination in allowed_destinations:
                errors.append({"type": "destination_collision", "destination": destination})
            allowed_destinations.add(destination)
    for destination, baseline in state.get("mappings", {}).items():
        if destination not in allowed_destinations:
            errors.append({"type": "non_manifest_state", "destination": destination})
            continue
        legacy = baseline.get("legacy_mirror")
        if not legacy:
            destination_path = docs_root / destination
            if not _contained(mirror_root, destination_path):
                errors.append({"type": "outside_mirror_root", "destination": destination})
            elif not destination_path.is_file():
                errors.append({"type": "missing_destination", "destination": destination})
            elif digest(destination_path.read_bytes()) != baseline.get("mirror_sha256"):
                errors.append({"type": "byte_mismatch", "destination": destination})
            continue
        source_path = docs_root / legacy
        destination_path = docs_root / destination
        if not _contained(mirror_root, source_path) or not _contained(mirror_root, destination_path):
            errors.append({"type": "outside_mirror_root", "source": legacy, "destination": destination})
            continue
        if not source_path.is_file():
            errors.append({"type": "missing_source", "source": legacy})
            continue
        actual_hash = digest(source_path.read_bytes())
        if actual_hash != baseline.get("mirror_sha256"):
            errors.append({
                "type": "byte_mismatch", "source": legacy,
                "expected": baseline.get("mirror_sha256"), "actual": actual_hash,
            })
            continue
        if destination_path.exists() and digest(destination_path.read_bytes()) != actual_hash:
            errors.append({"type": "destination_collision", "destination": destination})
            continue
        actions.append({
            "action": "move",
            "source": legacy,
            "destination": destination,
            "sha256": actual_hash,
        })
        legacy_directories.add(source_path.parent)
    missing_state = sorted(allowed_destinations - set(state.get("mappings", {})))
    for destination in missing_state:
        errors.append({"type": "missing_state", "destination": destination})
    current_root = (docs_root / manifest["current_root"]).resolve()
    for index in sorted((docs_root / manifest["mirror_root"]).glob("*/**/INDEX.md")):
        if current_root == index.resolve() or current_root in index.resolve().parents:
            continue
        # Only generated navigation on a path that contains a mapped legacy body
        # belongs to this migration. Unrelated INDEX.md files under mirror_root
        # must never be swept up by the recursive glob.
        if not any(index.parent == directory or index.parent in directory.parents
                   for directory in legacy_directories):
            continue
        actions.append({
            "action": "delete_index",
            "path": str(index.relative_to(docs_root)),
            "sha256": digest(index.read_bytes()),
        })
    return {
        "version": 1,
        "manifest_sha256": digest(
            json.dumps(manifest, ensure_ascii=False, sort_keys=True, separators=(",", ":")).encode()
        ),
        "actions": actions,
        "errors": errors,
        "summary": {
            "move": sum(item["action"] == "move" for item in actions),
            "delete_index": sum(item["action"] == "delete_index" for item in actions),
            "errors": len(errors),
        },
    }


def apply_layout_plan(docs_root: Path, manifest, state, plan, state_path: Path | None = None):
    if plan.get("version") != 1 or plan.get("errors"):
        raise ValueError("invalid or failed layout plan")
    expected_manifest_hash = digest(
        json.dumps(manifest, ensure_ascii=False, sort_keys=True, separators=(",", ":")).encode()
    )
    if plan.get("manifest_sha256") != expected_manifest_hash:
        raise ValueError("tampered plan manifest hash")
    expected_plan = build_layout_plan(docs_root, manifest, state)
    if expected_plan["errors"] or plan.get("actions") != expected_plan["actions"]:
        raise ValueError("layout actions do not exactly match current manifest and state")
    mirror_root = docs_root / manifest["mirror_root"]
    prepared = []
    action_keys = set()
    for action in plan.get("actions", []):
        if action.get("action") == "move":
            source = docs_root / action["source"]
            destination = docs_root / action["destination"]
            paths = (source, destination)
        elif action.get("action") == "delete_index":
            if PurePosixPath(action.get("path", "")).name != "INDEX.md":
                raise ValueError("layout deletion is restricted to legacy INDEX.md")
            source = docs_root / action["path"]
            destination = None
            paths = (source,)
        else:
            raise ValueError("unknown layout action")
        action_key = (
            action["action"],
            action.get("source") or action.get("path"),
            action.get("destination"),
        )
        if action_key in action_keys:
            raise ValueError("duplicate layout action")
        action_keys.add(action_key)
        if any(not _contained(mirror_root, path) for path in paths):
            raise ValueError("layout action escapes mirror root")
        if not source.is_file() or digest(source.read_bytes()) != action.get("sha256"):
            raise ValueError("layout source changed after planning")
        prepared.append((action, source, destination))
    snapshots = {}
    state_before = state_path.read_bytes() if state_path and state_path.exists() else None
    created_directories = []
    for _, source, destination in prepared:
        for path in (source, destination):
            if path is not None and path not in snapshots:
                snapshots[path] = path.read_bytes() if path.is_file() else None
    try:
        for action, source, destination in prepared:
            if action["action"] == "move":
                missing = []
                parent = destination.parent
                while not parent.exists() and _contained(mirror_root, parent):
                    missing.append(parent)
                    parent = parent.parent
                destination.parent.mkdir(parents=True, exist_ok=True)
                created_directories.extend(missing)
                os.replace(source, destination)
                if digest(destination.read_bytes()) != action["sha256"]:
                    raise RuntimeError("post-move byte verification failed")
            else:
                source.unlink()
        for action, _, destination in prepared:
            if action["action"] == "move":
                if not destination.is_file() or digest(destination.read_bytes()) != action["sha256"]:
                    raise RuntimeError("layout verification failed")
        migrated_state = json.loads(json.dumps(state))
        for baseline in migrated_state["mappings"].values():
            baseline.pop("legacy_mirror", None)
        if state_path:
            write_json_atomic(state_path, migrated_state)
        state.clear()
        state.update(migrated_state)
    except BaseException:
        for path, body in snapshots.items():
            if body is None:
                if path.exists():
                    path.unlink()
            else:
                path.parent.mkdir(parents=True, exist_ok=True)
                with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as handle:
                    handle.write(body)
                    temporary = Path(handle.name)
                os.replace(temporary, path)
        for directory in sorted(set(created_directories), key=lambda item: len(item.parts), reverse=True):
            try:
                directory.rmdir()
            except OSError:
                pass
        if state_path:
            if state_before is None:
                state_path.unlink(missing_ok=True)
            else:
                state_path.parent.mkdir(parents=True, exist_ok=True)
                with tempfile.NamedTemporaryFile(dir=state_path.parent, delete=False) as handle:
                    handle.write(state_before)
                    temporary = Path(handle.name)
                os.replace(temporary, state_path)
        raise
    return len(prepared)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--manifest", required=True, type=Path)
    parser.add_argument("--state", required=True, type=Path)
    parser.add_argument("--docs-root", type=Path, default=Path.cwd())
    parser.add_argument("--output", type=Path)
    parser.add_argument("--apply", action="store_true")
    args = parser.parse_args()
    manifest = json.loads(args.manifest.read_text(encoding="utf-8"))
    state = json.loads(args.state.read_text(encoding="utf-8"))
    plan = build_layout_plan(args.docs_root, manifest, state)
    if args.output:
        write_json_atomic(args.output, plan)
    if args.apply:
        if plan["errors"]:
            print(json.dumps(plan, ensure_ascii=False, indent=2, sort_keys=True))
            return 1
        apply_layout_plan(args.docs_root, manifest, state, plan, args.state)
    print(json.dumps(plan, ensure_ascii=False, indent=2, sort_keys=True))
    return 1 if plan["errors"] else 0


if __name__ == "__main__":
    raise SystemExit(main())
