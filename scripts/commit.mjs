// Publish the working tree to GitHub through the API (no git binary needed).
// Usage: node scripts/commit.mjs "<commit message>" [branch]
// With no branch it writes straight to main. With a branch name it creates that branch and opens
// a pull request, so Cloudflare Pages gives you a preview (staging) URL before anything goes live.
//
// Needs GH_TOKEN in the environment. Nothing secret is written into the repo.
import { readFileSync, readdirSync, statSync, existsSync, unlinkSync, writeFileSync } from "node:fs";
import { join, relative, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const TOKEN = process.env.GH_TOKEN;
const OWNER = "spulumati2", REPO = "venturelab";
const API = "https://api.github.com";
if (!TOKEN) { console.error("GH_TOKEN is not set"); process.exit(1); }

const message = process.argv[2] || "Update the site";
const branch = process.argv[3] || "";

const SKIP = new Set([".git", "node_modules", "shots", "test-results", "playwright-report"]);
const files = [];
const walk = dir => {
  for (const e of readdirSync(dir, { withFileTypes: true })) {
    if (SKIP.has(e.name)) continue;
    const p = join(dir, e.name);
    if (e.isDirectory()) walk(p); else files.push(p);
  }
};
walk(ROOT);
console.log(`${files.length} files to publish`);

async function api(path, method = "GET", body) {
  const res = await fetch(API + path, {
    method,
    headers: { Authorization: `Bearer ${TOKEN}`, Accept: "application/vnd.github+json", "Content-Type": "application/json" },
    body: body === undefined ? undefined : JSON.stringify(body)
  });
  const text = await res.text();
  let data = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  if (!res.ok) throw new Error(`${method} ${path} -> ${res.status} ${typeof data === "string" ? data : JSON.stringify(data).slice(0, 400)}`);
  return data;
}

// The current main branch head.
const ref = await api(`/repos/${OWNER}/${REPO}/git/ref/heads/main`);
const mainSha = ref.object.sha;
const mainCommit = await api(`/repos/${OWNER}/${REPO}/git/commits/${mainSha}`);
const baseTree = mainCommit.tree.sha;

// Upload every file as a blob, then build one tree from them.
const tree = [];
for (const f of files) {
  const rel = relative(ROOT, f).split("\\").join("/");
  const buf = readFileSync(f);
  const blob = await api(`/repos/${OWNER}/${REPO}/git/blobs`, "POST", { content: buf.toString("base64"), encoding: "base64" });
  tree.push({ path: rel, mode: "100644", type: "blob", sha: blob.sha });
}
console.log(`uploaded ${tree.length} blobs`);

const newTree = await api(`/repos/${OWNER}/${REPO}/git/trees`, "POST", { base_tree: baseTree, tree });
const commit = await api(`/repos/${OWNER}/${REPO}/git/commits`, "POST", { message, tree: newTree.sha, parents: [mainSha] });

if (!branch) {
  await api(`/repos/${OWNER}/${REPO}/git/refs/heads/main`, "PATCH", { sha: commit.sha, force: false });
  console.log(`pushed to main: ${commit.sha}`);
  console.log(`https://github.com/${OWNER}/${REPO}/commit/${commit.sha}`);
} else {
  const name = branch.startsWith("refs/") ? branch : `refs/heads/${branch}`;
  await api(`/repos/${OWNER}/${REPO}/git/refs`, "POST", { ref: name, sha: commit.sha });
  const pr = await api(`/repos/${OWNER}/${REPO}/pulls`, "POST", { title: message, head: branch.replace(/^refs\/heads\//, ""), base: "main", body: "Automated change. Merge to publish; Cloudflare Pages will publish the preview URL for this branch." });
  console.log(`opened PR #${pr.number}: ${pr.html_url}`);
}
