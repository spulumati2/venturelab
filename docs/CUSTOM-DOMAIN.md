# Custom domain and SSL for VentureLab

Cloudflare Pages gives every project a `*.pages.dev` address and an automatic HTTPS certificate.
A custom domain is optional. Everything below is on Cloudflare's **free** plan: the certificate is free
(Cloudflare issues and renews it for you), and no paid add-on is needed. The only thing that can cost
money is buying the domain name itself, from Cloudflare Registrar or any other registrar.

Two things to know before you start, from Cloudflare's own docs:

- **Universal SSL is free and covers your apex domain and first-level subdomains** (`example.com`,
  `www.example.com`). A deeper name such as `app.example.com` also works on the free plan; a wildcard
  (`*.example.com`) cannot be added to a Pages project.
- **Advanced Certificates ($10/month) cannot be used with Cloudflare Pages** and you do not need them.
  If your domain has CAA records that block Cloudflare, add `letsencrypt.org`, `pki.goog` and `ssl.com`
  as allowed CAs, or the certificate will not be issued.
- The certificate is validated over `http://<domain>/.well-known/acme-challenge/*`. If you put a Cloudflare
  Access policy or a Worker on the domain first, that path must stay open or validation will never finish.
- A `*.pages.dev` subdomain cannot be renamed. If you want a different one, that means a new project; a
  custom domain is the simpler route.

## What you need

1. A domain name you own (for example `venturelab.example`).
2. The Cloudflare account that owns the `venturelab` Pages project.

## Steps in the Cloudflare dashboard (about 5 minutes)

1. Sign in at https://dash.cloudflare.com and pick your account.
2. If the domain is not on Cloudflare yet: **Add a domain** -> type it -> choose the **Free** plan -> copy the
   two nameservers it shows into your registrar's nameserver settings. Wait for it to become **Active**
   (usually minutes, up to a day). An apex domain such as `example.com` must be a Cloudflare zone, so this
   step is required for it.
3. Open **Workers & Pages** -> the **venturelab** project -> **Custom domains** -> **Set up a domain**.
4. Type the domain (for example `venturelab.example`) and press **Continue**, then **Activate domain**.
   Cloudflare creates the `CNAME` record for you. Do not add that record by hand first: a hand-made CNAME
   pointing at a Pages project before the domain is attached gives a 522 error.
5. Repeat for `www.venturelab.example` if you want both to work. Pick one as the main address and let
   Cloudflare redirect the other to it.
6. Wait for the status to change from **Verifying** to **Active**. The certificate is issued automatically and
   renews on its own. HTTPS is on by default; turn on **Always Use HTTPS** under SSL/TLS -> Edge Certificates.
7. Optional: to send visitors who still arrive on `venturelab.pages.dev` to the new domain, add a
   **Bulk Redirect** rule (301, subpath matching on) from `venturelab.pages.dev` to your domain. Leaving
   it out is fine too; both addresses serve the site.

## Then tell the site its new address

The site's canonical links, sitemap, robots.txt, Open Graph tags and the Worker's origin allow-list all
name the current host. After the domain is active, change them in one pass:

```sh
node scripts/domain.mjs your-domain.example
```

That rewrites `venturelab.pages.dev` to the new host in every page, the sitemap, robots.txt, the tests
and the Worker's `ALLOWED` list, then run:

```sh
node tests/unit.js && node tests/smoke.js && node tests/regression.js
```

and publish with `node scripts/commit.mjs "Point the site at the custom domain"`.

The old `*.pages.dev` address keeps working, so nothing breaks while DNS settles.

## If you would rather not have a custom domain

Nothing is missing: `https://venturelab.pages.dev` already has a valid certificate, is served over HTTPS,
redirects plain HTTP to HTTPS with a 301, and `_headers` sets HSTS. Skip this page entirely.

Checked on the live site: `http://venturelab.pages.dev/` answers `301` to `https://`, and the HTTPS
response carries `Strict-Transport-Security`, `Content-Security-Policy`, `X-Content-Type-Options: nosniff`
and `X-Frame-Options: DENY`.
