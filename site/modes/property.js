// Real estate. Every property is made up. Time moves in months.
(() => {
  const { money, signed, rand, num, series, back, facts } = Kit;
  // id, name, kind, price, monthly rent, price swing, description
  const list = [
    ["GAR", "Elm Street garage", "Parking", 45000, 380, .008, "A single garage rented to a neighbor."],
    ["STU", "Dockside studio", "Apartment", 120000, 950, .012, "A small flat near the harbor."],
    ["CON", "Maple Court condo", "Apartment", 210000, 1500, .011, "Two bedrooms in a managed building."],
    ["HOU", "Birch Lane house", "Family house", 340000, 2200, .010, "Three bedrooms near a good school."],
    ["DUP", "Canal Road duplex", "Two homes", 460000, 3500, .013, "Two units, so one can be empty while the other pays."],
    ["SHOP", "Market Square shop", "Retail", 280000, 2500, .022, "Higher rent, but shops can sit empty."]
  ].map(([t, name, sector, price, rent, vol, desc]) => ({ t, name, sector, price, rent, vol, desc }));
  const info = Object.fromEntries(list.map(a => [a.t, a]));
  const BUY = .03, SELL = .06, DOWN = .25, RATE = .0775, UPKEEP = .3, MONTHS = 360;
  const price = (s, t) => s.history[t].at(-1);
  // Listings show whole dollars, which also keeps the rows readable on a phone.
  const whole = n => "$" + Math.round(n).toLocaleString("en-US");
  const rent = (s, t) => info[t].rent * Math.pow(price(s, t) / info[t].price, .6);
  // A normal 30-year mortgage: the same payment each month, part interest and part paying the loan down.
  const payment = (loan, rate) => loan * (rate / 12) / (1 - Math.pow(1 + rate / 12, -MONTHS));
  const due = o => o.loan ? payment(o.orig, o.rate) : 0;
  const pctText = r => (r * 100).toFixed(2) + "%";
  const MARKET = [["A large employer moves to town, and home prices climb", .025], ["A local employer closes, and property prices slip", -.035],
    ["Mortgage rates fall, and more buyers appear", .02], ["Mortgage rates jump, and buyers hold back", -.025]];
  const OWN = [["A new train station is planned near {name}", .04], ["Roadworks near {name} put buyers off", -.03]];

  function move(s, withNews) {
    const news = [];
    let shared = .0035 + rand() * .005;
    if (withNews && Math.random() < .06) { const [text, m] = Kit.pick(MARKET); shared += m; news.push(text); }
    let total = 0;
    list.forEach(a => {
      let own = 0;
      if (withNews && Math.random() < .012) { const [text, m] = Kit.pick(OWN); own = m; news.push(text.replace("{name}", a.name)); }
      const old = price(s, a.t), next = Math.max(a.price * .25, old * (1 + shared + own + rand() * a.vol));
      s.history[a.t] = [...s.history[a.t], next].slice(-1040);
      total += next / old - 1;
    });
    s.history.CITY = [...s.history.CITY, s.history.CITY.at(-1) * (1 + total / list.length)].slice(-1040);
    return news;
  }

  // What it was worth, and would have rented for, in past years.
  function history(s, t) {
    const h = s.history[t], a = info[t];
    const rows = [5, 3, 1, 0].filter(y => h.length > y * 12).map(y => {
      const value = h[h.length - 1 - y * 12];
      return `<tr><td>${y ? `${y} year${y > 1 ? "s" : ""} ago` : "Today"}</td><td>${money(value)}</td><td>${money(a.rent * Math.pow(value / a.price, .6))}</td></tr>`;
    });
    return `<section class="report"><h3>Value and rent over time</h3><table class="ladder"><thead><tr><th scope="col">When</th><th scope="col">Value</th><th scope="col">Rent a month</th></tr></thead><tbody>${rows.join("")}</tbody></table></section>`;
  }

  MODES.property = {
    fund: ["CITY", "What is the city price index?", "An index is an average. This one shows how home and shop prices across the made-up city are doing. You cannot buy it. It is there so you can compare your properties with the rest of the city."], id: "property", title: "Real estate", start: 300000, period: "month", skip: 6, big: { all: .025, own: .03 }, benchName: "City price index", heldLabel: "Your equity",
    per: 21, parts: { CITY: list.map(a => a.t) },
    chart: () => ({ monthly: true, no52: true, under: "Home prices are tracked month by month. The last point is today's estimate." }),
    shape: t => ({ name: info[t]?.name, vol: info[t]?.vol || .007, drift: .0036, pull: .02, market: MARKET, own: OWN, gap: .035 }),
    headlines: { market: MARKET, named: list.flatMap(a => OWN.map(([line, m]) => [line, m, a.t, a.name])) },
    intro: "Here you buy homes and shops and rent them out. You earn rent each month and hope the price rises. Loans, repairs and empty months can cost you.",
    tourPick: ["Pick a property", "Tap one to see its rent and costs, then buy it with cash or a loan."],
    listTitle: "Properties for sale", listHint: "Pay in full, or put 25% down and take a 30-year mortgage. Selling takes about a month.",
    about: "Buy made-up rental properties. Time moves in months. Buying costs 3% and selling 6%. A 30-year mortgage covers 75% at today's rate (about 7.75% at the start), paying down the loan each month. Selling completes a month after listing. Property tax, insurance and upkeep take 30% of rent; homes can sit empty or need repairs. Account value counts property value minus loans.",
    questions: ["How does a mortgage change my risk?", "What is rental yield?", "Review my portfolio"],
    fresh() {
      const s = { owned: {}, rate: RATE, history: { CITY: [100] } };
      list.forEach(a => s.history[a.t] = [a.price]);
      for (let i = 0; i < 60; i++) move(s, false);
      // Scale the past so today's price is the listed price.
      list.forEach(a => { const k = a.price / price(s, a.t); s.history[a.t] = s.history[a.t].map(v => v * k); });
      s.indexStart = s.history.CITY.at(-1);
      return s;
    },
    valid: d => d.history && series(d.history.CITY) && list.every(a => series(d.history[a.t])),
    restore(d) {
      const owned = {};
      list.forEach(a => { const o = d.owned && d.owned[a.t]; if (o) owned[a.t] = { paid: num(o.paid, a.price), loan: num(o.loan), orig: num(o.orig) || num(o.loan), rate: num(o.rate) || .065, empty: !!o.empty, selling: !!o.selling, at: num(o.at) }; });
      return { owned, rate: num(d.rate) || RATE, history: d.history, indexStart: num(d.indexStart) || d.history.CITY.at(-1) };
    },
    advance(s) {
      const news = move(s, true);
      let net = 0;
      news.forEach(t => { if (t.startsWith("Mortgage rates")) s.rate = Math.min(.1, Math.max(.05, s.rate + (t.includes("fall") ? -.0025 : .0025))); });
      Object.entries(s.owned).forEach(([t, o]) => {
        const a = info[t], wasEmpty = o.empty;
        o.empty = wasEmpty ? Math.random() < .45 : Math.random() < (a.sector === "Retail" ? .05 : .03);
        if (o.empty && !wasEmpty) news.push(`The tenant leaves ${a.name}. No rent until someone moves in`);
        if (!o.empty && wasEmpty) news.push(`A new tenant moves into ${a.name}`);
        const share = a.t === "DUP" && o.empty ? .5 : o.empty ? 0 : 1;
        const pay = Math.min(due(o), o.loan * (1 + o.rate / 12));
        net += rent(s, t) * share - rent(s, t) * UPKEEP - pay;
        o.loan = Math.max(0, o.loan * (1 + o.rate / 12) - pay);
        if (Math.random() < .025) { const bill = Math.round(price(s, t) * (.006 + Math.random() * .016)); net -= bill; news.push(`${a.name} needs repairs costing ${money(bill)}`); }
      });
      s.cash += net;
      Object.entries(s.owned).forEach(([t, o]) => {
        if (!o.selling) return;
        const got = price(s, t) * (1 - SELL) - o.loan;
        s.cash += got; delete s.owned[t];
        news.push(`The sale of ${info[t].name} is complete. You received ${money(got)}`);
      });
      if (s.cash < 0) news.push("You are out of cash. Sell something to cover your bills");
      return news;
    },
    // The mortgage rate follows the real 10-year government rate, plus the extra a lender charges a landlord.
    weekly(s, data) { if (data.rates) s.rate = Math.round(Math.min(.11, Math.max(.04, data.rates.y10 / 100 + .025)) * 10000) / 10000; },
    positions: s => Object.entries(s.owned).map(([t, o]) => ({ id: t, name: info[t].name, sector: info[t].sector, value: price(s, t) - o.loan })),
    value: s => Object.entries(s.owned).reduce((v, [t, o]) => v + price(s, t) - o.loan, 0),
    bench: (s, n) => s.history.CITY.slice(-n),
    count: s => Object.keys(s.owned).length,
    list(s) { return [{ rows: list.map(a => ({ spark: StockChart.spark(this, s, a.t, 21), id: a.t, tag: a.t, name: a.name, sub: s.owned[a.t] ? `Yours. ${s.owned[a.t].selling ? "Up for sale" : s.owned[a.t].empty ? "Empty right now" : "Rented"}` : `${a.sector}. Rents for ${whole(rent(s, a.t))} a month`, price: whole(price(s, a.t)), change: back(s.history[a.t]) })) }]; },
    holdings: s => ({ head: ["Property", "Value", "Loan", "Monthly cash flow", "Gain or loss"], rows: Object.entries(s.owned).map(([t, o]) => {
      const flow = (o.empty ? (t === "DUP" ? rent(s, t) / 2 : 0) : rent(s, t)) - rent(s, t) * UPKEEP - due(o), diff = price(s, t) - o.paid;
      return { id: t, at: o.at, name: info[t].name, cells: [money(price(s, t)), money(o.loan), signed(flow), signed(diff)], diff };
    }) }),
    detail(s, t) {
      const a = info[t], o = s.owned[t], p = price(s, t), r = rent(s, t);
      const cashNeed = p * (1 + BUY), downNeed = p * (DOWN + BUY), loanFlow = r * (1 - UPKEEP) - payment(p * (1 - DOWN), s.rate);
      const one = (value, text) => `<form id="tradeForm"><input type="hidden" id="qty" value="1"><div class="invest-row"><button class="primary" type="submit" value="${value}">${text}</button></div><p class="soft" id="tradePreview"></p></form>`;
      const buttons = o
        ? o.selling
          ? `<p class="note">Up for sale. The sale completes when you move to the next month, at that month's price.</p>${one("cancel", "Cancel the sale")}`
          : `<p class="note">You paid ${money(o.paid)}. ${o.loan ? `Loan left: ${money(o.loan)} at ${pctText(o.rate)}. ` : ""}Selling costs about 6% in agent and closing fees and takes about a month.</p>${one("sell", "Put up for sale")}`
        : `<p class="note">Cash available: ${money(s.cash)}.</p><form id="tradeForm"><input type="hidden" id="qty" value="1"><div class="invest-row"><button class="primary" type="submit" value="loan">Buy with a loan (${money(downNeed)})</button><button class="secondary" type="submit" value="cash">Pay in full (${money(cashNeed)})</button></div><p class="soft" id="tradePreview"></p></form>`;
      return {
        tag: t, title: a.name, sub: a.desc,
        body: `${StockChart.block(this, s, t, a.name, 21)}
          ${facts([["Rent each month", money(r)], ["Property tax, insurance and upkeep", money(r * UPKEEP)], ["Mortgage rate today", pctText(s.rate)], ["Loan payment each month", money(payment(p * (1 - DOWN), s.rate))], ["Rental yield after upkeep", (r * (1 - UPKEEP) * 1200 / p).toFixed(1) + "%"], ["Monthly cash flow with a loan", signed(loanFlow)]])}
          ${buttons}
          ${history(s, t)}
          ${Extras.box("A year of owning it", [["Rent, if never empty", money(r * 12)], ["Tax, insurance and upkeep", money(r * UPKEEP * 12)], ["Loan payments", money(payment(p * (1 - DOWN), s.rate) * 12)], ["Left over with a loan", signed(loanFlow * 12)]], "Repairs and empty months come out of this too.")}
          ${Extras.box("Cost to get in and out", [["Fee to buy, 3%", money(p * BUY)], ["Fee to sell, 6%", money(p * SELL)], ["Price rise needed to break even", ((1 + BUY) / (1 - SELL) * 100 - 100).toFixed(1) + "%"]], "Buy and sell quickly and these fees usually leave you with less than you started.")}
          ${Extras.box("Before you buy", [["Chance of losing the tenant", a.sector === "Retail" ? "5 in 100 months" : "3 in 100 months"], ["Chance it stays empty", "45 in 100"], ["Time to sell", "About 1 month"]], "")}`,
        preview: () => o ? "" : `Buying costs include a 3% fee. ${s.cash >= downNeed ? `With a loan you would have ${money(s.cash - downNeed)} left.` : "You do not have enough cash for a loan."} ${s.cash >= cashNeed ? `Paying in full would leave ${money(s.cash - cashNeed)}.` : "You do not have enough cash to pay in full."}`,
        trade(side) {
          if (side === "sell" || side === "cancel") {
            if (!o) return { error: "You do not own it." };
            o.selling = side === "sell";
            return { done: o.selling ? `Put ${a.name} up for sale` : `Took ${a.name} off the market` };
          }
          const loan = side === "loan" ? p * (1 - DOWN) : 0, need = p - loan + p * BUY;
          if (need > s.cash) return { error: "Not enough cash for that." };
          s.cash -= need; s.fees = (s.fees || 0) + p * BUY; s.owned[t] = { paid: p * (1 + BUY), loan, orig: loan, rate: s.rate, empty: false, selling: false, at: Date.now() };
          return { done: `Bought ${a.name} ${loan ? "with a loan" : "outright"}` };
        }
      };
    },
    snapshot: s => ({ properties: Object.entries(s.owned).map(([t, o]) => ({ name: info[t].name, value: Math.round(price(s, t)), loan: Math.round(o.loan), monthlyRent: Math.round(rent(s, t)), empty: o.empty })) }),
    lessons: [
      { title: "Rent and yield", summary: "What a property earns compared with its price.", body: "Rental yield is a year's rent divided by the price. Take out upkeep first to see what you really earn. A cheap property can have a better yield than a grand one.",
        quiz: [["$12,000 rent a year on a $200,000 home is a gross yield of:", ["6%", "12%", "2%"], 0], ["Should upkeep be counted?", ["Yes", "No"], 0]] },
      { title: "Borrowing to buy", summary: "A mortgage makes gains and losses bigger.", body: "With 25% down, a 10% rise in price is a 40% gain on your own money, before costs. A 10% fall is a 40% loss. Each mortgage payment is part interest and part paying off the loan, and it is due even when the property is empty.",
        quiz: [["With 25% down, a 10% price fall loses about what share of your money?", ["10%", "40%", "2.5%"], 1], ["No tenant this month. The mortgage is:", ["Paused", "Still due"], 1]] },
      { title: "The cost of trading", summary: "Why property is a long game.", body: "Buying and selling property costs a lot in fees and taxes, and selling takes time in real life. Buying and quickly selling usually loses money unless prices jump.",
        quiz: [["In this game, buying then selling at the same price:", ["Breaks even", "Loses money"], 1], ["Property is usually:", ["Quick to sell", "Slow to sell"], 1]] },
      { title: "Keep a cushion", summary: "Surprise bills and empty months.", body: "Roofs leak and tenants leave. Keeping spare cash means a bad month does not force you to sell at a bad time.",
        quiz: [["Why keep cash after buying?", ["To cover repairs and empty months", "It is required by the game"], 0], ["Being forced to sell usually happens:", ["At a good price", "At a bad time"], 1]] }
    ]
  };
})();
