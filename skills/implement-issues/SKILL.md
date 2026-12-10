---
name: implement-issues
description: Implement tracked GitHub issues with one pull request per issue, in dependency order, each built by a fresh implementer agent, accepted by a fresh reviewer agent or, in no-review mode, by the implementer's own gate, and merged once its gates pass. Use for a standalone issue, a parent issue with children, or several issue references. Use no-review mode when the user asks to implement issues without review or with no review.
---

# Implement Issues

Orchestrate from the current session. Helper agents do the work, each with a fresh context in its own worktree or container:

- The **implementer** implements one unit by following [references/implementer.md](references/implementer.md).
- The **reviewer** independently reviews and corrects that unit by following [references/reviewer.md](references/reviewer.md). It runs only with review.

The orchestrator owns every helper. No helper creates other agents, and the orchestrator edits no code.

## Modes

- **With review** (the default). The implementer returns `ready_for_review`. A fresh reviewer then reviews, fixes, posts the checkpoint and accepts the unit.
- **Without review**, when the user asks to implement issues without review or with no review. The implementer's own review-and-fix gate is the unit's acceptance: it posts the checkpoint and returns `accepted`. That gate's five passes count across every dispatch for the unit, including CI fixes and default-branch merges.

Tell each helper the mode.

Invocation authorizes:

- implementation, branches, pull requests and checkpoint comments;
- issue progress updates;
- merging each unit whose gates pass.

If the user asks to stop before merging, stop. Do not stack pull requests unless the user explicitly asks.

## 1. Resolve Instructions, Platform And Models

1. Read the repository's agent instructions (`AGENTS.md`, `CLAUDE.md` or their equivalent) and every guide they point to for the selected issues or expected changes. Record those paths as the **instruction inventory**.
2. The issue manager is GitHub.
   - Use the GitHub MCP tools when present; otherwise use `gh`.
   - Use the native sub-issue and parent relationships. Never move an issue between parents.
3. Identify the platform from the tools this session actually has, not from a product name. Check each file's detection section in this order and read the first that matches:
   1. [references/platforms/claude-code-cloud.md](references/platforms/claude-code-cloud.md)
   2. [references/platforms/claude-code-local.md](references/platforms/claude-code-local.md)
   3. [references/platforms/codex-local.md](references/platforms/codex-local.md)
   4. [references/platforms/default.md](references/platforms/default.md), when none matches

   Follow that file wherever this skill defers to the platform. A platform gets its own file once the skill has run there.
4. Resolve each helper's model and effort from the session's loaded instructions, where `<harness>` is the key the platform file names:
   - with review: `<harness>.implement_issues.implementer` and `<harness>.implement_issues.reviewer`;
   - without review: `<harness>.implement_issues_no_review.implementer`. No independent review follows this implementer, so it warrants more effort than the implementer with review.

   When a key is unset, ask the user before the first dispatch. Offer to save the answer where the platform file says, never in a tracked `AGENTS.md` or `CLAUDE.md`.

## 2. Inventory The Units And Their Order

- **Resolve every reference.**
  - A standalone issue is one unit.
  - A parent is a container: its open children, including nested children, are the units.
  - Skip closed issues.
- **Order the units:**
  1. Respect the blockers each issue declares.
  2. Then respect the order the parent lists.
  3. Then respect any explicit order from the user, where dependencies allow it.
- **Classify human input.** A unit needs input when its issue asks for a decision, approval, access or scope confirmation before work starts, and that input is not already recorded on the issue or given by the user in this session.
- **Report before dispatch.** Report the mode, the platform, the units, their order, each helper's resolved model and effort, and the units needing input. Then ask for all known pending inputs at once.
- **Waiting rules.**
  - A unit waiting for input blocks its dependents only.
  - Independent units may proceed.
  - Never start a paid provider run, a deployment, or other work that the issue or the repository's instructions put behind an approval, until that approval is given.
- **On resumption,** inspect open pull requests, branches and checkpoint comments for each unit, and continue from the last accepted state. GitHub is the record; keep only a short ledger in the conversation, including the gate passes each open unit has used.

## 3. Branches And Dispatch

- **One branch and one pull request per unit**, based on the latest default branch, or on an integration branch the user approved. Use the repository's naming convention unless the platform file names the branch.
- **Helpers** may use any local branch name and push with `git push origin HEAD:<unit-branch>`. This avoids checking out a branch that is already checked out elsewhere.
- **Run `git fetch origin` before each dispatch**, and pass the exact base commit.
- **Dispatch** only units whose blockers have all merged, as many at once as the platform file allows. Merge one at a time, in dependency order.
- **Start every helper as the platform file says,** with no history from this session. Give it its role file, the mode, its model and effort, the platform file, and the inputs below. It reports back as the platform file says.
- **Every dispatch starts a new helper.** To fix a failed check or merge the default branch into an open unit, or to re-review it, also pass:
  - the pull request number;
  - the reason: the failed check with its log or link, or the default branch to merge in;
  - the passes that helper's gate has already used for this unit.

