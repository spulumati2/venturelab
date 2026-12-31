// The report at the end of a fast forward: you against the index fund, your best and worst call, and one habit.
const Review = (() => {
  const { money, pct, tone } = Kit;
  const sentence = (mode, s, t) => {
    const sold = /Sold/.test(t.text), since = mode.price(s, t.t) / t.price - 1, moved = Math.abs(since * 100).toFixed(1);
    const result = since >= 0 ? `Since then it went up ${moved}%.` : `Since then it went down ${moved}%.`;
    return `${sold ? `You sold ${t.t} at ${mode.fmt(t.t, t.price)}.` : `You bought ${t.t} at ${mode.fmt(t.t, t.price)}.`} ${result}`;
  };
  // A buy did well if the price rose after it; a sale did well if the price fell.
  const score = (mode, s, t) => (/Sold/.test(t.text) ? -1 : 1) * (mode.price(s, t.t) / t.price - 1);

  function habit(mode, s, index) {
    const h = s.habits || {}, held = mode.positions(s), worth = s.cash + mode.value(s), big = held.filter(x => !x.index).sort((a, b) => b.value - a.value)[0];
    if (!s.trades.length && !held.length) return "You have not bought anything yet. Cash is safe from falls, but it does not grow.";
    if (h.dumped) return "You sold after a fall at a loss. Next time ask: did the company change, or only the price?";
    if (h.chased) return "You bought right after a big jump. Next time ask why it jumped, and whether the price is still fair.";
    // Options and futures are meant to leave most of the account in cash.
    if (mode.id !== "derivatives" && s.cash > .5 * worth) {
      const cash = `${Math.floor(s.cash / worth * 100)}% of your money is still in cash.`;
      return index > 0 ? `${cash} The ${mode.benchName.toLowerCase()} went up ${(index * 100).toFixed(1)}% in this time, and cash did not grow.` : `${cash} That protected you this time, but cash does not grow when prices rise.`;
    }
    if (big && big.value > .5 * worth) return "More than half your money is in one place. Spread it, so one bad headline cannot sink you.";
    if (s.trades.length > 30) return "You traded a lot. Real trading has costs, and fewer, better choices usually do as well or better.";
    return "You stayed patient and did not chase or panic. Keep doing that.";
  }

  // `from` is where the stretch began: { week, worth, index }.
  function html(mode, s, from) {
    const worth = s.cash + mode.value(s), mine = worth / from.worth - 1, index = s.history[mode.fund[0]].at(-1) / from.index - 1;
    const calls = s.trades.filter(t => t.t && t.price && s.history[t.t]).map(t => ({ t, v: score(mode, s, t) })).sort((a, b) => b.v - a.v);
    const best = calls[0]?.v > .001 ? calls[0] : null, worst = calls.at(-1)?.v < -.001 ? calls.at(-1) : null;
    const verdict = Math.abs(mine - index) < .005 ? `You did about the same as the ${mode.benchName.toLowerCase()}.` : mine > index ? `You beat the ${mode.benchName.toLowerCase()}.` : `The ${mode.benchName.toLowerCase()} beat you.`;
    return `<div class="review"><dl class="terms">
        <div><dt>You</dt><dd class="${tone(mine)}">${pct(mine)}</dd></div>
        <div><dt>${mode.benchName}</dt><dd class="${tone(index)}">${pct(index)}</dd></div>
        <div><dt>Your account</dt><dd>${money(worth)}</dd></div>
        <div><dt>${mode.period === "month" ? "Months" : "Weeks"}</dt><dd>${s.week - from.week}</dd></div></dl>
      <p><b>${verdict}</b></p>
      ${best ? `<h3>Best call</h3><p>${sentence(mode, s, best.t)}</p>` : ""}
      ${worst ? `<h3>Call that cost you</h3><p>${sentence(mode, s, worst.t)}</p>` : ""}
      <h3>Habit to work on</h3><p>${habit(mode, s, index)}</p>
      <p class="soft">One year is a lot of luck. A good result can come from a poor choice, and the other way around.</p></div>`;
  }
  return { html };
})();
