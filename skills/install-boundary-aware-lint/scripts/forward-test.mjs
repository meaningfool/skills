#!/usr/bin/env node
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import {
  chmodSync,
  cpSync,
  existsSync,
  lstatSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { managedAssetIgnorePatterns } from "./managed-asset-contract.mjs";
import { installBoundaryAssets } from "./install.mjs";

const scriptDirectory = dirname(fileURLToPath(import.meta.url));
const skillRoot = resolve(scriptDirectory, "..");
const repositoryRoot = resolve(scriptDirectory, "../../..");
const companionSkill = readFileSync(join(skillRoot, "SKILL.md"), "utf8");
const boundaryRules = [
  "boundary-aware/require-declared-boundary",
  "boundary-aware/require-constraining-schema",
  "boundary-aware/require-bounded-tolerant-boundary",
  "boundary-aware/no-raw-boundary-data-escape",
];
const installedIgnores = managedAssetIgnorePatterns;
const managers = [
  { name: "npm", version: "10.13.1", lockfile: "package-lock.json" },
  { name: "pnpm", version: "10.13.1", lockfile: "pnpm-lock.yaml" },
  { name: "yarn", version: "4.9.1", lockfile: "yarn.lock" },
  { name: "bun", version: "1.2.19", lockfile: "bun.lock" },
];
const configStyles = [
  { name: "json", file: ".oxlintrc.json", kind: "json" },
  { name: "jsonc", file: ".oxlintrc.jsonc", kind: "jsonc" },
  { name: "module", file: "oxlint.config.mjs", kind: "module" },
  { name: "typescript", file: "oxlint.config.ts", kind: "typescript" },
  { name: "vite-plus", file: "vite.config.ts", kind: "vite-plus" },
];
const stateNames = [
  "fresh",
  "read-only-agents",
  "current",
  "outdated-managed",
  "conflicting-modified-boundary",
  "conflicting-unmanaged-boundary",
];
const packageManagerVersion = new Map(managers.map((manager) => [manager.name, manager.version]));
let importNonce = 0;

assert.match(
  companionSkill,
  /without\s+asking\s+the\s+user\s+to\s+choose\s+policy,\s+paths,\s+severities,\s+package\s+managers,\s+or\s+replacement\s+strategies/i,
);
assert.match(companionSkill, /supported managers are npm, pnpm, Yarn, and Bun/i);

const root = mkdtempSync(join(tmpdir(), "boundary-aware-forward-test-"));
const failures = [];
const results = [];

try {
  const versions = readCurrentDependencyVersions();
  const fixtureEvidence = runSharedFixtureChecks(root, versions);
  const brownfieldEvidence = await runBrownfieldCriticalPath(root, versions);

  for (const manager of managers) {
    for (const config of configStyles) {
      const combination = `${manager.name}/${config.name}`;
      const freshTarget = createTarget(root, manager, config, "fresh", versions);
      const fresh = await invokeCompanionSkill(freshTarget, versions);
      assert.equal(fresh.inspection.packageManager, manager.name, combination);
      assert.equal(fresh.inspection.configStyle, config.name, combination);
      assert.equal(fresh.boundary.changed, true, combination);
      assertNoExternalInstall(freshTarget, combination);
      assertChecks(fresh, combination);
      const installedOxlint = runInstalledOxlintFixtures(freshTarget, fixtureEvidence.oxlintBinary);
      results.push({
        combination,
        state: "fresh",
        evidence: { ...fresh, fixtureEvidence: { ...fixtureEvidence, installedOxlint } },
      });

      const readOnlyAgentsTarget = createTarget(root, manager, config, "read-only-agents", versions);
      const agentsDirectory = join(readOnlyAgentsTarget, ".agents");
      mkdirSync(agentsDirectory, { recursive: true });
      chmodSync(agentsDirectory, 0o555);
      const readOnlyAgentsBefore = snapshot(agentsDirectory);
      const readOnlyAgents = await invokeCompanionSkill(readOnlyAgentsTarget, versions);
      assert.equal(readOnlyAgents.boundary.changed, true, combination);
      assert.equal(statMode(agentsDirectory), 0o555, combination);
      assert.deepEqual(snapshot(agentsDirectory), readOnlyAgentsBefore, combination);
      assertNoExternalInstall(readOnlyAgentsTarget, combination);
      assertChecks(readOnlyAgents, combination);
      const readOnlyAgentsRerun = await invokeCompanionSkill(readOnlyAgentsTarget, versions);
      assert.equal(readOnlyAgentsRerun.boundary.changed, false, combination);
      assert.equal(statMode(agentsDirectory), 0o555, combination);
      assert.deepEqual(snapshot(agentsDirectory), readOnlyAgentsBefore, combination);
      results.push({ combination, state: "read-only-agents", evidence: { ...readOnlyAgents, fixtureEvidence } });

      const currentTarget = cloneTarget(root, freshTarget, manager, config, "current");
      const currentBefore = snapshot(currentTarget);
      const current = await invokeCompanionSkill(currentTarget, versions);
      assert.equal(current.boundary.changed, false, combination);
      assert.deepEqual(snapshot(currentTarget), currentBefore, combination);
      assertNoExternalInstall(currentTarget, combination);
      assertChecks(current, combination);
      results.push({ combination, state: "current", evidence: { ...current, fixtureEvidence } });

      const outdatedTarget = cloneTarget(root, freshTarget, manager, config, "outdated-managed");
      makeManagedInstallationsOutdated(outdatedTarget);
      const outdated = await invokeCompanionSkill(outdatedTarget, versions);
      assert.equal(outdated.boundary.changed, true, combination);
      assertNoExternalInstall(outdatedTarget, combination);
      assertChecks(outdated, combination);
      const outdatedAfter = snapshot(outdatedTarget);
      const outdatedRerun = await invokeCompanionSkill(outdatedTarget, versions);
      assert.equal(outdatedRerun.boundary.changed, false, combination);
      assert.deepEqual(snapshot(outdatedTarget), outdatedAfter, combination);
      assertNoExternalInstall(outdatedTarget, combination);
      results.push({
        combination,
        state: "outdated-managed",
        evidence: { first: { ...outdated, fixtureEvidence }, rerun: outdatedRerun },
      });

      const modifiedBoundaryTarget = cloneTarget(
        root,
        freshTarget,
        manager,
        config,
        "conflicting-modified-boundary",
      );
      const modifiedBoundaryPath = join(modifiedBoundaryTarget, "tools/oxlint/boundary-aware/index.mjs");
      writeText(modifiedBoundaryPath, "// modified by the target\n");
      await expectConflict(
        modifiedBoundaryTarget,
        "conflicting-modified-boundary",
        new RegExp(escapeRegExp(modifiedBoundaryPath)),
        failures,
      );

      const boundaryConflictTarget = cloneTarget(
        root,
        freshTarget,
        manager,
        config,
        "conflicting-unmanaged-boundary",
      );
      rmSync(
        join(boundaryConflictTarget, "tools/oxlint/boundary-aware/.boundary-aware.json"),
      );
      await expectConflict(
        boundaryConflictTarget,
        "conflicting-unmanaged-boundary",
        /invalid boundary-aware provenance|unmanaged boundary-aware installation|different managed installation/,
        failures,
      );
    }
  }

  assert.equal(results.length, managers.length * configStyles.length * 4);
  assert.equal(failures.length, 0, JSON.stringify(failures, null, 2));
  console.log(
    `Forward-test matrix passed: ${managers.length} package managers x ${configStyles.length} Oxlint styles x ${stateNames.length} installation states.`,
  );
  console.log(`Successful reruns were byte-for-byte stable in ${results.length} state checks.`);
  console.log(`Shared fixture evidence: ${fixtureEvidence.runtime}`);
  console.log(`Oxlint fixture evidence: ${fixtureEvidence.sourceOxlint}`);
  console.log(`Brownfield fixture evidence: ${brownfieldEvidence}`);
  console.log(`Oxlint evidence: oxlint@${versions.oxlint}, @oxlint/plugins@${versions.plugins}`);
} finally {
  if (process.env.KEEP_FORWARD_TEST_ARTIFACTS === "1") {
    console.log(`Kept disposable forward-test repositories at ${root}.`);
  } else {
    rmSync(root, { recursive: true, force: true });
    console.log("Removed disposable forward-test repositories after diagnosis.");
  }
}

function createTarget(root, manager, config, state, versions) {
  const target = join(root, `${manager.name}-${config.name}-${state}`);
  mkdirSync(target, { recursive: true });
  writeText(join(target, "package.json"), `${JSON.stringify({
    name: `forward-${manager.name}-${config.name}`,
    private: true,
    type: "module",
    packageManager: `${manager.name}@${packageManagerVersion.get(manager.name)}`,
    scripts: {
      lint: "node .forward/checks.mjs lint",
      typecheck: "node .forward/checks.mjs typecheck",
      "format:check": "node .forward/checks.mjs format:check",
    },
    devDependencies: {
      "@oxlint/plugins": versions.plugins,
      oxlint: versions.oxlint,
    },
  }, null, 2)}\n`);
  writeText(join(target, manager.lockfile), lockfileFor(manager));
  writeText(join(target, "AGENTS.md"), "Keep this disposable fixture self-contained.\n");
  writeText(join(target, "src/untouched.ts"), "export const untouched = true;\n");
  writeText(join(target, "notes.md"), "pre-existing unrelated work\n");
  writeInitialConfig(target, config);
  writeForwardChecks(target, config, manager);
  assertCommand(run("git", ["init", "--quiet"], target), "git init disposable target");
  return target;
}

function cloneTarget(root, source, manager, config, state) {
  const target = join(root, `${manager.name}-${config.name}-${state}`);
  cpSync(source, target, { recursive: true });
  return target;
}

function lockfileFor(manager) {
  if (manager.name === "npm") return '{"name":"forward-fixture","lockfileVersion":3}\n';
  if (manager.name === "pnpm") return "lockfileVersion: '9.0'\n";
  if (manager.name === "yarn") return "# This is a disposable Yarn fixture lockfile.\n";
  return "lockfileVersion: 1\n";
}

function writeInitialConfig(target, config) {
  const base = {
    ignorePatterns: ["existing/**"],
    jsPlugins: [{ name: "existing", specifier: "./tools/existing.mjs" }],
    settings: { existing: { enabled: true } },
    rules: { "existing/rule": "warn" },
  };
  if (config.kind === "vite-plus") {
    writeModuleConfig(target, config, {
      lint: base,
      fmt: { ignorePatterns: ["format-existing/**"] },
      unrelated: { preserved: true },
    });
    return;
  }
  writeConfig(target, config, base);
}

function writeForwardChecks(target, config, manager, mode = "enforcement") {
  const configFile = config.file.replaceAll("\\", "/");
  const contract = {
    configFile,
    needles: [
      ...installedIgnores,
      ...(mode === "enforcement" ? [
        ...boundaryRules,
        "boundary-aware",
        "./tools/oxlint/boundary-aware/index.mjs",
      ] : []),
    ],
    required: [
      "tools/oxlint/boundary-aware/index.mjs",
      "tools/boundary-contracts/boundary-contracts.mjs",
      "tools/boundary-contracts/boundary-contracts.d.mts",
      ...(mode === "brownfield" ? [".oxlint.boundary-aware.json"] : []),
    ],
    mode,
  };
  writeText(join(target, ".forward/contract.json"), `${JSON.stringify(contract, null, 2)}\n`);
  writeText(
    join(target, ".forward/checks.mjs"),
    `import assert from "node:assert/strict";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const mode = process.argv[2];
const root = process.cwd();
const contract = JSON.parse(readFileSync(join(root, ".forward/contract.json"), "utf8"));
const config = readFileSync(join(root, contract.configFile), "utf8");
const packageJson = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));

for (const needle of contract.needles) assert.equal(config.includes(needle), true, needle);
for (const required of contract.required) assert.equal(existsSync(join(root, required)), true, required);
assert.equal(existsSync(join(root, ".agents/external-skills")), false, ".agents/external-skills must not persist");
assert.equal(existsSync(join(root, ".agents/skills")), false, ".agents/skills must not persist");

if (mode === "typecheck") {
  assert.match(readFileSync(join(root, "tools/boundary-contracts/boundary-contracts.d.mts"), "utf8"), /Boundary/);
}
if (mode === "format:check") {
  for (const file of textFiles(root)) assert.equal(readFileSync(file, "utf8").endsWith("\\n"), true, file);
}
if (contract.mode === "brownfield") {
  assert.equal(typeof packageJson.scripts["boundary-aware:check"], "string");
  assert.match(readFileSync(join(root, ".oxlint.boundary-aware.json"), "utf8"), /boundary-aware/);
  assert.equal(existsSync(join(root, "reports")), false);
}
console.log(mode + " passed");

function textFiles(directory) {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    if (entry.name === ".git" || entry.name === "node_modules") return [];
    const path = join(directory, entry.name);
    if (entry.isDirectory()) return textFiles(path);
    if (!entry.isFile() || path.includes("/.forward/bin/")) return [];
    return [path];
  });
}
`,
  );
  if (manager.name === "yarn") writeYarnShim(target);
}

function writeYarnShim(target) {
  const shim = join(target, ".forward/bin/yarn");
  writeText(
    shim,
    `#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import { join } from "node:path";

const args = process.argv.slice(2);
const script = args[0] === "run" ? args[1] : args[0];
const result = spawnSync(process.execPath, [join(process.cwd(), ".forward/checks.mjs"), script], { stdio: "inherit" });
process.exit(result.status ?? 1);
`,
  );
  chmodSync(shim, 0o755);
}

async function invokeCompanionSkill(target, versions, mode = "enforcement") {
  const inspection = inspectTarget(target);
  const boundary = installBoundaryAssets({ cwd: target });
  await mergeOxlintConfiguration(target, inspection.config, mode);
  const checks = runChecks(target, inspection.packageManager, mode);
  await assertConfiguration(target, inspection.config, mode);
  return {
    inspection,
    mode,
    boundary,
    checks,
    provenance: collectProvenance(target),
    dependencyVersions: versions,
  };
}

function inspectTarget(target) {
  const manifest = JSON.parse(readFileSync(join(target, "package.json"), "utf8"));
  const declared = manifest.packageManager?.split("@")[0];
  const lockMatches = managers.filter((manager) => existsSync(join(target, manager.lockfile)));
  const manager = managers.find((candidate) => candidate.name === declared) ?? lockMatches[0];
  assert.ok(manager, `Could not infer a supported package manager in ${target}`);
  assert.equal(lockMatches.length, 1, `Expected one package-manager lockfile in ${target}`);
  assert.equal(lockMatches[0].name, manager.name, `packageManager and lockfile disagree in ${target}`);
  const status = run("git", ["status", "--short"], target);
  assertCommand(status, `git status --short in ${target}`);
  assert.match(status.stdout, /notes\.md/, `unrelated work disappeared in ${target}`);
  const config = configStyles.find((candidate) => existsSync(join(target, candidate.file)));
  assert.ok(config, `Could not infer an Oxlint configuration in ${target}`);
  return { packageManager: manager.name, configStyle: config.name, config };
}

async function mergeOxlintConfiguration(target, config, mode = "enforcement") {
  const existing = await readConfig(target, config);
  const pluginEntries = [
    { name: "boundary-aware", specifier: "./tools/oxlint/boundary-aware/index.mjs" },
  ];
  const additions = {
    ignorePatterns: installedIgnores,
    jsPlugins: pluginEntries,
    settings: {
      "boundary-contracts": {
        failureNames: ["failure"],
      },
    },
    rules: Object.fromEntries(boundaryRules.map((rule) => [rule, "error"])),
  };

  const merge = (base) => ({
    ...base,
    ignorePatterns: unique([...(base.ignorePatterns ?? []), ...additions.ignorePatterns]),
    jsPlugins: uniqueBySpecifier([...(base.jsPlugins ?? []), ...additions.jsPlugins]),
    settings: {
      ...(base.settings ?? {}),
      "boundary-contracts": {
        ...(base.settings?.["boundary-contracts"] ?? {}),
        ...additions.settings["boundary-contracts"],
      },
    },
    rules: { ...(base.rules ?? {}), ...additions.rules },
  });

  const mergeIgnores = (base) => ({
    ...base,
    ignorePatterns: unique([...(base.ignorePatterns ?? []), ...installedIgnores]),
  });

  if (config.kind === "vite-plus") {
    const next = {
      ...existing,
      lint: mode === "brownfield" ? mergeIgnores(existing.lint ?? {}) : merge(existing.lint ?? {}),
      fmt: {
        ...(existing.fmt ?? {}),
        ignorePatterns: unique([...(existing.fmt?.ignorePatterns ?? []), ...installedIgnores]),
      },
    };
    writeModuleConfig(target, config, next);
    if (mode === "brownfield") writeBrownfieldConfig(target, existing.lint ?? {}, merge);
    if (mode === "brownfield") addBrownfieldScript(target);
    return;
  }
  writeConfig(target, config, mode === "brownfield" ? mergeIgnores(existing) : merge(existing));
  if (mode === "brownfield") {
    writeBrownfieldConfig(target, existing, merge);
    addBrownfieldScript(target);
  }
}

function writeBrownfieldConfig(target, base, merge) {
  writeIfChanged(
    join(target, ".oxlint.boundary-aware.json"),
    `${JSON.stringify(merge(base), null, 2)}\n`,
  );
}

function addBrownfieldScript(target) {
  const packagePath = join(target, "package.json");
  const packageJson = JSON.parse(readFileSync(packagePath, "utf8"));
  const scripts = {
    ...(packageJson.scripts ?? {}),
    "boundary-aware:check": "oxlint --config .oxlint.boundary-aware.json .",
  };
  writeIfChanged(packagePath, `${JSON.stringify({ ...packageJson, scripts }, null, 2)}\n`);
}

async function readConfig(target, config) {
  const path = join(target, config.file);
  const source = readFileSync(path, "utf8");
  if (config.kind === "json") return JSON.parse(source);
  if (config.kind === "jsonc") return JSON.parse(stripJsonComments(source));
  if (config.kind === "typescript" || config.kind === "vite-plus") {
    return Function(`return (${source.replace(/^\s*\/\/.*\n/, "").replace(/^export default\s*/, "").replace(/;\s*$/, "")})`)();
  }
  const module = await import(pathToFileURL(path).href + `?forward=${importNonce++}`);
  return module.default;
}

function writeConfig(target, config, value) {
  if (config.kind === "json") {
    writeIfChanged(join(target, config.file), `${JSON.stringify(value, null, 2)}\n`);
    return;
  }
  if (config.kind === "jsonc") {
    writeIfChanged(join(target, config.file), `// Existing target comment\n${JSON.stringify(value, null, 2)}\n`);
    return;
  }
  writeModuleConfig(target, config, value);
}

function writeModuleConfig(target, config, value) {
  const exportValue = `// Existing target comment\nexport default ${JSON.stringify(value, null, 2)};\n`;
  writeIfChanged(join(target, config.file), exportValue);
}

function stripJsonComments(source) {
  return source
    .replace(/\/\*[^]*?\*\//g, "")
    .replace(/^\s*\/\/.*$/gm, "")
    .replace(/,\s*([}\]])/g, "$1");
}

