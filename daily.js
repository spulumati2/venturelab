// The player's own clock: their time zone, order dates, and which markets are shut today.
const Clock = (() => {
  const KEY = "venturelab-tz";
  const ZONES = [["America/New_York", "US Eastern"], ["America/Chicago", "US Central"], ["America/Denver", "US Mountain"], ["America/Phoenix", "Arizona"],
    ["America/Los_Angeles", "US Pacific"], ["America/Anchorage", "Alaska"], ["Pacific/Honolulu", "Hawaii"], ["UTC", "UTC (world time)"]];
  const valid = z => { try { new Intl.DateTimeFormat("en-US", { timeZone: z }); return !!z; } catch { return false; } };
  const device = () => { const z = Intl.DateTimeFormat().resolvedOptions().timeZone; return valid(z) ? z : "America/New_York"; };
  const read = () => { try { return localStorage.getItem(KEY); } catch { return null; } };
  let picked = valid(read()) ? read() : "";
  const zone = () => picked || device();
  const format = (ms, options) => new Intl.DateTimeFormat("en-US", { timeZone: zone(), ...options }).format(ms);
  // 12/26/2026, 3:45 PM
  const stamp = ms => ms > 0 ? `${format(ms, { month: "2-digit", day: "2-digit", year: "numeric" })}, ${format(ms, { hour: "numeric", minute: "2-digit" })}` : "";
  // 2026-12-26, for counting days.
  const today = (ms = Date.now()) => new Intl.DateTimeFormat("en-CA", { timeZone: zone(), year: "numeric", month: "2-digit", day: "2-digit" }).format(ms);
  const isWeekend = key => [0, 6].includes(new Date(key + "T12:00:00Z").getUTCDay());
  const weekend = () => isWeekend(today());
  // The days after `from`, up to today.
  function since(from) {
    const out = [], end = today(), d = new Date(from + "T12:00:00Z");
    for (let i = 0; i < 400; i++) {
      d.setUTCDate(d.getUTCDate() + 1);
      const key = d.toISOString().slice(0, 10);
      if (key > end) break;
      out.push(key);
    }
    return out;
  }

  // Asks once, then stays as a small line where it can be changed.
  function panel(el, changed) {
    if (!el) return;
    const list = ZONES.some(z => z[0] === zone()) ? ZONES : [[zone(), zone().replace(/_/g, " ")], ...ZONES];
    const select = `<select aria-label="Your time zone">${list.map(([v, name]) => `<option value="${v}" ${v === zone() ? "selected" : ""}>${name}</option>`).join("")}</select>`;
    el.innerHTML = picked
      ? `<label class="tz-line"><span>Order times use this time zone:</span> ${select}</label>`
      : `<div class="panel tz-ask"><h2>What time zone are you in?</h2><p class="soft">Your orders will show the date and time where you are.</p><div class="invest-row">${select}<button type="button" class="primary">Save time zone</button></div></div>`;
    const save = () => {
      picked = el.querySelector("select").value;
      try { localStorage.setItem(KEY, picked); } catch {}
      panel(el, changed); changed?.();
    };
    el.querySelector("button")?.addEventListener("click", save);
    if (picked) el.querySelector("select").addEventListener("change", save);
  }
  return { zone, stamp, today, isWeekend, weekend, since, panel };
})();
