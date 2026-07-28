import importlib.util
import hashlib
import json
import subprocess
import sys
import tempfile
import unittest
from unittest import mock
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
import daily_sync
import metadata


def git(repo, *args):
    return subprocess.run(["git", "-C", str(repo), *args], check=True,
                          stdout=subprocess.PIPE, stderr=subprocess.PIPE).stdout.decode().strip()


class DailyFixture:
    def __init__(self, root):
        self.root = Path(root)
        self.source_bare = self.root / "source.git"
        self.source = self.root / "source"
        self.docs_bare = self.root / "docs.git"
        self.docs = self.root / "docs"
        for bare in (self.source_bare, self.docs_bare):
            subprocess.run(["git", "init", "--bare", str(bare)], check=True,
                           stdout=subprocess.PIPE, stderr=subprocess.PIPE)
        subprocess.run(["git", "clone", str(self.source_bare), str(self.source)], check=True,
                       stdout=subprocess.PIPE, stderr=subprocess.PIPE)
        subprocess.run(["git", "clone", str(self.docs_bare), str(self.docs)], check=True,
                       stdout=subprocess.PIPE, stderr=subprocess.PIPE)
        for repo in (self.source, self.docs):
            git(repo, "config", "user.email", "test@example.com")
            git(repo, "config", "user.name", "Test")
        git(self.source, "switch", "-c", "dev")
        (self.source / "issues/APP-2").mkdir(parents=True)
        (self.source / "issues/APP-2/spec.md").write_bytes(b"v1\n")
        git(self.source, "add", ".")
        git(self.source, "commit", "-m", "initial")
        git(self.source, "push", "-u", "origin", "dev")
        self.head = git(self.source, "rev-parse", "HEAD")
        git(self.docs, "switch", "-c", "main")
        self.mirror = self.docs / "develop/MVP1/decision/mirrors"
        self.current = self.mirror / "current/ai/APP-2/spec.md"
        self.current.parent.mkdir(parents=True)
        self.current.write_bytes(b"v1\n")
        self.manifest = {
            "version": 2, "mirror_root": "develop/MVP1/decision/mirrors",
            "current_root": "develop/MVP1/decision/mirrors/current",
            "repositories": [{
                "name": "ai", "checkout": str(self.source), "remote": "origin",
                "branch": "dev", "scopes": ["issues"],
                "mappings": [{"owner": "APP-2", "source": "issues/APP-2/spec.md",
                              "target_name": "spec.md"}],
            }],
        }
        self.issues = [
            {"id": "APP-1", "title": "parent", "parentId": None, "status": "Todo",
             "statusType": "unstarted", "updatedAt": "2026-07-27T00:00:00Z"},
            {"id": "APP-2", "title": "child", "parentId": "APP-1", "status": "Todo",
             "statusType": "unstarted", "updatedAt": "2026-07-27T00:00:00Z"},
        ]
        self.state = {"version": 2, "generated": True, "mappings": {
            "develop/MVP1/decision/mirrors/current/ai/APP-2/spec.md": {
                "mirror_sha256": hashlib.sha256(b"v1\n").hexdigest(),
                "repository": "ai", "source": "issues/APP-2/spec.md",
                "source_sha": self.head,
            }}}
        self.latest = metadata.build_latest(
            self.manifest, {"ai": self.head}, "2026-07-27T12:00:00Z", "2026-07-27")
        self.catalog = metadata.build_catalog(self.manifest, self.issues)
        self.manifest_path = self.docs / "pm/tools/hermes/repository-mirror/manifest.json"
        self.state_path = self.docs / "pm/tools/hermes/repository-mirror/state.json"
        self.latest_path = self.mirror / "latest.json"
        for path, value in [
            (self.manifest_path, self.manifest), (self.state_path, self.state),
            (self.latest_path, self.latest), (self.mirror / "catalog.json", self.catalog),
        ]:
            path.parent.mkdir(parents=True, exist_ok=True)
            path.write_bytes(metadata.json_bytes(value))
        (self.mirror / "INDEX.md").write_text(
            metadata.render_index(self.catalog, self.latest, "2026-07-27"))
        git(self.docs, "add", ".")
        git(self.docs, "commit", "-m", "initial")
        git(self.docs, "push", "-u", "origin", "main")

    def run(self, provider=None, **kwargs):
        return daily_sync.run_daily(
            docs_root=self.docs, manifest_path=self.manifest_path,
            state_path=self.state_path, latest_path=self.latest_path,
            provider=provider or daily_sync.linear_hierarchy.SnapshotProvider(
                {"issues": self.issues}),
            run_date="2026-07-28", window_end="2026-07-28T12:00:00Z",
            **kwargs)

    def source_commit(self, body=None, *, add=None, delete=False):
        path = self.source / "issues/APP-2/spec.md"
        if body is not None:
            path.write_bytes(body)
        if add:
            target = self.source / add
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_text("candidate\n")
        if delete:
            path.unlink()
        git(self.source, "add", "-A")
        git(self.source, "commit", "-m", "change")
        git(self.source, "push", "origin", "dev")


