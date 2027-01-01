// Reads weekly.json, which a timer rewrites every day, and checks it before the game uses it.
const Weekly = (() => {
  const move = v => Math.max(-.15, Math.min(.15, Number(v) || 0));
  const text = v => typeof v === "string" && v.length < 140 && !/[<>&]/.test(v) ? v : null;
  function clean(d) {
    if (!d || !/^\d{4}-\d{2}-\d{2}$/.test(d.week)) return null;
    const markets = {};
    Object.entries(d.markets || {}).forEach(([id, list]) => {
      markets[id] = (Array.isArray(list) ? list : []).slice(0, 4).filter(e => e && text(e.text) && e.moves)
        .map(e => ({ text: e.text, moves: Object.fromEntries(Object.entries(e.moves).map(([t, v]) => [t, move(v)])) }));
    });
    const r = d.rates, rate = v => Number.isFinite(v) && v > 0 && v < 20;
    const startups = (Array.isArray(d.startups) ? d.startups : []).slice(0, 3).filter(s => s && text(s.name) && /^[A-Za-z &]{1,30}$/.test(s.sector) && s.ask > 0 && s.valuation > 0);
    return { week: d.week, rates: r && rate(r.y2) && rate(r.y10) ? { date: String(r.date), y2: r.y2, y10: r.y10 } : null, markets, startups };
  }
  // Resolves to null when offline with nothing saved, or if the file is broken. The game carries on as before.
  const file = () => fetch("weekly.json", { cache: "no-cache" }).then(r => r.ok ? r.json() : null).then(clean).catch(() => null);
  // If the timer is late, work out today's headlines here, so there is something new every day.
  async function get() {
    const saved = await file(), today = Clock.today();
    if (saved && saved.week >= today) return saved;
    try {
      const { build } = await import("./scripts/build.mjs");
      return clean(build(new Date(today + "T12:00:00Z"), saved?.rates || null));
    } catch { return saved; }
  }
  return { get };
})();
