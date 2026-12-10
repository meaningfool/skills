# Writing trust-boundary decodes

A declaration is a trust-boundary decode: an Effect Schema `decodeUnknown*`
call that turns raw runtime data into an owned application value. The
boundary-aware rules recognize Effect Schema only through imports from
`effect` or `effect/Schema`.

## Place the trust transition

Decode raw data once, at its actual ingress: HTTP payloads, provider data,
configuration, stored state, and queued or scheduled payloads. Return the owned
value, and have downstream code use it.

Resolve an undeclared-boundary finding by improving an internal type, by moving
validation to the real ingress, or by decoding the parameter there:

```ts
import { Schema } from "effect";

const Request = Schema.Struct({ requestId: Schema.String });
type Request = typeof Request.Type;

export const decodeRequest = (raw: unknown): Request =>
  Schema.decodeUnknownSync(Request)(raw);
```

A function whose open parameter is read only as a decode's raw input is the
trust boundary. Any other read of that parameter fails lint, including a read
in a nested function and a `Schema.is(...)` guard, which certifies the raw
value instead of decoding it.

Leave precisely typed communication between owned components without a decode.
A decode is not a substitute for improving an internal contract.

## Classify the transition

- Stable application-controlled HTTP, service, configuration, and current
  persistence contracts decode strictly, with one constraining schema.
- Independently evolving provider data, explicitly supported external versions,
  and time-bounded legacy migrations may decode tolerantly, with a
  `Schema.Union` of their variants. Every variant is a constraining schema, so
  anything else fails.
- Reusable nested schemas and current-contract predicates remain schemas or
  typed predicates.
- Sanitizers remain typed transformations or sinks unless they perform a real
  transition into a narrower owned value.

```ts
// Provider v1 and v2 events are both still delivered.
const ProviderEvent = Schema.Union([ProviderEventV1, ProviderEventV2]);

export const decodeProviderEvent = (raw: unknown): ProviderEvent =>
  Schema.decodeUnknownSync(ProviderEvent)(raw);
```

Use a tolerant decode only when you can name its compatibility need. Keep that
justification beside the declaration and keep every variant finite and
intentional.

## Constrain the schema

Match the schema to the consumer's fields, types, and accepted variants.
`Schema.Unknown`, `Schema.Any`, `Schema.ObjectKeyword`, `Schema.Json`, an empty
`Schema.Struct({})`, or a record, array, or nullable of one, does not establish
an owned value.

`Schema.Json` alone establishes JSON compatibility, not a consumer contract. A
health decoder whose consumer reads `service` must reject `{ service: 42 }`.
`Schema.Struct({ service: Schema.String })` establishes that contract; use
`Schema.fromJsonString(...)` to decode it from a JSON string.

For generic JSON observation in a test or sink, use the JSON schema directly
and keep the assertions that test the real system. If a helper promises a
typed application value instead, validate that concrete contract at its
ingress.

## Keep the decoded value owned

Return the decoded type, or `Effect`, `Exit`, `Option`, `Promise` or `Result`
of it. Do not widen it to `any`, `unknown` or an unrestricted record, and do
not assert it to one. A type assertion after a decode does not substitute for
validation.

## Write `Schema.declare` guards that check

A `Schema.declare` guard must check the value. A guard that returns a constant
boolean certifies raw data as owned without decoding it:

```ts
// Accepted: the guard checks the value.
export const Url = Schema.declare((value): value is URL => value instanceof URL);

// Rejected: the guard certifies anything.
export const Run = Schema.declare((value): value is Run => true);
```

For a predicate, use the schema directly. Otherwise decode the owned value at
the actual ingress.

## What lint enforces

- `require-declared-boundary`: an open parameter is read only as a decode's
  raw input.
- `require-constraining-schema`: a decoded schema narrows its input.
- `require-bounded-tolerant-boundary`: a decoded `Union` lists only
  constraining variants.
- `no-raw-boundary-data-escape`: the decoded value does not leave as an open
  value or through an assertion.
- `no-constant-declare-guard`: a `Schema.declare` guard does not return a
  constant boolean.

Treat lint as a guard against recognizable patterns, not proof of semantic
correctness. A clean run does not prove that a schema matches its consumer,
especially across imported or custom schemas.

## Verify the contract

- Exercise the real production decoder with representative valid values and
  with valid JSON that violates the consumer contract: missing required fields,
  wrong field types, and malformed nested values. Rejecting non-JSON values
  alone is insufficient.
- Prove these tests fail if concrete validation is replaced with JSON-only
  parsing. Import the real decoder rather than reconstructing it.
- Exercise every tolerant variant and an input that matches none of them.
- For object contracts, prove that unknown or inherited fields cannot escape
  when the owned contract excludes them, and that inherited required fields
  cannot make an otherwise invalid input pass.

Trace field reads through affected callers before changing or removing a
declaration. Remove one only after proving that no application contract is
bypassed.

## Report the review

For every added, changed, or removed declaration, record its raw source and
owner, its actual ingress, its strict or tolerant classification and reason,
its owned output and the fields its consumers rely on, and the evidence. Include
the consumer trace for removed declarations. A review is complete only when
every declaration has one actual ingress, one owned output, consumer-contract
rejection tests, and no open strict-versus-tolerant decision.
