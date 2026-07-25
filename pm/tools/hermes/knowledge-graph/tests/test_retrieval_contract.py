"""Static contract tests for whole-docs Hermes retrieval."""

from __future__ import annotations

import unittest
from pathlib import Path


BUNDLE = Path(__file__).resolve().parents[1]
SKILL = BUNDLE.parent / "skills/heymoa-docs-retrieval/SKILL.md"
CONTRACT = BUNDLE / "retrieval-contract.md"


class RetrievalContractTests(unittest.TestCase):
    def test_contract_uses_all_tracked_knowledge_not_folder_allowlists(self) -> None:
        text = CONTRACT.read_text(encoding="utf-8")
        self.assertIn("전체 Git 추적 지식 문서", text)
        self.assertIn("폴더 allowlist를 사용하지 않는다", text)
        self.assertIn("pm/**", text)
        self.assertIn("미래에 추가될", text)

    def test_skill_routes_index_then_search_then_original(self) -> None:
        text = SKILL.read_text(encoding="utf-8")
        self.assertLess(text.index("INDEX.md"), text.index("전체 corpus 검색"))
        self.assertLess(text.index("전체 corpus 검색"), text.index("선택 원문"))
        self.assertIn("main SHA", text)
        self.assertIn("OFFICIAL", text)
        self.assertIn("PROVISIONAL", text)

    def test_external_system_roles_do_not_override_docs_first_routing(self) -> None:
        text = SKILL.read_text(encoding="utf-8")
        self.assertIn("프로젝트·코드베이스 질문은 docs에서 시작", text)
        self.assertIn("Linear", text)
        self.assertIn("Notion", text)
        self.assertIn("Slack", text)
        self.assertIn("implementation repository", text)


if __name__ == "__main__":
    unittest.main()
