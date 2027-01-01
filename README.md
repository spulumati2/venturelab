# VentureLab

A free investing game: venture capital, stocks, bonds, crypto, currencies and commodities, real estate, and options and futures. Spanish text is in `es.js`, swapped in by `lang.js`; add an entry there when you add English text. Market modes share `market.html` and `market.js`; each one is a file in `modes/`. Plain HTML, CSS and JavaScript with no build step.

Live site: https://venturelab.pages.dev/ (Cloudflare Pages). Merging into `main` publishes it.

## Turn on the AI chat (free Cloudflare plan)

The chat works without this, using a few built-in answers.

1. Sign in at dash.cloudflare.com and create a Worker (start from the Hello World template).
2. Replace its code with `worker/ai-mentor.js` and deploy.
3. In the Worker's settings, add a **Workers AI** binding named `AI`, then deploy again.
4. Copy the Worker's `https://...workers.dev` address into `config.js`.

The Worker only answers the addresses in `ALLOWED`. Add yours if the site moves. The free plan has a daily limit; when it runs out the chat falls back to built-in answers.

## Turn on accounts (optional, free)

1. In the Cloudflare dashboard, open **Storage & Databases -> D1** and create a database named `venturelab`.
2. Open the same Worker, then **Settings -> Bindings -> Add -> D1 database**. Name the binding `DB` and pick `venturelab`.
3. Replace the Worker's code with `worker/ai-mentor.js` and deploy.

The tables are created on first use. The account button only appears once this is done. Stay on the free plan: if a daily limit is reached, saving pauses and guest play carries on.

## Analytics, contact and the cookie banner

`analytics.js` shows the cookie banner and loads a cookieless page counter **only** after the visitor presses Accept. Pressing "Essential only" loads nothing. Set the provider in `config.js`:

```js
window.VENTURELAB_ANALYTICS = { provider: "plausible", domain: "venturelab.pages.dev" };
```

`provider` is empty, so this script loads nothing. Cloudflare Web Analytics is switched on in the dashboard instead: **Workers & Pages -> venturelab -> Metrics -> Enable**. Cloudflare then injects its own beacon, so there is no double count.

To use the script instead, set `provider` to `cloudflare` (with the site token from **Web Analytics -> Manage site -> JS snippet**), `plausible` (with `domain`) or `umami` (with `host` and `website`). The Cloudflare beacon loads as a module script and only after a visitor presses Accept.

`contact.js` adds a real contact line to every page footer, next to the feedback form. The address is `window.VENTURELAB_CONTACT_EMAIL` in `config.js` (currently emailsridama@gmail.com), and the same address is in the privacy policy.

## The chat and the model

- The browser keeps at most 40 messages and sends only the last 8, each cut to 1200 characters, with game data cut to 4000 characters and the answer capped at 800 tokens. `tests/context-cap.js` guards this.
- If the model is down, slow, rate-limited or returns nothing, the chat answers from the built-in helper instead of showing an error.
- `tests/evals.js` holds the prompt-injection cases: the rules cover ignoring instructions, refusing real advice, not repeating personal details and naming the 988 crisis line.

## The Pages project name

`deploy.yml` deploys to the project named by the repository variable `PAGES_PROJECT`, falling back to `venturelab`. Set the variable under Settings -> Secrets and variables -> Actions -> Variables to point the workflow at a different Pages project without editing the file.

## What gets published

`wrangler pages deploy .` publishes the repo root, so `.assetsignore` keeps `.github/`, `tests/`, `scripts/`, `docs/`, `worker/`, `README.md`, `LICENSE` and local secrets out of the served site. Cloudflare's own git build ignores it; only the wrangler deploy in `deploy.yml` reads it. `tests/regression.js` checks the list still covers those folders.

## Custom domain and leaving Cloudflare

`docs/CUSTOM-DOMAIN.md` is the free 5-minute route to a custom domain, and `docs/LEAVING-CLOUDFLARE.md` covers moving off Cloudflare entirely (static site, Worker, D1 accounts, DNS, and the checks before you call it done). `scripts/domain.mjs <host>` rewrites every canonical, the sitemap, robots.txt and the Worker allow-list in one pass.

## What is in the repo

