// The chat history must not grow without limit. A player can ask a hundred questions in one
// sitting; the browser should keep a bounded transcript and send only the tail, or every request
// carries the whole conversation and the model's context overflows.
// Run with: node tests/context-cap.js
const fs = require("fs"), vm = require("vm"), path = require("path");
const { ROOT, makeReporter } = require("./helpers.js");

const r = makeReporter("context-cap");
const calls = [];
const els = {};
const mk = id => els[id] || (els[id] = { id, textContent: "", value: "", disabled: false, innerHTML: "",
  className: "", addEventListener() {}, removeAttribute() {}, setAttribute() {}, appendChild() {},
  scrollTop: 0, scrollHeight: 0, replaceChildren() {}, style: {}, children: [], querySelectorAll: () => [] });

const ctx = {
  Math, JSON, Date, console, setTimeout, clearTimeout,
  localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
  fetch: async (u, o) => { calls.push(JSON.parse(o.body)); return { ok: true, json: async () => ({ reply: "answer" }) }; },
  AbortController: class { constructor() { this.signal = {}; } abort() {} },
  document: { documentElement: { lang: "en", dataset: {} }, getElementById: mk,
    createElement: () => mk("n" + Math.random()), addEventListener() {}, querySelector: () => null, querySelectorAll: () => [] }
};
ctx.window = ctx;
ctx.VENTURELAB_AI_URL = "https://example.workers.dev/";
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(ROOT, "mentor.js"), "utf8") + "\n;globalThis.__M = Mentor;", ctx);
ctx.__M.init(() => ({ cash: 1000 }), {});

(async () => {
  for (let i = 0; i < 60; i++) await ctx.__M.ask("question " + i);
  const last = calls[calls.length - 1];
  r.ok(calls.length === 60, "all 60 questions were sent");
  r.ok(last.messages.length === 8, `the last request carries only the tail (${last.messages.length} messages)`);
  r.ok(last.messages[last.messages.length - 1].content === "question 59", "the newest question is the last message");
  r.ok(!last.messages.some(m => m.content === "question 0"), "the oldest question is not sent again");
  const src = fs.readFileSync(path.join(ROOT, "mentor.js"), "utf8");
  r.ok(/history\.length > 40/.test(src), "the in-browser transcript is capped, not just the request");
  r.done();
})();
