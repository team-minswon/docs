# realillust-server rebuild roadmap

This document fixes the rebuild order for `realillust-server`.
The goal is to keep the same runtime result as the current system while rebuilding the codebase in small, traceable issues and PRs.

## Workflow rules

- Create one GitHub issue, one branch, and one PR for each unit of work.
- Create branches from `dev`.
- Merge work branches into `dev` with squash merge.
- Merge `dev` into `main` with a release PR after verification.
- Use the repository issue and pull request templates for every item.
- Keep issue titles short, English-only, and easy to map to branch slugs.

## Issue template usage

Use `realillust-server/.github/ISSUE_TEMPLATE/feature_request.yml` for setup, chore, docs, feature, and product-behavior work.
Use `realillust-server/.github/ISSUE_TEMPLATE/bug_report.yml` for defects and regressions.

Each issue should state:

- Goal
- Scope
- Success criteria
- Failure criteria
- References
- Checklist
- Agent notes

## PR template usage

Use `realillust-server/.github/pull_request_template.md` for every PR.
Each PR should state:

- Related Issue
- Summary
- Verification
- Impact
- Checklist
- Notes

Include `Closes #<issue>` in the related issue section when the PR should close the issue automatically.

## Rebuild phases

### Phase 0: baseline and workflow setup

Already complete or documented:

- `#1` Establish server baseline
- `#2` Restore build and test foundation
- `#3` Restore shared support layer
- `docs/development/git-flow.md`
- GitHub issue and PR templates

### Phase 1: auth and user flows

Issue:

- `#4` Build auth and user flows

Dependency:

- `#3` Restore shared support layer

Purpose:

- Restore the authentication and user-facing identity flow that later organization and API features depend on.

Branch example:

- `feat/4/build-auth-user-flows`

### Phase 2: organization signup flow

Issue:

- `#5` Build organization signup flow

Dependencies:

- `#4` Build auth and user flows

Purpose:

- Restore the organization creation and signup flow that starts the onboarding path.

Branch example:

- `feat/5/build-organization-signup`

### Phase 3: onboarding flow

Issue:

- `#6` Build onboarding flow

Dependencies:

- `#4` Build auth and user flows
- `#5` Build organization signup flow

Purpose:

- Restore the onboarding state transitions that take a newly created account into the usable application state.

Branch example:

- `feat/6/build-onboarding-flow`

### Phase 4: organization dashboard APIs

Issue:

- `#7` Build organization dashboard APIs

Dependencies:

- `#4` Build auth and user flows
- `#6` Build onboarding flow

Purpose:

- Restore the organization dashboard endpoints and the server-side data needed by the main application shell.

Branch example:

- `feat/7/build-organization-dashboard-apis`

### Phase 5: inspection client

Issue:

- `#8` Build inspection client

Dependencies:

- `#4` Build auth and user flows
- `#7` Build organization dashboard APIs

Purpose:

- Restore the internal inspection client used to validate or inspect downstream service behavior.

Branch example:

- `feat/8/build-inspection-client`

### Phase 6: API key management

Issue:

- `#9` Build API key management

Dependencies:

- `#4` Build auth and user flows
- `#7` Build organization dashboard APIs
- `#8` Build inspection client

Purpose:

- Restore API key lifecycle behavior, including issuance, revocation, and the supporting endpoints or storage.

Branch example:

- `feat/9/build-api-key-management`

### Phase 7: operations and observability

Issue:

- `#10` Restore operations and observability

Dependencies:

- `#2` Restore build and test foundation
- Any feature phase that emits logs, metrics, or operational events

Purpose:

- Restore operational support such as logging, tracing, health checks, and other non-functional behavior.

Branch example:

- `chore/10/restore-operations-observability`

## Recommended sequence

The default implementation order is:

1. `#4` Build auth and user flows
2. `#5` Build organization signup flow
3. `#6` Build onboarding flow
4. `#7` Build organization dashboard APIs
5. `#8` Build inspection client
6. `#9` Build API key management
7. `#10` Restore operations and observability

## Dependency graph

```mermaid
flowchart TD
    S0["#1 Baseline"] --> S1["#2 Build/Test foundation"]
    S1 --> S2["#3 Shared support layer"]

    S2 --> A4["#4 Auth and user flows"]
    A4 --> A5["#5 Organization signup"]
    A4 --> A6["#6 Onboarding flow"]
    A5 --> A6
    A6 --> A7["#7 Organization dashboard APIs"]
    A4 --> A7
    A7 --> A8["#8 Inspection client"]
    A7 --> A9["#9 API key management"]
    A8 --> A9

    S1 --> A10["#10 Operations and observability"]
    A4 --> A10
    A7 --> A10
```

## Issue to branch mapping

```text
#4  Build auth and user flows            -> feat/4/build-auth-user-flows
#5  Build organization signup flow      -> feat/5/build-organization-signup
#6  Build onboarding flow                -> feat/6/build-onboarding-flow
#7  Build organization dashboard APIs    -> feat/7/build-organization-dashboard-apis
#8  Build inspection client             -> feat/8/build-inspection-client
#9  Build API key management            -> feat/9/build-api-key-management
#10 Restore operations and observability -> chore/10/restore-operations-observability
```

## PR title pattern

```text
feat: build auth and user flows (#4)
feat: build organization signup flow (#5)
feat: build onboarding flow (#6)
feat: build organization dashboard APIs (#7)
feat: build inspection client (#8)
feat: build api key management (#9)
chore: restore operations and observability (#10)
```

## Notes

- Keep the external behavior aligned with the current system, even if intermediate implementations are simplified.
- Use the templates to keep each issue and PR narrow enough to finish in one branch.
- If a phase grows beyond one branch, split it into child issues and keep the parent issue open until all children finish.
