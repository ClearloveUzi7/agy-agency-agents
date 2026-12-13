/**
 * Copy the marketplace tags into `plugin.json` keywords, so the two describe the plugin the
 * same way.
 *
 * Why: `agy-market.json` is the taxonomy the marketplace reads (categories + tags) and
 * `plugin.json` is the manifest the host reads (keywords). They said different things —
 * nine keywords against fourteen tags, overlapping but neither a subset of the other — so
 * "what is this plugin" had two answers depending on who asked. `agy-market.json` wins
 * because a tag list that disagrees with the shelf the plugin sits on is the more visible
 * mistake.
 *
 * Usage:
 *   node scripts/sync-keywords.mjs           # rewrite plugin.json keywords
 *   node scripts/sync-keywords.mjs --check   # exit 1 if they differ
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const MARKET = path.join(ROOT, "agy-market.json");
const PLUGIN = path.join(ROOT, "plugin.json");
const check = process.argv.includes("--check");

const tags = JSON.parse(fs.readFileSync(MARKET, "utf8")).tags;
if (!Array.isArray(tags) || tags.length === 0) {
  console.error("agy-market.json declares no tags — nothing to copy");
  process.exit(2);
}

const manifest = JSON.parse(fs.readFileSync(PLUGIN, "utf8"));
const current = Array.isArray(manifest.keywords) ? manifest.keywords : [];
const same = current.length === tags.length && current.every((word, index) => word === tags[index]);

if (check) {
  if (!same) {
    console.error(
      `plugin.json keywords and agy-market.json tags disagree\n` +
        `  plugin.json (${current.length}): ${current.join(", ")}\n` +
        `  agy-market.json (${tags.length}): ${tags.join(", ")}\n` +
        "run: node scripts/sync-keywords.mjs",
    );
    process.exit(1);
  }
  console.log(`plugin.json keywords match the ${tags.length} marketplace tags`);
  process.exit(0);
}

if (same) {
  console.log(`plugin.json keywords already match the ${tags.length} marketplace tags`);
  process.exit(0);
}

manifest.keywords = tags;
fs.writeFileSync(PLUGIN, `${JSON.stringify(manifest, null, 2)}\n`, "utf8");
console.log(`plugin.json keywords: ${current.length} -> ${tags.length}, copied from agy-market.json`);
