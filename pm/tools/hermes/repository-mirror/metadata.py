#!/usr/bin/env python3
"""Deterministic repository mirror catalog, ledger, and INDEX generation."""

from __future__ import annotations

import argparse
import hashlib
import json
import os
import tempfile
from pathlib import Path, PurePosixPath

import linear_hierarchy

def json_bytes(value) -> bytes:
    return (json.dumps(value, ensure_ascii=False, sort_keys=True, indent=2) + "\n").encode()


def atomic_write(path: Path, body: bytes) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(dir=path.parent, delete=False) as handle:
        handle.write(body)
        temporary = Path(handle.name)
    os.replace(temporary, path)


def manifest_hash(manifest) -> str:
    raw = json.dumps(manifest, ensure_ascii=False, sort_keys=True,
                     separators=(",", ":")).encode()
    return hashlib.sha256(raw).hexdigest()


def build_catalog(manifest: dict, raw_issues: list[dict]) -> dict:
    owners = {mapping["owner"] for repo in manifest["repositories"]
              for mapping in repo["mappings"]}
    normalized = {}
    for raw in raw_issues:
        node = linear_hierarchy.normalize_issue(raw)
        identifier = node["identifier"]
        if identifier in normalized:
            raise linear_hierarchy.HierarchyError(
                f"duplicate identifier: {identifier}")
        normalized[identifier] = dict(raw)
    missing = sorted(owners - normalized.keys())
    if missing:
        raise linear_hierarchy.HierarchyError(
            "missing/inaccessible issue: " + ", ".join(missing))
    retained = set(owners)
    queue = sorted(owners)
    while queue:
        identifier = queue.pop()
        parent = linear_hierarchy.normalize_issue(normalized[identifier])["parent"]
        if not parent:
            continue
        if parent not in normalized:
            raise linear_hierarchy.HierarchyError(
                f"missing/inaccessible parent: {identifier} -> {parent}")
        if parent not in retained:
            retained.add(parent)
            queue.append(parent)
    graph = linear_hierarchy.build_graph(
        [normalized[identifier] for identifier in sorted(retained)],
        required=owners)
    issues = {}
    services = sorted(repo["name"] for repo in manifest["repositories"])
    for identifier, node in graph.items():
        issues[identifier] = {
            **node,
            "documents": {service: [] for service in services},
        }
    for repo in sorted(manifest["repositories"], key=lambda item: item["name"]):
        service = repo["name"]
        for mapping in sorted(repo["mappings"], key=lambda item: (
                item["owner"], item["target_name"], item["source"])):
            owner = mapping["owner"]
            current = str(PurePosixPath(manifest["current_root"]).relative_to(
                PurePosixPath(manifest["mirror_root"])) / service / owner /
                          mapping["target_name"])
            issues[owner]["documents"][service].append({
                "source": mapping["source"], "current": current,
            })
    return {
        "version": 1, "generated": True,
        "manifest_sha256": manifest_hash(manifest), "issues": issues,
    }


def catalog_issue_records(manifest: dict, catalog: dict) -> list[dict]:
    """Validate a prior catalog and reconstruct provider-shaped issue records."""
    if (
        not isinstance(catalog, dict) or catalog.get("version") != 1
        or catalog.get("generated") is not True
        or catalog.get("manifest_sha256") != manifest_hash(manifest)
        or not isinstance(catalog.get("issues"), dict)
    ):
        raise ValueError("missing, malformed, or stale catalog")
    records = []
    for identifier, node in catalog["issues"].items():
        if not isinstance(node, dict) or node.get("identifier") != identifier:
            raise ValueError("malformed catalog issue")
        records.append({
            "id": identifier, "title": node.get("title", ""),
            "parentId": node.get("parent"), "status": node.get("status"),
            "statusType": node.get("status_type"),
            "updatedAt": node.get("linear_updated_at"),
            "archivedAt": node.get("archived_at"), "url": node.get("url"),
        })
    # This validates required owners, parents, cycles, and derived graph fields.
    expected = build_catalog(manifest, records)
    if expected != catalog:
        raise ValueError("malformed or stale catalog graph/documents")
    return records


def merge_issue_records(existing: list[dict], changed: list[dict]) -> list[dict]:
    merged = {
        linear_hierarchy.normalize_issue(item)["identifier"]: dict(item)
        for item in existing
    }
    for item in changed:
        merged[linear_hierarchy.normalize_issue(item)["identifier"]] = dict(item)
    return [merged[key] for key in sorted(merged)]


