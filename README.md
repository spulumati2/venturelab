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

## Publish
GitHub → Settings → Pages → Deploy from a branch → `main`, `/(root)`.

## Good to know
Educational simulation, not investment advice. Progress is saved in your browser. Fonts are Fraunces and Inter (licenses in `assets/fonts`); icons are from Lucide (ISC license).
