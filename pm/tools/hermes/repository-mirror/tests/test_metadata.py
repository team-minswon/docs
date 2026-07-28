import importlib.util
import hashlib
import json
import tempfile
import sys
import unittest
from unittest import mock
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
import metadata


class MetadataTest(unittest.TestCase):
    def metadata_fixture(self, root):
        manifest = {
            "version": 2, "mirror_root": "mirrors", "current_root": "mirrors/current",
            "repositories": [{"name": "ai", "mappings": [
                {"owner": "APP-1", "source": "a.md", "target_name": "spec.md"}]}],
        }
        body = b"spec\n"
        destination = root / "current/ai/APP-1/spec.md"
        destination.parent.mkdir(parents=True)
        destination.write_bytes(body)
        state = {"version": 2, "mappings": {
            "mirrors/current/ai/APP-1/spec.md": {
                "mirror_sha256": hashlib.sha256(body).hexdigest(),
                "repository": "ai", "source": "a.md", "source_sha": "a" * 40,
            },
        }}
        issues = [{"id": "APP-1", "title": "one", "parentId": None,
                   "updatedAt": "2026-07-28T00:00:00Z"}]
        return manifest, state, metadata.build_catalog(manifest, issues), destination

    def test_global_same_app_aggregation_and_parent_move_does_not_move_body(self):
        manifest = {"version": 2, "mirror_root": "mirrors", "current_root": "mirrors/current",
                    "repositories": [
            {"name": "ai", "mappings": [{"owner": "APP-2", "source": "a.md",
                                         "target_name": "spec.md"}]},
            {"name": "web", "mappings": [{"owner": "APP-2", "source": "w.md",
                                          "target_name": "plan.md"}]}]}
        issues = [
            {"id": "APP-1", "title": "parent", "parentId": None, "updatedAt": "2026-01-01T00:00:00Z"},
            {"id": "APP-2", "title": "child", "parentId": "APP-1", "updatedAt": "2026-01-01T00:00:00Z"}]
        first = metadata.build_catalog(manifest, issues)
        node = first["issues"]["APP-2"]
        self.assertEqual(set(node["documents"]), {"ai", "web"})
        paths = [doc["current"] for docs in node["documents"].values() for doc in docs]
        issues[1]["parentId"] = None
        second = metadata.build_catalog(manifest, issues)
        self.assertEqual(paths, [doc["current"] for docs in
                                 second["issues"]["APP-2"]["documents"].values() for doc in docs])
        self.assertIsNone(second["issues"]["APP-2"]["parent"])
        self.assertEqual(first["issues"]["APP-1"]["documents"], {"ai": [], "web": []})

    def test_catalog_prunes_unreferenced_bodyless_parent_and_unrelated_node(self):
        manifest = {
            "version": 2, "mirror_root": "mirrors", "current_root": "mirrors/current",
            "repositories": [{"name": "ai", "mappings": [
                {"owner": "APP-2", "source": "a.md", "target_name": "spec.md"}]}],
        }
        raw = [
            {"id": "APP-1", "title": "old parent", "parentId": None},
            {"id": "APP-2", "title": "owner", "parentId": None},
            {"id": "APP-999", "title": "unrelated", "parentId": None},
        ]
        catalog = metadata.build_catalog(manifest, raw)
        self.assertEqual(set(catalog["issues"]), {"APP-2"})

    def test_json_and_run_are_byte_deterministic(self):
        manifest = {"repositories": [], "version": 2}
        args = ("2026-07-28", "2026-07-28T12:00:00+09:00", manifest, {}, [])
        self.assertEqual(metadata.json_bytes(metadata.build_run(*args)),
                         metadata.json_bytes(metadata.build_run(*args)))

    def test_run_records_deterministic_linear_hierarchy_details(self):
        manifest = {"repositories": [], "version": 2}
        linear = {
            "base_checkpoint": "2026-07-27T00:00:00Z",
            "window_end": "2026-07-28T00:00:00Z",
            "changed_identifiers": ["APP-2", "APP-1"],
            "explanation": "Linear hierarchy metadata changed for APP-1, APP-2",
        }
        run = metadata.build_run(
            "2026-07-28", "2026-07-28T00:00:00Z", manifest, {}, [],
            linear=linear)
        self.assertEqual(run["linear"]["changed_identifiers"], ["APP-1", "APP-2"])
        self.assertTrue(run["linear"]["explanation"])
        self.assertEqual(metadata.json_bytes(run), metadata.json_bytes(
            metadata.build_run("2026-07-28", "2026-07-28T00:00:00Z",
                               manifest, {}, [], linear=linear)))
        with self.assertRaisesRegex(ValueError, "non-empty explanation"):
            metadata.build_run(
                "2026-07-28", "2026-07-28T00:00:00Z", manifest, {}, [],
                linear={**linear, "explanation": ""})

    def test_validate_metadata_rejects_extra_file_extra_state_and_missing_file(self):
        for mode in ("extra_file", "extra_state", "missing_file"):
            with self.subTest(mode=mode), tempfile.TemporaryDirectory() as td:
                root = Path(td)
                manifest, state, catalog, destination = self.metadata_fixture(root)
                if mode == "extra_file":
                    extra = root / "current/ai/APP-1/orphan.md"
                    extra.write_text("orphan")
                elif mode == "extra_state":
                    state["mappings"]["mirrors/current/ai/APP-9/orphan.md"] = {}
                else:
                    destination.unlink()
                with self.assertRaises(ValueError):
                    metadata.validate_metadata(manifest, state, catalog, root)

    def test_validate_metadata_rejects_symlink(self):
        with tempfile.TemporaryDirectory() as td:
            root = Path(td)
            manifest, state, catalog, destination = self.metadata_fixture(root)
            target = root / "target.md"
            target.write_bytes(destination.read_bytes())
            destination.unlink()
            destination.symlink_to(target)
            with self.assertRaisesRegex(ValueError, "symlink"):
                metadata.validate_metadata(manifest, state, catalog, root)

    def test_render_index_uses_explicit_date_only(self):
        catalog = {"issues": {}}
        latest = {"repositories": {}, "last_successful_run": None}
        self.assertIn("> 갱신일 2026-07-28",
                      metadata.render_index(catalog, latest, "2026-07-28"))

    def test_bootstrap_transaction_rolls_back(self):
        manifest = {"version": 2, "mirror_root": "mirrors", "current_root": "mirrors/current",
                    "repositories": [{"name": "ai", "mappings": [
                        {"owner": "APP-1", "source": "a.md", "target_name": "spec.md"}]}]}
        state = {"mappings": {"mirrors/current/ai/APP-1/spec.md": {
            "repository": "ai", "source_sha": "a" * 40}}}
        issues = [issue := {"id": "APP-1", "title": "one", "parentId": None,
                            "updatedAt": "2026-07-28T00:00:00Z"}]
        with tempfile.TemporaryDirectory() as td:
            root = Path(td)
            current = root / "current/ai/APP-1/spec.md"
            current.parent.mkdir(parents=True)
            current.write_bytes(b"x")
            paths = [root / "catalog.json", root / "latest.json", root / "INDEX.md"]
            for path in paths: path.write_bytes(b"before")
            original = metadata.atomic_write
            calls = 0
            def fail_second(path, body):
                nonlocal calls
                calls += 1
                if calls == 2: raise OSError("injected")
                original(path, body)
            with mock.patch.object(metadata, "atomic_write", fail_second):
                with self.assertRaises(OSError):
                    metadata.write_bootstrap_transaction(
                        root, *metadata.bootstrap(manifest, state, issues,
                                                 "2026-07-28T00:00:00Z"))
            self.assertEqual([p.read_bytes() for p in paths], [b"before"] * 3)

    def test_bootstrap_verification_failure_rolls_back_all_three(self):
        with tempfile.TemporaryDirectory() as td:
            root = Path(td)
            paths = [root / "catalog.json", root / "latest.json", root / "INDEX.md"]
            for path in paths:
                path.write_bytes(b"before")
            original = metadata.verify_exact_bytes
            calls = 0

            def fail_verification(path, body):
                nonlocal calls
                calls += 1
                if calls == 2:
                    raise ValueError("injected verification failure")
                original(path, body)

            with mock.patch.object(
                    metadata, "verify_exact_bytes", fail_verification):
                with self.assertRaisesRegex(ValueError, "injected"):
                    metadata.write_bootstrap_transaction(
                        root, {"catalog": True}, {"latest": True}, "index\n")
            self.assertEqual([path.read_bytes() for path in paths], [b"before"] * 3)


if __name__ == "__main__":
    unittest.main()
