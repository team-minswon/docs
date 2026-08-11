"""Behavioral tests for the deterministic staging validator and publisher."""

from __future__ import annotations

import json
import sys
import tempfile
import unittest
from pathlib import Path


BUNDLE = Path(__file__).resolve().parents[1]
ROOT = Path(__file__).resolve().parents[5]
sys.path.insert(0, str(BUNDLE))

try:
    import publisher  # type: ignore[import-not-found]  # noqa: E402
except ModuleNotFoundError:
    publisher = None


RUN_ID = "20260726T030405Z"
REPOSITORIES = ("heymoa-server", "heymoa-web", "heymoa-ai")
GRAPH_ROOT = Path("pm/tools/hermes/knowledge-graph/graphs")


class PublisherTests(unittest.TestCase):
    def test_publisher_boundary_exists(self) -> None:
        """Without this component Codex would remain responsible for durable publication."""
        self.assertIsNotNone(publisher)

    def setUp(self) -> None:
        if publisher is None and self._testMethodName != "test_publisher_boundary_exists":
            self.skipTest("publisher boundary is not implemented")
        self.temporary_directory = tempfile.TemporaryDirectory()
        self.docs_root = Path(self.temporary_directory.name)
        self.result_path = self.docs_root / "result.json"
        self.result = _successful_staging_result()
        _write_complete_staging(self.docs_root, RUN_ID)
        self.result_path.write_text(json.dumps(self.result), encoding="utf-8")

    def tearDown(self) -> None:
        self.temporary_directory.cleanup()

    def test_dry_run_validates_complete_staging_without_promoting_it(self) -> None:
        """Changing dry-run into a write would let a pilot mutate durable graph state."""
        plan = publisher.publish(self.result_path, docs_root=self.docs_root)

        self.assertEqual(plan["status"], "validated")
        self.assertFalse(plan["promoted"])
        self.assertEqual(plan["externalPublication"], "disabled")
        self.assertFalse((self.docs_root / GRAPH_ROOT / "manifest.json").exists())
        self.assertTrue((self.docs_root / GRAPH_ROOT / ".staging" / RUN_ID).is_dir())

    def test_promotion_rejects_an_incomplete_repository_before_any_durable_write(self) -> None:
        """Skipping one required .ua file would otherwise publish a mixed, unusable baseline."""
        incomplete = self.docs_root / GRAPH_ROOT / ".staging" / RUN_ID / "heymoa-web/.ua/meta.json"
        incomplete.unlink()

        with self.assertRaisesRegex(publisher.PublisherError, "complete staging"):
            publisher.publish(self.result_path, docs_root=self.docs_root, promote=True)

        self.assertFalse((self.docs_root / GRAPH_ROOT / "manifest.json").exists())
        self.assertFalse((self.docs_root / GRAPH_ROOT / "heymoa-server/runs" / RUN_ID).exists())

    def test_promotion_rejects_artifact_paths_outside_the_allowlisted_staging_run(self) -> None:
        """Accepting a durable or arbitrary path would let Codex select publisher inputs."""
        self.result["repositories"][0]["artifacts"]["graphPath"] = (
            "pm/tools/hermes/knowledge-graph/graphs/heymoa-server/runs/20260726T030405Z/.ua/knowledge-graph.json"
        )
        self.result_path.write_text(json.dumps(self.result), encoding="utf-8")

        with self.assertRaisesRegex(publisher.PublisherError, "allowlisted staging"):
            publisher.publish(self.result_path, docs_root=self.docs_root, promote=True)

        self.assertFalse((self.docs_root / GRAPH_ROOT / "manifest.json").exists())

    def test_explicit_promotion_moves_all_three_validated_staging_sets_and_keeps_external_actions_disabled(self) -> None:
        """A publisher that omits one source or enables Git/Slack side effects breaks the safety gate."""
        plan = publisher.publish(self.result_path, docs_root=self.docs_root, promote=True)

        manifest = json.loads((self.docs_root / GRAPH_ROOT / "manifest.json").read_text(encoding="utf-8"))
        self.assertTrue(plan["promoted"])
        self.assertEqual(plan["externalPublication"], "disabled")
        self.assertEqual(manifest["activeRunId"], RUN_ID)
        self.assertEqual({entry["name"] for entry in manifest["repositories"]}, set(REPOSITORIES))
        for repository in REPOSITORIES:
            durable = self.docs_root / GRAPH_ROOT / repository / "runs" / RUN_ID / ".ua"
            self.assertTrue((durable / "knowledge-graph.json").is_file())
            self.assertFalse((self.docs_root / GRAPH_ROOT / ".staging" / RUN_ID / repository).exists())


def _successful_staging_result() -> dict[str, object]:
    repositories = []
    for name in REPOSITORIES:
        baseline = GRAPH_ROOT / ".staging" / RUN_ID / name / ".ua"
        repositories.append(
            {
                "name": name,
                "branch": "dev",
                "sourceSha": "a" * 40,
                "status": "success",
                "changed": name == "heymoa-server",
                "validation": {"status": "passed", "checks": ["complete .ua set"]},
                "artifacts": {
                    "runId": RUN_ID,
                    "graphPath": str(baseline / "knowledge-graph.json"),
                    "baselinePath": str(baseline),
                },
            }
        )
    return {
        "schemaVersion": "1.0",
        "runId": RUN_ID,
        "mode": "full",
        "status": "success",
        "manifestPromoted": False,
        "repositories": repositories,
    }


def _write_complete_staging(docs_root: Path, run_id: str) -> None:
    for repository in REPOSITORIES:
        artifact_root = docs_root / GRAPH_ROOT / ".staging" / run_id / repository / ".ua"
        (artifact_root / "intermediate").mkdir(parents=True)
        (artifact_root / "knowledge-graph.json").write_text("{}", encoding="utf-8")
        (artifact_root / "meta.json").write_text("{}", encoding="utf-8")
        (artifact_root / "fingerprints.json").write_text("{}", encoding="utf-8")
        (artifact_root / ".understandignore").write_text(".git/\n", encoding="utf-8")
        (artifact_root / "intermediate/scan-result.json").write_text("{}", encoding="utf-8")


if __name__ == "__main__":
    unittest.main()
