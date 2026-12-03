---
name: wrap-up
description: "Check archive readiness or finish and clean up repository work. Use when asked \"ready to archive\" or \"can I archive this\", or to wrap up work through validation, PR, merge, and worktree cleanup."
---

# Wrap Up

Finish agreed work with a clean repo, clear paper trail, and minimal back-and-forth.

## Modes

Choose the mode from the user's request:

- **Check mode** (`ready to archive`, `can I archive this`, `what is left before archiving`): Inspect without changing files, Git state, PRs, issues, or worktrees. Report the verdict, list every remaining action needed to reach **Ready to archive** (including retiring owned worktrees and cleaning branches), and offer to run that plan. Execute only after the user confirms (for example, "go").
- **Execute mode** (`wrap up`, or confirmation after Check mode): Run only the remaining applicable steps, retire owned worktrees through the active environment's lifecycle, and archive the conversation when asked. Acknowledge completed or inapplicable steps without repeating them. Name any blocked applicable step and its exact blocker.

## Orient and route

Inspect the working tree state, uncommitted or untracked changes, unpushed commits, current branch, default and base branches, nested Git checkouts, running local resources, owned worktrees (the current checkout plus any extra worktrees created during this conversation), and any related issue or PR. Inspect the diff before staging. If unrelated changes make the intended scope ambiguous, ask what belongs in scope. Preserve unrelated work throughout cleanup.

Never leave code created in the conversation committed or modified directly on the default branch (such as `main`). If in-scope edits or local commits sit on the default branch, flag **Not ready to archive** in Check mode and propose moving them to a feature branch and through a PR. In Execute mode, move those changes onto a feature branch before committing and opening a PR.

Choose the path from the current state:

| State | Path |
| --- | --- |
| Agreed work is already merged; no pending in-scope changes | Verify merge/issue state and existing completion and validation evidence, then go directly to **Cleanup**. |
| Pending in-scope changes, work on the default branch, or an unmerged PR | Follow **Finish pending work**, performing only its unfinished steps, then **Cleanup**. |
| No implementation happened in this chat, including an orchestration-only chat whose child work is complete | Confirm no owned work remains unfinished, then **Cleanup**. |

For completed work, reuse existing implementation/review reports and CI results. Do not install dependencies or rerun validation merely to retire a checkout.

## Newly discovered gaps

Keep newly discovered gaps in previously completed work separate from wrap-up. Report the evidence and limitation in the final response, and continue cleanup where safe. A wrap-up request alone does not initiate a fresh acceptance audit, production investigation, remediation project, or follow-up PR.

Address a gap during wrap-up only when the user explicitly includes it in scope, or when it directly affects preservation of the user's work or the safety of a pending merge. In the latter case, investigate only what is needed to resolve or report that blocker; continue independent safe steps. Required failing checks on a pending PR remain merge blockers.

## Finish pending work

1. **Settle the base and documentation**
   - Move in-scope changes off the default branch onto a feature branch if needed.
   - Bring the branch onto its intended base before expensive validation.
   - Inspect durable docs relevant to the pending changes.
   - If durable decisions, terminology, or architecture changed, draft the proposed doc edits in chat before saving them.
   - If no docs need changes, say so briefly and continue.

2. **Validate**
   - Reuse passing validation from implementation/review tasks or CI when it covers the required checks at the same code revision and scope. Honor repository requirements for fresh checks.
   - Run the repo's standard check command when required validation is missing or invalidated. If no standard command exists, run the narrowest meaningful format, lint, type, and test checks.
   - Repeat a check only when a subsequent change, relevant environment change, unresolved failure, or explicit repository requirement invalidates reuse. Account for base changes before relying on earlier results.
   - Preserve existing commit hooks and required CI gates; validation reuse does not authorize bypassing them.
   - Stop before merging if checks fail unless the user explicitly accepts the risk.

3. **PR**
   - Stage only in-scope files; commit pending changes on the feature branch with a terse message.
   - Push unpublished commits and create or update the PR as needed.
   - Include the summary, findings and decisions, docs changed or intentionally not changed, validation, and linked issue closure text.

4. **Merge**
   - Mark the PR ready and merge once authorized, mergeable, and required checks pass.
   - Close the primary issue; if that leaves its parent with no open child issues, close the parent too.
   - Do not ask again unless checks fail, mergeability is blocked, scope is ambiguous, or destructive cleanup would affect unrelated work.

## Cleanup

- Before retiring any workspace, release local resources owned by the task and verify cleanup. Follow repository-specific lifecycle instructions when available. Leave resources with unknown ownership untouched and report them.
- Preserve resources and their workspace while still needed for review.
- Update the primary checkout to the merged base branch when applicable.
- Check nested Git checkouts (such as linked personal-skills repos) and needed ignored files before retiring a checkout; preserve or report any uncommitted or unpushed work inside them.
- Delete each owned local branch and, if still present and safe to remove, its matching remote branch once the branch is merged or has zero commits ahead of its base. For squash-merged PRs, verify PR merge state via GitHub tooling rather than relying on `git branch --merged` alone.
- Retire only worktrees owned by this conversation (the current worktree when applicable, plus any extra worktrees created by this conversation or its subagents). Leave unrelated worktrees from other threads untouched; note them briefly only if relevant and point to `workspace-clean-up` for repo-wide cleanup.
- Follow the active environment's worktree lifecycle:
  - **Cloud or ephemeral container**: Verify PR, remote branch, and issue state; skip local worktree removal.
  - **Codex**: Use the worktree archive tool for additional attached worktrees. For the conversation's original managed worktree, finish other cleanup and let conversation archival retire it. Its absence from the attachment list is not a blocker. Conversation archival runs background cleanup after a grace period (about a minute); finish without waiting or polling for it.
  - **Claude Code**: Stop owned local resources and retire extra worktrees created during the conversation. Leave Claude Code's own managed session worktree to its session lifecycle unless the user explicitly asks to remove it.
  - **T3 Code**: Archiving or deleting a thread leaves its worktree on disk. After stopping owned local resources, confirming clean working trees and nested repos, and verifying each branch is merged or has zero commits ahead of its base, remove each owned worktree from the primary checkout (`git -C <primary-root> worktree remove` or `--force` when nested `.git` directories prevent plain removal) and delete its local branch. Verify removal from both disk and `git worktree list` from the primary checkout, and run no further shell commands in the removed directory.
- Archive the conversation only when the user asks (or confirms an archive plan in Execute mode). In T3 Code, archive the thread as the final step after worktree removal succeeds. Otherwise report readiness and leave archiving to the user.
- Verify primary checkout status and any applicable PR and issue state once.

## Final verdict

Lead the final report with exactly one of these two statuses:

- **Ready to archive**: All agreed work is complete and preserved, and no manual or agent cleanup remains (only clicking archive, or Codex conversation archival's automatic cleanup). Briefly state which applies.
- **Not ready to archive**: Agreed work, required checks, publication, default-branch changes, preservation, or a remaining cleanup step (including local worktree retirement in T3 Code) still needs attention. State each remaining item and the concrete next action. In Check mode, end by asking whether to run the listed actions.

Keep cleanup details beneath that verdict rather than introducing additional statuses. Include the applicable PR, merge commit, issue state, and cleanup outcome. Batch verification and keep the report concise.
