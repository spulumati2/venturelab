(() => {
const $ = id => document.getElementById(id);
const FUND = 10000000, KEY = "venturelab-save", LEVELS = ["Analyst I", "Analyst II", "Associate", "Principal", "Partner"];
const RESEARCH_LIMIT = 2;

/* ---------- saved game ---------- */
const fresh = () => ({ cash: FUND, investments: [], xp: 0, completed: [], quarter: 1, generated: [], report: "", research: {}, history: [FUND], log: [], exits: 0, wins: 0, seenTour: false });
const num = (v, d = 0) => Number.isFinite(+v) && +v >= 0 ? +v : d;
const list = v => Array.isArray(v) ? v : [];
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

// Saves can come from an older version or an edited file, so clean every field.
function normalize(d) {
  if (!d || typeof d !== "object") return fresh();
  const quarter = Math.max(1, Math.floor(num(d.quarter, 1)));
  const generated = list(d.generated).slice(0, 12).map(g => ({
    id: String(g.id), name: String(g.name), sector: SECTORS.includes(g.sector) ? g.sector : SECTORS[0], stage: "Seed",
    desc: String(g.desc), ask: num(g.ask, 300000), valuation: num(g.valuation, 1500000), traction: String(g.traction), team: String(g.team),
    research: list(g.research).length === 4 ? g.research.map(n => [String(n[0]), clamp(Math.round(+n[1] || 0), -1, 1)]) : randomNotes()
  }));
  const investments = list(d.investments).map(x => {
    const known = SEED.find(s => s.id === x.id || s.name === x.name);
    return { id: String(x.id || (known && known.id) || x.name), name: String(x.name), sector: String(x.sector), amount: num(x.amount), value: num(x.value),
      ownership: clamp(num(x.ownership), 0, 100), since: clamp(Math.floor(num(x.since, quarter)), 1, quarter), failed: !!x.failed,
      quality: clamp(Math.round(+x.quality || 0), -4, 4), researched: clamp(Math.floor(num(x.researched)), 0, 4), at: num(x.at), why: String(x.why || "").slice(0, 140),
      round: x.round && num(x.round.was) ? { q: num(x.round.q), was: clamp(num(x.round.was), 0, 100) } : null };
  });
  const research = {};
  Object.entries(d.research && typeof d.research === "object" ? d.research : {}).forEach(([id, seen]) => {
    research[id] = [...new Set(list(seen).filter(i => [0, 1, 2, 3].includes(i)))].slice(0, RESEARCH_LIMIT);
  });
  const history = list(d.history).map(v => num(v)).slice(-80);
  return { cash: num(d.cash, FUND), investments, generated, research, quarter, xp: num(d.xp), report: String(d.report || ""),
    completed: [...new Set(list(d.completed).filter(i => Number.isInteger(i) && i >= 0 && i < lessons.length))],
    history: history.length ? history : [num(d.cash, FUND) + investments.reduce((a, x) => a + x.value, 0)],
    log: list(d.log).map(String).slice(0, 40), exits: num(d.exits), wins: num(d.wins), seenTour: !!d.seenTour || investments.length > 0, weekly: String(d.weekly || ""), done: list(d.done).map(String).slice(0, 20) };
}

const pick = a => a[Math.floor(Math.random() * a.length)];
function randomNotes() { return NOTE_POOL.map(options => [...pick(options)]); }

let state;
try { state = normalize(JSON.parse(localStorage.getItem(KEY))); } catch { state = fresh(); }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { toast("This browser is blocking saves. Use Export save."); } };

/* ---------- helpers ---------- */
const startups = () => [...state.generated, ...SEED];
const find = id => startups().find(s => s.id === id);
const backed = id => state.investments.some(x => x.id === id);
const live = () => state.investments.filter(x => !x.failed);
const portfolioValue = () => state.investments.reduce((a, x) => a + x.value, 0);
const fundValue = () => state.cash + portfolioValue();
const money = n => "$" + Math.round(n).toLocaleString("en-US");
const fmt = n => { const sign = n < 0 ? "-" : "", v = Math.abs(n); return sign + (v >= 1e6 ? "$" + (v / 1e6).toFixed(2) + "M" : v >= 1e3 ? "$" + (v / 1e3).toFixed(0) + "K" : money(v)); };
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const when = q => `Quarter ${(q - 1) % 4 + 1}, year ${Math.floor((q - 1) / 4) + 1}`;
const icon = name => `<svg class="icon" aria-hidden="true"><use href="#i-${name}"/></svg>`;
const hue = sector => "s" + Math.max(0, SECTORS.indexOf(sector));
const logEvent = text => { state.log.unshift(`${when(state.quarter)}: ${text}`); state.log = state.log.slice(0, 40); };

let toastTimer;
function toast(text) {
  const t = $("toast"); t.textContent = text; t.classList.add("show");
  clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove("show"), 2800);
}

