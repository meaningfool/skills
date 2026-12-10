# Skills

Personal agent skills maintained by meaningfool.

Each leaf directory under `skills/` is an installable skill. Directories that
group related skills are categories and do not contain a `SKILL.md`.

## Boundary model

The boundary model skills moved, with their history, to
[meaningfool/boundary-model](https://github.com/meaningfool/boundary-model).
Install them from there.

## Standalone skills

- `install-boundary-aware-anti-slop` composes the pinned generic policy with
  the boundary-aware plugin, runtime, safe asset installer, brownfield check,
  and verification fixtures. It also guides writing and reviewing the
  strict/default and bounded tolerant boundary declarations those rules
  enforce.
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

## Pinned upstream dependencies

`install-anti-slop` is tracked as an external dependency from Dillon Mulroy's
repository. The [dependency manifest](dependencies/anti-slop.json) pins the
canonical source to an immutable commit and records a SHA-256 digest for every
file in the upstream skill subtree. The repository does not copy that
third-party skill into its owned `skills/` tree.

Check for a newer upstream revision, then explicitly write a reviewable pin
update:

```bash
node scripts/install-pinned-skill.mjs check-update
node scripts/install-pinned-skill.mjs update
```

Install the pinned and verified skill into an external target directory. The
installer validates every declared file before writing anything and records the
same source, revision, and file digests in `.upstream.json`:

```bash
node scripts/install-pinned-skill.mjs install \
  --destination .agents/external-skills/install-anti-slop
```

This low-level command supports callers that explicitly need a durable
external dependency installation. The `install-boundary-aware-anti-slop`
companion skill uses an OS temporary directory for this step and keeps only
the installed generic Oxlint assets and their provenance in the target
repository.

The install operation is repeatable at the same revision and leaves an
unchanged installation untouched. The focused fixture test covers provenance,
idempotency, and hash-mismatch rejection:

```bash
node scripts/install-pinned-skill.test.mjs
```

Brownfield mode keeps the complete policy in a separate Oxlint configuration
and exposes ordinary findings through an opt-in command without generated
reports, snapshots, baselines, or suppressions. Normal enforcement is an
explicit or clean-check transition.
