# Claude Code Local

Each helper is a subagent on the session's machine.

## 1. Detection

The session has the `Agent` tool, which takes `isolation`, `model` and `effort`, and lacks the cloud-session tools that [claude-code-cloud.md](claude-code-cloud.md) detects.

- **Harness key:** `claude`.
- **Saving model answers:** personal instructions (`~/.claude/CLAUDE.md`) or git-ignored local instructions (`CLAUDE.local.md`).

## 2. Starting A Helper

Start a general-purpose subagent in the foreground with `isolation: "worktree"`, `model` and `effort`. Give it the absolute paths of its role file and of this file, the mode, and the dispatch inputs.

A new worktree lacks ignored files and installed dependencies. The helper prepares it as the repository's instructions prepare a fresh worktree.

## 3. Parallelism

One helper at a time. Subagents share the session's machine.

## 4. Reporting Back

The helper's final message ends with its return block. The `Agent` tool returns it to the orchestrator.

## 5. Branches

Use the repository's naming convention. If the session designates a single branch, as Claude Code on the web does, use it for each unit in turn. After a unit merges, the next unit restarts that branch from the latest default branch. A force-with-lease push is acceptable there, because the branch then contains only merged history.

## 6. Waiting For CI

Run `gh pr checks <pr> --watch`. Never poll with `sleep`.

## 7. Restarting And Cleanup

- Restart a helper by starting a new subagent with the re-dispatch inputs. Do not continue one that has returned.
- A worktree with changes stays after its helper ends. Remove it with `git worktree remove` once its unit merges or stops.

## 8. What Stays With The Orchestrator Or The User

- A paid suite runs only after the user approves. The orchestrator then runs it itself, or starts a new helper with the approval in its prompt.
- Any credential stays with the user. Ask them to run what needs one.