function openModal(html) {
  $("dialogContent").innerHTML = html;
  if (!$("modal").open) $("modal").showModal();
  $("modal").scrollTop = 0;
}

/* ---------- navigation ---------- */
const titles = { overview: "Overview", marketplace: "Startups", portfolio: "Portfolio", howtoplay: "How to play", learnvc: "Concepts", academy: "Lessons", mentor: "Ask AI" };
function go(view) {
  if (!titles[view]) return;
  document.querySelectorAll(".view").forEach(v => v.classList.toggle("active", v.id === view));
  document.querySelectorAll(".nav").forEach(b => {
    const on = b.dataset.view === view || !!(b.closest(".tabbar") && b.dataset.view === "academy" && ["howtoplay", "learnvc"].includes(view));
    b.classList.toggle("active", on);
    on ? b.setAttribute("aria-current", "page") : b.removeAttribute("aria-current");
  });
  $("pageTitle").textContent = titles[view];
  window.scrollTo(0, 0);
}

/* ---------- drawing the screen ---------- */
const monogram = s => `<span class="monogram ${hue(s.sector)}" aria-hidden="true">${esc(s.name.charAt(0))}</span>`;
const card = s => `<article class="startup-card">
  <div class="card-top">${monogram(s)}<div><h2>${esc(s.name)}</h2><span>${esc(s.sector)}, ${esc(s.stage.toLowerCase())}</span></div></div>
  <p>${esc(s.desc)}</p><p class="traction">${esc(s.traction)}</p>
  <div class="card-foot"><span>Raising <b>${fmt(s.ask)}</b></span><button class="${backed(s.id) ? "ghost" : "secondary"}" data-detail="${esc(s.id)}">${backed(s.id) ? icon("check") + "Backed" : "Read pitch"}</button></div>
</article>`;

function drawStartups() {
  const q = $("searchInput").value.toLowerCase(), sector = $("sectorFilter").value;
  const found = startups().filter(s => (sector === "All" || s.sector === sector) && `${s.name} ${s.sector} ${s.desc}`.toLowerCase().includes(q));
  $("marketGrid").innerHTML = found.map(card).join("") || '<p class="empty">No startups match. Try another word or industry.</p>';
  const open = startups().filter(s => !backed(s.id));
  $("featuredGrid").innerHTML = open.slice(0, 3).map(card).join("") || '<p class="empty">You backed everyone on the list. Find a new startup on the Startups page.</p>';
}

function drawChart() {
  const data = state.history.length > 1 ? state.history : [state.history[0], state.history[0]];
  const W = matchMedia("(max-width:760px)").matches ? 340 : 640, H = 220, left = 62, right = 12, top = 14, bottom = 28;
  let lo = Math.min(...data, FUND), hi = Math.max(...data, FUND);
  const pad = Math.max((hi - lo) * .15, FUND * .02); lo -= pad; hi += pad;
  const x = i => left + i * (W - left - right) / (data.length - 1), y = v => top + (hi - v) * (H - top - bottom) / (hi - lo);
  const line = data.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ");
  const first = state.quarter - state.history.length + 1;
  $("chart").innerHTML = `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Fund value is ${fmt(data.at(-1))}, starting from $10.00M">
    ${[hi - pad, FUND, lo + pad].filter((v, i, a) => i === 1 || Math.abs(y(v) - y(a[1])) > 18).map(v => `<line class="${v === FUND ? "base" : "grid"}" x1="${left}" x2="${W - right}" y1="${y(v)}" y2="${y(v)}"/><text x="${left - 8}" y="${y(v) + 4}" text-anchor="end">${fmt(v)}</text>`).join("")}
    <polyline points="${line}"/><circle cx="${x(data.length - 1)}" cy="${y(data.at(-1))}" r="5"/>
    <text x="${left}" y="${H - 6}">${when(first)}</text><text x="${W - right}" y="${H - 6}" text-anchor="end">Now</text></svg>
    ${state.history.length < 2 ? '<p class="soft">Advance a quarter to start the line.</p>' : ""}`;
}

function drawAllocation() {
  const total = fundValue() || 1;
  const rows = SECTORS.map(name => ({ name, value: live().filter(x => x.sector === name).reduce((a, x) => a + x.value, 0), cls: hue(name) })).filter(r => r.value > 0);
  rows.push({ name: "Cash", value: state.cash, cls: "cash" });
  $("allocation").innerHTML = rows.map(r => `<div class="alloc"><div><span>${esc(r.name)}</span><b>${(100 * r.value / total).toFixed(0)}%</b></div><div class="bar"><i class="${r.cls}" style="width:${100 * r.value / total}%"></i></div></div>`).join("");
}

