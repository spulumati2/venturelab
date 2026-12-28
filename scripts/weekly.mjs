// Writes weekly.json: today's made-up headlines, a new startup and real US government interest rates.
// Run by .github/workflows/weekly.yml every day. (The file keeps its old name so saved apps still find it.)
import { readFileSync, writeFileSync } from "node:fs";
import { build } from "./build.mjs";
export { build };

const OUT = new URL("../weekly.json", import.meta.url);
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
