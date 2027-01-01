// Bonds. Made-up borrowers. A bond here has a face value of $1,000.
(() => {
  const { rand, pick, money } = Kit;
  // ticker, borrower, kind, years, extra yield for risk, yearly default chance, description
  const list = [
    ["GOV2", "Federal note, 2 years", "Government", 2, 0, 0, "A loan to the national government, repaid soon."],
    ["GOV10", "Federal bond, 10 years", "Government", 10, .004, 0, "A long loan to the national government."],
    ["CITY", "Riverton city bond", "City", 7, .006, .002, "Pays for a city's roads and water pipes."],
    ["CARE", "Carewell 5-year bond", "Company, lower risk", 5, .015, .005, "A loan to a steady clinic company."],
    ["PETR", "Petrel Oil 8-year bond", "Company, medium risk", 8, .024, .012, "A loan to an oil driller."],
    ["TRND", "Trendline 5-year bond", "Company, high risk", 5, .055, .07, "A loan to a struggling clothing seller. Often called a junk bond."]
  ].map(([t, name, sector, years, spread, risk, desc]) => ({ t, name, sector, years, spread, risk, desc }));
  const RATING = { GOV2: "AAA", GOV10: "AAA", CITY: "AA", CARE: "A", PETR: "BBB", TRND: "B" };
  const worthOf = (coupon, yld, years) => { const d = Math.pow(1 + yld, -years); return 1000 * (coupon * (1 - d) / yld + d); };

  const RATES = [["The central bank raises interest rates, and older bonds lose value", -.012], ["The central bank cuts interest rates, and older bonds gain value", .012]];
  let sort = "";
  MODES.bonds = spotMode({
    fund: ["BNDX", "What is the bond fund (BNDX)?", "A bond is a loan you make, and you get paid interest for it. BNDX is a fund: buy one share and you own a small piece of all six loans here. If one borrower cannot pay, the other five still can."], id: "bonds", title: "Bonds", start: 100000, unitsName: "Bonds", benchName: "Bond fund", heldLabel: "In bonds",
    // A single bond only lives as long as its term, and is quoted as a share of face value with its yield.
    chart: (a, s) => a?.years ? { life: a.years, under: `${(s.history[a.t].at(-1) / 10).toFixed(2)}% of face value. Yield if held to the end: ${((s.extra.rate + a.spread + s.extra.bonds[a.t].scare) * 100).toFixed(1)}%.` } : {},
    intro: "A bond is a loan. You lend money to a government or company. It pays you interest twice a year and gives back $1,000 per bond at the end. The risk is that the borrower cannot pay.",
    tourPick: ["Pick a loan", "Tap a bond to see who is borrowing, what it pays and how risky it is."],
    listHint: "Each bond repays $1,000 at the end and pays interest twice a year. Pick one to see it and trade.",
    about: "Bonds with $1,000 face value and interest paid twice a year. A buyer also pays the seller the interest built up since the last payment. Dealers charge a markup. Prices fall when interest rates rise. Risky borrowers can default and repay only 40%. BNDX is a fund of all six.",
    questions: ["Why do bond prices fall when rates rise?", "What is a junk bond?", "Review my portfolio"],
    market: RATES, big: { all: .01, own: .02 },
    own: a => a.risk > .004 ? [[`Lenders grow worried about ${a.name.replace(/ \d.*| city.*/, "")}`, -.02]] : [],
    shape: a => a?.years ? { vol: .0012 + a.years * .00045 + a.spread * .05, pull: .03, market: RATES } : { vol: .003, carry: .0008, market: RATES },
    assets: list, index: { t: "BNDX", name: "VentureLab Bond Fund", sector: "All six bonds", desc: "Equal parts of all six bonds. Interest is reinvested.", price: 100 },
    sub: (a, s) => a.t === "BNDX" ? a.sector : `${a.sector}. Pays ${(s.extra.bonds[a.t].coupon * 100).toFixed(1)}% a year`,
    fee: a => a.sector === "Government" ? .001 : .005, feeName: "dealer markup",
    accrued: (a, s) => { const b = s.extra.bonds[a.t]; return 1000 * b.coupon * (b.since || 0) / 52; },
    setup() {
      const rate = .04;
      return { rate, bonds: Object.fromEntries(list.map(a => [a.t, { coupon: rate + a.spread, years: a.years, scare: 0, since: Math.floor(Math.random() * 20) }])) };
    },
    move(prices, s, withNews) {
      const x = s.extra, news = [], next = {};
      let shock = rand() * .0011 + ((x.anchor || .04) - x.rate) * .006;
      if (withNews && Math.random() < .07) {
        const up = Math.random() < .5;
        shock += up ? .005 : -.005;
        news.push(RATES[up ? 0 : 1][0]);
      }
      x.rate = Math.min(.09, Math.max(.01, x.rate + shock));
      let total = 0;
      list.forEach(a => {
        const b = x.bonds[a.t];
        b.scare = Math.max(0, b.scare * .9 + rand() * a.spread * .06);
        if (withNews && a.risk > .004 && Math.random() < .02) { b.scare += a.spread * pick([.4, .7]); news.push(`Lenders grow worried about ${a.name.replace(/ \d.*| city.*/, "")}`); }
        b.years = withNews ? b.years - 1 / 52 : a.years;
        next[a.t] = worthOf(b.coupon, x.rate + a.spread + b.scare, Math.max(b.years, 1 / 52));
        total += next[a.t] / (prices[a.t] === 100 && !withNews ? worthOf(b.coupon, x.rate + a.spread, a.years) : prices[a.t]) - 1 + b.coupon / 52 * (1000 / next[a.t]);
      });
      next.BNDX = Math.max(1, prices.BNDX * (1 + total / list.length));
      return { next, news };
    },
    weeklyBonds: true,
    sortBy(key) { sort = key; },
    compare(s) {
      const x = s.extra, rows = list.map((a, i) => {
        const b = x.bonds[a.t];
        return { a, i, coupon: b.coupon, yield: x.rate + a.spread + b.scare, years: b.years, price: s.history[a.t].at(-1) / 10 };
      });
      const by = { rating: r => r.a.risk * 100 + r.a.spread, coupon: r => -r.coupon, yield: r => -r.yield, years: r => r.years, price: r => r.price }[sort];
      if (by) rows.sort((p, q) => by(p) - by(q) || p.i - q.i);
      const cols = [["rating", "Rating"], ["coupon", "Coupon"], ["yield", "Yield"], ["years", "Years left"], ["price", "Price, % of face"]];
      return `<div class="ranges" role="group" aria-label="Sort by">${cols.map(([k, name]) => `<button type="button" data-sort="${k}" class="${sort === k ? "on" : ""}" aria-pressed="${sort === k}">${name}</button>`).join("")}</div>
        <table class="table"><thead><tr><th scope="col">Bond</th>${cols.map(([, name]) => `<th scope="col">${name}</th>`).join("")}</tr></thead><tbody>${rows.map(r => `<tr><td><b>${r.a.t}</b><small>${r.a.name}</small></td>${[RATING[r.a.t], (r.coupon * 100).toFixed(1) + "%", (r.yield * 100).toFixed(1) + "%", r.years.toFixed(1), r.price.toFixed(2) + "%"].map((v, i) => `<td data-label="${cols[i][1]}">${v}</td>`).join("")}</tr>`).join("")}</tbody></table>
        <p class="soft">A higher yield pays more because the borrower is riskier or the money is tied up longer.</p>`;
    },
    // Follow the real 10-year government rate, and let this week's news move one borrower's rate.
    weekly(s, data, events) {
      const x = s.extra;
      if (data.rates) x.rate = x.anchor = Math.min(.09, Math.max(.01, data.rates.y10 / 100 - .004));
      events.forEach(e => Object.entries(e.moves).forEach(([t, m]) => { if (x.bonds[t]) x.bonds[t].scare = Math.max(0, x.bonds[t].scare + m); }));
      let total = 0;
      list.forEach(a => {
        const b = x.bonds[a.t], h = s.history[a.t], next = worthOf(b.coupon, x.rate + a.spread + b.scare, Math.max(b.years, 1 / 52));
        total += next / h.at(-1) - 1;
        s.history[a.t] = [...h.slice(0, -1), next];
      });
      s.history.BNDX = [...s.history.BNDX.slice(0, -1), s.history.BNDX.at(-1) * (1 + total / list.length)];
    },
    // Pay interest, repay bonds that come due and handle defaults.
    after(s, now, next) {
      const x = s.extra, news = [];
      let interest = 0;
      list.forEach(a => {
        const b = x.bonds[a.t], h = s.holdings[a.t];
        const broke = Math.random() < a.risk / 52, due = b.years <= 1 / 52;
        b.since = (b.since || 0) + 1;
        if (!broke && (b.since >= 26 || due)) {
          if (h) interest += h.shares * 1000 * b.coupon * b.since / 52;
          b.since = 0;
        }
        if (!broke && !due) return;
        if (h) { s.cash += h.shares * (broke ? 400 : 1000); delete s.holdings[a.t]; }
        if (broke) {
          news.push(`${a.name} defaults. Holders get back $400 of every $1,000`);
          next.BNDX *= 1 - .6 / list.length;
        } else news.push(`${a.name} comes due and repays $1,000 a bond`);
        x.bonds[a.t] = { coupon: x.rate + a.spread, years: a.years, scare: 0, since: 0 };
        next[a.t] = 1000;
      });
      if (interest) { s.cash += interest; news.push(`Your bonds paid ${money(interest)} in interest`); }
      return news;
    },
    facts: (a, s, p) => {
      const b = s.extra.bonds[a.t];
      const yieldNow = s.extra.rate + a.spread + b.scare;
      return [["Credit rating", RATING[a.t]], ["Price as a share of $1,000", (p / 10).toFixed(2) + "%"], ["Coupon rate", (b.coupon * 100).toFixed(1) + "%"], ["Interest each year", money(1000 * b.coupon) + " a bond"], ["Each payment, twice a year", money(500 * b.coupon) + " a bond"], ["Next interest payment", `${Math.max(1, 26 - (b.since || 0))} weeks`], ["Yearly return if held to the end", (yieldNow * 100).toFixed(1) + "%"], ["Time left", b.years.toFixed(1) + " years"], ["Repaid at the end", "$1,000"]];
    },
    lessons: [
      { title: "What a bond is", summary: "A loan you make and get paid for.", body: "When you buy a bond you lend money. The borrower pays you interest, called the coupon, usually twice a year, and repays the face value on a set date. You are a lender, not an owner, so you do not share in the company's growth.",
        quiz: [["When you buy a company's bond you are:", ["A part owner", "A lender", "An employee"], 1], ["What is the coupon?", ["The interest the bond pays", "A discount code", "The sale fee"], 0]] },
      { title: "Rates and prices", summary: "Why bond prices fall when interest rates rise.", body: "If new bonds start paying more interest, nobody wants to pay full price for an older bond that pays less, so its price drops. When rates fall, older bonds are worth more. Bonds with many years left move the most.",
        quiz: [["Interest rates rise. Existing bond prices usually:", ["Rise", "Fall", "Stay fixed"], 1], ["Which bond moves more when rates change?", ["2 years left", "10 years left"], 1]] },
      { title: "Default and junk bonds", summary: "High interest usually means high risk.", body: "A borrower that cannot pay is in default, and lenders may get back only part of their money. Riskier borrowers must offer more interest to attract lenders. A very high yield is a warning, not a gift.",
        quiz: [["Why does a junk bond pay more?", ["The borrower is more likely to fail", "It is guaranteed", "The government requires it"], 0], ["In this game, a default pays back:", ["Everything", "40% of face value", "Nothing"], 1]] },
      { title: "Holding to the end", summary: "What happens if you wait.", body: "If you keep a bond until it comes due and the borrower does not default, you receive the face value no matter how the price moved along the way. Selling early means taking whatever the market offers that day.",
        quiz: [["You hold a healthy bond until it comes due. You receive:", ["Today's market price", "The face value", "What you paid"], 1], ["When does a price drop hurt you most?", ["If you must sell early", "If you hold to the end"], 0]] }
    ]
  });
})();
