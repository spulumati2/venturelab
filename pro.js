// The Beginner / Advanced switch and the sums behind the advanced screens.
const Pro = (() => {
  const KEY = "venturelab-level";
  const read = () => { try { return localStorage.getItem(KEY) === "advanced"; } catch { return false; } };
  let advanced = read();
  const paint = () => typeof document !== "undefined" && document.documentElement.classList.toggle("adv", advanced);
  paint();

  function toggle(el, changed) {
    if (!el) return;
    const draw = () => el.innerHTML = `<div class="level"><div class="ranges" role="group" aria-label="Level">${[[false, "Beginner"], [true, "Advanced"]].map(([v, name]) => `<button type="button" data-level="${v ? 1 : 0}" class="${advanced === v ? "on" : ""}" aria-pressed="${advanced === v}">${name}</button>`).join("")}</div><small>${advanced ? "Extra tools are on: company numbers, waiting orders and more." : "The simple screen. Switch to Advanced for more tools."}</small></div>`;
    el.addEventListener("click", e => {
      const b = e.target.closest("[data-level]"); if (!b) return;
      advanced = b.dataset.level === "1";
      try { localStorage.setItem(KEY, advanced ? "advanced" : "simple"); } catch {}
      paint(); draw(); changed?.();
      el.querySelector("button.on").focus({ preventScroll: true });
    });
    draw();
  }

  // How bumpy a line of account values has been. `perYear` is how many steps make a year.
  function score(values, perYear) {
    if (values.length < 5) return null;
    const steps = values.slice(1).map((v, i) => v / values[i] - 1);
    const mean = steps.reduce((a, r) => a + r, 0) / steps.length;
    const swing = Math.sqrt(steps.reduce((a, r) => a + (r - mean) ** 2, 0) / (steps.length - 1)) * Math.sqrt(perYear);
    let peak = values[0], drop = 0;
    values.forEach(v => { peak = Math.max(peak, v); drop = Math.min(drop, v / peak - 1); });
    return { total: values.at(-1) / values[0] - 1, drop, swing, ratio: swing > .0005 ? mean * perYear / swing : null };
  }

  // Spreadsheet text. A leading quote stops a typed note from running as a formula.
  const cell = v => {
    let s = String(v ?? "");
    if (/^[=+\-@\t\r]/.test(s) && !/^-?\$?[\d.,]+$/.test(s)) s = "'" + s;
    return `"${s.replace(/"/g, '""')}"`;
  };
  const csv = rows => rows.map(r => r.map(cell).join(",")).join("\r\n") + "\r\n";
  function download(name, rows) {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["\ufeff" + csv(rows)], { type: "text/csv" }));
    a.download = name; document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  }
  return { get advanced() { return advanced; }, toggle, score, csv, download };
})();
