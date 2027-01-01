# Taking VentureLab off Cloudflare

The site is plain HTML, CSS and JavaScript with no build step, so moving it is mostly copying files and
re-pointing DNS. Two things on Cloudflare are not files and need their own answer: the **Worker** (the AI
chat and accounts) and the **D1 database** (accounts).

Read the whole page before starting. The order below keeps the site up the entire time.

## 1. What lives where today

| Piece | Where it is now | Moving it |
| --- | --- | --- |
| Pages | Cloudflare Pages, `venturelab.pages.dev` | copy the folder to the new host |
| AI chat + accounts | `worker/ai-mentor.js`, a Cloudflare Worker | port to the new host's function, or keep on Cloudflare |
| Accounts database | D1 database named `venturelab` | export with `wrangler d1 export`, import at the new host |
| Analytics | Cloudflare Web Analytics (dashboard injection) | new host's analytics, or keep the beacon |
| DNS and certificate | Cloudflare (only if you bought a custom domain) | the new host or its registrar |

## 2. Pick the new host first

Any static host works. In rough order of how little changes:

- **Netlify** or **Vercel**: free tier, a `git push` deploys, and both have functions for the Worker. Netlify
  Functions and Vercel Functions are the closest match to a Cloudflare Worker.
- **GitHub Pages**: free, and the site is already a GitHub repo. No functions, so the AI chat and accounts
  would have to stay on Cloudflare or move elsewhere.
- **Any VPS or shared host**: copy the folder into the web root. You then own TLS and caching yourself.

The free tiers all cap bandwidth and function invocations. The limits change, so check the host's pricing
page on the day you move rather than trusting a number here.

## 3. Move the static site

1. Clone the repo, or download it as a zip from GitHub.
2. Copy everything except `.github/`, `tests/`, `scripts/`, `docs/`, `worker/` and `README.md` into the new
   host's publish folder. Those are not needed to serve the site.
3. Keep `_headers` if the new host reads it (Netlify does). Otherwise set the same headers by hand:
   - `Content-Security-Policy` (copy the value from `_headers`)
   - `Strict-Transport-Security: max-age=31536000; includeSubDomains`
   - `X-Content-Type-Options: nosniff`
   - `X-Frame-Options: DENY`
   - `Cache-Control: no-store` on `404.html` and `500.html`
4. Add the 404 rule: serve `404.html` for any unknown path, with a real 404 status.
5. `_redirects` is not used, so there is nothing else to port. Cloudflare's clean-URL behaviour (a 308 from
   `/vc.html` to `/vc`) is not universal: check that `/vc.html` and `/market.html?m=stocks` both answer 200
   on the new host before you move DNS.

## 4. Move the Worker

The Worker is one file, `worker/ai-mentor.js`, with two bindings: `AI` (Workers AI) and `DB` (D1).

- **If the new host has functions** (Netlify, Vercel): the file is already a `fetch(request, env)` handler, so
  it ports almost unchanged. You need to replace the two bindings:
  - `env.AI.run(...)` becomes a call to a model provider's HTTP API. That costs money unless you use a free
    tier, and it needs a key in the host's environment variables.
  - `env.DB.prepare(...)` becomes the host's database client (Postgres, SQLite or their managed store). The
    two tables are in the `TABLES` array at the top of the file.
- **If you would rather not port it**: keep the Worker on Cloudflare. A Worker stays on the free plan, and the
  site on another host can still call it. Change `VENTURELAB_AI_URL` in `config.js` only if the Worker's
  address changes, and add the new site host to `ALLOWED` in `worker/ai-mentor.js` (otherwise every request
  is refused with 403).

Either way, `ALLOWED` is the list of origins allowed to call the Worker. A new domain means a new entry.

## 5. Move the accounts database

```sh
wrangler d1 export venturelab --remote --output=venturelab.sql
```

That writes every row. On the new host, run the same `CREATE TABLE` statements (they are in `TABLES` in
`worker/ai-mentor.js`) and import the data. Passwords and recovery codes are stored as salted SHA-256
hashes, so they carry over and players keep their logins. Session tokens expire on their own within 90 days.

Do this **before** you switch DNS, and check a login on the new host with a test account. Keep the export
until you are sure: it is the only copy of the accounts.

## 6. Switch DNS

1. Lower the TTL on the records you are about to change to 300 seconds, a day ahead if you can.
2. Point the domain at the new host as its dashboard tells you to.
3. Watch the certificate: the new host must issue its own TLS certificate. Cloudflare's certificate does not
   follow the domain.
4. Leave the old Cloudflare deployment in place for a few days. If something is wrong, point DNS back.

## 7. Update the site's own references

The canonical links, `og:url`, sitemap, `robots.txt`, the JSON-LD block, the tests and the Worker's
`ALLOWED` list all name the current host. One command rewrites them:

```sh
node scripts/domain.mjs your-new-host.example
node tests/unit.js && node tests/smoke.js && node tests/regression.js
node scripts/commit.mjs "Point the site at the new host"
```

Then resubmit `sitemap.xml` in Google Search Console, because the URLs changed.

## 8. What to check before you call it done

- `/`, `/vc.html`, `/market.html?m=stocks`, `/privacy.html`, `/terms.html` all answer 200.
- An unknown URL answers 404 with the custom page.
- `http://` redirects to `https://`.
- The AI chat answers (it falls back to the built-in helper if the model is unreachable, so an answer alone
  does not prove the model is wired up: check the network tab).
- Sign up, log out, log back in, then delete the account.
- The sitemap and robots.txt are served at the new host.
