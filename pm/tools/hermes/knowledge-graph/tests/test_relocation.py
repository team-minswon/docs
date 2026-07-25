"""Path-level contract for the Hermes-owned knowledge-graph bundle."""

from __future__ import annotations

import json
import subprocess
import sys
import unittest
from pathlib import Path


BUNDLE = Path(__file__).resolve().parents[1]
ROOT = Path(__file__).resolve().parents[5]
SCRIPT = BUNDLE / "run.py"
PROMPT = BUNDLE / "prompt.md"
SCHEMA = BUNDLE / "result.schema.json"
MANIFEST = BUNDLE / "graphs/manifest.json"


class HermesBundlePathTests(unittest.TestCase):
    def test_hermes_bundle_is_the_only_runnable_knowledge_graph_entrypoint(self) -> None:
        """Keeping the launcher under automation would leave its operator ownership ambiguous."""
        completed = subprocess.run(
            [sys.executable, str(SCRIPT), "--dry-run", "--now", "2026-07-26T03:04:05Z"],
            cwd=ROOT,
            capture_output=True,
            text=True,
        )

        self.assertEqual(completed.returncode, 0, completed.stderr)
        payload = json.loads(completed.stdout)
        result_path = BUNDLE / "runs/2026-07-26/20260726T030405Z.result.json"
        self.assertEqual(payload["resultPath"], str(result_path))
        self.assertEqual(
            payload.get("codexCwd"),
            str(ROOT),
        )
        self.assertEqual(
            payload.get("stagingRoot"),
            str(BUNDLE / "graphs/.staging/20260726T030405Z"),
        )
        self.assertIn("Read pm/tools/hermes/knowledge-graph/prompt.md", payload["argv"][-1])
        self.assertIn('"stagingRoot": "pm/tools/hermes/knowledge-graph/graphs/.staging/20260726T030405Z"', payload["argv"][-1])
        self.assertIn(
            '"resultSchemaPath": "pm/tools/hermes/knowledge-graph/result.schema.json"',
            payload["argv"][-1],
        )

    def test_hermes_bundle_keeps_its_analysis_and_graph_contracts_together(self) -> None:
        """Separating these files would let the launcher reference a non-Hermes-owned contract."""
        self.assertTrue(PROMPT.is_file())
        self.assertTrue(SCHEMA.is_file())
        self.assertTrue(MANIFEST.is_file())
        self.assertFalse((ROOT / "automation/knowledge-graph").exists())
        self.assertFalse((ROOT / "knowledge-graphs").exists())


if __name__ == "__main__":
    unittest.main()
