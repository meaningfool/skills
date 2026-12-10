# Codex Local

Each helper is a spawned Codex agent on the session's machine.

## 1. Detection

The session has a tool that spawns agents and takes `fork_turns`.

- **Harness key:** `codex`.
- **Saving model answers:** personal instructions (`~/.codex/AGENTS.md`) or git-ignored local instructions (`AGENTS.local.md`).

## 2. Starting A Helper

Spawn the helper with `fork_turns: 0`, so it starts with no history from this session, and set its model and effort through the spawn tool's parameters. Give it a worktree of its own: create one with `git worktree add` where the repository keeps extra checkouts, and name its path in the prompt. Give it the absolute paths of its role file and of this file, the mode, and the dispatch inputs.

A new worktree lacks ignored files and installed dependencies. The helper prepares it as the repository's instructions prepare a fresh worktree.

## 3. Parallelism

One helper at a time. Spawned agents share the session's machine.

## 4. Reporting Back

The helper's final message ends with its return block. Wait for the helper to finish and read that message.

## 5. Branches

Use the repository's naming convention.

## 6. Waiting For CI

Run `gh pr checks <pr> --watch`. Never poll with `sleep`.

## 7. Restarting And Cleanup

- Restart a helper by spawning a new one with `fork_turns: 0` and the re-dispatch inputs. Do not send input to one that has returned.
- Close each helper once it returns.
- Remove its worktree with `git worktree remove` once its unit merges or stops.

## 8. What Stays With The Orchestrator Or The User

- A paid suite runs only after the user approves. The orchestrator then runs it itself, or spawns a new helper with the approval in its prompt.
- Any credential stays with the user. Ask them to run what needs one.
