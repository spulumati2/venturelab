# Design taste for VentureLab

Read this before any design work on this site. It is the house style, written down so
the next change matches the ones before it instead of drifting.

Last updated: 2027-01-01

## The short version

VentureLab should read like a well-set reference book, not like a product landing page.
Quiet paper, one deep cobalt for big blocks, one cobalt blue for actions, a serif for headings, a plain sans for everything
else. Nothing shouts. The pleasure comes from spacing and from type that is set properly.

## Palette

| Name | Light | Dark | Used for |
| --- | --- | --- | --- |
| Paper | `#f4f5f3` | `#0c0e14` | page background. Never pure white |
| Card | `#fbfbfa` | `#141722` | panels on the paper |
| Ink | `#111522` | `#e8eaf1` | body text |
| Soft | `#4f576a` | `#a3a9b8` | secondary text, captions |
| Line | `#d5d8de` | `#2a2f3e` | hairlines and borders |
| Forest (the variable name) | `#14228a` | `#111c5c` | deep cobalt: home hero, sidebar, mode cards |
| Amber (the variable name) | `#2743d0` | `#93a7ff` | the one accent: buttons and focus ring |
| Tint | `#e7eaf4` | `#1b2033` | soft washes |
| Good | `#1b6b45` | `#6fcf9b` | gains only |
| Bad | `#a5342b` | `#f08b7c` | losses only |

Green and red only ever mean up and down. Dark mode is defined twice in `styles.css`;
change both together.

## Type

- **Headings:** Fraunces, weight 600, tight tracking, line-height near 1.05.
- **Everything else:** Source Sans 3, 16px, weights 400 to 650.
- Numbers in tables, charts and calculators use `tabular-nums`.

## Layout and spacing

- One column of readable width. Body copy never runs wider than about 33em.
- Content sits in `.panel` cards on the paper, radius 3px, hairline border, no shadow.
- Page rhythm comes from gaps of 20 to 40px, not from boxes inside boxes.
- Everything is left-aligned. No centred text blocks.
- Mobile breakpoints already exist at 860px, 700px and 560px. New work uses them rather
  than inventing another one.

## Motion

- No hover effects, no entrance animations, no shine or looping decoration. The one
  exception: a price chart may draw its line when it appears and when new data arrives.
- A press answers at once: a slight scale in 100ms.
- Reduced motion switches it off.

## Icons and images

- One icon set only: Phosphor, as an inline SVG sprite at the top of each page, 256 grid, filled,, referenced with `<use href="#i-name">`. A new icon is a new `<symbol>` in that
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
   windows, checkmark bullet lists, "it is not X, it is Y" headlines.

## How this file gets used

`tests/design.js` enforces most of the list above automatically, so a change that breaks
the house style fails the test run rather than shipping. When a new rule is agreed, add
it to that file in the same commit as the change that follows it.

Slow data (live exchange rates) shows a placeholder while it loads. Scripts live in files,
never inline: the security policy blocks inline scripts.
