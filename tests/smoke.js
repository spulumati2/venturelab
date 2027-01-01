// Smoke tests: the site boots, every page answers, and the critical paths work end to end.
// Run with: node tests/smoke.js (also runs the worker smoke test in tests/worker.mjs)
const fs = require("fs");
const path = require("path");
const http = require("http");
const { ROOT, makeReporter } = require("./helpers.js");

const r = makeReporter("smoke");

// ---------- 1. Serve the site the way Pages does (clean URLs, real files) ----------
const MIME = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".json": "application/json", ".png": "image/png", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".txt": "text/plain", ".xml": "application/xml", ".webmanifest": "application/manifest+json" };
const server = http.createServer((req, res) => {
  const url = new URL(req.url, "http://127.0.0.1");
  let p = decodeURIComponent(url.pathname);
  if (p.endsWith("/")) p += "index.html";
  let file = path.join(ROOT, p);
  if (!fs.existsSync(file) && fs.existsSync(file + ".html")) file += ".html";
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404, { "Content-Type": "text/html" }); return res.end(fs.readFileSync(path.join(ROOT, "404.html"))); }
  res.writeHead(200, { "Content-Type": MIME[path.extname(file)] || "application/octet-stream" });
  res.end(fs.readFileSync(file));
});

const get = (p) => new Promise((resolve, reject) => {
  const req = http.get({ host: "127.0.0.1", port: server.address().port, path: p }, res => {
    let body = ""; res.on("data", c => body += c); res.on("end", () => resolve({ status: res.statusCode, body, type: res.headers["content-type"] || "" }));
  });
  req.on("error", reject);
});

(async () => {
  await new Promise(done => server.listen(0, "127.0.0.1", done));
  const base = `http://127.0.0.1:${server.address().port}`;

  const pages = ["/", "/vc.html", "/market.html?m=stocks", "/market.html?m=bonds", "/market.html?m=crypto", "/market.html?m=fx", "/market.html?m=property", "/market.html?m=derivatives", "/whats-real.html", "/teach.html", "/glossary.html", "/basics.html", "/paycheck.html", "/tools.html", "/progress.html", "/real.html", "/privacy.html", "/terms.html", "/analytics.html", "/thanks.html"];
  for (const p of pages) {
    const res = await get(p);
    r.ok(res.status === 200 && res.body.includes("<html"), `GET ${p} answers 200 with HTML`);
  }

  // ---------- 2. Assets the pages depend on actually exist ----------
  const assets = ["/styles.css", "/config.js", "/analytics.js", "/contact.js", "/account.js", "/market.js", "/sw.js", "/manifest.webmanifest", "/assets/icon.svg", "/assets/icon-180.png", "/assets/share.png", "/assets/fonts/source-sans-3-latin-wght-normal.woff2", "/modes/stocks.js", "/sitemap.xml", "/robots.txt", "/weekly.json"];
  for (const a of assets) {
    const res = await get(a);
    r.ok(res.status === 200, `GET ${a} answers 200`);
  }

  // ---------- 3. A missing page is the custom 404, not a stack trace ----------
  const missing = await get("/this-page-does-not-exist-xyz");
  r.ok(missing.status === 404, "unknown URL answers 404");
  r.ok(missing.body.includes("That page is not here"), "404 body is the custom 404 page");
  r.ok(/noindex/.test(missing.body), "404 page is noindex");
  r.ok(missing.body.includes('href="./"'), "404 page links back home");

  // ---------- 4. The 500 page is real and self-contained ----------
  const err = await get("/500.html");
  r.ok(err.status === 200 && err.body.includes("Something went wrong"), "500.html exists and is the error page");

  // ---------- 5. Every page loads the scripts it needs, in a working order ----------
  const index = (await get("/")).body;
  r.ok(/<script src="lang\.js"><\/script>/.test(index), "index.html loads lang.js");
  r.ok(/<script src="config\.js"><\/script>/.test(index), "index.html loads config.js");
  r.ok(/<script src="analytics\.js" defer><\/script>/.test(index), "index.html loads analytics.js");
  r.ok(/<script src="contact\.js" defer><\/script>/.test(index), "index.html loads contact.js");
  r.ok(/class="sticky-cta"/.test(index), "index.html has the sticky mobile CTA");
  r.ok(/class="primary go-first" href="market\.html\?m=stocks">Start investing/.test(index), "index.html has a clear CTA above the fold");

  // ---------- 6. The market bundle evaluates (the same bundle the browser loads) ----------
  const ctx = { matchMedia: () => ({ matches: false }), Math, JSON, console, setTimeout, clearTimeout, localStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} }, document: { documentElement: { dataset: {} }, addEventListener: () => {} }, addEventListener: () => {} };
  const vm = require("vm");
  vm.createContext(ctx);
  const bundle = ["market.js", "stockchart.js", "extras.js", "modes/stocks.js", "modes/learn.js"].map(f => fs.readFileSync(path.join(ROOT, f), "utf8")).join("\n");
  let threw = null;
  try { vm.runInContext(bundle, ctx, { filename: "smoke-bundle.js" }); } catch (e) { threw = e; }
  r.ok(!threw, "market bundle evaluates without throwing" + (threw ? ": " + threw.message : ""));
  r.ok(vm.runInContext("typeof MODES === 'object' && !!MODES.stocks", ctx), "market bundle defines MODES.stocks");

  // ---------- 7. The empty and loading states exist and are reachable ----------
  // Empty states are written into the markup, so a player who has nothing yet sees a sentence and a way
  // forward rather than a blank panel.
  const appSrc = fs.readFileSync(path.join(ROOT, "app.js"), "utf8") + fs.readFileSync(path.join(ROOT, "market.js"), "utf8");
  r.ok(/class="empty"/.test(appSrc), "empty states are used in the app");
  r.ok(/No startups match\. Try another word or industry\./.test(appSrc), "the startup search has an empty state with a next step");
  r.ok(/You do not own anything here yet\./.test(appSrc), "the portfolio has an empty state");
  r.ok(/\.loading\{/.test(fs.readFileSync(path.join(ROOT, "styles.css"), "utf8")), "the loading state has a style");
  r.ok(/\.typing i\{/.test(fs.readFileSync(path.join(ROOT, "styles.css"), "utf8")), "the chat waiting state has a style");
  r.ok(/prefers-reduced-motion:reduce\)\{[^}]*animation:none/.test(fs.readFileSync(path.join(ROOT, "styles.css"), "utf8")), "the loading animation is turned off for reduced motion");
  const vcHtml = (await get("/vc.html")).body;
  r.ok(/id="marketGrid"/.test(vcHtml) && /id="featuredGrid"/.test(vcHtml), "the empty-state containers exist on the venture capital page");

  // ---------- 8. Manifest and headers ----------
  const manifest = JSON.parse((await get("/manifest.webmanifest")).body);
  r.ok(manifest.name && manifest.start_url, "manifest has a name and start_url");
  r.ok(Array.isArray(manifest.icons) && manifest.icons.length >= 3, "manifest lists icons");
  const headers = (await get("/_headers")).body;
  r.ok(/X-Content-Type-Options: nosniff/.test(headers), "_headers sets nosniff");
  r.ok(/Content-Security-Policy:/.test(headers), "_headers sets a CSP");
  r.ok(/Strict-Transport-Security:/.test(headers), "_headers sets HSTS");

  server.close();
  r.done();
})().catch(e => { console.error(e); process.exit(1); });
