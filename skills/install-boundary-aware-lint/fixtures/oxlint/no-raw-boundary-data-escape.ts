import { Effect, Schema } from "effect";
const Run = Schema.Struct({ id: Schema.String });
type Run = typeof Run.Type;
export const readRun = (raw: unknown): Run => Schema.decodeUnknownSync(Run)(raw);
export const readLater = (raw: unknown): Effect.Effect<Run, Schema.SchemaError> => Schema.decodeUnknownEffect(Run)(raw);
// The decoded value escapes as an open one.
export const readOpen = (raw: unknown): unknown => Schema.decodeUnknownSync(Run)(raw); // expect: no-raw-boundary-data-escape
export const readOpenLater = (raw: unknown): Effect.Effect<Record<string, unknown>, Schema.SchemaError> => Schema.decodeUnknownEffect(Run)(raw); // expect: no-raw-boundary-data-escape
export const readOpenInGen = (raw: unknown): Effect.Effect<unknown, Schema.SchemaError> => // expect: no-raw-boundary-data-escape
  Effect.gen(function* () {
    return yield* Schema.decodeUnknownEffect(Run)(raw);
  });
export const readLaundered = (raw: unknown) => Schema.decodeUnknownSync(Run)(raw) as unknown; // expect: no-raw-boundary-data-escape
export const fetchRun = async (response: Response) => Schema.decodeUnknownSync(Run)(await response.json()) as Record<string, unknown>; // expect: no-raw-boundary-data-escape
