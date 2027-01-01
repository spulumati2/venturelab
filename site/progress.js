// Reads the saves on this device and shows missions, quizzes and a printable certificate.
(() => {
  const $ = id => document.getElementById(id);
  const read = key => { try { return JSON.parse(localStorage.getItem("venturelab-" + key)); } catch { return null; } };
  const money = n => "$" + Math.round(n).toLocaleString("en-US");
  // id, title, page, quizzes available, saved game
  const GAMES = [["vc", "Venture capital", "vc.html", lessons.length, "save"], ["stocks", "Stock market", "market.html?m=stocks", 8], ["bonds", "Bonds", "market.html?m=bonds", 7], ["crypto", "Crypto", "market.html?m=crypto", 6],
    ["fx", "Currencies and commodities", "market.html?m=fx", 6], ["property", "Real estate", "market.html?m=property", 6], ["derivatives", "Options and futures", "market.html?m=derivatives", 6]];
  let doneAll = 0, quizAll = 0, markets = 0;

  $("cards").innerHTML = GAMES.map(([id, title, page, quizzes, key = id]) => {
    const d = read(key), done = Array.isArray(d?.done) ? d.done : [], missions = Coach.MISSIONS[id];
    const passed = Math.min(quizzes, (d?.passed || d?.completed || []).length), finished = missions.filter(m => done.includes(m[0])).length;
    const worth = !d ? null : id === "vc" ? (+d.cash || 0) + (d.investments || []).reduce((a, x) => a + (+x.value || 0), 0) : d.total;
    doneAll += finished; quizAll += passed; if (finished || passed) markets++;
    return `<article class="panel"><h2><a href="${page}">${title}</a></h2>
      <p class="soft">${Number.isFinite(worth) ? `Account: ${money(worth)}` : "Not started yet"}</p>
      <p>${finished} of ${missions.length} missions</p><div class="bar"><i style="width:${100 * finished / missions.length}%"></i></div>
      <p>${passed} of ${quizzes} quizzes</p><div class="bar"><i style="width:${100 * passed / quizzes}%"></i></div></article>`;
  }).join("");

  const signedIn = read("account")?.name;
  if (signedIn) $("certName").value = signedIn;
  const draw = () => $("certWho").textContent = $("certName").value.trim() || "";
  $("certName").addEventListener("input", draw); draw();
  $("certSummary").textContent = `completed ${doneAll} missions and passed ${quizAll} quizzes in ${markets} markets.`;
  $("certDate").textContent = new Date().toLocaleDateString(document.documentElement.lang === "es" ? "es" : "en-US", { year: "numeric", month: "long", day: "numeric" });
  $("certDate").classList.add("noT");
  // A certificate needs at least one thing to certify.
  $("printBtn").disabled = !doneAll && !quizAll;
  $("printBtn").addEventListener("click", () => print());

  // The report to hand in. Saved text is treated as untrusted and escaped.
  const esc = v => String(v).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const START = { vc: 10000000, property: 300000 };
  const INDEX = { stocks: "VLX", bonds: "BNDX", crypto: "CRX", fx: "FXC", property: "CITY", derivatives: "IDX" };
  const pct = f => { const n = Math.round(f * 1000) / 10 || 0; return `${n > 0 ? "+" : ""}${n.toFixed(1)}%`; };
  const list = v => Array.isArray(v) ? v : [];
  const sections = GAMES.map(([id, title, , , key = id]) => {
    const d = read(key);
    if (!d) return "";
    const vc = id === "vc", start = START[id] || 100000;
    const worth = vc ? (+d.cash || 0) + list(d.investments).reduce((a, x) => a + (+x?.value || 0), 0) : +d.total;
    const held = vc ? list(d.investments).filter(x => x && !x.failed).map(x => x.name)
      : id === "property" ? Object.keys(d.owned || {})
      : id === "derivatives" ? [...list(d.options), ...list(d.futures)].map(x => x?.t)
      : Object.keys(d.holdings || {});
    const orders = vc ? list(d.log).slice(0, 8).map(text => ({ text })) : list(d.trades).slice(0, 8).map(t => typeof t === "string" ? { text: t } : t || {});
    // Nothing bought or sold means nothing to report.
    if (!held.length && !orders.length) return "";
    const index = d.history?.[INDEX[id]]?.at?.(-1) / d.indexStart - 1;
    const row = (name, value) => `<tr><td>${name}</td><td>${value}</td></tr>`;
    return `<div class="report-game"><h3>${title}</h3><table><tbody>
      ${row("Started with", money(start))}${Number.isFinite(worth) ? row("Account now", money(worth)) + row("My result", pct(worth / start - 1)) : ""}
      ${Number.isFinite(index) ? row("Index over the same time", pct(index)) : ""}${row("Still holding", held.length ? `<span class="noT">${held.map(esc).join(", ")}</span>` : "Nothing")}</tbody></table>
      ${orders.length ? `<h4>Latest orders</h4><ul>${orders.map(t => `<li>${t.at ? `<span class="noT">${Clock.stamp(Number(t.at))}: </span>` : ""}<span>${esc(t.text || "")}</span>${t.why ? ` <q class="noT">${esc(t.why)}</q>` : ""}</li>`).join("")}</ul>` : ""}</div>`;
  }).join("");
  $("reportBody").innerHTML = sections || '<p class="soft">Buy something in any market and it shows up here.</p>';
  $("reportBtn").disabled = !sections;
  $("reportDate").textContent = $("certDate").textContent;
  $("reportBtn").addEventListener("click", () => {
    $("reportWho").textContent = $("certName").value.trim();
    document.body.classList.add("print-report"); print();
  });
  // The two answers are kept, so they are still there next time and on other devices.
  const answers = read("report") || {}, boxes = { wentWell: $("wentWell"), changeNext: $("changeNext") };
  Object.entries(boxes).forEach(([key, box]) => {
    box.value = String(answers[key] || "").slice(0, 600);
    box.addEventListener("input", () => { try { localStorage.setItem("venturelab-report", JSON.stringify({ wentWell: boxes.wentWell.value, changeNext: boxes.changeNext.value })); } catch {} });
  });
  addEventListener("afterprint", () => document.body.classList.remove("print-report"));
})();
