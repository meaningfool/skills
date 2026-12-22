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
- `implement-issues` implements GitHub issues with one pull request per issue,
  each built by a fresh implementer agent and checked by a fresh reviewer
  agent, and merges each once its checks pass. Asked to work without review,
  it lets the implementer's own gate accept each unit instead. It runs in any
  harness that can start helper agents, with one reference file per platform
  (Claude Code cloud and local, Codex local, and a default), and asks for each
  agent's model unless the session's loaded instructions name it.
- `let-me-see` prepares an environment and manual verification scenarios.
- `workspace-clean-up` audits and cleans Git worktrees, branches, and stashes.
- `wrap-up` completes repository work through PR, merge, and cleanup.
- `pcf-skill-rater` audits one or more agent skills or suites across three
  lenses: conceptual versus procedural weight (`C / (C + P)`), concept grounding
  via litmus tests and borderline contrast pairs, and coupling structure
  (`ArtMax ECS` and `Cycle %`), producing a tabbed HTML report.
