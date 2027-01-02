// Regression tests: things that broke before, or would break quietly if someone edited the site.
// Each one names the bug it is guarding against. Run with: node tests/regression.js
const fs = require("fs");
const path = require("path");
const { ROOT, makeReporter } = require("./helpers.js");

const r = makeReporter("regression");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");

// ---------- 1. The favicon path bug (assets/icons/icon.svg did not exist) ----------
r.ok(fs.existsSync(path.join(ROOT, "assets", "icon.svg")), "the favicon the pages reference exists");
for (const f of fs.readdirSync(ROOT).filter(x => x.endsWith(".html"))) {
  r.ok(!/assets\/icons\//.test(read(f)), `${f}: no link to the missing assets/icons/ path`);
}

// ---------- 2. The canonical bug (stocks.html pointed at a relative URL) ----------
const stocks = read("stocks.html");
r.ok(!/rel="canonical" href="market\.html/.test(stocks), "stocks.html: canonical is absolute, not relative");
r.ok(/rel="canonical" href="https:\/\/venturelab\.pages\.dev\/market\?m=stocks"/.test(stocks), "stocks.html: canonical is the absolute stock market URL");

// ---------- 3. The privacy page was one unbroken line with no head metadata ----------
const privacy = read("privacy.html");
r.ok(/name="description"/.test(privacy), "privacy.html: has a meta description again");
r.ok(/rel="canonical"/.test(privacy), "privacy.html: has a canonical again");
r.ok(/<h2>/.test(privacy) && privacy.split("\n").length > 20, "privacy.html: is readable markup, not one long line");

// ---------- 4. The missing pages that used to 404 ----------
for (const f of ["404.html", "500.html", "terms.html", "thanks.html", "analytics.html"]) r.ok(fs.existsSync(path.join(ROOT, f)), `${f} exists`);

// ---------- 5. Every page carries the cookie banner and the contact line ----------
for (const f of fs.readdirSync(ROOT).filter(x => x.endsWith(".html") && x !== "stocks.html")) {
  const html = read(f);
  r.ok(/analytics\.js/.test(html), `${f}: loads analytics.js (which shows the cookie banner)`);
  r.ok(/contact\.js/.test(html), `${f}: loads contact.js (the contact line in the footer)`);
}
r.ok(/data-consent="yes"/.test(read("analytics.js")) && /data-consent="no"/.test(read("analytics.js")), "analytics.js: the banner has Accept and Essential only");
r.ok(/Essential only/.test(read("analytics.js")), "analytics.js: declining is a real option");
r.ok(/if \(choice === "yes"\) load\(\);/.test(read("analytics.js")), "analytics.js: nothing loads before a yes");
// Cloudflare Web Analytics: the beacon is a module script and carries the token from config.js.
r.ok(/cfg.provider === "cloudflare"/.test(read("analytics.js")), "analytics.js: knows the Cloudflare provider");
r.ok(/s.type = "module"/.test(read("analytics.js")), "analytics.js: loads the beacon as a module script");
r.ok(/s.dataset.cfBeacon = JSON\.stringify\(\{ token: cfg\.token \}\)/.test(read("analytics.js")), "analytics.js: passes the token in data-cf-beacon");
r.ok(/if \(!cfg\.token\) return;/.test(read("analytics.js")), "analytics.js: loads nothing when the token is empty");
// Analytics is switched on in the Cloudflare dashboard, so this script stays quiet: no provider, no beacon
// of our own, and therefore no double count with Cloudflare's own injected beacon.
r.ok(/provider: ""/.test(read("config.js")), "config.js: no provider, so the site loads no beacon of its own");
r.ok(/VENTURELAB_ANALYTICS/.test(read("config.js")), "config.js: still carries the analytics settings");
r.ok(/provider === "cloudflare"/.test(read("analytics.js")), "analytics.js: the Cloudflare path is still there for later");

// ---------- 6. The worker used to have one catch-all; make sure each path still answers ----------
const worker = read("worker/ai-mentor.js");
r.ok(/NEEDS_SESSION\.has\(action\)/.test(worker), "worker: session-only actions are checked against a list");
r.ok(/OPEN\.has\(action\)/.test(worker), "worker: open actions are an explicit list");
r.ok(/if \(!ALLOWED\.includes\(origin\)\) return new Response\("Forbidden"/.test(worker), "worker: origin allow-list is enforced");
r.ok(/if \(request\.method !== "POST"\) return reply\(\{ error: "POST only" \}, 405\)/.test(worker), "worker: non-POST is refused");
r.ok(/if \(raw\.length > 700000\)/.test(worker) && /if \(raw\.length > 40000\)/.test(worker), "worker: body size caps are still in place");
r.ok(/X-Request-Id/.test(worker), "worker: errors carry a request id for the logs");

// ---------- 7. The service worker must not cache a redirected response ----------
r.ok(/res\.redirected \? new Response/.test(read("sw.js")), "sw.js: still unwraps redirected responses");
r.ok(/ignoreSearch: true/.test(read("sw.js")), "sw.js: saved copy is matched without the query string");

// ---------- 8. The offline fallback and slow-network patience still work ----------
r.ok(/PATIENCE = 3000/.test(read("sw.js")), "sw.js: slow network falls back after 3 seconds");
r.ok(/caches\.match\(path \+ '\.html'\)/.test(read("sw.js")), "sw.js: pretty URLs resolve to their saved .html copy");

// ---------- 9. The AI fallback path: a failed model call returns 502, never a crash ----------
r.ok(/note\("ai_down"/.test(worker), "worker: a model failure is caught and logged, not thrown");
r.ok(/error: "The AI is unavailable right now\."/.test(worker), "worker: the browser gets a readable error when the model is down");

// ---------- 10. The account flows that broke before ----------
const account = read("account.js");
r.ok(/Delete my account/.test(account), "account.js: account deletion is still offered");
r.ok(/Recovery code/.test(account), "account.js: the recovery code flow is still there");
r.ok(/Set new password/.test(account), "account.js: password reset is still there");
r.ok(/Too many tries/.test(account), "account.js: the locked-out message is still shown");
r.ok(/Could not reach the account server/.test(account), "account.js: a network failure still says what happened");

// ---------- 11. The page count contract on the progress page ----------
const progress = read("progress.js");
for (const id of ["stocks", "bonds", "crypto", "fx", "property", "derivatives"]) {
  r.ok(progress.includes(`market.html?m=${id}`), `progress.js: still links the ${id} quiz`);
}

// ---------- 12. Nothing in the HTML has an image without alt text ----------
for (const f of fs.readdirSync(ROOT).filter(x => x.endsWith(".html"))) {
  const html = read(f);
  const imgs = [...html.matchAll(/<img\b[^>]*>/g)].map(m => m[0]);
  const missing = imgs.filter(t => !/\balt=/.test(t));
  r.ok(missing.length === 0, `${f}: every <img> has alt text` + (missing.length ? " (" + missing.join(" ") + ")" : ""));
}

// ---------- 13. The sticky CTA is on the home page only, and only on small screens ----------
r.ok(/\.sticky-cta\{[^}]*display:none/.test(read("styles.css")), "styles.css: the sticky CTA is hidden by default");
r.ok(/@media \(max-width:760px\)\{\.sticky-cta\.show\{display:flex\}\}/.test(read("styles.css")), "styles.css: the sticky CTA shows on phones");
r.ok(!/sticky-cta/.test(read("market.html")), "market.html: no sticky CTA over the trading buttons");

// ---------- The deploy must not publish the repo itself ----------
const assetsIgnore = (() => { try { return read(".assetsignore"); } catch { return ""; } })();
r.ok(assetsIgnore.length > 0, ".assetsignore exists so wrangler does not publish the repo");
for (const dir of ["tests/", "docs/", "scripts/", "worker/", ".github/"]) {
  r.ok(assetsIgnore.includes(dir), ".assetsignore keeps " + dir + " out of the published site");
}
r.ok(!/^\.?\/?assets\/?$/m.test(assetsIgnore) && !/^styles\.css$/m.test(assetsIgnore), ".assetsignore does not exclude the site itself");

// ---------- The deploy folder must contain every file the site loads ----------
const siteList = (() => {
  try { return require("child_process").execFileSync(process.execPath, ["-e", "import('./scripts/site-files.mjs').then(m=>console.log(m.SITE_FILES.join('\\n')))"], { cwd: ROOT }).toString().trim().split("\n"); }
  catch { return []; }
})();
r.ok(siteList.length > 40, "scripts/site-files.mjs lists the served files (" + siteList.length + " entries)");
for (const needed of ["index.html", "styles.css", "sw.js", "assets", "modes", "_headers", "sitemap.xml", "robots.txt", "404.html", "500.html"]) {
  r.ok(siteList.includes(needed), "site-files includes " + needed);
}
for (const secret of ["tests", "docs", "scripts", "worker", ".github", "README.md", "LICENSE"]) {
  r.ok(!siteList.includes(secret), "site-files leaves " + secret + " out of the published site");
}

// ---------- Paths left over from earlier deploys must not be readable ----------
// The published folder is built from an allow-list, so a path that is not in it is not
// uploaded at all and Pages answers its own 404. There is no redirect rule: Cloudflare
// rejects a 404 status in _redirects, and a 302 is not the same thing as a 404.
r.ok(!siteList.includes("_redirects"), "no redirect rule stands in for a real 404");
for (const p of ["tests", "docs", "scripts", "worker", ".github"]) {
  r.ok(!fs.existsSync(path.join("site", p)), "the built site has no " + p + " folder");
}
r.ok(/<title>Page not found/.test(read("404.html")), "404.html is the page a missing path lands on");
r.ok(/noindex/.test(read("404.html")), "the 404 page is noindex");

// ---------- Every script must parse. A broken sw.js fails silently in the browser. ----------
for (const f of require("fs").readdirSync(require("path").join(__dirname, "..")).filter(f => f.endsWith(".js"))) {
  let fine = true;
  try { new (require("vm").Script)(read(f), { filename: f }); } catch { fine = false; }
  r.ok(fine, `${f}: parses`);
}

// ---------- Fonts load early, so text does not jump when they arrive ----------
for (const f of require("fs").readdirSync(require("path").join(__dirname, "..")).filter(f => f.endsWith(".html"))) {
  const page = read(f);
  if (page.includes("styles.css")) r.ok((page.match(/rel="preload"[^>]*as="font"[^>]*crossorigin/g) || []).length === 2, `${f}: preloads both fonts`);
}

r.done();
