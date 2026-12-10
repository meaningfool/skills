# Skills

Personal agent skills maintained by meaningfool.

Each leaf directory under `skills/` is an installable skill. Directories that
group related skills are categories and do not contain a `SKILL.md`.

## Boundary model

The boundary model skills moved, with their history, to
[meaningfool/boundary-model](https://github.com/meaningfool/boundary-model).
Install them from there.

## Standalone skills

- `install-boundary-aware-lint` installs the boundary-aware Oxlint plugin for
  projects that use Effect Schema, with a safe asset installer, a brownfield
  check, and verification fixtures. Its rules require raw runtime data to be
  decoded once at its trust boundary. It also guides writing and reviewing
  those decodes and `Schema.declare` guards.
- `test-policy` applies portable test-quality principles before implementation
  and during review; its bundled procedure also supports requested suite audits.
- `implement-issues` implements GitHub issues one pull request at a time, each
  built by a fresh implementer agent and checked by a fresh reviewer agent, and
  merges each once its checks pass. `implement-issues-no-review` does the same
  without the reviewer. Both run in any harness that can start helper agents,
  and ask for each agent's model unless the target repository's instructions
  name it.
- `let-me-see` prepares an environment and manual verification scenarios.
- `workspace-clean-up` audits and cleans Git worktrees, branches, and stashes.
- `wrap-up` completes repository work through PR, merge, and cleanup.
