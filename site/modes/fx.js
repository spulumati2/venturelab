// Currencies and commodities. The countries and prices are made up.
(() => {
  const { rand, pick, money } = Kit;
  const list = [
    ["NOK", "Norvian krone", "Currency", 1.10, .010, "Money of Norvia, which sells a lot of oil."],
    ["TAL", "Talani peso", "Currency", .06, .022, "Money of Talani, which has high inflation.", -.005],
    ["ZEF", "Zeffran franc", "Currency", 1.45, .006, "Money of Zeffra, known for being steady."],
    ["GOLD", "Gold, per ounce", "Commodity", 2000, .018, "Often bought when people are nervous."],
    ["OIL", "Oil, per barrel", "Commodity", 78, .038, "Moves with supply and the economy."],
    ["WHT", "Wheat, per bushel", "Commodity", 6, .034, "Moves with harvests and weather."],
    ["COPR", "Copper, per pound", "Commodity", 4.2, .028, "Used in wiring and construction."],
    ["COFF", "Coffee, per pound", "Commodity", 1.9, .042, "Very sensitive to weather."]
  ].map(([t, name, sector, price, vol, desc, drift = 0]) => ({ t, name, sector, price, vol, desc, drift }));
  // Currencies earn their country's interest. Holding goods costs money for storage.
  const INTEREST = { NOK: .045, TAL: .22, ZEF: .01 };
  const STORAGE = { GOLD: .004, OIL: .08, WHT: .06, COPR: .03, COFF: .05 };
  const NEWS = [["A drought damages coffee farms", { COFF: .14 }], ["A record wheat harvest comes in", { WHT: -.11 }], ["Oil producers agree to pump less", { OIL: .10, NOK: .025 }], ["A new oil field opens", { OIL: -.09, NOK: -.02 }],
    ["Investors get nervous and buy gold", { GOLD: .06, ZEF: .015 }], ["Builders slow down, and copper demand drops", { COPR: -.09 }], ["Talani prints more money", { TAL: -.10 }], ["Norvia raises interest rates", { NOK: .03 }],
    ["Frost hits coffee-growing hills", { COFF: .10 }], ["Coffee growers report a huge crop", { COFF: -.11 }], ["Floods ruin wheat fields", { WHT: .11 }], ["A new power grid plan lifts copper demand", { COPR: .08 }],
    ["Calm returns and investors sell gold", { GOLD: -.05 }], ["Talani's new budget wins trust", { TAL: .08 }]];
  const MOVES = NEWS.map(([text, moves]) => [text, Object.values(moves)[0], moves]);

  // Oil and wheat get a supply report every 13 weeks.
  const REPORTS = { OIL: ["Supply report: less oil in storage than expected", "Supply report: more oil in storage than expected"], WHT: ["Harvest report: less wheat than expected", "Harvest report: more wheat than expected"] };
  Object.entries(REPORTS).forEach(([t, [short, spare]]) => MOVES.push([short, .05, { [t]: .05 }], [spare, -.05, { [t]: -.05 }]));

  MODES.fx = spotMode({
    fund: ["FXC", "What is the equal basket (FXC)?", "A basket is one thing you buy that holds several things. FXC holds every currency and raw good here in equal parts, so one bad price matters less."], id: "fx", title: "Currencies and commodities", start: 100000, unitsName: "Units", benchName: "Equal basket", step: 1, startQty: 100,
    digits: a => a?.sector === "Currency" ? 4 : 0,
    intro: "Here you trade money from other countries and raw goods such as gold, oil and wheat. Prices move with news about weather, supply and governments.",
    tourPick: ["Pick a currency or good", "Tap one to see its price, then buy. You pay a slightly higher price than you can sell for."],
    listHint: "Prices are in dollars for one unit. Currencies earn interest. Goods cost money to store.",
    about: "Made-up currencies priced in dollars, plus commodities (gold, oil, wheat, copper, coffee) with made-up prices. You buy slightly above and sell slightly below the shown price. Currencies earn their country's interest weekly; commodities cost storage. FXC tracks an equal mix of all eight.",
    questions: ["What moves an exchange rate?", "Why do people buy gold?", "Review my portfolio"],
    market: MOVES,
    fee: a => INTEREST[a.t] ? .001 : .003, feeName: "trading spread",
    facts: a => [INTEREST[a.t] ? ["Interest it earns each year", +(INTEREST[a.t] * 100).toFixed(1) + "%"] : ["Storage cost each year", +(STORAGE[a.t] * 100).toFixed(1) + "%"]],
    stats(a, s, t) {
      const d = Extras.day(this, s, t, 5), currency = a.sector === "Currency", price = v => currency ? "$" + v.toFixed(4) : Kit.money(v);
      const rows = [["Previous close", price(d.prev)], ["Open", price(d.open)], ["Day range", `${price(d.low)} to ${price(d.high)}`]];
      if (currency) rows.unshift(["Pair", `${t}/USD`]);
      if (currency) rows.push(["Spread in pips", Extras.count(d.last * .002 / .0001)]);
      else if (a.sector === "Commodity") rows.push(["Usually traded as", "Futures contracts"]);
      if (REPORTS[t]) { const weeks = 13 - (s.week - 1) % 13; rows.push(["Next supply report", `In ${weeks} week${weeks === 1 ? "" : "s"}`]); }
      return Extras.box("Key numbers", rows, currency ? "In forex, a limit sell above your price is often called take profit. A stop loss sells if the price falls to your level. Both are under Advanced." : a.sector === "Commodity" ? "Here you buy the goods themselves to keep it simple. Real traders mostly use futures, which have an end date. Try them in Options and futures." : "");
    },
    after(s, now, next) {
      let net = 0;
      Object.entries(s.holdings).forEach(([t, h]) => { if (t !== "FXC") net += h.shares * next[t] * (INTEREST[t] || -STORAGE[t]) / 52; });
      s.cash = Math.max(0, s.cash + net);
      s.extra.carry = (s.extra.carry || 0) + net;
      const told = [];
      if (next && !(s.week % 13)) Object.entries(REPORTS).forEach(([t, lines]) => {
        const short = Math.random() < .5;
        next[t] *= short ? 1.05 : .95; next.FXC *= 1 + (short ? .05 : -.05) / list.length;
        told.push(lines[short ? 0 : 1]);
      });
      if (s.week % 4 || Math.abs(s.extra.carry) < .01) return told;
      const total = s.extra.carry; s.extra.carry = 0;
      return [...told, total > 0 ? `Interest earned after storage costs: ${money(total)}` : `Storage costs after interest: ${money(-total)}`];
    },
    shape: a => ({ vol: a?.vol || .012, drift: (a?.drift || 0) * .35, pull: a?.drift ? 0 : .012, market: MOVES, gap: .09 }),
    assets: list, index: { t: "FXC", name: "Equal Basket", sector: "All eight in equal parts", desc: "Equal parts of every currency and commodity here.", price: 100 },
    move(prices, s, withNews) {
      const news = [], next = {};
      let shock = {}, total = 0;
      if (withNews && Math.random() < .2) { const [text, moves] = pick(NEWS); shock = moves; news.push(text); }
      list.forEach(a => {
        // Commodities and steady currencies are pulled gently back toward their usual level.
        const pull = a.drift ? 0 : Math.log(a.price / prices[a.t]) * .012;
        next[a.t] = prices[a.t] * Math.exp(rand() * a.vol + pull + a.drift + (shock[a.t] || 0));
        total += next[a.t] / prices[a.t] - 1;
      });
      next.FXC = Math.max(1, prices.FXC * (1 + total / list.length));
      return { next, news };
    },
    lessons: [
      { title: "Exchange rates", summary: "The price of one country's money in another's.", body: "An exchange rate tells you how much one currency costs in another. Real quotes come in pairs, with a slightly higher price to buy than to sell. It moves with interest rates, inflation, trade and confidence. If you buy a currency and it strengthens, you can exchange it back for more dollars.",
        quiz: [["You buy krone at $1.10 and it rises to $1.20. You:", ["Gained", "Lost"], 0], ["A country with very high inflation usually sees its money:", ["Get stronger", "Get weaker"], 1]] },
      { title: "What commodities are", summary: "Raw goods such as oil, wheat and metals.", body: "A commodity is a basic good that is much the same whoever produces it. Prices move with supply and demand: droughts, wars, new mines and slow economies all matter. Commodities pay no interest or dividends.",
        quiz: [["A drought hits coffee farms. Price usually:", ["Rises", "Falls"], 0], ["Does a bar of gold pay interest?", ["Yes", "No"], 1]] },
      { title: "Why people hold gold", summary: "A hedge that does not always work.", body: "Some investors buy gold when they are worried about inflation or crises. It can hold up when stocks fall, but it can also go years without gaining.",
        quiz: [["Gold always rises when stocks fall.", ["True", "False"], 1], ["Gold is often bought when people are:", ["Nervous", "Carefree"], 0]] },
      { title: "Buying the real thing", summary: "Storage and costs in real life.", body: "In this game you simply own units. In real life oil and wheat are hard to store, so most people use funds or futures, which carry their own costs and risks. Currency trading also often uses borrowed money, which can wipe out an account.",
        quiz: [["How do most people invest in oil?", ["Barrels at home", "Funds or futures"], 1], ["Borrowed money makes losses:", ["Smaller", "Bigger"], 1]] }
    ]
  });
})();