function unique(values) {
  return [...new Set(values)];
}

function uniqueBySpecifier(values) {
  const seen = new Set();
  return values.filter((value) => {
    const key = `${value.name}:${value.specifier}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function runChecks(target, managerName) {
  const manager = managers.find((candidate) => candidate.name === managerName);
  assert.ok(manager);
  const commands = {
    npm: { command: "npm", args: (script) => ["run", "--silent", script] },
    pnpm: { command: "pnpm", args: (script) => ["run", script] },
    bun: { command: "bun", args: (script) => ["run", script] },
    yarn: { command: join(target, ".forward/bin/yarn"), args: (script) => [script] },
  };
  const runner = commands[manager.name];
  return ["lint", "typecheck", "format:check"].map((script) => {
    const result = run(runner.command, runner.args(script), target);
    assertCommand(result, `${manager.name} ${script}`);
    return {
      script,
      command: [runner.command, ...runner.args(script)].join(" "),
      status: result.status,
      output: `${result.stdout}\n${result.stderr}`.trim(),
    };
  });
}

async function assertConfiguration(target, config, mode = "enforcement") {
  const source = readFileSync(join(target, config.file), "utf8");
  const expectedNormalEntries = mode === "brownfield"
    ? installedIgnores
    : [...boundaryRules, ...installedIgnores];
  for (const needle of expectedNormalEntries) {
    assert.match(source, new RegExp(escapeRegExp(needle)), `${config.file}: ${needle}`);
  }
  if (mode === "brownfield") {
    assert.doesNotMatch(source, /boundary-aware\/require-declared-boundary/);
    const brownfield = readFileSync(join(target, ".oxlint.boundary-aware.json"), "utf8");
    for (const needle of [...boundaryRules, ...installedIgnores]) {
      assert.match(brownfield, new RegExp(escapeRegExp(needle)), `.oxlint.boundary-aware.json: ${needle}`);
    }
  }
  let lintIgnorePatterns = null;
  let formatIgnorePatterns = null;
  if (config.kind === "vite-plus") {
    const parsed = await readConfig(target, config);
    lintIgnorePatterns = parsed.lint.ignorePatterns;
    formatIgnorePatterns = parsed.fmt.ignorePatterns;
    assert.deepEqual(lintIgnorePatterns.slice(-installedIgnores.length), installedIgnores);
    assert.deepEqual(formatIgnorePatterns.slice(-installedIgnores.length), installedIgnores);
  }
  assert.equal(new Set(installedIgnores).size, installedIgnores.length);
  for (const pattern of installedIgnores) {
    if (config.kind === "vite-plus") {
      assert.equal(
        lintIgnorePatterns.filter((entry) => entry === pattern).length,
        1,
        `${config.file}: duplicate lint ignore ${pattern}`,
      );
      assert.equal(
        formatIgnorePatterns.filter((entry) => entry === pattern).length,
        1,
        `${config.file}: duplicate format ignore ${pattern}`,
      );
      continue;
    }
    assert.equal(
      source.indexOf(pattern),
      source.lastIndexOf(pattern),
      `${config.file}: duplicate ${pattern}`,
    );
  }
}

function collectProvenance(target) {
  const pluginPath = join(target, "tools/oxlint/boundary-aware/.boundary-aware.json");
  const runtimePath = join(target, "tools/boundary-contracts/.boundary-aware.json");
  return {
    boundaryPlugin: JSON.parse(readFileSync(pluginPath, "utf8")),
    boundaryRuntime: JSON.parse(readFileSync(runtimePath, "utf8")),
  };
}

function makeManagedInstallationsOutdated(target) {
  for (const component of [
    ["tools/oxlint/boundary-aware", "index.mjs"],
    ["tools/boundary-contracts", "boundary-contracts.mjs"],
  ]) {
    const componentRoot = join(target, component[0]);
    const provenancePath = join(componentRoot, ".boundary-aware.json");
    const provenance = JSON.parse(readFileSync(provenancePath, "utf8"));
    const oldContent = `// old managed ${component[1]}\n`;
    writeText(join(componentRoot, component[1]), oldContent);
    provenance.version = 0;
    provenance.files = provenance.files.map((file) =>
      file.path === component[1]
        ? { ...file, sha256: sha256(Buffer.from(oldContent)) }
        : file,
    );
    writeText(provenancePath, `${JSON.stringify(provenance, null, 2)}\n`);
  }
}

function assertNoExternalInstall(target, combination) {
  assert.equal(existsSync(join(target, ".agents/external-skills")), false, combination);
  assert.equal(existsSync(join(target, ".agents/skills")), false, combination);
}

async function expectConflict(target, state, pattern, failures) {
  try {
    await invokeCompanionSkill(target, { oxlint: "1.80.0", plugins: "1.80.0" });
    failures.push({ state, target, error: "Expected a conflict but the invocation succeeded." });
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    assert.match(message, pattern, state);
    const artifactPath = join(target, ".forward/failure-artifact.json");
    writeText(
      artifactPath,
      `${JSON.stringify({ state, message, files: snapshot(target) }, null, 2)}\n`,
    );
    const artifact = JSON.parse(readFileSync(artifactPath, "utf8"));
    console.log(`Diagnosed expected ${state}: ${artifact.message}`);
  }
}

async function runBrownfieldCriticalPath(root, versions) {
  const toolRoot = join(root, "brownfield-toolchain");
  mkdirSync(toolRoot, { recursive: true });
  const oxlint = join(toolRoot, "node_modules/.bin/oxlint");
  writeJson(join(toolRoot, "package.json"), {
    name: "brownfield-toolchain",
    private: true,
    type: "module",
  });
  assertCommand(
    run(
      "npm",
      [
        "install",
        "--prefix",
        toolRoot,
        "--no-save",
        "--package-lock=false",
        "oxlint@" + versions.oxlint,
        "@oxlint/plugins@" + versions.plugins,
      ],
      repositoryRoot,
    ),
    "install brownfield fixture toolchain",
  );

  const target = join(toolRoot, "brownfield");
  mkdirSync(target, { recursive: true });
  writeJson(join(target, "package.json"), {
    name: "brownfield-critical-path",
    private: true,
    type: "module",
    packageManager: "npm@10.13.1",
    scripts: {
      lint: "node existing/checks.mjs lint",
      typecheck: "node existing/checks.mjs typecheck",
      "format:check": "node existing/checks.mjs format:check",
    },
    devDependencies: {
      "@oxlint/plugins": versions.plugins,
      oxlint: versions.oxlint,
    },
  });
  writeText(
    join(target, "package-lock.json"),
    '{"name":"brownfield-critical-path","lockfileVersion":3}\n',
  );
  writeText(join(target, "AGENTS.md"), "Keep this disposable fixture self-contained.\n");
  writeText(join(target, "notes.md"), "pre-existing unrelated work\n");
  writeJson(join(target, ".oxlintrc.json"), { ignorePatterns: ["existing/**"] });
  writeText(
    join(target, "existing/checks.mjs"),
    [
      'const mode = process.argv[2];',
      'console.log(mode + " passed");',
      "",
    ].join("\n"),
  );
  writeText(
    join(target, "src/brownfield.ts"),
    [
      "export function inspectRaw(input: unknown): boolean {",
      '  return typeof input === "string";',
      "}",
      "",
    ].join("\n"),
  );
  assertCommand(run("git", ["init", "--quiet"], target), "git init brownfield fixture");

  const brownfield = await invokeCompanionSkill(target, versions, "brownfield");
  assert.equal(brownfield.mode, "brownfield");
  assert.deepEqual(
    brownfield.checks.map(({ script }) => script),
    ["lint", "typecheck", "format:check"],
  );
  const environment = {
    PATH: join(toolRoot, "node_modules/.bin") + ":" + process.env.PATH,
  };
  const policyRun = run(
    "npm",
    ["run", "--silent", "boundary-aware:check"],
    target,
    environment,
  );
  assert.notEqual(policyRun.status, 0, "brownfield check reports active findings");
  assert.match(
    policyRun.stdout + "\n" + policyRun.stderr,
    /require-declared-boundary/,
  );
  assert.equal(run("npm", ["run", "--silent", "lint"], target, environment).status, 0);
  assert.equal(existsSync(join(target, "tools/oxlint/boundary-aware/assessment.mjs")), false);
  assert.equal(existsSync(join(target, "reports")), false);

  const brownfieldSetupBefore = snapshot(target);
  await invokeCompanionSkill(target, versions, "brownfield");
  assert.deepEqual(
    snapshot(target),
    brownfieldSetupBefore,
    "brownfield setup is idempotent",
  );

  writeText(
    join(target, "src/brownfield.ts"),
    "export const applicationValue = 1;\n",
  );
  assert.equal(
    run("npm", ["run", "--silent", "boundary-aware:check"], target, environment).status,
    0,
  );
  const enforcement = await invokeCompanionSkill(target, versions, "enforcement");
  assert.equal(enforcement.mode, "enforcement");
  assertChecks(enforcement, "brownfield critical path enforcement");
  assert.equal(
    run(oxlint, ["--config", ".oxlintrc.json", "."], target, environment).status,
    0,
  );
  const enforcementSetupBefore = snapshot(target);
  await invokeCompanionSkill(target, versions, "enforcement");
  assert.deepEqual(
    snapshot(target),
    enforcementSetupBefore,
    "enforcement setup is idempotent",
  );
  assertNoExternalInstall(target, "brownfield critical path");
  return "brownfield ordinary lint findings, no generated artifacts, enforcement clean";
}
function runSharedFixtureChecks(root, versions) {
  const accepted = run(process.execPath, ["--test", join(skillRoot, "fixtures/accepted.test.mjs")], repositoryRoot);
  assertCommand(accepted, "boundary runtime accepted fixtures");
  const rejected = run(process.execPath, ["--test", join(skillRoot, "fixtures/rejected.test.mjs")], repositoryRoot);
  assertCommand(rejected, "boundary runtime rejected fixtures");
  const installer = run(process.execPath, ["--test", join(scriptDirectory, "install.test.mjs")], repositoryRoot);
  assertCommand(installer, "boundary installer fixtures");
  const oxlintRoot = join(root, "oxlint-tool");
  mkdirSync(oxlintRoot, { recursive: true });
  const oxlintInstall = run(
    "npm",
    [
      "install",
      "--prefix",
      oxlintRoot,
      "--no-save",
      "--package-lock=false",
      `oxlint@${versions.oxlint}`,
      `@oxlint/plugins@${versions.plugins}`,
    ],
    repositoryRoot,
  );
  assertCommand(oxlintInstall, "npm install oxlint for forward fixtures");
  const oxlintBinary = join(oxlintRoot, "node_modules/.bin/oxlint");
  assert.equal(existsSync(oxlintBinary), true, oxlintBinary);
  const sourceOxlint = run(
    process.execPath,
    [
      join(skillRoot, "fixtures/run-oxlint-fixtures.mjs"),
      "--oxlint",
      oxlintBinary,
    ],
    repositoryRoot,
  );
  assertCommand(sourceOxlint, "source boundary-aware Oxlint fixtures");
  return {
    runtime: "accepted/rejected runtime and installer fixtures passed",
    sourceOxlint: "source boundary-aware Oxlint fixtures passed",
    oxlintBinary,
  };
}

function runInstalledOxlintFixtures(target, oxlintBinary) {
  const result = run(
    process.execPath,
    [
      join(skillRoot, "fixtures/run-oxlint-fixtures.mjs"),
      "--oxlint",
      oxlintBinary,
      "--plugin",
      join(target, "tools/oxlint/boundary-aware/index.mjs"),
    ],
    target,
  );
  assertCommand(result, `installed boundary-aware Oxlint fixtures for ${target}`);
  return "installed boundary-aware Oxlint fixtures passed";
}

function readCurrentDependencyVersions() {
  const oxlint = readNpmVersion("oxlint");
  const plugins = readNpmVersion("@oxlint/plugins");
  return { oxlint, plugins };
}

function readNpmVersion(name) {
  const result = run("npm", ["view", name, "version"], repositoryRoot);
  assertCommand(result, `npm view ${name} version`);
  return result.stdout.trim();
}

function snapshot(directory) {
  return walkFiles(directory).map((file) => {
    const stats = lstatSync(join(directory, file));
    return {
      path: file,
      sha256: sha256(readFileSync(join(directory, file))),
      mode: stats.mode,
      mtimeMs: stats.mtimeMs,
    };
  });
}

function statMode(path) {
  return statSync(path).mode & 0o777;
}

function walkFiles(directory, prefix = "") {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    if (entry.name === ".git" || entry.name === "node_modules") return [];
    const path = join(directory, entry.name);
    const relativePath = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) return walkFiles(path, relativePath);
    if (entry.isSymbolicLink()) throw new Error(`Unexpected symlink in disposable target: ${path}`);
    if (entry.isFile()) return [relativePath];
    return [];
  }).sort();
}

