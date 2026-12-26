// First-visit walkthrough: dims the page, lights up one thing at a time and says what it is for.
const Tour = (() => {
  const KEY = k => "venturelab-tour-" + k;
  let box, steps, at, done;

  const visible = sel => sel && [...document.querySelectorAll(sel)].find(e => e.getClientRects().length);

  function place() {
    const [sel] = steps[at], target = visible(sel), spot = box.querySelector(".spot"), card = box.querySelector(".tour-card");
    spot.hidden = !target;
    box.classList.toggle("plain", !target);
    card.style.top = card.style.bottom = "";
    if (!target) return;
    target.scrollIntoView({ block: "center", inline: "nearest" });
    const pad = 6, h = card.offsetHeight + 16;
    let r = target.getBoundingClientRect();
    let top = Math.max(4, r.top - pad), bottom = Math.min(innerHeight - 4, r.bottom + pad);
    // Put the card beside the lit area. If there is no room, show the start of the area with the card under it.
    if (innerHeight - bottom >= h) card.style.top = bottom + 12 + "px";
    else if (top >= h) card.style.bottom = innerHeight - top + 12 + "px";
    else {
      target.scrollIntoView({ block: "start", inline: "nearest" });
      r = target.getBoundingClientRect();
      top = Math.max(4, r.top - pad); bottom = Math.min(r.bottom + pad, innerHeight - h - 8);
      card.style.bottom = "12px";
    }
    Object.assign(spot.style, { top: top + "px", left: Math.max(4, r.left - pad) + "px", width: Math.min(innerWidth - 8, r.width + pad * 2) + "px", height: Math.max(28, bottom - top) + "px" });
  }

  function show(i) {
    at = i;
    const [, title, text] = steps[i], last = i === steps.length - 1;
    box.querySelector("h2").textContent = title;
    box.querySelector("p").textContent = text;
    box.querySelector(".tour-count").textContent = `${i + 1} of ${steps.length}`;
    box.querySelector("[data-tour=back]").hidden = i === 0;
    box.querySelector("[data-tour=skip]").hidden = last;
    box.querySelector("[data-tour=next]").textContent = last ? "Start playing" : "Next";
    place();
    box.querySelector("[data-tour=next]").focus({ preventScroll: true });
  }

  const finish = () => { done(); box.close(); };

  function start(key, list) {
    if (box?.open) return;
    steps = list;
    done = () => { try { localStorage.setItem(KEY(key), "1"); } catch {} };
    if (!box) {
      box = document.createElement("dialog");
      box.className = "tour";
      box.setAttribute("aria-labelledby", "tourTitle");
      box.innerHTML = `<div class="spot"></div><div class="tour-card"><h2 id="tourTitle"></h2><p></p><div class="tour-foot"><span class="tour-count soft"></span><span class="tour-buttons"><button type="button" class="ghost" data-tour="skip">Skip</button><button type="button" class="secondary" data-tour="back">Back</button><button type="button" class="primary" data-tour="next">Next</button></span></div></div>`;
      document.body.append(box);
      box.addEventListener("click", e => {
        const what = e.target.closest("[data-tour]")?.dataset.tour;
        if (what === "next") at === steps.length - 1 ? finish() : show(at + 1);
        if (what === "back") show(at - 1);
        if (what === "skip") finish();
      });
      box.addEventListener("close", () => { done(); scrollTo(0, 0); }); // also covers the Escape key
      addEventListener("resize", () => box.open && place());
    }
    box.showModal();
    show(0);
  }

  const first = (key, list) => { try { if (localStorage.getItem(KEY(key))) return; } catch { return; } start(key, list); };
  return { start, first };
})();
