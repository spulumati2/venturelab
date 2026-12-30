// Options and futures on made-up companies and goods.
(() => {
  const { money, signed, rand, num, series, back, facts, orderForm } = Kit;
  const stocks = [["PXL", "Pixelworks", 142, .045], ["CLDR", "Calder Chips", 88, .06], ["VOLT", "Voltway Motors", 205, .075], ["WATR", "Clearwater Utility", 82, .014]]
    .map(([t, name, price, vol]) => ({ t, name, price, vol }));
  // ticker, name, start price, weekly swing, units in one contract
  const goods = [["OIL", "Oil futures", 78, .038, 1000], ["GOLD", "Gold futures", 2000, .018, 10], ["WHT", "Wheat futures", 6, .034, 5000]]
    .map(([t, name, price, vol, size]) => ({ t, name, price, vol, size }));
  const all = [...stocks, ...goods], info = Object.fromEntries(all.map(a => [a.t, a]));
  const SIZE = 100, R = .04, DEPOSIT = .1, FLOOR = .07, LIFE = 13;
  const SPREAD = .03, FEE = .65; // options: gap around the fair price, and the broker's fee per contract
  const OLD_SIZE = { OIL: 500, GOLD: 20, WHT: 5000 }; // contracts opened before sizes matched real ones
  const strikeAt = x => { const gap = x < 50 ? 1 : x < 100 ? 2.5 : 5; return Math.round(x / gap) * gap; };
  const price = (s, t) => s.history[t].at(-1);

  // Black-Scholes, the standard textbook option price.
  const cdf = x => { const k = 1 / (1 + .2316419 * Math.abs(x)); const d = .3989423 * Math.exp(-x * x / 2) * k * (.3193815 + k * (-.3565638 + k * (1.781478 + k * (-1.821256 + k * 1.330274)))); return x > 0 ? 1 - d : d; };
  function premium(type, spot, strike, weeks, weekly) {
    if (weeks <= 0) return Math.max(0, type === "call" ? spot - strike : strike - spot);
    const t = weeks / 52, v = weekly * Math.sqrt(52), d1 = (Math.log(spot / strike) + (R + v * v / 2) * t) / (v * Math.sqrt(t)), d2 = d1 - v * Math.sqrt(t);
    const call = spot * cdf(d1) - strike * Math.exp(-R * t) * cdf(d2);
    return Math.max(.01, type === "call" ? call : call - spot + strike * Math.exp(-R * t));
  }
  const worthOf = (s, o) => premium(o.type, price(s, o.t), o.strike, o.expiry - s.week, info[o.t].vol) * SIZE;
  const ask = mid => mid * (1 + SPREAD) + FEE, bid = mid => Math.max(0, mid * (1 - SPREAD) - FEE);
  const label = o => `${o.t} ${money(o.strike)} ${o.type}`;

  const MARKET = [["Recession worries spread", -.05], ["Inflation cools, and investors cheer", .03], ["Jobs report is strong, and stocks climb", .025], ["Interest rates rise, and the whole market slips", -.03]];
  const OWN = [["{name} beats sales forecasts", .09], ["{name} signs a large new contract", .07], ["{name} misses sales forecasts", -.09], ["{name} recalls a product", -.07]];
  const GOODS = [["Supply trouble pushes {name} higher", .08], ["A surplus drags {name} down", -.08]];

  function move(s, news) {
    const market = .001 + rand() * .012;
    let total = 0, shared = 0;
    if (news && Math.random() < .1) { const [text, m] = Kit.pick(MARKET); shared = m; news.push(text); }
    all.forEach(a => {
      const old = price(s, a.t), stock = !a.size;
      const next = old * Math.exp((stock ? market : Math.log(a.price / old) * .012) + rand() * a.vol);
      let jolt = stock ? shared : 0;
      if (news && Math.random() < .025) { const [text, m] = Kit.pick(stock ? OWN : GOODS); jolt += m; news.push(text.replace("{name}", stock ? a.name : a.name.replace(" futures", ""))); }
      s.history[a.t] = [...s.history[a.t], next * (1 + jolt)].slice(-1040);
      if (stock) total += s.history[a.t].at(-1) / old - 1;
    });
    s.history.IDX = [...s.history.IDX, s.history.IDX.at(-1) * (1 + total / stocks.length)].slice(-1040);
  }

  // One contract: what you would make or lose at each share price on the last day.
  function payoff(type, spot, strike, cost) {
    const W = 340, H = 170, L = 8, R = 8, T = 14, B = 34;
    const lo = spot * .7, hi = spot * 1.3, even = type === "call" ? strike + cost / SIZE : strike - cost / SIZE;
    const gain = x => Math.max(0, type === "call" ? x - strike : strike - x) * SIZE - cost;
    const xs = [lo, strike, even, hi].filter(v => v >= lo && v <= hi).sort((a, b) => a - b);
    const top = Math.max(gain(lo), gain(hi), cost * .5), bottom = -cost;
    const x = v => L + (v - lo) / (hi - lo) * (W - L - R), y = v => T + (top - v) / (top - bottom) * (H - T - B);
    return `<svg class="chart payoff" viewBox="0 0 ${W} ${H}" role="img" aria-label="Gain or loss at expiry">
      <line x1="${L}" x2="${W - R}" y1="${y(0)}" y2="${y(0)}"/>
      <polyline points="${xs.map(v => `${x(v).toFixed(1)},${y(gain(v)).toFixed(1)}`).join(" ")}"/>
      <circle cx="${x(spot)}" cy="${y(gain(spot))}" r="4"/>
      <text x="${L}" y="${H - 18}">${money(lo)}</text><text x="${W - R}" y="${H - 18}" text-anchor="end">${money(hi)}</text>
      <text x="${W / 2}" y="${H - 4}" text-anchor="middle">Share price on the last day</text></svg>
      <p class="soft">The dot is today's share price. Break even at ${money(even)}. Most you can lose on one contract: ${money(cost)}.</p>`;
  }

  // An option only lives until expiry. This shows its value on the way there if the share price stays put.
  function decay(type, spot, strike, weeks, vol) {
    const W = 340, H = 130, L = 8, R = 8, T = 18, B = 20;
    const points = Array.from({ length: weeks * 4 + 1 }, (_, i) => premium(type, spot, strike, weeks - i / 4, vol) * SIZE);
    const top = Math.max(...points, 1);
    const x = i => L + i / (points.length - 1) * (W - L - R), y = v => T + (1 - v / top) * (H - T - B);
    return `<svg class="chart payoff" viewBox="0 0 ${W} ${H}" role="img" aria-label="Value of this option until it expires">
      <line x1="${L}" x2="${W - R}" y1="${y(0)}" y2="${y(0)}"/>
      <polyline points="${points.map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" ")}"/>
      <text x="${L}" y="${T - 6}">${money(points[0])}</text><text x="${W - R}" y="${T - 6}" text-anchor="end">Ends at ${money(points.at(-1))}</text>
      <text x="${L}" y="${H - 4}">Today</text><text x="${W - R}" y="${H - 4}" text-anchor="end">Expiry in ${weeks} weeks</text></svg>`;
  }

  let pick = { weeks: 8, type: "call", off: 0 };

  // Strikes in a table: calls on the left, puts on the right. Tap a price to choose that contract.
  function chain(s, t, p, vol) {
    const seen = new Set();
    const rows = [-.1, -.05, 0, .05, .1].map(off => ({ off, strike: strikeAt(p * (1 + off)) })).filter(r => !seen.has(r.strike) && seen.add(r.strike));
    const side = (r, type) => {
      const mid = premium(type, p, r.strike, pick.weeks, vol) * SIZE;
      const delta = (premium(type, p * 1.001, r.strike, pick.weeks, vol) - premium(type, p * .999, r.strike, pick.weeks, vol)) / (p * .002);
      const near = 1 / (1 + Math.abs(r.strike / p - 1) * 25), key = `${t}:${type}:${r.strike}:${pick.weeks}`;
      const open = Math.round(200 + 4000 * near * (.4 + Extras.roll(key))), volume = Math.round(open * (.05 + Extras.roll(key + p.toPrecision(9)) * .3));
      const on = pick.type === type && strikeAt(p * (1 + pick.off)) === r.strike;
      const cells = [`<td class="adv-cell">${volume.toLocaleString("en-US")}</td>`, `<td class="adv-cell">${open.toLocaleString("en-US")}</td>`, `<td class="adv-cell">${delta.toFixed(2)}</td>`,
        `<td class="adv-cell">${money(bid(mid))}</td>`, `<td><button type="button" data-opt="cell" data-v="${type}:${r.off}" class="${on ? "on" : ""}" aria-pressed="${on}" aria-label="${type === "call" ? "Call" : "Put"}, strike ${money(r.strike)}">${money(ask(mid))}</button></td>`];
      return (type === "call" ? cells : cells.reverse()).join("");
    };
    const heads = ["Volume", "Open interest", "Delta", "Bid", "Ask"], th = (list, type) => list.map(h => `<th scope="col" class="${h === "Ask" ? "" : "adv-cell"}">${type} ${h.toLowerCase()}</th>`).join("");
    return `<section class="report"><h3>Option chain</h3><div class="chain-wrap" tabindex="0" role="region" aria-label="Option chain"><table class="chain"><thead><tr>${th(heads, "Call")}<th scope="col">Strike</th>${th([...heads].reverse(), "Put")}</tr></thead>
      <tbody>${rows.map(r => `<tr class="${Math.abs(r.off) < .01 ? "atm" : ""}">${side(r, "call")}<th scope="row">${money(r.strike)}</th>${side(r, "put")}</tr>`).join("")}</tbody></table></div>
      <p class="soft">Tap a price to pick that contract. Each price is for one whole contract, which covers 100 shares. A delta of 0.50 means the contract gains about $50 when the share rises $1.</p></section>`;
  }
  function contractStats(mode, s, t) {
    const d = Extras.day(mode, s, t, 5), line = s.history[t], change = d.last - d.prev;
    let high = d.high, low = d.low;
    line.forEach(v => { high = Math.max(high, v); low = Math.min(low, v); });
    const open = Math.round(90000 * (.6 + Extras.roll(`${t}:${s.week}`) * .8));
    return Extras.box("Price table", [["Open", money(d.open)], ["Day range", `${money(d.low)} to ${money(d.high)}`], ["Settle", money(d.last)], ["Change", signed(change)],
      ["Volume today", Extras.count(open * .2 * d.busy)], ["Open interest", Extras.count(open)], ["Lifetime high", money(high), true], ["Lifetime low", money(low), true]], "");
  }

  MODES.derivatives = {
    fund: ["IDX", "What is the share index?", "An index is an average. This one follows the four company share prices below. You cannot buy it here. It is there so you can see whether you did better or worse than just watching those companies."], id: "derivatives", title: "Options and futures", start: 100000, benchName: "Share index", heldLabel: "In positions",
    parts: { IDX: stocks.map(a => a.t) },
    chart: (t, s) => ({ under: info[t]?.size ? `Continuous price: one contract after another, joined up. A contract opened now expires in week ${s.week + LIFE}.` : info[t] ? "This is the share price. An option has its own price, shown below." : "" }),
    shape: t => {
      const a = info[t];
      return a?.size ? { name: a.name.replace(" futures", ""), vol: a.vol, pull: .012, own: GOODS, gap: .02 } : { name: a?.name, vol: (a?.vol || .02) * .9, drift: .0008, market: MARKET, own: OWN, gap: .05 };
    },
    headlines: { market: MARKET, named: all.flatMap(a => (a.size ? GOODS : OWN).map(([line, m]) => [line, m, a.t, a.size ? a.name.replace(" futures", "") : a.name])) },
    listTitle: "What you can trade", intro: "Options and futures are contracts that bet on where a price will go. They can win or lose much faster than buying the thing itself. This is the hardest and riskiest market.",
    tourPick: ["Pick something to bet on", "Tap one. Options limit your loss to what you pay. Futures can lose more than you put down."],
    listHint: "These are the riskiest tools in the app. Read the lessons first.",
    about: "Buy call and put options (100 shares per contract) on four made-up stocks, priced with Black-Scholes. They expire after 4, 8 or 13 weeks. Go long or short futures on oil, gold or wheat with a 10% deposit, settled weekly, with a margin call below 7% that you can meet by adding money before the next week. Futures expire after 13 weeks. Options cost a little more to buy than to sell and carry a $0.65 fee per contract.",
    questions: ["What is a call option?", "What is a margin call?", "Review my portfolio"],
    fresh() {
      const s = { options: [], futures: [], history: { IDX: [100] } };
      all.forEach(a => s.history[a.t] = [a.price]);
      for (let i = 0; i < 52; i++) move(s);
      all.forEach(a => { const k = a.price / price(s, a.t); s.history[a.t] = s.history[a.t].map(v => v * k); });
      s.indexStart = s.history.IDX.at(-1);
      return s;
    },
    valid: d => d.history && series(d.history.IDX) && all.every(a => series(d.history[a.t])),
    restore: d => ({
      history: d.history, indexStart: num(d.indexStart) || d.history.IDX.at(-1),
      options: (Array.isArray(d.options) ? d.options : []).filter(o => o && info[o.t] && (o.type === "call" || o.type === "put") && o.strike > 0 && o.n >= 1).map(o => ({ t: o.t, type: o.type, strike: +o.strike, expiry: num(o.expiry), n: Math.floor(o.n), cost: num(o.cost), at: num(o.at) })),
      futures: (Array.isArray(d.futures) ? d.futures : []).filter(f => f && info[f.t]?.size && (f.dir === 1 || f.dir === -1) && f.n >= 1 && Number.isFinite(f.margin)).map(f => ({ t: f.t, dir: f.dir, n: Math.floor(f.n), margin: f.margin, paid: num(f.paid), size: num(f.size) || OLD_SIZE[f.t], expiry: num(f.expiry) || num(d.week, 1) + LIFE, called: !!f.called, at: num(f.at) }))
    }),
    advance(s) {
      const before = Object.fromEntries(all.map(a => [a.t, price(s, a.t)]));
      const news = [];
      move(s, news);
      const week = s.week + 1;
      s.options = s.options.filter(o => {
        if (o.expiry > week) return true;
        const value = premium(o.type, price(s, o.t), o.strike, 0) * SIZE * o.n;
        s.cash += value;
        news.push(value > 0 ? `Your ${label(o)} expired and paid ${money(value)}` : `Your ${label(o)} expired worthless. You lost the ${money(o.cost * o.n)} you paid`);
        return false;
      });
      s.futures = s.futures.filter(f => {
        const a = info[f.t], now = price(s, f.t), whole = f.n * f.size * now;
        f.margin += f.dir * f.n * f.size * (now - before[f.t]);
        const name = a.name.toLowerCase(), low = f.margin < FLOOR * whole;
        if (f.margin > 0 && (!low || !f.called) && week < f.expiry) {
          if (low) news.push(`Margin call: add money to your ${name} position before next week or it will be closed`);
          f.called = low;
          return true;
        }
        s.cash += f.margin;
        const result = f.margin >= 0 ? `returning ${money(f.margin)}` : `and you owed a further ${money(-f.margin)}`;
        news.push(week >= f.expiry && !low ? `Your ${name} contract expired, ${result}` : `Your ${name} position was closed after a margin call, ${result}`);
        return false;
      });
      return news;
    },
    // Futures settle on any price change, including the weekly news.
    shocked(s, t, old) { s.futures.filter(f => f.t === t).forEach(f => f.margin += f.dir * f.n * f.size * (price(s, t) - old)); },
    positions(s) {
      const by = {};
      const add = (t, v) => by[t] = (by[t] || 0) + v;
      s.options.forEach(o => add(o.t, worthOf(s, o) * o.n));
      s.futures.forEach(f => add(f.t, f.margin));
      return Object.entries(by).map(([t, value]) => ({ id: t, name: info[t].name, sector: info[t].size ? "Futures" : "Options", value }));
    },
    value: s => s.options.reduce((v, o) => v + worthOf(s, o) * o.n, 0) + s.futures.reduce((v, f) => v + f.margin, 0),
    bench: (s, n) => s.history.IDX.slice(-n),
    count: s => s.options.length + s.futures.length,
    list(s) { return [
      { title: "Options on shares", rows: stocks.map(a => ({ id: a.t, tag: a.t, name: a.name, sub: "Share price. Buy calls or puts", spark: StockChart.spark(this, s, a.t, 5), price: money(price(s, a.t)), change: back(s.history[a.t]) })) },
      { title: "Futures", rows: goods.map(a => ({ id: a.t, tag: a.t, index: true, spark: StockChart.spark(this, s, a.t, 5), name: a.name, sub: `One contract is ${a.size.toLocaleString("en-US")} units`, price: money(price(s, a.t)), change: back(s.history[a.t]) })) }
    ]; },
    holdings: s => ({ head: ["Position", "Contracts", "Ends", "Value now", "Gain or loss"], rows: [
      ...s.options.map(o => { const v = worthOf(s, o) * o.n, diff = v - o.cost * o.n; return { id: o.t, at: o.at, name: label(o), cells: [o.n, `Week ${o.expiry}`, money(v), signed(diff)], diff }; }),
      ...s.futures.map(f => { const diff = f.margin - f.paid; return { id: f.t, at: f.at, name: `${info[f.t].name}, ${f.dir > 0 ? "betting on a rise" : "betting on a fall"}`, cells: [f.n, `Week ${f.expiry}`, money(f.margin), signed(diff)], diff }; })
    ] }),
    detail(s, t) {
      const a = info[t], p = price(s, t);
      const head = StockChart.block(this, s, t, a.name, 5);
      const redraw = () => document.querySelector(`.quotes [data-asset="${t}"], .table [data-asset="${t}"]`)?.click();

      if (a.size) {
        const pos = s.futures.find(f => f.t === t), each = p * a.size, need = each * DEPOSIT;
        const short = pos ? Math.max(0, Math.ceil(pos.n * pos.size * p * DEPOSIT - pos.margin)) : 0;
        return {
          tag: t, index: true, title: a.name, sub: "An agreement settled in cash every week.",
          body: `${head}${contractStats(this, s, t)}${facts([["One contract covers", money(each)], ["Deposit per contract", money(need)], ["A 1% price move is worth", money(each / 100)], ["Margin call if deposit falls below", money(each * FLOOR)], ["Contract length", `${LIFE} weeks`]])}
            <section class="report"><h3>One contract, if the price moves</h3><table class="ladder"><thead><tr><th scope="col">Price move</th><th scope="col">Bet on a rise</th><th scope="col">Bet on a fall</th></tr></thead><tbody>${[10, 5, -5, -10].map(m => `<tr><td>${m > 0 ? "+" : ""}${m}%</td><td class="${m > 0 ? "up" : "down"}">${signed(each * m / 100)}</td><td class="${m < 0 ? "up" : "down"}">${signed(-each * m / 100)}</td></tr>`).join("")}</tbody></table><p class="soft">Your deposit is ${money(need)}. A move of 10% against you loses all of it.</p></section>
            <p class="note">${pos ? `You hold ${pos.n} contract(s), betting on a ${pos.dir > 0 ? "rise" : "fall"}. Deposit now ${money(pos.margin)}. Expires in week ${pos.expiry}.` : "No position yet."} Cash available: ${money(s.cash)}.</p>
            ${pos?.called ? `<p class="note"><b>Margin call.</b> Add ${money(short)} before next week or the position is closed.</p>` : ""}
            ${pos ? `<form id="tradeForm"><input type="hidden" id="qty" value="1"><div class="invest-row">${pos.called ? `<button class="primary" type="submit" value="add">Add ${money(short)}</button>` : ""}<button class="${pos.called ? "secondary" : "primary"}" type="submit" value="close">Close position</button></div><p class="soft" id="tradePreview"></p></form>` : orderForm({ label: "Number of contracts", buy: "Bet on a rise", sell: "Bet on a fall", canSell: true })}`,
          max: () => Math.floor(Math.max(0, s.cash) / need),
          preview: n => pos ? "" : `Deposit needed: ${money(n * need)}. ${n * need <= s.cash ? `You will have ${money(s.cash - n * need)} left.` : "You do not have enough cash for that."} Each 1% move gains or loses ${money(n * each / 100)}. You can lose more than the deposit.`,
          trade(side, raw) {
            if (side === "add") {
              if (short > s.cash) return { error: "Not enough cash for that." };
              s.cash -= short; pos.margin += short; pos.paid += short; pos.called = false;
              return { done: `Added ${money(short)} to your ${a.name.toLowerCase()} deposit` };
            }
            if (side === "close") { if (!pos) return { error: "No position to close." }; s.cash += pos.margin; s.futures = s.futures.filter(f => f !== pos); return { done: `Closed ${a.name.toLowerCase()} for ${signed(pos.margin - pos.paid)}` }; }
            if (!Number.isInteger(raw) || raw < 1) return { error: "Enter a whole number." };
            if (raw * need > s.cash) return { error: "Not enough cash for the deposit." };
            s.cash -= raw * need;
            s.futures.push({ t, dir: side === "buy" ? 1 : -1, n: raw, margin: raw * need, paid: raw * need, size: a.size, expiry: s.week + LIFE, called: false, at: Date.now() });
            return { done: `Opened ${raw} ${a.name.toLowerCase()} contract(s), betting on a ${side === "buy" ? "rise" : "fall"}` };
          }
        };
      }

      const strike = strikeAt(p * (1 + pick.off)), mid = premium(pick.type, p, strike, pick.weeks, a.vol) * SIZE, each = ask(mid);
      const mine = s.options.filter(o => o.t === t);
      const chips = (name, options) => `<div class="ranges" role="group">${options.map(([v, text]) => `<button type="button" data-opt="${name}" data-v="${v}" class="${String(pick[name]) === String(v) ? "on" : ""}" aria-pressed="${String(pick[name]) === String(v)}">${text}</button>`).join("")}</div>`;
      return {
        tag: t, title: a.name, sub: "Options let you bet on a rise or fall and lose no more than you pay.",
        body: `${head}
          ${chips("type", [["call", "Call: gains if it rises"], ["put", "Put: gains if it falls"]])}
          ${chips("weeks", [[4, "4 weeks"], [8, "8 weeks"], [13, "13 weeks"]])}
          ${chain(s, t, p, a.vol)}
          ${facts([["Price to buy one contract", money(each)], ["You could sell it back now for", money(bid(mid))], ["Most you can lose", "What you pay"], ["Breaks even at expiry", money(pick.type === "call" ? strike + each / SIZE : strike - each / SIZE)], ["Expires in", `Week ${s.week + pick.weeks}`]])}
          <section class="report"><h3>This option's value, if the share price stays put</h3>${decay(pick.type, p, strike, pick.weeks, a.vol)}</section>
          <section class="report"><h3>Gain or loss if held to the end</h3>${payoff(pick.type, p, strike, each)}</section>
          <p class="note">Buy one and sell it back right away and you lose ${money(each - bid(mid))}. An option not used by week ${s.week + pick.weeks} is gone.</p>
          <p class="note">Cash available: ${money(s.cash)}.</p>
          ${orderForm({ label: "Number of contracts", sell: "" })}
          ${mine.length ? `<h4>Your ${t} options</h4><ul class="history">${mine.map(o => `<li class="row"><span>${o.n} x ${money(o.strike)} ${o.type}, ${o.expiry - s.week} week(s) left, worth ${money(bid(worthOf(s, o)) * o.n)}</span><button type="button" class="secondary" data-sell="${s.options.indexOf(o)}">Sell</button></li>`).join("")}</ul>` : ""}`,
        max: () => Math.floor(Math.max(0, s.cash) / each),
        preview: n => `Total cost: ${money(n * each)}. ${n * each <= s.cash ? `You will have ${money(s.cash - n * each)} left.` : "You do not have enough cash for that."} If the price does not move far enough, you can lose all of it.`,
        choose(name, v) {
          if (name === "cell") { const [type, off] = v.split(":"); pick.type = type; pick.off = Number(off); }
          else pick[name] = name === "type" ? v : Number(v);
          redraw();
        },
        sell(i) { const o = s.options[i]; if (!o) return null; const value = bid(worthOf(s, o)) * o.n; s.cash += value; s.options.splice(i, 1); return `Sold ${o.n} x ${label(o)} for ${money(value)}`; },
        trade(side, raw) {
          if (!Number.isInteger(raw) || raw < 1) return { error: "Enter a whole number." };
          if (raw * each > s.cash) return { error: "Not enough cash for that many." };
          s.cash -= raw * each;
          s.options.push({ t, type: pick.type, strike, expiry: s.week + pick.weeks, n: raw, cost: each, at: Date.now() });
          return { done: `Bought ${raw} x ${t} ${money(strike)} ${pick.type}` };
        }
      };
    },
    snapshot: s => ({ options: s.options.map(o => ({ company: info[o.t].name, type: o.type, strike: o.strike, contracts: o.n, weeksLeft: o.expiry - s.week, value: Math.round(worthOf(s, o) * o.n) })), futures: s.futures.map(f => ({ name: info[f.t].name, side: f.dir > 0 ? "long" : "short", contracts: f.n, deposit: Math.round(f.margin) })) }),
    lessons: [
      { title: "Calls and puts", summary: "The right to buy or sell at a set price.", body: "A call option is the right to buy shares at the strike price before a set date. A put is the right to sell at it. You pay a premium for that right. One contract covers 100 shares. In this game options are settled in cash; real stock options usually hand over shares if used.",
        quiz: [["A call gains when the share price:", ["Rises", "Falls"], 0], ["A put gains when the share price:", ["Rises", "Falls"], 1]] },
      { title: "Time runs out", summary: "Why options lose value as weeks pass.", body: "An option has an end date. With less time left there is less chance of a big move, so its value shrinks. If the price has not passed the strike by expiry, the option is worth nothing.",
        quiz: [["The share price does not move. Your option over time:", ["Gains value", "Loses value"], 1], ["The most an option buyer can lose is:", ["The premium paid", "Unlimited"], 0]] },
      { title: "Futures and leverage", summary: "A small deposit controls a large amount.", body: "A future is an agreement on a price for later. You put down a deposit, about a tenth of the contract here, and gains and losses on the whole amount are added or taken away each week. A 10% move against you can erase the deposit.",
        quiz: [["With a 10% deposit, a 5% move against you loses about:", ["5% of the deposit", "Half the deposit"], 1], ["Can futures lose more than the deposit?", ["Yes", "No"], 0]] },
      { title: "Margin calls", summary: "What happens when the deposit runs low.", body: "If losses push your deposit below a minimum, the broker demands more money. If you do not add it in time, the position is closed. Here you have until the next week; real brokers can give you less time. Big price jumps can leave you owing more than you put in.",
        quiz: [["A margin call happens when:", ["Your deposit falls too low", "You make a profit"], 0], ["After being closed out, can you still owe money?", ["Yes", "No"], 0]] }
    ]
  };
})();
