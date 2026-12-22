---
name: pcf-skill-rater
description: Audit one or more agent skills or skill suites across three lenses, coupling structure (ArtMax ECS and Cycle %), conceptual versus procedural balance (C / (C + P)), and concept grounding (litmus tests and borderline pairs), and render a tabbed HTML report. Use when evaluating skill quality, comparing skill suites, diagnosing vague concepts, or mapping skill coupling.
---

# PCF skill rater

Audit one skill, one multi-skill suite, or a comparison of multiple targets across coupling structure, conceptual weight, and concept grounding, then present the findings in a clean tabbed HTML report.

## Scope

Audit each target's runtime Markdown files, meaning `SKILL.md` and every runtime Markdown reference, playbook, or mode file linked from `SKILL.md` or its references inside the target folder. When a caller supplies an explicit file list, audit those files only and do not expand links outside the list. Exclude leading YAML frontmatter from character counts, and exclude helper source code, repository documentation like `README.md` or `CHANGELOG.md`, eval suites, and sample outputs. Links to files in another skill, or to same-skill files outside an explicit file list, count as external dependencies.

## Workflow

Run the passes in order, loading only the reference files needed for the target:

1. **Pass 1: Conceptual versus procedural weight.** Read [references/pcf-rating.md](references/pcf-rating.md). Classify every in-scope span into `P`, `C`, or `F`, compute `C / (C + P)` programmatically, and retain the `C` spans for Pass 2.
2. **Pass 2: Concept grounding.** Read [references/concept-grounding.md](references/concept-grounding.md). Audit only the `C` spans from Pass 1, score each concept on checkable litmus tests and explicit borderline pairs, and write concrete proposals for ungrounded or fuzzy concepts.
3. **Pass 3: Coupling structure.** Whenever a target contains multiple skills, or a single skill dispatching multiple independent mode or command modules behind one `SKILL.md`, read [references/coupling-structure.md](references/coupling-structure.md). Extract hard dependencies, dispatch edges, and suite-private shared artifacts, then compute `ArtMax ECS` and `Cycle %` in Python. Skip Pass 3 for standalone single-skill targets with no mode dispatching.
4. **Report and visuals.** Read [references/report-visuals.md](references/report-visuals.md) to build the self-contained HTML report from the outputs of the completed passes. Use Markdown tables instead only when the caller explicitly asks for text-only output.

## Color and presentation rules

- Reserve blue strictly for skills, files, or metrics at 50% `C` or higher (`C / (C + P) >= 0.5`). Keep everything below 50% `C` in neutral muted ink.
- Keep **1. Structure** and **2. Conceptual weight & grounding** as separate sections on every page, with a 1-to-2-sentence observation note at the top of each section.
- When auditing 2 or more targets, place the **Comparison** tab first, followed by one tab per target. When auditing 1 target, omit the Comparison tab and show the target page directly.