function drawPortfolio() {
  const invested = state.investments.reduce((a, x) => a + x.amount, 0), value = portfolioValue(), gain = value - invested;
  $("cashMetric").textContent = $("cashPortfolio").textContent = fmt(state.cash);
  $("portfolioMetric").textContent = $("paperMetric").textContent = fmt(value);
  $("investedMetric").textContent = fmt(invested);
  $("gainMetric").textContent = (gain > 0 ? "+" : "") + fmt(gain);
  $("gainMetric").className = gain < 0 ? "down" : gain > 0 ? "up" : "";
  $("investmentsMetric").textContent = live().length;
  $("multipleMetric").textContent = (fundValue() / FUND).toFixed(2) + "x";
  $("dateLabel").textContent = when(state.quarter);
  $("portfolioCount").textContent = state.investments.length;
  $("quarterReport").hidden = !state.report;
  $("quarterReport").textContent = state.report;
  $("history").innerHTML = state.log.map(e => `<li>${esc(e)}</li>`).join("") || '<li class="soft">Your investments, sales and company news will show up here.</li>';
  $("portfolioTable").innerHTML = !state.investments.length
    ? '<div class="empty"><p>No companies yet.</p><button class="primary" data-go="marketplace">Meet the startups</button></div>'
    : `<table class="table"><thead><tr><th>Company</th><th>Bought</th><th>Invested</th><th>You own</th><th>Paper value</th><th>Gain or loss</th><th><span class="sr">Action</span></th></tr></thead><tbody>${state.investments.map((x, i) => {
      const diff = x.value - x.amount, wait = 4 - (state.quarter - x.since);
      const action = x.failed ? `<button class="ghost" data-remove="${i}">Shut down. Remove</button>` : wait > 0 ? `<span class="soft">Can sell in ${wait} quarter${wait > 1 ? "s" : ""}</span>` : `<button class="secondary" data-exit="${i}">Sell stake</button>`;
      const more = followCost(x), keep = more ? `<button class="secondary adv-only" data-follow="${i}" title="Buy into the new round">Keep my share: ${fmt(more)}</button>` : "";
      return `<tr class="${x.failed ? "failed" : ""}"><td><b>${esc(x.name)}</b><small>${esc(x.sector)}</small>${x.why ? `<small><q class="noT">${esc(x.why)}</q></small>` : ""}</td><td data-label="Bought">${x.at ? `<span class="noT">${Clock.stamp(x.at)}</span>` : "Earlier"}</td><td data-label="Invested">${fmt(x.amount)}</td><td data-label="You own">${x.failed ? "Nothing" : x.ownership.toFixed(2) + "%"}</td><td data-label="Paper value">${fmt(x.value)}</td><td data-label="Gain or loss" class="${diff < 0 ? "down" : diff > 0 ? "up" : ""}">${diff > 0 ? "+" : ""}${fmt(diff)}</td><td class="actions">${keep}${action}</td></tr>`;
    }).join("")}</tbody></table>`;
  drawChart(); drawAllocation();
}

function drawLessons() {
  const open = [...document.querySelectorAll(".lesson details[open]")].map(d => d.dataset.i);
  $("lessonGrid").innerHTML = lessons.map((l, i) => {
    const done = state.completed.includes(i);
    return `<article class="lesson ${done ? "done" : ""}"><h2>${l.title}</h2><p>${l.summary}</p>
      <details data-i="${i}" ${open.includes(String(i)) ? "open" : ""}><summary>Read the lesson</summary><div class="lesson-content">${l.sections.map(([h, b]) => `<h4>${h}</h4><p>${b}</p>`).join("")}
      <h4>Example</h4><p>${l.example}</p><h4>In the game</h4><p>${l.game}</p></div></details>
      <button class="${done ? "ghost" : "secondary"}" data-quiz="${i}">${done ? icon("check") + "Passed. Retake quiz" : "Take the quiz"}</button></article>`;
  }).join("");
}

const ACHIEVEMENTS = [
  ["First check", "Make your first investment", () => state.investments.length > 0 || state.exits > 0],
  ["Did the homework", "Research two areas before investing", () => state.investments.some(x => x.researched >= 2)],
  ["Spread out", "Back four industries at once", () => new Set(live().map(x => x.sector)).size >= 4],
  ["Patient money", "Reach year 3", () => state.quarter >= 9],
  ["Cashed out", "Sell a stake", () => state.exits > 0],
  ["Winner", "Sell for twice what you put in", () => state.wins > 0],
  ["Scholar", "Pass every lesson quiz", () => state.completed.length === lessons.length],
  ["In the green", "Grow the fund to 1.25x", () => fundValue() >= FUND * 1.25]
];
let earned = null;
function drawProgress() {
  const got = ACHIEVEMENTS.map(a => !!a[2]());
  if (earned) ACHIEVEMENTS.forEach((a, i) => { if (got[i] && !earned[i]) setTimeout(() => toast("Achievement: " + a[0]), 900); });
  earned = got;
  $("achievementCount").textContent = `${got.filter(Boolean).length} of ${got.length}`;
  $("achievements").innerHTML = ACHIEVEMENTS.map(([name, how], i) => `<li class="${got[i] ? "got" : ""}">${icon(got[i] ? "award" : "lock")}<div><b>${name}</b><span>${how}</span></div></li>`).join("");
  const level = Math.min(Math.floor(state.xp / 100), LEVELS.length - 1), top = level === LEVELS.length - 1;
  $("levelName").textContent = LEVELS[level];
  $("xpBar").style.width = (top ? 100 : state.xp % 100) + "%";
  $("xpText").textContent = top ? "Top level reached" : `${state.xp % 100} of 100 XP to the next level`;
  $("progressItems").innerHTML = [["Level", LEVELS[level]], ["Total XP", state.xp], ["Lessons passed", `${state.completed.length} of ${lessons.length}`]].map(([a, b]) => `<div class="progress-row"><span>${a}</span><b>${b}</b></div>`).join("");
}

