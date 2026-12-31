// Point the whole site at a custom domain, in one pass.
// Usage: node scripts/domain.mjs your-domain.example
// Rewrites the old host (venturelab.pages.dev) to the new one in pages, sitemap, robots.txt, the tests
// and the Worker's origin allow-list. Run the tests afterwards, then scripts/commit.mjs.
import { readFileSync, writeFileSync, readdirSync, existsSync } from "node:fs";
import { join, dirname, extname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OLD = "venturelab.pages.dev";
const NEW = (process.argv[2] || "").replace(/^https?:\/\//, "").replace(/\/$/, "");
if (!/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(NEW)) { console.error("usage: node scripts/domain.mjs your-domain.example"); process.exit(1); }

const SKIP = new Set([".git", "node_modules", "shots", "test-results", "playwright-report", "docs"]);
const EXTS = new Set([".html", ".js", ".mjs", ".xml", ".txt", ".json", ".md", ".yml"]);
let changed = 0;

const walk = dir => {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (SKIP.has(e.name)) continue;
    const p = join(dir, e.name);
    if (e.isDirectory()) { walk(p); continue; }
    if (!EXTS.has(extname(p)) || e.name === "es.js") continue;
    const text = readFileSync(p, "utf8");
    if (!text.includes(OLD)) continue;
    writeFileSync(p, text.split(OLD).join(NEW));
    changed++;
    console.log("updated " + p.slice(ROOT.length + 1));
  }
};
walk(ROOT);
console.log(`\nrewrote ${changed} files to ${NEW}`);
console.log("Next: node tests/unit.js && node tests/smoke.js && node tests/regression.js");
console.log(`Then: node scripts/commit.mjs "Point the site at ${NEW}"`);
