// Loads only the market being played, then the files that need it. Order is kept.
(() => {
  const all = ["stocks", "bonds", "crypto", "fx", "property", "derivatives"], wanted = new URLSearchParams(location.search).get("m");
  const mode = all.includes(wanted) ? wanted : "stocks";
  [`modes/${mode}.js`, "modes/learn.js", "boot.js"].forEach(src => { const s = document.createElement("script"); s.src = src; s.async = false; document.body.append(s); });
})();
