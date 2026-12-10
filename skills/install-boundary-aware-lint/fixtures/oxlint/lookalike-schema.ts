// `Schema` from any module but Effect's is not Effect Schema.
import { Schema } from "./schema.ts";
export const readRun = (raw: unknown) => Schema.decodeUnknownSync(raw)(raw); // expect: require-declared-boundary