function drawMissions() {
  const invested = state.investments;
  const won = Coach.award("vc", state, {
    three: () => invested.length >= 3, spread: () => new Set(invested.map(x => x.sector)).size >= 3,
    research: () => invested.length >= 2 && invested.every(x => x.researched >= 2), year: () => state.quarter > 4, quiz: () => state.completed.length >= 5
  });
  if (won.length) { save(); toast(`Mission done: ${won[0]}`); }
  const all = Coach.MISSIONS.vc;
  $("missionCount").textContent = `${all.filter(m => state.done.includes(m[0])).length} of ${all.length} done`;
  $("missionList").innerHTML = all.map(([key, title, how]) => `<li class="${state.done.includes(key) ? "done" : ""}">${icon("check")}<span><b>${title}</b><small>${how}</small></span></li>`).join("");
  const tips = [];
  if (live().some(x => x.amount > FUND * .25)) tips.push("One company has more than a quarter of your whole fund. Startups often fail, so spread it out.");
  if (live().some(x => !x.researched)) tips.push("You backed a company without checking anything. Research can reveal warning signs.");
  $("vcTips").innerHTML = tips.map(t => `<p class="tip">${t}</p>`).join("");
}
function render() { const started = state.investments.length > 0; $("nextStep").hidden = !started; $("meetBtn").className = started ? "secondary" : "primary"; drawStartups(); drawPortfolio(); drawLessons(); drawProgress(); drawMissions(); }

/* ---------- pitch and research ---------- */
const SIGNAL = { "1": ["good", "Good sign"], "0": ["mixed", "Mixed"], "-1": ["bad", "Warning"] };
function showPitch(id, amount) {
  const s = find(id); if (!s) return;
  const seen = state.research[id] || [], mine = backed(id), max = Math.floor(Math.min(s.ask, state.cash));
  const notes = RESEARCH_TOPICS.map((topic, i) => {
    if (seen.includes(i)) { const [text, sig] = s.research[i], [cls, label] = SIGNAL[sig]; return `<li class="${cls}"><b>${topic}: ${label.toLowerCase()}</b><p>${esc(text)}</p></li>`; }
    const locked = mine || seen.length >= RESEARCH_LIMIT;
    return `<li><button class="secondary" data-research="${i}" data-id="${esc(id)}" ${locked ? "disabled" : ""}>${icon(locked ? "lock" : "search")}Check ${topic.toLowerCase()}</button></li>`;
  }).join("");
  const form = mine ? '<p class="note">You already back this company. It is in your portfolio.</p>'
    : max < 10000 ? '<p class="note">You need at least $10,000 in cash to invest.</p>'
    : `<form id="investForm" novalidate><label for="investAmount">How much will you invest? $10,000 to ${money(max)}</label><div class="invest-row"><input id="investAmount" type="number" inputmode="numeric" min="10000" max="${max}" step="any" value="${clamp(amount || max, 10000, max)}"><button class="primary" type="submit">Invest</button></div><label class="why-note">Why this company? (optional, no personal details)<input id="whyNote" maxlength="140" autocomplete="off"></label><p class="soft" id="ownershipPreview"></p></form>`;
  openModal(`<div class="card-top">${monogram(s)}<div><h2 id="modalTitle">${esc(s.name)}</h2><span>${esc(s.sector)}, ${esc(s.stage.toLowerCase())}</span></div></div>
    <p>${esc(s.desc)} ${esc(s.traction)}. ${esc(s.team)}.</p>
    <dl class="terms"><div><dt>Raising</dt><dd>${fmt(s.ask)}</dd></div><div><dt>Value before investment</dt><dd>${fmt(s.valuation)}</dd></div><div><dt>Smallest check</dt><dd>$10,000</dd></div><div><dt>Deal type</dt><dd>SAFE</dd></div><div><dt>Valuation cap</dt><dd>${fmt(s.valuation)}</dd></div><div><dt>Deadline</dt><dd>None here</dd></div></dl>
    <details class="deal"><summary>What these terms mean, and the risks</summary>
      <p><b>Raising</b> is the goal for this round. Real raises also set a lowest amount, and if they miss it, you get your money back.</p>
      <p><b>SAFE</b> means you pay now and get shares later, when the company raises a bigger round.</p>
      <p><b>Valuation cap</b> is the highest company value used to work out your share. A lower cap is better for you.</p>
      <p><b>Deadline:</b> real campaigns close on a set date. This game lets you take your time.</p>
      <ul><li>Most startups fail, and you can lose all of it.</li><li>You usually cannot sell for years.</li><li>Later rounds shrink your share.</li></ul></details>
    <h3>Research <span class="count">${mine ? "" : `${RESEARCH_LIMIT - seen.length} left`}</span></h3><ul class="research">${notes}</ul>${form}`);
  if (!$("investForm")) return;
  const own = a => 100 * a / (s.valuation + a), input = $("investAmount");
  const preview = () => { const a = Number(input.value); $("ownershipPreview").textContent = a >= 10000 && a <= max ? `You would own about ${own(a).toFixed(2)}%.` : `Enter between $10,000 and ${money(max)}.`; };
  input.addEventListener("input", preview); preview();
  $("investForm").addEventListener("submit", e => {
    e.preventDefault();
    const a = Number(input.value);
    if (!(a >= 10000 && a <= max) || backed(id)) { toast(`Enter between $10,000 and ${money(max)}.`); return; }
    state.cash -= a;
    state.investments.push({ id, name: s.name, sector: s.sector, amount: a, value: a, ownership: own(a), since: state.quarter, failed: false,
      quality: s.research.reduce((t, n) => t + n[1], 0), researched: seen.length, at: Date.now(), why: $("whyNote")?.value.trim() || "" });
    state.xp += 15; logEvent(`Invested ${fmt(a)} in ${s.name}.`); save();
    $("modal").close(); render(); toast(`You invested in ${s.name}.`);
  });
}

