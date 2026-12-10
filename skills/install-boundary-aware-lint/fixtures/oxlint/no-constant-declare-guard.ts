import { Schema } from "effect";
import * as EffectSchema from "effect/Schema";
import { declare as declareSchema } from "effect/Schema";
type Run = { readonly id: string };
// A guard that checks the value.
export const Url = Schema.declare((value): value is URL => value instanceof URL);
// A constant guard certifies raw data as owned without decoding it, however declare is named.
export const Run = Schema.declare((value): value is Run => true); // expect: no-constant-declare-guard
export const Stored = EffectSchema.declare(() => false); // expect: no-constant-declare-guard
export const Renamed = declareSchema(function () { return true; }); // expect: no-constant-declare-guard
// A declare that is not Effect Schema's.
const Lookalike = { declare: (guard: () => boolean) => guard };
export const Anything = Lookalike.declare(() => true);
