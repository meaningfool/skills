---
name: install-boundary-aware-lint
description: Install, upgrade, audit, or enforce the boundary-aware Oxlint rules and their strict/default and bounded tolerant boundary contracts, and write or review those boundary declarations. Use for TypeScript or JavaScript brownfield checks, remediation inventories, boundary-policy adoption, or code that adds, changes, removes, or reviews boundary(...) or boundary.tolerant(...) declarations.
---

# Install the boundary-aware lint

Complete the installation without asking the user to choose policy, paths,
severities, package managers, or replacement strategies. Infer target
conventions, preserve unrelated work, and stop with an exact conflict when an
existing installation cannot be proven managed.

## Write and review declarations

To add, change, remove, or review `boundary(...)` or `boundary.tolerant(...)`
declarations, follow [writing boundary declarations](references/writing-boundaries.md).
For that work alone, install or reconfigure nothing.

## Inspect the target

1. Read repository instructions and relevant architecture documents.
2. Check `git status --short` and preserve unrelated changes.
3. Infer the package manager from `packageManager` and lockfiles. The supported managers are npm, pnpm, Yarn, and Bun. Use one manager throughout.
4. Locate standalone Oxlint, Oxfmt, Prettier, or Vite+ configuration and
   preserve its syntax, comments, helpers, order, and unrelated entries.
5. Inspect existing boundary assets before writing.

Treat the boundary plugin and runtime as managed only when their
`.boundary-aware.json` files identify the expected components. Reject missing,
extra, modified, symlinked, or unproven assets with the exact path.

Use established target paths when present; otherwise use
`tools/oxlint/boundary-aware/` and `tools/boundary-contracts/`.

## Choose the rollout

Use a brownfield check for audits, assessments, inventories, remediation
planning, or any target with active findings. Keep normal lint unchanged except
for narrow managed-asset ignores. Put the complete policy in a separate
configuration and expose ordinary Oxlint output through an opt-in command.

Use normal enforcement only when the user explicitly requests it or the
complete brownfield check is clean through genuine remediation.

Keep every finding active. Use no baselines, suppressions, lower severities,
generated reports, snapshots, before/after captures, or report workflow.

During remediation, follow
[writing boundary declarations](references/writing-boundaries.md) for every
declaration you add, change, or remove.

## Install the boundary assets

Run the bundled installer from the target repository:

```bash
node <this-skill-directory>/scripts/install.mjs
```

Use `--destination`, `--runtime-destination`, or `--skip-runtime` only when the
target already has an established compatible location or runtime.

The installer owns the boundary plugin, four rules, shared helpers, runtime,
declarations, and provenance. A managed v1 upgrade removes only retired files
listed in the old provenance, including the former `assessment.mjs` runner and
`require-schema-for-owned-boundary.mjs` rule. It preserves unrelated files and
rejects locally edited managed assets.

## Configure the target

Append only missing narrow ignores:

```text
tools/oxlint/boundary-aware/**
tools/boundary-contracts/**
```

Apply them to every active lint and formatter configuration. For Vite+, add
them to both `lint.ignorePatterns` and `fmt.ignorePatterns`. For Prettier, use
`.prettierignore` only when Prettier is active. Preserve every existing entry
and avoid broad application, test, tool, or dot-directory ignores.

Use this policy overlay:

```json
{
  "jsPlugins": [
    {
      "name": "boundary-aware",
      "specifier": "./tools/oxlint/boundary-aware/index.mjs"
    }
  ],
  "settings": {
    "boundary-contracts": {
      "failureNames": ["failure"]
    }
  },
  "rules": {
    "boundary-aware/require-declared-boundary": "error",
    "boundary-aware/require-constraining-schema": "error",
    "boundary-aware/require-bounded-tolerant-boundary": "error",
    "boundary-aware/no-raw-boundary-data-escape": "error"
  }
}
```

Preserve every other plugin and rule the target already configures.

### Brownfield check

Keep only the narrow ignores in normal lint. Create a separate configuration,
defaulting to `.oxlint.boundary-aware.json`, that preserves applicable parser
and ignore settings and adds the complete overlay.

Add or reuse a repository-native opt-in command. Default to:

```json
{
  "scripts": {
    "boundary-aware:check": "oxlint --config .oxlint.boundary-aware.json ."
  }
}
```

Run it through the target package manager. Its non-zero exit while findings
exist is expected. It writes no durable output.

### Normal enforcement

Merge the complete overlay into the target's active lint configuration. For
Vite+, merge it under `lint`. Remove the brownfield-only configuration and
command only when their ownership is clear and the normal policy is clean.

## Verify and report

Run the target's normal lint, typecheck, and formatting checks. In brownfield
mode, prove those checks remain usable and the opt-in command emits ordinary
non-zero lint findings without creating files. In enforcement mode, prove the
policy is active in normal lint.

Run focused fixtures:

```bash
node --test <this-skill-directory>/fixtures/*.test.mjs
OXLINT_BIN=<target-oxlint> \
  node <this-skill-directory>/fixtures/run-oxlint-fixtures.mjs
node --test <this-skill-directory>/scripts/install.test.mjs
```

The fixtures cover application-controlled input, current and legacy
persistence, independently evolving provider data, precisely typed internal
code, undeclared raw handling, non-constraining schemas, unbounded tolerant
descriptors, unrecognized input, open results, and assertion laundering.

Run `scripts/managed-assets.test.mjs` and `scripts/forward-test.mjs` when
validating this skill repository.

Report the provenance status, managed paths, selected rollout, configuration
and command, dependency versions, checks, fixture results, idempotence, and
every remaining finding or exact conflict. List ordinary toolchain failures
separately from boundary findings.
