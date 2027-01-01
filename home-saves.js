(() => {
  const rows = [];
  document.querySelectorAll("[data-save]").forEach(el => {
    try {
      const k = el.dataset.save, d = JSON.parse(localStorage.getItem("venturelab-" + k));
      const n = k === "save" ? d && d.cash : d && d.total;
      if (!Number.isFinite(n)) return;
      const card = el.closest("a");
      el.textContent = (k === "save" ? "Cash in your fund: $" : "Your account: $") + Math.round(n).toLocaleString("en-US");
      if (!d.trades?.length && !d.investments?.length) return;
      rows.push([card.querySelector("h2").textContent, card.getAttribute("href"), "$" + Math.round(n).toLocaleString("en-US"), d.passed?.length || d.completed?.length || 0]);
    } catch {}
  });
  if (!rows.length) return;
  const box = document.getElementById("accounts");
  box.querySelector("tbody").replaceChildren(...rows.map(([name, href, money, quizzes]) => {
    const tr = document.createElement("tr");
    [name, money, quizzes].forEach((v, i) => {
      const td = tr.appendChild(document.createElement("td"));
      if (i === 0) { const a = td.appendChild(document.createElement("a")); a.href = href; a.textContent = v; }
      else { td.textContent = v; td.dataset.label = i === 1 ? "Money" : "Quizzes passed"; }
    });
    return tr;
  }));
  box.hidden = false;
})();
