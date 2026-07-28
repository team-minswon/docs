#!/usr/bin/env python3
"""Deterministic changed-only daily mirror runner; read-only by default."""

from __future__ import annotations

import argparse
import contextlib
import fcntl
import hashlib
import json
import os
import subprocess
import tempfile
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo

import git_diff
import linear_hierarchy
import metadata

KST = ZoneInfo("Asia/Seoul")
TITLE = "chore: sync repository mirrors for {date}"
BRANCH = "chore/mirror-sync-{date}"


class DailySyncError(RuntimeError):
    pass


@contextlib.contextmanager
def exclusive_lock(path: Path):
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("a+b") as handle:
        try:
            fcntl.flock(handle, fcntl.LOCK_EX | fcntl.LOCK_NB)
        except BlockingIOError as error:
            raise DailySyncError("repository mirror is already running") from error
        yield


class SubprocessRunner:
    def run(self, command, *, cwd=None, check=True, capture_output=True):
        return subprocess.run(command, cwd=cwd, check=check, capture_output=capture_output)


def publication_commands(run_date: str, remote="origin", base="main"):
    title = TITLE.format(date=run_date)
    branch = BRANCH.format(date=run_date)
    return [
        ["git", "switch", "-c", branch],
        ["git", "add", "--",
         "develop/MVP1/decision/mirrors",
         "pm/tools/hermes/repository-mirror/state.json"],
        ["git", "commit", "-m", title],
        ["git", "push", "-u", remote, branch],
        ["gh", "pr", "create", "--base", base, "--head", branch,
         "--title", title, "--body", "Deterministic repository mirror sync."],
    ]


def _git(runner, repo, *args) -> bytes:
    return runner.run(["git", "-C", str(repo), *args]).stdout


def _snapshot(paths):
    return {path: path.read_bytes() if path.exists() else None for path in paths}


def _restore(snapshot):
    for path, body in snapshot.items():
        if body is None:
            path.unlink(missing_ok=True)
        else:
            metadata.atomic_write(path, body)


def _load_object(path: Path, label: str) -> dict:
    try:
        value = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as error:
        raise DailySyncError(f"missing or malformed {label}: {error}") from error
    if not isinstance(value, dict):
        raise DailySyncError(f"malformed {label}")
    return value


def _docs_preflight(runner, docs_root: Path, expected_base: str, apply: bool) -> dict:
    status = _git(runner, docs_root, "status", "--porcelain").decode().strip()
    branch = _git(runner, docs_root, "branch", "--show-current").decode().strip()
    result = {"clean": not bool(status), "branch": branch}
    if apply and status:
        raise DailySyncError("automation docs checkout must be fully clean")
    if apply and branch != expected_base:
        raise DailySyncError(
            f"automation docs checkout must be on {expected_base}; found {branch or 'detached'}")
    if apply:
        _git(runner, docs_root, "fetch", "--prune", "origin", expected_base)
        head = _git(runner, docs_root, "rev-parse", "HEAD").decode().strip()
        remote = _git(runner, docs_root, "rev-parse",
                      f"origin/{expected_base}").decode().strip()
        if head != remote:
            raise DailySyncError("automation docs checkout is not pinned to origin/base")
        result["head"] = head
    return result


def _verify_written(manifest, state, catalog, mirror_root, expected_hashes):
    for path, expected in expected_hashes.items():
        if not path.is_file() or hashlib.sha256(path.read_bytes()).hexdigest() != expected:
            raise DailySyncError(f"post-write hash verification failed: {path}")
    metadata.validate_metadata(manifest, state, catalog, mirror_root)
    # Generated global files must remain parseable before the checkpoint is replaced.
    for path in (mirror_root / "catalog.json",):
        if json.loads(path.read_text(encoding="utf-8")) != catalog:
            raise DailySyncError(f"post-write metadata verification failed: {path}")


