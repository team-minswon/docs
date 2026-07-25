"""Contract tests for Codex knowledge-graph analysis and publication."""

from __future__ import annotations

import json
import re
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parents[5]
PROMPT = ROOT / "pm/tools/hermes/knowledge-graph/prompt.md"
SCHEMA = ROOT / "pm/tools/hermes/knowledge-graph/result.schema.json"
MANIFEST = ROOT / "pm/tools/hermes/knowledge-graph/graphs/manifest.json"
README = ROOT / "pm/tools/hermes/knowledge-graph/graphs/README.md"
REPOSITORIES = {"heymoa-server", "heymoa-web", "heymoa-ai"}


class AnalysisContractTests(unittest.TestCase):
    def test_prompt_bounds_analysis_to_the_captured_dev_worktrees_and_docs_outputs(self) -> None:
        """Removing an input boundary could publish a graph from local changes or an unapproved source."""
        prompt = PROMPT.read_text(encoding="utf-8")

        for repository in REPOSITORIES:
            self.assertIn(repository, prompt)
        for required in (
            "`origin/dev`",
            "`git worktree add --detach`",
            "`UNDERSTAND_NO_WORKTREE_REDIRECT=1`",
            "`understand-anything:understand`",
            "현재 작업 트리의 변경 사항은 제외",
            "원본 코드 저장소에는 쓰지 않는다",
            "`pm/tools/hermes/knowledge-graph/graphs/.staging/<runId>/`",
        ):
            self.assertIn(required, prompt)

    def test_prompt_limits_codex_to_complete_staging_and_leaves_promotion_to_the_publisher(self) -> None:
        """Letting Codex rename a manifest would bypass deterministic promotion validation."""
        prompt = PROMPT.read_text(encoding="utf-8")

        for required in (
            "`activeRunId`",
            "knowledge-graph.json",
            "meta.json",
            "fingerprints.json",
            ".understandignore",
            "intermediate/scan-result.json",
            "`pm/tools/hermes/knowledge-graph/graphs/.staging/<runId>/`",
            "artifact.runId",
            "top-level `runId`",
            "Codex는 durable graph·baseline·manifest를 만들거나 바꾸지 않는다",
            "publisher만",
        ):
            self.assertIn(required, prompt)
        for forbidden in ("원자적 rename", "manifest.json.tmp", "manifest.json`으로 교체"):
            self.assertNotIn(forbidden, prompt)

    def test_prompt_keeps_external_actions_disabled_and_writes_one_json_even_on_failure(self) -> None:
        """A bypass or a missing failure result would make the pilot unsafe and non-auditable."""
        prompt = PROMPT.read_text(encoding="utf-8")

        self.assertNotIn("--dangerously-bypass-approvals-and-sandbox", prompt)
        self.assertNotIn("--yolo", prompt)
        for action in ("push", "PR", "Slack", "3회 파일럿", "실패해도", "JSON 하나"):
            self.assertIn(action, prompt)


