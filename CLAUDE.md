# Notes for any AI working in this repo

Read `design-taste/design-taste.md` before any design work. It is the house style for
VentureLab: the palette, the type pairing, the spacing rules, the motion rules and the
five things to avoid. `tests/design.js` enforces most of it, so a change that breaks the
style fails the test run instead of shipping.

## What this project is

A static site for learning investing: plain HTML, CSS and one small script per page. No
build step, no bundler, no framework, no Node dependencies. Cloudflare Pages serves it at
https://venturelab.pages.dev. The AI mentor chat runs on a separate Cloudflare Worker
(`worker/ai-mentor.js`).

## How to make a change

1. Edit the file.
2. Run the tests: `node tests/unit.js`, `node tests/smoke.js`, `node tests/regression.js`,
   `node tests/design.js`, `node tests/evals.js`, `node tests/context-cap.js`.
3. If a page is new, add it to `scripts/site-files.mjs`, to `sitemap.xml`, and give it a
   unique title and description. `tests/regression.js` checks all three.
4. Commit through `scripts/commit.mjs`, which uses the GitHub API. There is no local git
   in this environment.

## Rules that are not negotiable

- Only the files listed in `scripts/site-files.mjs` are published. Repo tooling must
  never reach the public site.
- No secrets in the repo. Cloudflare and GitHub values live in repository secrets.
- Every page: skip link, `lang`, viewport with `viewport-fit=cover`, theme-colour meta,
  canonical, OG tags including `og:image`, and alt text on every image.
- Animations respect `prefers-reduced-motion`.
- The five design bans in the taste file are enforced by tests. Do not work around them.
