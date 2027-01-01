// Line drawings for the market list on the home page, from Hairline (MIT). Built into ../../figures.js.
import { branches, terrain, riffle, vault, turntable, elevator, sieve } from "@lucasmarkes/hairline";

const FIGURES = [branches, terrain, riffle, vault, turntable, elevator, sieve];
document.querySelectorAll("#modes .mode").forEach((card, i) => {
  if (!FIGURES[i]) return;
  const box = document.createElement("div");
  box.className = "figure";
  card.prepend(box);
  // The card's own words say what it is, so the drawing is hidden from screen readers.
  box.setAttribute("aria-hidden", "true");
  FIGURES[i](box, { intensity: .4 });
  box.querySelectorAll("[tabindex]").forEach(el => el.setAttribute("tabindex", "-1"));
});
