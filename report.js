// Made-up company numbers for the stock market. They update every 13 weeks, like real quarterly reports.
const Report = (() => {
  // ticker: shares (millions), profit per share, profit margin, yearly growth, debt and cash ($ millions)
  const BASE = {
    PXL: [120, 4.1, .24, .14, 900, 2400], CLDR: [300, 2.2, .21, .18, 1500, 3100], MEDI: [90, -2.6, -.55, .30, 400, 1200], CARE: [150, 6.2, .09, .06, 4200, 900],
    SUNH: [210, 1.3, .11, .16, 3800, 700], PETR: [260, 8.4, .12, .01, 6100, 2800], MRKT: [180, 3.5, .03, .03, 2900, 600], TRND: [140, .7, .04, .12, 500, 450],
    HRBR: [110, 9.1, .22, .04, 2000, 3500], VOLT: [400, 2.4, .08, .25, 7000, 9000], AERO: [130, 3.0, .06, .07, 5200, 1400], WATR: [95, 4.3, .17, .02, 3300, 200]
  };
  const wobble = text => { let h = 2166136261; for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; return ((Math.imul(h, 2246822519) >>> 0) / 4294967296) - .5; };
  function company(t, week, dividend = 0) {
    if (!BASE[t]) return null;
    const [shares, eps0, margin, growth, debt, cash] = BASE[t];
    const quarter = Math.floor((week - 1) / 13);
    let size = 1, last = 1;
    for (let q = 1; q <= quarter; q++) { last = size; size *= 1 + growth / 4 + wobble(`${t}:${q}`) * .08; }
    const eps = eps0 * size, profit = eps * shares, sales = Math.abs(eps0 * shares / margin) * size;
    return { sales, profit, eps, debt, cash, dividend, change: quarter ? size / last - 1 : null, next: 13 - (week - 1) % 13 };
  }
  return { company, surprise: (t, q) => wobble(`${t}:${q}`) * .08, shares: t => BASE[t]?.[0] * 1e6 };
})();
