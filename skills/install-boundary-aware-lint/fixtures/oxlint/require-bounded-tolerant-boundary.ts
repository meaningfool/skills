import { Schema } from "effect";
const Run = Schema.Struct({ id: Schema.String });
const LegacyRun = Schema.Struct({ runId: Schema.String });
// Independently evolving provider data: explicit variants, and a failure otherwise.
export const readProvider = (raw: unknown) => Schema.decodeUnknownSync(Schema.Union([Run, LegacyRun]))(raw);
// A variant that accepts anything lets raw data through undecoded instead of failing.
export const readLoose = (raw: unknown) => Schema.decodeUnknownSync(Schema.Union([Run, Schema.Unknown]))(raw); // expect: require-bounded-tolerant-boundary
// A decode reports the open variant of the union it reads, where that variant is declared.
const Unbounded = Schema.Union([Run, Schema.Any]); // expect: require-bounded-tolerant-boundary
export const readUnbounded = (raw: unknown) => Schema.decodeUnknownSync(Unbounded)(raw);
