# Default Platform

## 1. Detection

No other platform file's detection matches.

- If the session cannot start helper agents at all, tell the user the skill cannot run here and stop.
- **Harness key:** the harness's own short name.
- **Saving model answers:** the harness's personal instructions, or a git-ignored local instructions file.

## 2. Starting A Helper

Start the helper with the harness's own mechanism, with a fresh context and the resolved model and effort. Create its worktree with `git worktree add` where the repository keeps extra checkouts, and name its path in the prompt. Give it the absolute paths of its role file and of this file, the mode, and the dispatch inputs.

A new worktree lacks ignored files and installed dependencies. The helper prepares it as the repository's instructions prepare a fresh worktree.

## 3. Parallelism

One helper at a time.

## 4. Reporting Back

The helper's final message ends with its return block. Wait for the helper to finish and read that message.

## 5. Branches

Use the repository's naming convention.

## 6. Waiting For CI

Run `gh pr checks <pr> --watch`. Never poll with `sleep`.

## 7. Restarting And Cleanup

- Restart a helper by starting a new one with the re-dispatch inputs. Do not resume one that has returned.
- Remove each worktree with `git worktree remove` once its unit merges or stops.

## 8. What Stays With The Orchestrator Or The User

- A paid suite runs only after the user approves. The orchestrator then runs it itself, or starts a new helper with the approval in its prompt.
- Any credential stays with the user. Ask them to run what needs one.