class ResultSchemaTests(unittest.TestCase):
    def setUp(self) -> None:
        self.schema = json.loads(SCHEMA.read_text(encoding="utf-8"))

    def test_schema_requires_a_boolean_changed_outcome_and_artifact_run_id(self) -> None:
        """A repository no-change state must not be encoded as a second successful status."""
        repository = self.schema["$defs"]["repositoryResult"]
        required = set(repository["required"])
        properties = repository["properties"]
        artifacts = self.schema["$defs"]["heymoaServerArtifacts"]

        self.assertTrue({"name", "branch", "sourceSha", "status", "changed", "validation", "artifacts"} <= required)
        self.assertEqual(properties["branch"]["const"], "dev")
        self.assertEqual(properties["status"]["enum"], ["success", "failed"])
        self.assertEqual(properties["changed"]["type"], "boolean")
        self.assertTrue({"runId", "graphPath", "baselinePath"} <= set(artifacts["required"]))
        self.assertIn("pattern", artifacts["properties"]["runId"])
        self.assertIn("heymoa-server", artifacts["properties"]["graphPath"]["pattern"])

    def test_schema_has_distinct_success_no_changes_and_failure_promotion_gates(self) -> None:
        """Weak conditionals could promote a failed, mixed, or no-op run as a successful graph update."""
        conditions = self.schema["allOf"]
        success = _condition(conditions, "success")
        no_changes = _condition(conditions, "no_changes")
        failure = _condition(conditions, "failed")

        self.assertIs(success["then"]["properties"]["manifestPromoted"]["const"], False)
        self.assertIs(no_changes["then"]["properties"]["manifestPromoted"]["const"], False)
        self.assertIs(failure["then"]["properties"]["manifestPromoted"]["const"], False)
        self.assertEqual(len(success["then"]["properties"]["repositories"]["allOf"]), 6)
        self.assertEqual(len(no_changes["then"]["properties"]["repositories"]["allOf"]), 6)
        self.assertIn("failure", failure["then"]["required"])

    def test_schema_requires_exactly_the_three_approved_repositories(self) -> None:
        """Allowing fewer or additional repository results would make publication incomplete or unapproved."""
        repositories = self.schema["properties"]["repositories"]

        self.assertEqual(repositories["minItems"], 3)
        self.assertEqual(repositories["maxItems"], 3)
        self.assertEqual(set(self.schema["$defs"]["repositoryName"]["enum"]), REPOSITORIES)

    def test_positive_and_negative_samples_obey_the_publication_contract(self) -> None:
        """Incorrect changed/status mixes or a mismatched artifact run must not pass the publication gate."""
        valid_success = _success_result()
        valid_no_changes = _no_changes_result()
        valid_failure = _failed_result()

        success_without_change = _success_result()
        for entry in success_without_change["repositories"]:
            entry["changed"] = False
        no_changes_with_change = _no_changes_result()
        no_changes_with_change["repositories"][1]["changed"] = True
        no_changes_with_failed_repo = _no_changes_result()
        no_changes_with_failed_repo["repositories"][0]["status"] = "failed"
        mismatched_artifact_run = _success_result()
        mismatched_artifact_run["repositories"][0]["artifacts"]["runId"] = "20260727T030405Z"
        mismatched_path_run = _success_result()
        mismatched_path_run["repositories"][1]["artifacts"]["graphPath"] = (
            "pm/tools/hermes/knowledge-graph/graphs/heymoa-web/runs/20260727T030405Z/.ua/knowledge-graph.json"
        )

        self.assertTrue(_sample_obeys_contract(valid_success, self.schema))
        self.assertTrue(_sample_obeys_contract(valid_no_changes, self.schema))
        self.assertTrue(_sample_obeys_contract(valid_failure, self.schema))
        self.assertFalse(_sample_obeys_contract(success_without_change, self.schema))
        self.assertFalse(_sample_obeys_contract(no_changes_with_change, self.schema))
        self.assertFalse(_sample_obeys_contract(no_changes_with_failed_repo, self.schema))
        self.assertFalse(_sample_obeys_contract(mismatched_artifact_run, self.schema))
        self.assertFalse(_sample_obeys_contract(mismatched_path_run, self.schema))


class ManifestContractTests(unittest.TestCase):
    def test_manifest_starts_with_exactly_the_three_dev_repositories(self) -> None:
        """Adding a source or branch would breach the fixed launcher input boundary."""
        manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
        repositories = manifest["repositories"]

        self.assertEqual({entry["name"] for entry in repositories}, REPOSITORIES)
        self.assertEqual(len(repositories), 3)
        self.assertTrue(all(entry["branch"] == "dev" for entry in repositories))
        self.assertIsNone(manifest["activeRunId"])

    def test_manifest_promotion_policy_requires_one_fully_successful_run(self) -> None:
        """Promoting a repository early could make the central manifest describe a mixed run."""
        manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
        readme = README.read_text(encoding="utf-8")

        self.assertEqual(manifest["publication"]["promotionPolicy"], "all-three-successful-same-run-id")
        self.assertIn("세 저장소 모두", readme)
        self.assertIn("동일한 `runId`", readme)


def _condition(conditions: list[dict[str, object]], status: str) -> dict[str, object]:
    return next(
        rule
        for rule in conditions
        if rule.get("if", {}).get("properties", {}).get("status", {}).get("const") == status
    )


