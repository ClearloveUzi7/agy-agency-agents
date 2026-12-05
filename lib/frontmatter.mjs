/**
 * Utilities for parsing agent Markdown frontmatter and sanitizing prompt templates.
 */

/**
 * Remove a leading UTF-8 BOM if present.
 * @param {string} text
 * @returns {string}
 */
export function stripBom(text) {
  if (typeof text !== "string") {
    return "";
  }
  return text.startsWith("\uFEFF") ? text.slice(1) : text;
}

/**
 * Strip matching leading and trailing single or double quotes after trimming.
 * @param {string} val
 * @returns {string}
 */
export function unquote(val) {
  if (typeof val !== "string") {
    return "";
  }
  const trimmed = val.trim();
  if (
    trimmed.length >= 2 &&
    ((trimmed.startsWith('"') && trimmed.endsWith('"')) ||
      (trimmed.startsWith("'") && trimmed.endsWith("'")))
  ) {
    return trimmed.slice(1, -1);
  }
  return trimmed;
}

/**
 * Neutralize Mustache/Handlebars-style `{{...}}` delimiters in prompt text
 * so downstream template engines do not accidentally interpolate them.
 * @param {string} text
 * @returns {string}
 */
export function sanitizePrompt(text) {
  if (typeof text !== "string") {
    return "";
  }
  return text.replace(/\{\{/g, "{ {").replace(/\}\}/g, "} }");
}

/**
 * Parse YAML-style frontmatter (`---\nkey: value\n---\nbody`).
 * When frontmatter is missing, returns `{ body: stripBom(raw) }`.
 * @param {string} raw
 * @returns {{ name?: string, description?: string, descriptionEn?: string, needsTools?: boolean, emoji?: string, color?: string, body: string }}
 */
export function parseFrontmatter(raw) {
  const cleaned = stripBom(raw);
  const match = cleaned.match(/^---\r?\n(?:([\s\S]*?)\r?\n)?---(?:\r?\n|$)/);
  if (!match) {
    return { body: cleaned };
  }

  const yamlBlock = match[1] ?? "";
  const body = cleaned.slice(match[0].length).replace(/^(?:\r?\n)+/, "");
  const meta = {};
  let activeKey = null;
  let canContinue = false;

  for (const line of yamlBlock.split(/\r?\n/)) {
    if (!line.trim() || line.trim().startsWith("#")) {
      canContinue = false;
      continue;
    }

    // Ignore nested YAML lists/objects (e.g. `services:\n  - name: ...`),
    // only fold indented plain continuations onto scalar values.
    if (/^\s/.test(line)) {
      if (canContinue && activeKey) {
        meta[activeKey] = `${meta[activeKey]} ${line.trim()}`.trim();
      }
      continue;
    }

    const keyMatch = line.match(/^([A-Za-z0-9_-]+)\s*:\s*(.*)$/);
    if (!keyMatch) {
      activeKey = null;
      canContinue = false;
      continue;
    }

    const [, key, rawValue] = keyMatch;
    const trimmedVal = rawValue.trim();
    activeKey = key;

    if (trimmedVal === "" || trimmedVal === "|" || trimmedVal === ">") {
      meta[key] = "";
      canContinue = trimmedVal === "|" || trimmedVal === ">";
    } else {
      meta[key] = unquote(trimmedVal);
      canContinue = true;
    }
  }

  return {
    name: meta.name ?? "",
    description: meta.description ?? "",
    // Only present on files that declare an English description; keep the
    // historical shape untouched for files that do not.
    ...(meta.descriptionEn ? { descriptionEn: meta.descriptionEn } : {}),
    // Only present on files that declare `needsTools: true`; others keep the old shape.
    ...(meta.needsTools === "true" ? { needsTools: true } : {}),
    emoji: meta.emoji ?? "",
    color: meta.color ?? "",
    body
  };
}
