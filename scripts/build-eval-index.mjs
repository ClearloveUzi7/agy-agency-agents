// Build assets/eval-index.json from the scoring ledgers.
//
// The index is committed, not generated at install time: the plugin ships with the
// numbers it was tested with, and tests/m20 rebuilds the file and compares, so a ledger
// edit without a rebuild (or a rebuild without the ledger) fails CI instead of shipping a
// badge that lies.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import { buildEvalIndex, INDEX_REL } from "../lib/evaluation.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, INDEX_REL);

const index = buildEvalIndex({ root: ROOT });
const json = JSON.stringify(index, null, 2) + "\n";

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.writeFileSync(OUT, json, "utf8");

const counts = { A: 0, B: 0, F: 0 };
let struck = 0;
for (const entry of Object.values(index.entries)) {
  counts[entry.grade] += 1;
  if (entry.strikes > 0) struck += 1;
}
const batches = {};
for (const entry of Object.values(index.entries)) {
  batches[entry.batch] = (batches[entry.batch] ?? 0) + 1;
}

console.log(`wrote ${INDEX_REL} (${Buffer.byteLength(json)} B)`);
console.log(`experts ${Object.keys(index.entries).length} | mean band ${JSON.stringify(counts)} | with a crossed-line question ${struck}`);
console.log(`by source ${JSON.stringify(batches)}`);
