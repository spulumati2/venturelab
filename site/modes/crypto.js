// Crypto. Every coin here is made up.
(() => {
  const { rand, pick } = Kit;
  const list = [
    ["BLOK", "Blokcoin", "The oldest coin", 41000, .085, "The largest and best known coin in this game."],
    ["ETHR", "Aether", "Smart contract network", 2300, .10, "A network that runs programs."],
    ["SOLI", "Solstice", "Fast network", 96, .13, "Promises quick, cheap payments."],
    ["PUP", "PupCoin", "Meme coin", .18, .24, "Started as a joke. Moves on social media chatter."],
    ["USDX", "Dollar token", "Stablecoin", 1, .001, "Aims to stay at exactly $1. That promise can break."]
  ].map(([t, name, sector, price, vol, desc]) => ({ t, name, sector, price, vol, desc }));
  // Years since each made-up coin launched. No coin has a chart older than that.
  const AGE = { BLOK: 17, ETHR: 11, USDX: 8, SOLI: 6, PUP: 5, CRX: 5 };
  const SUPPLY = { BLOK: 19.8e6, ETHR: 120e6, SOLI: 500e6, PUP: 140e9, USDX: 30e9 };
  const big = n => n >= 1e12 ? (n / 1e12).toFixed(2) + " trillion" : n >= 1e9 ? (n / 1e9).toFixed(1) + " billion" : (n / 1e6).toFixed(1) + " million";
  const NEWS = [["A famous backer walks away from crypto, and coins drop", -.1], ["Hype builds around a big network upgrade", .1], ["A large exchange is hacked, and coins fall", -.16], ["A big company says it will accept crypto", .13], ["Regulators announce new rules", -.09], ["Buyers rush in after a viral week", .18], ["A lending firm freezes withdrawals", -.18], ["A large fund starts buying coins", .12], ["A new law gives coin holders clearer rights", .09], ["A country moves to ban coin trading", -.12]];
  const PUP = [["A viral post sends PupCoin soaring", .36], ["Interest in PupCoin fades and it drops sharply", -.36]];

  MODES.crypto = spotMode({
    fund: ["CRX", "What is the coin basket (CRX)?", "A basket is one thing you buy that holds several things. CRX holds four of the coins here in equal parts, leaving out the stablecoin. It still swings a lot, because coins often rise and fall together."], id: "crypto", title: "Crypto", start: 100000, unitsName: "Coins", benchName: "Coin basket", heldLabel: "In coins", step: .0001, fee: .005, big: { all: .12, own: .2 }, startQty: 1,
    // Crypto never closes: seven days a week, 365 a year.
    per: 7, chart: a => ({ year: 365, life: AGE[a?.t], grows: true }),
    intro: "Crypto coins are digital money that trades all day, every day. Prices can jump or crash fast, and no government insurance protects you.",
    tourPick: ["Pick a coin", "Tap a coin to see its chart. You can buy a small part of one."],
    listHint: "Coins trade all day, every day, and swing hard. You can buy part of a coin. Each trade has a 0.5% fee.",
    about: "Made-up coins with large price swings, fractions allowed, 0.5% fee on each trade. USDX is a stablecoin that can lose its peg. CRX tracks an equal mix of the four non-stable coins.",
    questions: ["What is a stablecoin?", "Why is crypto so volatile?", "Review my portfolio"],
    facts: (a, s, p) => [["Coins in existence", big(SUPPLY[a.t])], ["Value of all coins together", "$" + big(SUPPLY[a.t] * p)], ["Trading hours", "All day, every day"], ["Government insurance", "None"]],
    stats(a, s, t) {
      const d = Extras.day(this, s, t, 7), supply = SUPPLY[t];
      let high = d.high;
      s.history[t].forEach(v => high = Math.max(high, v));
      const price = v => Kit.money(v) === "$0.00" || v < 1 ? "$" + v.toFixed(4) : Kit.money(v);
      const rows = [["Day range", `${price(d.low)} to ${price(d.high)}`]];
      if (supply) rows.push(["24-hour volume", "$" + Extras.count(supply * d.last * .03 * d.busy)]);
      rows.push(["All-time high", price(high)], ["Below the high", (Math.max(0, 1 - d.last / high) * 100).toFixed(1) + "%"]);
      const book = supply ? `<section class="adv-only report book"><h3>Order book</h3><table class="ladder"><thead><tr><th scope="col">Price</th><th scope="col">Coins waiting</th><th scope="col">Side</th></tr></thead><tbody>${[3, 2, 1, -1, -2, -3].map(i => {
        const at = d.last * (1 + i * .0004), size = 40000 / d.last * (.3 + Extras.roll(`${t}:${i}:${d.last.toPrecision(9)}`)) * Math.abs(i);
        return `<tr class="${i > 0 ? "down" : "up"}"><td>${price(at)}</td><td>${size >= 100 ? Extras.count(size) : size.toFixed(3)}</td><td>${i > 0 ? "Selling" : "Buying"}</td></tr>`;
      }).join("")}</tbody></table><p class="soft">Other traders' offers waiting to be filled. The app's 0.5% fee comes on top of these prices.</p></section>` : "";
      return Extras.box("Key numbers", rows) + book;
    },
    market: NEWS, own: a => a.t === "PUP" ? PUP : a.t === "USDX" ? [["The Dollar token slips far below $1 as holders rush to cash out", -.28]] : [],
    shape: a => a.t === "CRX" ? { vol: .03, carry: -.0017, market: NEWS } : a.t === "USDX" ? { vol: .001, pull: .25 } : { vol: (a?.vol || .08) * .6, drift: .0004, pull: .008, market: NEWS, own: a?.t === "PUP" ? PUP : [], gap: .025 },
    assets: list, index: { t: "CRX", name: "Coin Basket", sector: "Four coins in equal parts", desc: "Equal parts of every coin except the stablecoin.", price: 100 },
    move(prices, s, withNews) {
      const news = [], next = {}, mood = rand() * .045;
      let shared = 0, total = 0;
      if (withNews && Math.random() < .09) { const [text, move] = pick(NEWS); shared = move; news.push(text); }
      list.forEach(a => {
        if (a.t === "USDX") {
          let p = prices[a.t] + (1 - prices[a.t]) * .25 + rand() * .0008;
          if (withNews && Math.random() < .006) { p = .72; news.push("The Dollar token slips far below $1 as holders rush to cash out"); }
          next[a.t] = Math.max(.05, p);
          return;
        }
        let r = -.0024 + mood + shared + rand() * a.vol * .6;
        if (withNews && a.t === "PUP" && Math.random() < .05) { const up = Math.random() < .5; r += up ? .36 : -.36; news.push(PUP[up ? 0 : 1][0]); }
        next[a.t] = Math.max(a.price * .01, prices[a.t] * Math.exp(Math.max(r, -.9)));
        total += next[a.t] / prices[a.t] - 1;
      });
      next.CRX = Math.max(1, prices.CRX * (1 + total / 4));
      return { next, news };
    },
    lessons: [
      { title: "What a coin is", summary: "A digital token tracked on a shared ledger.", body: "A cryptocurrency is recorded on a blockchain, a ledger kept by many computers. Most coins do not earn profit or pay interest, so their price depends on what the next buyer will pay.",
        quiz: [["Where are coin balances recorded?", ["On a blockchain", "In one bank's vault", "On paper"], 0], ["What mostly sets a coin's price?", ["Company profits", "What buyers will pay", "A government"], 1]] },
      { title: "Big swings", summary: "Why crypto can halve in weeks.", body: "Coin prices are volatile: large rises and large falls are both common. A 50% fall needs a 100% rise just to get back to even. Only risk money you could lose without real harm.",
        quiz: [["After a 50% fall, what rise gets you back?", ["50%", "100%", "25%"], 1], ["A coin doubled last month. Is it safer now?", ["Yes", "Not at all"], 1]] },
      { title: "Stablecoins", summary: "A promise to stay at one dollar.", body: "A stablecoin aims to hold a fixed price, usually by keeping reserves. If people doubt the reserves and sell at once, the price can break away from $1. Real stablecoins have done this.",
        quiz: [["A stablecoin aims to:", ["Rise quickly", "Hold a fixed price", "Pay dividends"], 1], ["Can it fail to do that?", ["Yes", "No"], 0]] },
      { title: "Scams and safety", summary: "Where people lose money for good.", body: "Crypto payments usually cannot be reversed. Be wary of guaranteed returns, urgent messages, and anyone asking for your wallet's recovery phrase. No honest service needs that phrase.",
        quiz: [["Someone guarantees you 5% a week. That is:", ["A warning sign", "A normal offer"], 0], ["Who should have your recovery phrase?", ["Support staff", "Nobody but you"], 1]] }
    ]
  });
})();
