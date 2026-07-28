import importlib.util
import json
import io
import tempfile
import unittest
from unittest import mock
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SPEC = importlib.util.spec_from_file_location("linear_hierarchy", ROOT / "linear_hierarchy.py")
h = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(h)


def issue(identifier, parent=None, updated="2026-07-28T01:00:00Z"):
    return {"id": identifier, "title": identifier, "parentId": parent, "status": "Todo",
            "statusType": "unstarted", "updatedAt": updated, "archivedAt": None, "url": ""}


class LinearHierarchyTest(unittest.TestCase):
    def test_malformed_updated_at_is_rejected_during_normalization(self):
        with self.assertRaisesRegex(h.HierarchyError, "malformed timestamp"):
            h.normalize_issue({
                "id": "APP-1", "parentId": None, "updatedAt": "not-a-timestamp",
            })

    def test_explicit_parent_bodyless_parent_and_deterministic_derived_fields(self):
        graph = h.build_graph([issue("APP-2", "APP-1"), issue("APP-1")], {"APP-2"})
        self.assertEqual(graph["APP-1"]["children"], ["APP-2"])
        self.assertEqual(graph["APP-2"]["ancestors"], ["APP-1"])

    def test_cycle_orphan_duplicate_and_malformed_fail(self):
        cases = [
            [issue("APP-1", "APP-2"), issue("APP-2", "APP-1")],
            [issue("APP-1", "APP-9")],
            [issue("APP-1"), issue("APP-1")],
            [issue("app-1")],
        ]
        for value in cases:
            with self.subTest(value=value), self.assertRaises(h.HierarchyError):
                h.build_graph(value)

    def test_incremental_window_is_open_closed_and_hints_include_ancestors(self):
        provider = h.SnapshotProvider({"issues": [
            issue("APP-1", updated="2026-07-28T00:00:00Z"),
            issue("APP-2", "APP-1", "2026-07-28T01:00:00Z"),
            issue("APP-3", "APP-1", "2026-07-28T03:00:00Z"),
        ]})
        result = provider.fetch("2026-07-28T01:00:00Z", "2026-07-28T02:00:00Z", {"APP-2"})
        self.assertEqual(result["changed_identifiers"], [])
        self.assertEqual([x["id"] for x in result["issues"]], ["APP-1", "APP-2"])
        self.assertEqual(result, provider.fetch(
            "2026-07-28T01:00:00Z", "2026-07-28T02:00:00Z", {"APP-2"}))

    def test_direct_provider_missing_key_fails_without_io(self):
        provider = h.LinearGraphQLProvider(api_key=None)
        with mock.patch.dict("os.environ", {}, clear=True):
            with self.assertRaises(h.ProviderError):
                provider.fetch("2026-01-01T00:00:00Z", "2026-01-02T00:00:00Z")

    def test_api_provider_paginates_and_includes_archived(self):
        requests = []
        pages = [
            {"data": {"issues": {"nodes": [{
                "identifier": "APP-1", "title": "one", "parent": None,
                "state": {"name": "Done", "type": "completed"},
                "updatedAt": "2026-01-01T01:00:00Z", "archivedAt": "2026-02-01T00:00:00Z",
                "url": "https://linear.app/APP-1"}],
                "pageInfo": {"hasNextPage": True, "endCursor": "cursor-1"}}}},
            {"data": {"issues": {"nodes": [{
                "identifier": "APP-2", "title": "two", "parent": {"identifier": "APP-1"},
                "state": {"name": "Todo", "type": "unstarted"},
                "updatedAt": "2026-01-01T02:00:00Z", "archivedAt": None,
                "url": "https://linear.app/APP-2"}],
                "pageInfo": {"hasNextPage": False, "endCursor": "cursor-2"}}}},
        ]

        class Response(io.BytesIO):
            def __enter__(self): return self
            def __exit__(self, *args): return False

        def opener(request, timeout):
            requests.append(json.loads(request.data))
            return Response(json.dumps(pages.pop(0)).encode())

        result = h.LinearGraphQLProvider("key", opener=opener).fetch(
            "2026-01-01T00:00:00Z", "2026-01-02T00:00:00Z",
            relevant_identifiers={"APP-1", "APP-2"})
        self.assertEqual(result["changed_identifiers"], ["APP-1", "APP-2"])
        self.assertEqual([r["variables"]["cursor"] for r in requests], [None, "cursor-1"])
        self.assertTrue(all("includeArchived:true" in r["query"] for r in requests))

    def test_unrelated_updated_issue_is_ignored(self):
        payload = {"data": {"issues": {"nodes": [{
            "identifier": "APP-999", "title": "unrelated", "parent": None,
            "state": {"name": "Todo", "type": "unstarted"},
            "updatedAt": "2026-01-01T01:00:00Z", "archivedAt": None, "url": "",
        }], "pageInfo": {"hasNextPage": False, "endCursor": None}}}}

        class Response(io.BytesIO):
            def __enter__(self): return self
            def __exit__(self, *args): return False

        provider = h.LinearGraphQLProvider(
            "key", opener=lambda *a, **k: Response(json.dumps(payload).encode()))
        result = provider.fetch(
            "2026-01-01T00:00:00Z", "2026-01-02T00:00:00Z",
            relevant_identifiers={"APP-1"})
        self.assertEqual(result["changed_identifiers"], [])
        self.assertEqual(result["issues"], [])

    def test_known_owners_do_not_trigger_exact_lookups(self):
        requests = []
        payload = {"data": {"issues": {"nodes": [],
                  "pageInfo": {"hasNextPage": False, "endCursor": None}}}}

        class Response(io.BytesIO):
            def __enter__(self): return self
            def __exit__(self, *args): return False

        def opener(request, timeout):
            requests.append(json.loads(request.data))
            return Response(json.dumps(payload).encode())

        known = {f"APP-{number}" for number in range(1, 80)}
        result = h.LinearGraphQLProvider("key", opener=opener).fetch(
            "2026-01-01T00:00:00Z", "2026-01-02T00:00:00Z",
            relevant_identifiers=known)
        self.assertEqual(result["issues"], [])
        self.assertEqual(len(requests), 1)

    def test_changed_owner_fetches_only_unknown_recursive_parent_chain(self):
        requests = []
        responses = [
            {"data": {"issues": {"nodes": [{
                "identifier": "APP-2", "title": "owner",
                "parent": {"identifier": "APP-8"},
                "state": {"name": "Todo", "type": "unstarted"},
                "updatedAt": "2026-01-01T01:00:00Z", "archivedAt": None, "url": "",
            }], "pageInfo": {"hasNextPage": False, "endCursor": None}}}},
            {"data": {"issue": {
                "identifier": "APP-8", "title": "new parent",
                "parent": {"identifier": "APP-9"},
                "state": {"name": "Todo", "type": "unstarted"},
                "updatedAt": "2025-01-01T00:00:00Z", "archivedAt": None, "url": "",
            }}},
            {"data": {"issue": {
                "identifier": "APP-9", "title": "new root", "parent": None,
                "state": {"name": "Todo", "type": "unstarted"},
                "updatedAt": "2025-01-01T00:00:00Z", "archivedAt": None, "url": "",
            }}},
        ]

        class Response(io.BytesIO):
            def __enter__(self): return self
            def __exit__(self, *args): return False

        def opener(request, timeout):
            requests.append(json.loads(request.data))
            return Response(json.dumps(responses.pop(0)).encode())

        result = h.LinearGraphQLProvider("key", opener=opener).fetch(
            "2026-01-01T00:00:00Z", "2026-01-02T00:00:00Z",
            relevant_identifiers={"APP-1", "APP-2"})
        self.assertEqual(result["changed_identifiers"], ["APP-2"])
        self.assertEqual([item["id"] for item in result["issues"]],
                         ["APP-2", "APP-8", "APP-9"])
        graph = h.build_graph(result["issues"], {"APP-2"})
        self.assertEqual(graph["APP-2"]["ancestors"], ["APP-8", "APP-9"])
        self.assertEqual([request["variables"]["id"] for request in requests[1:]],
                         ["APP-8", "APP-9"])

    def test_new_missing_owner_is_exact_fetched(self):
        requests = []
        responses = [
            {"data": {"issues": {"nodes": [],
                      "pageInfo": {"hasNextPage": False, "endCursor": None}}}},
            {"data": {"issue": {
                "identifier": "APP-3", "title": "new owner", "parent": None,
                "state": {"name": "Todo", "type": "unstarted"},
                "updatedAt": "2025-01-01T00:00:00Z", "archivedAt": None, "url": "",
            }}},
        ]

        class Response(io.BytesIO):
            def __enter__(self): return self
            def __exit__(self, *args): return False

        def opener(request, timeout):
            requests.append(json.loads(request.data))
            return Response(json.dumps(responses.pop(0)).encode())

        result = h.LinearGraphQLProvider("key", opener=opener).fetch(
            "2026-01-01T00:00:00Z", "2026-01-02T00:00:00Z",
            owner_hints={"APP-3"}, relevant_identifiers={"APP-1", "APP-3"})
        self.assertEqual([item["id"] for item in result["issues"]], ["APP-3"])
        self.assertEqual(requests[-1]["variables"], {"id": "APP-3"})

    def test_api_provider_rejects_repeated_cursor(self):
        payload = {"data": {"issues": {"nodes": [], "pageInfo": {
            "hasNextPage": True, "endCursor": "same"}}}}
        class Response(io.BytesIO):
            def __enter__(self): return self
            def __exit__(self, *args): return False
        provider = h.LinearGraphQLProvider(
            "key", opener=lambda *a, **k: Response(json.dumps(payload).encode()))
        with self.assertRaises(h.ProviderError):
            provider.fetch("2026-01-01T00:00:00Z", "2026-01-02T00:00:00Z")


if __name__ == "__main__":
    unittest.main()
