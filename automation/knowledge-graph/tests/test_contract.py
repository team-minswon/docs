"""Contract tests for Codex knowledge-graph analysis and publication."""

from __future__ import annotations

import json
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parents[3]
PROMPT = ROOT / "automation/knowledge-graph/prompt.md"
SCHEMA = ROOT / "automation/knowledge-graph/result.schema.json"
MANIFEST = ROOT / "knowledge-graphs/manifest.json"
README = ROOT / "knowledge-graphs/README.md"
REPOSITORIES = {"heymoa-server", "heymoa-web", "heymoa-ai"}


class AnalysisContractTests(unittest.TestCase):
    def test_prompt_bounds_analysis_to_the_three_dev_repositories_and_docs_outputs(self) -> None:
        """Removing a source boundary would let an analysis alter or describe an unapproved repository."""
        prompt = PROMPT.read_text(encoding="utf-8")

        for repository in REPOSITORIES:
            self.assertIn(repository, prompt)
        self.assertIn("`dev`", prompt)
        self.assertIn("`/home/soma/Project/docs`", prompt)
        self.assertIn("`knowledge-graphs/`", prompt)
        self.assertIn("`understand-anything:understand`", prompt)
        self.assertIn("임시 worktree", prompt)
        self.assertIn("원본 코드 저장소에는 쓰지 않는다", prompt)

    def test_prompt_keeps_unsafe_and_external_publication_actions_disabled_until_pilot_gate(self) -> None:
        """Enabling a bypass, push, PR, or Slack before the pilot gate would create an unreviewed external change."""
        prompt = PROMPT.read_text(encoding="utf-8")

        self.assertNotIn("--dangerously-bypass-approvals-and-sandbox", prompt)
        self.assertNotIn("--yolo", prompt)
        for action in ("push", "PR", "Slack"):
            self.assertIn(action, prompt)
        self.assertIn("3회 파일럿", prompt)
        self.assertIn("금지", prompt)


class ResultSchemaTests(unittest.TestCase):
    def setUp(self) -> None:
        self.schema = json.loads(SCHEMA.read_text(encoding="utf-8"))

    def test_result_schema_distinguishes_success_no_changes_and_failure(self) -> None:
        """Collapsing these outcomes would make operators unable to tell a healthy no-op from a failed analysis."""
        status = self.schema["properties"]["status"]

        self.assertEqual(status["enum"], ["success", "no_changes", "failed"])
        self.assertEqual(self.schema["properties"]["mode"]["enum"], ["incremental", "full"])
        self.assertIn("failure", self.schema["properties"])

    def test_every_repository_result_requires_source_sha_validation_and_durable_artifact_paths(self) -> None:
        """Omitting provenance, validation, or paths would make a graph impossible to audit or safely publish."""
        repository = self.schema["$defs"]["repositoryResult"]
        required = set(repository["required"])
        properties = repository["properties"]

        self.assertTrue({"name", "branch", "sourceSha", "status", "validation", "artifacts"} <= required)
        self.assertEqual(properties["branch"]["const"], "dev")
        self.assertIn("pattern", properties["sourceSha"])
        self.assertTrue({"status", "checks"} <= set(properties["validation"]["required"]))
        self.assertTrue({"graphPath", "baselinePath"} <= set(properties["artifacts"]["required"]))

    def test_schema_requires_one_result_for_each_approved_repository(self) -> None:
        """Allowing fewer or additional repository results could publish an incomplete or unapproved graph set."""
        repositories = self.schema["properties"]["repositories"]

        self.assertEqual(repositories["minItems"], 3)
        self.assertEqual(repositories["maxItems"], 3)
        self.assertTrue(repositories["uniqueItems"])
        self.assertEqual(set(self.schema["$defs"]["repositoryName"]["enum"]), REPOSITORIES)


class ManifestContractTests(unittest.TestCase):
    def setUp(self) -> None:
        self.manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))

    def test_manifest_starts_with_exactly_the_three_dev_repositories(self) -> None:
        """Adding another source or branch would breach the launcher’s fixed input boundary."""
        repositories = self.manifest["repositories"]

        self.assertEqual({entry["name"] for entry in repositories}, REPOSITORIES)
        self.assertEqual(len(repositories), 3)
        self.assertTrue(all(entry["branch"] == "dev" for entry in repositories))
        self.assertIsNone(self.manifest["activeRunId"])

    def test_manifest_promotes_only_a_common_fully_successful_run_after_all_validation(self) -> None:
        """Promoting one repository early could make the central manifest describe a mixed run."""
        publication = self.manifest["publication"]
        readme = README.read_text(encoding="utf-8")

        self.assertEqual(publication["promotionPolicy"], "all-three-successful-same-run-id")
        self.assertEqual(publication["targetBranch"], "main")
        self.assertEqual(publication["branchPrefix"], "automation/knowledge-graph-")
        self.assertIn("세 저장소 모두", readme)
        self.assertIn("동일한 `runId`", readme)
        self.assertIn("검증", readme)


if __name__ == "__main__":
    unittest.main()
