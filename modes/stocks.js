// Stock market. Every company, headline and price here is made up.
// [ticker, name, industry, starting price, weekly swing, what it does]
const STOCKS = [
  ["PXL", "Pixelworks", "Technology", 142, .045, "Makes design software."],
  ["CLDR", "Calder Chips", "Technology", 88, .060, "Designs computer chips."],
  ["MEDI", "Medira Labs", "Healthcare", 64, .050, "Develops new medicines."],
  ["CARE", "Carewell", "Healthcare", 118, .022, "Runs walk-in clinics."],
  ["SUNH", "Sunhollow Energy", "Energy", 47, .040, "Builds solar farms."],
  ["PETR", "Petrel Oil", "Energy", 73, .035, "Drills and refines oil."],
  ["MRKT", "Marketbasket", "Shopping", 56, .018, "Runs grocery stores."],
  ["TRND", "Trendline", "Shopping", 31, .055, "Sells clothing online."],
  ["HRBR", "Harbor Trust", "Finance", 96, .028, "A regional bank."],
  ["VOLT", "Voltway Motors", "Transport", 205, .075, "Makes electric cars."],
  ["AERO", "Aerolane", "Transport", 39, .048, "A budget airline."],
  ["WATR", "Clearwater Utility", "Utilities", 82, .014, "Supplies water to cities."]
];

// [headline with {name}, price move]
const NEWS = [
  ["{name} beats sales forecasts", .09], ["{name} signs a large new contract", .07], ["{name} raises its dividend", .03],
  ["Analysts turn hopeful about {name}", .04], ["{name} misses sales forecasts", -.10], ["{name} recalls a product", -.08],
  ["{name} chief executive steps down", -.05], ["{name} faces a government inquiry", -.07],
  ["{name} unveils a new product and buyers line up", .08], ["A rival stumbles, and {name} gains customers", .05],
  ["{name} will buy back its own shares", .04], ["{name} is hit by a data leak", -.06],
  // News is judged against what people already expected.
  ["{name} beats sales forecasts, but investors had hoped for even more", -.04], ["{name} misses sales forecasts, but it was not as bad as feared", .03]
];
// Used on report day, every 13 weeks, for the two companies that surprised people most.
const EARNINGS = [["{name} reports more profit than investors expected", .05], ["{name} reports less profit than investors expected", -.05]];
const MARKET_NEWS = [["Interest rates rise, and the whole market slips", -.035], ["Jobs report is strong, and stocks climb", .025], ["Recession worries spread", -.055], ["Inflation cools, and investors cheer", .03],
  ["The central bank cuts rates, and stocks rally", .035], ["A shipping jam raises costs for many companies", -.025], ["Shoppers spend more than expected", .02]];

const STOCK_LESSONS = [
  { title: "What a share is", summary: "Owning a small piece of a company.", body: "A share is a slice of ownership in a company. If the company becomes more valuable, people will usually pay more for the slice. Some companies also pay part of their profit to shareholders, called a dividend. In this game dividends are paid every 13 weeks.",
    quiz: [["What do you own when you buy a share?", ["A small piece of the company", "A loan to the company", "One of its products"], 0], ["You buy at $50 and sell at $40. What happened?", ["You gained $10 a share", "You lost $10 a share", "Nothing"], 1]] },
  { title: "Spreading your money", summary: "Why one stock is riskier than many.", body: "One company can fall sharply on bad news. If you own companies in different industries, one bad week matters less. This is called diversification. It lowers risk but cannot remove it, because the whole market can fall together.",
    quiz: [["Which is more spread out?", ["Three oil companies", "A grocer, a bank and a chip maker", "One large company"], 1], ["Can diversification remove all risk?", ["Yes", "No"], 1]] },
  { title: "Index funds", summary: "Buying the whole market at once.", body: "An index fund holds many companies and follows the market as a group. In this game, VLX holds equal parts of all twelve stocks. Real index funds charge a small yearly fee and often weight bigger companies more. Many stock pickers fail to beat an index over long periods, so compare yourself with VLX.",
    quiz: [["What does VLX hold here?", ["Only technology stocks", "Equal parts of all twelve", "Only cash"], 1], ["Why compare your results with an index?", ["To see if picking stocks did better than buying everything", "It sets the prices you pay", "It guarantees a gain"], 0]] },
  { title: "News and timing", summary: "Why headlines are hard to trade.", body: "Prices move when news surprises people. By the time you read a headline, the price has usually changed already. Buying just because a stock went up, or selling in a panic, often hurts. Deciding how long you plan to hold before you buy can help.",
    quiz: [["In this game, when you see a headline, the price has:", ["Not moved yet", "Already moved", "Stopped forever"], 1], ["A stock rose last week. Will it rise again?", ["Certainly", "There is no way to know from that alone", "Never"], 1]] }
];

