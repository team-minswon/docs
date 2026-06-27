# Git Flow and Issue Workflow

This project keeps `main` stable, integrates work through `dev`, and tracks most work with one issue, one branch, and one pull request.

## Branches

- `main`: stable branch for release-ready code.
- `dev`: integration branch for completed work before release.
- `type/issue/slug`: short-lived work branches created from `dev`.

Branch names use this format:

```text
feat/12/add-api-keys
fix/18/refresh-auth-cookies
chore/21/reset-web-baseline
docs/22/rebuild-roadmap
```

Use the real GitHub issue number as the middle path segment. Avoid `#` in branch names because it can be interpreted as a URL fragment or issue marker by shells, CI logs, and web tools.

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

## Baseline Reset Work

The current code history should be preserved. To return the codebase to Spring and React baseline states, create new commits on top of the existing history instead of rewriting old commits.

Recommended reset issues:

```text
chore/1/reset-server-baseline
chore/2/reset-web-baseline
docs/3/rebuild-roadmap
```

This keeps the previous implementation available for reference while restarting future work from a clean baseline.
