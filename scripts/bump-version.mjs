/**
 * Bump the version in every place the product states it, in one command.
 *
 * Why this exists: the version lives in four files — `package.json`, `plugin.json`,
 * `mcp-server.mjs` (the MCP handshake) and `sidecars/studio/server.mjs` (the panel header).
 * CI only compared the first two, so the other two could lag a release while every check
 * stayed green, and the panel would advertise a version the server did not report.
 * `tests/m25-manifest.test.mjs` now asserts all four agree; this is the tool that makes
 * agreeing cheap instead of a four-file scavenger hunt.
 *
 * It edits only the version lines, never reformats a file:
 *   - JSON files are rewritten with the same key order and 2-space indent they already use.
 *   - Source files keep every byte except the digits between the quotes.
 *
 * Usage:
 *   node scripts/bump-version.mjs 1.8.5          # rewrite
 *   node scripts/bump-version.mjs 1.8.5 --check  # exit 1 if any target disagrees
 *
 * It does not write the CHANGELOG: a version heading with no content is worse than none.
 * It prints a reminder instead.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SEMVER = /^\d+\.\d+\.\d+$/;

const args = process.argv.slice(2);
const check = args.includes("--check");
const version = args.find((arg) => !arg.startsWith("--"));

if (!version || !SEMVER.test(version)) {
  console.error("usage: node scripts/bump-version.mjs <major.minor.patch> [--check]");
  process.exit(2);
}

/** Each target knows the one place its version lives, so a rewrite cannot hit prose. */
const TARGETS = [
  { rel: "package.json", kind: "json" },
  { rel: "plugin.json", kind: "json" },
  { rel: "mcp-server.mjs", kind: "source", pattern: /(version:\s*")(\d+\.\d+\.\d+)(")/ },
  { rel: "sidecars/studio/server.mjs", kind: "source", pattern: /(version:\s*")(\d+\.\d+\.\d+)(")/ },
];

const CHANGELOG = path.join(ROOT, "CHANGELOG.md");

let failures = 0;
const before = [];

for (const target of TARGETS) {
  const file = path.join(ROOT, target.rel);
  const original = fs.readFileSync(file, "utf8");

  if (target.kind === "json") {
    const parsed = JSON.parse(original);
    before.push({ rel: target.rel, current: parsed.version });
    if (check || parsed.version === version) continue;
    parsed.version = version;
    fs.writeFileSync(file, `${JSON.stringify(parsed, null, 2)}\n`, "utf8");
    continue;
  }

  const match = target.pattern.exec(original);
  if (!match) {
    console.error(
      `${target.rel}: no version literal matched ${target.pattern} — the file changed shape, update this script`,
    );
    failures += 1;
    continue;
  }
  before.push({ rel: target.rel, current: match[2] });
  if (check || match[2] === version) continue;
  fs.writeFileSync(file, original.replace(target.pattern, `$1${version}$3`), "utf8");
}

// The version is only half the release: the changelog is what a reader sees first.
const changelog = fs.readFileSync(CHANGELOG, "utf8");
const hasHeading = changelog.includes(`## [${version}]`);

console.log(before.map(({ rel, current }) => `${rel}: ${current}`).join("\n"));

if (failures > 0) {
  process.exit(1);
}

if (check) {
  const stale = before.filter(({ current }) => current !== version);
  if (stale.length) {
    console.error(
      `\n${stale.length} of ${before.length} targets are not ${version}: ` +
        `${stale.map(({ rel }) => rel).join(", ")}\nrun: node scripts/bump-version.mjs ${version}`,
    );
    process.exit(1);
  }
  console.log(`\nall ${before.length} targets already say ${version}`);
} else {
  console.log(`\nwrote ${version} to ${before.length} targets`);
}

if (!hasHeading) {
  console.error(
    `\nCHANGELOG.md has no "## [${version}]" section yet. Add it before tagging — ` +
      "the release notes are copied from it.",
  );
}
