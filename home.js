// The sample on the home page: one made-up company, six weeks, played by the visitor.
(() => {
  const $ = id => document.getElementById(id);
  const WEEKS = [
    ["Calder Chips signs a large new contract", .07],
    ["A quiet week for Calder Chips", -.014],
    ["Calder Chips beats sales forecasts, but investors had hoped for even more", -.05, "Good news, but the price fell. People had expected better."],
    ["Interest rates rise, and the whole market slips", -.035, "Nothing changed at the company. The whole market moved."],
    ["Calder Chips unveils a new product and buyers line up", .09],
    ["Calder Chips misses sales forecasts", -.06]
  ];
  // The weeks before you bought, so the chart is never empty.
  const PAST = [84.1, 85.6, 83.9, 86.2, 87.4, 86.7];
  const START = 88, SHARES = 10, H = 220, LEFT = 6, RIGHT = 46, TOP = 14, FOOT = 26;
  const money = v => "$" + v.toFixed(2);
  const all = PAST.length + WEEKS.length;
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const chart = $("demoChart");
  let prices = [START], width = 360, frame = 0;
  // What is on screen right now; each move starts from here, so a quick second press never jumps.
  let shown = { count: 0, low: 80, high: 100 };

  const series = () => [...PAST, ...prices];
  // Round prices for the side of the chart, with a little room above and below the line.
  function range() {
    const v = series(), low = Math.min(...v), high = Math.max(...v), pad = (high - low) * .12 + 1;
    return { low: Math.floor((low - pad) / 5) * 5, high: Math.ceil((high + pad) / 5) * 5 };
  }

  function paint() {
    const v = series(), { count, low, high } = shown;
    const x = i => LEFT + i * (width - LEFT - RIGHT) / all, y = p => TOP + (high - p) / (high - low) * (H - TOP - FOOT);
    const whole = Math.floor(count), part = count - whole;
    const pts = v.slice(0, whole + 1).map((p, i) => [x(i), y(p)]);
    let price = v[Math.min(whole, v.length - 1)];
    if (part && whole + 1 < v.length) { price += (v[whole + 1] - price) * part; pts.push([x(count), y(price)]); }
    const line = pts.map(p => p.map(n => n.toFixed(1)).join(",")).join(" "), [ex, ey] = pts.at(-1);
    const step = high - low > 30 ? 10 : 5;
    let grid = "";
    for (let p = low + step; p <= high; p += step) grid += `<line class="grid" x1="${LEFT}" x2="${width - RIGHT}" y1="${y(p)}" y2="${y(p)}"/><text x="${width - RIGHT + 8}" y="${y(p) + 4}">$${p}</text>`;
    const bx = x(PAST.length);
    chart.innerHTML = `${grid}
      <line class="bought" x1="${LEFT}" x2="${width - RIGHT}" y1="${y(START)}" y2="${y(START)}"/>
      <polygon points="${LEFT},${H - FOOT} ${line} ${ex.toFixed(1)},${H - FOOT}"/>
      <polyline points="${line}"/>
      ${count >= PAST.length ? `<circle class="buy" cx="${bx}" cy="${y(START)}" r="4"/>` : ""}
      <circle class="now" cx="${ex}" cy="${ey}" r="5.5"/>
      <text x="${LEFT}" y="${H - 6}">6 weeks ago</text><text x="${bx}" y="${H - 6}" text-anchor="middle">You bought</text>
      <text x="${width - RIGHT}" y="${H - 6}" text-anchor="end">6 weeks on</text>`;
    // The big number counts along with the dot once the buying week has been reached.
    const live = count >= PAST.length ? price : START;
    $("demoPrice").textContent = money(live);
  }

  function move(ms) {
    cancelAnimationFrame(frame);
    const from = { ...shown }, to = { count: series().length - 1, ...range() };
    if (still.matches || !ms) { shown = to; return paint(); }
    const start = performance.now();
    const tick = now => {
      const t = Math.min(1, Math.max(0, now - start) / ms), e = 1 - (1 - t) ** 3;
      shown = { count: from.count + (to.count - from.count) * e, low: from.low + (to.low - from.low) * e, high: from.high + (to.high - from.high) * e };
      // Keep the scale's ends whole so the side prices stay round.
      if (t === 1) shown = to;
      paint();
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
  }

  function draw(ms) {
    const n = prices.length - 1, now = prices[n], gain = (now - START) * SHARES, week = WEEKS[n - 1];
    const tone = gain < -.004 ? "down" : "up";
    $("demoHeld").textContent = money(now * SHARES);
    $("demoGain").textContent = (gain > .004 ? "+" : gain < -.004 ? "-" : "") + money(Math.abs(gain));
    $("demoGain").className = n ? tone : "";
    const last = n ? (now / prices[n - 1] - 1) * 100 : 0;
    $("demoMove").textContent = n ? `${last >= 0 ? "+" : "-"}${Math.abs(last).toFixed(1)}% this week` : "You just bought";
    $("demoMove").className = n ? (last >= 0 ? "up" : "down") : "";
    $("demoNews").textContent = week ? week[0] : "You own 10 shares. Press the button and see what a week does.";
    $("demoWhy").textContent = week?.[2] || "";
    chart.setAttribute("class", "demo-chart " + tone);
    $("demoNext").textContent = n < WEEKS.length ? "Next week" : "Start again";
    move(ms);
  }
  $("demoNext").addEventListener("click", () => {
    const n = prices.length - 1;
    prices = n < WEEKS.length ? [...prices, prices[n] * (1 + WEEKS[n][1])] : [START];
    draw(n < WEEKS.length ? 700 : 500);
  });

  // Drawn at the real size of the box, so the labels are never stretched or shrunk.
  new ResizeObserver(([box]) => {
    const w = Math.round(box.contentRect.width);
    if (!w || w === width && chart.childElementCount) return;
    width = w;
    chart.setAttribute("viewBox", `0 0 ${w} ${H}`);
    paint();
  }).observe(chart.parentElement);
  // The first weeks draw themselves in when the page opens.
  draw(1400);

  // Drawings for the market list, fetched the first time someone opens it.
  document.getElementById("more")?.addEventListener("toggle", () => {
    const script = document.createElement("script");
    script.src = "figures.js";
    document.body.append(script);
  }, { once: true });
})();

// The bottom buttons on phones appear only once the main button has scrolled away.
(() => {
  const main = document.querySelector(".go-first"), bar = document.getElementById("stickyCta");
  if (!main || !bar || !window.IntersectionObserver) return;
  new IntersectionObserver(([e]) => bar.classList.toggle("show", !e.isIntersecting && e.boundingClientRect.top < 0)).observe(main);
})();
