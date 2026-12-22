# Pass 2: Concept grounding

Audit only the spans classified as `C` in Pass 1. Do not extract concepts from `P` or `F` spans.

## Definitions

- **Concept.** A named term, category, property, or diagnosis appearing in `C` spans that describes what something is in the domain, product, artifact, or craft. Count a concept when `C` spans either give it an explicit definition in styled or plain prose, or mark it as a term in a heading, bold text, or backticks and expect the agent to classify with it. Count a closed set of domain or craft classification values as one concept rather than counting each value separately; decision verdicts whose values name next session actions belong in `P` during Pass 1 and are not audited here. If a `C` span relies on a domain or craft term defined outside the audited files, list it separately as an external dependency rather than marking it ungrounded.
  - Near-miss pair: a named failure mode such as "Importance without mechanism" defined in `C` is a concept, whereas an action verdict set such as `keep / revise / ask-author / cut` names next workflow actions and stays out of Pass 2.
- **Litmus test.** A rule, operation, or observable condition in `C` spans that decides whether a case belongs to the concept, stated in terms defined in the skill or plainly observable in the artifact being worked on. Score `no` if no concrete rule settles the boundary and the deciding call still relies on an undefined subjective word such as "earned", "important", "natural", or "could defend", if the text only restates the concept with synonyms, if it delegates the call to the user, or if a closed set only defines rules for some of its values. If a concrete rule settles the boundary while another clause leans on a subjective word, score `yes` and still note that vague word under undefined deciding words.
  - Near-miss pair: "Strip the emphasis word; if no actor, mechanism, or result remains, the claim is inflated" passes as a litmus test, whereas "Keep lines the author could comfortably defend" fails because "comfortably defend" is undefined.
- **Borderline pair.** Two close, realistic look-alike cases in `C` spans explicitly contrasted on opposite sides of the concept's boundary, where the skill itself settles which side each case falls on, putting one inside the concept and the near-miss outside. A single positive example, a list of only passing examples, two caricatures far from the seam, or two rows sitting inside a sample format table without an explicit contrast explanation do not count. One borderline pair sitting on the seam between two listed concepts may credit both concepts.
  - Near-miss pair: contrasting "a web UI and a mobile app for the same operator are one boundary" against "a customer web app and an internal operator CLI are two boundaries because the consumers differ" passes as a borderline pair, whereas listing two passing examples with no near-miss fails.

Litmus tests and borderline pairs are scored independently. Neither includes the other.

## How to run

1. Read the `C` spans collected in Pass 1 for each skill.
2. List every concept in `C` spans that meets the definition above.
3. For each concept, record three items strictly from the `C` spans:
   - **Litmus test (`yes` or `no`).** Quote the exact checkable rule or operation, or mark `no`.
   - **Borderline pair (`yes` or `no`).** Quote both sides of the explicit near-miss contrast, or mark `no`.
   - **Undefined deciding words.** Note any vague evaluative words the rule still relies on, even on passing rules.
4. Compute exact counts programmatically in Python so every summary total matches the concept checklist.

## Output

1. **Pass 2 summary table.** Show per-skill and suite totals across all `C` concepts with columns `Concepts`, `Litmus test`, `Borderline pair`, `At least one`, `Both`, and `Neither`. Report counts and percentages; when a skill has fewer than 5 concepts, report raw counts only and skip percentages.
2. **Concept checklist.** One row per concept showing Concept, Litmus test with short quote, Borderline pair with short quote, and any undefined deciding words.
3. **Grounding proposals.** For every concept marked `Neither`, and for any concept whose rule still leans on an undefined deciding word, propose one concrete litmus test and one realistic near-miss pair the author could add.
