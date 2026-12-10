import { Schema } from "effect";
const Run = Schema.Struct({ id: Schema.String });
const Runs = Schema.Record(Schema.String, Run);
export const readRun = (raw: unknown) => Schema.decodeUnknownSync(Run)(raw);
export const readRuns = (raw: unknown) => Schema.decodeUnknownSync(Runs)(raw);
export const readStored = (raw: unknown) => Schema.decodeUnknownSync(Schema.fromJsonString(Run))(raw);
// A schema that accepts anything lets raw data escape as if it were decoded.
export const readAny = (raw: unknown) => Schema.decodeUnknownSync(Schema.Unknown)(raw); // expect: require-constraining-schema
const Loose = Schema.Record(Schema.String, Schema.Unknown);
export const readLoose = (raw: unknown) => Schema.decodeUnknownSync(Loose)(raw); // expect: require-constraining-schema
export const readEmpty = (raw: unknown) => Schema.decodeUnknownSync(Schema.Struct({}))(raw); // expect: require-constraining-schema
export const readJson = (raw: unknown) => Schema.decodeUnknownSync(Schema.Array(Schema.Json))(raw); // expect: require-constraining-schema
