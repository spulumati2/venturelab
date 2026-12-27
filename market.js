// Shared screen for every market mode. Each file in modes/ adds one entry to MODES.
const MODES = {};

const Kit = (() => {
  const money = n => (n < 0 && Math.abs(n) >= .005 ? "-$" : "$") + Math.abs(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const signed = n => (n >= .005 ? "+" : "") + money(n);
  const pct = n => (n > 0 ? "+" : "") + (n * 100).toFixed(1) + "%";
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
  const orderForm = ({ label, step = 1, value = 1, buy = "Buy", sell = "Sell", canSell, max = true }) => `<form id="tradeForm" novalidate><label for="qty">${label}</label>
    <div class="invest-row"><input id="qty" type="number" inputmode="decimal" min="${step}" step="${step}" value="${value}">${max ? '<button class="ghost" type="button" id="maxBtn">Max</button>' : ""}<button class="primary" type="submit" value="buy">${buy}</button>${sell ? `<button class="secondary" type="submit" value="sell" ${canSell ? "" : "disabled"}>${sell}</button>` : ""}</div>
    <p class="soft" id="tradePreview"></p></form>`;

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
  const feeOf = t => t === IDX ? 0 : typeof cfg.fee === "function" ? cfg.fee(info[t]) : cfg.fee || 0;
  // Interest a bond has earned since its last payment. The buyer pays it to the seller.
  const owed = (s, t) => t !== IDX && cfg.accrued ? cfg.accrued(info[t], s) : 0;
  const percent = f => `${+(f * 100).toFixed(2)}%`;
  const price = (s, t) => s.history[t].at(-1);
  const units = n => Number(n.toFixed(4)).toLocaleString("en-US", { maximumFractionDigits: 4 });
  const clean = n => Math.floor(n / step + 1e-7) * step;
  const round = n => Number(n.toFixed(4));

  return {
    ...cfg,
    headlines: {
      market: cfg.market || [],
      named: cfg.assets.flatMap(a => (cfg.own?.(a) || []).map(([line, move]) => [line, move, a.t, a.name]))
    },
    per: 5,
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
      return { id: t, tag: t, index: t === IDX, name: info[t].name, sub: (cfg.sub ? cfg.sub(info[t], s) : info[t].sector) + (h ? `. You own ${units(h.shares)}` : ""), price: money(price(s, t)), change: back(s.history[t]), spark: StockChart.spark(this, s, t, 5) };
    }) }]; },
    holdings(s) {
      return { head: ["Name", cfg.unitsName, "Average cost", "Price", "Value", "Gain or loss"], rows: Object.entries(s.holdings).map(([t, h]) => {
        const value = h.shares * (price(s, t) + owed(s, t)), diff = value - h.shares * h.cost;
        return { id: t, at: h.at, name: info[t].name, cells: [units(h.shares), money(h.cost), money(price(s, t)), money(value), signed(diff)], diff };
      }) };
    },
    detail(s, t) {
      const a = info[t], h = s.holdings[t], p = price(s, t), fee = feeOf(t), extra = owed(s, t);
      const unit = p * (1 + fee) + extra;
      const note = (fee ? `, including ${percent(fee)} ${cfg.feeName || "fee"}` : "") + (extra ? ` and ${money(extra)} of interest each owed to the seller` : "");
      return {
        tag: t, index: t === IDX, title: a.name, sub: a.desc,
        body: `${StockChart.block(this, s, t, a.name, 5)}
          ${cfg.facts && t !== IDX ? facts(cfg.facts(a, s, p)) : ""}
          ${fee ? facts([["You can buy at", money(p * (1 + fee))], ["You can sell at", money(p * (1 - fee))]]) : ""}
          <p class="note">${h ? `You own ${units(h.shares)}, bought at ${money(h.cost)} each on average.` : "You do not own any yet."} Cash available: ${money(s.cash)}.</p>
          ${orderForm({ label: `Number of ${cfg.unitsName.toLowerCase()}`, step, value: cfg.startQty || 1, canSell: !!h })}`,
        max: () => round(clean(s.cash / unit)),
        preview: n => `Buying costs ${money(n * unit)}${note}. You can buy up to ${units(round(clean(s.cash / unit)))}.`,
        trade(side, raw) {
          const n = round(clean(raw)), own = h ? h.shares : 0;
          if (!(raw > 0) || Math.abs(n - raw) > 1e-7) return { error: step === 1 ? "Enter a whole number." : `Use steps of ${step}.` };
          if (side === "buy") {
            const cost = n * unit;
            if (cost > s.cash + 1e-6) return { error: "Not enough cash for that many." };
            s.cash -= cost;
            s.fees = (s.fees || 0) + n * p * fee;
            if (t !== IDX) { s.since ||= {}; if (!h) s.since[t] = s.week; if (back(s.history[t]) > .08) s.chased = true; }
            s.holdings[t] = { shares: round(own + n), cost: (own * (h ? h.cost : 0) + n * p * (1 + fee)) / (own + n), at: h?.at || Date.now() };
          } else {
            if (n > own + 1e-9) return { error: `You only own ${units(own)}.` };
            s.cash += n * (p * (1 - fee) + extra);
            s.fees = (s.fees || 0) + n * p * fee;
            if (t !== IDX && back(s.history[t]) < -.08 && h.cost > p) s.dumped = true;
            const left = round(own - n);
            if (left < step) delete s.holdings[t]; else s.holdings[t] = { shares: left, cost: h.cost, at: h.at };
          }
          return { done: `${side === "buy" ? "Bought" : "Sold"} ${units(n)} ${t} at ${money(p)}` };
        }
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
        news: (Array.isArray(d.news) ? d.news : []).map(String).slice(0, 30), trades: (Array.isArray(d.trades) ? d.trades : []).map(t => t && typeof t === "object" ? { at: num(t.at), text: String(t.text), when: String(t.when) } : String(t)).slice(0, 40),
        partial: d.partial && d.partial.d >= 1 && typeof d.partial.seed === "string" ? { d: Math.floor(d.partial.d), seed: d.partial.seed, bump: d.partial.bump || {} } : null,
        lastDay: /^\d{4}-\d{2}-\d{2}$/.test(d.lastDay) ? d.lastDay : "",
        log: (Array.isArray(d.log) ? d.log : []).filter(e => e && typeof e.text === "string" && Number.isFinite(e.w)).slice(0, 80),
        passed: (Array.isArray(d.passed) ? d.passed : []).filter(i => mode.lessons[i]),
        weekly: String(d.weekly || ""),
        done: Array.isArray(d.done) ? d.done.map(String).slice(0, 20) : [], since: d.since && typeof d.since === "object" ? d.since : {}, turns: d.turns && typeof d.turns === "object" ? d.turns : {},
        dip: Array.isArray(d.dip) ? d.dip.map(String) : [], stayed: !!d.stayed, fees: num(d.fees), moves: num(d.moves), score: num(d.score), fresh: Array.isArray(d.fresh) ? d.fresh.map(String).slice(0, 4) : [], ...mode.restore(d) };
    } catch { return fresh(); }
  }

  // Trading days in one turn. Crypto never closes, so its week has seven.
  const DAYS = mode.id === "crypto" ? 7 : mode.per || 5;
  // Stocks, bonds, currencies and contracts take no orders at the weekend. A class challenge is always open.
  const closes = !["crypto", "property"].includes(mode.id) && !Challenge.code;
  const closed = () => closes && Clock.weekend();
  const CLOSED = "This market is closed for the weekend. You can look around now and order again on Monday.";
  let state = load(), current = null, toastTimer;
  const toast = text => { const t = $("toast"); t.textContent = text; t.classList.add("show"); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove("show"), 2600); };
  const worth = () => state.cash + mode.value(state);
  const save = () => { try { state.total = worth(); localStorage.setItem(KEY, JSON.stringify(state)); } catch { toast("This browser is blocking saves."); } };

  function drawMarket() {
    $("quotes").innerHTML = mode.list(state).map(group => `${group.title ? `<li class="group">${group.title}</li>` : ""}${group.rows.map(r =>
      `<li><button data-asset="${r.id}"><span class="ticker ${r.index ? "index" : ""}">${r.tag}</span><span class="who"><b>${esc(r.name)}</b><small>${esc(r.sub)}</small></span>${r.spark || ""}<span class="quote"><b>${r.price}</b><small class="${tone(r.change)}">${pct(r.change)}</small></span></button></li>`).join("")}`).join("");
    $("freshNews").hidden = !state.fresh?.length;
    $("freshList").innerHTML = (state.fresh || []).map(t => `<li>${esc(t)}</li>`).join("");
    $("news").innerHTML = state.news.map(n => `<li>${esc(n)}</li>`).join("") || `<li class="soft">Move forward a ${period} to get headlines.</li>`;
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
    $("trades").innerHTML = state.trades.map(t => typeof t === "string" ? `<li>${esc(t)}</li>`
      : `<li class="order"><time class="noT">${Clock.stamp(t.at)}</time><span>${esc(t.text)}</span><small>${esc(t.when)}</small></li>`).join("") || '<li class="soft">Your orders will show up here, with the date and time.</li>';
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
  const record = text => { state.trades = [{ at: Date.now(), text, when: when() }, ...state.trades].slice(0, 40); };
  function render() {
    $("dateLabel").textContent = when();
    $("closedNote").hidden = !closed();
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
    if (asset === mode.fund[0]) $("modalTitle").closest(".card-top").insertAdjacentHTML("afterend", `<p class="note">${mode.fund[2]}</p>`);
    if (closed()) {
      // Adding money to meet a margin call is still allowed.
      $("dialogContent").querySelectorAll('#tradeForm button:not([value="add"]), [data-sell]').forEach(b => b.disabled = true);
      $("modalTitle").closest(".card-top").insertAdjacentHTML("afterend", `<p class="note closed">${CLOSED}</p>`);
    }
    const input = $("qty");
    if (!input) return;
    const preview = () => $("tradePreview").textContent = d.preview(Math.max(0, +input.value || 0));
    input.addEventListener("input", preview); preview();
    $("maxBtn")?.addEventListener("click", () => { input.value = d.max(); preview(); });
    $("tradeForm").addEventListener("submit", e => {
      e.preventDefault();
      const side = e.submitter ? e.submitter.value : "buy";
      if (closed() && side !== "add") return toast(CLOSED);
      const out = d.trade(side, Number(input.value));
      if (out.error) return toast(out.error);
      record(out.done);
      state.moves = (state.moves || 0) + 1; save(); $("modal").close(); render(); toast(out.done); missions(); drawCoach();
    });
  }

  function moved(text) {
    for (const [line, move, only] of mode.headlines?.market || []) if (line === text) return only ? { ids: Object.keys(only), up: move > 0 } : { up: move > 0 };
    for (const [line, move, id, name] of mode.headlines?.named || []) if (line.replace("{name}", name) === text) return { ids: [id], up: move > 0 };
    return null;
  }

  let report = null;
  function missions() {
    const won = Coach.check(mode, state);
    if (won.length) { save(); setTimeout(() => toast(`Mission done: ${won[0]}`), 2700); }
    return won;
  }
  const line = (label, v) => `<li><span>${label}</span><b class="${tone(v)}">${signed(v)}</b></li>`;
  function drawCoach() {
    const tips = Coach.tips(mode, state);
    $("why").hidden = !report && !tips.length;
    $("why").innerHTML = (report ? `<h2>Why your money changed</h2><p>${report.total > .005 ? `Your account went up ${money(report.total)}.` : report.total < -.005 ? `Your account went down ${money(-report.total)}.` : "Your account did not change."}</p>
      <ul class="changes">${report.rows.map(r => line(esc(r.name), r.delta)).join("")}${report.other ? line("Interest, rent, bills and closed positions", report.other) : ""}${report.fees ? line("Trading costs from your earlier trades", -report.fees) : ""}</ul>
      ${report.news.length ? `<p class="soft">News that touched what you own:</p><ul>${report.news.map(t => `<li>${esc(t)}</li>`).join("")}</ul>` : ""}
      ${!report.rows.length && !report.other ? `<p class="soft">You did not own anything that moved, so there is nothing to explain yet.</p>` : ""}` : "<h2>A tip for you</h2>")
      + tips.map(t => `<p class="tip">${esc(t)}</p>`).join("");
    const list = Coach.MISSIONS[mode.id], done = state.done || [];
    $("missionCount").textContent = `${list.filter(m => done.includes(m[0])).length} of ${list.length} done`;
    $("missionList").innerHTML = list.map(([key, title, how]) => `<li class="${done.includes(key) ? "done" : ""}">${icon("check")}<span><b>${title}</b><small>${how}</small></span></li>`).join("");
  }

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
    unwind(); state.partial = null;
    const news = part ? Challenge.fixed(part.seed, () => mode.advance(state)) : Challenge.run(`${mode.id}:${state.week}`, () => mode.advance(state));
    state.week++;
    Object.entries(part?.bump || {}).forEach(([t, by]) => { if (state.history[t]) setLast(t, state.history[t].at(-1) * by); });
    news.forEach(text => { const hit = moved(text); if (hit) state.log = [{ w: state.week, text, ...hit }, ...(state.log || [])].slice(0, 80); });
    state.worth = [...state.worth, worth()].slice(-1040);
    state.news = [...news.map(t => `${Period} ${state.week}: ${t}`).reverse(), ...state.news].slice(0, 30);
    state.moves = 0;
    return news;
  }
  // One day: work out where the turn will end, then walk part of the way there.
  function step() {
    const part = state.partial || { d: 0, seed: `${Date.now()}:${Math.random()}`, bump: {} };
    if (part.d + 1 >= DAYS) return turn();
    unwind();
    state.partial = { ...part, d: part.d + 1 };
    const later = JSON.parse(JSON.stringify(state));
    Challenge.fixed(part.seed, () => mode.advance(later));
    const d = state.partial.d, rnd = Challenge.seeded(`${part.seed}:${d}`);
    tracked().forEach(t => {
      const from = state.history[t].at(-1), to = later.history[t].at(-1) * (part.bump[t] || 1);
      // A little wobble, biggest mid-turn and gone by the end. Indexes stay smooth.
      const wobble = mode.parts?.[t] ? 0 : (rnd() - .5) * 2 * mode.shape(t).vol * Math.sqrt(d * (DAYS - d)) / DAYS;
      state.history[t] = [...state.history[t], from * Math.exp(Math.log(to / from) * d / DAYS + wobble)];
      mode.shocked?.(state, t, from);
    });
    state.worth = [...state.worth, worth()];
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
    toast(!n ? "One day passed." : n === 1 ? `One ${period} passed.` : `${n} ${period}s passed.`);
    missions();
  }

  // Prices move on their own: one step for each day since the last visit.
  function catchUp() {
    if (Challenge.code) return;
    const today = Clock.today();
    if (!state.lastDay || state.lastDay >= today) { state.lastDay ||= today; return save(); }
    const days = Clock.since(state.lastDay).filter(day => mode.id === "crypto" || !Clock.isWeekend(day)).slice(-30);
    state.lastDay = today;
    if (days.length) {
      const was = Coach.before(mode, state);
      let finished = false;
      days.forEach(() => { if (step()) finished = true; });
      if (finished) { report = Coach.after(mode, state, was); state.chased = state.dumped = false; }
      else report = Coach.change(mode, state, was);
    }
    save(); render();
    if (days.length) missions();
  }

  // Each weekday, new headlines (and real interest rates) reach the market.
  function applyWeekly(data) {
    // A class challenge must be the same for everyone, so this week's extra news stays out.
    if (Challenge.code || !data || data.week === state.weekly) return;
    const events = data.markets[mode.id] || [], told = [];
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
    state.weekly = data.week;
    state.fresh = told.map(e => e.text);
    told.forEach(e => {
      const up = Object.values(e.moves)[0] * (mode.weeklyBonds ? -1 : 1) > 0;
      state.log = [{ w: state.week, text: e.text, ids: Object.keys(e.moves), up }, ...(state.log || [])].slice(0, 80);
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
    view = next;
    document.querySelectorAll(".view").forEach(v => v.classList.toggle("active", v.id === view));
    document.querySelectorAll(".nav[data-view]").forEach(b => { const on = b.dataset.view === view; b.classList.toggle("active", on); on ? b.setAttribute("aria-current", "page") : b.removeAttribute("aria-current"); });
    $("timeBar").hidden = view === "lessons" || view === "mentor";
    $("pageTitle").textContent = { market: mode.title, portfolio: "Portfolio", lessons: "Lessons", mentor: "Ask AI" }[view];
    window.scrollTo(0, 0); render();
  }

  document.addEventListener("click", e => {
    const hit = s => e.target.closest(s); let el;
    if ((el = hit("[data-view]"))) go(el.dataset.view);
    else if ((el = hit("[data-asset]"))) showAsset(el.dataset.asset);
    else if ((el = hit("[data-range]"))) { current.d.setRange(Number(el.dataset.range)); showAsset(current.asset); }
    else if ((el = hit("[data-quiz]"))) showQuiz(Number(el.dataset.quiz));
    else if ((el = hit("[data-opt]"))) current.d.choose(el.dataset.opt, el.dataset.v);
    else if ((el = hit("[data-sell]"))) {
      if (closed()) return toast(CLOSED);
      const done = current.d.sell(Number(el.dataset.sell));
      if (done) { record(done); state.moves = (state.moves || 0) + 1; save(); $("modal").close(); render(); toast(done); missions(); drawCoach(); }
    }
  });
  $("weekBtn").insertAdjacentHTML("beforebegin", `<button class="primary" id="dayBtn">${icon("next")}Next day</button>`);
  $("weekBtn").className = "secondary";
  $("weekBtn").textContent = `Next ${period}`;
  $("dayBtn").addEventListener("click", () => advance(0));
  if (Challenge.code) { $("dayBtn").hidden = true; $("weekBtn").className = "primary"; }
  $("monthBtn").textContent = `Skip ${mode.skip || 4} ${period}s`;
  $("weekBtn").addEventListener("click", () => advance(1));
  $("monthBtn").addEventListener("click", () => advance(mode.skip || 4));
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
    [null, `Welcome to ${mode.title.toLowerCase()}`, mode.intro],
    ["#worth", "Your pretend money", `You start with ${money(mode.start).replace(".00", "")}. Nothing here is real, so mistakes cost nothing.`],
    ["#quotes li:not(.group)", mode.tourPick[0], mode.tourPick[1]],
    [Challenge.code ? "#weekBtn" : "#dayBtn", "Move time forward", `Move time on by a day or a ${period} and watch prices change. They also move on their own each real day.`],
    [".nav[data-view=portfolio]", "Check how you are doing", "See what you own, and whether you gained or lost money."],
    [".nav[data-view=lessons]", "Learn as you go", "Short lessons explain this market. Each one has a two-question quiz."],
    [".nav[data-view=mentor]", "Stuck? Ask", "Ask a question in your own words and get a plain answer."]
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

  $("market").querySelector(".how").insertAdjacentHTML("afterend", '<section class="panel fresh" id="freshNews" hidden><h2>New today</h2><ul id="freshList"></ul></section>');
  const rules = mode.id !== "stocks" ? "" : `<details class="how panel rules"><summary>Buffett's rules for investing</summary><p>Warren Buffett was one of the most successful investors ever. These are his ideas in our words.</p><ol>${Coach.RULES.map(([rule, means, from, url]) => `<li><b>${rule}</b><span>${means}</span><small>${url ? `<a href="${url}" target="_blank" rel="noopener">${from}</a>` : from}</small></li>`).join("")}</ol><p class="soft">VentureLab is not connected to Warren Buffett or Berkshire Hathaway. This is for learning, not real investing advice.</p></details>`;
  $("freshNews").insertAdjacentHTML("afterend", `<section class="panel why" id="why" aria-live="polite" hidden></section><details class="how panel missions"><summary>Missions <span id="missionCount"></span></summary><ul id="missionList"></ul><p><a href="progress.html">See all your progress</a></p></details>${rules}`);
  if (Challenge.code) {
    $("market").insertAdjacentHTML("afterbegin", `<section class="panel challenge"><h2>Class challenge</h2><p>Code: <b class="noT">${Challenge.code}</b></p><p>Everyone with this code gets the same prices and news. Play to ${period} ${Challenge.END}, then compare account values.</p><p id="challengeResult" aria-live="polite"></p><p><a href="market.html?m=${mode.id}">Leave the challenge</a></p></section>`);
    $("resetBtn").hidden = true;
  }
  $("market").insertAdjacentHTML("afterbegin", '<p class="note closed" id="closedNote" hidden></p>');
  $("closedNote").textContent = CLOSED;
  $("listHint").insertAdjacentHTML("beforebegin", `<p class="index-help"><b>${mode.fund[1]}</b><span>${mode.fund[2]}</span></p>`);
  $("market").insertAdjacentHTML("afterbegin", '<div id="tzAsk"></div>');
  $("portfolio").insertAdjacentHTML("beforeend", '<div id="tzLine"></div>');
  // The question sits at the top of the market until answered; after that the setting lives in Portfolio.
  const zones = () => {
    const asked = !!localStorage.getItem("venturelab-tz");
    $("tzAsk").innerHTML = "";
    Clock.panel($(asked ? "tzLine" : "tzAsk"), () => { zones(); render(); });
  };
  try { zones(); } catch {}
  missions();
  save(); render();
  catchUp();
  if (!Challenge.code) Tour.first(mode.id, tourSteps);
  Weekly.get().then(applyWeekly);
}
