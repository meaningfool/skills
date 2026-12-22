---
name: pcf-skill-rater
description: Rate an agent skill or skill suite by conceptual weight (C), procedural weight (P), and format weight (F), then audit how well the conceptual terms are grounded with checkable litmus tests and borderline contrast pairs. Use when auditing a skill's structure, checking conceptual versus procedural balance, or diagnosing vague concepts.
---

# PCF skill rater

Measure how much of an agent skill defines concepts versus procedure versus artifact format in Pass 1, then check whether the concepts found in `C` are grounded by decidable litmus tests and borderline pairs in Pass 2.

## Scope

Audit one complete skill at a time, including `SKILL.md` and every runtime Markdown reference inside that skill's folder linked from `SKILL.md` or its references. When a caller supplies an explicit file list, audit those files only and do not expand links outside the list. Exclude leading YAML frontmatter, repository documentation like `README.md` or `CHANGELOG.md`, eval suites, sample outputs, and source code. Links to files in another skill, or to same-skill files outside an explicit file list, count as external dependencies. When auditing a multi-skill suite, report per-file, per-skill, and suite totals.

## Pass 1: P / C / F classification

Classify every in-scope span into one of three buckets, counted in UTF-8 body characters:

- **Conceptual (`C`).** Defines what something is, how concepts relate, taxonomies, distinctions such as X versus Y, named failure modes or smells, and judgment tests that require reasoning rather than mechanical checks.
- **Procedural (`P`).** Tells the agent how to run the session: steps, ordering, gates, routing, decision verdicts whose values name the next session action, tool or subagent calls, tool and CLI documentation such as flags, exit codes, and tool-output legends, and where to save or record results. Includes coaching rationales explaining why to follow a workflow habit, linter-checkable rules such as counts, length limits, paths, or naming conventions, scripted user-facing dialogue, and instructions that use a concept rather than define it.
- **Format (`F`).** Literal artifact shape to reproduce or fill in: fill-in template files, directory trees, data schemas, fenced skeletons with placeholder slots such as `[...]`, `{...}`, or `<...>`, and literal notation blocks.

Apply these boundary rules in priority order, checking `F` first, then `P`, then `C`:

- **Fill-in templates vs. control flow.** A fill-in artifact skeleton stays `F` even if a line inside it embeds a directive or references another skill. A fenced block goes to `P` only when its primary job is workflow control flow, such as a state diagram or step pipeline.
- **Fixed artifact schema vs. content guidance.** A list that specifies exact field names, labels, or layout for an output artifact is `F`. A list that tells the agent which topics or points to cover without fixing field names or layout is `P`.
- **Judgment questions vs. compliance checklists.** Questions that test domain quality or craft judgment are `C`. Checklists that verify process completion or rule adherence are `P`.
- **Tie-breaker.** When a single clause splits evenly between `P` and `C`, assign `P`.
- **Worked examples.** Concrete worked examples with no placeholder slots inherit the bucket of the rule or concept they illustrate.
- **Headings.** Headings inherit the label of the block immediately below them.

How to run Pass 1:

1. Strip leading YAML frontmatter and outer whitespace from each in-scope file.
2. Classify every span at the level of an independent clause, list item, table row, or fenced block. Classify standalone fill-in template files whole as `F`.
3. Sum exact UTF-8 character lengths per bucket programmatically so `P + C + F == Total` with no manual arithmetic.

## Pass 2: Concept grounding

Audit only the spans classified as `C` in Pass 1. Do not extract concepts from `P` or `F` spans.

- **Concept.** A named term, category, property, or diagnosis appearing in `C` spans that describes what something is in the domain, product, artifact, or craft. Count a concept when `C` spans either give it an explicit definition in styled or plain prose, or mark it as a term in a heading, bold text, or backticks and expect the agent to classify with it. Count a closed set of domain or craft classification values as one concept rather than counting each value separately; decision verdicts whose values name next session actions belong in `P` during Pass 1 and are not audited here. If a `C` span relies on a domain or craft term defined outside the audited files, list it separately as an external dependency rather than marking it ungrounded.
- **Litmus test.** A rule, operation, or observable condition in `C` spans that decides whether a case belongs to the concept, stated in terms defined in the skill or plainly observable in the artifact being worked on. Score `no` if no concrete rule settles the boundary and the deciding call still relies on an undefined subjective word such as "earned", "important", "natural", or "could defend", if the text only restates the concept with synonyms, if it delegates the call to the user, or if a closed set only defines rules for some of its values. If a concrete rule settles the boundary while another clause leans on a subjective word, score `yes` and still note that vague word under undefined deciding words.
- **Borderline pair.** Two close, realistic look-alike cases in `C` spans explicitly contrasted on opposite sides of the concept's boundary, where the skill itself settles which side each case falls on, putting one inside the concept and the near-miss outside. A single positive example, a list of only passing examples, two caricatures far from the seam, or two rows sitting inside a sample format table without an explicit contrast explanation do not count. One borderline pair sitting on the seam between two listed concepts may credit both concepts.

Litmus tests and borderline pairs are scored independently. Neither includes the other.

How to run Pass 2:

1. Read the `C` spans collected in Pass 1 for each skill.
2. List every concept in `C` spans that meets the definition above.
3. For each concept, record three items strictly from the `C` spans:
   - **Litmus test (`yes` or `no`).** Quote the exact checkable rule or operation, or mark `no`.
   - **Borderline pair (`yes` or `no`).** Quote both sides of the explicit near-miss contrast, or mark `no`.
   - **Undefined deciding words.** Note any vague evaluative words the rule still relies on, even on passing rules.
4. Compute exact counts programmatically so every summary total matches the concept checklist.

## Output

1. **Pass 1 table.** Set `F` aside when reporting the conceptual share while keeping it visible in the table. Show per-file, per-skill, and suite totals with columns `Total`, `P`, `C`, `F`, and `C / (C + P)`. Flag any borderline spans that could shift a file's `C / (C + P)` by more than 3 percentage points. When asked to inspect a specific file, show the full body with each span tagged `P`, `C`, or `F` and its character count.
2. **Pass 2 summary table.** Show per-skill and suite totals across all `C` concepts with columns `Concepts`, `Litmus test`, `Borderline pair`, `At least one`, `Both`, and `Neither`. Report counts and percentages; when a skill has fewer than 5 concepts, report raw counts only and skip percentages.
3. **Concept checklist.** One row per concept showing Concept, Litmus test with short quote, Borderline pair with short quote, and any undefined deciding words.
4. **Grounding proposals.** For every concept marked `Neither`, and for any concept whose rule still leans on an undefined deciding word, propose one concrete litmus test and one realistic near-miss pair the author could add.
