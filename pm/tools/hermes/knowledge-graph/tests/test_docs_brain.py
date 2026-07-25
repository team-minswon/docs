"""Behavioral tests for the read-only Git-backed Hermes docs brain."""

from __future__ import annotations

import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path


SCRIPT = Path(__file__).resolve().parents[2] / "skills/heymoa-docs-retrieval/scripts/docs_brain.py"


class DocsBrainTests(unittest.TestCase):
    def setUp(self) -> None:
        self.temporary_directory = tempfile.TemporaryDirectory()
        self.repo = Path(self.temporary_directory.name)
        _git(self.repo, "init", "-b", "main")
        _git(self.repo, "config", "user.email", "test@example.com")
        _git(self.repo, "config", "user.name", "Test")
        (self.repo / "INDEX.md").write_text(
            "# INDEX\n\n| 문서 | 이럴 때 읽는다 |\n|---|---|\n"
            "| [제품](pm/product.md) | 제품 목표 |\n"
            "| [결정](future/decision.md) | 구현 결정 |\n",
            encoding="utf-8",
        )
        (self.repo / "pm").mkdir()
        (self.repo / "pm/product.md").write_text("# 제품\n\n회의를 행동으로 연결한다.\n", encoding="utf-8")
        (self.repo / "future").mkdir()
        (self.repo / "future/decision.md").write_text("# 결정\n\noutbox를 사용한다.\n", encoding="utf-8")
        _git(self.repo, "add", ".")
        _git(self.repo, "commit", "-m", "initial")
        self.sha = _git(self.repo, "rev-parse", "HEAD").strip()

    def tearDown(self) -> None:
        self.temporary_directory.cleanup()

    def test_snapshot_pins_a_full_sha_and_marks_main_official(self) -> None:
        result = self._run("snapshot", "--ref", "main")

        self.assertEqual(result["revision"], self.sha)
        self.assertEqual(result["status"], "OFFICIAL")

    def test_retrieve_searches_future_directories_and_routes_index_first(self) -> None:
        result = self._run("retrieve", "--revision", self.sha, "--query", "outbox")

        self.assertEqual(result["revision"], self.sha)
        self.assertEqual(result["documents"][0]["path"], "future/decision.md")
        self.assertIn("INDEX.md", result["routes"])

    def test_read_returns_source_revision_path_and_content(self) -> None:
        result = self._run("read", "--revision", self.sha, "--path", "pm/product.md")

        self.assertEqual(result["path"], "pm/product.md")
        self.assertEqual(result["revision"], self.sha)
        self.assertIn("회의를 행동으로", result["content"])

    def test_deleted_document_is_absent_from_the_new_snapshot(self) -> None:
        (self.repo / "future/decision.md").unlink()
        _git(self.repo, "add", "-A")
        _git(self.repo, "commit", "-m", "delete decision")
        new_sha = _git(self.repo, "rev-parse", "HEAD").strip()

        result = self._run("retrieve", "--revision", new_sha, "--query", "outbox")

        self.assertEqual(result["documents"], [])

    def test_provisional_ref_is_never_reported_as_official(self) -> None:
        _git(self.repo, "checkout", "-b", "pr-17")
        result = self._run("snapshot", "--ref", "pr-17", "--provisional", "17")

        self.assertEqual(result["status"], "PROVISIONAL")
        self.assertEqual(result["pullRequest"], 17)

    def _run(self, *arguments: str) -> dict[str, object]:
        completed = subprocess.run(
            [sys.executable, str(SCRIPT), "--repo", str(self.repo), *arguments],
            check=True,
            capture_output=True,
            text=True,
        )
        return json.loads(completed.stdout)


def _git(repo: Path, *arguments: str) -> str:
    return subprocess.run(
        ["git", "-C", str(repo), *arguments],
        check=True,
        capture_output=True,
        text=True,
    ).stdout


if __name__ == "__main__":
    unittest.main()
