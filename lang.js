// Spanish. Text is swapped on screen, so saves and game logic stay the same in both languages.
// Numbers and made-up names are cut out as {} slots, so one entry covers every amount.
(() => {
  const read = () => { try { return localStorage.getItem("venturelab-lang"); } catch { return null; } };
  const asked = new URLSearchParams(location.search).get("lang");
  if (asked === "es" || asked === "en") { try { localStorage.setItem("venturelab-lang", asked); } catch {} }
  const lang = asked || read() || (navigator.language?.startsWith("es") ? "es" : "en");
  const es = lang === "es";
  document.documentElement.lang = es ? "es" : "en";

  // Built after the name list has loaded.
  let SLOT;
  function build() {
    const names = (window.ES_NAMES || []).slice().sort((a, b) => b.length - a.length).map(n => "\\b" + n.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\b");
    SLOT = new RegExp([...names, "[+-]?\\$?\\d(?:[\\d,]*\\d)?(?:\\.\\d+)?(?:%|[MKB]\\b)?"].join("|"), "g");
  }
  // The Spanish files are only downloaded by people reading in Spanish.
  const load = src => new Promise((done, fail) => { const s = document.createElement("script"); s.src = src; s.onload = done; s.onerror = fail; document.head.append(s); });
  const missing = new Set();

  function find(text) {
    const slots = [];
    const key = text.replace(SLOT, m => { slots.push(m); return "{}"; });
    const hit = window.ES?.[key];
    if (hit === undefined) return null;
    let i = 0;
    return hit.replace(/\{(\d*)\}/g, (_, n) => { const v = slots[n === "" ? i++ : Number(n)] ?? ""; return window.ES?.[v] ?? v; });
  }

  function translate(raw) {
    if (raw.includes("\n\n")) return raw.split("\n\n").map(translate).join("\n\n");
    const text = raw.replace(/\s+/g, " ").trim();
    if (!SLOT || !text || !/[A-Za-z]/.test(text)) return raw;
    let out = window.ES?.[text] ?? find(text);
    if (out === null) {
      // "Week 3: headline", "• item" and strings made of several sentences.
      const head = text.match(/^((?:Week|Month|Quarter|Mission done|Limit buy|Limit sell|Stop loss)[^:]*): (.+)$/);
      if (head) out = `${translate(head[1])}: ${translate(head[2])}`;
      else {
        const parts = text.split(/(?<=[.!?]) +(?=[A-Z"$])/);
        if (parts.length > 1) out = parts.map(translate).join(" ");
        else if (text.endsWith(".") && find(text.slice(0, -1)) !== null) out = find(text.slice(0, -1)) + ".";
        else { if (SLOT.test(text) ? !/^(\{\}|\W)*$/.test(text.replace(SLOT, "{}")) : true) missing.add(text.replace(SLOT, "{}")); SLOT.lastIndex = 0; return raw; }
      }
    }
    return raw.replace(raw.trim(), () => out);
  }

  window.T = es ? translate : s => s;
  window.ES_MISSING = missing;

  const ATTRS = ["placeholder", "aria-label", "title", "data-label"];
  const skip = el => !el || el.closest("script,style,.brand,.ticker,.lang-btn,.noT");
  function walk(node) {
    if (node.nodeType === 3) {
      if (skip(node.parentElement)) return;
      const next = translate(node.nodeValue);
      if (next !== node.nodeValue) node.nodeValue = next;
      return;
    }
    if (node.nodeType !== 1 || skip(node)) return;
    ATTRS.forEach(a => { const v = node.getAttribute(a); if (v) { const next = translate(v); if (next !== v) node.setAttribute(a, next); } });
    node.childNodes.forEach(walk);
  }

  addEventListener("DOMContentLoaded", () => {
    const btn = document.createElement("button");
    btn.type = "button"; btn.className = "ghost lang-btn";
    btn.innerHTML = es ? "<b>English</b><i>EN</i>" : "<b>Español</b><i>ES</i>";
    btn.setAttribute("aria-label", es ? "Switch to English" : "Cambiar a español");
    btn.lang = es ? "en" : "es";
    btn.addEventListener("click", () => {
      try { localStorage.setItem("venturelab-lang", es ? "en" : "es"); } catch {}
      const url = new URL(location.href);
      url.searchParams.delete("lang");
      location.replace(url);
    });
    const theme = document.getElementById("themeBtn");
    if (theme) theme.before(btn); else document.querySelector("main")?.prepend(btn);
    if (!es) return;
    load("es-names.js").then(() => load("es.js")).then(start).catch(() => {});
  });

  function start() {
    build();
    const ask = window.confirm.bind(window);
    window.confirm = text => ask(translate(text));
    walk(document.body);
    document.title = translate(document.title);
    new MutationObserver(list => list.forEach(m => {
      if (m.type === "childList") m.addedNodes.forEach(walk);
      else if (m.type === "characterData") walk(m.target);
      else walk(m.target);
    })).observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  }
})();
