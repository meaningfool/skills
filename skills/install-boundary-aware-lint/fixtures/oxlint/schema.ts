// Another schema language, which names its export `Schema` too.
export const Schema = {
  decodeUnknownSync: (schema: string) => (input: string) => `${schema}:${input}`,
};
