// Shared screen for every market mode. Each file in modes/ adds one entry to MODES.
const MODES = {};

const Kit = (() => {
  const money = n => (n < 0 && Math.abs(n) >= .005 ? "-$" : "$") + Math.abs(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const signed = n => (n >= .005 ? "+" : "") + money(n);
  const pct = n => { const v = Math.round(n * 1000) / 10 || 0; return (v > 0 ? "+" : "") + v.toFixed(1) + "%"; };
  const tone = n => n > .00001 ? "up" : n < -.00001 ? "down" : "";
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const rand = () => { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
  const num = (v, d = 0) => Number.isFinite(+v) && +v >= 0 ? +v : d;
  const pick = list => list[Math.floor(Math.random() * list.length)];
  const series = a => Array.isArray(a) && a.length > 0 && a.every(v => Number.isFinite(v) && v > 0);
  const back = (h, n = 1) => h.at(-1) / h[Math.max(0, h.length - 1 - n)] - 1;
  const facts = list => `<dl class="terms">${list.map(([a, b]) => `<div><dt>${a}</dt><dd>${b}</dd></div>`).join("")}</dl>`;

  function chart(lines, label) {
    const small = matchMedia("(max-width:760px)").matches;
    const W = small ? 340 : 640, H = 210, L = 62, R = 10, T = 12, B = 24;
    const all = lines.flatMap(s => s.data);
    let lo = Math.min(...all), hi = Math.max(...all);
    const pad = (hi - lo) * .1 || Math.abs(hi) * .02 || 1; lo -= pad; hi += pad;
    const n = Math.max(2, lines[0].data.length);
    const x = i => L + i * (W - L - R) / (n - 1), y = v => T + (hi - v) * (H - T - B) / (hi - lo);
    const short = v => Math.abs(v) >= 1e6 ? "$" + (v / 1e6).toFixed(2) + "M" : Math.abs(v) >= 10000 ? "$" + (v / 1000).toFixed(1) + "K" : "$" + v.toFixed(Math.abs(v) < 10 ? 3 : Math.abs(v) < 100 ? 2 : 0);
    return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}">
      ${[hi - pad, (hi + lo) / 2, lo + pad].map(v => `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/><text x="${L - 7}" y="${y(v) + 4}" text-anchor="end">${short(v)}</text>`).join("")}
      ${lines.map(s => { const d = s.data.length < 2 ? [s.data[0], s.data[0]] : s.data; return `<polyline class="${s.cls || ""}" points="${d.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ")}"/>`; }).join("")}
      <text x="${L}" y="${H - 5}">${lines[0].from}</text><text x="${W - R}" y="${H - 5}" text-anchor="end">Now</text></svg>`;
  }

  // Buy and sell box used in every pop-up.
  const orderForm = ({ label, step = 1, value = 1, buy = "Buy", sell = "Sell", canSell, max = true, dollars = false }) => `<form id="tradeForm" novalidate><label for="qty">${label}</label>
    <div class="invest-row qty-row"><input id="qty" type="number" inputmode="decimal" min="${step}" step="${step}" value="${value}">${max ? '<button class="secondary" type="button" id="maxBtn">Max</button>' : ""}</div>
    ${dollars ? '<label for="usd">Or type an amount in dollars</label><div class="invest-row qty-row"><input id="usd" type="number" inputmode="decimal" min="0" step="any" placeholder="1000"></div>' : ""}
    <p class="soft" id="tradePreview"></p>
    <div class="invest-row"><button class="primary" type="submit" value="buy">${buy}</button>${sell && canSell ? `<button class="secondary" type="submit" value="sell">${sell}</button>` : ""}</div></form>`;

  return { money, signed, pct, tone, esc, rand, num, pick, series, back, facts, chart, orderForm };
})();

// Markets where you buy units at one price: stocks, bonds, coins, currencies.
function spotMode(cfg) {
  const { money, signed, esc, num, series, back, facts, orderForm } = Kit;
  const IDX = cfg.index.t;
  const info = Object.fromEntries([...cfg.assets, cfg.index].map(a => [a.t, a]));
  const ids = [IDX, ...cfg.assets.map(a => a.t)];
  const step = cfg.step || 1;
  // Cost of each trade: a fee, or the gap between the buying and selling price. Funds have none.
  // A gap is given in dollars a share and turned into the same fraction a fee uses.
  const feeOf = (t, p) => t === IDX ? 0 : cfg.gap ? cfg.gap(info[t], p) / p : typeof cfg.fee === "function" ? cfg.fee(info[t]) : cfg.fee || 0;
  // Interest a bond has earned since its last payment. The buyer pays it to the seller.
  const owed = (s, t) => t !== IDX && cfg.accrued ? cfg.accrued(info[t], s) : 0;
  const percent = f => `${+(f * 100).toFixed(2)}%`;
  const price = (s, t) => s.history[t].at(-1);
  // Some prices, such as exchange rates, are quoted with more decimals.
  const digits = t => cfg.digits?.(info[t]);
  const fmt = (t, v) => digits(t) ? "$" + v.toFixed(digits(t)) : money(v);
  // Trading days in a turn: a week is 7 for a market that never closes.
  const PER = cfg.per || 5;
  const units = n => Number(n.toFixed(4)).toLocaleString("en-US", { maximumFractionDigits: 4 });
  const clean = n => Math.floor(n / step + 1e-7) * step;
  const round = n => Number(n.toFixed(4));

  function order(s, t, side, raw) {
    const h = s.holdings[t], p = price(s, t), fee = feeOf(t, p), extra = owed(s, t), unit = p * (1 + fee) + extra;
    const n = round(clean(raw)), own = h ? h.shares : 0;
    if (!(raw > 0) || Math.abs(n - raw) > 1e-7) return { error: step === 1 ? "Enter a whole number." : `Use steps of ${step}.` };
    if (side === "buy") {
      const cost = n * unit;
      if (cost > s.cash + 1e-6) return { error: "Not enough cash for that many." };
      s.cash -= cost;
      s.fees = (s.fees || 0) + n * p * fee;
      if (t !== IDX) { s.since ||= {}; if (!h) s.since[t] = s.week; if (back(s.history[t]) > .08) { s.chased = true; s.habits = { ...s.habits, chased: (s.habits?.chased || 0) + 1 }; } }
      s.holdings[t] = { shares: round(own + n), cost: (own * (h ? h.cost : 0) + n * p * (1 + fee)) / (own + n), at: h?.at || Date.now() };
    } else {
      if (n > own + 1e-9) return { error: `You only own ${units(own)}.` };
      s.cash += n * (p * (1 - fee) + extra);
      s.fees = (s.fees || 0) + n * p * fee;
      if (t !== IDX && back(s.history[t]) < -.08 && h.cost > p) { s.dumped = true; s.habits = { ...s.habits, dumped: (s.habits?.dumped || 0) + 1 }; }
      const left = round(own - n);
      if (left < step) delete s.holdings[t]; else s.holdings[t] = { shares: left, cost: h.cost, at: h.at };
    }
    return { done: `${side === "buy" ? "Bought" : "Sold"} ${units(n)} ${t} at ${fmt(t, cfg.gap ? p * (1 + (side === "buy" ? fee : -fee)) : p)}`, price: p };
  }

  return {
    ...cfg,
    spot: true, versus: IDX, order, price, fmt, ids, names: t => info[t]?.name,
    chart: (t, s) => ({ ...cfg.chart?.(info[t], s), digits: digits(t) }),
    headlines: {
      market: cfg.market || [],
      named: cfg.assets.flatMap(a => (cfg.own?.(a) || []).map(([line, move]) => [line, move, a.t, a.name]))
    },
    per: PER,
    parts: { [IDX]: cfg.assets.filter(a => a.t !== "USDX").map(a => a.t) },
    // How each price behaves, used to draw the years before the game began.
    shape: t => ({ name: info[t]?.name, ...cfg.shape(info[t]) }),
    fresh() {
      const s = { holdings: {}, history: {}, extra: cfg.setup ? cfg.setup() : {} };
      let p = {}; ids.forEach(t => p[t] = info[t].price || 100);
      const past = [p];
      for (let i = 0; i < 52; i++) { p = cfg.move(p, s, false).next; past.push(p); }
      // The first entry is only a placeholder to start the simulation from.
      ids.forEach(t => s.history[t] = past.slice(1).map(x => x[t]));
      s.indexStart = p[IDX];
      return s;
    },
    valid: d => d.history && ids.every(t => series(d.history[t])),
    restore(d) {
      const holdings = {};
      ids.forEach(t => { const h = d.holdings && d.holdings[t]; if (h && num(h.shares) >= step) holdings[t] = { shares: round(clean(h.shares)), cost: num(h.cost), at: num(h.at) }; });
      // Older bond saves kept that placeholder, which drew as a jump from $100 to $1,000.
      if (ids.some(t => d.history[t][1] / d.history[t][0] > 5)) ids.forEach(t => d.history[t] = d.history[t].slice(1));
      return { holdings, history: d.history, indexStart: num(d.indexStart) || d.history[IDX].at(-1), extra: d.extra || (cfg.setup ? cfg.setup() : {}) };
    },
    advance(s) {
      const now = {}; ids.forEach(t => now[t] = price(s, t));
      const { next, news } = cfg.move(now, s, true);
      if (cfg.after) news.push(...cfg.after(s, now, next));
      ids.forEach(t => s.history[t] = [...s.history[t], next[t]].slice(-1040));
      return news;
    },
    positions: s => Object.entries(s.holdings).map(([t, h]) => ({ id: t, name: info[t].name, sector: info[t].sector, index: t === IDX, value: h.shares * (price(s, t) + owed(s, t)) })),
    value: s => Object.entries(s.holdings).reduce((a, [t, h]) => a + h.shares * (price(s, t) + owed(s, t)), 0),
    bench: (s, n) => s.history[IDX].slice(-n),
    count: s => Object.keys(s.holdings).length,
    list(s) { return [{ rows: ids.map(t => {
      const h = s.holdings[t];
      return { id: t, tag: t, index: t === IDX, name: info[t].name, sub: (cfg.sub ? cfg.sub(info[t], s) : info[t].sector) + (h ? `. You own ${units(h.shares)}` : ""), price: fmt(t, price(s, t)), change: back(s.history[t]), spark: StockChart.spark(this, s, t, PER) };
    }) }]; },
    holdings(s) {
      return { head: ["Name", cfg.unitsName, "Average cost", "Price", "Value", "Gain or loss"], rows: Object.entries(s.holdings).map(([t, h]) => {
        const value = h.shares * (price(s, t) + owed(s, t)), diff = value - h.shares * h.cost;
        return { id: t, at: h.at, name: info[t].name, cells: [units(h.shares), fmt(t, h.cost), fmt(t, price(s, t)), money(value), signed(diff)], diff };
      }) };
    },
    detail(s, t) {
      const a = info[t], h = s.holdings[t], p = price(s, t), fee = feeOf(t, p), extra = owed(s, t);
      const unit = p * (1 + fee) + extra;
      const note = (fee ? cfg.gap ? ` at the ask price of ${fmt(t, p * (1 + fee))} each` : `, including ${percent(fee)} ${cfg.feeName || "fee"}` : "") + (extra ? ` and ${money(extra)} of interest each owed to the seller` : "");
      return {
        tag: t, index: t === IDX, title: a.name, sub: a.desc,
        body: `${StockChart.block(this, s, t, a.name, PER)}
          ${cfg.facts && t !== IDX ? facts(cfg.facts(a, s, p)) : ""}
          ${cfg.stats ? cfg.stats.call(this, a || { t }, s, t) : ""}
          ${!fee ? "" : Extras.box("Buy and sell prices", [["Ask (you pay)", fmt(t, p * (1 + fee))], ["Bid (you get)", fmt(t, p * (1 - fee))]], "Sellers ask a little more than buyers bid. Buy and sell right away and you lose that gap.")}
          ${Extras.history(this, s, t, PER, cfg.volume)}
          ${cfg.report && t !== IDX ? cfg.report(t, s, p) : ""}
          <p class="note">${h ? `You own ${units(h.shares)}, bought at ${fmt(t, h.cost)} each on average.` : "You do not own any yet."} Cash available: ${money(s.cash)}.</p>
          ${orderForm({ label: `Number of ${cfg.unitsName.toLowerCase()}`, step, value: cfg.startQty || 1, canSell: !!h, dollars: true })}
          <details class="adv-only later"><summary>Set a price to trade at later</summary>
            <form id="laterForm" novalidate><label for="laterKind">What should happen?</label>
              <select id="laterKind"><option value="buy">Limit buy: buy if the price falls to my price or lower</option><option value="sell">Limit sell: sell if the price rises to my price or higher</option><option value="stop">Stop loss: sell if the price falls to my price or lower</option></select>
              <div class="later-row"><label>Price ($)<input id="laterPrice" type="number" inputmode="decimal" min="0" step="any" value="${(p * .95).toFixed(digits(t) || (p < 10 ? 3 : 2))}"></label><label>How many<input id="laterQty" type="number" inputmode="decimal" min="${step}" step="${step}" value="${cfg.startQty || 1}"></label></div>
              <button class="secondary" type="submit">Place waiting order</button></form>
            <p class="soft">The game checks your price each time a day passes. A stop loss sells at whatever the price is then, which can be lower than your price. <a href="https://www.investor.gov/introduction-investing/investing-basics/how-stock-markets-work/types-orders" target="_blank" rel="noopener">How real order types work</a></p></details>`,
        forDollars: usd => round(clean(usd / unit)),
        max: () => round(clean(s.cash / unit)),
        preview: n => `Buying costs ${money(n * unit)}${note}. ${n * unit <= s.cash + 1e-6 ? `You will have ${money(Math.max(0, s.cash - n * unit))} left.` : "You do not have enough cash for that."} You can buy up to ${units(round(clean(s.cash / unit)))}.`,
        trade: (side, raw) => order(s, t, side, raw)
      };
    },
    snapshot: s => ({ holdings: Object.entries(s.holdings).map(([t, h]) => ({ name: info[t].name, kind: info[t].sector, units: h.shares, averageCost: +h.cost.toFixed(2), price: +price(s, t).toFixed(2) })) })
  };
}

// Screen code. Runs once all the mode files are loaded.
function startMarket() {
  const { money, signed, pct, tone, esc, num, chart } = Kit;
  const $ = id => document.getElementById(id);
  const icon = n => `<svg class="icon" aria-hidden="true"><use href="#i-${n}"/></svg>`;
  const id = new URLSearchParams(location.search).get("m");
  const mode = MODES[id] || MODES.stocks;
  const KEY = Challenge.code ? `venturelab-class-${Challenge.code}-${mode.id}` : `venturelab-${mode.id}`, period = mode.period || "week", Period = period[0].toUpperCase() + period.slice(1);

  function fresh() {
    const m = Challenge.run(`${mode.id}:start`, () => mode.fresh());
    return { week: 1, cash: mode.start, worth: [mode.start], news: [], trades: [], passed: [], ...m };
  }
  function load() {
    try {
      const d = JSON.parse(localStorage.getItem(KEY));
      if (!d || !mode.valid(d)) return fresh();
      return { week: Math.max(1, Math.floor(num(d.week, 1))), cash: Number.isFinite(d.cash) ? d.cash : mode.start,
        worth: Array.isArray(d.worth) && d.worth.length ? d.worth.filter(Number.isFinite).slice(-1040) : [mode.start],
        news: (Array.isArray(d.news) ? d.news : []).map(String).slice(0, 30), trades: (Array.isArray(d.trades) ? d.trades : []).filter(t => typeof t === "string" || t?.text).map(t => typeof t === "string" ? t : { at: num(t.at), text: String(t.text), when: String(t.when || ""), why: String(t.why || "").slice(0, 140), t: String(t.t || ""), price: num(t.price) }).slice(0, 200),
        sawPortfolio: !!d.sawPortfolio,
        pending: (Array.isArray(d.pending) ? d.pending : []).filter(o => o && mode.ids?.includes(o.t) && ["buy", "sell", "stop"].includes(o.kind) && o.price > 0 && o.n > 0).map(o => ({ t: o.t, kind: o.kind, price: +o.price, n: +o.n, at: num(o.at) })).slice(0, 20),
        partial: d.partial && d.partial.d >= 1 && typeof d.partial.seed === "string" ? { d: Math.floor(d.partial.d), seed: d.partial.seed, bump: d.partial.bump || {} } : null,
        lastDay: /^\d{4}-\d{2}-\d{2}$/.test(d.lastDay) ? d.lastDay : "",
        log: (Array.isArray(d.log) ? d.log : []).filter(e => e && typeof e.text === "string" && Number.isFinite(e.w)).slice(0, 80),
        passed: (Array.isArray(d.passed) ? d.passed : []).filter(i => mode.lessons[i]),
        weekly: String(d.weekly || ""),
        done: Array.isArray(d.done) ? d.done.map(String).slice(0, 20) : [], since: d.since && typeof d.since === "object" ? d.since : {}, turns: d.turns && typeof d.turns === "object" ? d.turns : {},
        dip: Array.isArray(d.dip) ? d.dip.map(String) : [], stayed: !!d.stayed, fees: num(d.fees), moves: num(d.moves), score: num(d.score), habits: { chased: num(d.habits?.chased), dumped: num(d.habits?.dumped) }, ff: d.ff && num(d.ff.left) > 0 ? { left: num(d.ff.left), last: num(d.ff.last), week: num(d.ff.week), worth: num(d.ff.worth), index: num(d.ff.index) } : null, fresh: Array.isArray(d.fresh) ? d.fresh.map(String).slice(0, 4) : [], breaking: Array.isArray(d.breaking) ? d.breaking.map(String).slice(0, 6) : [],
        impact: Object.fromEntries(Object.entries(d.impact && typeof d.impact === "object" ? d.impact : {}).filter(([, v]) => typeof v === "string" && v.length < 60).slice(0, 80)), ...mode.restore(d) };
    } catch { return fresh(); }
  }

  // Trading days in one turn. Crypto never closes, so its week has seven.
  const DAYS = mode.per || 5;
  let state = load(), current = null, toastTimer;
  const hideToast = () => { const t = $("toast"); t.classList.remove("show"); t.querySelector("button")?.remove(); };
  const toast = (text, seePortfolio) => {
    const t = $("toast"); t.textContent = text;
    if (seePortfolio) t.insertAdjacentHTML("beforeend", '<button type="button" data-view="portfolio">See portfolio</button>');
    t.classList.add("show"); clearTimeout(toastTimer); toastTimer = setTimeout(hideToast, seePortfolio ? 4000 : 2400);
  };
  const worth = () => state.cash + mode.value(state);
  const save = () => { try { state.total = worth(); localStorage.setItem(KEY, JSON.stringify(state)); } catch { toast("This browser is blocking saves."); } };

  // Bonds also get a table to line them up side by side.
  document.body.dataset.mode = mode.id;
  if (mode.compare) {
    $("quotes").closest(".market-cols").insertAdjacentHTML("afterend", '<details class="panel compare-box"><summary>Compare all bonds</summary><div id="compare"></div></details>');
    $("market").addEventListener("click", e => { const b = e.target.closest("[data-sort]"); if (!b) return; mode.sortBy(b.dataset.sort); $("compare").innerHTML = mode.compare(state); $("compare").querySelector(`[data-sort="${b.dataset.sort}"]`).focus({ preventScroll: true }); });
  }
  function drawMarket() {
    $("quotes").innerHTML = mode.list(state).map(group => `${group.title ? `<li class="group">${group.title}</li>` : ""}${group.rows.map(r =>
      `<li><button data-asset="${r.id}"><span class="ticker ${r.index ? "index" : ""}">${r.tag}</span><span class="who"><b>${esc(r.name)}</b><small>${esc(r.sub)}</small></span>${r.spark || ""}<span class="quote"><b>${r.price}</b><small class="${tone(r.change)}">${pct(r.change)}</small></span></button></li>`).join("")}`).join("");
    const item = n => `<li>${esc(n)}${state.impact?.[n] ? ` <span class="impact noT">${state.impact[n].split(", ").map(x => `<b class="${x.includes("-") ? "down" : x.includes("+") ? "up" : ""}">${esc(x)}</b>`).join(" ")}</span>` : ""}</li>`;
    const latest = [...new Set([...(state.breaking || []), ...(state.fresh || [])])];
    $("freshNews").hidden = !latest.length;
    $("freshList").innerHTML = latest.map(item).join("");
    $("compare") && ($("compare").innerHTML = mode.compare(state));
    $("news").innerHTML = state.news.map(item).join("") || `<li class="soft">Move forward a ${period} to get headlines.</li>`;
  }

  function drawPortfolio() {
    const total = worth(), gain = total - mode.start, bench = mode.bench(state, state.worth.length);
    const change = bench.at(-1) / state.indexStart - 1;
    $("cash").textContent = money(state.cash); $("cash").className = tone(Math.min(0, state.cash));
    $("held").textContent = money(total - state.cash);
    $("worth").textContent = money(total);
    $("gain").textContent = signed(gain); $("gain").className = tone(gain);
    const line = [...state.worth.slice(0, -1), total], against = bench.map(v => mode.start * v / state.indexStart);
    $("worthChart").innerHTML = chart([{ data: line, from: "Start" }, { data: against, from: "Start", cls: "second" }], `Your account is ${money(total)}`)
      + `<p class="key"><span>You ${pct(gain / mode.start)}</span><span class="theirs">${mode.benchName} ${pct(change)}</span></p>`;
    const { head, rows } = mode.holdings(state);
    head.splice(-1, 0, "Bought");
    rows.forEach(r => r.cells.splice(-1, 0, r.at ? `<span class="noT">${Clock.stamp(r.at)}</span>` : "Earlier"));
    $("holdings").innerHTML = !rows.length ? `<div class="empty"><p>You do not own anything here yet.</p><button class="primary" data-view="market">Go to the market</button></div>`
      : `<table class="table"><thead><tr>${head.map(h => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.map(r =>
        `<tr><td><button class="text-button" data-asset="${r.id}">${esc(r.name)}</button></td>${r.cells.map((c, i) => `<td data-label="${head[i + 1]}" class="${i === r.cells.length - 1 ? tone(r.diff) : ""}">${c}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
    $("trades").innerHTML = state.trades.map(t => {
      if (typeof t === "string") return `<li>${esc(t)}</li>`;
      const since = t.why && t.t && t.price && mode.price ? mode.price(state, t.t) / t.price - 1 : null;
      return `<li class="order"><time class="noT">${Clock.stamp(t.at)}</time><span>${esc(t.text)}</span><small>${esc(t.when)}</small>${t.why ? `<p class="why-said"><q class="noT">${esc(t.why)}</q>${since === null ? "" : `<small>Price since then: <b class="${tone(since)}">${pct(since)}</b></small>`}</p>` : ""}</li>`;
    }).join("") || '<li class="soft">Your orders will show up here, with the date and time.</li>';
    const waiting = state.pending || [];
    $("pendingPanel").hidden = !waiting.length;
    $("pendingList").innerHTML = waiting.map((o, i) => `<li class="row"><span>${KINDS[o.kind]}: ${o.n} ${o.t} at ${mode.fmt(o.t, o.price)}. Price now ${mode.fmt(o.t, mode.price(state, o.t))}</span><button type="button" class="secondary" data-cancel="${i}">Cancel</button></li>`).join("");
    drawScore();
  }

  function drawScore() {
    const whole = state.partial ? state.worth.slice(0, -1) : state.worth, turns = period === "month" ? 12 : 52;
    const mine = Pro.score(whole, turns), theirs = Pro.score(mode.bench(state, state.worth.length).slice(0, whole.length), turns);
    const row = (name, note, a, b) => `<tr><td><b>${name}</b><small>${note}</small></td><td data-label="You">${a}</td><td data-label="${mode.benchName}">${b}</td></tr>`;
    const num2 = v => v === null ? "Not enough movement" : v.toFixed(2);
    $("score").innerHTML = !mine || !theirs ? `<p class="soft">Move forward at least 4 ${period}s to get your scorecard.</p>`
      : `<table class="table"><thead><tr><th>Measure</th><th>You</th><th>${mode.benchName}</th></tr></thead><tbody>
        ${row("Total return", "How much you gained or lost", pct(mine.total), pct(theirs.total))}
        ${row("Biggest drop", "Worst fall from a high point", pct(mine.drop), pct(theirs.drop))}
        ${row("Yearly swing", "How bumpy the ride was. Higher means riskier", (mine.swing * 100).toFixed(1) + "%", (theirs.swing * 100).toFixed(1) + "%")}
        ${row("Return per swing", "Reward for the risk taken. Higher is better", num2(mine.ratio), num2(theirs.ratio))}
      </tbody></table><p class="soft">A short run is mostly luck. These numbers mean more after a year or more.${mode.id === "stocks" ? " The index line leaves out its dividends." : ""}</p>`;
  }
  function download() {
    const rows = [["Date and time", "Order", "Game time", "Price", "Why"]];
    state.trades.forEach(t => rows.push(typeof t === "string" ? ["", t, "", "", ""] : [Clock.stamp(t.at), t.text, t.when, t.price ? t.price.toFixed(2) : "", t.why || ""]));
    Pro.download(`venturelab-${mode.id}-orders.csv`, rows);
  }

  function drawLessons() {
    const passed = state.passed.length, all = mode.lessons.length;
    $("learnCount").textContent = `${passed} of ${all} quizzes passed`;
    $("learnBar").style.width = `${passed / all * 100}%`;
    [$("readMore").textContent, $("readMore").href] = mode.read;
    $("lessonGrid").innerHTML = mode.lessons.map((l, i) => {
      const done = state.passed.includes(i);
      return `<article class="lesson ${done ? "done" : ""}"><h2>${l.title}</h2><p>${l.summary}</p><details><summary>Read the lesson</summary><p>${l.body}</p></details><button class="${done ? "ghost" : "secondary"}" data-quiz="${i}">${done ? icon("check") + "Passed. Retake quiz" : "Take the quiz"}</button></article>`;
    }).join("");
  }

  // Only the screen you are looking at is redrawn.
  let view = "market";
  const when = () => `${Period} ${state.week}` + (state.partial ? `, day ${state.partial.d}` : "");
  const record = (text, extra) => { state.trades = [{ at: Date.now(), text, when: when(), ...extra }, ...state.trades].slice(0, 200); };
  const KINDS = { buy: "Limit buy", sell: "Limit sell", stop: "Stop loss" };
  // Waiting orders are filled at the price of the day they are reached.
  function fill() {
    const told = [];
    state.pending = (state.pending || []).filter(o => {
      const p = mode.price(state, o.t);
      if (o.kind === "buy" || o.kind === "stop" ? p > o.price : p < o.price) return true;
      const out = mode.order(state, o.t, o.kind === "buy" ? "buy" : "sell", o.n);
      const text = out.error ? `${KINDS[o.kind]} for ${o.t} was cancelled. ${out.error}` : `${KINDS[o.kind]} filled: ${out.done}`;
      record(text, out.error ? {} : { t: o.t, price: out.price });
      told.push(text);
      return false;
    });
    return told;
  }
  function render() {
    $("dateLabel").textContent = when();
    if (Challenge.code && $("challengeResult")) {
      // The score is fixed the first time the finishing line is reached.
      if (state.week >= Challenge.END && !state.score) { state.score = state.worth[Challenge.END - 1] || worth(); save(); }
      $("challengeResult").textContent = state.score ? `Your challenge score is ${money(state.score)}.` : "";
    }
    if (view === "market") { drawMarket(); drawCoach(); }
    if (view === "portfolio") drawPortfolio();
    if (view === "lessons") drawLessons();
  }

  const open = html => { $("dialogContent").innerHTML = html; if (!$("modal").open) $("modal").showModal(); };
  function showAsset(asset) {
    const d = mode.detail(state, asset);
    current = { asset, d };
    open(`<div class="card-top"><span class="ticker ${d.index ? "index" : ""}">${d.tag}</span><div><h2 id="modalTitle">${esc(d.title)}</h2><span>${esc(d.sub)}</span></div></div>${d.body}`);
    // A wide option chain starts with the strike prices in the middle.
    const wide = $("dialogContent").querySelector(".chain-wrap");
    if (wide) wide.scrollLeft = (wide.scrollWidth - wide.clientWidth) / 2;
    if (asset === mode.fund[0]) $("modalTitle").closest(".card-top").insertAdjacentHTML("afterend", `<p class="note">${mode.fund[2]}</p>`);
    $("laterForm")?.addEventListener("submit", e => {
      e.preventDefault();
      const kind = $("laterKind").value, price = Number($("laterPrice").value), n = Number($("laterQty").value), now = mode.price(state, asset);
      const step = mode.step || 1;
      if (!(price > 0) || !(n > 0) || Math.abs(Math.round(n / step) * step - n) > 1e-7) return toast("Enter a price and a number.");
      if (kind !== "sell" && price >= now) return toast("Your price must be below the price now.");
      if (kind === "sell" && price <= now) return toast("Your price must be above the price now.");
      const own = state.holdings[asset]?.shares || 0;
      if (kind !== "buy" && !own) return toast("You do not own any yet.");
      if (kind !== "buy" && n > own + 1e-9) return toast("You cannot sell more than you own.");
      if ((state.pending || []).length >= 20) return toast("You already have 20 waiting orders.");
      state.pending = [...(state.pending || []), { t: asset, kind, price, n, at: Date.now() }];
      save(); $("modal").close(); render(); toast("Waiting order placed. See it in Portfolio.");
    });
    $("tradeForm")?.querySelector("#tradePreview")?.insertAdjacentHTML("beforebegin", '<label class="why-note">Why are you doing this? (optional, no personal details)<input id="whyNote" maxlength="140" autocomplete="off"></label>');
    // The company's numbers belong above the news.
    const report = $("dialogContent").querySelector(".report"), newsHead = $("dialogContent").querySelector(".news-head");
    if (report && newsHead && asset in (mode.spot ? state.history : {})) newsHead.before(report);
    // Buying and selling sit right under the chart, and the old news goes to the end.
    const content = $("dialogContent"), form = content.querySelector("#tradeForm"), chart = content.querySelector("#stockChart");
    if (form && chart) {
      content.querySelectorAll(":scope > .news-head, :scope > .chart-news").forEach(n => content.append(n));
      // Options keep their choices above the button.
      if (!content.querySelector("[data-opt]")) chart.after(...[form.previousElementSibling?.matches(".note") ? form.previousElementSibling : null, form, content.querySelector(".later")].filter(Boolean));
      chart.insertAdjacentHTML("beforebegin", '<button type="button" class="secondary jump">Buy or sell</button>');
      content.querySelector(".jump").addEventListener("click", () => form.scrollIntoView({ block: "center" }));
    }
    const input = $("qty");
    if (!input) return;
    const preview = () => $("tradePreview").textContent = d.preview(Math.max(0, +input.value || 0));
    const usd = $("usd");
    input.addEventListener("input", () => { if (usd) usd.value = ""; preview(); }); preview();
    usd?.addEventListener("input", () => { input.value = d.forDollars(Math.max(0, +usd.value || 0)); preview(); });
    $("maxBtn")?.addEventListener("click", () => { input.value = d.max(); if (usd) usd.value = ""; preview(); });
    $("tradeForm").addEventListener("submit", e => {
      e.preventDefault();
      const side = e.submitter ? e.submitter.value : "buy";
      const cash = state.cash, out = d.trade(side, Number(input.value));
      if (out.error) return toast(out.error);
      const spent = cash - state.cash;
      const money_ = spent > .005 ? ` It cost ${money(spent)}. You have ${money(state.cash)} left.` : spent < -.005 ? ` You got back ${money(-spent)}. You now have ${money(state.cash)}.` : "";
      record(out.done, { why: $("whyNote")?.value.trim() || "", t: out.price ? asset : "", price: out.price || 0 });
      state.moves = (state.moves || 0) + 1; save(); $("modal").close(); render(); toast(out.done + (money_ && `.${money_}`), true); missions(); drawCoach();
      document.querySelector(`#quotes [data-asset="${asset}"]`)?.focus({ preventScroll: true });
    });
  }

  function moved(text) {
    for (const [line, move, only] of mode.headlines?.market || []) if (line === text) return only ? { ids: Object.keys(only), up: move > 0, move } : { up: move > 0, move };
    for (const [line, move, id, name] of mode.headlines?.named || []) if (line.replace("{name}", name) === text) return { ids: [id], up: move > 0, move };
    return null;
  }

  let report = null;
  // The whole-market fund or index in this mode.
  const whole = () => mode.fund?.[0] || Object.keys(mode.parts || {})[0];
  // "AERO +9.2%": what a headline's price did, from the prices before the news to now.
  function impact(ids, was, s) {
    const list = (ids?.length ? ids : [whole()]).filter(t => was[t] && s.history[t]).slice(0, 2);
    return list.map(t => `${t} ${pct(s.history[t].at(-1) / was[t] - 1)}`).join(", ");
  }
  const prices = s => Object.fromEntries(Object.entries(s.history).map(([t, h]) => [t, h.at(-1)]));
  // Company news must push that price the way the headline says, even if other things pulled against it.
  function settle(s, was, news) {
    const set = (t, price) => { const h = s.history[t], old = h.at(-1); s.history[t] = [...h.slice(0, -1), price]; mode.shocked?.(s, t, old); };
    // One headline about the whole market: the whole market goes that way.
    const wide = news.map(moved).filter(h => h && !h.ids), idx = whole();
    if (wide.length === 1 && was[idx] && s.history[idx] && (s.history[idx].at(-1) > was[idx]) !== wide[0].up) {
      const by = was[idx] * (1 + wide[0].move * .6) / s.history[idx].at(-1);
      [...new Set([idx, ...(mode.parts?.[idx] || [])])].forEach(t => { if (s.history[t]) set(t, s.history[t].at(-1) * by); });
    }
    news.forEach(text => (moved(text)?.ids || []).forEach(t => {
      const hit = moved(text), h = s.history[t];
      if (!h || !was[t] || (h.at(-1) > was[t]) === hit.up) return;
      const old = h.at(-1);
      s.history[t] = [...h.slice(0, -1), was[t] * (1 + hit.move * .6)];
      mode.shocked?.(s, t, old);
    }));
  }
  const remember = (key, value) => { if (value) state.impact = Object.fromEntries([[key, value], ...Object.entries(state.impact || {}).filter(([k]) => k !== key)].slice(0, 80)); };
  function missions() {
    const won = Coach.check(mode, state);
    if (won.length) { save(); setTimeout(() => toast(`Mission done: ${won[0]}`), 2700); }
    return won;
  }
  const line = (label, v) => `<li><span>${label}</span><b class="${tone(v)}">${signed(v)}</b></li>`;
  // One thing to do next, until a new player has been round the whole loop once.
  function drawNext() {
    const step = !state.trades.length ? "Next step: buy something. Tap one in the list below."
      : state.week === 1 && !state.partial ? "Next step: move time on with the buttons above and watch what happens."
      : !state.sawPortfolio ? "Next step: open Portfolio to see how you are doing."
      : !(state.passed || []).length ? "Next step: take a short quiz in Lessons." : "";
    $("nextStep").hidden = !step;
    $("nextStep").textContent = step;
  }
  // What happened to one thing you own, in plain words. The name stays apart so it can be translated alone.
  function sentence(r) {
    const amount = money(Math.abs(r.delta)), won = r.delta > 0, say = text => `<b>${esc(r.name)}</b><br><span>${text}</span>`;
    // A price that moved one way while the value moved the other (bond interest) gets the plain version.
    if (r.pct === undefined || !r.n || (Math.abs(r.pct) >= .0005 && r.pct > 0 !== won)) return say(won ? `What you own gained ${amount}.` : `What you own lost ${amount}.`);
    const own = Number(r.n.toFixed(4)).toLocaleString("en-US", { maximumFractionDigits: 4 });
    const price = Math.abs(r.pct) < .0005 ? "The price barely moved." : `The price ${r.pct > 0 ? "rose" : "fell"} ${Math.abs(r.pct * 100).toFixed(1)}%.`;
    return say(`${price} ${won ? `You own ${own}, so you gained ${amount}.` : `You own ${own}, so you lost ${amount}.`}`);
  }
  function drawCoach() {
    drawNext();
    const tips = Coach.tips(mode, state);
    $("why").hidden = !report && !tips.length;
    if ($("recap")) {
      $("recap").hidden = !report;
      if (report) $("recap").innerHTML = `<span class="${tone(report.total)}">${report.total > .005 ? `Your account went up ${money(report.total)}.` : report.total < -.005 ? `Your account went down ${money(-report.total)}.` : "Your account did not change."}</span><u>See why</u>`;
    }
    $("why").innerHTML = (report ? `<h2>Why your money changed</h2><p>${report.total > .005 ? `Your account went up ${money(report.total)}.` : report.total < -.005 ? `Your account went down ${money(-report.total)}.` : "Your account did not change."}</p>
      <ul class="changes">${report.rows.map(r => `<li><span>${sentence(r)}</span></li>`).join("")}${report.other ? line("Interest, dividends, rent, bills and closed positions", report.other) : ""}</ul>${report.fees ? `<p class="soft">Already counted when you traded, so not part of this change: ${money(report.fees)} in trading costs.</p>` : ""}
      ${report.news.length ? `<p class="soft">News that touched what you own:</p><ul>${report.news.map(t => `<li>${esc(t)}</li>`).join("")}</ul>` : report.rows.length ? `<p class="soft">No headline about what you own. Prices also move a little on their own.</p>` : ""}
      ${(([good, next]) => `${good ? `<p><b>What went well:</b> ${good}</p>` : ""}<p><b>One thing to try:</b> ${next}</p>`)(Coach.recap(mode, state))}
      ${!report.rows.length && !report.other ? `<p class="soft">You did not own anything that moved, so there is nothing to explain yet.</p>` : ""}` : "<h2>A tip for you</h2>")
      + tips.map(t => `<p class="tip">${esc(t)}</p>`).join("");
    const list = Coach.MISSIONS[mode.id], done = state.done || [];
    $("missionCount").textContent = `${list.filter(m => done.includes(m[0])).length} of ${list.length} done`;
    $("missionList").innerHTML = list.map(([key, title, how]) => `<li class="${done.includes(key) ? "done" : ""}">${icon("check")}<span><b>${title}</b><small>${how}</small></span></li>`).join("");
  }

  let fills = [];
  // Between two turns, `partial` holds how many days have passed. The newest entry in each price
  // history (and in the worth line) is then a stand-in for today, replaced as more days pass.
  const tracked = () => Object.keys(state.history);
  function setLast(t, value) {
    const old = state.history[t].at(-1);
    state.history[t] = [...state.history[t].slice(0, -1), value];
    mode.shocked?.(state, t, old);
  }
  function unwind() {
    if (!state.partial) return;
    tracked().forEach(t => {
      const old = state.history[t].at(-1);
      state.history[t] = state.history[t].slice(0, -1);
      mode.shocked?.(state, t, old);
    });
    state.worth = state.worth.slice(0, -1);
  }
  // Finishes the turn in progress and returns its headlines.
  function turn() {
    const part = state.partial;
    unwind(); state.partial = null; state.breaking = []; state.fresh = [];
    const was = prices(state);
    const news = part ? Challenge.fixed(part.seed, () => mode.advance(state)) : Challenge.run(`${mode.id}:${state.week}`, () => mode.advance(state));
    state.week++;
    Object.entries(part?.bump || {}).forEach(([t, by]) => { if (state.history[t]) setLast(t, state.history[t].at(-1) * by); });
    settle(state, was, news);
    news.forEach(text => {
      const hit = moved(text);
      if (!hit) return;
      state.log = [{ w: state.week, text, ids: hit.ids, up: hit.up }, ...(state.log || [])].slice(0, 80);
      remember(`${Period} ${state.week}: ${text}`, impact(hit.ids, was, state));
    });
    state.worth = [...state.worth, worth()].slice(-1040);
    state.news = [...news.map(t => `${Period} ${state.week}: ${t}`).reverse(), ...state.news].slice(0, 30);
    state.moves = 0;
    fills.push(...fill());
    return news;
  }
  // One day: work out where the turn will end, then walk part of the way there.
  function step() {
    const part = state.partial || { d: 0, seed: `${Date.now()}:${Math.random()}`, bump: {} };
    if (part.d + 1 >= DAYS) return turn();
    unwind();
    state.partial = { ...part, d: part.d + 1 };
    const later = JSON.parse(JSON.stringify(state));
    const was = prices(state);
    const news = Challenge.fixed(part.seed, () => mode.advance(later));
    settle(later, was, news);
    const headlines = news.filter(moved), jump = {};
    // How far each price jumps today because of the news. The rest of the turn's move arrives day by day.
    tracked().forEach(t => {
      const up = later.history[t].at(-1) > was[t];
      const pushes = headlines.map(moved).filter(h => h.up === up && (!h.ids || h.ids.includes(t) || (mode.parts?.[t] || []).some(id => h.ids.includes(id))));
      jump[t] = pushes.reduce((a, h) => a * (1 + h.move / (h.ids && mode.parts?.[t] ? mode.parts[t].length : 1)), 1);
    });
    const d = state.partial.d, rnd = Challenge.seeded(`${part.seed}:${d}`);
    tracked().forEach(t => {
      const from = state.history[t].at(-1), shock = jump[t], to = later.history[t].at(-1) * (part.bump[t] || 1) / shock;
      // A little wobble, biggest mid-turn and gone by the end. Indexes stay smooth.
      const wobble = mode.parts?.[t] ? 0 : (rnd() - .5) * 2 * mode.shape(t).vol * Math.sqrt(d * (DAYS - d)) / DAYS;
      state.history[t] = [...state.history[t], from * Math.exp(Math.log(to / from) * d / DAYS + wobble) * shock];
      mode.shocked?.(state, t, from);
    });
    state.fresh = [];
    state.breaking = headlines.map(text => { remember(text, impact(moved(text).ids, was, state)); return text; });
    state.worth = [...state.worth, worth()];
    fills.push(...fill());
    return null;
  }

  // Moves time on by whole turns, or by one day.
  function advance(n) {
    const was = Coach.before(mode, state);
    let finished = false;
    if (n) { for (let i = 0; i < n; i++) turn(); finished = true; }
    else finished = !!step();
    if (finished) { report = Coach.after(mode, state, was); state.chased = state.dumped = false; }
    else report = Coach.change(mode, state, was);
    save(); render();
    toast(fills.length ? fills[0] : !n ? "One day passed." : n === 1 ? `One ${period} passed.` : `${n} ${period}s passed.`);
    fills = [];
    missions();
  }

  // Fast forward: a year of weeks, stopping when something big happens so you can decide what to do.
  // Things that need a decision right now, whenever they happen.
  const urgent = text => /^Margin call|^You are out of cash/.test(text);
  const big = text => {
    const hit = moved(text), size = mode.big || { all: .03, own: .07 };
    return !!hit && Math.abs(hit.move) >= (hit.ids ? size.own : size.all) && (!hit.ids || mode.positions(state).some(p => hit.ids.includes(p.id)));
  };
  const last = id => state.history[id].at(-1);
  // A year is 52 weekly turns, or 12 monthly ones.
  const YEAR = period === "month" ? 12 : 52, APART = period === "month" ? 3 : 12;
  function fastForward() {
    const was = Coach.before(mode, state);
    const run = state.ff || { left: YEAR, week: state.week, worth: worth(), index: last(mode.fund[0]) };
    let stop = "";
    while (run.left > 0 && !stop) {
      const news = turn(); run.left--;
      // Some time between stops, so a year pauses a few times and not over and over.
      if (run.left > 0) stop = news.find(urgent) || ((run.last || YEAR) - run.left >= APART ? news.find(big) || "" : "");
      if (stop) run.last = run.left;
    }
    state.ff = run.left > 0 ? run : null;
    report = Coach.after(mode, state, was); state.chased = state.dumped = false; fills = [];
    save(); render(); missions();
    const mine = worth() / run.worth - 1, index = last(mode.fund[0]) / run.index - 1;
    $("dialogContent").innerHTML = stop ? `<h2 id="modalTitle">Big news</h2><p class="big-news">${esc(stop)}</p>
        <p>Since you started: you <b class="${tone(mine)}">${pct(mine)}</b>, ${mode.benchName.toLowerCase()} <b class="${tone(index)}">${pct(index)}</b>.</p>
        <p>What will you do? You can buy, sell or do nothing. Doing nothing is a choice too.</p>
        <div class="buttons"><button type="button" class="primary" data-ff="go">Keep going, ${run.left} ${period}s left</button><button type="button" class="secondary" data-ff="look">Stop and look at the market</button></div>`
      : `<h2 id="modalTitle">Your year in review</h2>${Review.html(mode, state, run)}<div class="buttons"><button type="button" class="primary" data-ff="look">Back to the market</button></div>`;
    drawYear();
    if (!$("modal").open) $("modal").showModal();
    $("dialogContent").scrollTop = $("modal").scrollTop = 0;
  }
  const drawYear = () => { const b = $("yearBtn"); if (b) b.textContent = state.ff ? `Finish the year, ${state.ff.left} ${period}s left` : "Fast forward 1 year"; };

  // Prices move on their own: one step for each day since the last visit.
  function catchUp() {
    if (Challenge.code) return;
    const today = Clock.today();
    if (!state.lastDay || state.lastDay >= today) { state.lastDay ||= today; return save(); }
    const days = Clock.since(state.lastDay).slice(-30);
    state.lastDay = today;
    if (days.length) {
      const was = Coach.before(mode, state);
      let finished = false;
      days.forEach(() => { if (step()) finished = true; });
      if (finished) { report = Coach.after(mode, state, was); state.chased = state.dumped = false; }
      else report = Coach.change(mode, state, was);
    }
    save(); render();
    if (fills.length) toast(fills[0]);
    fills = [];
    if (days.length) missions();
  }

  // Each weekday, new headlines (and real interest rates) reach the market.
  function applyWeekly(data) {
    // A class challenge must be the same for everyone, so this week's extra news stays out.
    if (Challenge.code || !data || data.week === state.weekly) return;
    const events = data.markets[mode.id] || [], told = [], was = prices(state);
    events.forEach(event => {
      let hit = false;
      Object.entries(event.moves).forEach(([t, move]) => {
        // Bonds are priced from interest rates, so the bond mode works out its own prices.
        if (mode.weeklyBonds || !state.history[t]) return;
        const h = state.history[t], old = h.at(-1);
        state.history[t] = [...h.slice(0, -1), old * (1 + move)];
        Object.entries(mode.parts || {}).forEach(([index, ids]) => {
          if (!ids.includes(t)) return;
          const i = state.history[index];
          state.history[index] = [...i.slice(0, -1), i.at(-1) * (1 + move / ids.length)];
        });
        mode.shocked?.(state, t, old);
        if (state.partial) state.partial.bump[t] = (state.partial.bump[t] || 1) * (1 + move);
        hit = true;
      });
      if (hit || mode.weeklyBonds) told.push(event);
    });
    mode.weekly?.(state, data, events);
    // Nobody has traded yet, so the race against the index starts after this news.
    if (state.worth.length === 1 && !state.trades.length) state.indexStart = mode.bench(state, 1)[0];
    state.weekly = data.week;
    state.fresh = told.map(e => e.text);
    told.forEach(e => {
      const up = Object.values(e.moves)[0] * (mode.weeklyBonds ? -1 : 1) > 0;
      state.log = [{ w: state.week, text: e.text, ids: Object.keys(e.moves), up }, ...(state.log || [])].slice(0, 80);
    });
    told.forEach(e => {
      const text = impact(Object.keys(e.moves).filter(t => state.history[t]), was, state);
      remember(e.text, text); remember(`${Period} ${state.week}: ${e.text}`, text);
    });
    state.news = [...state.fresh.map(t => `${Period} ${state.week}: ${t}`), ...state.news].slice(0, 30);
    state.worth = [...state.worth.slice(0, -1), worth()];
    save(); render();
  }

  function showQuiz(i) {
    const l = mode.lessons[i];
    open(`<h2 id="modalTitle">${l.title}</h2><form id="quizForm">${l.quiz.map(([q, choices], n) => `<fieldset><legend>${q}</legend>${choices.map((c, k) => `<label class="choice"><input type="radio" name="q${n}" value="${k}" required><span>${c}</span></label>`).join("")}</fieldset>`).join("")}<p class="note" id="quizResult" hidden></p><button class="primary" type="submit">Check answers</button></form>`);
    $("quizForm").addEventListener("submit", e => {
      e.preventDefault();
      const form = new FormData(e.target), right = l.quiz.filter((q, n) => Number(form.get("q" + n)) === q[2]).length;
      $("quizResult").hidden = false;
      $("quizResult").textContent = right === l.quiz.length ? "All correct." : `${right} of ${l.quiz.length} right. Check the lesson and try again.`;
      if (right === l.quiz.length && !state.passed.includes(i)) { state.passed.push(i); save(); drawLessons(); missions(); }
    });
  }

  function go(next) {
    hideToast();
    view = next;
    if (view === "portfolio" && state.trades.length && !state.sawPortfolio) { state.sawPortfolio = true; save(); }
    document.querySelectorAll(".view").forEach(v => v.classList.toggle("active", v.id === view));
    document.querySelectorAll(".nav[data-view]").forEach(b => { const on = b.dataset.view === view; b.classList.toggle("active", on); on ? b.setAttribute("aria-current", "page") : b.removeAttribute("aria-current"); });
    $("timeBar").hidden = view === "lessons" || view === "mentor";
    if ($("levelBar")) $("levelBar").hidden = view === "mentor" || view === "lessons";
    $("pageTitle").textContent = { market: mode.title, portfolio: "Portfolio", lessons: "Lessons", mentor: "Ask AI" }[view];
    window.scrollTo(0, 0); render();
  }

  document.addEventListener("click", e => {
    const hit = s => e.target.closest(s); let el;
    if ((el = hit("[data-view]"))) go(el.dataset.view);
    else if ((el = hit("[data-asset]"))) showAsset(el.dataset.asset);
    else if ((el = hit("[data-cancel]"))) { state.pending.splice(Number(el.dataset.cancel), 1); save(); render(); toast("Order cancelled."); }
    else if ((el = hit("[data-range]"))) { current.d.setRange(Number(el.dataset.range)); showAsset(current.asset); }
    else if ((el = hit("[data-quiz]"))) showQuiz(Number(el.dataset.quiz));
    else if ((el = hit("[data-opt]"))) current.d.choose(el.dataset.opt, el.dataset.v);
    else if ((el = hit("[data-sell]"))) {
      const done = current.d.sell(Number(el.dataset.sell));
      if (done) { record(done); state.moves = (state.moves || 0) + 1; save(); $("modal").close(); render(); toast(done); missions(); drawCoach(); }
    }
  });
  $("weekBtn").insertAdjacentHTML("beforebegin", `<button class="primary" id="dayBtn">${icon("next")}Next day</button>`);
  $("weekBtn").className = "secondary";
  $("weekBtn").textContent = `Next ${period}`;
  $("resetBtn").setAttribute("aria-label", "Start over");
  $("dayBtn").addEventListener("click", () => advance(0));
  if (Challenge.code) { $("dayBtn").hidden = true; $("weekBtn").className = "primary"; }
  $("monthBtn").textContent = `Skip ${mode.skip || 4} ${period}s`;
  $("weekBtn").addEventListener("click", () => advance(1));
  $("monthBtn").addEventListener("click", () => advance(mode.skip || 4));
  if (!Challenge.code) {
    $("monthBtn").insertAdjacentHTML("afterend", '<button class="secondary" id="yearBtn"></button>');
    $("yearBtn").addEventListener("click", fastForward);
    $("dialogContent").addEventListener("click", e => {
      const b = e.target.closest("[data-ff]"); if (!b) return;
      if (b.dataset.ff === "go") fastForward(); else { $("modal").close(); go("market"); }
    });
    $("benchTitle").closest(".panel").insertAdjacentHTML("afterend", '<p><button type="button" class="secondary" id="reviewBtn">My report so far</button></p>');
    $("reviewBtn").addEventListener("click", () => {
      const line = mode.bench(state, state.worth.length), now = last(mode.fund[0]);
      $("dialogContent").innerHTML = `<h2 id="modalTitle">Your report so far</h2>${Review.html(mode, state, { week: 1, worth: mode.start, index: line.length ? now * line[0] / line.at(-1) : now })}`;
      $("modal").showModal();
    });
    drawYear();
  }
  $("resetBtn").addEventListener("click", () => { if (!confirm(`Start ${mode.title.toLowerCase()} over? Your other modes are not affected.`)) return; // Starting over keeps what you have learned.
    state = { ...fresh(), done: state.done || [], passed: state.passed, lastDay: Clock.today() }; report = null; save(); Mentor.clear(); render(); Weekly.get().then(applyWeekly); toast("Started over."); });
  $("closeDialog").addEventListener("click", () => $("modal").close());
  $("modal").addEventListener("click", e => { if (e.target === $("modal")) $("modal").close(); });

  document.title = `VentureLab: ${mode.title.toLowerCase()}`;
  $("pageTitle").textContent = $("listPanel").dataset.title = mode.title;
  $("listTitle").textContent = mode.listTitle || "Today's prices";
  $("listHint").textContent = mode.listHint;
  $("sparkHint").textContent = "Small chart: past month. Percent: this " + period + ".";
  $("heldLabel").textContent = mode.heldLabel || "Invested";
  $("benchTitle").textContent = `You against the ${mode.benchName.toLowerCase()}`;

  $("shareBtn").addEventListener("click", () => {
    const change = worth() / mode.start - 1;
    shareResult(`My VentureLab ${mode.title.toLowerCase()} account is ${change >= 0 ? "up" : "down"} ${Math.abs(change * 100).toFixed(1)}% after ${state.week - 1} ${period}s. Can you beat it?`, `market.html?m=${mode.id}`, toast);
  });
  $("market").insertAdjacentHTML("afterbegin", `<details class="how panel"><summary>How to play</summary><button type="button" class="secondary" id="tourBtn">Show me around</button><ol>${[mode.listHint, `Press Next day or Next ${period} to move time forward and read the headlines.`, `Open Portfolio to compare your account with the ${mode.benchName.toLowerCase()}.`, "Read the lessons and take the quizzes. All money here is pretend."].map(t => `<li>${t}</li>`).join("")}</ol></details>`);
  // First visit to this market: what it is, then where everything lives.
  const tourSteps = [
    [null, `Welcome to ${mode.title === "Stock market" ? "the " : ""}${mode.title.toLowerCase()}`, mode.intro],
    ["#quotes li:not(.group)", mode.tourPick[0], mode.tourPick[1]],
    [Challenge.code ? "#weekBtn" : "#dayBtn", "Move time forward", `Move time on by a day or a ${period} and watch prices change. They also move on their own each real day.`],
  ];
  $("tourBtn").addEventListener("click", () => { go("market"); Tour.start(mode.id, tourSteps); });
  document.querySelector('link[rel="canonical"]').href = `https://venturelab.pages.dev/market?m=${mode.id}`;
  document.querySelector('meta[name="description"]').content = `${mode.title}: ${mode.listHint} Free practice with pretend money.`;

  const answers = q => {
    const t = q.toLowerCase();
    if (/portfolio|account/.test(t)) return `You have ${money(state.cash)} in cash and ${mode.count(state)} position(s). Your account is worth ${money(worth())}.`;
    const words = s => s.toLowerCase().match(/[a-z]{4,}/g) || [];
    const asked = words(t);
    const scored = mode.lessons.map(l => [asked.filter(w => (l.title + " " + l.summary).toLowerCase().includes(w.replace(/s$/, ""))).length, l]).sort((a, b) => b[0] - a[0]);
    return scored[0][0] ? scored[0][1].body : `The built-in helper only knows these topics: ${mode.lessons.map(l => l.title.toLowerCase()).join(", ")}, and your portfolio.`;
  };
  Mentor.init(() => ({ mode: mode.title.toLowerCase(), about: mode.about, time: `${period} ${state.week}`, startingCash: mode.start, cash: Math.round(state.cash), accountValue: Math.round(worth()), ...mode.snapshot(state) }),
    { builtIn: answers, start: mode.questions, subject: `About ${mode.title.toLowerCase()} and your game` });

  $("market").querySelector(".how").insertAdjacentHTML("afterend", '<section class="panel fresh" id="freshNews" hidden><h2>Latest news</h2><ul id="freshList"></ul></section>');
  const rules = mode.id !== "stocks" ? "" : `<details class="how panel rules"><summary>Buffett's rules for investing</summary><p>Warren Buffett was one of the most successful investors ever. These are his ideas in our words.</p><ol>${Coach.RULES.map(([rule, means, from, url]) => `<li><b>${rule}</b><span>${means}</span><small>${url ? `<a href="${url}" target="_blank" rel="noopener">${from}</a>` : from}</small></li>`).join("")}</ol><p class="soft">VentureLab is not connected to Warren Buffett or Berkshire Hathaway. This is for learning, not real investing advice.</p></details>`;
  $("freshNews").insertAdjacentHTML("afterend", `<section class="panel why" id="why" aria-live="polite" hidden></section><details class="how panel missions"><summary>Missions <span id="missionCount"></span></summary><ul id="missionList"></ul><p><a href="progress.html">See all your progress</a></p></details>${rules}`);
  if (Challenge.code) {
    $("market").insertAdjacentHTML("afterbegin", `<section class="panel challenge"><h2>Class challenge</h2><p>Code: <b class="noT">${Challenge.code}</b></p><p>Everyone with this code gets the same prices and news. Play to ${period} ${Challenge.END}, then compare account values.</p><p id="challengeResult" aria-live="polite"></p><p><a href="market.html?m=${mode.id}">Leave the challenge</a></p></section>`);
    $("resetBtn").hidden = true;
  }
  $("listHint").insertAdjacentHTML("beforebegin", `<details class="index-help"><summary>${mode.fund[1]}</summary><p>${mode.fund[2]}</p></details>`);
  $("portfolio").insertAdjacentHTML("beforeend", '<div id="tzLine"></div>');
  // The question sits at the top of the market until answered; after that the setting lives in Portfolio.
  // Prices come first. News and the money report sit beside them, help and missions underneath.
  const cols = $("market").querySelector(".market-cols"), side = document.createElement("div"), headlines = $("news").closest(".panel");
  side.className = "side";
  side.append($("why"), $("freshNews"), headlines);
  cols.append(side);
  cols.after(...["how:not(.missions):not(.rules)", "missions", "rules"].map(c => $("market").querySelector(`.${c}`)).filter(Boolean));
  // On a narrow screen the report is below the prices, so a short line points to it.
  cols.insertAdjacentHTML("beforebegin", '<button type="button" class="recap" id="recap" hidden></button>');
  cols.insertAdjacentHTML("beforebegin", '<p class="next-step" id="nextStep" role="status" hidden></p>');
  $("recap").addEventListener("click", () => $("why").scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }));
  Clock.panel($("tzLine"), render);
  $("holdings").closest(".panel").insertAdjacentHTML("afterend", '<div class="panel adv-only" id="pendingPanel" hidden><h2>Waiting orders</h2><ul id="pendingList" class="history"></ul></div>');
  $("trades").insertAdjacentHTML("afterend", '<p><button type="button" class="secondary" id="csvBtn">Download my orders (spreadsheet)</button></p>');
  $("csvBtn").addEventListener("click", download);
  $("benchTitle").closest(".panel").insertAdjacentHTML("afterend", '<div class="panel adv-only"><h2>Your scorecard</h2><div id="score"></div></div>');
  $("main").querySelector("footer").insertAdjacentHTML("beforebegin", '<div id="levelBar"></div>');
  Pro.toggle($("levelBar"), render);
  missions();
  save(); render();
  catchUp();
  if (!Challenge.code) Tour.first(mode.id, tourSteps);
  Weekly.get().then(applyWeekly);
}
