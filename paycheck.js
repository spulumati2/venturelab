// Your first paycheck: six months of choices, July to December. All figures are made up.
(() => {
  const box = document.getElementById("game");
  const MONTHS = [["July", 2], ["August", -6, "Surprise: your car needs a $450 repair.", 450], ["September", 3],
    ["October", -4, "Surprise: your phone breaks. A new one costs $300.", 300], ["November", 5], ["December", 1, "Surprise: a flight home for the holidays costs $350.", 350]];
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
    show("You got the job", "<p>It pays $3,000 a month. About $600 goes to taxes and $700 to food, phone and transport. You also owe $1,500 on a credit card that charges 24% a year.</p><p><b>Where will you live?</b></p>",
      [["With roommates, $800", () => match(800)], ["On your own, $1,100", () => match(1100)]]);
  }
  function match(rent) {
    s.rent = rent;
    show("Your job offers a retirement match", "<p>Save $120 a month for retirement and your job adds another $120.</p>",
      [["Take the match", () => { s.match = true; month(); }], ["Skip it for now", () => { s.match = false; month(); }]]);
  }
  function month() {
    const [name, , surprise, cost] = MONTHS[s.m];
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
    show(s.card < 1 ? "You made it with no card debt" : "You still owe money on the card",
      stats([["Card debt", s.card], ["Savings", s.save], ["Investments", s.inv], ["Retirement", s.ret], ["Card interest you paid", s.interest]]) +
      "<ul><li>Paying a 24% card first is usually worth more than investing, because investments can fall and the interest does not stop.</li><li>Savings keep a surprise from turning into debt.</li><li>A retirement match is extra pay. Skipping it leaves money behind.</li></ul>",
      [["Play again", start]]);
  }
  start();
})();
