// Today's made-up headlines and startup. Used by the daily timer (weekly.mjs) and, if the timer
// has not run yet, by the game itself in the browser.
import * as H from "./headlines.mjs";

const gcd = (a, b) => b ? gcd(b, a % b) : a;

// Walks through a list in a scrambled order, so nothing repeats until the whole list has been used.
function take(list, turn) {
  let step = Math.floor(list.length * .618) || 1;
  while (gcd(step, list.length) !== 1) step++;
  return list[(turn * step) % list.length];
}

const fill = (names, lines) => lines.flatMap(([text, move]) => Object.entries(names).map(([id, name]) => ({ text: text.replace("{name}", name), moves: { [id]: move } })));
// Ordered so that one line after another is about a different company.
const goods = H.GOODS.map(([text, moves]) => ({ text, moves }));
const POOLS = {
  stocks: { list: fill(H.STOCK_NAMES, H.COMPANY), per: 1 },
  bonds: { list: fill(H.BORROWER_NAMES, H.BORROWER), per: 1 },
  crypto: { list: fill(H.COIN_NAMES, H.COIN), per: 1 },
  fx: { list: goods, per: 1 },
  property: { list: fill(H.HOME_NAMES, H.HOME), per: 1 },
  derivatives: { list: [...fill(H.SHARE_NAMES, H.COMPANY), ...goods.filter(g => ["OIL", "GOLD", "WHT"].some(t => t in g.moves))], per: 1 }
};

const SECTORS = ["AI & Software", "Healthcare", "Climate", "Fintech", "Consumer", "Education"];
const FIRST = ["Bright", "Orbit", "Pioneer", "Atlas", "Nova", "Summit", "Harbor", "Juniper"];
const LAST = ["Labs", "Works", "Systems", "Network", "Studio", "Collective"];

export function build(date, rates = null) {
  const day = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  // Days since Monday 5 January 2026.
  const n = Math.round((day - Date.UTC(2026, 0, 5)) / 864e5);
  // A day's news moves prices half as far as a week's would.
  const half = e => ({ text: e.text, moves: Object.fromEntries(Object.entries(e.moves).map(([t, v]) => [t, Math.round(v * 500) / 1000])) });
  const markets = Object.fromEntries(Object.entries(POOLS).map(([id, { list, per }]) => [id, Array.from({ length: per }, (_, k) => half(take(list, n * per + k)))]));
  const names = FIRST.flatMap(a => LAST.map(b => `${a} ${b}`));
  const ask = 25000 * (6 + (n * 7) % 34);
  const startups = [{ name: take(names, n), sector: SECTORS[(n * 5) % SECTORS.length], ask, valuation: ask * (5 + n % 6), pick: n }];
  return { week: day.toISOString().slice(0, 10), rates, markets, startups };
}
