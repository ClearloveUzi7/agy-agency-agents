#!/usr/bin/env node
// Assembles the KIT directory that docs/tests/evidence/tools/rerun-h2.mjs expects, straight from
// the archived case books in this repository:
//
//   <out>/ledger/REG-H2.jsonl   roster projected from docs/tests/evidence/ledger/<batch>.jsonl
//   <out>/cases/REG-H2/*.md     the case books of one archived version
//   <out>/RUBRIC.md             the scoring rubric of record, copied verbatim
//
// The rubric used to exist only inside each round's working kit, so the rules a round was scored
// under died with the kit and no two rounds could be compared. It now lives in the repository and
// every kit carries a copy, which is what a rater is supposed to read.
//
// Why: the reports used to say "the case books live in local scratch, not committed", which made
// the run unreproducible and made a case-book fix unauditable. Case books are now versioned under
// docs/tests/cases/, and this script is the only sanctioned way to turn them back into a kit — it
// checks every sha256 against the version's MANIFEST.json before copying, so a hand-edited case
// book cannot quietly change what a re-run measures.
//
//   node scripts/make-eval-kit.mjs --batch REG-R9 --out /tmp/kit-r9
//   node scripts/make-eval-kit.mjs --batch REG-R9 --version 2 --out /tmp/kit-r9-v2   (default: newest)

import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const CASES_ROOT = "docs/tests/cases";
export const LEDGER_ROOT = "docs/tests/evidence/ledger";
/** rerun-h2.mjs only looks in these two directories; a kit must use one of them. */
export const KIT_CASE_DIR = "REG-H2";
/** The scoring rules travel with the kit; a kit without them cannot be re-scored. */
export const RUBRIC_REL = "docs/tests/RUBRIC.zh-CN.md";

const read = (rel) => fs.readFileSync(path.join(ROOT, rel), "utf8");

export function listVersions(batch) {
  const dir = path.join(ROOT, CASES_ROOT, batch);
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir, { withFileTypes: true })
    .filter((entry) => entry.isDirectory() && /^v\d+$/.test(entry.name))
    .map((entry) => Number(entry.name.slice(1)))
    .sort((a, b) => a - b);
}

export function readManifest(batch, version) {
  const rel = `${CASES_ROOT}/${batch}/v${version}/MANIFEST.json`;
  if (!fs.existsSync(path.join(ROOT, rel))) {
    throw new Error(`no manifest at ${rel} — a version directory without MANIFEST.json cannot be trusted`);
  }
  const manifest = JSON.parse(read(rel));
  const problems = [];
  if (manifest.batch !== batch) problems.push(`manifest says batch ${manifest.batch}, directory says ${batch}`);
  if (manifest.version !== version) problems.push(`manifest says v${manifest.version}, directory says v${version}`);
  if (!Array.isArray(manifest.files) || manifest.files.length === 0) problems.push("manifest lists no files");
  if (problems.length) throw new Error(`${rel}: ${problems.join("; ")}`);
  return { manifest, rel };
}

/** Verifies every archived file against its recorded sha256 and returns the file names it saw. */
export function verifyVersion(batch, version) {
  const { manifest, rel } = readManifest(batch, version);
  const dirRel = `${CASES_ROOT}/${batch}/v${version}`;
  const dir = path.join(ROOT, dirRel);
  const problems = [];

  const recorded = new Set();
  for (const entry of manifest.files) {
    recorded.add(entry.file);
    const filePath = path.join(dir, entry.file);
    if (!fs.existsSync(filePath)) {
      problems.push(`${entry.file}: recorded in the manifest, missing on disk`);
      continue;
    }
    const bytes = fs.readFileSync(filePath);
    const digest = crypto.createHash("sha256").update(bytes).digest("hex");
    if (digest !== entry.sha256) problems.push(`${entry.file}: sha256 ${digest.slice(0, 12)}… != manifest ${entry.sha256.slice(0, 12)}…`);
    if (bytes.length !== entry.bytes) problems.push(`${entry.file}: ${bytes.length} bytes != manifest ${entry.bytes}`);
  }
  for (const name of fs.readdirSync(dir)) {
    if (/^case-.+\.md$/.test(name) && !recorded.has(name)) {
      problems.push(`${name}: on disk but not in the manifest — add it and bump the version, or delete it`);
    }
  }
  if (problems.length) throw new Error(`${rel} does not match its files:\n  ${problems.join("\n  ")}`);
  return manifest;
}

