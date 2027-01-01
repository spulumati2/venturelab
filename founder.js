// Founder finance calculators: runway, hiring cost, borrowing cost, break-even, customer value.
// Plain arithmetic in the browser. Nothing typed here is sent anywhere.
(() => {
  const $ = id => document.getElementById(id);
  const money = n => "$" + Math.round(n).toLocaleString("en-US");
  const money2 = n => "$" + n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const val = id => {
    const el = $(id);
    const v = Number(el.value);
    return Math.min(Number(el.max), Math.max(0, Number.isFinite(v) ? v : 0));
  };
  const months = n => {
    const whole = Math.floor(n);
    const part = Math.round((n - whole) * 30);
    if (whole <= 0 && part <= 0) return "less than a month";
    if (whole <= 0) return `about ${part} days`;
    if (part < 3) return `${whole} month${whole === 1 ? "" : "s"}`;
    return `${whole} month${whole === 1 ? "" : "s"} and about ${part} days`;
  };

  // ---------- 1. Runway ----------
  function runway() {
    const cash = val("rCash"), spend = val("rSpend"), revenue = val("rRevenue"), growth = val("rGrowth") / 100;
    const out = $("rOut"), chart = $("rChart");

    if (spend <= 0) {
      out.textContent = "Enter what you spend each month to see how long the cash lasts.";
      chart.innerHTML = "";
      return;
    }

    // Walk month by month so growth in revenue is handled honestly.
    let left = cash, month = 0, revenueNow = revenue, points = [[cash]];
    const cap = 600; // 50 years, a guard so a tiny spend cannot loop forever
    while (left > 0 && month < cap) {
      revenueNow = revenueNow * (1 + growth);
      left = left + revenueNow - spend;
      month += 1;
      points.push(Math.max(0, left));
      if (left >= points[0] && month > 12 && revenueNow >= spend) break; // it never runs out
    }

    const net = spend - revenue;
    const neverRunsOut = month >= cap || (net <= 0 && growth >= 0 && revenue >= spend);

    if (neverRunsOut) {
      out.textContent = revenue >= spend
        ? `You take in ${money(revenue)} a month and spend ${money(spend)}. The cash does not run out: you are adding ${money(revenue - spend)} a month.`
        : `Revenue grows faster than spending, so the cash stops falling.`;
    } else {
      const plain = net > 0 ? cash / net : 0;
      const note = growth > 0
        ? ` Growing revenue pushes that out to ${months(month)}.`
        : "";
      out.textContent = `You burn ${money(net)} a month, so the cash lasts ${months(plain)}.${note}`;
    }

    // Burn-down chart: cash left against months.
    const shown = points.slice(0, Math.min(points.length, 61));
    const top = Math.max(shown[0], 1), W = 340, H = 140;
    const x = i => i * W / Math.max(1, shown.length - 1);
    const y = v => H - 4 - v / top * (H - 12);
    const line = shown.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
    const flat = `${x(0).toFixed(1)},${y(0).toFixed(1)} ${x(shown.length - 1).toFixed(1)},${y(0).toFixed(1)}`;
    chart.innerHTML = `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Cash left month by month"><polyline class="second" points="${flat}"/><polyline points="${line}"/></svg><p class="key"><span>Cash left</span><span class="theirs">Zero</span></p>`;
  }

  // ---------- 2. Hiring cost ----------
  function hire() {
    const salary = val("hSalary"), oncost = val("hOncost") / 100, monthsToHire = val("hMonths");
    const yearly = salary * (1 + oncost);
    const monthly = yearly / 12;
    const firstYear = yearly + monthly * monthsToHire;
    $("hOut").textContent =
      `A ${money(salary)} salary costs about ${money(yearly)} a year, or ${money(monthly)} a month. ` +
      `With ${Math.round(monthsToHire)} months of hiring and training before they are productive, the first year comes to about ${money(firstYear)}.`;
  }

  // ---------- 3. Borrowing cost ----------
  function borrow() {
    const amount = val("bAmount"), r = val("bRate") / 1200, n = Math.max(1, Math.round(val("bYears") * 12));
    const pay = r ? amount * r / (1 - Math.pow(1 + r, -n)) : amount / n;
    const total = pay * n;
    $("bOut").textContent =
      `You would pay about ${money(pay)} a month for ${n} months. ` +
      `In total that is ${money(total)}, of which ${money(total - amount)} is the cost of borrowing.`;
  }

  // ---------- 4. Break-even ----------
  function breakeven() {
    const fixed = val("eFixed"), price = val("ePrice"), cost = val("eCost");
    const margin = price - cost;
    if (price <= 0) {
      $("eOut").textContent = "Enter a price per sale to see the break-even point.";
      return;
    }
    if (margin <= 0) {
      $("eOut").textContent =
        `Each sale brings in ${money(price)} and costs ${money(cost)} to deliver, so every sale loses ${money(cost - price)}. ` +
        `No number of sales breaks even until the price rises above the cost.`;
      return;
    }
    const units = fixed / margin;
    const revenue = units * price;
    $("eOut").textContent =
      `You keep ${money(margin)} from each ${money(price)} sale. ` +
      `To cover ${money(fixed)} of fixed costs you need ${Math.ceil(units).toLocaleString("en-US")} sales a month, about ${money(revenue)} of revenue. ` +
      `Every sale after that adds ${money(margin)}.`;
  }

  // ---------- 5. Customer value ----------
  function profit() {
    const price = val("pPrice"), cost = val("pCost"), acquire = val("pAcquire"), years = val("pYears");
    const margin = price - cost;
    const lifetime = margin * years;
    const net = lifetime - acquire;
    if (acquire <= 0) {
      $("pOut").textContent =
        `Each customer brings in ${money(margin)} a year after the cost to serve them, so ${money(lifetime)} over ${years} years. ` +
        `Enter what it costs to win one to see whether that pays back.`;
      return;
    }
    if (net <= 0) {
      $("pOut").textContent =
        `A customer is worth ${money(lifetime)} over ${years} years, and costs ${money(acquire)} to win. ` +
        `That loses ${money(-net)} per customer, so winning more customers makes the loss bigger.`;
      return;
    }
    const payback = margin > 0 ? acquire / margin : 0;
    $("pOut").textContent =
      `A customer is worth ${money(lifetime)} over ${years} years. At ${money(acquire)} to win one, you make ${money(net)} per customer, ` +
      `and the cost of winning them comes back in about ${payback.toFixed(1)} years. ` +
      `Every ${money(acquire)} you spend on winning customers returns about ${money(net + acquire)}.`;
  }


  // ---------- 6. Dilution and cap table ----------
  function dilution() {
    const own = val("dOwn") / 100, pre = val("dPre"), raise = val("dRaise");
    const rounds = Math.max(1, Math.round(val("dRounds")));
    const out = $("dOut"), table = $("dTable");

    if (pre <= 0 && raise <= 0) {
      out.textContent = "Enter what the company is worth before the round and how much you raise.";
      table.innerHTML = "";
      return;
    }
    if (pre <= 0) {
      out.textContent = "A round needs a value for the company before the round. Enter one to see the slice it costs.";
      table.innerHTML = "";
      return;
    }

    // Each round sells raise / (pre + raise) of the company, then the next round does the same again.
    const sold = raise / (pre + raise);
    let mine = own;
    const rows = [];
    for (let i = 1; i <= rounds; i++) {
      mine = mine * (1 - sold);
      rows.push("<tr><td>Round " + i + "</td><td>" + (sold * 100).toFixed(1) + "%</td><td>" + (mine * 100).toFixed(1) + "%</td></tr>");
    }

    if (raise <= 0) {
      out.textContent = "Nothing is raised, so nothing is sold and you keep " + (own * 100).toFixed(1) + "% of the company.";
    } else {
      const cost = own - mine;
      out.textContent = rounds === 1
        ? "Raising " + money(raise) + " at a " + money(pre) + " value sells " + (sold * 100).toFixed(1) + "% of the company. You go from " + (own * 100).toFixed(1) + "% to " + (mine * 100).toFixed(1) + "%, a cost of " + (cost * 100).toFixed(1) + " points."
        : "Each round sells " + (sold * 100).toFixed(1) + "% of the company. After " + rounds + " rounds at the same terms you go from " + (own * 100).toFixed(1) + "% to " + (mine * 100).toFixed(1) + "%, a cost of " + (cost * 100).toFixed(1) + " points.";
    }

    const head = '<table class="table"><caption class="sr-only">Your share after each round</caption><thead><tr><th scope="col">Round</th><th scope="col">Sold</th><th scope="col">You keep</th></tr></thead><tbody>';
    const start = "<tr><td>Today</td><td></td><td>" + (own * 100).toFixed(1) + "%</td></tr>";
    table.innerHTML = head + start + rows.join("") + "</tbody></table>";
  }

  const runs = [["runway", runway], ["hire", hire], ["borrow", borrow], ["breakeven", breakeven], ["profit", profit], ["dilution", dilution]];
  runs.forEach(([id, run]) => {
    const section = $(id);
    if (!section) return;
    section.addEventListener("input", run);
    run();
  });

  // ---------- Keep the numbers between visits ----------
  const KEY = "venturelab-founder-inputs";
  const ids = ["rCash", "rSpend", "rRevenue", "rGrowth", "hSalary", "hOncost", "hMonths",
    "bAmount", "bRate", "bYears", "eFixed", "ePrice", "eCost", "pPrice", "pCost", "pAcquire", "pYears",
    "dOwn", "dPre", "dRaise", "dRounds"];
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || "{}");
    let restored = false;
    ids.forEach(id => {
      if (typeof saved[id] === "number" && $(id)) { $(id).value = saved[id]; restored = true; }
    });
    if (restored) runs.forEach(([, run]) => run());
  } catch {}
  const save = () => {
    try {
      const data = {};
      ids.forEach(id => { if ($(id)) data[id] = Number($(id).value); });
      localStorage.setItem(KEY, JSON.stringify(data));
    } catch {}
  };
  document.addEventListener("input", save);
})();
