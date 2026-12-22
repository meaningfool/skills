# Pass 1: P / C / F classification

Measure how much of an agent skill defines concepts versus procedure versus artifact format, counted in UTF-8 body characters.

## Buckets

Classify every in-scope span into one of three buckets:

- **Conceptual (`C`).** Defines what something is, how concepts relate, taxonomies, distinctions such as X versus Y, named failure modes or smells, and judgment tests that require reasoning rather than mechanical checks.
- **Procedural (`P`).** Tells the agent how to run the session: steps, ordering, gates, routing, decision verdicts whose values name the next session action, tool or subagent calls, tool and CLI documentation such as flags, exit codes, and tool-output legends, and where to save or record results. Includes coaching rationales explaining why to follow a workflow habit, linter-checkable rules such as counts, length limits, paths, or naming conventions, scripted user-facing dialogue, and instructions that use a concept rather than define it.
- **Format (`F`).** Literal artifact shape to reproduce or fill in: fill-in template files, directory trees, data schemas, fenced skeletons with placeholder slots such as `[...]`, `{...}`, or `<...>`, and literal notation blocks.

## Boundary rules

Apply these rules in priority order, checking `F` first, then `P`, then `C`:

- **Fill-in templates vs. control flow.** A fill-in artifact skeleton stays `F` even if a line inside it embeds a directive or references another skill. A fenced block goes to `P` only when its primary job is workflow control flow, such as a state diagram or step pipeline.
  - Near-miss pair: a Markdown output template containing `[Summary]` and `[Decision]` slots is `F`, whereas a fenced state flow showing `Draft -> Review -> Ship` is `P`.
- **Fixed artifact schema vs. content guidance.** A list that specifies exact field names, labels, or layout for an output artifact is `F`. A list that tells the agent which topics or points to cover without fixing field names or layout is `P`.
  - Near-miss pair: "Include exact headings `Context`, `Decision`, and `Consequences`" is `F`, whereas "Explain what prompted the change and what tradeoffs were weighed" is `P`.
- **Judgment questions vs. compliance checklists.** Questions that test domain quality or craft judgment are `C`. Checklists that verify process completion or rule adherence are `P`.
  - Near-miss pair: "Remove the emphasis; does the remaining claim name an actor or mechanism?" is `C`, whereas "Verify every test passes and no debug logs remain" is `P`.
- **Tie-breaker.** When a single clause splits evenly between `P` and `C`, assign `P`.
- **Worked examples.** Concrete worked examples with no placeholder slots inherit the bucket of the rule or concept they illustrate.
- **Headings.** Headings inherit the label of the block immediately below them.

## How to run

1. Strip leading YAML frontmatter and outer whitespace from each in-scope file.
2. Classify every span at the level of an independent clause, list item, table row, or fenced block. Classify standalone fill-in template files whole as `F`.
3. Sum exact Unicode character lengths of the UTF-8 text per bucket in Python so `P + C + F == Total` for every file with no manual arithmetic.
4. Retain the exact text of every `C` span for downstream grounding checks.

## Output

Set `F` aside when reporting the conceptual share while keeping it visible in the table:

- Report per-file, per-skill, and suite totals with columns `Total`, `P`, `C`, `F`, and `C / (C + P)`.
- Flag any borderline spans that could shift a file's `C / (C + P)` by more than 3 percentage points.
- When asked to inspect a specific file, show the full body with each span tagged `P`, `C`, or `F` and its character count.
