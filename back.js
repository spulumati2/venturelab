// A way back to the market you were last playing, shown under the logo on the other pages.
addEventListener("DOMContentLoaded", () => {
  let last = "";
  try { last = localStorage.getItem("venturelab-last") || ""; } catch {}
  const brand = document.querySelector("main.page .brand");
  if (!brand || !/^(vc\.html|market\.html\?m=[a-z]+)$/.test(last)) return;
  const link = document.createElement("a");
  link.className = "back-link"; link.href = last; link.textContent = "Back to my market";
  brand.after(link);
});
