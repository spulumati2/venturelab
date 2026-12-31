// Tiny test helpers shared by the unit, smoke and regression tests. No dependencies.
// Run a test file with: node tests/<name>.js
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.join(__dirname, "..");

function makeReporter(name) {
  let failed = 0, passed = 0;
  const lines = [];
  const ok = (cond, what) => {
    if (cond) { passed++; lines.push("pass " + what); }
    else { failed++; lines.push("FAIL " + what); }
    return !!cond;
  };
  const done = () => {
    console.log(`\n${name}: ${passed} passed, ${failed} failed`);
    if (failed) { console.log(lines.filter(l => l.startsWith("FAIL")).join("\n")); process.exit(1); }
  };
  return { ok, done, lines };
}

// Runs browser code in a sandbox with just enough of a window to load the market modules.
function marketContext() {
  const ctx = {
    matchMedia: () => ({ matches: false }),
    Math, JSON, Date, console,
    setTimeout, clearTimeout,
    localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} },
    document: { documentElement: { dataset: {} }, addEventListener: () => {} },
    addEventListener: () => {}
  };
  vm.createContext(ctx);
  return ctx;
}

// Loads market.js + stockchart.js + extras.js + every mode into the sandbox.
function loadMarkets(ctx) {
  const files = ["market.js", "stockchart.js", "extras.js", ...["stocks", "bonds", "crypto", "fx", "property", "derivatives"].map(m => `modes/${m}.js`)];
  const src = files.map(f => fs.readFileSync(path.join(ROOT, f), "utf8")).join("\n");
  vm.runInContext(src, ctx, { filename: "market-bundle.js" });
  return ctx;
}

// A fresh state for a market id, matching what the game itself makes.
function freshState(ctx, id) {
  return vm.runInContext(`(() => { const m = MODES[${JSON.stringify(id)}]; return { m, s: { week: 1, cash: m.start, ...m.fresh() } }; })()`, ctx);
}

module.exports = { ROOT, makeReporter, marketContext, loadMarkets, freshState };
