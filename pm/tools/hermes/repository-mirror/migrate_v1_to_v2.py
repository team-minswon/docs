#!/usr/bin/env python3
"""One-time v1 manifest/state to v2 schema migration."""

from __future__ import annotations

import argparse
import hashlib
import json
import os
import re
import tempfile
from pathlib import Path, PurePosixPath


APP_RE = re.compile(r"APP-\d+", re.IGNORECASE)


def canonical_hash(value) -> str:
    body = json.dumps(
        value, ensure_ascii=False, sort_keys=True, separators=(",", ":")
    ).encode("utf-8")
    return hashlib.sha256(body).hexdigest()


def write_json_atomic(path: Path, value) -> None:
    body = (json.dumps(value, ensure_ascii=False, indent=2, sort_keys=True) + "\n").encode()
    path.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as handle:
        handle.write(body)
        temporary = Path(handle.name)
    os.replace(temporary, path)


def _json_body(value) -> bytes:
    return (json.dumps(value, ensure_ascii=False, indent=2, sort_keys=True) + "\n").encode()


def write_schema_transaction(entries) -> None:
    entries = [(Path(path), value) for path, value in entries]
    if len({path.resolve() for path, _ in entries}) != len(entries):
        raise ValueError("schema transaction paths must be unique")
    originals = {
        path: path.read_bytes() if path.exists() else None
        for path, _ in entries
    }
    temporaries = {}
    try:
        for path, value in entries:
            path.parent.mkdir(parents=True, exist_ok=True)
            with tempfile.NamedTemporaryFile(
                prefix=".migration-", dir=path.parent, delete=False
            ) as handle:
                handle.write(_json_body(value))
                temporaries[path] = Path(handle.name)
        committed = []
        try:
            for path, _ in entries:
                os.replace(temporaries[path], path)
                committed.append(path)
        except BaseException:
            for path in reversed(committed):
                original = originals[path]
                if original is None:
                    path.unlink(missing_ok=True)
                else:
                    with tempfile.NamedTemporaryFile(
                        prefix=".rollback-", dir=path.parent, delete=False
                    ) as handle:
                        handle.write(original)
                        rollback = Path(handle.name)
                    os.replace(rollback, path)
            raise
    finally:
        for temporary in temporaries.values():
            temporary.unlink(missing_ok=True)


def _validated_destination(current_root, repository, owner, target_name):
    repository_path = PurePosixPath(repository)
    if (
        repository_path.is_absolute()
        or repository_path.name != repository
        or repository in {"", ".", ".."}
    ):
        raise ValueError("unsafe repository name")
    owners = {value.upper() for value in APP_RE.findall(owner)}
    if len(owners) != 1 or next(iter(owners)) != owner.upper():
        raise ValueError("unsafe owner")
    target = PurePosixPath(target_name)
    if target.is_absolute() or target.name != target_name or target_name in {"", ".", ".."}:
        raise ValueError("unsafe target_name")
    return str(PurePosixPath(current_root) / repository / owner.upper() / target_name)


def _validate_repository_name(repository):
    path = PurePosixPath(repository)
    if path.is_absolute() or path.name != repository or repository in {"", ".", ".."}:
        raise ValueError("unsafe repository name")


