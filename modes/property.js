// Real estate. Every property is made up. Time moves in months.
(() => {
  const { money, signed, pct, tone, rand, num, series, back, facts, chart } = Kit;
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
  const BUY = .03, SELL = .06, DOWN = .25, RATE = .065, UPKEEP = .3;
  const price = (s, t) => s.history[t].at(-1);
  const rent = (s, t) => info[t].rent * Math.pow(price(s, t) / info[t].price, .6);
  const payment = loan => loan * RATE / 12;
  let range = 60;

  function move(s, withNews) {
    const news = [];
    let shared = .0025 + rand() * .005;
    if (withNews && Math.random() < .05) { const good = Math.random() < .5; shared += good ? .025 : -.035; news.push(good ? "A large employer moves to town, and home prices climb" : "A local employer closes, and property prices slip"); }
    let total = 0;
    list.forEach(a => {
      const old = price(s, a.t), next = Math.max(a.price * .25, old * (1 + shared + rand() * a.vol));
      s.history[a.t] = [...s.history[a.t], next].slice(-261);
      total += next / old - 1;
    });
    s.history.CITY = [...s.history.CITY, s.history.CITY.at(-1) * (1 + total / list.length)].slice(-261);
    return news;
  }

  MODES.property = {
    id: "property", title: "Real estate", start: 300000, period: "month", skip: 6, benchName: "City price index", heldLabel: "Your equity",
    listTitle: "Properties for sale", listHint: "Pay in full, or put 25% down and borrow the rest at 6.5% a year.",
    about: "Buy made-up rental properties. Time moves in months. Buying costs 3% and selling 6%. A mortgage covers 75% at 6.5% interest only. Upkeep takes 30% of rent; homes can sit empty or need repairs. Account value counts property value minus loans.",
    questions: ["How does a mortgage change my risk?", "What is rental yield?", "Review my portfolio"],
    fresh() {
      const s = { owned: {}, history: { CITY: [100] } };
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
      list.forEach(a => { const o = d.owned && d.owned[a.t]; if (o) owned[a.t] = { paid: num(o.paid, a.price), loan: num(o.loan), empty: !!o.empty }; });
      return { owned, history: d.history, indexStart: num(d.indexStart) || d.history.CITY.at(-1) };
    },
    advance(s) {
      const news = move(s, true);
      let net = 0;
      Object.entries(s.owned).forEach(([t, o]) => {
        const a = info[t], wasEmpty = o.empty;
        o.empty = wasEmpty ? Math.random() < .45 : Math.random() < (a.sector === "Retail" ? .05 : .03);
        if (o.empty && !wasEmpty) news.push(`The tenant leaves ${a.name}. No rent until someone moves in`);
        if (!o.empty && wasEmpty) news.push(`A new tenant moves into ${a.name}`);
        const share = a.t === "DUP" && o.empty ? .5 : o.empty ? 0 : 1;
        net += rent(s, t) * share - rent(s, t) * UPKEEP - payment(o.loan);
        if (Math.random() < .025) { const bill = Math.round(price(s, t) * (.006 + Math.random() * .016)); net -= bill; news.push(`${a.name} needs repairs costing ${money(bill)}`); }
      });
      s.cash += net;
      if (s.cash < 0) news.push("You are out of cash. Sell something to cover your bills");
      return news;
    },
    value: s => Object.entries(s.owned).reduce((v, [t, o]) => v + price(s, t) - o.loan, 0),
    bench: (s, n) => s.history.CITY.slice(-n),
    count: s => Object.keys(s.owned).length,
    list: s => [{ rows: list.map(a => ({ id: a.t, tag: a.t, name: a.name, sub: s.owned[a.t] ? `Yours. ${s.owned[a.t].empty ? "Empty right now" : "Rented"}` : `${a.sector}. Rents for ${money(rent(s, a.t))} a month`, price: money(price(s, a.t)), change: back(s.history[a.t]) })) }],
    holdings: s => ({ head: ["Property", "Value", "Loan", "Monthly cash flow", "Gain or loss"], rows: Object.entries(s.owned).map(([t, o]) => {
      const flow = (o.empty ? (t === "DUP" ? rent(s, t) / 2 : 0) : rent(s, t)) - rent(s, t) * UPKEEP - payment(o.loan), diff = price(s, t) - o.paid;
      return { id: t, name: info[t].name, cells: [money(price(s, t)), money(o.loan), signed(flow), signed(diff)], diff };
    }) }),
    detail(s, t) {
      const a = info[t], o = s.owned[t], p = price(s, t), r = rent(s, t), data = s.history[t].slice(-(range + 1));
      const cashNeed = p * (1 + BUY), downNeed = p * (DOWN + BUY), loanFlow = r * (1 - UPKEEP) - payment(p * (1 - DOWN));
      const buttons = o
        ? `<p class="note">You paid ${money(o.paid)}. Selling today costs ${money(p * SELL)} in fees${o.loan ? ` and repays the ${money(o.loan)} loan` : ""}, leaving you ${money(p * (1 - SELL) - o.loan)}.</p><form id="tradeForm"><input type="hidden" id="qty" value="1"><div class="invest-row"><button class="primary" type="submit" value="sell">Sell this property</button></div><p class="soft" id="tradePreview"></p></form>`
        : `<p class="note">Cash available: ${money(s.cash)}.</p><form id="tradeForm"><input type="hidden" id="qty" value="1"><div class="invest-row"><button class="primary" type="submit" value="loan">Buy with a loan (${money(downNeed)})</button><button class="secondary" type="submit" value="cash">Pay in full (${money(cashNeed)})</button></div><p class="soft" id="tradePreview"></p></form>`;
      return {
        tag: t, title: a.name, sub: a.desc,
        body: `<p class="big-price">${money(p)} <small class="${tone(back(s.history[t]))}">${pct(back(s.history[t]))} this month</small></p>
          ${chart([{ data, from: `${data.length - 1} months ago` }], `${a.name} value history`)}
          <div class="ranges">${[[12, "1 year"], [60, "5 years"], [260, "All"]].map(([n, label]) => `<button type="button" data-range="${n}" class="${range === n ? "on" : ""}" aria-pressed="${range === n}">${label}</button>`).join("")}</div>
          ${facts([["Rent each month", money(r)], ["Upkeep each month", money(r * UPKEEP)], ["Rental yield after upkeep", (r * (1 - UPKEEP) * 1200 / p).toFixed(1) + "%"], ["Monthly cash flow with a loan", signed(loanFlow)]])}
          ${buttons}`,
        preview: () => o ? "" : "Buying costs include a 3% fee.",
        setRange: n => range = n,
        trade(side) {
          if (side === "sell") { if (!o) return { error: "You do not own it." }; s.cash += p * (1 - SELL) - o.loan; delete s.owned[t]; return { done: `Sold ${a.name} for ${money(p)}` }; }
          const loan = side === "loan" ? p * (1 - DOWN) : 0, need = p - loan + p * BUY;
          if (need > s.cash) return { error: "Not enough cash for that." };
          s.cash -= need; s.owned[t] = { paid: p * (1 + BUY), loan, empty: false };
          return { done: `Bought ${a.name} ${loan ? "with a loan" : "outright"}` };
        }
      };
    },
    snapshot: s => ({ properties: Object.entries(s.owned).map(([t, o]) => ({ name: info[t].name, value: Math.round(price(s, t)), loan: Math.round(o.loan), monthlyRent: Math.round(rent(s, t)), empty: o.empty })) }),
    lessons: [
      { title: "Rent and yield", summary: "What a property earns compared with its price.", body: "Rental yield is a year's rent divided by the price. Take out upkeep first to see what you really earn. A cheap property can have a better yield than a grand one.",
        quiz: [["$12,000 rent a year on a $200,000 home is a gross yield of:", ["6%", "12%", "2%"], 0], ["Should upkeep be counted?", ["Yes", "No"], 0]] },
      { title: "Borrowing to buy", summary: "A mortgage makes gains and losses bigger.", body: "With 25% down, a 10% rise in price is a 40% gain on your own money, before costs. A 10% fall is a 40% loss. The interest is due even when the property is empty.",
        quiz: [["With 25% down, a 10% price fall loses about what share of your money?", ["10%", "40%", "2.5%"], 1], ["No tenant this month. The mortgage is:", ["Paused", "Still due"], 1]] },
      { title: "The cost of trading", summary: "Why property is a long game.", body: "Buying and selling property costs a lot in fees and taxes, and selling takes time in real life. Buying and quickly selling usually loses money unless prices jump.",
        quiz: [["In this game, buying then selling at the same price:", ["Breaks even", "Loses money"], 1], ["Property is usually:", ["Quick to sell", "Slow to sell"], 1]] },
      { title: "Keep a cushion", summary: "Surprise bills and empty months.", body: "Roofs leak and tenants leave. Keeping spare cash means a bad month does not force you to sell at a bad time.",
        quiz: [["Why keep cash after buying?", ["To cover repairs and empty months", "It is required by the game"], 0], ["Being forced to sell usually happens:", ["At a good price", "At a bad time"], 1]] }
    ]
  };
})();
