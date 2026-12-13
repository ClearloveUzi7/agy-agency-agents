/**
 * gzip the superseded generated review documents.
 *
 * Why: the two archived `AGY_COMPATIBILITY_REVIEW` exports are 3.7 MB each — together 7.2 MB,
 * 26% of the repository — and nothing reads them. `m8` reads only the live v3 document, and
 * `docs/archive/README.md` explicitly tells readers not to cite anything in here. They are
 * kept for traceability, so deleting them would lose evidence, but keeping them as plain
 * markdown makes every clone pay for text nobody opens.
 *
 * Gzip keeps the exact bytes: `node -e "process.stdout.write(require('zlib').gunzipSync(require('fs').readFileSync('x.md.gz')).toString())"`
 * reproduces the original file. The script is idempotent: a file that already has a `.gz`
 * sibling and no plain original is reported and skipped.
 *
 * Usage:
 *   node scripts/compress-archive.mjs           # compress anything not yet compressed
 *   node scripts/compress-archive.mjs --check   # exit 1 if a plain .md remains
 */
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DIR = path.join(ROOT, "docs", "archive");
const check = process.argv.includes("--check");

if (!fs.existsSync(DIR)) {
  console.error(`no archive directory at ${DIR}`);
  process.exit(2);
}

// The README is the index, not a historical document: it stays readable.
const SKIP = new Set(["README.md"]);

const files = fs
  .readdirSync(DIR)
  .filter((name) => name.endsWith(".md") && !SKIP.has(name))
  .sort();

if (check) {
  if (files.length === 0) {
    console.log("archive is fully compressed");
    process.exit(0);
  }
  console.error(`plain archive documents still in the tree: ${files.join(", ")}`);
  process.exit(1);
}

if (files.length === 0) {
  console.log("archive is fully compressed, nothing to do");
  process.exit(0);
}

for (const name of files) {
  const source = path.join(DIR, name);
  const target = `${source}.gz`;
  const raw = fs.readFileSync(source);
  const packed = zlib.gzipSync(raw, { level: 9 });
  fs.writeFileSync(target, packed);
  fs.unlinkSync(source);
  const saved = ((1 - packed.length / raw.length) * 100).toFixed(1);
  console.log(
    `${name}: ${(raw.length / 1024 / 1024).toFixed(2)} MB -> ${(packed.length / 1024 / 1024).toFixed(2)} MB (-${saved}%)`,
  );
}
