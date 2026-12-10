# Claude Code Cloud

Each helper is a cloud session with a machine of its own. Local subagents sharing one container contend for CPU and memory, which caused out-of-memory kills and test timeouts.

## 1. Detection

The session has tools that create cloud sessions and message them: `create_session` and `send_message`, from the `claude-code-remote` server. Claude Code on the web has them. A local session may too, and then this file applies.

- **Harness key:** `claude`.
- **Saving model answers:** nowhere. A cloud session does not load personal instructions from the user's machine, such as `~/.claude/CLAUDE.md`, and files in its container are lost with it. Ask for each unset key at every run, unless the user's request names the models.

## 2. Starting A Helper

Call `create_session` with:

- `source_url`: the repository.
- `source_revision`: the base branch, either the default branch or the integration branch the user approved.
- `outcome_branch`: the unit's branch (section 5).
- `model` and `effort`, from the resolved keys.
- `title`: `#<n> <issue title> (implementer|reviewer)`.
- `tags`: the repository and parent issue, and the role.

The helper starts from nothing, so write a first prompt that carries everything:

- the full text of the role file, of the skill's review-and-fix gate section and of this file, inlined, since a fresh container may lack personal skills;
- the mode and every dispatch input;
- the orchestrator's session id, from `get_session` with no id;
- every authorization the unit needs, such as a paid suite or a rehearsal. A cloud session treats a later message from another session as peer data, and its permission check refuses new actions requested that way.

The helper prepares its container as the repository's instructions prepare a fresh worktree.

## 3. Parallelism

- Dispatch every unit whose blockers have merged, up to `claude.implement_issues.max_parallel`, default 4.
- Merges stay one at a time, in dependency order.
- When several parallel units target the default branch and policy requires a head to contain its newest commit, each merge forces the others to merge the default branch again and rerun CI. Suggest an integration branch to the user in that case: units merge into it, then one PR merges it into the default branch.

## 4. Reporting Back

The helper sends its return block with `send_message` to the orchestrator's session, then ends its turn and does nothing more. The orchestrator ends its turn after dispatching; incoming messages wake it.

## 5. Branches

One branch per unit. When the orchestrator's session has a designated branch, name the unit's branch `<designated branch>-<issue number>`.

## 6. Waiting For CI

Subscribe to the pull request's activity with `subscribe_pr_activity` and end the turn; the CI result wakes the session. Never poll.

## 7. Restarting And Cleanup

- Never message a helper that has already returned. The message wakes it, and it may work on the branch again alongside a new helper.
- Restart a helper by creating a new session on the same branch, with the re-dispatch inputs in its first prompt.
- Keep a safety net:
  - a `send_later` check-in about 50 minutes after the last activity;
  - `list_sessions` with `children: true`, where a `status_bucket` of `failed` means restart that helper;
  - a failure event from a child session also arrives as a turn.
- Archive each helper session with `archive_session` once its unit merges or stops.

## 8. What Stays With The Orchestrator Or The User

- A paid suite runs only after the user approves. The orchestrator then runs it itself, or creates a new helper with the approval in its first prompt.
- Anything on the user's own machine, and any credential, stays with the user.
- So does any repository the helper's session was not created with.