def _local_commit(runner, docs_root, run_date):
    title = TITLE.format(date=run_date)
    branch = BRANCH.format(date=run_date)
    exists = runner.run(
        ["git", "-C", str(docs_root), "show-ref", "--verify", "--quiet",
         f"refs/heads/{branch}"], check=False).returncode == 0
    current = _git(runner, docs_root, "branch", "--show-current").decode().strip()
    if current != branch:
        _git(runner, docs_root, "switch", branch if exists else "-c",
             *([] if exists else [branch]))
    _git(runner, docs_root, "add", "--",
         "develop/MVP1/decision/mirrors",
         "pm/tools/hermes/repository-mirror/state.json")
    _git(runner, docs_root, "commit", "-m", title)
    return branch


def _daily_branch_state(runner, docs_root, run_date, expected_base):
    branch = BRANCH.format(date=run_date)
    exists = runner.run(
        ["git", "-C", str(docs_root), "show-ref", "--verify", "--quiet",
         f"refs/heads/{branch}"], check=False).returncode == 0
    if not exists:
        return {"exists": False, "branch": branch}
    ancestor = runner.run(
        ["git", "-C", str(docs_root), "merge-base", "--is-ancestor",
         f"origin/{expected_base}", branch], check=False).returncode == 0
    count = _git(runner, docs_root, "rev-list", "--count",
                 f"origin/{expected_base}..{branch}").decode().strip()
    subject = _git(runner, docs_root, "log", "-1", "--format=%s", branch).decode().strip()
    valid = ancestor and count == "1" and subject == TITLE.format(date=run_date)
    return {"exists": True, "branch": branch, "valid_retry": valid}


def _finish_existing_daily_branch(runner, docs_root, report, run_date, push_pr,
                                  remote, expected_base, local_result):
    branch = BRANCH.format(date=run_date)
    _git(runner, docs_root, "switch", branch)
    if _git(runner, docs_root, "status", "--porcelain").decode().strip():
        raise DailySyncError("existing daily branch is not clean")
    if push_pr:
        try:
            _push_and_pr(runner, docs_root, run_date, branch, remote, expected_base)
        except BaseException as error:
            report.update(status="publish_pending", branch=branch,
                          retry=True, error=str(error))
        else:
            report.update(status="changed", branch=branch, retry=True,
                          published=True, writes=0)
    else:
        report.update(status="changed", branch=branch, retry=True,
                      published=False, writes=0)
    return _finish(report, local_result)


def _restore_git_after_failed_commit(runner, docs_root, original, created_branch):
    """Restore the clean checkout captured after the dedicated apply preflight."""
    _git(runner, docs_root, "reset", "--hard", original["head"])
    current = _git(runner, docs_root, "branch", "--show-current").decode().strip()
    if current != original["branch"]:
        _git(runner, docs_root, "switch", original["branch"])
    _git(runner, docs_root, "reset", "--hard", original["head"])
    if created_branch:
        runner.run(
            ["git", "-C", str(docs_root), "branch", "-D", created_branch],
            check=False)
    head = _git(runner, docs_root, "rev-parse", "HEAD").decode().strip()
    index_tree = _git(runner, docs_root, "write-tree").decode().strip()
    status = _git(runner, docs_root, "status", "--porcelain").decode().strip()
    if (head != original["head"] or index_tree != original["index_tree"]
            or status or _git(runner, docs_root, "branch",
                              "--show-current").decode().strip() != original["branch"]):
        raise DailySyncError("failed to restore automation checkout after commit failure")


def _push_and_pr(runner, docs_root, run_date, branch, remote, base):
    title = TITLE.format(date=run_date)
    runner.run(["git", "-C", str(docs_root), "push", "-u", remote, branch])
    exists = runner.run(
        ["gh", "pr", "view", branch, "--json", "number"],
        cwd=docs_root, check=False).returncode == 0
    if not exists:
        runner.run([
            "gh", "pr", "create", "--base", base, "--head", branch,
            "--title", title, "--body", "Deterministic repository mirror sync.",
        ], cwd=docs_root)


