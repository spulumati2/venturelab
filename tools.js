// Savings, inflation and loan calculators. Plain arithmetic, nothing is saved or sent.
(() => {
  const $ = id => document.getElementById(id);
  const money = n => "$" + Math.round(n).toLocaleString("en-US");
  const val = id => { const el = $(id), v = Number(el.value); return Math.min(Number(el.max), Math.max(0, Number.isFinite(v) ? v : 0)); };

  function grow() {
    const start = val("gStart"), month = val("gMonth"), rate = val("gRate") / 1200, years = Math.round(val("gYears"));
    let total = start;
    const points = [[start, start]];
    for (let y = 1; y <= years; y++) {
      for (let m = 0; m < 12; m++) total = total * (1 + rate) + month;
      points.push([total, start + month * 12 * y]);
    }
    const put = points.at(-1)[1];
    $("gOut").textContent = `After ${years} years you would have about ${money(total)}. You put in ${money(put)}, and growth added ${money(total - put)}.`;
    const top = Math.max(total, 1), W = 340, H = 140, x = i => i * W / Math.max(1, points.length - 1), y = v => H - 4 - v / top * (H - 12);
    const line = k => points.map((p, i) => `${x(i).toFixed(1)},${y(p[k]).toFixed(1)}`).join(" ");
    $("gChart").innerHTML = `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Savings over time"><polyline points="${line(0)}"/><polyline class="second" points="${line(1)}"/></svg><p class="key"><span>Total</span><span class="theirs">What you put in</span></p>`;
  }
  function inflation() {
    const now = val("iMoney"), years = val("iYears"), later = now / Math.pow(1 + val("iRate") / 100, years);
    $("iOut").textContent = `In ${years} years, ${money(now)} would buy what ${money(later)} buys today.`;
  }
  function loan() {
    const amount = val("lAmount"), r = val("lRate") / 1200, n = Math.max(1, Math.round(val("lYears") * 12));
    const pay = r ? amount * r / (1 - Math.pow(1 + r, -n)) : amount / n;
    $("lOut").textContent = `You would pay about ${money(pay)} a month. In total you would pay ${money(pay * n)}, and ${money(pay * n - amount)} of that is interest.`;
  }
  [["grow", grow], ["infl", inflation], ["loan", loan]].forEach(([id, run]) => { $(id).addEventListener("input", run); run(); });
})();
