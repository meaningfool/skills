# Pass 3: Coupling structure

Measure how tightly the skills or modules in a suite depend on each other, directly through required invocations and internal file reads, and indirectly through suite-private shared artifacts.

## Scope

Run Pass 3 on any multi-skill suite, or on a single skill that dispatches multiple independent mode or command modules behind one `SKILL.md`. Skip Pass 3 on a standalone single-skill target with no mode dispatching. Count only runtime Markdown files (`SKILL.md` and runtime Markdown references, playbooks, or mode files). Exclude helper code scripts, repository docs like `README.md`, eval suites, and sample outputs. Measure each unit's size in UTF-8 bytes, reporting KB as `bytes / 1024`.

## Definitions

- **Unit.** One node in the dependency graph. In a multi-skill suite, each skill folder (`SKILL.md` plus its own passive references and templates) is one unit. In a single skill packaged with multiple independent modes or commands behind one `SKILL.md` dispatcher, each runtime Markdown file is one unit so packaging cannot hide internal coupling.
  - **Litmus test.** Does the file represent an invokable skill or an independent mode or command chosen by a dispatcher? If yes, it is its own unit; if it is a passive schema, checklist, or template owned by one skill, it stays inside that skill's unit.
  - **Borderline pair.** Separate `review.md` and `edit.md` mode files dispatched by one top-level `SKILL.md` are separate units, whereas `references/schema-format.md` read only to explain one skill's output format stays inside that skill's unit.
- **Pure `XOR` dispatcher.** A unit whose job is routing a user request to one mutually exclusive child unit per run, where picking branch A does not run branch B, and no child depends back on the dispatcher.
  - **Litmus test.** Does the unit select one child branch per invocation without forcing a multi-step chain across branches, and have zero incoming hard dependencies from its children?
  - **Borderline pair.** A top-level router that loads `review.md` for review or `edit.md` for rewrite with no back-edges is a pure `XOR` dispatcher, whereas a router that dispatches four phase skills while those skills read a shared reference inside the router folder is not pure because it sits in a cycle.
- **Hard direct dependency (`u -> v`).** A directed edge where deleting, moving, or breaking `v` breaks `u`.
  - **Litmus test.** `u` stops if `v` is missing, invokes `v` mid-run, forces an unconditional handoff to `v`, or links directly to a file inside `v`'s folder (`../v/references/...`, `../v/scripts/...`) or a named internal phase or section of `v`. Any direct path link into another unit's internal folder counts as hard regardless of wording such as "see" or "refer to", because moving that internal file breaks the link. Exclude advisory next-step suggestions without internal path links, optional fallbacks, and mutually exclusive menu options.
  - **Borderline pair.** "REQUIRED NEXT SKILL: invoke `write-spec`" or linking to `../other-skill/references/rules.md` is a hard dependency, whereas "If the user also asks to monitor the PR, continue with `monitor-pr`" is an advisory pointer and excluded.
- **Dispatch edge (`d -> v`).** A mutually exclusive routing link from a dispatcher `d` to one of its selectable child units `v`, or from a worker unit that ends on a mandatory one-of-N handoff to each selectable target. A worker ending on a one-of-N handoff records those branches as dispatch edges while remaining a non-pure worker unit.
  - **Litmus test.** Does the source require choosing exactly one branch from a named set of target units to proceed?
  - **Borderline pair.** Ending a planning skill with "Choose one executor: `subagent-runner` or `direct-runner`" creates two dispatch edges, whereas mentioning an alternative skill inside a "when not to use this skill" note is an advisory redirect and not a dispatch edge.
- **Suite-private shared artifact.** A bespoke file, folder, or schema invented by the suite that coordinates multiple units on disk.
  - **Litmus test.** Does the suite invent a custom persistent file, folder path, or schema, not standard platform state like Git branches, GitHub PRs, source code, or raw user prose, that at least one unit hard-requires by stopping if missing, or that two or more units mutate?
  - **Borderline pair.** Stopping unless a prior phase's bespoke spec file exists or multiple skills mutating a shared `.suite/progress.md` ledger counts as a suite-private shared artifact, whereas reading an optional `map.json` when present and falling back to code otherwise, or operating on a Git diff, does not.

## Metrics

Compute both structural metrics programmatically in Python from the unit sizes, hard edges, dispatch edges, and suite-private shared artifacts:

1. **Cycle `%`.** Build the directed graph `G_cycle = (V, E_hard union E_dispatch)` and run Tarjan's strongly connected components algorithm. Any SCC with 2 or more units is a cycle. Report `Cycle % = 100 * sum(bytes(u) for u in cyclic_units) / sum(bytes(u) for u in V)`.
2. **ArtMax ECS (KB).** Build the artifact-extended graph `G_art` starting from `E_hard`:
   - For every suite-private shared artifact `a`, add a directed edge `r -> w` from each hard reader or co-writer `r` to `a`'s schema owner and every writer `w` of `a`, excluding self-loops.
   - For any dispatcher `d` inside a cyclic SCC of size 2 or larger in `G_cycle`, include its outgoing dispatch edges inside that SCC in `G_art` so router-pollution cycles propagate their full blast radius.
   - For every non-pure-`XOR` unit `u`, meaning every worker unit plus any cyclic dispatcher, compute `ECS_art(u) = sum(bytes(v) for v reachable from u in G_art, including u) / 1024`.
   - Report `ArtMax ECS = max(ECS_art(u))` in KB.

## How to run

1. List every runtime Markdown unit in scope and compute exact UTF-8 byte sizes in Python.
2. Read every unit in full and classify each cross-unit link as a hard dependency, a dispatch edge, or an excluded advisory pointer, quoting the exact line for every kept edge.
3. Identify every suite-private shared artifact, naming its schema owner, writers, and hard readers or co-mutators, quoting the exact precondition or write instruction.
4. Run Tarjan SCC and reachability in Python to compute `Cycle %`, `ArtMax ECS` in KB, per-unit `ECS_art`, and the edge list tagged `one_way` versus `cycle` for silhouette rendering.

## Output

1. **Structure scorecard.** Report `Units`, `Total KB`, `Hard edges`, `Private artifacts`, `ArtMax ECS` in KB, and `Cycle %`, led by a 1-to-2-sentence structural observation.
2. **Edge and artifact inventory.** List every hard dependency, cyclic dispatch edge, and suite-private shared artifact with source quotes.
3. **Silhouette graph data.** Emit nodes with KB size and unit name, edges tagged `one_way` or `cycle`, and suite-private shared artifact nodes.
