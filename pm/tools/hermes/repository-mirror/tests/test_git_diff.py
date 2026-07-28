import importlib.util
import json
import subprocess
import tempfile
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
SPEC = importlib.util.spec_from_file_location("git_diff", ROOT / "git_diff.py")
diff = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(diff)


def git(repo, *args, binary=False):
    result = subprocess.run(
        ["git", "-C", str(repo), *args],
        stdout=subprocess.PIPE, stderr=subprocess.PIPE, check=True,
    )
    return result.stdout if binary else result.stdout.decode().strip()


class GitDiffTest(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.repo = Path(self.temp.name)
        git(self.repo, "init", "-q")
        git(self.repo, "config", "user.email", "test@example.com")
        git(self.repo, "config", "user.name", "Test")
        for path, body in {
            "docs/modify me.md": b"old",
            "docs/delete.md": b"delete",
            "docs/rename old.md": b"rename-content-unique",
            "docs/copy old.md": b"copy-content-unique",
        }.items():
            target = self.repo / path
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(body)
        git(self.repo, "add", ".")
        git(self.repo, "commit", "-q", "-m", "base")
        self.base = git(self.repo, "rev-parse", "HEAD")

    def tearDown(self):
        self.temp.cleanup()

    def commit_changes(self):
        (self.repo / "docs/modify me.md").write_bytes(b"new")
        (self.repo / "docs/delete.md").unlink()
        (self.repo / "docs/한글 새 파일.md").write_bytes(b"new")
        git(self.repo, "mv", "docs/rename old.md", "docs/rename 새 이름.md")
        (self.repo / "docs/copy new.md").write_bytes(b"copy-content-unique")
        git(self.repo, "add", "-A")
        git(self.repo, "commit", "-q", "-m", "head")
        return git(self.repo, "rev-parse", "HEAD")

    def test_parses_nul_delimited_a_m_d_r_c_spaces_and_unicode(self):
        head = self.commit_changes()
        raw = git(
            self.repo, "diff", "--name-status", "-z", "--find-renames", "--find-copies",
            "--find-copies-harder",
            self.base + ".." + head, "--", "docs", binary=True,
        )
        changes = diff.parse_name_status_z(raw)
        statuses = {item.status for item in changes}
        self.assertTrue({"A", "M", "D", "R", "C"}.issubset(statuses), changes)
        rename = next(item for item in changes if item.status == "R")
        self.assertEqual(rename.paths, ("docs/rename old.md", "docs/rename 새 이름.md"))

    def test_checkpoint_statuses_and_manifest_audit(self):
        head = self.commit_changes()
        self.assertEqual(diff.check_checkpoint(self.repo, None, head), "bootstrap_required")
        self.assertEqual(diff.check_checkpoint(self.repo, head, head), "no_change")
        self.assertEqual(diff.check_checkpoint(self.repo, self.base, head), "ready")
        other = git(self.repo, "commit-tree", self.base + "^{tree}", "-m", "unrelated")
        self.assertEqual(diff.check_checkpoint(self.repo, other, head), "history_rewrite")
        self.assertEqual(diff.audit_manifest("old", "new"), "full_audit_required")

    def test_cli_manifest_mismatch_is_integrity_error_and_preserves_latest(self):
        latest = self.repo / "latest.json"
        state = self.repo / "state.json"
        manifest = self.repo / "manifest.json"
        latest_body = {
            "version": 1,
            "manifest_sha256": "wrong",
            "repositories": {"server": {"last_synced_sha": self.base}},
        }
        latest.write_text(json.dumps(latest_body), encoding="utf-8")
        state.write_text(json.dumps({"version": 2, "mappings": {}}), encoding="utf-8")
        manifest.write_text(json.dumps({
            "version": 2,
            "mirror_root": "mirrors",
            "current_root": "mirrors/current",
            "repositories": [{
                "name": "server", "checkout": str(self.repo), "branch": "master",
                "mappings": [],
            }],
        }), encoding="utf-8")
        before = latest.read_bytes()
        result = subprocess.run(
            ["python3", str(ROOT / "git_diff.py"), "--manifest", str(manifest),
             "--latest", str(latest), "--state", str(state),
             "--docs-root", str(self.repo)],
            stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True,
        )
        self.assertEqual(result.returncode, diff.EXIT_INTEGRITY_ERROR, result.stderr)
        self.assertEqual(json.loads(result.stdout)["manifest_status"], "full_audit_required")
        self.assertEqual(latest.read_bytes(), before)

        manifest_value = json.loads(manifest.read_text(encoding="utf-8"))
        latest_body["manifest_sha256"] = diff.manifest_sha256(manifest_value)
        latest.write_text(json.dumps(latest_body), encoding="utf-8")
        state.write_text(json.dumps({"version": 1, "mappings": {}}), encoding="utf-8")
        schema_before = latest.read_bytes()
        schema_result = subprocess.run(
            ["python3", str(ROOT / "git_diff.py"), "--manifest", str(manifest),
             "--latest", str(latest), "--state", str(state),
             "--docs-root", str(self.repo)],
            stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True,
        )
        self.assertEqual(schema_result.returncode, diff.EXIT_INTEGRITY_ERROR)
        self.assertIn("schema_mismatch", schema_result.stdout)
        self.assertEqual(latest.read_bytes(), schema_before)

    def test_mapped_change_reads_and_writes_only_affected_body(self):
        old_unchanged = self.repo / "docs/issues/APP-2/unchanged.md"
        old_unchanged.parent.mkdir(parents=True)
        old_unchanged.write_bytes(b"unchanged")
        changed = self.repo / "docs/issues/APP-1/spec.md"
        changed.parent.mkdir(parents=True, exist_ok=True)
        changed.write_bytes(b"old")
        git(self.repo, "add", ".")
        git(self.repo, "commit", "-q", "-m", "mapped base")
        base = git(self.repo, "rev-parse", "HEAD")
        changed.write_bytes(b"head object")
        git(self.repo, "add", ".")
        git(self.repo, "commit", "-q", "-m", "mapped head")
        head = git(self.repo, "rev-parse", "HEAD")
        changed.write_bytes(b"working tree poison")
        manifest = {
            "version": 2, "current_root": "mirrors/current",
            "repositories": [{
                "name": "server", "checkout": str(self.repo), "scopes": ["docs"],
                "mappings": [
                    {"owner": "APP-1", "source": "docs/issues/APP-1/spec.md", "target_name": "spec.md"},
                    {"owner": "APP-2", "source": "docs/issues/APP-2/unchanged.md", "target_name": "unchanged.md"},
                ],
            }],
        }
        reads = []
        plan = diff.build_incremental_plan(
            manifest["repositories"][0], base, head, manifest,
            body_reader=lambda repo, sha, path: reads.append(path) or diff.read_object(repo, sha, path),
        )
        self.assertEqual(reads, ["docs/issues/APP-1/spec.md"])
        self.assertEqual(len(plan["actions"]), 1)
        self.assertEqual(plan["actions"][0]["body"], b"head object")

    def test_change_policies_and_checkpoint_does_not_advance_on_failure(self):
        changes = [
            diff.Change("D", ("docs/issues/APP-1/spec.md",)),
            diff.Change("R", ("docs/old.md", "docs/new.md")),
            diff.Change("C", ("docs/copy.md", "docs/issues/APP-9/copy.md")),
            diff.Change("A", ("docs/no-owner.md",)),
        ]
        classified = diff.classify_changed_paths(
            changes,
            {"name": "server", "mappings": [{
                "owner": "APP-1", "source": "docs/issues/APP-1/spec.md", "target_name": "spec.md",
            }]},
            "mirrors/current", "f" * 40, lambda *_: b"x",
        )
        types = {item["type"] for item in classified["errors"] + classified["candidates"]}
        self.assertTrue(
            {"source_deleted", "rename_review_required", "candidate_review_required", "missing_ownership"}
            .issubset(types)
        )
        with tempfile.TemporaryDirectory() as temporary:
            latest = Path(temporary) / "latest.json"
            latest.write_text(json.dumps({"repositories": {"server": {"last_synced_sha": "a" * 40}}}))
            with self.assertRaises(RuntimeError):
                diff.advance_checkpoint_after_success(
                    latest, "server", "b" * 40, lambda: (_ for _ in ()).throw(RuntimeError("verify")),
                )
            self.assertEqual(
                json.loads(latest.read_text())["repositories"]["server"]["last_synced_sha"],
                "a" * 40,
            )
            diff.advance_checkpoint_after_success(
                latest, "server", "b" * 40, lambda: None,
            )
            self.assertEqual(
                json.loads(latest.read_text())["repositories"]["server"]["last_synced_sha"],
                "b" * 40,
            )


if __name__ == "__main__":
    unittest.main()