def validate_metadata(manifest: dict, state: dict, catalog: dict, mirror_root: Path) -> None:
    """Validate complete graph, expected document set, links, and current bytes."""
    records = catalog_issue_records(manifest, catalog)
    linear_hierarchy.build_graph(records, {
        mapping["owner"] for repo in manifest["repositories"]
        for mapping in repo["mappings"]
    })
    expected = {}
    for repo in manifest["repositories"]:
        for mapping in repo["mappings"]:
            relative = str(PurePosixPath(manifest["current_root"]).relative_to(
                PurePosixPath(manifest["mirror_root"])) / repo["name"] /
                           mapping["owner"] / mapping["target_name"])
            expected[relative] = str(PurePosixPath(manifest["current_root"]) /
                                     repo["name"] / mapping["owner"] /
                                     mapping["target_name"])
    linked = {
        doc["current"]
        for node in catalog["issues"].values()
        for documents in node["documents"].values() for doc in documents
    }
    if linked != set(expected):
        raise ValueError("catalog document coverage mismatch")
    state_mappings = state.get("mappings")
    if not isinstance(state_mappings, dict) or set(state_mappings) != {
            value for value in expected.values()}:
        raise ValueError("state destination coverage mismatch")
    current_root = mirror_root / PurePosixPath(manifest["current_root"]).relative_to(
        PurePosixPath(manifest["mirror_root"]))
    actual_paths = set()
    symlinks = set()
    if current_root.exists():
        for path in current_root.rglob("*"):
            relative = str(path.relative_to(mirror_root))
            if path.is_symlink():
                symlinks.add(relative)
                actual_paths.add(relative)
            elif path.is_file():
                actual_paths.add(relative)
    if symlinks:
        raise ValueError("symlink under current root: " + ", ".join(sorted(symlinks)))
    if actual_paths != set(expected):
        raise ValueError("current destination coverage mismatch")
    for relative, state_key in expected.items():
        destination = mirror_root / relative
        entry = state_mappings.get(state_key)
        if not destination.is_file() or destination.is_symlink() or not isinstance(entry, dict):
            raise ValueError(f"missing expected current destination: {relative}")
        actual = hashlib.sha256(destination.read_bytes()).hexdigest()
        if actual != entry.get("mirror_sha256"):
            raise ValueError(f"current destination hash mismatch: {relative}")


def build_latest(manifest, heads, window_end, run_date=None):
    return {
        "version": 1, "generated": True, "last_successful_run": run_date,
        "manifest_sha256": manifest_hash(manifest),
        "repositories": {name: {"last_synced_sha": sha}
                         for name, sha in sorted(heads.items())},
        "linear": {"team": "APP", "last_synced_at": window_end},
    }


def build_run(run_date, started_at, manifest, repositories, changes, status="changed",
              linear=None):
    linear = linear or {
        "base_checkpoint": None, "window_end": None, "changed_identifiers": [],
    }
    changed_identifiers = sorted(linear.get("changed_identifiers", []))
    hierarchy_only = bool(changed_identifiers) and not any(
        item.get("type") == "updated" for item in changes)
    explanation = linear.get("explanation")
    if hierarchy_only and (not isinstance(explanation, str) or not explanation.strip()):
        raise ValueError("hierarchy-only run requires a non-empty explanation")
    return {
        "version": 1, "run_date": run_date, "timezone": "Asia/Seoul",
        "started_at": started_at, "status": status,
        "repositories": repositories, "manifest_sha256": manifest_hash(manifest),
        "linear": {
            "base_checkpoint": linear.get("base_checkpoint"),
            "window_end": linear.get("window_end"),
            "changed_identifiers": changed_identifiers,
            "explanation": explanation,
        },
        "summary": {
            "write": sum(item.get("type") == "updated" for item in changes),
            "unchanged": 0, "candidates": 0, "errors": 0,
        },
        "changes": sorted(changes, key=lambda item: json.dumps(item, sort_keys=True)),
    }


