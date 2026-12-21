---
name: pcf-skill-rater
description: Rate an agent skill or skill suite by conceptual weight (C), procedural weight (P), and format weight (F), reporting C / (C + P). Use when auditing a skill's structure, checking conceptual versus procedural balance, or comparing skill versions.
---

# PCF skill rater

Measure how much of an agent skill defines concepts versus procedure versus artifact format, counted in UTF-8 body characters.

## Scope

Include only the Markdown files an agent actually loads to run the skill, usually `SKILL.md` and its linked runtime references. Exclude leading YAML frontmatter, repo documentation like `README.md` or `CHANGELOG.md`, eval suites, sample outputs, and source code.

## Buckets

Classify every in-scope span into one of three buckets:

- **Conceptual (`C`).** Defines what something is, how concepts relate, taxonomies, distinctions such as X versus Y, named failure modes or smells, and judgment tests that require reasoning rather than mechanical checks. Concrete worked examples with no placeholder slots inherit `C` when they illustrate a concept or test.
- **Procedural (`P`).** Tells the agent how to run the session: steps, ordering, gates, routing, tool or subagent calls, and where to save or record results. Includes coaching rationales explaining why to follow a workflow habit, linter-checkable rules such as counts, length limits, paths, or naming conventions, scripted user-facing dialogue, and instructions that use a concept rather than define it.
- **Format (`F`).** Literal artifact shape to reproduce or fill in: fill-in template files, directory trees, data schemas, fenced skeletons with placeholder slots such as `[...]`, `{...}`, or `<...>`, and literal notation blocks.

## Boundary rules

Apply these rules in priority order, checking `F` first, then `P`, then `C`:

- **Fill-in templates vs. control flow.** A fill-in artifact skeleton stays `F` even if a line inside it embeds a directive or references another skill. A fenced block goes to `P` only when its primary job is workflow control flow, such as a state diagram or step pipeline.
- **Fixed artifact schema vs. content guidance.** A list that specifies exact field names, labels, or layout for an output artifact is `F`. A list that tells the agent which topics or points to cover without fixing field names or layout is `P`.
- **Judgment questions vs. compliance checklists.** Questions that test domain quality or craft judgment are `C`. Checklists that verify process completion or rule adherence are `P`.
- **Tie-breaker.** When a single clause splits evenly between `P` and `C`, assign `P`.
- **Headings.** Headings inherit the label of the block immediately below them.

## How to rate

1. Strip leading YAML frontmatter and outer whitespace from each in-scope file.
2. Classify every span at the level of an independent clause, list item, table row, or fenced block. Classify standalone fill-in template files whole as `F`.
3. Sum exact UTF-8 character lengths per bucket programmatically so `P + C + F == Total` with no manual arithmetic.

## Output

Set `F` aside when reporting the conceptual share, while keeping it visible in the table:

- Report per-file and suite totals with columns `Total`, `P`, `C`, `F`, and `C / (C + P)`.
- Flag any borderline spans that could shift a file's `C / (C + P)` by more than 3 percentage points.
- When asked to inspect a specific file, show the full body with each span tagged `C`, `P`, or `F` and its character count.
