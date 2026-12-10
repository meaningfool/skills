---
name: install-boundary-aware-lint
description: Install, upgrade, audit, or enforce the boundary-aware Oxlint rules, which require raw runtime data to be decoded once at its trust boundary with Effect Schema, and write or review those decodes. Use for TypeScript or JavaScript projects that use Effect Schema, for brownfield checks, remediation inventories, boundary-policy adoption, boundary-aware lint findings, or code that adds, changes, removes, or reviews Effect Schema decodeUnknown* calls at trust boundaries or Schema.declare guards.
---

# Install the boundary-aware lint

The policy targets projects that use Effect Schema. Its rules recognize a
trust-boundary decode only as an Effect Schema `decodeUnknown*` call imported
from `effect` or `effect/Schema`. If the target does not use Effect Schema,
stop and report that the policy does not apply.

Complete the installation without asking the user to choose policy, paths,
severities, package managers, or replacement strategies. Infer target
conventions, preserve unrelated work, and stop with an exact conflict when an
existing installation cannot be proven managed.

## Write and review decodes

To add, change, remove, or review a trust-boundary decode or a
`Schema.declare` guard, follow
[writing trust-boundary decodes](references/writing-boundaries.md). For that
work alone, install or reconfigure nothing.

## Inspect the target

1. Read repository instructions and relevant architecture documents.
2. Check `git status --short` and preserve unrelated changes.
3. Infer the package manager from `packageManager` and lockfiles. The supported
   managers are npm, pnpm, Yarn, and Bun. Use one manager throughout.
4. Confirm that the target depends on `effect` and decodes with Effect Schema.
5. Locate standalone Oxlint, Oxfmt, Prettier, or Vite+ configuration and
   preserve its syntax, comments, helpers, order, and unrelated entries.
6. Inspect existing boundary assets before writing.

Treat the boundary plugin as managed only when its `.boundary-aware.json`
identifies the expected source and component. Reject missing, extra, modified,
symlinked, or unproven assets with the exact path.

Use an established target path when present; otherwise use
`tools/oxlint/boundary-aware/`.

## Choose the rollout

Use a brownfield check for audits, assessments, inventories, remediation
planning, or any target with active findings. Keep normal lint unchanged except
for the narrow managed-asset ignore. Put the complete policy in a separate
configuration and expose ordinary Oxlint output through an opt-in command.

Use normal enforcement only when the user explicitly requests it or the
complete brownfield check is clean through genuine remediation.

Keep every finding active. Use no baselines, suppressions, lower severities,
generated reports, snapshots, before/after captures, or report workflow.

During remediation, follow
[writing trust-boundary decodes](references/writing-boundaries.md) for every
decode you add, change, or remove.

## Install the plugin

Run the bundled installer from the target repository:

```bash
node <this-skill-directory>/scripts/install.mjs
```

Use `--destination <path>` only when the target already has an established
compatible location.

The installer owns the plugin, its five rules, its shared helpers, and its
provenance. It leaves a current installation byte- and timestamp-stable. A
managed upgrade removes only retired files listed in the old provenance and
preserves unrelated files. It rejects locally edited managed files.

Earlier versions also installed a `boundary()` runtime in
`tools/boundary-contracts/`. The installer leaves that folder untouched and
reports its path. Migrate each `boundary(...)` or `boundary.tolerant(...)`
declaration to an Effect Schema decode, then remove the folder and its ignore
patterns once nothing imports it.

## Configure the target

Append the narrow ignore only where it is missing:

```text
tools/oxlint/boundary-aware/**
```

Apply it to every active lint and formatter configuration. For Vite+, add it
to both `lint.ignorePatterns` and `fmt.ignorePatterns`. For Prettier, use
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
  "rules": {
    "boundary-aware/require-declared-boundary": "error",
    "boundary-aware/require-constraining-schema": "error",
    "boundary-aware/require-bounded-tolerant-boundary": "error",
    "boundary-aware/no-raw-boundary-data-escape": "error",
    "boundary-aware/no-constant-declare-guard": "error"
  }
}
```

Preserve every other plugin, setting, and rule the target already configures.
Remove a `boundary-contracts` setting only together with the retired runtime.

### Brownfield check

Keep only the narrow ignore in normal lint. Create a separate configuration,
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

Run the focused fixtures against the installed plugin:

```bash
node --test <this-skill-directory>/scripts/install.test.mjs
node <this-skill-directory>/fixtures/run-oxlint-fixtures.mjs \
  --oxlint <target-oxlint> \
  --plugin tools/oxlint/boundary-aware/index.mjs
```

The fixtures cover decodes through `effect` and `effect/Schema` imports,
precisely typed internal code, raw reads outside a decode, look-alike schema
modules, non-constraining schemas, open `Union` variants, open or asserted
decode results, and constant `Schema.declare` guards.

Run `scripts/managed-assets.test.mjs` and `scripts/forward-test.mjs` when
validating this skill repository.

Report the provenance status, managed path, any retired runtime path, selected
rollout, configuration and command, dependency versions, checks, fixture
results, idempotence, and every remaining finding or exact conflict. List
ordinary toolchain failures separately from boundary findings.
