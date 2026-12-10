// Lints every fixture in ./oxlint with the boundary-aware plugin and compares
// the findings, line by line, with the fixture's `// expect: <rule>` comments.
// A line without such a comment must pass every boundary-aware rule.
//
// Usage: node run-oxlint-fixtures.mjs [--oxlint <oxlint>] [--plugin <index.mjs>]
// OXLINT_BIN may name oxlint instead. The plugin defaults to this skill's copy.
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { basename, dirname, resolve } from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const fixtureDirectory = resolve(dirname(fileURLToPath(import.meta.url)), "oxlint");
const oxlintPath = argument("--oxlint") ?? process.env.OXLINT_BIN;
const pluginPath = resolve(
  argument("--plugin") ?? resolve(fixtureDirectory, "../../references/oxlint/index.mjs"),
);
const rules = [
  "require-declared-boundary",
  "require-constraining-schema",
  "require-bounded-tolerant-boundary",
  "no-raw-boundary-data-escape",
  "no-constant-declare-guard",
];

if (!oxlintPath || !existsSync(oxlintPath)) {
  console.error(
    "Set OXLINT_BIN to an installed oxlint executable or pass --oxlint /path/to/oxlint.",
  );
  process.exit(2);
}
if (!existsSync(pluginPath)) {
  console.error(`Boundary-aware plugin not found: ${pluginPath}`);
  process.exit(2);
}

const temporaryDirectory = mkdtempSync(resolve(tmpdir(), "boundary-oxlint-fixtures-"));
const configPath = resolve(temporaryDirectory, ".oxlintrc.json");
writeFileSync(
  configPath,
  `${JSON.stringify({
    plugins: [],
    jsPlugins: [pluginPath],
    rules: Object.fromEntries(rules.map((rule) => [`boundary-aware/${rule}`, "error"])),
  })}\n`,
);

try {
  const result = spawnSync(
    oxlintPath,
    ["--config", configPath, "--format=unix", fixtureDirectory],
    { encoding: "utf8" },
  );
  const output = `${result.stdout}\n${result.stderr}`;
  const actual = new Map();
  for (const line of output.split("\n")) {
    const match = /^(\S+):(\d+):\d+: .* \[Error\/boundary-aware\((.+)\)\]$/u.exec(line);
    if (match === null) continue;
    const [, path, row, rule] = match;
    const file = basename(path);
    actual.set(file, [...(actual.get(file) ?? []), `${row} ${rule}`]);
  }

  const fixtures = readdirSync(fixtureDirectory).filter((file) => file.endsWith(".ts"));
  const failures = [];
  for (const file of fixtures) {
    const expected = expectations(resolve(fixtureDirectory, file));
    const found = actual.get(file) ?? [];
    if (JSON.stringify(found.toSorted()) !== JSON.stringify(expected.toSorted())) {
      failures.push(`${file}: expected [${expected.join(", ")}], got [${found.join(", ")}]`);
    }
  }
  for (const file of actual.keys()) {
    if (!fixtures.includes(file)) failures.push(`${file}: unexpected findings`);
  }
  const covered = new Set(
    fixtures.flatMap((file) =>
      expectations(resolve(fixtureDirectory, file)).map((entry) => entry.split(" ")[1]),
    ),
  );
  for (const rule of rules) {
    if (!covered.has(rule)) failures.push(`no fixture expects ${rule}`);
  }

  if (failures.length > 0) {
    console.error(output);
    throw new Error(`Boundary-aware Oxlint fixtures failed:\n${failures.join("\n")}`);
  }
  console.log(`Boundary-aware Oxlint fixtures passed for ${pluginPath}.`);
} finally {
  rmSync(temporaryDirectory, { recursive: true, force: true });
}

function expectations(path) {
  return readFileSync(path, "utf8")
    .split("\n")
    .flatMap((line, index) => {
      const match = /\/\/ expect: ([a-z-]+(?:, [a-z-]+)*)\s*$/u.exec(line);
      return match === null ? [] : match[1].split(", ").map((rule) => `${index + 1} ${rule}`);
    });
}

function argument(name) {
  const index = process.argv.indexOf(name);
  return index === -1 ? undefined : process.argv[index + 1];
}