def render_index(catalog, latest, as_of_date: str) -> str:
    if not isinstance(as_of_date, str) or len(as_of_date) != 10:
        raise ValueError("as_of_date must be YYYY-MM-DD")
    lines = [
        "# Repository mirror", "", "> 갱신일 " + as_of_date, "",
        "이 디렉터리는 생성물이다. `current/` 본문을 직접 수정하지 않는다.", "",
        "- [catalog.json](catalog.json): 전역 APP 계층과 문서",
        "- [latest.json](latest.json): Git/Linear checkpoint",
    ]
    if latest.get("last_successful_run"):
        date = latest["last_successful_run"]
        year, month = date.split("-")[:2]
        lines.append(f"- [최근 run](runs/{year}/{month}/{date}.json)")
    lines += ["", "## 저장소", "",
              "| service | issues | files | source SHA |",
              "|---|---:|---:|---|"]
    services = sorted(latest["repositories"])
    for service in services:
        nodes = [node for node in catalog["issues"].values()
                 if node["documents"].get(service)]
        files = sum(len(node["documents"].get(service, [])) for node in nodes)
        sha = latest["repositories"][service]["last_synced_sha"]
        lines.append(f"| {service} | {len(nodes)} | {files} | `{sha}` |")
    lines += ["", "## APP 계층", ""]
    def emit(identifier, depth=0):
        node = catalog["issues"][identifier]
        docs = [f"[{service}/{Path(doc['current']).name}]({doc['current']})"
                for service in sorted(node["documents"])
                for doc in node["documents"][service]]
        lines.append("  " * depth + f"- `{identifier}` {node['title']}" +
                     (": " + ", ".join(docs) if docs else ""))
        for child in node["children"]:
            emit(child, depth + 1)
    for identifier, node in catalog["issues"].items():
        if node["parent"] is None:
            emit(identifier)
    lines += ["", "조회 예: `python3 pm/tools/hermes/repository-mirror/metadata.py "
              "query --catalog develop/MVP1/decision/mirrors/catalog.json --owner APP-110`", ""]
    return "\n".join(lines)


def bootstrap(manifest, state, snapshot, window_end):
    catalog = build_catalog(manifest, snapshot)
    heads = {}
    for repo in manifest["repositories"]:
        values = {entry["source_sha"] for destination, entry in state["mappings"].items()
                  if entry.get("repository") == repo["name"]}
        if len(values) != 1:
            raise ValueError(f"inconsistent source SHA for {repo['name']}")
        heads[repo["name"]] = values.pop()
    latest = build_latest(manifest, heads, window_end)
    return catalog, latest, render_index(catalog, latest, window_end[:10])


def write_bootstrap_transaction(root: Path, catalog: dict, latest: dict, index: str) -> None:
    paths = [root / "catalog.json", root / "latest.json", root / "INDEX.md"]
    before = {path: path.read_bytes() if path.exists() else None for path in paths}
    expected = [json_bytes(catalog), json_bytes(latest), index.encode()]
    try:
        for path, body in zip(paths, expected):
            atomic_write(path, body)
        for path, body in zip(paths, expected):
            verify_exact_bytes(path, body)
    except BaseException:
        for path, body in before.items():
            if body is None:
                path.unlink(missing_ok=True)
            else:
                atomic_write(path, body)
        raise


def verify_exact_bytes(path: Path, expected: bytes) -> None:
    if path.read_bytes() != expected:
        raise ValueError(f"post-write byte verification failed: {path}")


def main():
    parser = argparse.ArgumentParser()
    sub = parser.add_subparsers(dest="command", required=True)
    initial = sub.add_parser("bootstrap")
    initial.add_argument("--manifest", required=True, type=Path)
    initial.add_argument("--state", required=True, type=Path)
    initial.add_argument("--snapshot", required=True, type=Path)
    initial.add_argument("--mirror-root", type=Path)
    initial.add_argument("--window-end")
    initial.add_argument("--write", action="store_true")
    query = sub.add_parser("query")
    query.add_argument("--catalog", required=True, type=Path)
    query.add_argument("--owner", required=True)
    args = parser.parse_args()
    if args.command == "query":
        value = json.loads(args.catalog.read_text())["issues"].get(args.owner)
        print(json.dumps(value, ensure_ascii=False, sort_keys=True, indent=2))
        return 0 if value else 1
    manifest = json.loads(args.manifest.read_text())
    state = json.loads(args.state.read_text())
    payload = json.loads(args.snapshot.read_text())
    window_end = args.window_end or max(item["updatedAt"] for item in payload["issues"])
    catalog, latest, index = bootstrap(manifest, state, payload["issues"], window_end)
    report = {"status": "ready", "write": args.write, "issues": len(catalog["issues"]),
              "documents": sum(len(v) for n in catalog["issues"].values()
                               for v in n["documents"].values()),
              "window_end": window_end}
    if args.write:
        root = args.mirror_root or Path(manifest["mirror_root"])
        validate_metadata(manifest, state, catalog, root)
        write_bootstrap_transaction(root, catalog, latest, index)
    print(json.dumps(report, ensure_ascii=False, sort_keys=True, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