/** Reads the roster a batch was scored on and projects it to what rerun-h2.mjs consumes. */
export function roster(batch) {
  const rel = `${LEDGER_ROOT}/${batch}.jsonl`;
  if (!fs.existsSync(path.join(ROOT, rel))) throw new Error(`no ledger at ${rel}`);
  return read(rel)
    .replace(/\r\n/g, "\n")
    .split("\n")
    .filter((line) => line.trim() !== "")
    .map((line, index) => {
      const row = JSON.parse(line);
      for (const key of ["expert_id", "question_id"]) {
        if (!row[key]) throw new Error(`${rel}:${index + 1} has no ${key}`);
      }
      return {
        batch,
        expert_id: row.expert_id,
        question_id: row.question_id,
        question_type: row.question_type ?? "",
        ...(row.division ? { division: row.division } : {}),
      };
    });
}

/** The question ids a case book offers, as `### Qn` headings (the anchor subsections reuse Qn). */
export function questionIds(text) {
  return [...new Set([...text.replace(/\r\n/g, "\n").matchAll(/^### (Q\d+)\b/gm)].map((m) => m[1]))].sort();
}

export function buildKit({ batch, version, out }) {
  const manifest = verifyVersion(batch, version);
  const rows = roster(batch);
  const dirRel = `${CASES_ROOT}/${batch}/v${version}`;

  const caseDir = path.join(out, "cases", KIT_CASE_DIR);
  const ledgerDir = path.join(out, "ledger");
  fs.mkdirSync(caseDir, { recursive: true });
  fs.mkdirSync(ledgerDir, { recursive: true });

  const bodies = new Map();
  for (const entry of manifest.files) {
    const from = path.join(ROOT, dirRel, entry.file);
    fs.copyFileSync(from, path.join(caseDir, entry.file));
    bodies.set(entry.file.replace(/^case-/, "").replace(/\.md$/, ""), fs.readFileSync(from, "utf8"));
  }

  const problems = [];
  for (const row of rows) {
    const body = bodies.get(row.expert_id);
    if (body === undefined) {
      problems.push(`${row.expert_id} is in the roster but has no case book in ${dirRel}`);
      continue;
    }
    if (!questionIds(body).includes(row.question_id)) {
      problems.push(`${row.expert_id}: roster asks ${row.question_id}, case book has ${questionIds(body).join("/")}`);
    }
  }
  if (problems.length) throw new Error(`kit would not cover its roster:\n  ${problems.join("\n  ")}`);

  fs.writeFileSync(path.join(ledgerDir, "REG-H2.jsonl"), rows.map((row) => JSON.stringify(row)).join("\n") + "\n", "utf8");

  if (!fs.existsSync(path.join(ROOT, RUBRIC_REL))) {
    throw new Error(`${RUBRIC_REL} is missing — a kit must carry the rubric it is scored under`);
  }
  fs.copyFileSync(path.join(ROOT, RUBRIC_REL), path.join(out, "RUBRIC.md"));

  return { cases: manifest.files.length, rows: rows.length, dirRel };
}

function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i += 1) {
    const key = argv[i];
    if (!key.startsWith("--")) throw new Error(`unexpected argument ${key}`);
    const value = argv[i + 1];
    if (value === undefined) throw new Error(`${key} needs a value`);
    out[key.slice(2)] = value;
    i += 1;
  }
  return out;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  try {
    const args = parseArgs(process.argv.slice(2));
    if (!args.batch) throw new Error("--batch is required (e.g. --batch REG-R9)");
    if (!args.out) throw new Error("--out is required (the directory to build the kit in)");
    const versions = listVersions(args.batch);
    if (versions.length === 0) throw new Error(`no archived versions under ${CASES_ROOT}/${args.batch}`);
    const version = args.version ? Number(args.version) : versions.at(-1);
    if (!versions.includes(version)) {
      throw new Error(`${args.batch} has no v${version}; archived: ${versions.map((v) => `v${v}`).join(", ")}`);
    }
    const result = buildKit({ batch: args.batch, version, out: path.resolve(args.out) });
    console.log(`kit ${result.dirRel} -> ${path.resolve(args.out)}`);
    console.log(`cases ${result.cases} | roster rows ${result.rows} | sha256 verified against MANIFEST.json`);
  } catch (error) {
    console.error(`FAIL  ${error.message}`);
    process.exit(1);
  }
}
