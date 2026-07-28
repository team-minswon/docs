#!/usr/bin/env python3
"""Linear APP hierarchy providers and deterministic graph construction."""

from __future__ import annotations

import json
import os
import re
import urllib.error
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

APP_RE = re.compile(r"^APP-[1-9]\d*$")


class HierarchyError(ValueError):
    pass


class ProviderError(RuntimeError):
    pass


def _time(value: str) -> datetime:
    if not isinstance(value, str):
        raise HierarchyError("timestamp must be a string")
    try:
        parsed = datetime.fromisoformat(value.replace("Z", "+00:00"))
    except ValueError as error:
        raise HierarchyError(f"malformed timestamp: {value}") from error
    if parsed.tzinfo is None:
        raise HierarchyError("timestamp must include timezone")
    return parsed.astimezone(timezone.utc)


def normalize_issue(raw: dict) -> dict:
    identifier = raw.get("identifier", raw.get("id"))
    if not isinstance(identifier, str) or not APP_RE.fullmatch(identifier):
        raise HierarchyError(f"malformed APP identifier: {identifier!r}")
    parent = raw.get("parentId")
    if parent is not None and (not isinstance(parent, str) or not APP_RE.fullmatch(parent)):
        raise HierarchyError(f"malformed APP parent: {parent!r}")
    if parent == identifier:
        raise HierarchyError(f"circular parent: {identifier}")
    updated_at = raw.get("updatedAt")
    if updated_at is not None:
        _time(updated_at)
    return {
        "identifier": identifier,
        "title": raw.get("title") or "",
        "parent": parent,
        "status": raw.get("status"),
        "status_type": raw.get("statusType"),
        "linear_updated_at": updated_at,
        "archived_at": raw.get("archivedAt"),
        "url": raw.get("url"),
    }


def build_graph(raw_issues: list[dict], required: set[str] | None = None) -> dict[str, dict]:
    nodes: dict[str, dict] = {}
    for raw in raw_issues:
        node = normalize_issue(raw)
        identifier = node["identifier"]
        if identifier in nodes:
            raise HierarchyError(f"duplicate identifier: {identifier}")
        nodes[identifier] = node
    required = set(required or ())
    missing = sorted(required - nodes.keys())
    if missing:
        raise HierarchyError("missing/inaccessible issue: " + ", ".join(missing))
    for identifier, node in nodes.items():
        parent = node["parent"]
        if parent and parent not in nodes:
            raise HierarchyError(f"missing/inaccessible parent: {identifier} -> {parent}")
    for identifier in sorted(nodes):
        seen: set[str] = set()
        cursor = identifier
        while nodes[cursor]["parent"]:
            cursor = nodes[cursor]["parent"]
            if cursor in seen or cursor == identifier:
                raise HierarchyError(f"circular parent involving {identifier}")
            seen.add(cursor)
    children = {identifier: [] for identifier in nodes}
    for identifier, node in nodes.items():
        if node["parent"]:
            children[node["parent"]].append(identifier)
    result = {}
    for identifier in sorted(nodes):
        ancestors = []
        cursor = nodes[identifier]["parent"]
        while cursor:
            ancestors.append(cursor)
            cursor = nodes[cursor]["parent"]
        result[identifier] = {
            **nodes[identifier],
            "children": sorted(children[identifier]),
            "ancestors": ancestors,
            "hierarchy_status": "verified",
        }
    return result


class SnapshotProvider:
    """Read-only deterministic provider used by tests and bootstrap."""

    def __init__(self, source):
        payload = json.loads(Path(source).read_text(encoding="utf-8")) if isinstance(
            source, (str, Path)
        ) else source
        self.issues = list(payload.get("issues", payload))

    def fetch(self, last_synced_at: str, window_end: str, owner_hints=(),
              relevant_identifiers=None) -> dict:
        start, end = _time(last_synced_at), _time(window_end)
        if end < start:
            raise HierarchyError("window_end precedes last_synced_at")
        normalized = [normalize_issue(item) for item in self.issues]
        by_id = {item["identifier"]: item for item in normalized}
        if len(by_id) != len(normalized):
            raise HierarchyError("duplicate identifier in snapshot")
        legacy_all = relevant_identifiers is None
        relevant = set(by_id) if legacy_all else set(relevant_identifiers)
        changed = {
            item["identifier"] for item in normalized
            if item["linear_updated_at"] and start < _time(item["linear_updated_at"]) <= end
        } & relevant
        hints = set(owner_hints)
        selected = changed | hints
        missing = sorted(selected - by_id.keys())
        if missing:
            raise HierarchyError("missing/inaccessible issue: " + ", ".join(missing))
        queue = list(selected)
        while queue:
            parent = by_id[queue.pop()]["parent"]
            if parent and (legacy_all or parent not in relevant):
                if parent not in by_id:
                    raise HierarchyError(f"missing/inaccessible parent: {parent}")
                if parent not in selected:
                    selected.add(parent)
                    queue.append(parent)
        return {
            "issues": [self._raw(identifier) for identifier in sorted(selected)],
            "changed_identifiers": sorted(changed),
            "lookup_hints": sorted(hints),
            "last_synced_at": last_synced_at,
            "window_end": window_end,
        }

    def all(self) -> list[dict]:
        return [dict(item) for item in self.issues]

    def _raw(self, identifier):
        return next(dict(item) for item in self.issues
                    if item.get("identifier", item.get("id")) == identifier)


