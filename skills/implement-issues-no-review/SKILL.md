---
name: implement-issues-no-review
description: Implement tracked GitHub issues one pull request at a time, in dependency order, each implemented and self-accepted by a fresh implementer agent with no independent reviewer, and merged once its gates pass, before moving to the next issue. Use when the user asks for implement-issues without a reviewer; otherwise use implement-issues.
---

# Implement Issues Without Review

This is the `implement-issues` skill without its reviewer. It shares that skill's units, ordering, branches and merge rules; keep the two in step when either changes.

Orchestrate from the current session. One helper agent does the work, with a fresh context in its own worktree:

- The **implementer** implements one unit by following [references/implementer.md](references/implementer.md). Its own review-and-fix gate is the unit's acceptance.

The orchestrator owns the implementer, the implementer creates no other agents, and the orchestrator edits no code.

Invocation authorizes:

- implementation, branches, pull requests and checkpoint comments;
- issue progress updates;
- merging each unit whose gates pass.

If the user asks to stop before merging, stop. Do not stack pull requests unless the user explicitly asks.

## 1. Resolve Instructions, Model And Helper

1. Read the repository's agent instructions (`AGENTS.md`, `CLAUDE.md` or their equivalent) and every guide they point to for the selected issues or expected changes. Record those paths as the **instruction inventory**.
2. The issue manager is GitHub.
   - Use the GitHub MCP tools when present; otherwise use `gh`.
   - Use the native sub-issue and parent relationships. Never move an issue between parents.
3. Resolve the implementer's model and effort from `<harness>.implement_issues_no_review.implementer` in the session's loaded instructions, where `<harness>` is the active harness (`claude`, `codex`, etc.). No independent review follows this implementer, so it warrants more effort than the `implement-issues` implementer. When the key is unset for the active harness, ask the user before the first dispatch, and offer to save the answer in personal instructions (`~/.claude/CLAUDE.md`, `~/.codex/AGENTS.md`) or git-ignored local instructions (`AGENTS.local.md`, `CLAUDE.local.md`), never in a tracked `AGENTS.md` or `CLAUDE.md`.
4. Dispatch the implementer in the foreground, with no history from this session, in a worktree of its own. Give it the absolute path of its role file, its model and effort, and the inputs listed below.
   - **Claude Code:** a general-purpose agent with `isolation: "worktree"`, `model` and `effort`.
   - **Codex:** spawn it with `fork_turns: 0`.
   - **No worktree isolation:** create the worktree with `git worktree add` where the repository keeps extra checkouts, name it in the prompt, and remove it once its unit merges or stops.
   - **No helper agents:** tell the user this skill cannot run here.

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
- **Report before dispatch.** Report the units, their order, the resolved implementer model and effort, and the units needing input. Then ask for all known pending inputs at once.
- **Waiting rules.**
  - A unit waiting for input blocks its dependents only.
  - Independent units may proceed.
  - Never start a paid provider run, a deployment, or other work that the issue or the repository's instructions put behind an approval, until that approval is given.
- **On resumption,** inspect open pull requests, branches and checkpoint comments for each unit, and continue from the last accepted state. GitHub is the record; keep only a short ledger in the conversation, including the gate passes each open unit has used.

## 3. Branches

- **One branch and one pull request per unit**, based on the latest default branch. Use the repository's naming convention.
- **If the environment designates a single branch** for the session (Claude Code on the web), use it for each unit in turn. After a unit merges, the next unit restarts that branch from the latest default branch. A force-with-lease push is acceptable there, because the branch then contains only merged history.
- **The implementer** may use any local branch name and push with `git push origin HEAD:<unit-branch>`. This avoids checking out a branch that is already checked out elsewhere.
- **Run `git fetch origin` before each dispatch**, and pass the exact base commit.

## 4. Implement And Accept One Unit

Dispatch the implementer with:

- the raw issue reference;
- the unit branch name and base commit;
- the instruction inventory;
- the accepted units this one depends on;
- any human input given for this unit.

The implementer reads the issue itself, implements, validates and runs its review-and-fix gate. It then pushes, opens or updates the unit's draft pull request with `Closes #<issue>`, and posts the checkpoint comment that accepts the pushed head.

It returns one of:

- `accepted`, with the PR number, branch, base and accepted head, the checkpoint link, the gate passes used, and validation evidence;
- `blocked`, with the exact question or the remaining findings.

On `blocked`, record the blocker on the issue as a comment. Ask the user if input is needed. Dependents keep waiting.

**Required suites not run.** When the implementer's evidence records a suite the repository requires as not run, tell the user in that turn what it needs: a local run, credentials, or approval for a paid run. Keep the item open until the suite passes or the user waives it.

## 5. Merge And Continue

1. **Confirm merge readiness** for the accepted head:
   - the PR's head equals the accepted head, and the checkpoint comment names that head;
   - the PR is mergeable;
   - the checks the repository requires before review or merge cover that head;
   - for a PR into the default branch, no required suite remains not run unless the user waived it;
   - for a PR into the default branch, the head contains the default branch's newest commit where repository policy requires it.
2. **Run CI for a PR into the default branch.** Mark the pull request ready, since some repositories start no CI run on drafts. Then wait:
   - Locally, use `gh pr checks <pr> --watch`.
   - In Claude Code on the web, subscribe to the pull request's activity and end the turn; the CI result wakes the session.
   - Never poll with `sleep`.

   Merge only when CI concluded `success` on the accepted head. A refused run (it fails within seconds with no steps and a billing annotation), a cancelled or skipped run, or no run does not pass: report it and stop that unit. When the repository runs no CI for a PR into an integration branch the user asked for, the repository's required checks are its gate.
3. **CI red.** Diagnose the failure.
   - If the cause is in scope, dispatch the implementer again on the same branch and PR, passing the failed check, its log or link, and the gate passes already used. It fixes the cause, reruns its gate and posts a new checkpoint.
   - If the cause is outside the unit, record it on the pull request and stop that unit.
4. **Default branch moved.** If the PR conflicts with the default branch, or the head no longer contains its newest commit where step 1 requires that, dispatch the implementer on the same branch and PR to merge the default branch into the unit branch (no rebase or rewritten history), passing the gate passes already used. It reruns its gate on the combined result and posts a new checkpoint. The new head goes through step 1 again.
5. **Merge** with the repository's merge method once step 1 still holds; the default branch may have moved during CI.
6. **After the merge:**
   - Verify the issue closed.
   - Close a parent once all of its children are closed.
   - Report the merged PR in one line.
7. **Continue** with the next unit whose blockers are all merged.

## Review-And-Fix Gate

- **Limit.** Each unit's gate allows at most five passes in total, counting the passes of every dispatch for that unit, including CI fixes and default-branch merges. Replacing or re-dispatching the agent does not reset an exhausted gate.
- **Every pass covers the whole scope:** the unit's complete change and its effects on merged work, reviewed from the diff as an independent reviewer would.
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

- the implementer model and effort used;
- the merged pull requests and closed issues, noting that each was accepted by its implementer's own gate without independent review;
- units blocked or waiting for input, with the exact question or findings;
- anything the user still needs to verify by hand, such as a proof of done that only a person can run.