/* ---------- time passing ---------- */
// Stronger companies (higher quality) shut down less often and raise new rounds more often.
function quarterFor(x) {
  const r = Math.random(), fail = clamp(.055 - x.quality * .014, .012, .12), up = clamp(.09 + x.quality * .012, .04, .15);
  if (r < fail) { x.value = 0; x.failed = true; return `${x.name} shut down`; }
  if (r < fail + up) { x.round = { q: state.quarter, was: x.ownership }; x.value *= 1.3 + Math.random() * 1.2; x.ownership *= .8; return `${x.name} raised a new round, and you now own ${x.ownership.toFixed(2)}%`; }
  if (r < fail + up + .03) { x.round = { q: state.quarter, was: x.ownership }; x.value *= .6; x.ownership *= .8; return `${x.name} raised money at a lower value`; }
  const m = .92 + Math.random() * .17; x.value *= m;
  return `${x.name} ${m >= 1 ? "up" : "down"} ${Math.abs((m - 1) * 100).toFixed(1)}%`;
}

function advance() {
  const was = fundValue();
  state.quarter++;
  const news = live().map(quarterFor);
  state.report = news.length ? `Last quarter: ${news.join(". ")}.` : "A quarter passed. You have no active investments.";
  const change = fundValue() - was;
  if (Math.abs(change) >= 1) state.report += change > 0 ? ` Your fund went up ${money(change)}.` : ` Your fund went down ${money(-change)}.`;
  news.filter(n => /shut down|raised/.test(n)).forEach(n => logEvent(n + "."));
  state.history = [...state.history, fundValue()].slice(-80);
  if (news.length) state.xp += 5;
  save(); render();
}

// Four quarters at once, then which bets worked and one habit to think about.
function jump() {
  if (!live().length) return toast("Invest in at least one company first.");
  const was = fundValue(), before = live().map(x => ({ x, value: x.value }));
  let shut = 0, rounds = 0;
  for (let i = 0; i < 4; i++) { const failed = state.investments.filter(x => x.failed).length; advance(); shut += state.investments.filter(x => x.failed).length - failed; rounds += live().filter(x => x.round?.q === state.quarter - 1).length; }
  const moves = before.map(({ x, value }) => ({ name: x.name, by: x.value / value - 1 })).sort((a, b) => b.by - a.by);
  const pc = n => `${n > 0 ? "+" : ""}${(n * 100).toFixed(1)}%`, change = fundValue() / was - 1, tone = n => n < 0 ? "down" : "up";
  const best = moves[0], worst = moves.at(-1);
  const habit = live().some(x => x.amount > FUND * .25) ? "One company has more than a quarter of your fund. Spread it, so one failure cannot sink you."
    : live().length + shut < 5 ? "You hold only a few companies. Most startups fail, so funds back many."
    : live().some(x => !x.researched) ? "You backed a company without checking anything. Look before you invest."
    : "You spread your money and checked before investing. Keep doing that.";
  openModal(`<h2 id="modalTitle">Your year in review</h2><div class="review"><dl class="terms">
      <div><dt>Your fund</dt><dd class="${tone(change)}">${pc(change)}</dd></div><div><dt>Fund value</dt><dd>${fmt(fundValue())}</dd></div>
      <div><dt>Shut down</dt><dd>${shut}</dd></div><div><dt>New rounds</dt><dd>${rounds}</dd></div></dl>
    <h3>Best bet</h3><p>${esc(best.name)}: <b class="${tone(best.by)}">${pc(best.by)}</b></p>
    ${moves.length > 1 ? `<h3>Weakest bet</h3><p>${esc(worst.name)}: <b class="${tone(worst.by)}">${pc(worst.by)}</b></p>` : ""}
    <h3>Habit to work on</h3><p>${habit}</p>
    <p class="soft">These are paper values. You only get money when you sell, and startup results are mostly known after many years.</p></div>`);
}

