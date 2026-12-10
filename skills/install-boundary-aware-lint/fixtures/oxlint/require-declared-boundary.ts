import { Effect, Schema } from "effect";
import * as EffectSchema from "effect/Schema";
import { decodeUnknownSync } from "effect/Schema";
const Run = Schema.Struct({ id: Schema.String });
const decodeRun = Schema.decodeUnknownEffect(Run);
// An open parameter read only as a decode's raw input: the function is the trust boundary.
export const readRun = (raw: unknown) => decodeRun(raw);
export const readStored = (row: unknown) => Schema.decodeUnknownSync(Run)(row);
export const readAliased = (raw: unknown) => EffectSchema.decodeUnknownSync(Run)(raw);
export const readNamed = (raw: unknown) => decodeUnknownSync(Run)(raw);
export const readInEffect = Effect.fn(function* (raw: unknown) {
  return yield* decodeRun(raw);
});
export const readLabelled = (raw: unknown) => ({ raw: decodeRun(raw) });
// Precisely typed internal code needs no decode.
export class Runs {
  confirmRun(input: { readonly runId: string }): Effect.Effect<boolean> {
    return Effect.succeed(input.runId.length > 0);
  }
}
// Raw data read outside a decode fails.
export const readText = (raw: unknown) => String(raw); // expect: require-declared-boundary
export const readBoth = (raw: unknown) => ({ run: Schema.decodeUnknownSync(Run)(raw), raw }); // expect: require-declared-boundary
// A nested function that reads the raw value is a read outside the decode too.
export const readThenKeep = (raw: unknown) => { // expect: require-declared-boundary
  const run = decodeRun(raw);
  return () => [run, String(raw)];
};
// A type guard certifies the raw value instead of decoding it.
export const readGuarded = (raw: unknown) => (Schema.is(Run)(raw) ? raw.id : null); // expect: require-declared-boundary