// Yearly dividend per share. Growing companies often pay none and keep the money to grow.
const DIVIDENDS = { PXL: 0, CLDR: .6, MEDI: 0, CARE: 2.4, SUNH: .9, PETR: 3.2, MRKT: 1.4, TRND: 0, HRBR: 3.6, VOLT: 0, AERO: .4, WATR: 2.9 };
// The index fund passes on the average dividend yield of the twelve companies.
const FUND_YIELD = STOCKS.reduce((a, [t, , , price]) => a + DIVIDENDS[t] / price, 0) / STOCKS.length;

function companyCard(t, s, price) {
  const c = typeof Report !== "undefined" && Report.company(t, s.week, DIVIDENDS[t]);
  if (!c) return "";
  const { money } = Kit, big = m => (m < 0 ? "-$" : "$") + (Math.abs(m) >= 1000 ? (Math.abs(m) / 1000).toFixed(1) + " billion" : Math.abs(m).toFixed(0) + " million");
  const row = (name, value, note) => `<div><dt>${name}</dt><dd>${value}<small>${note}</small></dd></div>`;
  return `<section class="report"><h3>Company report card</h3><dl class="terms">
    ${row("Yearly sales", big(c.sales), "Money coming in")}
    ${row("Yearly profit", big(c.profit), "What is left after costs")}
    ${row("Profit per share", money(c.eps), "Profit split across all shares")}
    ${row("P/E ratio", c.eps > 0 ? (price / c.eps).toFixed(1) : "No profit yet", "Price divided by profit per share")}
    ${row("Debt", big(c.debt), "Money it owes")}
    ${row("Cash", big(c.cash), "Money it has")}
    ${row("Yearly dividend", c.dividend ? money(c.dividend) + " a share" : "None", "Cash paid to owners")}
    ${row("Dividend yield", (c.dividend / price * 100).toFixed(1) + "%", "Dividend divided by price")}
  </dl><p class="soft">${c.change === null ? "" : `Profit ${c.change >= 0 ? "grew" : "shrank"} ${Math.abs(c.change * 100).toFixed(1)}% in the last report. `}Next report in ${c.next} week(s). The numbers are made up.</p></section>`;
}

