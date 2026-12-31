# Custom domain and SSL for VentureLab

Cloudflare Pages gives every project a `*.pages.dev` address and an automatic HTTPS certificate.
A custom domain is optional. Everything below is on Cloudflare's **free** plan: the certificate is free
(Cloudflare issues and renews it for you), and no paid add-on is needed. The only thing that can cost
money is buying the domain name itself, from Cloudflare Registrar or any other registrar.

## What you need

1. A domain name you own (for example `venturelab.example`).
2. The Cloudflare account that owns the `venturelab` Pages project.

## Steps in the Cloudflare dashboard (about 5 minutes)

1. Sign in at https://dash.cloudflare.com and pick your account.
2. If the domain is not on Cloudflare yet: **Add a domain** -> type it -> choose the **Free** plan -> copy the
   two nameservers it shows into your registrar's nameserver settings. Wait for it to become **Active**
   (usually minutes, up to a day).
3. Open **Workers & Pages** -> the **venturelab** project -> **Custom domains** -> **Set up a domain**.
4. Type the domain (for example `venturelab.example`) and press **Continue**. Cloudflare offers to add the
   `CNAME` record for you; accept it.
5. Repeat for `www.venturelab.example` if you want both to work. Pick one as the main address and let
   Cloudflare redirect the other to it.
6. Wait for the status to change from **Pending** to **Active**. The certificate is issued automatically and
   renews on its own. HTTPS is on by default; turn on **Always Use HTTPS** under SSL/TLS -> Edge Certificates.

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
and `_headers` sets HSTS. Skip this page entirely.