def convert(manifest, state):
    if manifest.get("version") == 2:
        seen = set()
        repositories = {}
        mapping_count = 0
        missing_sources = 0
        for repository in manifest["repositories"]:
            _validate_repository_name(repository["name"])
            shas = set()
            for mapping in repository["mappings"]:
                mapping_count += 1
                destination = _validated_destination(
                    manifest["current_root"], repository["name"],
                    mapping["owner"], mapping["target_name"],
                )
                if destination in seen:
                    raise ValueError(f"destination collision: {destination}")
                seen.add(destination)
                baseline = (state or {}).get("mappings", {}).get(destination)
                if baseline is None:
                    missing_sources += 1
                elif baseline.get("source_sha"):
                    shas.add(baseline["source_sha"])
            if len(shas) > 1:
                raise ValueError(f"{repository['name']}: state has inconsistent source SHAs")
            repositories[repository["name"]] = {
                "last_synced_sha": next(iter(shas), None)
            }
        latest = {
            "version": 1,
            "generated": True,
            "last_successful_run": None,
            "manifest_sha256": canonical_hash(manifest),
            "repositories": repositories,
        }
        report = {
            "version": 1, "mode": "check", "mappings": mapping_count,
            "collisions": 0, "missing_sources": missing_sources,
        }
        return manifest, state, latest, report
    if manifest.get("version") != 1:
        raise ValueError("migration input manifest must be version 1")
    mirror_root = manifest["mirror_root"]
    current_root = str(PurePosixPath(mirror_root) / "current")
    converted = {key: value for key, value in manifest.items() if key != "version"}
    converted.update({
        "version": 2,
        "current_root": current_root,
        "timezone": manifest.get("timezone", "Asia/Seoul"),
    })
    converted_repositories = []
    converted_state = {
        "version": 2,
        "generated": True,
        "mappings": {},
        "note": "v2 destination baseline; legacy_mirror is removed after layout migration",
    }
    checkpoints = {}
    seen = {}
    missing_sources = 0
    mapping_count = 0
    for repository in manifest["repositories"]:
        _validate_repository_name(repository["name"])
        new_repository = {key: value for key, value in repository.items() if key != "mappings"}
        new_mappings = []
        repository_shas = set()
        for mapping in repository["mappings"]:
            mapping_count += 1
            target_name = PurePosixPath(mapping["mirror"]).name
            new_mapping = {
                "owner": mapping["owner"],
                "source": mapping["source"],
                "target_name": target_name,
            }
            destination = _validated_destination(
                current_root, repository["name"], mapping["owner"], target_name,
            )
            if destination in seen:
                raise ValueError(
                    f"destination collision: {destination}: "
                    f"{seen[destination]} and {mapping['source']}"
                )
            seen[destination] = mapping["source"]
            baseline = (state or {}).get("mappings", {}).get(mapping["mirror"])
            if baseline is None:
                missing_sources += 1
            else:
                new_baseline = dict(baseline)
                new_baseline["legacy_mirror"] = mapping["mirror"]
                converted_state["mappings"][destination] = new_baseline
                if baseline.get("source_sha"):
                    repository_shas.add(baseline["source_sha"])
            new_mappings.append(new_mapping)
        if len(repository_shas) > 1:
            raise ValueError(f"{repository['name']}: state has inconsistent source SHAs")
        checkpoints[repository["name"]] = {
            "last_synced_sha": next(iter(repository_shas), None)
        }
        new_repository["mappings"] = new_mappings
        converted_repositories.append(new_repository)
    converted["repositories"] = converted_repositories
    latest = {
        "version": 1,
        "generated": True,
        "last_successful_run": None,
        "manifest_sha256": canonical_hash(converted),
        "repositories": checkpoints,
    }
    report = {
        "version": 1,
        "mode": "check",
        "mappings": mapping_count,
        "collisions": 0,
        "missing_sources": missing_sources,
    }
    return converted, converted_state, latest, report


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--manifest", required=True, type=Path)
    parser.add_argument("--state", required=True, type=Path)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--check", action="store_true")
    mode.add_argument("--write", action="store_true")
    parser.add_argument("--latest", type=Path)
    parser.add_argument("--report", type=Path)
    args = parser.parse_args()
    manifest = json.loads(args.manifest.read_text(encoding="utf-8"))
    state = json.loads(args.state.read_text(encoding="utf-8"))
    converted, converted_state, latest, report = convert(manifest, state)
    if args.write:
        if manifest.get("version") == 2:
            raise ValueError("manifest is already version 2; --write is one-time only")
        write_schema_transaction([
            (args.manifest, converted),
            (args.state, converted_state),
            (args.latest or Path(converted["mirror_root"]) / "latest.json", latest),
        ])
        report["mode"] = "write"
    if args.report:
        write_json_atomic(args.report, report)
    print(json.dumps(report, ensure_ascii=False, indent=2, sort_keys=True))
    return 1 if report["missing_sources"] else 0


if __name__ == "__main__":
    raise SystemExit(main())