def run_daily(*, docs_root: Path, manifest_path: Path, state_path: Path,
              latest_path: Path, provider, run_date: str | None = None,
              window_end: str | None = None, apply=False, push_pr=False,
              runner=None, fetch=False, local_result: Path | None = None,
              expected_base="main", remote="origin"):
    """Run a complete sync. Dependency injection keeps tests/network deterministic."""
    runner = runner or SubprocessRunner()
    run_date = run_date or datetime.now(KST).date().isoformat()
    window_end = window_end or datetime.now(KST).isoformat()
    if push_pr and not apply:
        raise DailySyncError("push_pr requires apply")
    manifest = _load_object(manifest_path, "manifest")
    state = _load_object(state_path, "state")
    latest = _load_object(latest_path, "latest")
    if manifest.get("version") != 2 or state.get("version") != 2 or latest.get("version") != 1:
        raise DailySyncError("manifest/state/latest schema mismatch")
    mirror_root = docs_root / manifest["mirror_root"]
    lock_name = hashlib.sha256(str(docs_root.resolve()).encode()).hexdigest()[:16]
    lock_path = Path(tempfile.gettempdir()) / f"repository-mirror-{lock_name}.lock"
    report = {"version": 1, "run_date": run_date, "dry_run": not apply,
              "push_pr": push_pr, "status": "failed", "plans": {}}
    with exclusive_lock(lock_path):
        retry_branch = BRANCH.format(date=run_date)
        if apply:
            current_branch = _git(runner, docs_root, "branch", "--show-current").decode().strip()
            clean = not _git(runner, docs_root, "status", "--porcelain").decode().strip()
            if clean and current_branch == retry_branch:
                branch_state = _daily_branch_state(
                    runner, docs_root, run_date, expected_base)
                if not branch_state.get("valid_retry"):
                    raise DailySyncError("existing daily branch is not an expected retry state")
                return _finish_existing_daily_branch(
                    runner, docs_root, report, run_date, push_pr, remote,
                    expected_base, local_result)
        preflight = _docs_preflight(runner, docs_root, expected_base, apply)
        report["automation_docs_clean"] = preflight["clean"]
        report["automation_docs_branch"] = preflight["branch"]
        if apply:
            original_git = {
                "branch": preflight["branch"],
                "head": preflight["head"],
                "index_tree": _git(runner, docs_root, "write-tree").decode().strip(),
            }
            branch_state = _daily_branch_state(
                runner, docs_root, run_date, expected_base)
            if branch_state["exists"]:
                if not branch_state.get("valid_retry"):
                    raise DailySyncError("existing daily branch is not an expected retry state")
                return _finish_existing_daily_branch(
                    runner, docs_root, report, run_date, push_pr, remote,
                    expected_base, local_result)
        current_hash = git_diff.manifest_sha256(manifest)
        if latest.get("manifest_sha256") != current_hash:
            report.update(status="full_audit_required")
            return _finish(report, local_result)
        owners = {
            mapping["owner"] for repository in manifest["repositories"]
            for mapping in repository["mappings"]
        }
        catalog_path = mirror_root / "catalog.json"
        try:
            prior = _load_object(catalog_path, "catalog")
            catalog_issues = prior.get("issues")
            if not isinstance(catalog_issues, dict):
                raise DailySyncError("malformed catalog")
            known_identifiers = set(catalog_issues)
        except DailySyncError as error:
            report.update(status="catalog_invalid", error=str(error))
            return _finish(report, local_result)
        relevant_identifiers = owners | known_identifiers
        owner_lookup_hints = owners - known_identifiers
        plans = {}
        heads = {}
        for repository in manifest["repositories"]:
            repo = Path(repository["checkout"])
            if fetch or apply:
                _git(runner, repo, "fetch", "--prune", repository.get("remote", "origin"),
                     repository["branch"])
            head = _git(runner, repo, "rev-parse",
                        f"{repository.get('remote', 'origin')}/{repository['branch']}").decode().strip()
            heads[repository["name"]] = head
            base = latest["repositories"][repository["name"]]["last_synced_sha"]
            checkpoint = git_diff.check_checkpoint(repo, base, head)
            if checkpoint == "history_rewrite":
                report.update(status="history_rewrite")
                return _finish(report, local_result)
            if checkpoint == "bootstrap_required":
                report.update(status="bootstrap_required")
                return _finish(report, local_result)
            plan = git_diff.build_incremental_plan(
                repository, base, head, manifest, docs_root=docs_root, state=state)
            plans[repository["name"]] = plan
        report["plans"] = {
            name: {"write": len(plan.get("actions", [])),
                   "candidates": len(plan.get("candidates", [])),
                   "errors": len(plan.get("errors", [])), "status": plan["status"]}
            for name, plan in sorted(plans.items())}
        try:
            linear = provider.fetch(
                latest.get("linear", {}).get("last_synced_at", "1970-01-01T00:00:00Z"),
                window_end, owner_lookup_hints, relevant_identifiers)
        except Exception as error:
            report.update(status="linear_failure", error=str(error))
            return _finish(report, local_result)
        blocked = [item for plan in plans.values()
                   for item in plan.get("errors", []) + plan.get("candidates", [])]
        if blocked:
            report.update(status="review_required", review=blocked)
            return _finish(report, local_result)
        hierarchy_changed = bool(linear["changed_identifiers"])
        git_changed = any(plan["actions"] for plan in plans.values())
        if not git_changed and not hierarchy_changed:
            report.update(status="no_change", writes=0)
            return _finish(report, local_result)
        try:
            existing = metadata.catalog_issue_records(manifest, prior)
            metadata.validate_metadata(manifest, state, prior, mirror_root)
            all_issues = metadata.merge_issue_records(existing, linear["issues"])
        except (DailySyncError, ValueError) as error:
            report.update(status="catalog_invalid", error=str(error))
            return _finish(report, local_result)
        catalog = metadata.build_catalog(manifest, all_issues)
        latest_new = metadata.build_latest(manifest, heads, window_end, run_date)
        actions = [action for plan in plans.values() for action in plan.get("actions", [])]
        changes = [{
            "type": "updated", "owner": action["owner"],
            "repository": action["repository"], "source": action["source"],
            "current": str(Path(action["current"]).relative_to(manifest["mirror_root"])),
            "sha256": action["source_sha256"],
        } for action in actions]
        linear_base = latest.get("linear", {}).get(
            "last_synced_at", "1970-01-01T00:00:00Z")
        linear_ledger = {
            "base_checkpoint": linear_base,
            "window_end": window_end,
            "changed_identifiers": sorted(linear["changed_identifiers"]),
            "explanation": (
                "Linear hierarchy metadata changed for "
                + ", ".join(sorted(linear["changed_identifiers"]))
                if hierarchy_changed else None
            ),
        }
        ledger = metadata.build_run(
            run_date, window_end, manifest,
            {name: {"base_sha": latest["repositories"][name]["last_synced_sha"],
                    "head_sha": heads[name],
                    "diff_sha256": plans[name].get(
                        "diff_sha256", hashlib.sha256(b"").hexdigest())}
             for name in sorted(plans)}, changes, linear=linear_ledger)
        run_path = mirror_root / "runs" / run_date[:4] / run_date[5:7] / f"{run_date}.json"
        paths = [state_path, latest_path, mirror_root / "catalog.json",
                 mirror_root / "INDEX.md", run_path]
        paths += [docs_root / action["current"] for action in actions]
        if not apply:
            report.update(status="change_planned", writes=len(changes),
                          hierarchy_changed=hierarchy_changed)
            return _finish(report, local_result)
        before = _snapshot(paths)
        committed = False
        daily_branch_existed = _daily_branch_state(
            runner, docs_root, run_date, expected_base)["exists"]
        try:
            expected_hashes = {}
            for action in actions:
                destination = docs_root / action["current"]
                metadata.atomic_write(destination, action["body"])
                expected_hashes[destination] = action["source_sha256"]
                state["mappings"][action["current"]] = {
                    "mirror_sha256": action["source_sha256"],
                    "repository": action["repository"], "source": action["source"],
                    "source_sha": action["source_sha"],
                }
            metadata.atomic_write(mirror_root / "catalog.json", metadata.json_bytes(catalog))
            metadata.atomic_write(mirror_root / "INDEX.md",
                                  metadata.render_index(catalog, latest_new,
                                                        window_end[:10]).encode())
            metadata.atomic_write(run_path, metadata.json_bytes(ledger))
            metadata.atomic_write(state_path, metadata.json_bytes(state))
            _verify_written(manifest, state, catalog, mirror_root, expected_hashes)
            metadata.atomic_write(latest_path, metadata.json_bytes(latest_new))
            if json.loads(latest_path.read_text()) != latest_new:
                raise DailySyncError("latest checkpoint verification failed")
            branch = _local_commit(runner, docs_root, run_date)
            committed = True
        except BaseException as error:
            if not committed:
                _restore(before)
                created_branch = (None if daily_branch_existed else
                                  BRANCH.format(date=run_date))
                try:
                    _restore_git_after_failed_commit(
                        runner, docs_root, original_git, created_branch)
                except BaseException as restore_error:
                    report.update(
                        status="commit_failure",
                        error=f"{error}; rollback failure: {restore_error}")
                else:
                    report.update(status="commit_failure", error=str(error))
                return _finish(report, local_result)
            raise
        if push_pr:
            try:
                _push_and_pr(runner, docs_root, run_date, branch, remote, expected_base)
            except BaseException as error:
                report.update(status="publish_pending", writes=len(changes),
                              hierarchy_changed=hierarchy_changed,
                              branch=branch, error=str(error))
                return _finish(report, local_result)
        report.update(status="changed", writes=len(changes),
                      hierarchy_changed=hierarchy_changed, branch=branch)
        return _finish(report, local_result)