MODES.stocks = spotMode({
  fund: ["VLX", "What is the index fund (VLX)?", "An index fund is one thing you buy that holds tiny pieces of many companies. VLX holds all 12 companies here in equal parts. If one company has a bad week, the other 11 can make up for some of it."],
  id: "stocks", title: "Stock market", start: 100000, unitsName: "Shares", benchName: "Index fund", heldLabel: "In shares",
  intro: "A share is a small piece of a company. If the company does well, people usually pay more for its shares. You make money by selling for more than you paid, and you can lose money if the price falls.",
    tourPick: ["Pick a company", "Tap a company to see its price chart and news, then buy shares."],
    listHint: "Pick a company to see its chart and trade.",
  about: "Buy shares of made-up companies. VLX is an index fund of equal parts of all twelve. No fees, but buying costs a few cents more than selling gets you. Some companies pay dividends every 13 weeks, and VLX passes on their average.",
  questions: ["What is an index fund?", "Why should I spread my money?", "Review my portfolio"], lessons: STOCK_LESSONS,
  assets: STOCKS.map(([t, name, sector, price, vol, desc]) => ({ t, name, sector, price, vol, desc })),
  market: MARKET_NEWS, own: () => [...NEWS, ...EARNINGS],
  shape: a => ({ vol: (a?.vol || .02) * .7, drift: .0009, market: MARKET_NEWS, own: NEWS }),
  report: companyCard,
  // Big companies trade with a gap of a few cents between the two prices. Jumpier ones have a wider gap.
  gap: (a, p) => Math.max(.01, Math.round(p * a.vol * .6) / 100),
  versus: "VLX",
  stats(a, s, t) {
    const d = Extras.day(this, s, t, 5), rows = [["Previous close", Kit.money(d.prev)], ["Open", Kit.money(d.open)], ["Day range", `${Kit.money(d.low)} to ${Kit.money(d.high)}`]];
    const shares = typeof Report !== "undefined" && Report.shares(t);
    if (shares) {
      const normal = shares * .006, b = Extras.beta(s.history[t], s.history.VLX);
      rows.push(["Volume today", Extras.count(normal * d.busy)], ["Market cap", "$" + Extras.count(shares * d.last)], ["Average volume", Extras.count(normal * 1.3), true]);
      if (b !== null) rows.push(["Beta", b.toFixed(2), true]);
    }
    if (shares) { const weeks = 13 - (s.week - 1) % 13; rows.push(["Next earnings report", `In ${weeks} week${weeks === 1 ? "" : "s"}`]); }
    const past = Extras.days(this, s, t, 5, 10).reverse(), when = i => i ? `${i} day${i === 1 ? "" : "s"} ago` : "Today";
    const head = ["Day", "Opening", "High", "Low", "Closing", ...(shares ? ["Volume"] : [])];
    const table = past.map((d, i) => `<tr class="${d.last >= d.prev ? "up" : "down"}"><td>${when(i)}</td>${[d.open, d.high, d.low].map(v => `<td>${v.toFixed(2)}</td>`).join("")}<td>${d.last.toFixed(2)}</td>${shares ? `<td>${(shares * .006 * d.busy / 1e6).toFixed(2)}M</td>` : ""}</tr>`).join("");
    return Extras.box("Key numbers", rows) + `<details class="price-history"><summary>Price history, last 10 days</summary><div class="scroll"><table class="ladder days"><thead><tr>${head.map(h => `<th>${h}</th>`).join("")}</tr></thead><tbody>${table}</tbody></table></div></details>`;
  },
  after(s, now, next) {
    if (s.week % 13) return [];
    const told = [];
    if (next && typeof Report !== "undefined") {
      const list = STOCKS.map(([t, name]) => ({ t, name, by: Report.surprise(t, s.week / 13) })).sort((a, b) => b.by - a.by);
      [list[0], list.at(-1)].forEach(c => {
        const jump = c.by * 2;
        next[c.t] *= 1 + jump; next.VLX *= 1 + jump / STOCKS.length;
        told.push(EARNINGS[c.by > 0 ? 0 : 1][0].replace("{name}", c.name));
      });
    }
    let paid = 0;
    Object.entries(s.holdings).forEach(([t, h]) => paid += h.shares * (t === "VLX" ? s.history.VLX.at(-1) * FUND_YIELD : DIVIDENDS[t]) / 4);
    if (!paid) return told;
    s.cash += paid;
    return [...told, `Your shares paid ${Kit.money(paid)} in dividends`];
  },
  index: { t: "VLX", name: "VentureLab Index Fund", sector: "All industries", desc: "Equal parts of all twelve companies." },
  move(prices, s, withNews) {
    const news = [], market = .0019 + Kit.rand() * .014, sectors = {}, next = {};
    let shared = 0, total = 0;
    if (withNews && Math.random() < .15) { const [text, move] = Kit.pick(MARKET_NEWS); shared = move; news.push(text); }
    this.assets.forEach(a => {
      sectors[a.sector] ??= Kit.rand() * .012;
      let r = market + shared + sectors[a.sector] + Kit.rand() * a.vol * .75;
      if (withNews && Math.random() < .06) { const [text, move] = Kit.pick(NEWS); r += move; news.push(text.replace("{name}", a.name)); }
      next[a.t] = Math.max(1, prices[a.t] * (1 + Math.max(r, -.5)));
      total += next[a.t] / prices[a.t] - 1;
    });
    next.VLX = Math.max(1, prices.VLX * (1 + total / this.assets.length));
    return { next, news };
  }
});
