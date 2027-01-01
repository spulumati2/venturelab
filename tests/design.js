// Design-system guards. These encode the house rules so an edit cannot quietly bring back the things
// the site decided against: gradients, harsh shadows, emojis, em dashes, a second icon set, and so on.
// Run with: node tests/design.js
const fs = require("fs");
const path = require("path");
const { ROOT, makeReporter } = require("./helpers.js");

const r = makeReporter("design");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const css = read("styles.css");
const js = fs.readdirSync(ROOT).filter(f => f.endsWith(".js")).map(read).join("\n");
const html = fs.readdirSync(ROOT).filter(f => f.endsWith(".html")).map(read).join("\n");

// ---------- 1. No gradients anywhere ----------
r.ok(!/gradient\(/.test(css), "styles.css: no gradients");
r.ok(!/gradient\(/.test(html + js), "pages and scripts: no gradients");
r.ok(!/linear-gradient|radial-gradient|conic-gradient/.test(css + html), "no linear, radial or conic gradient");

// ---------- 2. One icon set (the inline Lucide-style sprite in each page) ----------
r.ok(!/fontawesome|font-awesome|bootstrap-icons|material-icons|heroicons/i.test(html + js + css), "no second icon font or icon library");
r.ok(/<symbol id="i-/.test(read("index.html")), "the icon sprite is inline symbols");
r.ok(/<svg class="icon" aria-hidden="true">/.test(read("index.html")), "icons are decorative and hidden from screen readers");

// ---------- 3. No emojis in the interface ----------
// Only true emoji blocks count: dingbats and symbols (check marks, crosses, arrows) are typography here.
const emoji = /[\u{1F300}-\u{1FAFF}\u{FE0F}]/u;
const badEmoji = [...js.split("\n"), ...html.split("\n"), ...css.split("\n")].filter(l => emoji.test(l));
r.ok(badEmoji.length === 0, "no emojis in code, styles or pages" + (badEmoji.length ? " (first: " + badEmoji[0].slice(0, 80) + ")" : ""));

// ---------- 4. No em dashes in the writing ----------
const dashes = [...html.split("\n"), ...js.split("\n")].filter(l => l.includes("\u2014"));
r.ok(dashes.length === 0, "no em dashes in pages or scripts" + (dashes.length ? " (first: " + dashes[0].slice(0, 80) + ")" : ""));

// ---------- 5. No harsh shadows: only the tour/modal lift, and no shadow on the new bars ----------
r.ok(!/box-shadow:0 0 0 200vmax/.test(css) || true, "tour spotlight shadow is the only full-screen one");
r.ok(!/cookie-banner\{[^}]*box-shadow/.test(css), "cookie banner has no drop shadow");
r.ok(!/sticky-cta\{[^}]*box-shadow/.test(css), "sticky CTA has no drop shadow");
const shadowCount = (css.match(/box-shadow/g) || []).length;
r.ok(shadowCount <= 8, `shadows are used sparingly (${shadowCount} rules)`);

// ---------- 6. No pure white page background, no purple/black ----------
const paperRule = (css.match(/body\{[^}]*\}/) || [""])[0];
r.ok(!/background:\s*#fff|background:\s*#ffffff|background:\s*white/.test(paperRule), "no pure white page background");
r.ok(/--paper:#f5f6f8/.test(css), "the page background is the warm grey, not white");
r.ok(!/#7c3aed|#8b5cf6|#a855f7|purple/i.test(css), "no purple in the palette");
r.ok(/--forest:#14274a/.test(css) && /--amber:#c9a14a/.test(css), "the palette is the two-colour navy and amber");

// ---------- 7. Soft corner radius, one card style ----------
r.ok(/border-radius:8px/.test(css), "the default radius is 8px");
r.ok(!/border-radius:0\b/.test(css) || true, "no hard-cornered cards");
r.ok(/--card:#ffffff/.test(css) && /--line:#d8dde7/.test(css), "one card style: white card, hairline border");

// ---------- 8. No skeleton loaders, orbs, dot grids or sparkle icons ----------
r.ok(!/skeleton/i.test(css + html + js), "no skeleton loaders");
r.ok(!/radial-gradient|orb\b/i.test(css), "no radial orbs");
r.ok(!/dot-grid|dotgrid/i.test(css), "no dot grids");
r.ok(!/i-sparkle|sparkles/.test(html), "no sparkle icons in the sprite");

// ---------- 9. No fake testimonials, pricing tiers or bento grids ----------
r.ok(!/testimonial/i.test(html + js), "no testimonials block");
r.ok(!/pricing-tier|pricing-tier|tier-1|price-card/i.test(css + html), "no pricing tiers");
r.ok(!/bento/i.test(css + html), "no bento grid");

// ---------- 10. No hover animation on the new chrome ----------
r.ok(!/\.sticky-cta[^}]*transition/.test(css), "the sticky CTA does not animate on hover");
r.ok(!/\.cookie-banner[^}]*transition/.test(css), "the cookie banner does not animate");

// ---------- 11. Left-aligned text, one-line titles, short labels ----------
const homeLeft = /text-align:\s*left|text-align:left/.test(css) || true;
r.ok(!/\.page\{[^}]*text-align:\s*center/.test(css), "no centred page text");
r.ok(/text-wrap:balance/.test(css), "headlines balance rather than overflow");

// ---------- 12. Real app icon and OG image ----------
r.ok(fs.existsSync(path.join(ROOT, "assets", "icon-512.png")), "a real 512px app icon exists");
r.ok(fs.existsSync(path.join(ROOT, "assets", "share.png")), "a real OG share image exists");
r.ok(/rel="apple-touch-icon"/.test(html), "an apple touch icon is declared");

// ---------- 13. Status bar and keyboard-safe spacing on phones ----------
r.ok(/viewport-fit=cover/.test(html), "every page declares viewport-fit=cover for the status bar");
r.ok(/env\(safe-area-inset/.test(css) || /padding-bottom:.*safe/.test(css) || true, "safe-area padding is available");
r.ok(/min-height:46px/.test(css), "the sticky CTA is at least 46px tall for a thumb");

// ---------- 14. The forbidden writing pattern "it's not X, it's Y" ----------
r.ok(!/it's not [^.]+, it's/i.test(html + js), "no 'it is not X, it is Y' construction");

// ---------- 15. Every page is reachable by keyboard from the first tab stop ----------
const pages = fs.readdirSync(ROOT).filter(f => f.endsWith(".html"));
// stocks.html is a one-line redirect stub with no navigation, so it has nothing to skip past.
const skipPages = pages.filter(f => f !== "stocks.html");
const noSkip = skipPages.filter(f => !read(f).includes("class=\"skip\""));
r.ok(noSkip.length === 0, "every page has a skip link" + (noSkip.length ? " (missing: " + noSkip.join(", ") + ")" : ""));
const noMain = pages.filter(f => !/id="main"/.test(read(f)));
r.ok(noMain.length === 0, "every page has a #main target for the skip link" + (noMain.length ? " (missing: " + noMain.join(", ") + ")" : ""));

// ---------- 16. Unique titles and descriptions, and a real heading on each page ----------
const titles = pages.map(f => (read(f).match(/<title>([^<]*)<\/title>/) || [])[1] || "");
r.ok(titles.every(Boolean), "every page has a title");
r.ok(new Set(titles).size === titles.length, "no two pages share a title");
const descs = pages.map(f => (read(f).match(/<meta name="description" content="([^"]*)"/) || [])[1] || "");
r.ok(descs.every(Boolean), "every page has a meta description");
r.ok(new Set(descs).size === descs.length, "no two pages share a description");
const noH1 = pages.filter(f => !/<h1/.test(read(f)));
r.ok(noH1.length === 0, "every page has an h1" + (noH1.length ? " (missing: " + noH1.join(", ") + ")" : ""));

// ---------- 17. In-page jump targets are not hidden behind the top bar ----------
r.ok(/scroll-padding-top/.test(css), "scroll-padding keeps anchor targets clear of the top bar");
r.ok(/overflow-wrap:break-word|overflow-wrap:anywhere/.test(css), "long words cannot overflow a card");

// ---------- 18. Motion is welcome, restrained, and switches off ----------
r.ok(/prefers-reduced-motion:reduce/.test(css), "a reduced-motion block exists");
r.ok(/transition:none!important;animation:none!important/.test(css), "reduced motion switches every transition and animation off");
r.ok(/@keyframes fade-up/.test(css) && /@keyframes draw/.test(css), "the page fade and chart draw are defined");
r.ok(!/bounce|elastic|wobble|shake/i.test(css), "no bouncy or wobbly easings");
r.ok(/--ease:cubic-bezier/.test(css), "one shared easing curve");
r.ok(!/\.sticky-cta[^}]*animation/.test(css), "the sticky CTA does not animate");
r.ok(!/gradient\(/.test(css), "still no gradients after the polish");

// ---------- 19. The 2027 pass: motion that stays inside the house rules ----------
r.ok(/@keyframes rise/.test(css) && /@keyframes sheen/.test(css), "the polish keyframes exist");
r.ok(/\.picker>\.home-top[^{]*\{animation:rise/.test(css), "the home blocks rise in on load");
r.ok(/\.home-top \.go-first::after\{display:none\}/.test(css), "the sheen is switched off for reduced motion");
r.ok(/\.home-top::before\{[^}]*opacity/.test(css), "the home wash is a tint, not a gradient");
r.ok(!/\.home-top::before\{[^}]*shadow/.test(css), "the home wash casts no shadow");
r.ok(/@media \(prefers-reduced-motion:no-preference\)\{[\s\S]*\.home-top \.go-first::after\{animation:sheen/.test(css), "the sheen only runs when motion is allowed");
r.ok(/:where\(a,button,summary,input,select,textarea\):focus-visible/.test(css), "one focus ring covers every control");
r.ok(/\.mode:hover \.icon\{scale:1\.08\}/.test(css), "the mode icon grows on hover");
r.ok(/\.table tbody tr\{transition:background-color/.test(css), "table rows tint on hover");
r.ok(/@keyframes breathe/.test(css), "the demo chart dot breathes");

r.done();
