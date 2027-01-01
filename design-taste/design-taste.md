# Design taste for VentureLab

Read this before any design work on this site. It is the house style, written down so
the next change matches the ones before it instead of drifting.

Last updated: 2027-01-01

## The short version

VentureLab should read like a well-set reference book, not like a product landing page.
Quiet paper, one deep blue, one gold, a serif for headings, a plain sans for everything
else. Nothing shouts. The pleasure comes from spacing and from type that is set properly.

## Palette

| Name | Light | Dark | Used for |
| --- | --- | --- | --- |
| Paper | `#f5f6f8` | `#0d1220` | page background. Never pure white |
| Card | `#ffffff` | `#151c2e` | panels on the paper |
| Ink | `#14203a` | `#e8ecf5` | body text |
| Soft | `#525d75` | `#9aa6bd` | secondary text, captions |
| Line | `#d8dde7` | `#27314a` | hairlines, borders, table rules |
| Forest | `#14274a` | `#14274a` | the one deep blue: mode cards, brand |
| Forest ink | `#f2f4f9` | `#f2f4f9` | text on forest |
| Amber | `#c9a14a` | `#c9a14a` | the one accent: focus ring, hover hairline, CTA |
| Amber ink | `#171204` | `#171204` | text on amber |
| Tint | `#e9ecf3` | `#1b2338` | hover rows, soft washes |
| Good | `#1b6b45` | same | gains, success |
| Bad | `#a5342b` | same | losses, errors |
| Mixed | `#80600f` | same | warnings |

Both the light block and the dark block must be changed together: dark mode is defined
twice, once under `:root[data-theme="dark"]` and once under
`@media (prefers-color-scheme:dark)` for visitors who never touched the toggle.

Two colours carry meaning, and only these two: forest blue is structure, amber is
attention. If a new element needs a colour it does not have, it is usually asking for
spacing instead.

## Type

- **Headings:** Fraunces, weight 600, tight tracking (`.028em` to `.034em`), line-height
  near 1.05. Serif headings against sans body is the whole voice of the site.
- **Everything else:** Inter, 16px, line-height 1.65, weights 400 to 650 only.
- Numbers in tables, charts and calculators use `font-variant-numeric: tabular-nums` so
  columns line up.
- No third font. No display font for a "fun" section. No letter-spaced all-caps beyond
  the small table headers that already exist.

## Layout and spacing

- One column of readable width. Body copy never runs wider than about 33em.
- Content sits in `.panel` cards on the paper, radius 14px, hairline border, no shadow.
- Page rhythm comes from gaps of 20 to 40px, not from boxes inside boxes.
- Everything is left-aligned. No centred text blocks.
- Mobile breakpoints already exist at 860px, 700px and 560px. New work uses them rather
  than inventing another one.

## Motion

- One shared easing curve, `--ease: cubic-bezier(.22,.61,.36,1)`, and two timings,
  `--fast: 140ms` and `--slow: 340ms`. Nothing else.
- Motion is a fade or a 10 to 16px rise. Small hover lifts of 1 to 2px are fine.
- Every animation lives inside `@media (prefers-reduced-motion:no-preference)`, and the
  reduce block at the bottom of the stylesheet switches all of it off.
- No bouncing, wobbling or elastic curves, and no looping animation on anything a
  visitor has to read.

## Icons and images

- One icon set only: the inline SVG sprite at the top of each page, 24px grid, stroke
  based, referenced with `<use href="#i-name">`. A new icon is a new `<symbol>` in that
  sprite, drawn to the same weight, never a second library.
- Every image has real alt text. Decorative marks are `aria-hidden="true"`.
- Share image is `assets/share.png`; favicon is `assets/icon.svg` with a 180px PNG
  fallback.

## Five things to avoid

1. Gradients. Not as a background, not on a button, not behind a headline.
2. Drop shadows that you can see. Hairlines and tints do the work instead.
3. Pure white pages and pure black text. Paper and ink are both slightly off.
4. Emoji used as icons, and any icon that is not from the sprite.
5. The template shapes: bento grids, three pricing tiers, fake testimonials, terminal
   windows, skeleton loaders, checkmark bullet lists, "it is not X, it is Y" headlines.

## How this file gets used

`tests/design.js` enforces most of the list above automatically, so a change that breaks
the house style fails the test run rather than shipping. When a new rule is agreed, add
it to that file in the same commit as the change that follows it.