def _finish(report, path):
    if path:
        metadata.atomic_write(path, metadata.json_bytes(report))
    return report


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--manifest", type=Path, default=Path(__file__).with_name("manifest.json"))
    parser.add_argument("--state", type=Path, default=Path(__file__).with_name("state.json"))
    parser.add_argument("--latest", type=Path,
                        default=Path("develop/MVP1/decision/mirrors/latest.json"))
    parser.add_argument("--docs-root", type=Path, default=Path.cwd())
    parser.add_argument("--snapshot", type=Path)
    parser.add_argument("--apply", action="store_true")
    parser.add_argument("--push-pr", action="store_true")
    parser.add_argument("--fetch", action="store_true")
    parser.add_argument("--window-end")
    parser.add_argument("--run-date")
    parser.add_argument("--local-result", type=Path)
    parser.add_argument("--base", default="main")
    parser.add_argument("--remote", default="origin")
    args = parser.parse_args()
    if args.push_pr and not args.apply:
        parser.error("--push-pr requires --apply")
    provider = (linear_hierarchy.SnapshotProvider(args.snapshot) if args.snapshot
                else linear_hierarchy.LinearGraphQLProvider())
    try:
        report = run_daily(
            docs_root=args.docs_root, manifest_path=args.manifest, state_path=args.state,
            latest_path=args.latest, provider=provider, run_date=args.run_date,
            window_end=args.window_end, apply=args.apply, push_pr=args.push_pr,
            fetch=args.fetch, local_result=args.local_result,
            expected_base=args.base, remote=args.remote)
    except DailySyncError as error:
        report = {"version": 1, "status": "prerequisite_failure", "error": str(error),
                  "dry_run": not args.apply, "push_pr": args.push_pr}
    print(json.dumps(report, ensure_ascii=False, sort_keys=True, indent=2))
    return 0 if report["status"] in {"no_change", "change_planned", "changed"} else 10


if __name__ == "__main__":
    raise SystemExit(main())
