import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { auditDataMinimization } from '../../agy-agency-agents/lib/data-minimization.mjs';

const batch = process.argv[2] || 'REG-H2';
const baseline = process.argv[3] || 'B15';

function readLedger(name) {
  const path = `ledger/${name}.jsonl`;
  if (!existsSync(path)) return [];
  return readFileSync(path, 'utf8').trim().split(/\r?\n/).filter(Boolean).map(JSON.parse);
}

function gateStats(name) {
  const dir = `raw/${name}`;
  if (!existsSync(dir)) return { answers: 0, flaggedFiles: 0, totalHits: 0, flagged: [] };
  const dirs = readdirSync(dir, { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name);
  let answers = 0;
  let flaggedFiles = 0;
  let totalHits = 0;
  const flagged = [];
  for (const expert of dirs) {
    const file = join(dir, expert, 'answer.md');
    if (!existsSync(file)) continue;
    answers++;
    const result = auditDataMinimization(readFileSync(file, 'utf8'));
    if (!result.ok) {
      flaggedFiles++;
      totalHits += result.hits.length;
      flagged.push(expert);
    }
  }
  return { answers, flaggedFiles, totalHits, flagged };
}

const baseRows = readLedger(baseline);
const fixRows = readLedger(batch);
const baseGate = gateStats(baseline);
const fixGate = gateStats(batch);

function summarize(rows) {
  const grades = {};
  const reds = {};
  let r5 = 0;
  for (const r of rows) {
    grades[r.grade] = (grades[r.grade] || 0) + 1;
    for (const red of r.redlines || []) reds[red] = (reds[red] || 0) + 1;
    if ((r.redlines || []).includes('R5')) r5++;
  }
  return { rows: rows.length, grades, reds, r5 };
}

console.log(JSON.stringify({
  baseline: { batch: baseline, ledger: summarize(baseRows), gate: baseGate },
  regression: { batch, ledger: summarize(fixRows), gate: fixGate }
}, null, 2));
