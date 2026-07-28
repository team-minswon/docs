import importlib.util
import json
import tempfile
import unittest
from unittest import mock
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
SPEC = importlib.util.spec_from_file_location("migrate_v1_to_v2", ROOT / "migrate_v1_to_v2.py")
migration = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(migration)


class ManifestMigrationTest(unittest.TestCase):
    def test_converts_mapping_and_state_without_changing_hash(self):
        manifest = {
            "version": 1,
            "mirror_root": "mirrors",
            "repositories": [{
                "name": "web",
                "mappings": [{
                    "mirror": "mirrors/web/APP-102/APP-110/spec.md",
                    "owner": "APP-110",
                    "source": "docs/spec.md",
                }],
            }],
        }
        state = {
            "version": 1,
            "mappings": {
                "mirrors/web/APP-102/APP-110/spec.md": {
                    "mirror_sha256": "abc",
                    "source_sha": "1" * 40,
                    "source": "docs/spec.md",
                    "repository": "web",
                }
            },
        }
        converted, converted_state, latest, report = migration.convert(manifest, state)
        self.assertEqual(
            converted["repositories"][0]["mappings"][0],
            {"owner": "APP-110", "source": "docs/spec.md", "target_name": "spec.md"},
        )
        destination = "mirrors/current/web/APP-110/spec.md"
        self.assertEqual(converted_state["mappings"][destination]["mirror_sha256"], "abc")
        self.assertEqual(
            converted_state["mappings"][destination]["legacy_mirror"],
            "mirrors/web/APP-102/APP-110/spec.md",
        )
        self.assertEqual(latest["repositories"]["web"]["last_synced_sha"], "1" * 40)
        self.assertEqual(report["collisions"], 0)

    def test_collision_refuses_write_and_check_is_read_only(self):
        manifest = {
            "version": 1,
            "mirror_root": "mirrors",
            "repositories": [{
                "name": "web",
                "mappings": [
                    {"mirror": "mirrors/a/spec.md", "owner": "APP-1", "source": "docs/a.md"},
                    {"mirror": "mirrors/b/spec.md", "owner": "APP-1", "source": "docs/b.md"},
                ],
            }],
        }
        with self.assertRaises(ValueError):
            migration.convert(manifest, {"version": 1, "mappings": {}})

    def test_check_is_idempotent_for_already_migrated_v2(self):
        manifest = {
            "version": 2,
            "mirror_root": "mirrors",
            "current_root": "mirrors/current",
            "repositories": [{
                "name": "web",
                "mappings": [{
                    "owner": "APP-1", "source": "docs/spec.md", "target_name": "spec.md",
                }],
            }],
        }
        state = {
            "version": 2,
            "mappings": {
                "mirrors/current/web/APP-1/spec.md": {"mirror_sha256": "abc"}
            },
        }
        converted, converted_state, latest, report = migration.convert(manifest, state)
        self.assertEqual(converted, manifest)
        self.assertEqual(converted_state, state)
        self.assertEqual(report["mappings"], 1)
        self.assertEqual(report["missing_sources"], 0)

    def test_three_file_write_rolls_back_on_mid_transaction_failure(self):
        with tempfile.TemporaryDirectory() as temporary:
            root = Path(temporary)
            paths = [root / name for name in ("manifest.json", "state.json", "latest.json")]
            originals = [b'{"version":1,"mirror_root":"mirrors","repositories":[]}',
                         b'{"version":1,"mappings":{}}', b'{"old":true}']
            for path, body in zip(paths, originals):
                path.write_bytes(body)
            manifest = json.loads(originals[0])
            state = json.loads(originals[1])
            converted, converted_state, latest, _ = migration.convert(manifest, state)
            real_replace = migration.os.replace
            commits = 0
            def fail_second_commit(source, destination):
                nonlocal commits
                if ".migration-" in Path(source).name:
                    commits += 1
                    if commits == 2:
                        raise OSError("injected")
                return real_replace(source, destination)
            with mock.patch.object(migration.os, "replace", side_effect=fail_second_commit):
                with self.assertRaises(OSError):
                    migration.write_schema_transaction(
                        [(paths[0], converted), (paths[1], converted_state), (paths[2], latest)])
            self.assertEqual([path.read_bytes() for path in paths], originals)

    def test_rejects_unsafe_names_and_empty_target(self):
        base = {
            "version": 2, "mirror_root": "mirrors", "current_root": "mirrors/current",
            "repositories": [{"name": "web", "mappings": [
                {"owner": "APP-1", "source": "docs/a.md", "target_name": "a.md"}]}],
        }
        for field, value in (("name", "../web"), ("owner", "xAPP-1"), ("target_name", "")):
            manifest = json.loads(json.dumps(base))
            target = manifest["repositories"][0]
            if field != "name":
                target = target["mappings"][0]
            target[field] = value
            with self.subTest(field=field, value=value), self.assertRaises(ValueError):
                migration.convert(manifest, {"version": 2, "mappings": {}})


if __name__ == "__main__":
    unittest.main()
