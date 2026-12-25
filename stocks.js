(() => {
const $ = id => document.getElementById(id);
const START = 100000, KEY = "venturelab-stocks", INDEX = "VLX";
const INFO = Object.fromEntries(STOCKS.map(([t, name, sector, price, vol, desc]) => [t, { t, name, sector, price, vol, desc }]));
INFO[INDEX] = { t: INDEX, name: "VentureLab Index Fund", sector: "All industries", desc: "Equal parts of all twelve companies." };
const TICKERS = STOCKS.map(s => s[0]);

const money = n => (n < 0 ? "-$" : "$") + Math.abs(n).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const pct = n => (n > 0 ? "+" : "") + (n * 100).toFixed(1) + "%";
const tone = n => n > 0.00001 ? "up" : n < -0.00001 ? "down" : "";
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const icon = n => `<svg class="icon" aria-hidden="true"><use href="#i-${n}"/></svg>`;
const rand = () => { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
const num = (v, d = 0) => Number.isFinite(+v) && +v >= 0 ? +v : d;

/* ---------- market ---------- */
// The index fund moves by the average return of all the stocks.
function step(prices, withNews) {
  const news = [], market = .0015 + rand() * .014;
  let shared = 0;
  if (withNews && Math.random() < .12) { const [text, move] = MARKET_NEWS[Math.floor(Math.random() * MARKET_NEWS.length)]; shared = move; news.push(text); }
  const sectors = {};
  let total = 0;
  const next = {};
  TICKERS.forEach(t => {
    const s = INFO[t];
    sectors[s.sector] ??= rand() * .012;
    let r = market + shared + sectors[s.sector] + rand() * s.vol * .75;
    if (withNews && Math.random() < .045) { const [text, move] = NEWS[Math.floor(Math.random() * NEWS.length)]; r += move; news.push(text.replace("{name}", s.name)); }
    r = Math.max(r, -.5);
    next[t] = Math.max(1, prices[t] * (1 + r));
    total += next[t] / prices[t] - 1;
  });
  next[INDEX] = Math.max(1, prices[INDEX] * (1 + total / TICKERS.length));
  return { next, news };
}

function fresh() {
  // Make a year of past prices so the charts have something to show.
  let p = { [INDEX]: 100 }; TICKERS.forEach(t => p[t] = INFO[t].price);
  const past = [p];
  for (let i = 0; i < 52; i++) { p = step(p, false).next; past.push(p); }
  const history = {}; [...TICKERS, INDEX].forEach(t => history[t] = past.map(x => x[t]));
  return { week: 1, cash: START, holdings: {}, history, worth: [START], indexStart: p[INDEX], news: [], trades: [], passed: [] };
}

function normalize(d) {
  const all = [...TICKERS, INDEX];
  if (!d || !d.history || !all.every(t => Array.isArray(d.history[t]) && d.history[t].length && d.history[t].every(v => Number.isFinite(v) && v > 0))) return fresh();
  const holdings = {};
  all.forEach(t => { const h = d.holdings && d.holdings[t]; if (h && num(h.shares) >= 1) holdings[t] = { shares: Math.floor(h.shares), cost: num(h.cost) }; });
  return { week: Math.max(1, Math.floor(num(d.week, 1))), cash: num(d.cash, START), holdings, history: d.history,
    worth: Array.isArray(d.worth) && d.worth.length ? d.worth.map(v => num(v)).slice(-260) : [START], indexStart: num(d.indexStart) || d.history[INDEX].at(-1),
    news: (Array.isArray(d.news) ? d.news : []).map(String).slice(0, 30), trades: (Array.isArray(d.trades) ? d.trades : []).map(String).slice(0, 40),
    passed: (Array.isArray(d.passed) ? d.passed : []).filter(i => STOCK_LESSONS[i]) };
}

let state;
try { state = normalize(JSON.parse(localStorage.getItem(KEY))); } catch { state = fresh(); }
let toastTimer;
function toast(text) { const t = $("toast"); t.textContent = text; t.classList.add("show"); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove("show"), 2600); }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { toast("This browser is blocking saves."); } };

const price = t => state.history[t].at(-1);
const change = (t, back = 1) => { const h = state.history[t], old = h[Math.max(0, h.length - 1 - back)]; return price(t) / old - 1; };
const invested = () => Object.entries(state.holdings).reduce((a, [t, h]) => a + h.shares * price(t), 0);
const worth = () => state.cash + invested();

/* ---------- drawing ---------- */
function lines(series, label) {
  const W = matchMedia("(max-width:760px)").matches ? 340 : 640, H = 210, L = 58, R = 10, T = 12, B = 24;
  const all = series.flatMap(s => s.data);
  let lo = Math.min(...all), hi = Math.max(...all);
  const pad = (hi - lo) * .1 || hi * .02; lo -= pad; hi += pad;
  const n = Math.max(2, series[0].data.length);
  const x = i => L + i * (W - L - R) / (n - 1), y = v => T + (hi - v) * (H - T - B) / (hi - lo);
  const short = v => v >= 10000 ? "$" + (v / 1000).toFixed(1) + "K" : "$" + v.toFixed(v < 100 ? 2 : 0);
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}">
    ${[hi - pad, (hi + lo) / 2, lo + pad].map(v => `<line x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/><text x="${L - 7}" y="${y(v) + 4}" text-anchor="end">${short(v)}</text>`).join("")}
    ${series.map(s => { const d = s.data.length < 2 ? [s.data[0], s.data[0]] : s.data; return `<polyline class="${s.cls || ""}" points="${d.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ")}"/>`; }).join("")}
    <text x="${L}" y="${H - 5}">${series[0].from}</text><text x="${W - R}" y="${H - 5}" text-anchor="end">Now</text></svg>`;
}

function drawMarket() {
  $("quotes").innerHTML = [INDEX, ...TICKERS].map(t => {
    const s = INFO[t], c = change(t), h = state.holdings[t];
    return `<li><button data-stock="${t}"><span class="ticker ${t === INDEX ? "index" : ""}">${t}</span><span class="who"><b>${esc(s.name)}</b><small>${esc(s.sector)}${h ? `. You own ${h.shares}` : ""}</small></span><span class="quote"><b>${money(price(t))}</b><small class="${tone(c)}">${pct(c)}</small></span></button></li>`;
  }).join("");
  $("news").innerHTML = state.news.map(n => `<li>${esc(n)}</li>`).join("") || '<li class="soft">Move forward a week to get headlines.</li>';
}

function drawPortfolio() {
  const total = worth(), gain = total - START, index = price(INDEX) / state.indexStart - 1;
  $("cash").textContent = money(state.cash);
  $("held").textContent = money(invested());
  $("worth").textContent = money(total);
  $("gain").textContent = (gain > 0 ? "+" : "") + money(gain);
  $("gain").className = tone(gain);
  const benchmark = state.history[INDEX].slice(-state.worth.length).map(v => START * v / state.indexStart);
  $("worthChart").innerHTML = lines([{ data: state.worth, from: "Start" }, { data: benchmark, from: "Start", cls: "second" }], `Your account is ${money(total)}`)
    + `<p class="key"><span class="mine">You ${pct(gain / START)}</span><span class="theirs">Index fund ${pct(index)}</span></p>`;
  const rows = Object.entries(state.holdings);
  $("holdings").innerHTML = !rows.length ? '<div class="empty"><p>You do not own any shares yet.</p><button class="primary" data-view="market">Go to the market</button></div>'
    : `<table class="table"><thead><tr><th>Company</th><th>Shares</th><th>Average cost</th><th>Price</th><th>Value</th><th>Gain or loss</th></tr></thead><tbody>${rows.map(([t, h]) => {
      const value = h.shares * price(t), diff = value - h.shares * h.cost;
      return `<tr><td><button class="text-button" data-stock="${t}">${esc(INFO[t].name)}</button></td><td data-label="Shares">${h.shares}</td><td data-label="Average cost">${money(h.cost)}</td><td data-label="Price">${money(price(t))}</td><td data-label="Value">${money(value)}</td><td data-label="Gain or loss" class="${tone(diff)}">${diff > 0 ? "+" : ""}${money(diff)}</td></tr>`;
    }).join("")}</tbody></table>`;
  $("trades").innerHTML = state.trades.map(n => `<li>${esc(n)}</li>`).join("") || '<li class="soft">Your trades will show up here.</li>';
}

function drawLessons() {
  const open = [...document.querySelectorAll(".lesson details[open]")].map(d => d.dataset.i);
  $("lessonGrid").innerHTML = STOCK_LESSONS.map((l, i) => {
    const done = state.passed.includes(i);
    return `<article class="lesson ${done ? "done" : ""}"><h3>${l.title}</h3><p>${l.summary}</p><details data-i="${i}" ${open.includes(String(i)) ? "open" : ""}><summary>Read the lesson</summary><p>${l.body}</p></details><button class="${done ? "ghost" : "secondary"}" data-quiz="${i}">${done ? icon("check") + "Passed. Retake quiz" : "Take the quiz"}</button></article>`;
  }).join("");
}

function render() { $("dateLabel").textContent = `Week ${state.week}`; drawMarket(); drawPortfolio(); drawLessons(); }

/* ---------- trading ---------- */
function openModal(html) { $("dialogContent").innerHTML = html; if (!$("modal").open) $("modal").showModal(); }
let range = 52;
function showStock(t) {
  const s = INFO[t], h = state.holdings[t], data = state.history[t].slice(-(range + 1));
  openModal(`<div class="card-top"><span class="ticker ${t === INDEX ? "index" : ""}">${t}</span><div><h2 id="modalTitle">${esc(s.name)}</h2><span>${esc(s.desc)}</span></div></div>
    <p class="big-price">${money(price(t))} <small class="${tone(change(t))}">${pct(change(t))} this week</small></p>
    ${lines([{ data, from: `${data.length - 1} weeks ago` }], `${s.name} price history`)}
    <div class="ranges">${[[13, "3 months"], [52, "1 year"], [260, "5 years"]].map(([n, label]) => `<button data-range="${n}" data-t="${t}" class="${range === n ? "on" : ""}" aria-pressed="${range === n}">${label}</button>`).join("")}</div>
    <p class="note">${h ? `You own ${h.shares} shares, bought at ${money(h.cost)} on average.` : "You do not own any yet."} Cash available: ${money(state.cash)}.</p>
    <form id="tradeForm" novalidate><label for="shares">Number of shares</label><div class="invest-row"><input id="shares" type="number" inputmode="numeric" min="1" step="1" value="1"><button class="primary" type="submit" value="buy">Buy</button><button class="secondary" type="submit" value="sell" ${h ? "" : "disabled"}>Sell</button></div>
    <p class="soft" id="tradePreview"></p></form>`);
  const input = $("shares");
  const preview = () => { const n = Math.floor(+input.value || 0); $("tradePreview").textContent = `${n} share${n === 1 ? " costs" : "s cost"} ${money(n * price(t))}. You can buy up to ${Math.floor(state.cash / price(t))}.`; };
  input.addEventListener("input", preview); preview();
  $("tradeForm").addEventListener("submit", e => {
    e.preventDefault();
    trade(t, e.submitter ? e.submitter.value : "buy", Number(input.value));
  });
}

function trade(t, side, n) {
  const p = price(t), h = state.holdings[t] || { shares: 0, cost: 0 };
  if (!Number.isInteger(n) || n < 1) return toast("Enter a whole number of shares.");
  if (side === "buy") {
    if (n * p > state.cash) return toast("Not enough cash for that many shares.");
    state.cash -= n * p;
    state.holdings[t] = { shares: h.shares + n, cost: (h.shares * h.cost + n * p) / (h.shares + n) };
  } else {
    if (n > h.shares) return toast(`You only own ${h.shares}.`);
    state.cash += n * p;
    if (n === h.shares) delete state.holdings[t]; else state.holdings[t] = { shares: h.shares - n, cost: h.cost };
  }
  const text = `${side === "buy" ? "Bought" : "Sold"} ${n} ${t} at ${money(p)}`;
  state.trades = [`Week ${state.week}: ${text}`, ...state.trades].slice(0, 40);
  save(); $("modal").close(); render(); toast(text);
}

function advance(weeks) {
  const headlines = [];
  for (let i = 0; i < weeks; i++) {
    const now = {}; [...TICKERS, INDEX].forEach(t => now[t] = price(t));
    const { next, news } = step(now, true);
    state.week++;
    [...TICKERS, INDEX].forEach(t => state.history[t] = [...state.history[t], next[t]].slice(-261));
    state.worth = [...state.worth, worth()].slice(-260);
    news.forEach(n => headlines.unshift(`Week ${state.week}: ${n}`));
  }
  state.news = [...headlines, ...state.news].slice(0, 30);
  save(); render();
  toast(weeks === 1 ? "One week passed." : `${weeks} weeks passed.`);
}

function showQuiz(i) {
  const l = STOCK_LESSONS[i];
  openModal(`<h2 id="modalTitle">${l.title}</h2><form id="quizForm">${l.quiz.map(([q, choices], n) => `<fieldset><legend>${q}</legend>${choices.map((c, k) => `<label class="choice"><input type="radio" name="q${n}" value="${k}" required><span>${c}</span></label>`).join("")}</fieldset>`).join("")}<p class="note" id="quizResult" hidden></p><button class="primary" type="submit">Check answers</button></form>`);
  $("quizForm").addEventListener("submit", e => {
    e.preventDefault();
    const form = new FormData(e.target), right = l.quiz.filter((q, n) => Number(form.get("q" + n)) === q[2]).length;
    $("quizResult").hidden = false;
    $("quizResult").textContent = right === l.quiz.length ? "All correct." : `${right} of ${l.quiz.length} right. Check the lesson and try again.`;
    if (right === l.quiz.length && !state.passed.includes(i)) { state.passed.push(i); save(); drawLessons(); }
  });
}

/* ---------- navigation and events ---------- */
const titles = { market: "Stock market", portfolio: "Portfolio", lessons: "Lessons", mentor: "Ask AI" };
function go(view) {
  document.querySelectorAll(".view").forEach(v => v.classList.toggle("active", v.id === view));
  document.querySelectorAll(".nav[data-view]").forEach(b => { const on = b.dataset.view === view; b.classList.toggle("active", on); on ? b.setAttribute("aria-current", "page") : b.removeAttribute("aria-current"); });
  $("timeBar").hidden = view === "lessons" || view === "mentor";
  $("pageTitle").textContent = titles[view]; window.scrollTo(0, 0);
}
document.addEventListener("click", e => {
  const hit = s => e.target.closest(s); let el;
  if ((el = hit("[data-view]"))) go(el.dataset.view);
  else if ((el = hit("[data-stock]"))) showStock(el.dataset.stock);
  else if ((el = hit("[data-range]"))) { range = Number(el.dataset.range); showStock(el.dataset.t); }
  else if ((el = hit("[data-quiz]"))) showQuiz(Number(el.dataset.quiz));
});
$("weekBtn").addEventListener("click", () => advance(1));
$("monthBtn").addEventListener("click", () => advance(4));
$("resetBtn").addEventListener("click", () => { if (!confirm("Start the stock market over? Your venture capital game is not affected.")) return; state = fresh(); save(); Mentor.clear(); render(); toast("Stock market reset."); });
$("closeDialog").addEventListener("click", () => $("modal").close());
$("modal").addEventListener("click", e => { if (e.target === $("modal")) $("modal").close(); });

function answers(q) {
  const t = q.toLowerCase();
  if (/index|vlx/.test(t)) return STOCK_LESSONS[2].body;
  if (/diversif|spread|risk/.test(t)) return STOCK_LESSONS[1].body;
  if (/news|timing|when/.test(t)) return STOCK_LESSONS[3].body;
  if (/share|stock/.test(t)) return STOCK_LESSONS[0].body;
  if (/portfolio/.test(t)) return `You have ${money(state.cash)} in cash and ${Object.keys(state.holdings).length} holding(s). Your account is worth ${money(worth())}.`;
  return "The built-in helper only knows shares, spreading your money, index funds, news and your portfolio.";
}
Mentor.init(() => ({ mode: "stock market", week: state.week, cash: Math.round(state.cash), accountValue: Math.round(worth()), indexFundChange: pct(price(INDEX) / state.indexStart - 1),
  holdings: Object.entries(state.holdings).map(([t, h]) => ({ name: INFO[t].name, industry: INFO[t].sector, shares: h.shares, averageCost: +h.cost.toFixed(2), price: +price(t).toFixed(2) })) }),
  { builtIn: answers, start: ["What is an index fund?", "Why should I diversify?", "Review my portfolio"] });

if ("serviceWorker" in navigator && location.protocol.startsWith("http")) addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(() => {}));
save(); render();
})();
