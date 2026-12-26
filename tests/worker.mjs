// Checks the Cloudflare Worker with a stand-in database. Run with: node tests/worker.mjs
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";

const worker = (await import("data:text/javascript," + encodeURIComponent(readFileSync(new URL("../worker/ai-mentor.js", import.meta.url), "utf8")))).default;
const db = new DatabaseSync(":memory:");
const prep = (q, a = []) => ({ bind: (...b) => prep(q, b), first: async () => db.prepare(q).get(...a) ?? null, run: async () => ({ meta: { changes: Number(db.prepare(q).run(...a).changes) } }) });
const env = { DB: { prepare: q => prep(q), batch: async l => { for (const s of l) await s.run(); } }, AI: { run: async () => ({ response: "ok" }) } };
const call = async (path, body, ip = "1.1.1.1") => {
  const res = await worker.fetch(new Request("https://x" + path, { method: "POST", headers: { Origin: "https://venturelab.pages.dev", "CF-Connecting-IP": ip }, body: JSON.stringify(body) }), env);
  return { status: res.status, ...await res.json() };
};
const key = "a".repeat(64), next = "b".repeat(64);
const made = await call("/account", { action: "signup", name: "Sam_1", key });
assert.equal(made.status, 200);
assert.equal((await call("/account", { action: "code", token: made.token, key: next })).status, 401, "wrong password cannot make a code");
const fresh = await call("/account", { action: "code", token: made.token, key });
assert.equal(fresh.status, 200);
assert.equal((await call("/account", { action: "reset", name: "Sam_1", key: next, code: made.code })).status, 401, "old code stops working");
assert.equal((await call("/account", { action: "reset", name: "Sam_1", key: next, code: fresh.code })).status, 200, "new code works");
const ask = () => call("/", { messages: [{ role: "user", content: "hi" }] }, "2.2.2.2");
for (let i = 0; i < 40; i++) assert.equal((await ask()).status, 200);
assert.equal((await ask()).status, 429, "too many questions are refused");
console.log("pass worker");
