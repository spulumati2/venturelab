// Your first paycheck: six months of choices, July to December. All figures are made up.
(() => {
  const box = document.getElementById("game");
  const MONTHS = [["July", 2], ["August", -6], ["September", 3], ["October", -4], ["November", 5], ["December", 1]];
  // Three of these happen each game. None costs more than $380, so every mix can still be beaten.
  const SURPRISES = [["Surprise: your car needs a $350 repair.", 350], ["Surprise: your phone breaks. A new one costs $300.", 300],
    ["Surprise: a flight home for the holidays costs $350.", 350], ["Surprise: a trip to the dentist costs $320.", 320],
    ["Surprise: your laptop needs a $380 repair.", 380], ["Surprise: your car gets towed. Getting it back costs $300.", 300]];
  const BEST = "venturelab-paycheck";
  const best = () => { try { const n = JSON.parse(localStorage.getItem(BEST)); return Number.isFinite(n) ? n : null; } catch { return null; } };
  const shown = n => (n < 0 ? "-" : "") + money(Math.abs(n));
  let s;
  const money = n => "$" + Math.round(n).toLocaleString("en-US");
  const spare = () => 3000 - 600 - 700 - s.rent - (s.match ? 120 : 0);
  const stats = rows => `<dl>${rows.map(([k, v]) => `<div class="row"><dt>${k}</dt><dd><b>${money(v)}</b></dd></div>`).join("")}</dl>`;
  function show(title, body, buttons) {
    box.innerHTML = `<section class="panel"><h2 tabindex="-1">${title}</h2>${body}<div class="button-row"></div></section>`;
    for (const [label, run] of buttons) {
      const b = Object.assign(document.createElement("button"), { type: "button", className: "secondary", textContent: label, onclick: () => { run(); box.querySelector("h2").focus(); } });
      box.querySelector(".button-row").append(b);
    }
  }
  function start() {
    s = { m: 0, card: 1500, save: 0, inv: 0, ret: 0, interest: 0 };
    const pool = SURPRISES.slice();
    s.bad = { 1: null, 3: null, 5: null };
    for (const m in s.bad) s.bad[m] = pool.splice(Math.floor(Math.random() * pool.length), 1)[0];
    show("You got the job", "<p>It pays $3,000 a month. About $600 goes to taxes and $700 to food, phone and transport. You also owe $1,500 on a credit card that charges 24% a year.</p>" + (best() === null ? "" : `<p class="note">Best so far: ${shown(best())} after paying off what you owe.</p>`) + "<p><b>Where will you live?</b></p>",
      [["With roommates, $800", () => match(800)], ["On your own, $1,100", () => match(1100)]]);
  }
  function match(rent) {
    s.rent = rent;
    show("Your job offers a retirement match", "<p>Save $120 a month for retirement and your job adds another $120.</p>",
      [["Take the match", () => { s.match = true; month(); }], ["Skip it for now", () => { s.match = false; month(); }]]);
  }
  function month() {
    const [name] = MONTHS[s.m], [surprise, cost] = s.bad[s.m] || [];
    if (cost) { const fromSavings = Math.min(cost, s.save); s.save -= fromSavings; s.card += cost - fromSavings; }
    show(name, (surprise ? `<p class="note">${surprise}</p><p class="soft">Savings pay first. Anything left goes on the card.</p>` : "") +
      stats([["Spare this month", spare()], ["Card debt", s.card], ["Savings", s.save], ["Investments", s.inv]]) + "<p><b>Where does this month's spare money go?</b></p>",
      [["Pay the card", () => put(1, 0, 0)], ["Save it", () => put(0, 1, 0)], ["Invest it", () => put(0, 0, 1)], ["Split it three ways", () => put(1 / 3, 1 / 3, 1 / 3)]]);
  }
  function put(c, v, i) {
    const cash = spare(), paid = Math.min(s.card, cash * c);
    s.card -= paid;
    s.save += cash * v + cash * c - paid; // anything beyond the card balance is saved
    s.inv = (s.inv + cash * i) * (1 + MONTHS[s.m][1] / 100);
    if (s.match) s.ret = (s.ret + 240) * (1 + MONTHS[s.m][1] / 100);
    const interest = s.card * 0.02; s.card += interest; s.interest += interest;
    if (++s.m < MONTHS.length) month(); else end();
  }
  function end() {
    // Everything you have, minus what you owe.
    const left = Math.round(s.save + s.inv + s.ret - s.card), before = best(), record = before === null || left > before;
    if (record) { try { localStorage.setItem(BEST, JSON.stringify(left)); } catch {} }
    show(s.card < 1 ? "You made it with no card debt" : "You still owe money on the card",
      stats([["Card debt", s.card], ["Savings", s.save], ["Investments", s.inv], ["Retirement", s.ret], ["Card interest you paid", s.interest]]) +
      `<p class="note">${record ? "New best result." : "Not your best yet."} You finished with ${shown(left)} after paying off what you owe. Best so far: ${shown(record ? left : before)}.</p>` +
      "<ul><li>Paying a 24% card first is usually worth more than investing, because investments can fall and the interest does not stop.</li><li>Savings keep a surprise from turning into debt.</li><li>A retirement match is extra pay. Skipping it leaves money behind.</li></ul>",
      [["Play again", start]]);
  }
  start();
})();