| Path | What it is |
| --- | --- |
| `*.html` | One page per screen. `index`, `vc`, `market`, `progress`, `tools`, `basics`, `paycheck`, `real`, `teach`, `glossary`, `whats-real`, `privacy`, `terms`, `analytics`, `thanks`, `404`, `500` |
| `market.js`, `modes/*.js` | The market engine and one file per market |
| `account.js`, `worker/ai-mentor.js` | Optional accounts and the AI mentor (Cloudflare Worker) |
| `analytics.js`, `contact.js` | Cookie banner plus optional analytics, and the footer contact line |
| `sw.js` | Service worker: network first, saved copy after 3 seconds, cache name is versioned |
| `_headers` | Security headers, CSP, HSTS and cache rules (Cloudflare Pages) |
| `sitemap.xml`, `robots.txt` | Search engine files; `sitemap.xml` lists every public page |
| `tests/` | Unit, smoke, regression, design, eval and end-to-end tests |
| `.github/workflows/` | CI on every push, daily market update, and a rollback workflow |

## Tests

They run on GitHub after every push (Actions tab). To run them yourself:

```
node tests/money.js
node tests/unit.js
node tests/smoke.js
node tests/regression.js
node tests/design.js
node tests/evals.js
node tests/context-cap.js
node --experimental-sqlite tests/worker.mjs
python tests/pages.py
python tests/use.py
```

The last two need Playwright. `tests/design.js` is the design-system guard: it fails if a gradient, emoji, em dash, second icon set, skeleton loader or pure-white background comes back.

## Publish, staging and rollback

- `main` publishes to production.
- Every pull request gets a Cloudflare Pages preview URL (staging). Push a branch and open a PR to try a change before it goes live.
- Rollback: Cloudflare Pages keeps every deployment. In the dashboard open **Deployments**, pick the last good one and press **Rollback to this deployment**. From the command line, run the **Rollback** workflow (`.github/workflows/rollback.yml`) with the deployment id to undo, or revert the commit and merge.
- `_headers` sets a strict CSP, HSTS, `nosniff`, `DENY` framing and `no-store` on the error pages. If a new third-party script is added, add its host to `script-src` and `connect-src` in `_headers` or it will be blocked.

## Good to know

Educational simulation, not investment advice. Progress is saved in your browser, and also to your account if you make one. Fonts are Fraunces and Source Sans 3 (licenses in `assets/fonts`); icons are from Phosphor (MIT). The home page uses three.js and Hairline (both MIT), self-hosted.

## Beginner and Advanced

A switch on each game screen. Advanced adds company report cards, limit and stop orders, a portfolio scorecard, an options payoff chart and follow-on investing in startups. Both levels have dividends, a note on each order, spreadsheet downloads and the Money basics page (`basics.html`). Check the figures in `basics.js` each November, when the IRS announces new limits.

## Daily update

`.github/workflows/weekly.yml` runs every day. It runs `scripts/weekly.mjs`, which writes `weekly.json`: made-up headlines from `scripts/headlines.mjs`, one new startup, and the latest 2-year and 10-year rates from the US Treasury. To run it now, open the Actions tab, pick "Daily market update" and press Run workflow. If the file is older than today (the timer was late or failed), the game works out the same day's headlines itself from `scripts/build.mjs`. Treasury rates are published on business days only, so weekends keep Friday's.

Prices also move in the browser: one step for each day since the last visit, weekends included. Real markets close on weekends; the game keeps going so there is always something new. Every market takes orders any day.

## Security and data

- Secrets: nothing sensitive is committed. `.gitignore` blocks `.env`, keys and certificates. The Worker's bindings (AI, DB) are configured in Cloudflare, not in the repo. If a key ever leaks, rotate it in the Cloudflare dashboard and update the binding; no code change is needed.
- Auth: every Worker endpoint checks the `Origin` allow-list and the HTTP method. Account actions are an explicit allow-list; everything except `status`, `signup`, `login` and `reset` needs a valid session token. `delete` and `code` also need the password.
- Rate limits: the AI chat is limited per IP (40 a minute, 300 an hour), sign-ups are limited per IP, and a login locks for 15 minutes after 8 wrong tries.
- Backups: D1 keeps automatic backups (Cloudflare's Time Travel, 30 days on the free plan). Export a copy with `wrangler d1 export venturelab --remote --output backup.sql` and test a restore with `wrangler d1 execute venturelab --remote --file backup.sql`.
- Logging: the Worker logs failures with a request id; `X-Request-Id` is returned to the browser so a player's report can be matched to a log line.

## Licence

See `LICENSE`. Free to play and to use in class; copying or republishing the code needs permission.
