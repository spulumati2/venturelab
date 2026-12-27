// Writes weekly.json: today's made-up headlines, a new startup and real US government interest rates.
// Run by .github/workflows/weekly.yml every weekday. (The file keeps its old name so saved apps still find it.)
import { readFileSync, writeFileSync } from "node:fs";
import * as H from "./headlines.mjs";

const OUT = new URL("../weekly.json", import.meta.url);
const gcd = (a, b) => b ? gcd(b, a % b) : a;

// The latest weekday on or before `date`.
export function weekday(date) {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  while (d.getUTCDay() % 6 === 0) d.setUTCDate(d.getUTCDate() - 1);
  return d;
}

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
  const day = weekday(date);
  // Weekdays since Monday 5 January 2026.
  const days = Math.round((day - Date.UTC(2026, 0, 5)) / 864e5), n = days - Math.floor(days / 7) * 2;
  // A day's news moves prices half as far as a week's would.
  const half = e => ({ text: e.text, moves: Object.fromEntries(Object.entries(e.moves).map(([t, v]) => [t, Math.round(v * 500) / 1000])) });
  const markets = Object.fromEntries(Object.entries(POOLS).map(([id, { list, per }]) => [id, Array.from({ length: per }, (_, k) => half(take(list, n * per + k)))]));
  const names = FIRST.flatMap(a => LAST.map(b => `${a} ${b}`));
  const ask = 25000 * (6 + (n * 7) % 34);
  const startups = [{ name: take(names, n), sector: SECTORS[(n * 5) % SECTORS.length], ask, valuation: ask * (5 + n % 6), pick: n }];
  return { week: day.toISOString().slice(0, 10), rates, markets, startups };
}

// The newest day in the US Treasury's daily yield curve feed.
export function readRates(xml) {
  const entries = xml.split("<entry").slice(1).map(e => {
    const get = tag => e.match(new RegExp(`<d:${tag}[^>]*>([^<]+)<`))?.[1];
    return { date: get("NEW_DATE")?.slice(0, 10), y2: Number(get("BC_2YEAR")), y10: Number(get("BC_10YEAR")) };
  }).filter(r => r.date && r.y2 > 0 && r.y2 < 20 && r.y10 > 0 && r.y10 < 20);
  return entries.sort((a, b) => a.date.localeCompare(b.date)).at(-1) || null;
}

async function fetchRates(year) {
  const url = `https://home.treasury.gov/resource-center/data-chart-center/interest-rates/pages/xml?data=daily_treasury_yield_curve&field_tdr_date_value=${year}`;
  const res = await fetch(url, { signal: AbortSignal.timeout(30000) });
  if (!res.ok) throw new Error(`Treasury replied ${res.status}`);
  return readRates(await res.text());
}

if (process.argv[1]?.endsWith("weekly.mjs")) {
  const now = new Date();
  let rates = null;
  // Early January the new year's feed is still empty, so look at last year too.
  for (const year of [now.getUTCFullYear(), now.getUTCFullYear() - 1]) {
    try { rates = await fetchRates(year); } catch (e) { console.warn(e.message); }
    if (rates) break;
  }
  if (!rates) {
    console.warn("::warning::No new rates. Keeping the last ones.");
    try { rates = JSON.parse(readFileSync(OUT, "utf8")).rates; } catch {}
  }
  writeFileSync(OUT, JSON.stringify(build(now, rates), null, 1) + "\n");
  console.log("Wrote weekly.json", rates);
}