function sell(i) {
  const x = state.investments[i];
  if (!x || x.failed || state.quarter - x.since < 4) return;
  if (!confirm(`Sell your stake in ${x.name}? Buyers usually pay a bit less than paper value.`)) return;
  const got = x.value * (.75 + Math.random() * .3);
  state.cash += got; state.exits++; if (got >= x.amount * 2) state.wins++;
  state.investments.splice(i, 1); logEvent(`Sold ${x.name} for ${fmt(got)} after investing ${fmt(x.amount)}.`);
  state.history[state.history.length - 1] = fundValue();
  save(); render(); toast("You sold for " + fmt(got));
}

// Follow-on: in the quarter of a new round, pay the new price to get your old share back.
const followCost = x => x.round && x.round.q === state.quarter && !x.failed ? Math.ceil((x.round.was - x.ownership) / x.ownership * x.value) : 0;
function follow(i) {
  const x = state.investments[i], cost = x ? followCost(x) : 0;
  if (!cost) return;
  if (cost > state.cash) return toast("Not enough cash for that.");
  state.cash -= cost; x.amount += cost; x.value += cost; x.ownership = x.round.was; x.round = null;
  logEvent(`Put ${fmt(cost)} more into ${x.name} to keep your share.`);
  save(); render(); toast("You kept your share.");
}

/* ---------- new startups ---------- */
const IDEAS = { "AI & Software": "Software that cuts paperwork for small repair shops.", "Healthcare": "Appointment and follow-up tools for small clinics.", "Climate": "Sensors that catch water leaks in apartment buildings.", "Fintech": "Simple invoicing and payments for freelancers.", "Consumer": "Repairable everyday products sold directly to buyers.", "Education": "Short practice sessions for adults learning job skills." };
const TRACTION = ["20 customer interviews", "3 unpaid pilots", "$2K in monthly revenue", "300 waitlist signups"];
function generate() {
  const used = new Set([...startups().map(s => s.name), ...state.investments.map(x => x.name)]);
  const free = ["Bright", "Orbit", "Pioneer", "Atlas", "Nova", "Summit", "Harbor", "Juniper"].flatMap(a => ["Labs", "Works", "Systems", "Network", "Studio", "Collective"].map(b => `${a} ${b}`)).filter(n => !used.has(n));
  if (!free.length) return toast("No new startups right now.");
  const name = pick(free), sector = pick(SECTORS), ask = 25000 * (6 + Math.floor(Math.random() * 34));
  state.generated.unshift({ id: "gen" + Date.now(), name, sector, stage: "Seed", desc: IDEAS[sector], ask, valuation: ask * (5 + Math.floor(Math.random() * 6)),
    traction: pick(TRACTION), team: pick(["1 founder", "2 founders", "3 founders"]), research: randomNotes() });
  state.generated = state.generated.slice(0, 12);
  $("searchInput").value = ""; $("sectorFilter").value = "All";
  save(); drawStartups(); toast(name + " is now pitching.");
}

// A new company pitches every day.
function applyWeekly(data) {
  if (!data || data.week === state.weekly) return;
  const used = new Set([...startups().map(s => s.name), ...state.investments.map(x => x.name)]);
  data.startups.filter(s => !used.has(s.name) && SECTORS.includes(s.sector)).forEach(s => {
    const at = list => list[s.pick % list.length];
    state.generated.unshift({ id: "week-" + data.week + "-" + s.pick, name: s.name, sector: s.sector, stage: "Seed", desc: IDEAS[s.sector], ask: s.ask, valuation: s.valuation,
      traction: at(TRACTION), team: at(["1 founder", "2 founders", "3 founders"]), research: NOTE_POOL.map((options, i) => [...options[(s.pick + i * 2) % options.length]]) });
  });
  state.generated = state.generated.slice(0, 12);
  state.weekly = data.week;
  save(); drawStartups();
}