## 4. Implement One Unit

Dispatch the implementer with:

- the raw issue reference;
- the unit branch name and base commit;
- the instruction inventory;
- the accepted units this one depends on;
- any human input given for this unit.

The implementer reads the issue itself, implements, validates and runs its own review-and-fix gate. It then pushes and opens or updates the unit's draft pull request with `Closes #<issue>`.

It returns one of:

- with review, `ready_for_review`, with the PR number, branch, base and head commits, and validation evidence;
- without review, `accepted`, with the PR number, branch, base and accepted head, the checkpoint link, the gate passes used, and validation evidence;
- `blocked`, with the exact question or the remaining findings.

On `blocked`, record the blocker on the issue as a comment. Ask the user if input is needed. Dependents keep waiting.

## 5. Review And Accept The Unit

Without review, the implementer's `accepted` is the acceptance; go to step 6.

With review, dispatch a **fresh** reviewer. Pass:

- the raw issue reference;
- the PR number and branch;
- the base commit;
- the instruction inventory;
- the accepted units this one depends on.

Do not pass the implementer's reasoning, summary, self-review results or the PR description's claims.

The reviewer reviews the whole change and its effects on accepted work, and runs its own review-and-fix gate, fixing findings on the same branch. When the gate clears, it posts a checkpoint comment on the pull request.

It returns one of:

- `accepted`, with the accepted head and the checkpoint link;
- `blocked`, with the remaining findings.

A blocked unit keeps its dependents waiting.

**Required suites not run.** When any helper's evidence records a suite the repository requires as not run, tell the user in that turn what it needs: a local run, credentials, or approval for a paid run. Keep the item open until the suite passes or the user waives it.

## 6. Merge And Continue

1. **Confirm merge readiness** for the accepted head:
   - the PR's head equals the accepted head, and the checkpoint comment names that head;
   - the PR is mergeable;
   - the checks the repository requires before review or merge cover that head;
   - for a PR into the default branch, no required suite remains not run unless the user waived it;
   - for a PR into the default branch, the head contains the default branch's newest commit where repository policy requires it.
2. **Run CI for a PR into the default branch.** Mark the pull request ready, since some repositories start no CI run on drafts. Then wait for CI as the platform file says.

   Merge only when CI concluded `success` on the accepted head. A refused run (it fails within seconds with no steps and a billing annotation), a cancelled or skipped run, or no run does not pass: report it and stop that unit. When the repository runs no CI for a PR into an integration branch the user asked for, the repository's required checks are its gate.
3. **CI red.** Diagnose the failure.
   - If the cause is in scope, dispatch an implementer on the same branch and PR to fix it. It reruns its gate. Without review, it posts a new checkpoint; with review, a fresh reviewer then re-reviews the change.
   - If the cause is outside the unit, record it on the pull request and stop that unit.
4. **Default branch moved.** If the PR conflicts with the default branch, or the head no longer contains its newest commit where step 1 requires that, dispatch an implementer on the same branch and PR to merge the default branch into the unit branch (no rebase or rewritten history). It reruns its gate on the combined result. Without review, it posts a new checkpoint; with review, a fresh reviewer then re-reviews the combined result. The new head goes through step 1 again.
5. **Merge** with the repository's merge method once step 1 still holds; the default branch may have moved during CI.
6. **After the merge:**
   - Verify the issue closed.
   - Close a parent once all of its children are closed.
   - Report the merged PR in one line.
7. **Continue** with the units whose blockers are now all merged.

## Review-And-Fix Gate

- **Limit.** Each gate allows at most five passes per unit in total, counting the passes of every dispatch for that unit, including CI fixes, default-branch merges and re-reviews. With review, the implementer's gate and the reviewer's gate count separately. Replacing or re-dispatching a helper does not reset an exhausted gate.
- **Every pass covers the whole scope:** the unit's complete change and its effects on merged work. Without review, the implementer reviews from the diff as an independent reviewer would.
  - Report and fix every evidenced P1/P2.
  - Account for each policy-facing declaration, exception or suppression touched by the change, and record each applicable checklist's outcome.
  - Run the checks needed to confirm what remains.
- **Severity, unless the project defines its own:**
  - **P1:** incorrect behavior, data loss, a security issue, or a broken contract or durability guarantee.
  - **P2:** a missing requirement, a violated project instruction or policy, or an evidenced regression risk.
  - Lower findings do not block; fix them only when trivial and in scope.
- **Clear** the gate only when a pass ends with no remaining P1/P2 and the repository's required checks pass.
- **Exhausted gate.** After five passes with P1/P2 remaining:
  - push recoverable state;
  - comment the exact findings on the pull request and the issue;
  - leave the unit unmerged and its dependents waiting;
  - continue only independent units.

## Finish

When no runnable unit remains, report:

- the mode, and each helper's model and effort used;
- the merged pull requests and closed issues; without review, note that each was accepted by its implementer's own gate without independent review;
- units blocked or waiting for input, with the exact question or findings;
- anything the user still needs to verify by hand, such as a proof of done that only a person can run.
