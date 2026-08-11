#!/usr/bin/env python3
"""Thin Hermes native-cron entrypoint for the deterministic launcher."""

from __future__ import annotations

import os
import subprocess
import sys
from pathlib import Path


RELATIVE_LAUNCHER = Path("pm/tools/hermes/knowledge-graph/run.py")


def main() -> int:
    configured = os.environ.get("HERMES_KG_RUNTIME_WORKTREE")
    if not configured:
        print("error: HERMES_KG_RUNTIME_WORKTREE is required", file=sys.stderr)
        return 2
    root = Path(configured).resolve()
    launcher = root / RELATIVE_LAUNCHER
    if not (root / ".git").exists() or not launcher.is_file():
        print("error: runtime worktree or launcher is invalid", file=sys.stderr)
        return 2
    return subprocess.run([sys.executable, str(launcher)], cwd=root, check=False).returncode


if __name__ == "__main__":
    raise SystemExit(main())