/* ---------- quizzes, report card, walkthrough ---------- */
function showQuiz(i) {
  openModal(`<h2 id="modalTitle">${lessons[i].title}</h2><form id="quizForm">${QUIZZES[i].map(([q, choices], n) =>
    `<fieldset><legend>${q}</legend>${choices.map((c, k) => `<label class="choice"><input type="radio" name="q${n}" value="${k}" required><span>${c}</span></label>`).join("")}</fieldset>`).join("")}
    <p class="note" id="quizResult" hidden></p><button class="primary" type="submit">Check answers</button></form>`);
  $("quizForm").addEventListener("submit", e => {
    e.preventDefault();
    const form = new FormData(e.target);
    const right = QUIZZES[i].filter(([, , answer], n) => Number(form.get("q" + n)) === answer).length, total = QUIZZES[i].length;
    const result = $("quizResult"); result.hidden = false;
    if (right < total) { result.textContent = `${right} of ${total} right. Check the lesson and try again.`; return; }
    const first = !state.completed.includes(i);
    if (first) { state.completed.push(i); state.xp += 25; save(); render(); }
    result.textContent = first ? "All correct. You earned 25 XP." : "All correct.";
  });
}

function reportCard() {
  const multiple = fundValue() / FUND, inv = state.investments, years = Math.floor((state.quarter - 1) / 4);
  const made = inv.length + state.exits;
  if (!made) return openModal('<h2 id="modalTitle">No grade yet</h2><p>Invest in at least one company first.</p>');
  const sectors = new Set(live().map(x => x.sector)).size;
  const parts = [
    ["Returns", clamp(Math.round((multiple - .8) * 100), 0, 40), 40, `Fund is at ${multiple.toFixed(2)}x`],
    ["Spread", Math.min(sectors * 5, 20), 20, `${sectors} industr${sectors === 1 ? "y" : "ies"} right now`],
    ["Research", inv.length ? Math.round(20 * inv.reduce((a, x) => a + x.researched, 0) / (inv.length * RESEARCH_LIMIT)) : 0, 20, "Checks done before investing"],
    ["Reserves", Math.round(20 * Math.min(state.cash / (FUND * .3), 1)), 20, `${fmt(state.cash)} held back`]
  ];
  const score = parts.reduce((a, p) => a + p[1], 0), grade = score >= 85 ? "A" : score >= 70 ? "B" : score >= 55 ? "C" : score >= 40 ? "D" : "F";
  openModal(`<h2 id="modalTitle">Fund report card</h2><div class="grade"><b>${grade}</b><span>${score} of 100 after ${years} year${years === 1 ? "" : "s"}</span></div>
    ${parts.map(([name, got, max, why]) => `<div class="alloc"><div><span>${name}. ${why}</span><b>${got}/${max}</b></div><div class="bar"><i style="width:${100 * got / max}%"></i></div></div>`).join("")}
    <p class="soft">This grade is only for the game. Real funds are judged over about ten years.</p>`);
}

const TOUR = [
  ["You run a fund", "You start with $10 million of pretend money. Your job is to grow it by backing young companies."],
  ["Research, then invest", "Each pitch lets you check two things: founders, customers, money or competition. Pick well, because warning signs matter."],
  ["Move time forward", "On the Portfolio page, advance a quarter at a time. Some companies grow and some shut down. After a year you can sell a stake."]
];
const VC_TOUR = [
  [null, "Welcome to venture capital", "Venture capital means giving money to young companies in return for a share of them. Many fail. A few can grow a lot."],
  ["#overview .ledger", "Your pretend fund", "You have $10 million of pretend money. Watch here to see what it turns into."],
  [".nav[data-view=marketplace]", "Meet the companies", "Read a pitch, research two things about it, then decide whether to invest."],
  [".nav[data-view=portfolio]", "Move time forward", "In your portfolio, press Advance one quarter to move three months ahead and see what happened."],
  [".nav[data-view=academy]", "Learn as you go", "Short lessons and quizzes explain the words and ideas."]
];
const tour = () => { go("overview"); Tour.start("vc", VC_TOUR); };

/* ---------- theme and install ---------- */
$("shareBtn").addEventListener("click", () => shareResult(`My VentureLab fund is worth ${fmt(fundValue())} after ${state.quarter - 1} quarters. I started with $10M. Can you beat it?`, "vc.html", toast));
const dark = () => document.documentElement.dataset.theme ? document.documentElement.dataset.theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
const themeIcon = () => $("themeBtn").innerHTML = icon(dark() ? "sun" : "moon");
$("themeBtn").addEventListener("click", () => {
  const next = dark() ? "light" : "dark";
  document.documentElement.dataset.theme = next;
  try { localStorage.setItem("venturelab-theme", next); } catch {}
  themeIcon();
});

let installPrompt;
const installed = matchMedia("(display-mode: standalone)").matches || navigator.standalone;
if (installed) $("installBtn").hidden = true;
addEventListener("beforeinstallprompt", e => { e.preventDefault(); installPrompt = e; });
addEventListener("appinstalled", () => $("installBtn").hidden = true);
$("installBtn").addEventListener("click", async () => {
  if (installPrompt) { installPrompt.prompt(); await installPrompt.userChoice; installPrompt = null; return; }
  openModal(`<h2 id="modalTitle">Add VentureLab to your device</h2><h3>iPhone or iPad</h3><p>Open this page in Safari, tap the Share button, then Add to Home Screen.</p><h3>Android</h3><p>Open this page in Chrome, tap the three-dot menu, then Install app or Add to Home screen.</p><h3>Computer</h3><p>In Chrome or Edge, use the install icon in the address bar.</p>`);
});

