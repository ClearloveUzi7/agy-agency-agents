import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { describe, it } from "node:test";
import { fileURLToPath } from "node:url";

// The READMEs are the product. A dead link or a renamed heading is the same class of
// defect the suite now catches elsewhere — the document tells a reader where to look and
// the target is not there. Before this file, that was found by running a scratch audit by
// hand before each release, which is exactly the kind of check that gets skipped.
//
// Scope is the documents a user is told to read: both READMEs, top-level docs/, the test
// reports, and the evidence READMEs. The vendored expert prompts under assets/ and the
// generated compatibility review are excluded on purpose — see the last test.

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

/** GitHub's heading slug: lowercase, drop punctuation, spaces to dashes, keep CJK. */
function slug(text) {
  return text
    .trim()
    .toLowerCase()
    .replace(/[`*_~]/g, "")
    .replace(/<[^>]+>/g, "")
    .replace(/[^\p{L}\p{N} \-_]/gu, "")
    .replace(/ /g, "-");
}

/** Every id a reader can jump to: explicit `<a id>`, plus one per heading, deduped like GitHub. */
function idsOf(text) {
  const ids = new Set();
  for (const match of text.matchAll(/<a\s+(?:id|name)="([^"]+)"/g)) ids.add(match[1]);

  const seen = new Map();
  for (const line of text.split("\n")) {
    const heading = /^(#{1,6})\s+(.*)$/.exec(line);
    if (!heading) continue;
    const base = slug(heading[2]);
    const count = seen.get(base) ?? 0;
    seen.set(base, count + 1);
    ids.add(count === 0 ? base : `${base}-${count}`);
  }
  return ids;
}

function anchorsIn(text) {
  return [...text.matchAll(/\]\((#[^)]+)\)/g)].map((match) => match[1].slice(1));
}

/** Relative links only: external URLs, bare anchors and mailto are not this test's business. */
function fileLinksIn(text) {
  return [...text.matchAll(/\]\((?!https?:\/\/|\/\/|#|mailto:)([^)]+)\)/g)].map((match) => match[1]);
}

function curatedDocs() {
  const docs = ["README.md", "README.zh-CN.md"];
  for (const entry of fs.readdirSync(path.join(ROOT, "docs"), { withFileTypes: true })) {
    if (!entry.isFile() || !entry.name.endsWith(".md")) continue;
    if (entry.name.startsWith("AGY_COMPATIBILITY_REVIEW")) continue;
    docs.push(`docs/${entry.name}`);
  }
  for (const entry of fs.readdirSync(path.join(ROOT, "docs", "tests"), { withFileTypes: true })) {
    if (entry.isFile() && entry.name.endsWith(".md")) docs.push(`docs/tests/${entry.name}`);
  }
  for (const name of ["README.md", "README.zh-CN.md"]) docs.push(`docs/tests/evidence/${name}`);
  return docs;
}

const docs = curatedDocs();

function readDoc(rel) {
  return fs.readFileSync(path.join(ROOT, rel), "utf8");
}

describe("M21 the READMEs point at things that exist", () => {
  it("scans the documents a reader is actually sent to", () => {
    // A scanner that finds nothing to check passes vacuously. Pin the floor.
    assert.ok(docs.length >= 14, `only ${docs.length} documents in scope — did the glob break?`);

    let anchors = 0;
    let links = 0;
    for (const rel of docs) {
      anchors += anchorsIn(readDoc(rel)).length;
      links += fileLinksIn(readDoc(rel)).length;
    }
    assert.ok(anchors >= 50, `only ${anchors} anchors found — the parser stopped matching`);
    assert.ok(links >= 85, `only ${links} relative links found — the parser stopped matching`);
  });

  it("every in-page anchor resolves to a heading or an explicit id", () => {
    const broken = [];
    for (const rel of docs) {
      const text = readDoc(rel);
      const ids = idsOf(text);
      for (const anchor of anchorsIn(text)) {
        if (!ids.has(anchor)) broken.push(`${rel} → #${anchor}`);
      }
    }
    assert.deepEqual(broken, [], `dead in-page anchors:\n${broken.join("\n")}`);
  });

  it("every relative link resolves, including its anchor", () => {
    const broken = [];
    for (const rel of docs) {
      const text = readDoc(rel);
      const base = path.dirname(path.join(ROOT, rel));
      for (const raw of fileLinksIn(text)) {
        const [file, anchor] = raw.split("#");
        const target = path.resolve(base, file);
        if (!fs.existsSync(target)) {
          broken.push(`${rel} → ${raw} (no such file or directory)`);
          continue;
        }
        if (anchor && target.endsWith(".md")) {
          if (!idsOf(fs.readFileSync(target, "utf8")).has(anchor)) {
            broken.push(`${rel} → ${raw} (target has no such heading)`);
          }
        }
      }
    }
    assert.deepEqual(broken, [], `dead links:\n${broken.join("\n")}`);
  });

  it("both READMEs link every report under docs/tests", () => {
    const reports = fs
      .readdirSync(path.join(ROOT, "docs", "tests"))
      .filter((name) => name.endsWith(".md"));
    assert.ok(reports.length > 0, "no reports found under docs/tests");

    for (const readme of ["README.md", "README.zh-CN.md"]) {
      const text = readDoc(readme);
      for (const report of reports) {
        const target = `docs/tests/${report}`;
        assert.ok(
          fileLinksIn(text).some((link) => link === target || link === `./${target}`),
          `${readme} never links ${target}`,
        );
      }
    }
  });

  it("keeps prompt prose out of the link check on purpose", () => {
    // docs/AGY_COMPATIBILITY_REVIEW.v3.zh-CN.md quotes 371 expert prompts verbatim, and
    // upstream prompts contain markdown-link-shaped text such as "[链接](链接)" or
    // "://127.0.0.1" fragments. Those are documentation *subject matter*, not navigation:
    // checking them reports dozens of links that were never links. The file still has to
    // exist and still has to carry the reports it exists to mirror.
    const rel = "docs/AGY_COMPATIBILITY_REVIEW.v3.zh-CN.md";
    assert.ok(fs.existsSync(path.join(ROOT, rel)), `${rel} is missing — regenerate with npm run docs:review`);

    const text = readDoc(rel);
    const noisy = fileLinksIn(text).filter((link) => link === "链接" || link === "CONTRIBUTING.md");
    assert.ok(
      noisy.length > 0,
      "the prompt-quoted link noise is gone — the exclusion below can probably be dropped, and the file checked like the rest",
    );
    assert.equal(docs.includes(rel), false, "the generated review must stay out of the curated list");
  });
});