function writeText(path, content) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, content);
}

function writeJson(path, value) {
  writeText(path, `${JSON.stringify(value, null, 2)}\n`);
}

function writeIfChanged(path, content) {
  if (existsSync(path) && readFileSync(path, "utf8") === content) return false;
  writeText(path, content);
  return true;
}

function sha256(content) {
  return createHash("sha256").update(content).digest("hex");
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function run(command, args, cwd, extraEnv = {}) {
  const result = spawnSync(command, args, {
    cwd,
    encoding: "utf8",
    env: { ...process.env, ...extraEnv, CI: "1" },
  });
  return {
    status: result.status ?? 1,
    stdout: result.stdout ?? "",
    stderr: result.stderr ?? "",
    error: result.error,
  };
}

function assertCommand(result, label) {
  if (result.status === 0) return;
  throw new Error(
    `${label} failed with status ${result.status}:\n${result.stdout}\n${result.stderr}${
      result.error ? `\n${result.error.message}` : ""
    }`,
  );
}

function assertChecks(result, combination) {
  assert.deepEqual(
    result.checks.map((check) => check.script),
    ["lint", "typecheck", "format:check"],
    combination,
  );
  assert.equal(result.provenance.boundaryPlugin.source, "meaningfool/skills/install-boundary-aware-lint", combination);
  assert.equal(result.provenance.boundaryRuntime.source, "meaningfool/skills/install-boundary-aware-lint", combination);
}