def _success_result() -> dict[str, object]:
    run_id = "20260726T030405Z"
    repositories = []
    for name in ("heymoa-server", "heymoa-web", "heymoa-ai"):
        root = f"pm/tools/hermes/knowledge-graph/graphs/.staging/{run_id}/{name}/.ua"
        repositories.append(
            {
                "name": name,
                "branch": "dev",
                "sourceSha": "a" * 40,
                "status": "success",
                "changed": name == "heymoa-server",
                "validation": {"status": "passed", "checks": ["complete .ua set"]},
                "artifacts": {"runId": run_id, "graphPath": f"{root}/knowledge-graph.json", "baselinePath": root},
            }
        )
    return {
        "schemaVersion": "1.0",
        "runId": run_id,
        "mode": "full",
        "status": "success",
        "manifestPromoted": False,
        "repositories": repositories,
    }


def _no_changes_result() -> dict[str, object]:
    result = _success_result()
    result["status"] = "no_changes"
    result["manifestPromoted"] = False
    for entry in result["repositories"]:
        entry["changed"] = False
    return result


def _failed_result() -> dict[str, object]:
    result = _success_result()
    result["status"] = "failed"
    result["manifestPromoted"] = False
    result["failure"] = "heymoa-ai origin/dev SHA unavailable"
    result["repositories"][2] = {
        "name": "heymoa-ai",
        "branch": "dev",
        "sourceSha": None,
        "status": "failed",
        "changed": False,
        "validation": {"status": "failed", "checks": ["origin/dev SHA unavailable"]},
        "artifacts": {"runId": result["runId"], "graphPath": None, "baselinePath": None},
    }
    return result


def _sample_obeys_contract(result: dict[str, object], schema: dict[str, object]) -> bool:
    """Validate the contract-critical samples with the standard library only."""
    if set(result) - set(schema["properties"]) or not isinstance(result.get("manifestPromoted"), bool):
        return False
    run_id = result.get("runId")
    repositories = result.get("repositories")
    if not isinstance(run_id, str) or re.fullmatch(r"[0-9]{8}T[0-9]{6}Z", run_id) is None:
        return False
    if not isinstance(repositories, list) or {entry.get("name") for entry in repositories} != REPOSITORIES:
        return False

    complete = []
    for entry in repositories:
        if entry.get("branch") != "dev" or entry.get("status") not in {"success", "failed"}:
            return False
        if not isinstance(entry.get("changed"), bool):
            return False
        artifacts = entry.get("artifacts", {})
        if artifacts.get("runId") != run_id:
            return False
        definition = {
            "heymoa-server": "heymoaServerArtifacts",
            "heymoa-web": "heymoaWebArtifacts",
            "heymoa-ai": "heymoaAiArtifacts",
        }[entry["name"]]
        paths = schema["$defs"][definition]["properties"]
        is_complete = (
            isinstance(artifacts.get("graphPath"), str)
            and isinstance(artifacts.get("baselinePath"), str)
            and re.fullmatch(paths["graphPath"]["pattern"], artifacts["graphPath"]) is not None
            and re.fullmatch(paths["baselinePath"]["pattern"], artifacts["baselinePath"]) is not None
            and f"/.staging/{run_id}/{entry['name']}/" in artifacts["graphPath"]
            and f"/.staging/{run_id}/{entry['name']}/" in artifacts["baselinePath"] + "/"
        )
        unavailable = artifacts.get("graphPath") is None and artifacts.get("baselinePath") is None
        if not is_complete and not unavailable:
            return False
        complete.append(is_complete)

    if result["status"] == "success":
        return not result["manifestPromoted"] and all(
            entry["status"] == "success"
            and entry["validation"]["status"] == "passed"
            and isinstance(entry["sourceSha"], str)
            and is_complete
            for entry, is_complete in zip(repositories, complete, strict=True)
        ) and any(entry["changed"] for entry in repositories)
    if result["status"] == "no_changes":
        return not result["manifestPromoted"] and all(
            entry["status"] == "success"
            and entry["validation"]["status"] == "passed"
            and not entry["changed"]
            and is_complete
            for entry, is_complete in zip(repositories, complete, strict=True)
        )
    return result["status"] == "failed" and not result["manifestPromoted"] and bool(result.get("failure"))


if __name__ == "__main__":
    unittest.main()
