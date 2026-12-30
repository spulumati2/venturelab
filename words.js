// Tap a hard word in a lesson to see what it means. Words come from the glossary page, so there is one list to keep.
(() => {
  let terms;
  const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const load = () => terms ||= fetch("glossary.html").then(r => r.text()).then(html => [...new DOMParser().parseFromString(html, "text/html").querySelectorAll(".glossary div")].map(d => {
    const t = window.T || (s => s);
    const word = t(d.querySelector("dt").textContent.trim()), meaning = t(d.querySelector("dd").textContent.trim());
    return { word, meaning, find: new RegExp(`(^|[^\\p{L}])(${esc(word)}(?:s|es)?)(?![\\p{L}])`, "iu") };
  }).sort((a, b) => b.word.length - a.word.length)).catch(() => { terms = null; return []; });

  // Underlines the first use of each word inside one block of text.
  async function mark(box) {
    if (box.dataset.words) return;
    box.dataset.words = "1";
    const list = await load(), used = new Set();
    box.querySelectorAll("p:not(#tradePreview)").forEach(p => list.forEach(term => {
      if (used.has(term.word)) return;
      for (const node of [...p.childNodes]) {
        if (node.nodeType !== 3) continue;
        const hit = node.nodeValue.match(term.find);
        if (!hit) continue;
        const rest = node.splitText(hit.index + hit[1].length);
        rest.splitText(hit[2].length);
        const b = document.createElement("button");
        b.type = "button"; b.className = "word noT"; b.textContent = hit[2]; b.dataset.meaning = term.meaning; b.setAttribute("aria-expanded", "false");
        rest.replaceWith(b);
        used.add(term.word);
        break;
      }
    }));
  }

  window.Words = { mark };
  // Explanations outside the lessons. They are redrawn often, so look again when the page changes.
  const PLACES = "#why, #dialogContent, #score, #game .panel";
  let wait;
  new MutationObserver(() => { clearTimeout(wait); wait = setTimeout(() => document.querySelectorAll(PLACES).forEach(box => {
    if (box.querySelector(".word:not(.tip)")) return;
    delete box.dataset.words;
    if (box.querySelector("p")) mark(box);
  }), 150); }).observe(document.documentElement, { childList: true, subtree: true });

  document.addEventListener("toggle", e => { if (e.target.open && e.target.matches(".lesson details, .rules")) mark(e.target); }, true);
  document.addEventListener("click", e => {
    const b = e.target.closest(".word");
    if (!b) return;
    const open = b.getAttribute("aria-expanded") === "true";
    b.setAttribute("aria-expanded", String(!open));
    // The meaning goes under the paragraph, so the sentence is not broken in two.
    if (open) return b.note?.remove();
    const note = document.createElement("span");
    note.className = "meaning noT"; note.setAttribute("role", "status"); note.textContent = `${b.textContent}: ${b.dataset.meaning}`;
    b.note = note;
    // Beside a number, the meaning goes under the value rather than between the label and it.
    const cell = b.closest(".stats dl > div");
    if (cell) cell.append(note); else (b.closest("p") || b).after(note);
  });
})();
