"""Contract tests for Codex knowledge-graph analysis and publication."""

from __future__ import annotations

import json
import re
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

    def test_prompt_analyzes_a_detached_disposable_worktree_at_the_captured_remote_dev_sha(self) -> None:
        """Analyzing a developer checkout could leak uncommitted work into the published graph."""
        prompt = PROMPT.read_text(encoding="utf-8")

        self.assertIn("`git ls-remote`", prompt)
        self.assertIn("`origin/dev`", prompt)
        self.assertIn("`git worktree add --detach`", prompt)
        self.assertIn("`UNDERSTAND_NO_WORKTREE_REDIRECT=1`", prompt)
        self.assertIn("현재 작업 트리의 변경 사항은 제외", prompt)

    def test_prompt_restores_and_publishes_the_complete_ua_baseline_through_docs_staging(self) -> None:
        """Skipping a baseline file or promoting one repository early would make incremental graphs non-reproducible."""
        prompt = PROMPT.read_text(encoding="utf-8")

        for required in (
            "`knowledge-graphs/manifest.json`",
            "`activeRunId`",
            "`.ua`",
            "knowledge-graph.json",
            "meta.json",
            "fingerprints.json",
            ".understandignore",
            "intermediate/scan-result.json",
            "`knowledge-graphs/.staging/<runId>/`",
            "원자적 rename",
            "불완전한 staging",
            "active manifest를 변경하지 않는다",
        ):
            self.assertIn(required, prompt)

    def test_prompt_keeps_unsafe_and_external_publication_actions_disabled_until_pilot_gate(self) -> None:
        """Enabling a bypass, push, PR, or Slack before the pilot gate would create an unreviewed external change."""
        prompt = PROMPT.read_text(encoding="utf-8")

        self.assertNotIn("--dangerously-bypass-approvals-and-sandbox", prompt)
        self.assertNotIn("--yolo", prompt)
        for action in ("push", "PR", "Slack"):
            self.assertIn(action, prompt)
        self.assertIn("3회 파일럿", prompt)
        self.assertIn("금지", prompt)
        self.assertIn("실패해도", prompt)
        self.assertIn("JSON 하나", prompt)


class ResultSchemaTests(unittest.TestCase):
    def setUp(self) -> None:
        self.schema = json.loads(SCHEMA.read_text(encoding="utf-8"))

    def test_result_schema_distinguishes_success_no_changes_and_failure(self) -> None:
        """Collapsing these outcomes would make operators unable to tell a healthy no-op from a failed analysis."""
        status = self.schema["properties"]["status"]

        self.assertEqual(status["enum"], ["success", "no_changes", "failed"])
        self.assertEqual(self.schema["properties"]["mode"]["enum"], ["incremental", "full"])
        self.assertIn("failure", self.schema["properties"])
        self.assertIn("manifestPromoted", self.schema["required"])

    def test_every_repository_result_requires_source_sha_validation_and_durable_artifact_paths(self) -> None:
        """Omitting provenance, validation, or paths would make a graph impossible to audit or safely publish."""
        repository = self.schema["$defs"]["repositoryResult"]
        required = set(repository["required"])
        properties = repository["properties"]

        self.assertTrue({"name", "branch", "sourceSha", "status", "validation", "artifacts"} <= required)
        self.assertEqual(properties["branch"]["const"], "dev")
        self.assertIn("pattern", properties["sourceSha"])
        self.assertTrue({"status", "checks"} <= set(properties["validation"]["required"]))
        self.assertEqual(properties["artifacts"]["$ref"], "#/$defs/repositoryArtifacts")
        server_artifacts = self.schema["$defs"]["heymoaServerArtifacts"]
        self.assertTrue({"graphPath", "baselinePath"} <= set(server_artifacts["required"]))
        self.assertIn("heymoa-server", server_artifacts["properties"]["graphPath"]["pattern"])

    def test_schema_requires_one_result_for_each_approved_repository(self) -> None:
        """Allowing fewer or additional repository results could publish an incomplete or unapproved graph set."""
        repositories = self.schema["properties"]["repositories"]

        self.assertEqual(repositories["minItems"], 3)
        self.assertEqual(repositories["maxItems"], 3)
        self.assertTrue(repositories["uniqueItems"])
        self.assertEqual(set(self.schema["$defs"]["repositoryName"]["enum"]), REPOSITORIES)

    def test_schema_conditions_success_on_complete_validated_non_null_artifacts(self) -> None:
        """A top-level success with a failed repository or missing artifact would falsely allow manifest promotion."""
        conditions = self.schema["allOf"]

        self.assertTrue(any(rule.get("then", {}).get("properties", {}).get("manifestPromoted", {}).get("const") is True for rule in conditions))
        self.assertTrue(any(rule.get("then", {}).get("properties", {}).get("manifestPromoted", {}).get("const") is False for rule in conditions))
        success_rule = next(
            rule
            for rule in conditions
            if rule.get("if", {}).get("properties", {}).get("status", {}).get("const") == "success"
        )
        restrictions = success_rule["then"]["properties"]["repositories"]["allOf"]
        self.assertEqual(len(restrictions), 5)
        unavailable = self.schema["$defs"]["unavailableArtifacts"]
        self.assertEqual(unavailable["properties"]["graphPath"]["const"], None)
        self.assertEqual(unavailable["properties"]["baselinePath"]["const"], None)

    def test_positive_and_negative_result_samples_obey_the_publication_contract(self) -> None:
        """Changing the success gate, artifact binding, or failure gate would reject the valid sample or admit a bad one."""
        valid = _success_result()
        failed_repository = _success_result()
        failed_repository["repositories"][1]["status"] = "failed"
        missing_artifact = _success_result()
        missing_artifact["repositories"][2]["artifacts"]["baselinePath"] = None
        valid_failure = _failed_result()
        promoted_failure = _failed_result()
        promoted_failure["manifestPromoted"] = True
        wrong_repository_path = _success_result()
        wrong_repository_path["repositories"][0]["artifacts"]["graphPath"] = (
            "knowledge-graphs/heymoa-web/runs/20260726T030405Z/.ua/knowledge-graph.json"
        )

        self.assertTrue(_sample_obeys_contract(valid, self.schema))
        self.assertTrue(_sample_obeys_contract(valid_failure, self.schema))
        self.assertFalse(_sample_obeys_contract(failed_repository, self.schema))
        self.assertFalse(_sample_obeys_contract(missing_artifact, self.schema))
        self.assertFalse(_sample_obeys_contract(promoted_failure, self.schema))
        self.assertFalse(_sample_obeys_contract(wrong_repository_path, self.schema))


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


