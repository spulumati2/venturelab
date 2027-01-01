// Light and dark switch, shared by the pages that do not have their own.
(() => {
  const btn = document.getElementById("themeBtn");
  const dark = () => document.documentElement.dataset.theme ? document.documentElement.dataset.theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
  const draw = () => btn.innerHTML = `<svg class="icon" aria-hidden="true"><use href="#i-${dark() ? "sun" : "moon"}"/></svg>`;
  btn.addEventListener("click", () => {
    const next = dark() ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem("venturelab-theme", next); } catch {}
    draw();
  });
  draw();
})();
