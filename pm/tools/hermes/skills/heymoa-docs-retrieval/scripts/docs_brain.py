#!/usr/bin/env python3
"""Read a pinned Git revision as the Hermes docs brain."""

from __future__ import annotations

import argparse
import hashlib
import json
import subprocess
import sys
from pathlib import Path, PurePosixPath


TEXT_SUFFIXES = {".md", ".mdx", ".txt", ".rst", ".adoc", ".html", ".yaml", ".yml", ".json", ".toml"}
EXCLUDED_PARTS = {".git", ".superpowers", ".ua", ".understand-anything", "node_modules", "__pycache__"}


class BrainError(ValueError):
    pass


def git(repo: Path, *arguments: str, check: bool = True) -> subprocess.CompletedProcess[str]:
    return subprocess.run(
        ["git", "-C", str(repo), *arguments],
        check=check,
        capture_output=True,
        text=True,
    )


def resolve_revision(repo: Path, ref: str) -> str:
    completed = git(repo, "rev-parse", f"{ref}^{{commit}}", check=False)
    revision = completed.stdout.strip()
    if completed.returncode or len(revision) != 40:
        raise BrainError(f"ref를 commit으로 고정할 수 없습니다: {ref}")
    return revision


def tracked_text_paths(repo: Path, revision: str) -> list[str]:
    output = git(repo, "ls-tree", "-r", "--name-only", revision).stdout
    paths = []
    for raw in output.splitlines():
        path = PurePosixPath(raw)
        if any(part in EXCLUDED_PARTS for part in path.parts):
            continue
        if path.suffix.lower() in TEXT_SUFFIXES:
            paths.append(raw)
    return paths


def read_blob(repo: Path, revision: str, path: str) -> str:
    normalized = PurePosixPath(path)
    if normalized.is_absolute() or ".." in normalized.parts:
        raise BrainError("path는 repository 내부 상대 경로여야 합니다")
    completed = git(repo, "show", f"{revision}:{normalized.as_posix()}", check=False)
    if completed.returncode:
        raise BrainError(f"고정 revision에 문서가 없습니다: {path}")
    return completed.stdout


def blob_sha(repo: Path, revision: str, path: str) -> str:
    return git(repo, "rev-parse", f"{revision}:{path}").stdout.strip()


def snapshot(repo: Path, ref: str, provisional: int | None) -> dict[str, object]:
    revision = resolve_revision(repo, ref)
    result: dict[str, object] = {
        "repository": str(repo.resolve()),
        "revision": revision,
        "status": "PROVISIONAL" if provisional is not None else "OFFICIAL",
    }
    if provisional is not None:
        result["pullRequest"] = provisional
    return result


def retrieve(repo: Path, revision: str, query: str, limit: int) -> dict[str, object]:
    revision = resolve_revision(repo, revision)
    terms = [term.casefold() for term in query.split() if term.strip()]
    routes = [path for path in tracked_text_paths(repo, revision) if PurePosixPath(path).name == "INDEX.md"]
    documents = []
    for path in tracked_text_paths(repo, revision):
        content = read_blob(repo, revision, path)
        folded = content.casefold()
        score = sum(folded.count(term) for term in terms)
        if score == 0:
            continue
        first_line = next((index for index, line in enumerate(content.splitlines(), 1) if any(t in line.casefold() for t in terms)), 1)
        lines = content.splitlines()
        excerpt = "\n".join(lines[max(0, first_line - 2) : first_line + 2])
        documents.append(
            {
                "path": path,
                "blobSha": blob_sha(repo, revision, path),
                "title": next((line.lstrip("# ").strip() for line in lines if line.startswith("#")), path),
                "excerpt": excerpt,
                "lineStart": max(1, first_line - 1),
                "lineEnd": min(len(lines), first_line + 2),
                "score": score,
            }
        )
    documents.sort(key=lambda item: (-int(item["score"]), str(item["path"])))
    return {
        "revision": revision,
        "status": "OFFICIAL",
        "query": query,
        "routes": sorted(routes),
        "documents": documents[:limit],
    }


def read(repo: Path, revision: str, path: str) -> dict[str, object]:
    revision = resolve_revision(repo, revision)
    content = read_blob(repo, revision, path)
    return {
        "path": path,
        "revision": revision,
        "blobSha": blob_sha(repo, revision, path),
        "content": content,
    }


def health(repo: Path, ref: str) -> dict[str, object]:
    revision = resolve_revision(repo, ref)
    paths = tracked_text_paths(repo, revision)
    return {
        "backend": "git",
        "revision": revision,
        "freshness": "pinned",
        "trackedTextDocuments": len(paths),
        "fingerprint": hashlib.sha256("\n".join(paths).encode()).hexdigest(),
    }


def parser() -> argparse.ArgumentParser:
    root = argparse.ArgumentParser(description=__doc__)
    root.add_argument("--repo", type=Path, required=True)
    commands = root.add_subparsers(dest="command", required=True)
    snap = commands.add_parser("snapshot")
    snap.add_argument("--ref", default="refs/remotes/origin/main")
    snap.add_argument("--provisional", type=int)
    search = commands.add_parser("retrieve")
    search.add_argument("--revision", required=True)
    search.add_argument("--query", required=True)
    search.add_argument("--limit", type=int, default=8)
    source = commands.add_parser("read")
    source.add_argument("--revision", required=True)
    source.add_argument("--path", required=True)
    check = commands.add_parser("health")
    check.add_argument("--ref", default="refs/remotes/origin/main")
    return root


def main(argv: list[str] | None = None) -> int:
    try:
        args = parser().parse_args(argv)
        if args.command == "snapshot":
            result = snapshot(args.repo, args.ref, args.provisional)
        elif args.command == "retrieve":
            result = retrieve(args.repo, args.revision, args.query, args.limit)
        elif args.command == "read":
            result = read(args.repo, args.revision, args.path)
        else:
            result = health(args.repo, args.ref)
        print(json.dumps(result, ensure_ascii=False, sort_keys=True))
        return 0
    except (BrainError, OSError, subprocess.SubprocessError) as error:
        print(json.dumps({"error": str(error)}, ensure_ascii=False), file=sys.stderr)
        return 2


if __name__ == "__main__":
    raise SystemExit(main())
