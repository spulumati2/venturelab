// The numbers real trading screens show beside a price, worked out for this game's made-up markets.
// Anything not in the saved game comes from a fixed seed, so it reads the same each time you look.
const Extras = (() => {
  const { money, esc } = Kit;
  const say = text => typeof window !== "undefined" && window.T ? window.T(text) : text;
  const WHAT = {
    "Ask (you pay)": "The lowest price a seller will take right now. Buying costs this.",
    "Bid (you get)": "The highest price a buyer will pay right now. Selling gets you this.",
    "Next earnings report": "Companies tell investors how much they made four times a year. The price often jumps or drops that day.",
    "Next supply report": "A count of how much there is. Less than expected tends to push the price up.",
    "Previous close": "The price at the end of the day before.",
    "Open": "The first price of the day.",
    "Day range": "The lowest and highest price so far today.",
    "Volume today": "How many shares, coins or contracts changed hands today.",
    "Average volume": "What a normal day looks like. Far more than this means people are paying attention.",
    "Market cap": "What the whole company is worth: price times the number of shares.",
    "Beta": "How much this share tends to move when the whole market moves. Above 1 means it swings more than the market.",
    "24-hour volume": "The dollar value of coins traded in the last day.",
    "All-time high": "The highest price it has ever reached.",
    "Below the high": "How far today's price is under the highest price it has reached.",
    "Spread in pips": "The gap between the buying and selling price. A pip is one ten-thousandth of a dollar.",
    "Pair": "Which money is priced in which. The first one is what you buy, the second is what you pay with.",
    "Usually traded as": "How most traders buy this in real markets.",
    "Settle": "The official price at the end of the day, used to work out gains and losses.",
    "Change": "Today's price minus the one before.",
    "Open interest": "Contracts that are still open and not yet closed or expired.",
    "Lifetime high": "The highest price so far on this chart.",
    "Lifetime low": "The lowest price so far on this chart.",
    "Time to sell": "A home cannot be sold in a click. It takes a while to find a buyer.",
    "Chance of losing the tenant": "How often a rented property goes empty.",
    "Chance it stays empty": "Once it is empty, how likely it is to still be empty the next month."
  };
  // A label you can tap to see what it means.
  const tip = label => WHAT[label] ? `<button type="button" class="word tip" aria-expanded="false" data-meaning="${esc(say(WHAT[label]))}">${label}</button>` : label;
  // Each row is [label, value, true if only the Advanced screen shows it].
  const box = (title, rows, note) => `<section class="report stats"><h3>${title}</h3><dl class="terms">${rows.map(([label, value, adv]) => `<div${adv ? ' class="adv-only"' : ""}><dt>${tip(label)}</dt><dd>${value}</dd></div>`).join("")}</dl>${note ? `<p class="soft">${note}</p>` : ""}</section>`;

  // A number from 0 to 1 that is always the same for the same words.
  function roll(key) {
    let h = 2166136261;
    for (const c of key) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
    h ^= h >>> 15;
    return (Math.imul(h, 2246822519) >>> 0) / 4294967296;
  }
  // The last few days, oldest first. The newest one matches the end of the chart.
  function days(mode, s, t, per, n) {
    mode.state = s;
    const line = StockChart.daily(mode, t, s.history[t].slice(-12), per, s.partial?.d), vol = mode.shape(t).vol;
    return line.slice(-n).map((last, i, a) => {
      const prev = line.at(i - a.length - 1), key = `${mode.id}:${t}:${last.toPrecision(9)}`;
      const open = prev + (last - prev) * roll(key + "open") * .4;
      const high = Math.max(open, last) * (1 + roll(key + "high") * vol * .3), low = Math.min(open, last) * (1 - roll(key + "low") * vol * .3);
      // Busier on days with bigger moves.
      const busy = (.7 + roll(key + "busy") * .6) * (1 + Math.abs(last / prev - 1) / (vol || .01));
      return { last, prev, open, high, low, busy };
    });
  }
  const day = (mode, s, t, per) => days(mode, s, t, per, 1)[0];
  // The last ten days as a table. `volume` gives how many changed hands, where that is known.
  function history(mode, s, t, per, volume) {
    const rows = days(mode, s, t, per, 10).reverse(), when = i => i ? `${i} day${i === 1 ? "" : "s"} ago` : "Today";
    const places = mode.digits?.(t) || (rows[0].last < 2 ? 4 : 2), n = v => v.toFixed(places), traded = volume?.(t, rows[0]);
    const head = ["Day", "Opening", "High", "Low", "Closing", ...(traded ? ["Volume"] : [])];
    const body = rows.map((d, i) => `<tr class="${d.last >= d.prev ? "up" : "down"}"><td>${when(i)}</td><td>${n(d.open)}</td><td>${n(d.high)}</td><td>${n(d.low)}</td><td>${n(d.last)}</td>${traded ? `<td>${volume(t, d)}</td>` : ""}</tr>`).join("");
    return `<details class="price-history"><summary>Price history, last 10 days</summary><div class="scroll"><table class="ladder days"><thead><tr>${head.map(h => `<th scope="col">${h}</th>`).join("")}</tr></thead><tbody>${body}</tbody></table></div></details>`;
  }
  const count = n => n >= 1e12 ? (n / 1e12).toFixed(2) + " trillion" : n >= 1e9 ? (n / 1e9).toFixed(1) + " billion" : n >= 1e6 ? (n / 1e6).toFixed(1) + " million" : Math.round(n).toLocaleString("en-US");

  // How a share has moved compared with the market over the last year of weeks.
  function beta(line, market) {
    const moves = h => h.slice(-53).map((v, i, a) => i ? v / a[i - 1] - 1 : 0).slice(1);
    const a = moves(line), b = moves(market), n = Math.min(a.length, b.length);
    if (n < 10) return null;
    const mean = x => x.slice(-n).reduce((t, v) => t + v, 0) / n, ma = mean(a), mb = mean(b);
    let top = 0, bottom = 0;
    for (let i = 1; i <= n; i++) { top += (a.at(-i) - ma) * (b.at(-i) - mb); bottom += (b.at(-i) - mb) ** 2; }
    return bottom ? top / bottom : null;
  }

  return { box, tip, roll, day, days, history, count, beta };
})();
