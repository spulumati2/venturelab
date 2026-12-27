// Price charts in the style of a phone stocks app.
// The game saves one price per turn. Daily points and the years before the game began are
// worked out from those prices with a fixed random seed, so a chart looks the same every time.
const StockChart = (() => {
  const { money, tone, esc } = Kit;
  const YEAR = 260, PAST = YEAR * 30, START = YEAR * 3 / 4; // trading days. The game begins in October, so YTD differs from 6M and 1Y.
  const RANGES = [["1M", 22], ["3M", 65], ["6M", 130], ["YTD", 0], ["1Y", YEAR], ["2Y", YEAR * 2], ["5Y", YEAR * 5], ["20Y", YEAR * 20], ["All", Infinity]];
  let range = "1Y", cur = null;

  function seeded(key) {
    let h = 1779033703;
    for (let i = 0; i < key.length; i++) { h = Math.imul(h ^ key.charCodeAt(i), 3432918353); h = h << 13 | h >>> 19; }
    const next = () => { h = h + 0x6D2B79F5 | 0; let t = Math.imul(h ^ h >>> 15, 1 | h); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    next.normal = () => Math.sqrt(-2 * Math.log(next() || 1e-9)) * Math.cos(2 * Math.PI * next());
    return next;
  }

  // Prices for the turns before the saved history, oldest first, plus the made-up headlines of those years.
  function before(mode, id, hist, per) {
    const count = Math.max(0, Math.ceil((PAST - (hist.length - 1) * per) / per)), events = [];
    const parts = mode.parts?.[id];
    if (parts) {
      const whole = p => mode.state.partial ? mode.state.history[p].slice(0, -1) : mode.state.history[p];
      const past = parts.map(p => before(mode, p, whole(p), per));
      const lines = past.map((x, i) => [...x.prices, mode.state.history[parts[i]][0]]);
      const carry = mode.shape(id).carry || 0; // interest or income the parts' prices do not show
      let p = hist[0]; const prices = [];
      for (let k = 1; k <= count; k++) {
        let r = 0;
        lines.forEach(l => { const j = l.length - k; if (j > 0) r += (l[j] / l[j - 1] - 1) / lines.length; });
        p /= Math.max(.5, 1 + r + carry); prices.unshift(p);
      }
      return { prices, events: past[0].events.filter(e => e.market) };
    }
    const { vol, drift = 0, pull = .004, market = [], own = [], name = "", gap = .03, sector } = mode.shape(id);
    const rnd = seeded(`${mode.id}|${id}|${hist[0].toPrecision(9)}`), wide = seeded(`${mode.id}|${Math.round(mode.state.indexStart * 1000)}`);
    const base = Math.log(hist[0]), prices = [];
    let x = base;
    for (let k = 1; k <= count; k++) {
      let r = drift + rnd.normal() * vol;
      // Market headlines come from a shared seed, so every chart reacts in the same week.
      const roll = wide(), which = wide();
      if (market.length && roll < gap) {
        const [text, move, only] = market[Math.floor(which * market.length)];
        const hit = !only ? move : only[id];
        if (hit) { r += hit; events.push({ ago: (hist.length - 1 + k - 1) * per, text, up: hit > 0, market: true }); }
      }
      if (own.length && rnd() < gap) {
        const [text, move] = own[Math.floor(rnd() * own.length)];
        r += move; events.push({ ago: (hist.length - 1 + k - 1) * per, text: text.replace("{name}", name), up: move > 0 });
      }
      x += -r + pull * (base - drift * k - x);
      prices.unshift(Math.exp(x));
    }
    return { prices, events };
  }

  // Fill the days between two saved prices. The path starts and ends exactly on them.
  function days(mode, id, a, b, per, vol) {
    const rnd = seeded(`${id}|${a.toPrecision(9)}|${b.toPrecision(9)}`), walk = [0];
    for (let i = 1; i <= per; i++) walk.push(walk[i - 1] + rnd.normal() * vol / Math.sqrt(per));
    const la = Math.log(a), lb = Math.log(b), out = [];
    for (let i = 1; i < per; i++) out.push(Math.exp(la + (lb - la) * i / per + walk[i] - walk[per] * i / per));
    out.push(b);
    return out;
  }
  // `part` is how many days of the newest, unfinished turn have gone by.
  const daily = (mode, id, line, per, part) => {
    const vol = mode.shape(id).vol, out = [line[0]];
    for (let i = 1; i < line.length; i++) out.push(...days(mode, id, line[i - 1], line[i], part && i === line.length - 1 ? part : per, vol));
    return out;
  };

  const ago = d => {
    const say = (n, unit) => `${n} ${unit}${n === 1 ? "" : "s"} ago`;
    if (d <= 0) return "Today";
    if (d < 5) return say(d, "day");
    if (d < 44) return say(Math.round(d / 5), "week");
    if (d < YEAR) return say(Math.round(d / 21.7), "month");
    const y = Math.round(d / YEAR * 10) / 10;
    return say(y, "year");
  };
  const short = v => v >= 1e6 ? "$" + (v / 1e6).toFixed(2) + "M" : v >= 10000 ? "$" + (v / 1000).toFixed(1) + "K" : "$" + v.toFixed(v < 10 ? 3 : v < 100 ? 2 : 0);
  const moved = (from, to) => { const d = to - from, p = d / from * 100; return `${d >= .005 ? "+" : ""}${money(d)} (${p > 0 ? "+" : ""}${p.toFixed(Math.abs(p) >= 1000 ? 0 : 2)}%)`; };

  function plot() {
    const { all, events, per, week } = cur;
    const elapsed = START + (week - 1) * per + cur.part;
    const want = range === "YTD" ? Math.max(5, elapsed % YEAR) : RANGES.find(r => r[0] === range)[1];
    const data = all.slice(-(Math.min(want, all.length - 1) + 1)), n = data.length;
    const small = matchMedia("(max-width:760px)").matches;
    const W = small ? 340 : 640, H = 220, L = 6, R = 52, T = 10, B = 24;
    let lo = Infinity, hi = -Infinity;
    data.forEach(v => { if (v < lo) lo = v; if (v > hi) hi = v; });
    const pad = (hi - lo) * .08 || hi * .02, top = hi + pad, bottom = Math.max(0, lo - pad);
    const x = i => L + i * (W - L - R) / (n - 1), y = v => T + (top - v) * (H - T - B) / (top - bottom);
    const step = Math.max(1, (n - 1) / 260), at = [];
    for (let i = 0; i < n - 1; i += step) at.push(Math.round(i));
    at.push(n - 1);
    const line = at.map(i => `${x(i).toFixed(1)},${y(data[i]).toFixed(1)}`).join(" ");
    const way = tone(data[n - 1] - data[0]) || "up";
    const shown = events.filter(e => e.ago < n - 1).sort((a, b) => a.ago - b.ago);
    // Too many dots would hide the line on long ranges.
    const dots = want <= YEAR * 2 ? shown.slice(0, 14).map(e => { const i = n - 1 - e.ago; return `<circle class="dot ${e.up ? "up" : "down"}" cx="${x(i).toFixed(1)}" cy="${y(data[i]).toFixed(1)}" r="4"/>`; }).join("") : "";
    cur.view = { data, x, y, W, L, R, n };
    const label = `${cur.name} price history`;
    return `<p class="big-price" id="chartPrice">${money(data[n - 1])}</p>
      <p class="chart-change ${way}"><b id="chartChange">${moved(data[0], data[n - 1])}</b> <span id="chartWhen">${range === "All" ? "all time" : range === "YTD" ? "this year so far" : "past " + ({ "1M": "month", "3M": "3 months", "6M": "6 months", "1Y": "year", "2Y": "2 years", "5Y": "5 years", "20Y": "20 years" })[range]}</span></p>
      <svg class="chart stock ${way}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}" tabindex="0">
        <defs><linearGradient id="fade" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="currentColor" stop-opacity=".28"/><stop offset="1" stop-color="currentColor" stop-opacity="0"/></linearGradient></defs>
        ${[hi, (hi + lo) / 2, lo].map(v => `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/><text x="${W - R + 6}" y="${y(v) + 4}">${short(v)}</text>`).join("")}
        <polygon fill="url(#fade)" points="${L},${H - B} ${line} ${W - R},${H - B}"/>
        <line class="base" x1="${L}" x2="${W - R}" y1="${y(data[0])}" y2="${y(data[0])}"/>
        <polyline points="${line}"/>${dots}
        <g id="scrub" hidden><line class="cross" y1="${T}" y2="${H - B}"/><circle r="5"/></g>
        <text x="${L}" y="${H - 6}">${ago(n - 1)}</text><text x="${W - R}" y="${H - 6}" text-anchor="end">Today</text></svg>
      <div class="ranges stock-ranges" role="group" aria-label="Time range">${RANGES.map(([k]) => `<button type="button" data-span="${k}" class="${range === k ? "on" : ""}" aria-pressed="${range === k}">${k}</button>`).join("")}</div>
      <dl class="terms"><div><dt>High in this range</dt><dd>${money(hi)}</dd></div><div><dt>Low in this range</dt><dd>${money(lo)}</dd></div>
        <div><dt>52-week high</dt><dd>${money(Math.max(...all.slice(-YEAR - 1)))}</dd></div><div><dt>52-week low</dt><dd>${money(Math.min(...all.slice(-YEAR - 1)))}</dd></div></dl>`;
  }

  function headlines() {
    const list = cur.events.slice().sort((a, b) => a.ago - b.ago).slice(0, 6);
    return list.length ? `<h3 class="news-head">News</h3><ul class="chart-news">${list.map(e => `<li class="${e.up ? "up" : "down"}"><span><b>${esc(e.text)}</b><small>${ago(e.ago)}</small></span></li>`).join("")}</ul>` : "";
  }

  // The chart, numbers and news for one thing you can trade.
  function block(mode, state, id, name, per) {
    mode.state = state;
    const part = state.partial?.d || 0;
    const hist = state.history[id], done = part ? hist.slice(0, -1) : hist, past = before(mode, id, done, per);
    const all = daily(mode, id, [...past.prices, ...hist], per, part);
    const live = (state.log || []).filter(e => !e.ids || e.ids.includes(id)).map(e => ({ ago: (state.week - e.w) * per + part, text: e.text, up: e.up }));
    // The newest headlines from before the game began sit just behind the saved history.
    cur = { all, events: [...live, ...past.events.map(e => ({ ...e, ago: e.ago + part }))], per, part, week: state.week, name };
    return `<div id="stockChart">${plot()}</div>${headlines()}`;
  }

  // Tiny line beside each name in the list: the past month.
  function spark(mode, state, id, per) {
    mode.state = state;
    let hist = state.history[id];
    const turns = Math.max(1, Math.round(22 / per));
    hist = hist.slice(-(turns + 1));
    const data = daily(mode, id, hist, per, state.partial?.d).slice(-23), lo = Math.min(...data), hi = Math.max(...data);
    const points = data.map((v, i) => `${(i * 56 / (data.length - 1)).toFixed(1)},${(22 - (v - lo) / (hi - lo || 1) * 20).toFixed(1)}`).join(" ");
    return `<svg class="spark ${tone(data.at(-1) - data[0]) || "up"}" viewBox="0 0 56 24" aria-hidden="true"><polyline points="${points}"/></svg>`;
  }

  // Drag a finger or the mouse along the line to read any day.
  function point(svg, i) {
    const { data, x, y, n } = cur.view;
    i = Math.max(0, Math.min(n - 1, i)); cur.at = i;
    const g = svg.querySelector("#scrub"); g.removeAttribute("hidden");
    g.querySelector("line").setAttribute("x1", x(i)); g.querySelector("line").setAttribute("x2", x(i));
    g.querySelector("circle").setAttribute("cx", x(i)); g.querySelector("circle").setAttribute("cy", y(data[i]));
    document.getElementById("chartPrice").textContent = money(data[i]);
    document.getElementById("chartChange").textContent = moved(data[0], data[i]);
    document.getElementById("chartWhen").textContent = ago(n - 1 - i);
  }
  const fromPointer = e => {
    const svg = e.target.closest?.("svg.stock"); if (!svg || !cur?.view) return;
    const box = svg.getBoundingClientRect(), { W, L, R, n } = cur.view;
    point(svg, Math.round(((e.clientX - box.left) / box.width * W - L) / (W - L - R) * (n - 1)));
  };
  const redraw = () => { document.getElementById("stockChart").innerHTML = plot(); };
  if (typeof document !== "undefined") {
    document.addEventListener("pointerdown", fromPointer);
    document.addEventListener("pointermove", fromPointer);
    document.addEventListener("pointerout", e => {
      const svg = e.target.closest?.("svg.stock");
      if (svg && !svg.contains(e.relatedTarget) && e.pointerType === "mouse") redraw();
    });
    document.addEventListener("keydown", e => {
      const svg = e.target.closest?.("svg.stock"), dir = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
      if (!svg || !dir) return;
      e.preventDefault();
      const n = cur.view.n, jump = Math.max(1, Math.round(n / 60));
      point(svg, (cur.at ?? n - 1) + dir * jump);
    });
    document.addEventListener("click", e => {
      const b = e.target.closest("[data-span]"); if (!b) return;
      range = b.dataset.span; cur.at = undefined; redraw();
      document.querySelector(`[data-span="${range}"]`).focus({ preventScroll: true });
    });
  }

  return { block, spark, before, daily, ago };
})();