def _success_result() -> dict[str, object]:
    run_id = "20260726T030405Z"
    repositories = []
    for name in ("heymoa-server", "heymoa-web", "heymoa-ai"):
        root = f"knowledge-graphs/{name}/runs/{run_id}/.ua"
        repositories.append(
            {
                "name": name,
                "branch": "dev",
                "sourceSha": "a" * 40,
                "status": "success",
                "validation": {"status": "passed", "checks": ["all required .ua files copied"]},
                "artifacts": {
                    "graphPath": f"{root}/knowledge-graph.json",
                    "baselinePath": root,
                },
            }
        )
    return {
        "schemaVersion": "1.0",
        "runId": run_id,
        "mode": "full",
        "status": "success",
        "manifestPromoted": True,
        "repositories": repositories,
    }


def _failed_result() -> dict[str, object]:
    result = _success_result()
    result["status"] = "failed"
    result["failure"] = "heymoa-ai validation failed"
    result["manifestPromoted"] = False
    result["repositories"][2] = {
        "name": "heymoa-ai",
        "branch": "dev",
        "sourceSha": None,
        "status": "failed",
        "validation": {"status": "failed", "checks": ["origin/dev SHA unavailable"]},
        "artifacts": {"graphPath": None, "baselinePath": None},
    }
    return result


def _sample_obeys_contract(result: dict[str, object], schema: dict[str, object]) -> bool:
    """Validate the contract-critical sample rules with the standard library only."""
    if set(result) - set(schema["properties"]):
        return False
    if result.get("status") not in schema["properties"]["status"]["enum"]:
        return False
    if not isinstance(result.get("manifestPromoted"), bool):
        return False
    repositories = result.get("repositories")
    if not isinstance(repositories, list) or {entry.get("name") for entry in repositories} != REPOSITORIES:
        return False
    run_id = result.get("runId")
    if not isinstance(run_id, str) or re.fullmatch(r"[0-9]{8}T[0-9]{6}Z", run_id) is None:
        return False

    for entry in repositories:
        if entry.get("branch") != "dev":
            return False
        artifacts = entry.get("artifacts", {})
        artifact_definition = {
            "heymoa-server": "heymoaServerArtifacts",
            "heymoa-web": "heymoaWebArtifacts",
            "heymoa-ai": "heymoaAiArtifacts",
        }[entry["name"]]
        artifact_schema = schema["$defs"][artifact_definition]["properties"]
        complete_paths = (
            isinstance(artifacts.get("graphPath"), str)
            and isinstance(artifacts.get("baselinePath"), str)
            and re.fullmatch(artifact_schema["graphPath"]["pattern"], artifacts["graphPath"]) is not None
            and re.fullmatch(artifact_schema["baselinePath"]["pattern"], artifacts["baselinePath"]) is not None
        )
        unavailable = schema["$defs"]["unavailableArtifacts"]["properties"]
        unavailable_paths = (
            artifacts.get("graphPath") == unavailable["graphPath"]["const"]
            and artifacts.get("baselinePath") == unavailable["baselinePath"]["const"]
        )
        if not complete_paths and not unavailable_paths:
            return False

    if result["status"] == "success":
        return result["manifestPromoted"] and all(
            entry.get("status") in {"success", "no_changes"}
            and entry.get("validation", {}).get("status") == "passed"
            and isinstance(entry.get("sourceSha"), str)
            and entry.get("artifacts", {}).get("graphPath") is not None
            and entry.get("artifacts", {}).get("baselinePath") is not None
            for entry in repositories
        )
    if result["status"] == "failed":
        return not result["manifestPromoted"] and isinstance(result.get("failure"), str) and bool(result["failure"])
    return result["status"] == "no_changes" and not result["manifestPromoted"] and all(
        entry.get("validation", {}).get("status") == "passed" for entry in repositories
    )


if __name__ == "__main__":
    unittest.main()