/* ---------- events ---------- */
document.addEventListener("click", e => {
  const hit = sel => e.target.closest(sel);
  let el;
  if ((el = hit("[data-view]"))) go(el.dataset.view);
  else if ((el = hit("[data-go]"))) go(el.dataset.go);
  else if ((el = hit("[data-detail]"))) showPitch(el.dataset.detail);
  else if ((el = hit("[data-research]"))) {
    const id = el.dataset.id, seen = state.research[id] || [], amount = $("investAmount") && Number($("investAmount").value);
    if (seen.length < RESEARCH_LIMIT) { state.research[id] = [...seen, Number(el.dataset.research)]; save(); showPitch(id, amount); }
  }
  else if ((el = hit("[data-quiz]"))) showQuiz(Number(el.dataset.quiz));
  else if ((el = hit("[data-exit]"))) sell(Number(el.dataset.exit));
  else if ((el = hit("[data-follow]"))) follow(Number(el.dataset.follow));
  else if ((el = hit("[data-remove]"))) { state.investments.splice(Number(el.dataset.remove), 1); save(); render(); }
});
$("searchInput").addEventListener("input", drawStartups);
$("sectorFilter").addEventListener("change", drawStartups);
$("generateBtn").addEventListener("click", generate);
$("advanceBtn").addEventListener("click", advance);
$("jumpBtn").addEventListener("click", jump);
$("reportBtn").addEventListener("click", reportCard);
$("tourBtn").addEventListener("click", () => tour());
$("closeDialog").addEventListener("click", () => $("modal").close());
$("modal").addEventListener("click", e => { if (e.target === $("modal")) $("modal").close(); });
$("exportBtn").addEventListener("click", () => {
  const a = document.createElement("a"), url = URL.createObjectURL(new Blob([JSON.stringify(state, null, 2)], { type: "application/json" }));
  a.href = url; a.download = "venturelab-save.json"; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});
$("importBtn").addEventListener("click", () => $("importFile").click());
$("importFile").addEventListener("change", async e => {
  try {
    if (e.target.files[0].size > 1e6) throw new Error("too big");
    const data = JSON.parse(await e.target.files[0].text());
    if (typeof data.cash !== "number" || !Array.isArray(data.investments)) throw new Error();
    state = normalize(data); earned = null; save(); render(); toast("Save imported.");
  } catch { toast("That file is not a VentureLab save."); }
  e.target.value = "";
});
$("resetBtn").addEventListener("click", () => {
  if (!confirm("Start your fund over? Missions and quizzes you finished are kept.")) return;
  // Starting over keeps what you have learned.
  state = { ...fresh(), done: state.done || [], completed: state.completed, xp: state.xp }; state.seenTour = true; earned = null; save(); Mentor.clear(); render(); toast("Game reset.");
});

if ("serviceWorker" in navigator && location.protocol.startsWith("http")) addEventListener("load", () => navigator.serviceWorker.register("./sw.js").catch(() => {}));

Mentor.init(() => ({ quarter: state.quarter, cash: Math.round(state.cash), lessonsPassed: state.completed.length,
  investments: state.investments.map(x => ({ name: x.name, sector: x.sector, invested: Math.round(x.amount), value: Math.round(x.value), ownership: +x.ownership.toFixed(2), shutDown: x.failed })) }));
themeIcon(); render();
if (!state.seenTour) { state.seenTour = true; save(); }
Tour.first("vc", VC_TOUR);
Clock.panel($("tzLine"), drawPortfolio);
Pro.toggle($("levelBar"), render);
$("csvBtn").addEventListener("click", () => Pro.download("venturelab-startups.csv", [["Bought", "Company", "Industry", "Invested", "You own (%)", "Paper value", "Why"],
  ...state.investments.map(x => [x.at ? Clock.stamp(x.at) : "", x.name, x.sector, Math.round(x.amount), x.ownership.toFixed(2), Math.round(x.value), x.why || ""])]));
// Ownership maths for a SAFE, then a later round that waters it down.
function safe() {
  const put = Math.max(0, +$("safeAmount").value || 0), cap = Math.max(1, +$("safeCap").value || 1), sold = clamp(+$("safeNext").value || 0, 0, 90) / 100;
  const share = Math.min(1, put / cap);
  $("safeOut").textContent = `Your SAFE is for ${(share * 100).toFixed(2)}% of the company. After a new round sells ${(sold * 100).toFixed(0)}% to new investors, you own about ${(share * (1 - sold) * 100).toFixed(2)}%.`;
}
$("safeForm").addEventListener("input", safe); $("safeForm").addEventListener("submit", e => e.preventDefault()); safe();
Weekly.get().then(applyWeekly);
})();
