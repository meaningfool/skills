# Report layout and visuals

Render audit results as a single self-contained HTML file with inline CSS, inline SVG, and minimal inline JavaScript for tab switching. Keep the page low-noise and scannable.

## Global visual rules

- **Theme variables only.** Use `:root` CSS variables (`--foreground`, `--muted-foreground`, `--card`, `--background`, `--border`, `--info`, `--radius`, `--font-sans`, `--font-mono`) so the report adapts to light and dark modes. Leave `html`, `body`, and the outer wrapper without a fixed background color, outer card border, or `vh` height units.
- **Strict blue rule.** Use `--info` blue only for skills, files, nodes, or `C / (C + P)` values at 50% `C` or higher. Render every node and value below 50% `C` in muted neutral ink (`--muted-foreground`).
- **Low-noise progressive disclosure.** Surface synthesis, key metrics, charts, and ungrounded concept gaps directly. Place long passing concept checklists, full per-file `P / C / F` tables, and optional span-annotated file views inside collapsed `<details>` drawers.

## Top navigation bar

- **Multi-target audit (2 or more targets).** Show a top tab bar with **Comparison** selected first, followed by one tab per skill or suite, each prefixed with a small dot colored blue at 50% `C` or higher and muted below 50% `C`. Include a compact two-item dot legend on the right.
- **Single-target audit.** Omit the Comparison tab and render the target page directly.

## Comparison page (2 or more targets)

Organize the Comparison tab into two distinct sections, never mixing coupling metrics with conceptual metrics:

### 1. Structure

Include this section whenever at least one target is a multi-skill suite or multi-module skill:

1. **Observation note.** One or two plain sentences summarizing the structural contrast across suites.
2. **Structure table.** Columns: `Suite`, `Units`, `Total KB`, `ArtMax ECS`, `Cycle %`, `Private artifacts`.
3. **Side-by-side dependency silhouettes.** One miniature SVG panel per suite on a shared KB area scale:
   - Nodes are unlabeled circles sized by area proportional to KB, colored blue at 50% `C` or higher and muted below 50% `C`.
   - Two edge weights only: thin lines for one-way dependencies, bold lines for cycle edges inside SCCs of size 2 or larger. Omit optional pointers and non-cyclic `XOR` menu arrows.
   - Small hollow squares represent suite-private shared artifacts.
   - Caption each panel with `ArtMax ECS` and `Cycle %`.

### 2. Conceptual weight & grounding

1. **Observation note.** One or two plain sentences contrasting conceptual weight against concept grounding.
2. **Conceptual table.** Columns: `Target`, `C / (C + P)` (blue at 50% or higher), `Concepts`, `Litmus`, `Pairs`, `Ungrounded`. Show raw counts without percentages when a target has fewer than 5 concepts.
3. **Per-file conceptual share lanes.** Horizontal lanes, one per target, plotting each non-template file from `0%` to `100% C` with a dashed vertical line at `50%`, dot area reflecting `P + C`, colored blue only right of `50%`.
4. **Total `P` versus `C` quadrants.** Square-root-scale scatter plotting total `P` on the horizontal axis and total `C` on the vertical axis, with a dashed `50%` diagonal and blue dots only above the diagonal.

## Target page (one tab per skill or suite)

Use the same two-section layout for every target:

### 1. Structure

Show only when coupling data was produced for the target; omit cleanly for standalone single skills:

1. **Observation note.** One or two plain sentences diagnosing the target's coupling shape.
2. **Three-metric KPI bar.** `ArtMax ECS` in KB, `Cycle %`, and `Private artifacts`.
3. **Dependency silhouette.** Single wider SVG panel following the same node, two-edge-weight, private-square, and blue rules.

### 2. Conceptual weight & grounding

1. **Observation note.** One or two plain sentences summarizing conceptual share and grounding quality.
2. **Four-metric KPI bar.** `Conceptual share` (`C / (C + P)`, blue only at 50% or higher), `Litmus tests`, `Borderline pairs`, and `Ungrounded`. Show raw counts without percentages when concepts are under 5.
3. **Inside-suite `P` versus `C` scatter.** Shown when the target contains multiple skills or multiple non-template files. Explodes the target into individual skills or files against a dashed `50%` diagonal, blue only at 50% `C` or higher.
4. **Ungrounded concepts and proposals.** Shown open upfront, listing only concepts marked `Neither` and concepts whose litmus rule leans on an undefined deciding word, paired with the proposed litmus test and near-miss pair.
5. **Collapsed detail drawers (`<details>`).**
   - Full concept checklist with quotes and vague words.
   - Per-file `P / C / F` table and flagged borderline spans.
   - Optional span-annotated file view when inspecting a specific file.