class DailySyncTest(unittest.TestCase):
    def test_branch_pr_commands_are_generated_without_execution(self):
        commands = daily_sync.publication_commands("2026-07-28")
        title = "chore: sync repository mirrors for 2026-07-28"
        self.assertEqual(commands[0], ["git", "switch", "-c",
                                       "chore/mirror-sync-2026-07-28"])
        self.assertIn(title, commands[2])
        self.assertEqual(commands[-1][0:3], ["gh", "pr", "create"])
        self.assertIn(title, commands[-1])

    def test_push_pr_requires_apply_at_cli_boundary(self):
        # Separate flags are encoded in the API too: publication commands are never
        # called unless run_daily reaches the explicit apply block.
        self.assertFalse(daily_sync.run_daily.__kwdefaults__.get("apply", True))
        self.assertFalse(daily_sync.run_daily.__kwdefaults__.get("push_pr", True))

    def test_no_change_is_byte_for_byte_read_only(self):
        with tempfile.TemporaryDirectory() as td:
            fixture = DailyFixture(td)
            before = {p.relative_to(fixture.docs): p.read_bytes()
                      for p in fixture.docs.rglob("*") if p.is_file() and ".git" not in p.parts}
            result = fixture.run()
            after = {p.relative_to(fixture.docs): p.read_bytes()
                     for p in fixture.docs.rglob("*") if p.is_file() and ".git" not in p.parts}
            self.assertEqual(result["status"], "no_change")
            self.assertEqual(before, after)

    def test_unrelated_linear_update_does_not_cause_hierarchy_change(self):
        with tempfile.TemporaryDirectory() as td:
            fixture = DailyFixture(td)
            issues = fixture.issues + [{
                "id": "APP-999", "title": "unrelated", "parentId": None,
                "status": "Todo", "statusType": "unstarted",
                "updatedAt": "2026-07-28T01:00:00Z",
            }]
            snapshot = daily_sync.linear_hierarchy.SnapshotProvider({"issues": issues})
            calls = []

            class RecordingProvider:
                def fetch(self, *args):
                    calls.append(args)
                    return snapshot.fetch(*args)

            result = fixture.run(provider=RecordingProvider())
            self.assertEqual(result["status"], "no_change")
            self.assertEqual(calls[0][2], set())
            self.assertEqual(calls[0][3], {"APP-1", "APP-2"})
            self.assertNotIn("APP-999", json.loads(
                (fixture.mirror / "catalog.json").read_text())["issues"])

    def test_one_mapped_change_writes_body_and_advances_after_commit(self):
        with tempfile.TemporaryDirectory() as td:
            fixture = DailyFixture(td)
            fixture.source_commit(b"v2\n")
            result = fixture.run(apply=True)
            self.assertEqual(result["status"], "changed")
            self.assertEqual(fixture.current.read_bytes(), b"v2\n")
            self.assertEqual(json.loads(fixture.latest_path.read_text())
                             ["repositories"]["ai"]["last_synced_sha"],
                             git(fixture.source, "rev-parse", "HEAD"))
            self.assertEqual(git(fixture.docs, "branch", "--show-current"),
                             "chore/mirror-sync-2026-07-28")

    def test_hierarchy_only_does_not_change_body_path_or_bytes(self):
        with tempfile.TemporaryDirectory() as td:
            fixture = DailyFixture(td)
            changed = [dict(item) for item in fixture.issues]
            changed[1].update(parentId=None, updatedAt="2026-07-28T01:00:00Z")
            before = fixture.current.read_bytes()
            result = fixture.run(
                provider=daily_sync.linear_hierarchy.SnapshotProvider({"issues": changed}),
                apply=True)
            self.assertEqual(result["status"], "changed")
            self.assertEqual(result["writes"], 0)
            self.assertEqual(fixture.current.read_bytes(), before)
            self.assertIsNone(json.loads((fixture.mirror / "catalog.json").read_text())
                              ["issues"]["APP-2"]["parent"])
            ledger = json.loads((fixture.mirror / "runs/2026/07/2026-07-28.json").read_text())
            self.assertEqual(
                ledger["linear"]["base_checkpoint"], "2026-07-27T12:00:00Z")
            self.assertEqual(
                ledger["linear"]["window_end"], "2026-07-28T12:00:00Z")
            self.assertEqual(ledger["linear"]["changed_identifiers"], ["APP-2"])
            self.assertTrue(ledger["linear"]["explanation"])

    def test_candidate_delete_and_linear_failure_block_without_writes(self):
        for mode in ("candidate", "delete", "linear"):
            with self.subTest(mode=mode), tempfile.TemporaryDirectory() as td:
                fixture = DailyFixture(td)
                before = fixture.latest_path.read_bytes(), fixture.current.read_bytes()
                if mode == "candidate":
                    fixture.source_commit(add="issues/APP-9/spec.md")
                    provider = None
                elif mode == "delete":
                    fixture.source_commit(delete=True)
                    provider = None
                else:
                    class Failed:
                        def fetch(self, *args): raise RuntimeError("offline")
                    provider = Failed()
                result = fixture.run(provider=provider)
                self.assertIn(result["status"], {"review_required", "linear_failure"})
                self.assertEqual(before, (fixture.latest_path.read_bytes(),
                                          fixture.current.read_bytes()))

    def test_same_date_dry_rerun_is_idempotent(self):
        with tempfile.TemporaryDirectory() as td:
            fixture = DailyFixture(td)
            fixture.source_commit(b"v2\n")
            self.assertEqual(fixture.run(apply=True)["status"], "changed")
            before = git(fixture.docs, "rev-parse", "HEAD")
            result = fixture.run()
            self.assertEqual(result["status"], "no_change")
            self.assertEqual(git(fixture.docs, "rev-parse", "HEAD"), before)

    def test_rename_copy_and_history_rewrite_block(self):
        for mode in ("rename", "copy", "history"):
            with self.subTest(mode=mode), tempfile.TemporaryDirectory() as td:
                fixture = DailyFixture(td)
                before = fixture.latest_path.read_bytes(), fixture.current.read_bytes()
                if mode == "rename":
                    git(fixture.source, "mv", "issues/APP-2/spec.md",
                        "issues/APP-2/renamed.md")
                    git(fixture.source, "commit", "-m", "rename")
                    git(fixture.source, "push", "origin", "dev")
                elif mode == "copy":
                    fixture.source_commit(add="issues/APP-9/spec.md")
                    fixture.issues.append({
                        "id": "APP-9", "title": "candidate", "parentId": None,
                        "status": "Todo", "statusType": "unstarted",
                        "updatedAt": "2026-07-27T00:00:00Z",
                    })
                else:
                    git(fixture.source, "switch", "--orphan", "rewritten")
                    for path in fixture.source.rglob("*"):
                        if path.is_file() and ".git" not in path.parts:
                            path.unlink()
                    (fixture.source / "new.md").write_text("new\n")
                    git(fixture.source, "add", "-A")
                    git(fixture.source, "commit", "-m", "rewrite")
                    git(fixture.source, "push", "--force", "origin", "HEAD:dev")
                result = fixture.run()
                self.assertIn(result["status"], {"review_required", "history_rewrite"})
                self.assertEqual(before, (fixture.latest_path.read_bytes(),
                                          fixture.current.read_bytes()))

    def test_injected_write_failure_rolls_back_transaction(self):
        with tempfile.TemporaryDirectory() as td:
            fixture = DailyFixture(td)
            fixture.source_commit(b"v2\n")
            before = fixture.latest_path.read_bytes(), fixture.state_path.read_bytes(), \
                fixture.current.read_bytes()
            original = metadata.atomic_write
            calls = 0
            def fail(path, body):
                nonlocal calls
                calls += 1
                if calls == 2:
                    raise OSError("injected write failure")
                original(path, body)
            with mock.patch.object(metadata, "atomic_write", fail):
                result = fixture.run(apply=True)
            self.assertEqual(result["status"], "commit_failure")
            self.assertEqual(before, (fixture.latest_path.read_bytes(),
                                      fixture.state_path.read_bytes(),
                                      fixture.current.read_bytes()))

    def test_commit_failure_rolls_back_but_push_failure_is_publish_pending(self):
        class FailingRunner(daily_sync.SubprocessRunner):
            def __init__(self, token):
                self.token = token
                self.commands = []
            def run(self, command, **kwargs):
                self.commands.append(command)
                if self.token in command:
                    if kwargs.get("check", True):
                        raise subprocess.CalledProcessError(1, command)
                    return subprocess.CompletedProcess(command, 1, b"", b"failed")
                return super().run(command, **kwargs)

        for token in ("-c", "add", "commit"):
            with self.subTest(token=token), tempfile.TemporaryDirectory() as td:
                fixture = DailyFixture(td)
                fixture.source_commit(b"v2\n")
                base_head = git(fixture.docs, "rev-parse", "HEAD")
                before = (fixture.latest_path.read_bytes(),
                          fixture.state_path.read_bytes(),
                          fixture.current.read_bytes())
                result = fixture.run(apply=True, runner=FailingRunner(token))
                self.assertEqual(result["status"], "commit_failure")
                self.assertEqual(before, (
                    fixture.latest_path.read_bytes(),
                    fixture.state_path.read_bytes(),
                    fixture.current.read_bytes()))
                self.assertEqual(git(fixture.docs, "branch", "--show-current"), "main")
                self.assertEqual(git(fixture.docs, "rev-parse", "HEAD"), base_head)
                self.assertEqual(git(fixture.docs, "status", "--porcelain"), "")
                branch = subprocess.run(
                    ["git", "-C", str(fixture.docs), "show-ref", "--verify",
                     "--quiet", "refs/heads/chore/mirror-sync-2026-07-28"])
                self.assertNotEqual(branch.returncode, 0)

        with tempfile.TemporaryDirectory() as td:
            fixture = DailyFixture(td)
            fixture.source_commit(b"v2\n")
            runner = FailingRunner("push")
            result = fixture.run(apply=True, push_pr=True, runner=runner)
            self.assertEqual(result["status"], "publish_pending")
            self.assertEqual(fixture.current.read_bytes(), b"v2\n")
            self.assertEqual(git(fixture.docs, "log", "-1", "--format=%s"),
                             "chore: sync repository mirrors for 2026-07-28")
            self.assertFalse(any(command[:2] == ["gh", "pr"] for command in runner.commands))

            class RetryRunner(daily_sync.SubprocessRunner):
                def run(self, command, **kwargs):
                    if command[0] == "gh":
                        return subprocess.CompletedProcess(command, 0, b'{"number":1}', b"")
                    return super().run(command, **kwargs)
            retry = fixture.run(apply=True, push_pr=True, runner=RetryRunner())
            self.assertEqual(retry["status"], "changed")
            self.assertTrue(retry["published"])

    def test_existing_publish_pending_branch_from_main_retries_without_planning(self):
        class PushFailureRunner(daily_sync.SubprocessRunner):
            def run(self, command, **kwargs):
                if "push" in command:
                    raise subprocess.CalledProcessError(1, command)
                return super().run(command, **kwargs)

        class RetryRunner(daily_sync.SubprocessRunner):
            def run(self, command, **kwargs):
                if command[0] == "gh":
                    return subprocess.CompletedProcess(command, 0, b'{"number":1}', b"")
                return super().run(command, **kwargs)

        class MustNotFetch:
            def fetch(self, *args):
                raise AssertionError("existing branch retry must not plan or fetch Linear")

        with tempfile.TemporaryDirectory() as td:
            fixture = DailyFixture(td)
            fixture.source_commit(b"v2\n")
            pending = fixture.run(
                apply=True, push_pr=True, runner=PushFailureRunner())
            self.assertEqual(pending["status"], "publish_pending")
            committed_head = git(fixture.docs, "rev-parse", "HEAD")
            committed_bytes = fixture.current.read_bytes()
            git(fixture.docs, "switch", "main")
            result = fixture.run(
                provider=MustNotFetch(), apply=True, push_pr=True,
                runner=RetryRunner())
            self.assertEqual(result["status"], "changed")
            self.assertTrue(result["retry"])
            self.assertEqual(git(fixture.docs, "rev-parse", "HEAD"), committed_head)
            self.assertEqual(fixture.current.read_bytes(), committed_bytes)

    def test_malformed_or_stale_catalog_blocks_before_writes(self):
        for payload in (b"{", metadata.json_bytes({"version": 1, "generated": True,
                                                   "manifest_sha256": "stale", "issues": {}})):
            with self.subTest(payload=payload[:10]), tempfile.TemporaryDirectory() as td:
                fixture = DailyFixture(td)
                fixture.source_commit(b"v2\n")
                (fixture.mirror / "catalog.json").write_bytes(payload)
                before = fixture.latest_path.read_bytes(), fixture.current.read_bytes(), payload
                snapshot = daily_sync.linear_hierarchy.SnapshotProvider(
                    {"issues": fixture.issues})
                class Incremental:
                    def fetch(self, *args): return snapshot.fetch(*args)
                result = fixture.run(provider=Incremental())
                self.assertEqual(result["status"], "catalog_invalid")
                self.assertEqual(before, (fixture.latest_path.read_bytes(),
                                          fixture.current.read_bytes(),
                                          (fixture.mirror / "catalog.json").read_bytes()))

    def test_pr_failure_preserves_committed_transaction(self):
        class PrFailureRunner(daily_sync.SubprocessRunner):
            def run(self, command, **kwargs):
                if command[:3] == ["gh", "pr", "view"]:
                    return subprocess.CompletedProcess(command, 1, b"", b"missing")
                if command[:3] == ["gh", "pr", "create"]:
                    raise subprocess.CalledProcessError(1, command)
                return super().run(command, **kwargs)
        with tempfile.TemporaryDirectory() as td:
            fixture = DailyFixture(td)
            fixture.source_commit(b"v2\n")
            result = fixture.run(apply=True, push_pr=True, runner=PrFailureRunner())
            self.assertEqual(result["status"], "publish_pending")
            self.assertEqual(fixture.current.read_bytes(), b"v2\n")
            self.assertEqual(git(fixture.docs, "log", "-1", "--format=%s"),
                             "chore: sync repository mirrors for 2026-07-28")


if __name__ == "__main__":
    unittest.main()