class LinearGraphQLProvider:
    """Optional runtime-only Linear provider. Construction performs no I/O."""

    endpoint = "https://api.linear.app/graphql"

    MAX_PAGES = 1000

    def __init__(self, api_key: str | None = None, opener=None):
        self.api_key = api_key
        self.opener = opener or urllib.request.urlopen

    def _request(self, query: str, variables: dict) -> dict:
        key = self.api_key or os.environ.get("LINEAR_API_KEY")
        if not key:
            raise ProviderError("LINEAR_API_KEY is required")
        request = urllib.request.Request(
            self.endpoint,
            json.dumps({"query": query, "variables": variables}).encode(),
            {"Authorization": key, "Content-Type": "application/json"},
        )
        try:
            with self.opener(request, timeout=30) as response:
                payload = json.loads(response.read())
        except (OSError, urllib.error.URLError, json.JSONDecodeError) as error:
            raise ProviderError(f"Linear API failure: {error}") from error
        if payload.get("errors"):
            raise ProviderError(f"Linear API failure: {payload['errors']}")
        return payload["data"]

    def fetch(self, last_synced_at: str, window_end: str, owner_hints=(),
              relevant_identifiers=None) -> dict:
        if _time(window_end) < _time(last_synced_at):
            raise HierarchyError("window_end precedes last_synced_at")
        query = """query($after: DateTimeOrDuration!, $before: DateTimeOrDuration!,
          $cursor: String) {
          issues(filter:{team:{key:{eq:"APP"}},updatedAt:{gt:$after,lte:$before}},
            first:250, after:$cursor, includeArchived:true) {
            nodes { identifier title parent { identifier } state { name type } updatedAt archivedAt url }
            pageInfo { hasNextPage endCursor }
          }}"""
        page_nodes = []
        cursor = None
        seen_cursors = set()
        for _ in range(self.MAX_PAGES):
            data = self._request(query, {
                "after": last_synced_at, "before": window_end, "cursor": cursor,
            })
            connection = data.get("issues")
            if not isinstance(connection, dict) or not isinstance(connection.get("nodes"), list):
                raise ProviderError("Linear API failure: malformed issues connection")
            page_nodes.extend(connection["nodes"])
            page_info = connection.get("pageInfo")
            if not isinstance(page_info, dict):
                raise ProviderError("Linear API failure: missing pageInfo")
            if not page_info.get("hasNextPage"):
                break
            next_cursor = page_info.get("endCursor")
            if not isinstance(next_cursor, str) or not next_cursor or next_cursor in seen_cursors:
                raise ProviderError("Linear API failure: missing or repeated cursor")
            seen_cursors.add(next_cursor)
            cursor = next_cursor
        else:
            raise ProviderError("Linear API failure: pagination limit exceeded")
        relevant = ({item.get("identifier") for item in page_nodes}
                    if relevant_identifiers is None else set(relevant_identifiers))
        hints = set(owner_hints)
        raw = []
        identifiers = set()
        for item in page_nodes:
            if item.get("identifier") in identifiers:
                raise ProviderError(
                    f"Linear API failure: duplicate identifier {item.get('identifier')}")
            identifiers.add(item.get("identifier"))
            if item["identifier"] not in relevant:
                continue
            raw.append({
                "id": item["identifier"], "title": item["title"],
                "parentId": (item.get("parent") or {}).get("identifier"),
                "status": (item.get("state") or {}).get("name"),
                "statusType": (item.get("state") or {}).get("type"),
                "updatedAt": item.get("updatedAt"), "archivedAt": item.get("archivedAt"),
                "url": item.get("url"),
            })
        by_identifier = {item["id"]: item for item in raw}
        queue = sorted(hints | {
            item["parentId"] for item in raw
            if item.get("parentId") and item["parentId"] not in relevant
        })
        exact_query = """query($id: String!) {
          issue(id:$id) { identifier title parent { identifier }
            state { name type } updatedAt archivedAt url }
        }"""
        while queue:
            identifier = queue.pop()
            if identifier in by_identifier:
                continue
            item = self._request(exact_query, {"id": identifier}).get("issue")
            if not item:
                raise ProviderError(f"missing/inaccessible issue: {identifier}")
            if item.get("identifier") != identifier:
                raise ProviderError(
                    f"Linear API failure: exact lookup mismatch for {identifier}")
            converted = {
                "id": item["identifier"], "title": item["title"],
                "parentId": (item.get("parent") or {}).get("identifier"),
                "status": (item.get("state") or {}).get("name"),
                "statusType": (item.get("state") or {}).get("type"),
                "updatedAt": item.get("updatedAt"), "archivedAt": item.get("archivedAt"),
                "url": item.get("url"),
            }
            by_identifier[identifier] = converted
            raw.append(converted)
            if converted["parentId"] and converted["parentId"] not in relevant:
                queue.append(converted["parentId"])
        return {
            "issues": sorted(raw, key=lambda item: item["id"]),
            "changed_identifiers": sorted(
                item["identifier"] for item in page_nodes
                if item["identifier"] in relevant),
            "lookup_hints": sorted(hints),
            "last_synced_at": last_synced_at,
            "window_end": window_end,
        }
