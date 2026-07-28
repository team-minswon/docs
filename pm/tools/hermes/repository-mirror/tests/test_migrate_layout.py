import importlib.util
import json
import tempfile
import unittest
from unittest import mock
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
SPEC = importlib.util.spec_from_file_location("migrate_layout", ROOT / "migrate_layout.py")
layout = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(layout)


class LayoutMigrationTest(unittest.TestCase):
    def fixture(self, root):
        old = root / "mirrors/web/deep/APP-1/spec.md"
        old.parent.mkdir(parents=True)
        old.write_bytes(b"exact")
        manifest = {"version": 2, "mirror_root": "mirrors",
                    "current_root": "mirrors/current", "repositories": [{
            "name": "web", "mappings": [
                {"owner": "APP-1", "source": "docs/spec.md", "target_name": "spec.md"}]}]}
        state = {"version": 2, "mappings": {"mirrors/current/web/APP-1/spec.md": {
            "legacy_mirror": "mirrors/web/deep/APP-1/spec.md",
            "mirror_sha256": layout.digest(b"exact")}}}
        return manifest, state

    def test_success_removes_legacy_and_second_plan_is_idempotent(self):
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            manifest, state = self.fixture(root)
            state_path = root / "state.json"
            state_path.write_text(json.dumps(state))
            plan = layout.build_layout_plan(root, manifest, state)
            layout.apply_layout_plan(root, manifest, state, plan, state_path)
            self.assertNotIn("legacy_mirror", next(iter(state["mappings"].values())))
            second = layout.build_layout_plan(root, manifest, state)
            self.assertEqual(second["summary"], {"move": 0, "delete_index": 0, "errors": 0})

    def test_state_write_failure_rolls_back_layout_and_state(self):
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            manifest, state = self.fixture(root)
            state_path = root / "state.json"
            original = json.dumps(state).encode()
            state_path.write_bytes(original)
            plan = layout.build_layout_plan(root, manifest, state)
            with mock.patch.object(layout, "write_json_atomic", side_effect=OSError("state")):
                with self.assertRaises(OSError):
                    layout.apply_layout_plan(root, manifest, state, plan, state_path)
            self.assertEqual(state_path.read_bytes(), original)
            self.assertTrue(root.joinpath(next(iter(state["mappings"].values()))["legacy_mirror"]).exists())
    def test_dry_run_then_apply_moves_only_mapped_bytes(self):
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            old = root / "mirrors/web/deep/APP-1/spec.md"
            old.parent.mkdir(parents=True)
            old.write_bytes(b"\x00exact\r\n")
            (old.parent / "INDEX.md").write_text("generated", encoding="utf-8")
            manifest = {
                "version": 2,
                "mirror_root": "mirrors",
                "current_root": "mirrors/current",
                "repositories": [{
                    "name": "web",
                    "mappings": [{"owner": "APP-1", "source": "docs/spec.md", "target_name": "spec.md"}],
                }],
            }
            state = {
                "version": 2,
                "mappings": {
                    "mirrors/current/web/APP-1/spec.md": {
                        "legacy_mirror": "mirrors/web/deep/APP-1/spec.md",
                        "mirror_sha256": layout.digest(b"\x00exact\r\n"),
                    }
                },
            }
            plan = layout.build_layout_plan(root, manifest, state)
            self.assertEqual(plan["summary"], {"move": 1, "delete_index": 1, "errors": 0})
            self.assertTrue(old.exists())
            layout.apply_layout_plan(root, manifest, state, plan)
            new = root / "mirrors/current/web/APP-1/spec.md"
            self.assertEqual(new.read_bytes(), b"\x00exact\r\n")
            self.assertFalse(old.exists())
            self.assertFalse((old.parent / "INDEX.md").exists())

    def test_only_indexes_on_mapped_legacy_navigation_paths_are_deleted(self):
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            manifest, state = self.fixture(root)
            legacy_index = root / "mirrors/web/deep/INDEX.md"
            legacy_index.write_text("generated")
            unrelated = root / "mirrors/manual/INDEX.md"
            unrelated.parent.mkdir(parents=True)
            unrelated.write_text("manual")
            plan = layout.build_layout_plan(root, manifest, state)
            deleted = {
                action["path"] for action in plan["actions"]
                if action["action"] == "delete_index"
            }
            self.assertIn("mirrors/web/deep/INDEX.md", deleted)
            self.assertNotIn("mirrors/manual/INDEX.md", deleted)
            layout.apply_layout_plan(root, manifest, state, plan)
            self.assertEqual(unrelated.read_text(), "manual")

    def test_missing_hash_omitted_action_and_substituted_source_are_refused(self):
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            first = root / "mirrors/old/a.md"
            second = root / "mirrors/old/b.md"
            first.parent.mkdir(parents=True)
            first.write_bytes(b"same")
            second.write_bytes(b"same")
            manifest = {
                "version": 2, "mirror_root": "mirrors", "current_root": "mirrors/current",
                "repositories": [{"name": "web", "mappings": [
                    {"owner": "APP-1", "source": "docs/a.md", "target_name": "a.md"},
                    {"owner": "APP-2", "source": "docs/b.md", "target_name": "b.md"},
                ]}],
            }
            state = {"version": 2, "mappings": {
                "mirrors/current/web/APP-1/a.md": {
                    "legacy_mirror": "mirrors/old/a.md", "mirror_sha256": layout.digest(b"same")},
                "mirrors/current/web/APP-2/b.md": {
                    "legacy_mirror": "mirrors/old/b.md", "mirror_sha256": layout.digest(b"same")},
            }}
            plan = layout.build_layout_plan(root, manifest, state)
            missing_hash = json.loads(json.dumps(plan))
            missing_hash.pop("manifest_sha256")
            with self.assertRaises(ValueError):
                layout.apply_layout_plan(root, manifest, state, missing_hash)
            omitted = json.loads(json.dumps(plan))
            omitted["actions"] = omitted["actions"][:-1]
            with self.assertRaises(ValueError):
                layout.apply_layout_plan(root, manifest, state, omitted)
            substituted = json.loads(json.dumps(plan))
            substituted["actions"][0]["source"] = "mirrors/old/b.md"
            with self.assertRaises(ValueError):
                layout.apply_layout_plan(root, manifest, state, substituted)
            self.assertEqual(first.read_bytes(), b"same")
            self.assertEqual(second.read_bytes(), b"same")

    def test_mid_run_failure_rolls_back_moves_and_deleted_indexes(self):
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            old = root / "mirrors/web/APP-1/spec.md"
            index = root / "mirrors/web/APP-1/INDEX.md"
            old.parent.mkdir(parents=True)
            old.write_bytes(b"body")
            index.write_bytes(b"index\r\n")
            manifest = {
                "version": 2, "mirror_root": "mirrors", "current_root": "mirrors/current",
                "repositories": [{"name": "web", "mappings": [
                    {"owner": "APP-1", "source": "docs/spec.md", "target_name": "spec.md"}]}],
            }
            state = {"version": 2, "mappings": {
                "mirrors/current/web/APP-1/spec.md": {
                    "legacy_mirror": "mirrors/web/APP-1/spec.md",
                    "mirror_sha256": layout.digest(b"body"),
                }}}
            plan = layout.build_layout_plan(root, manifest, state)
            real_unlink = Path.unlink
            injected = False
            def fail_index_unlink(path, *args, **kwargs):
                nonlocal injected
                if path == index and not injected:
                    injected = True
                    raise OSError("injected")
                return real_unlink(path, *args, **kwargs)
            with mock.patch.object(Path, "unlink", new=fail_index_unlink):
                with self.assertRaises(OSError):
                    layout.apply_layout_plan(root, manifest, state, plan)
            self.assertEqual(old.read_bytes(), b"body")
            self.assertEqual(index.read_bytes(), b"index\r\n")
            self.assertFalse((root / "mirrors/current/web/APP-1/spec.md").exists())

    def test_symlink_escape_and_tampered_plan_are_refused(self):
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            outside = root / "outside"
            outside.mkdir()
            mirror = root / "mirrors"
            mirror.mkdir()
            (mirror / "current").symlink_to(outside, target_is_directory=True)
            manifest = {"version": 2, "mirror_root": "mirrors", "current_root": "mirrors/current"}
            plan = {"version": 1, "actions": [{
                "action": "move", "source": "mirrors/old.md",
                "destination": "mirrors/current/web/APP-1/spec.md", "sha256": "x",
            }]}
            with self.assertRaises(ValueError):
                layout.apply_layout_plan(root, manifest, {"version": 2, "mappings": {}}, plan)


if __name__ == "__main__":
    unittest.main()
