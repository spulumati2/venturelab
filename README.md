# VentureLab
A free investing game: venture capital, stocks, bonds, crypto, currencies and commodities, real estate, and options and futures. Spanish text is in `es.js`, swapped in by `lang.js`; add an entry there when you add English text. Market modes share `market.html` and `market.js`; each one is a file in `modes/`. Plain HTML, CSS and JavaScript with no build step.

## Turn on the AI chat (free Cloudflare plan)
The chat works without this, using a few built-in answers.
1. Sign in at dash.cloudflare.com and create a Worker (start from the Hello World template).
2. Replace its code with `worker/ai-mentor.js` and deploy.
3. In the Worker's settings, add a **Workers AI** binding named `AI`, then deploy again.
4. Copy the Worker's `https://...workers.dev` address into `config.js`.

The Worker only answers the addresses in `ALLOWED`. Add yours if the site moves.
The free plan has a daily limit; when it runs out the chat falls back to built-in answers.

## Turn on accounts (optional, free)
1. In the Cloudflare dashboard, open **Storage & Databases → D1** and create a database named `venturelab`.
2. Open the same Worker, then **Settings → Bindings → Add → D1 database**. Name the binding `DB` and pick `venturelab`.
3. Replace the Worker's code with `worker/ai-mentor.js` and deploy.

The tables are created on first use. The account button only appears once this is done.
Stay on the free plan: if a daily limit is reached, saving pauses and guest play carries on.

## Publish
The live site is https://venturelab.pages.dev/ on Cloudflare Pages. Merging into `main` publishes it, with no build step.

## Good to know
Educational simulation, not investment advice. Progress is saved in your browser, and also to your account if you make one. Fonts are Fraunces and Source Sans 3 (licenses in `assets/fonts`); icons are from Phosphor (MIT license).

## Beginner and Advanced

A switch on each game screen. Advanced adds company report cards, limit and stop orders, a portfolio scorecard, an options payoff chart and follow-on investing in startups. Both levels have dividends, a note on each order, spreadsheet downloads and the Money basics page (`basics.html`). Check the figures in `basics.js` each November, when the IRS announces new limits.

## Daily update

`.github/workflows/weekly.yml` runs every day. It runs `scripts/weekly.mjs`, which writes `weekly.json`: made-up headlines from `scripts/headlines.mjs`, one new startup, and the latest 2-year and 10-year rates from the US Treasury. To run it now, open the Actions tab, pick "Daily market update" and press Run workflow. If the file is older than today (the timer was late or failed), the game works out the same day's headlines itself from `scripts/build.mjs`. Treasury rates are published on business days only, so weekends keep Friday's.

Prices also move in the browser: one step for each day since the last visit, weekends included. Real markets close on weekends; the game keeps going so there is always something new. Every market takes orders any day.

## Tests

They run on GitHub after every push (Actions tab). To run them yourself: `node tests/money.js`, `node --experimental-sqlite tests/worker.mjs`, `python tests/pages.py` and `python tests/use.py` (the last two need Playwright).

## Licence

See `LICENSE`. Free to play and to use in class; copying or republishing the code needs permission.
