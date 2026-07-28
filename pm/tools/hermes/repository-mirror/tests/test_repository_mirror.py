import hashlib
import importlib.util
import json
import subprocess
import tempfile
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
CLI = ROOT / "repository_mirror.py"
SPEC = importlib.util.spec_from_file_location("repository_mirror", CLI)
mirror = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(mirror)


def run(*args, cwd=None):
    return subprocess.run(
        ["python3", str(CLI), *map(str, args)],
        cwd=cwd,
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        text=True,
    )


def git(repo, *args, check=True):
    result = subprocess.run(
        ["git", "-C", str(repo), *args],
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        text=True,
    )
    if check and result.returncode:
        raise AssertionError(result.stderr)
    return result.stdout.strip()


class RepositoryMirrorTest(unittest.TestCase):
    def test_v2_destination_is_flat_and_rejects_unsafe_names(self):
        self.assertEqual(
            mirror.destination_for("mirrors/current", "web", "APP-110", "spec.md"),
            "mirrors/current/web/APP-110/spec.md",
        )
        for target in ("", "../escape.md", "/absolute.md", "nested/spec.md"):
            with self.subTest(target=target), self.assertRaises(ValueError):
                mirror.destination_for("mirrors/current", "web", "APP-110", target)
        for repository in ("", ".", "..", "../web", "nested/web"):
            with self.subTest(repository=repository), self.assertRaises(ValueError):
                mirror.destination_for("mirrors/current", repository, "APP-110", "spec.md")
        for owner in ("", "APP-1/extra", "xAPP-1", "APP-1 APP-2"):
            with self.subTest(owner=owner), self.assertRaises(ValueError):
                mirror.destination_for("mirrors/current", "web", owner, "spec.md")

    def test_v2_duplicate_target_name_is_a_collision(self):
        manifest = {
            "version": 2,
            "mirror_root": "mirrors",
            "current_root": "mirrors/current",
            "repositories": [{
                "name": "web",
                "mappings": [
                    {"owner": "APP-110", "source": "docs/a.md", "target_name": "spec.md"},
                    {"owner": "APP-110", "source": "docs/b.md", "target_name": "spec.md"},
                ],
            }],
        }
        self.assertEqual(
            mirror.validate_mappings(manifest)[0]["type"],
            "destination_collision",
        )

    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.base = Path(self.temp.name)
        self.remote = self.base / "remote.git"
        self.source = self.base / "source"
        self.author = self.base / "author"
        self.docs = self.base / "docs"
        subprocess.run(["git", "init", "--bare", "-q", str(self.remote)], check=True)
        subprocess.run(["git", "clone", "-q", str(self.remote), str(self.author)], check=True)
        git(self.author, "config", "user.email", "test@example.com")
        git(self.author, "config", "user.name", "Test")
        git(self.author, "checkout", "-q", "-b", "dev")
        self.commit(self.author, "docs/issues/APP-1/spec.md", b"first\n")
        git(self.author, "push", "-q", "-u", "origin", "dev")
        subprocess.run(["git", "clone", "-q", "-b", "dev", str(self.remote), str(self.source)], check=True)
        git(self.source, "config", "user.email", "test@example.com")
        git(self.source, "config", "user.name", "Test")
        self.docs.mkdir()
        self.manifest = self.base / "manifest.json"
        self.state = self.base / "state.json"
        self.write_manifest()

    def tearDown(self):
        self.temp.cleanup()

    def commit(self, repo, path, body):
        target = repo / path
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_bytes(body)
        git(repo, "add", path)
        git(repo, "commit", "-q", "-m", f"add {path}")

    def write_manifest(self, mappings=None, scopes=None):
        mappings = mappings or [{
            "source": "docs/issues/APP-1/spec.md",
            "mirror": "mirrors/server/APP-1/spec.md",
            "owner": "APP-1",
        }]
        data = {
            "version": 1,
            "mirror_root": "mirrors",
            "repositories": [{
                "name": "server",
                "checkout": str(self.source),
                "remote": "origin",
                "branch": "dev",
                "scopes": scopes or ["docs/issues", "docs/superpowers/specs", "docs/superpowers/plans"],
                "mappings": mappings,
            }],
        }
        self.manifest.write_text(json.dumps(data), encoding="utf-8")

    def plan(self, output=None):
        output = output or self.base / "plan.json"
        result = run(
            "--manifest", self.manifest,
            "--docs-root", self.docs,
            "--state", self.state,
            "plan", "--output", output,
        )
        return result, output

    def apply(self, plan):
        return run(
            "--manifest", self.manifest,
            "--docs-root", self.docs,
            "--state", self.state,
            "apply", "--plan", plan,
        )

    def test_sync_fast_forwards_only_when_apply_is_explicit(self):
        self.commit(self.author, "docs/issues/APP-2/spec.md", b"second\n")
        git(self.author, "push", "-q")
        check = run("--manifest", self.manifest, "sync")
        self.assertNotEqual(check.returncode, 0)
        self.assertEqual(git(self.source, "rev-parse", "HEAD") != git(self.author, "rev-parse", "HEAD"), True)
        applied = run("--manifest", self.manifest, "sync", "--apply")
        self.assertEqual(applied.returncode, 0, applied.stderr)
        self.assertEqual(git(self.source, "rev-parse", "HEAD"), git(self.author, "rev-parse", "HEAD"))

    def test_sync_refuses_dirty_diverged_and_wrong_branch(self):
        (self.source / "dirty.txt").write_text("dirty", encoding="utf-8")
        self.assertIn("dirty", run("--manifest", self.manifest, "sync", "--apply").stdout)
        (self.source / "dirty.txt").unlink()
        git(self.source, "checkout", "-q", "-b", "other")
        self.assertIn("wrong_branch", run("--manifest", self.manifest, "sync", "--apply").stdout)
        git(self.source, "checkout", "-q", "dev")
        self.commit(self.source, "local.md", b"local\n")
        self.commit(self.author, "remote.md", b"remote\n")
        git(self.author, "push", "-q")
        self.assertIn("diverged", run("--manifest", self.manifest, "sync", "--apply").stdout)

    def test_apply_copies_immutable_bytes_and_second_run_is_idempotent(self):
        body = b"\x00exact\r\nbytes\n"
        self.commit(self.author, "docs/issues/APP-1/spec.md", body)
        git(self.author, "push", "-q")
        self.assertEqual(run("--manifest", self.manifest, "sync", "--apply").returncode, 0)
        planned, plan = self.plan()
        self.assertEqual(planned.returncode, 0, planned.stderr)
        self.assertEqual(self.apply(plan).returncode, 0)
        destination = self.docs / "mirrors/server/APP-1/spec.md"
        self.assertEqual(destination.read_bytes(), body)
        second, _ = self.plan()
        self.assertEqual(second.returncode, 0, second.stderr)
        report = json.loads(second.stdout)
        self.assertEqual(report["summary"]["unchanged"], 1)
        self.assertEqual(report["summary"]["write"], 0)

    def test_manual_destination_drift_is_refused(self):
        planned, plan = self.plan()
        self.assertEqual(planned.returncode, 0)
        self.assertEqual(self.apply(plan).returncode, 0)
        (self.docs / "mirrors/server/APP-1/spec.md").write_bytes(b"manual\n")
        drift, _ = self.plan()
        self.assertNotEqual(drift.returncode, 0)
        self.assertIn("manual_drift", drift.stdout)

    def test_source_deletion_is_reported_without_deleting_mirror(self):
        planned, plan = self.plan()
        self.assertEqual(self.apply(plan).returncode, 0)
        destination = self.docs / "mirrors/server/APP-1/spec.md"
        git(self.author, "rm", "-q", "docs/issues/APP-1/spec.md")
        git(self.author, "commit", "-q", "-m", "delete source")
        git(self.author, "push", "-q")
        self.assertEqual(run("--manifest", self.manifest, "sync", "--apply").returncode, 0)
        missing, _ = self.plan()
        self.assertNotEqual(missing.returncode, 0)
        self.assertIn("source_deleted", missing.stdout)
        self.assertTrue(destination.exists())

    def test_ambiguous_candidate_and_destination_collision_are_refused(self):
        self.commit(
            self.author,
            "docs/superpowers/specs/APP-2-APP-3-design.md",
            b"ambiguous\n",
        )
        git(self.author, "push", "-q")
        self.assertEqual(run("--manifest", self.manifest, "sync", "--apply").returncode, 0)
        ambiguous, _ = self.plan()
        self.assertNotEqual(ambiguous.returncode, 0)
        self.assertIn("ambiguous_ownership", ambiguous.stdout)
        collision = [
            {"source": "docs/issues/APP-1/spec.md", "mirror": "mirrors/server/shared.md", "owner": "APP-1"},
            {"source": "docs/issues/APP-1/spec.md", "mirror": "mirrors/server/shared.md", "owner": "APP-1"},
        ]
        self.write_manifest(mappings=collision, scopes=["docs/issues"])
        collided, _ = self.plan()
        self.assertNotEqual(collided.returncode, 0)
        self.assertIn("destination_collision", collided.stdout)

    def test_lowercase_dated_app_candidate_is_discovered_and_normalized(self):
        source = "docs/superpowers/specs/2026-07-27-app-229-example-design.md"
        self.commit(self.author, source, b"candidate\n")
        git(self.author, "push", "-q")
        self.assertEqual(run("--manifest", self.manifest, "sync", "--apply").returncode, 0)
        result, _ = self.plan()
        report = json.loads(result.stdout)
        candidate = next(item for item in report["candidates"] if item["source"] == source)
        self.assertEqual(candidate["owner"], "APP-229")

    def test_stale_source_sha_plan_is_refused_at_apply(self):
        planned, plan = self.plan()
        self.assertEqual(planned.returncode, 0)
        self.commit(self.source, "later.md", b"later\n")
        stale = self.apply(plan)
        self.assertNotEqual(stale.returncode, 0)
        self.assertIn("freshness_error", stale.stdout)

    def test_missing_or_wrong_plan_version_is_refused(self):
        planned, plan_path = self.plan()
        self.assertEqual(planned.returncode, 0)
        for version in (None, 999):
            plan = json.loads(planned.stdout)
            if version is None:
                plan.pop("version")
            else:
                plan["version"] = version
            plan_path.write_text(json.dumps(plan), encoding="utf-8")
            result = self.apply(plan_path)
            self.assertNotEqual(result.returncode, 0)
            self.assertIn("invalid_plan_version", result.stdout)

    def test_remote_advance_after_plan_is_refused_without_local_fetch(self):
        planned, plan = self.plan()
        self.assertEqual(planned.returncode, 0)
        self.commit(self.author, "remote-later.md", b"later\n")
        git(self.author, "push", "-q")
        stale = self.apply(plan)
        self.assertNotEqual(stale.returncode, 0)
        self.assertIn("freshness_error", stale.stdout)

    def test_tampered_plan_outside_root_is_refused_before_writes(self):
        planned, plan_path = self.plan()
        self.assertEqual(planned.returncode, 0)
        plan = json.loads(plan_path.read_text(encoding="utf-8"))
        plan["actions"][0]["mirror"] = "../escaped.md"
        plan_path.write_text(json.dumps(plan), encoding="utf-8")
        result = self.apply(plan_path)
        self.assertNotEqual(result.returncode, 0)
        self.assertIn("outside_mirror_root", result.stdout)
        self.assertFalse((self.base / "escaped.md").exists())
        self.assertFalse(self.state.exists())

    def test_symlink_escape_created_after_plan_is_refused(self):
        planned, plan_path = self.plan()
        self.assertEqual(planned.returncode, 0)
        outside = self.base / "outside"
        outside.mkdir()
        mirror_root = self.docs / "mirrors"
        mirror_root.mkdir()
        (mirror_root / "server").symlink_to(outside, target_is_directory=True)
        result = self.apply(plan_path)
        self.assertNotEqual(result.returncode, 0)
        self.assertIn("outside_mirror_root", result.stdout)
        self.assertFalse((outside / "APP-1/spec.md").exists())
        self.assertFalse(self.state.exists())

    def test_plan_with_errors_is_refused_before_writes(self):
        planned, plan_path = self.plan()
        self.assertEqual(planned.returncode, 0)
        plan = json.loads(plan_path.read_text(encoding="utf-8"))
        plan["errors"] = [{"type": "injected"}]
        plan_path.write_text(json.dumps(plan), encoding="utf-8")
        result = self.apply(plan_path)
        self.assertNotEqual(result.returncode, 0)
        self.assertIn("plan_has_errors", result.stdout)
        self.assertFalse(self.state.exists())

    def test_non_manifest_action_is_refused_before_writes(self):
        planned, plan_path = self.plan()
        self.assertEqual(planned.returncode, 0)
        plan = json.loads(plan_path.read_text(encoding="utf-8"))
        plan["actions"][0]["source"] = "docs/issues/APP-999/spec.md"
        plan_path.write_text(json.dumps(plan), encoding="utf-8")
        result = self.apply(plan_path)
        self.assertNotEqual(result.returncode, 0)
        self.assertIn("non_manifest_action", result.stdout)
        self.assertFalse(self.state.exists())

    def test_destination_outside_mirror_root_is_refused(self):
        self.write_manifest(mappings=[{
            "source": "docs/issues/APP-1/spec.md",
            "mirror": "canonical.md",
            "owner": "APP-1",
        }])
        result, _ = self.plan()
        self.assertNotEqual(result.returncode, 0)
        self.assertIn("outside_mirror_root", result.stdout)

    def test_mapping_without_app_owner_is_refused(self):
        self.write_manifest(mappings=[{
            "source": "docs/issues/APP-1/spec.md",
            "mirror": "mirrors/server/no-owner/spec.md",
            "owner": "",
        }])
        result, _ = self.plan()
        self.assertNotEqual(result.returncode, 0)
        self.assertIn("missing_ownership", result.stdout)
