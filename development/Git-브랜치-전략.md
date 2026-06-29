# Git Flow and Issue Workflow

This project keeps `main` stable, integrates work through `dev`, and tracks most work with one issue, one branch, and one pull request.

GitHub issue templates live in `realillust-server/.github/ISSUE_TEMPLATE/`.
Use them to capture the goal, scope, success criteria, failure criteria, references, and checklist before implementation starts.
Pull requests use `realillust-server/.github/pull_request_template.md`.

## Branches

- `main`: stable branch for release-ready code.
- `dev`: integration branch for completed work before release.
- `type/issue/slug`: short-lived work branches created from `dev`.

Branch names use this format:

```text
feat/12/add-api-keys
fix/18/refresh-auth-cookies
chore/21/reset-web-baseline
docs/22/server-roadmap
feat/7/build-auth-shell
```

Use the real GitHub issue number as the middle path segment. Avoid `#` in branch names because it can be interpreted as a URL fragment or issue marker by shells, CI logs, and web tools.
Keep the slug short, readable, and English-only.

## Issue, Branch, and PR Mapping

Default mapping:

```text
Issue #12: Add API keys
Branch: feat/12/add-api-keys
Pull request: feat: add api keys (#12)
Target branch: dev
Merge method: squash merge
```

Each PR body should include:

```md
Closes #12
```

The PR title includes the issue number for readability. The `Closes #12` line is what lets GitHub close the issue automatically after merge.
Prefer English titles that describe the work clearly, such as `Add API keys`, `Build auth shell`, `Restore shared support layer`, or `Fix cookie resolution`.
Prefer concrete action words like `build`, `restore`, `add`, `fix`, or `docs`.

## GitHub Templates

### Issue templates

Use the issue template that matches the work type:

- `feature_request.yml`: default work item template for setup, chore, docs, feature, and product behavior work.
- `bug_report.yml`: defects and regressions.

Issue templates use the same core structure:

- `Goal`
- `Scope`
- `Success criteria`
- `Failure criteria`
- `References`
- `Checklist`
- `Agent notes`

Keep `Goal` and `Scope` concise enough that one branch and one PR can complete the work.

### Pull request template

PRs use a single template with these sections:

- `Related Issue`
- `Summary`
- `Verification`
- `Impact`
- `Checklist`
- `Notes`

Put `Closes #<issue>` in `Related Issue` for work branches that should close their issue automatically.

## Large Features

Large features use one tracking issue and several child issues. Child issues get their own branch and PR.

Example:

```text
Epic issue #12: API key management

Child issue #13: API key domain and persistence
Branch: feat/13/api-key-domain
PR: feat: add api key domain (#13)

Child issue #14: API key endpoints
Branch: feat/14/api-key-endpoints
PR: feat: expose api key endpoints (#14)
```

Child PR bodies should include:

```md
Closes #13
Part of #12
```

The epic issue stays open until all child issues are complete.

## Flow

```mermaid
flowchart TD
    Main["main\nstable / release-ready"]
    Dev["dev\nintegration branch"]
    Issue["GitHub issue\n#12 Add API keys"]
    Branch["work branch\nfeat/12/add-api-keys"]
    PR["pull request\nfeat: add api keys (#12)"]
    Squash["squash merge\nCloses #12"]
    ReleasePR["release PR\ndev -> main"]

    Main --> Dev
    Issue --> Branch
    Dev --> Branch
    Branch --> PR
    PR --> Squash
    Squash --> Dev
    Dev --> ReleasePR
    ReleasePR --> Main
```

## Merge Rules

- Work branches are created from `dev`.
- Work PRs target `dev`.
- Work PRs are merged with squash merge.
- Release PRs move `dev` into `main`.
- Direct commits to `main` should be avoided.

## Release PRs: `dev` to `main`

`dev` to `main` is a release or synchronization step, not a feature branch. Use it to publish the current verified `dev` state to `main`.

Recommended PR title:

```text
release: merge dev into main (#32)
```

Recommended PR body:

```md
## Summary
- Merge the verified `dev` state into `main`.
- Includes completed work since the previous release.

## Related Issues
- Closes #32

## Included Work
- #26 디자인 parity 복구
- #28 API key management

## Verification
- npm run lint
- npm run build
```

Recommended merge commit message:

```text
release: merge dev into main
```

`merge: dev into main` is also acceptable, but `release:` makes the purpose clearer in long-term history.

Use a merge commit for `dev` to `main` so the release boundary remains visible. Do not squash `dev` into `main`; squash is reserved for work branches going into `dev`.

After merging `dev` into `main`, do not merge or pull `main` back into `dev` just to copy the release merge commit. That merge commit records the release boundary on `main`; the actual code changes already exist on `dev`.

Normal post-release state:

```mermaid
gitGraph
    commit id: "base"
    branch dev
    checkout dev
    commit id: "feature-a"
    commit id: "feature-b"
    checkout main
    merge dev id: "release: merge dev into main"
```

Only merge `main` back into `dev` when `main` has code changes that are not already on `dev`, such as a production hotfix, release-only version bump, or deployment-specific fix.

If a temporary release branch is needed, use one of these formats:

```text
release/2026-06-27
release/1.0.0
release/dev-to-main-2026-06-27
```

For small projects, a direct PR from `dev` to `main` is enough. Create a separate `release/*` branch only when the release needs stabilization commits, version bumps, changelog edits, or deployment-specific fixes before reaching `main`.

## Baseline Reset Work

The current code history should be preserved. To return the codebase to Spring and React baseline states, create new commits on top of the existing history instead of rewriting old commits.

Recommended reset issues:

```text
chore/1/reset-server-baseline
chore/2/reset-web-baseline
docs/3/server-roadmap
```

This keeps the previous implementation available for reference while restarting future work from a clean baseline.

## Server rebuild roadmap

The issue order and dependency graph for `realillust-server` live in [server-rebuild-roadmap.md](server-rebuild-roadmap.md).
Use that document as the source of truth for the next implementation issues and PRs.

## Naming Rules

- Issue titles are short English phrases that describe the work.
- PR titles should include the type prefix and issue number, for example `feat: add api keys (#12)`.
- Branch slugs should use lowercase English words separated by hyphens.
- Reserve `chore` for setup, scaffolding, templates, documentation, and baseline work.
- Reserve `feat` for user-visible or domain-visible behavior.
- Reserve `fix` for bug fixes and regressions.
