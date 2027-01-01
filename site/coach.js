// Missions, plain-language tips and "why did my money change". Shared by the markets and the progress page.
const Coach = (() => {
  const worthNow = (mode, s) => s.cash + mode.value(s);
  const held = (mode, s) => mode.positions(s);
  const sum = list => list.reduce((a, p) => a + p.value, 0);
  const kinds = p => new Set(p.map(x => x.sector)).size;
  const calm = ["calm", "Stay calm after a bad week", "Keep what you own for one more turn after your account drops."];
  const quiz = ["quiz", "Pass every quiz", "Open Lessons and pass each one."];

  const MISSIONS = {
    stocks: [["spread", "Own 3 different industries", "Buy shares of companies that do different things."], ["fund", "Buy the index fund", "VLX holds every company at once."], ["patient", "Hold one company for 10 weeks", "Buy a company and give it time."], calm, quiz],
    bonds: [["mix", "Lend to a government and a company", "Own one government bond and one company bond."], ["paid", "Get your first interest payment", "Hold a bond until it pays you."], calm, quiz],
    crypto: [["small", "Keep coins small for 4 weeks", "Own some coins, but under a quarter of your account."], calm, quiz],
    fx: [["mix", "Own a currency and a commodity", "Buy one of each."], ["three", "Own 3 different things", "Spread your money around."], calm, quiz],
    property: [["first", "Buy your first property", "With cash or with a loan."], ["rent", "Collect a month of rent", "Own a property and move forward a month."], ["cushion", "Keep a cash cushion", "Own property and still have $10,000 in cash."], quiz],
    derivatives: [["open", "Open your first position", "Buy an option or a futures contract."], ["small", "Risk only a little", "Hold a position while 90% of your account stays in cash."], quiz],
    vc: [["three", "Back 3 companies", "Invest in three different startups."], ["spread", "Cover 3 industries", "Back companies in different industries."], ["research", "Research before investing", "Do 2 checks on every company you back."], ["year", "Run your fund for a year", "Move forward four quarters."], ["quiz", "Pass 5 quizzes", "Open Lessons and pass five."]]
  };

  // Marks newly finished missions on the save and returns their titles.
  function award(id, s, tests) {
    s.done = Array.isArray(s.done) ? s.done : [];
    return MISSIONS[id].filter(([key]) => !s.done.includes(key) && tests[key]?.()).map(([key, title]) => { s.done.push(key); return title; });
  }

  function check(mode, s) {
    const p = held(mode, s), own = p.filter(x => !x.index), turns = s.turns || {};
    const gov = own.filter(x => x.sector === "Government"), firm = own.filter(x => String(x.sector).startsWith("Company"));
    const tests = {
      spread: () => kinds(own) >= 3,
      fund: () => p.some(x => x.index),
      patient: () => own.some(x => s.week - (s.since?.[x.id] || s.week) >= 10),
      calm: () => !!s.stayed,
      quiz: () => s.passed.length >= mode.lessons.length,
      mix: () => mode.id === "bonds" ? gov.length > 0 && firm.length > 0 : own.some(x => x.sector === "Currency") && own.some(x => x.sector === "Commodity"),
      paid: () => s.news.some(n => n.includes("Your bonds paid")),
      small: () => (turns.small || 0) >= (mode.id === "crypto" ? 4 : 1),
      three: () => own.length >= 3,
      first: () => own.length > 0,
      rent: () => !!turns.rent,
      cushion: () => own.length > 0 && s.cash >= 10000,
      open: () => p.length > 0
    };
    return award(mode.id, s, tests);
  }

  // Taken before time moves, so the change can be explained afterwards.
  const before = (mode, s) => ({ week: s.week, worth: worthNow(mode, s), held: held(mode, s), fees: s.fees || 0,
    prices: mode.spot ? Object.fromEntries(held(mode, s).map(x => [x.id, mode.price(s, x.id)])) : {} });
  // How each thing you held changed: in money, and in price where there is a single price.
  const moves = (mode, s, was, now) => was.held.map(old => {
    const p = now.find(x => x.id === old.id), from = was.prices?.[old.id];
    return p && { id: old.id, name: old.name, delta: p.value - old.value, ...(from ? { pct: mode.price(s, old.id) / from - 1, n: s.holdings[old.id]?.shares } : {}) };
  }).filter(Boolean);

  // What a single day did, without the once-a-turn bookkeeping below.
  function change(mode, s, was) {
    const now = held(mode, s), total = worthNow(mode, s) - was.worth;
    const rows = moves(mode, s, was, now);
    const other = total - rows.reduce((a, r) => a + r.delta, 0);
    return { total, rows: rows.filter(r => Math.abs(r.delta) >= .005).sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta)).slice(0, 5), other: Math.abs(other) >= .005 ? other : 0, fees: 0, news: [] };
  }

  function after(mode, s, was) {
    const now = held(mode, s), worth = worthNow(mode, s), total = worth - was.worth;
    const rows = moves(mode, s, was, now);
    const other = total - rows.reduce((a, r) => a + r.delta, 0);
    const mine = new Set(was.held.map(x => x.id));
    const news = (s.log || []).filter(e => e.w > was.week && e.ids?.some(i => mine.has(i))).map(e => e.text).slice(0, 4);

    // Things some missions need to see happen over time.
    s.turns ||= {};
    const own = now.filter(x => !x.index), share = sum(own) / (worth || 1);
    const stayed = s.dip?.length && s.dip.every(id => now.some(x => x.id === id));
    if (stayed) s.stayed = true;
    s.dip = total < -.005 * was.worth ? now.map(x => x.id) : [];
    if (mode.id === "crypto") s.turns.small = own.length && share < .25 ? (s.turns.small || 0) + 1 : 0;
    if (mode.id === "derivatives" && own.length && s.cash >= .9 * worth) s.turns.small = 1;
    if (mode.id === "property" && was.held.length) s.turns.rent = 1;

    const report = { total, rows: rows.filter(r => Math.abs(r.delta) >= .005).sort((a, b) => Math.abs(b.delta) - Math.abs(a.delta)).slice(0, 5), other: Math.abs(other) >= .005 ? other : 0, fees: was.fees, news };
    s.fees = 0;
    return report;
  }

  // At most two gentle warnings about risky habits.
  function tips(mode, s) {
    const p = held(mode, s), worth = worthNow(mode, s) || 1, out = [];
    const big = p.filter(x => !x.index).sort((a, b) => b.value - a.value)[0];
    if (mode.id === "crypto" && sum(p.filter(x => !x.index)) > .25 * worth) out.push("Coins are more than a quarter of your account. Only risk what you could afford to lose.");
    if (mode.id === "derivatives" && sum(p) > .25 * worth) out.push("A big part of your money is in options or futures. These can lose everything you put in.");
    if (big && big.value > .5 * worth && mode.id !== "property") out.push("More than half your money is in one thing. One bad headline could hurt a lot.");
    if ((s.moves || 0) >= 6) out.push("You have traded a lot this turn. Each trade can cost money, and quick guesses often go wrong.");
    if (mode.id === "property" && p.length && s.cash < 3000) out.push("Your cash is very low. One repair or empty month could force you to sell.");
    if (mode.id === "stocks" && s.chased) out.push("You bought right after a big jump. Buffett warned against getting greedy when everyone is excited.");
    if (mode.id === "stocks" && s.dumped) out.push("You sold after a fall. Ask yourself: did the company change, or only the price?");
    return out.slice(0, 2);
  }

  // One thing that went well and one thing to try next. Judges habits, not luck.
  function recap(mode, s) {
    const p = held(mode, s), own = p.filter(x => !x.index), risky = mode.id === "crypto" || mode.id === "derivatives";
    const good = own.length >= 3 ? `You own ${own.length} different things, so one bad headline hurts less.`
      : p.some(x => x.index) ? "You own the index fund, so one company cannot sink you."
      : s.stayed ? "You kept what you owned after a drop."
      : s.passed?.length ? "You have been passing quizzes." : "";
    const next = !p.length ? (risky ? "Read a lesson first, then try a very small amount." : "Buy something small and watch it for a few turns.")
      : !risky && s.cash > .9 * worthNow(mode, s) ? "Most of your money is still in cash. Try putting more of it to work, in more than one place."
      : own.length === 1 && p.length === 1 && !risky ? "Add a second thing that is different from the first."
      : (s.passed?.length || 0) < mode.lessons.length ? "Pass the next quiz in Lessons."
      : "Write down why before your next order, then check back later.";
    return [good, next];
  }

  // Warren Buffett's ideas in our own words. [rule, what it means, where it comes from, link]
  const LETTERS = "https://www.berkshirehathaway.com/letters/";
  const RULES = [
    ["Don't lose money", "His best known line says rule one is never lose money, and rule two is never forget rule one. Every investor has losses. The point is to avoid big, careless ones.", "Widely quoted from interviews", ""],
    ["Buy what you understand", "If you cannot explain how a company makes money, skip it. He called this staying inside your circle of competence.", "1996 letter", LETTERS + "1996.html"],
    ["Think in years", "He wrote that if you would not own a stock for ten years, you should not own it for ten minutes.", "1996 letter", LETTERS + "1996.html"],
    ["Price is not value", "Price is what you pay. Value is what you get. A good company can still be a bad buy if it costs too much.", "2008 letter, crediting his teacher Ben Graham", "https://www.berkshirehathaway.com/2008ar/2008ar.pdf"],
    ["Be careful when others are greedy", "He tried to be cautious when everyone was excited, and to look for bargains when everyone was scared.", "1986 letter", LETTERS + "1986.html"],
    ["Index funds work for most people", "He said most people do well owning a low-cost fund that holds many companies.", "2013 letter", LETTERS + "2013ltr.pdf"]
  ];

  return { MISSIONS, RULES, award, check, before, change, after, tips, recap };
})();
