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
  const START = 88, SHARES = 10, H = 240, LEFT = 6, RIGHT = 46, TOP = 22, FOOT = 26, DAYS = 5;
  const money = v => "$" + v.toFixed(2);
  const all = PAST.length + WEEKS.length;
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const chart = $("demoChart"), play = $("demoPlay");
  let prices = [START], width = 360, frame = 0, timer = 0, playing = false, ping = 1, hover = null;
  // What is on screen right now; each move starts from here, so a quick second press never jumps.
  let shown = { count: 0, low: 80, high: 100 };

  const weekly = () => [...PAST, ...prices];
  // A real price wanders during the week. The wiggle is fixed (same every visit) and is zero on the
  // last day, so every week still closes on its exact price.
  function daily() {
    const w = weekly(), out = [w[0]];
    for (let i = 1; i < w.length; i++) for (let d = 1; d <= DAYS; d++) {
      const t = d / DAYS, seed = Math.sin(i * 12.9898 + d * 78.233) * 43758.5453, jitter = seed - Math.floor(seed) - .5;
      out.push(w[i - 1] + (w[i] - w[i - 1]) * t + (d < DAYS ? jitter * 1.9 : 0));
    }
    return out;
  }
  // Round prices for the side of the chart, with a little room above and below the line.
  function range() {
    const v = daily(), low = Math.min(...v), high = Math.max(...v), pad = (high - low) * .1 + 1;
    return { low: Math.floor((low - pad) / 5) * 5, high: Math.ceil((high + pad) / 5) * 5 };
  }
  const x = i => LEFT + i * (width - LEFT - RIGHT) / all;
  const y = p => TOP + (shown.high - p) / (shown.high - shown.low) * (H - TOP - FOOT);

  function paint() {
    const v = daily(), { count, low, high } = shown;
    const at = count * DAYS, whole = Math.floor(at), part = at - whole;
    const pts = v.slice(0, whole + 1).map((p, i) => [x(i / DAYS), y(p)]);
    let price = v[Math.min(whole, v.length - 1)];
    if (part && whole + 1 < v.length) { price += (v[whole + 1] - price) * part; pts.push([x(count), y(price)]); }
    const line = pts.map(p => p.map(n => n.toFixed(1)).join(",")).join(" "), [ex, ey] = pts.at(-1);
    const step = high - low > 30 ? 10 : 5;
    let grid = "";
    for (let p = low + step; p <= high; p += step) grid += `<line class="grid" x1="${LEFT}" x2="${width - RIGHT}" y1="${y(p)}" y2="${y(p)}"/><text x="${width - RIGHT + 8}" y="${y(p) + 4}">$${p}</text>`;
    // One dot per week of news since you bought: green if that week went up, red if down.
    const w = weekly();
    const news = prices.slice(1).map((p, i) => {
      const week = PAST.length + i + 1;
      return week <= count ? `<circle class="news ${p >= w[week - 1] ? "up" : "down"}" cx="${x(week)}" cy="${y(p)}" r="4"/>` : "";
    }).join("");
    let scrub = "";
    if (hover !== null) {
      const i = Math.max(0, Math.min(Math.round(hover * DAYS), Math.floor(at))), hx = x(i / DAYS);
      scrub = `<line class="cross" x1="${hx}" x2="${hx}" y1="${TOP - 6}" y2="${H - FOOT}"/><circle class="pick" cx="${hx}" cy="${y(v[i])}" r="4.5"/>
        <text class="tip" x="${Math.max(30, Math.min(width - RIGHT - 30, hx))}" y="${TOP - 10}" text-anchor="middle">${money(v[i])}</text>`;
    }
    const bx = x(PAST.length);
    chart.innerHTML = `${grid}
      <line class="bought" x1="${LEFT}" x2="${width - RIGHT}" y1="${y(START)}" y2="${y(START)}"/>
      <polygon points="${LEFT},${H - FOOT} ${line} ${ex.toFixed(1)},${H - FOOT}"/>
      <polyline points="${line}"/>
      ${count >= PAST.length ? `<circle class="buy" cx="${bx}" cy="${y(START)}" r="4"/>` : ""}
      ${news}
      ${ping < 1 ? `<circle class="ping" cx="${ex}" cy="${ey}" r="${6 + ping * 16}" opacity="${(1 - ping) * .8}"/>` : ""}
      <circle class="now" cx="${ex}" cy="${ey}" r="5.5"/>
      ${scrub}
      <text x="${LEFT}" y="${H - 6}">6 weeks ago</text><text x="${bx}" y="${H - 6}" text-anchor="middle">You bought</text>
      <text x="${width - RIGHT}" y="${H - 6}" text-anchor="end">6 weeks on</text>`;
    // The numbers count along with the line once the buying week has been reached.
    const live = count >= PAST.length ? price : START, gain = (live - START) * SHARES;
    $("demoPrice").textContent = money(live);
    $("demoHeld").textContent = money(live * SHARES);
    $("demoGain").textContent = (gain > .004 ? "+" : gain < -.004 ? "-" : "") + money(Math.abs(gain));
    $("demoGain").className = gain > .004 ? "up" : gain < -.004 ? "down" : "";
    chart.setAttribute("class", "demo-chart " + (gain < -.004 ? "down" : "up"));
  }

  function move(ms, done) {
    cancelAnimationFrame(frame);
    const from = { ...shown }, to = { count: weekly().length - 1, ...range() };
    ping = 1;
    if (still.matches || !ms) { shown = to; paint(); done?.(); return; }
    const start = performance.now(), ring = 450;
    const tick = now => {
      const ran = Math.max(0, now - start), t = Math.min(1, ran / ms);
      const e = t < .5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2, scale = 1 - (1 - t) ** 3;
      shown = t === 1 ? to : { count: from.count + (to.count - from.count) * e, low: from.low + (to.low - from.low) * scale, high: from.high + (to.high - from.high) * scale };
      // A single ring where the price lands, then the picture holds still.
      ping = t < 1 ? 1 : Math.min(1, (ran - ms) / ring);
      paint();
      if (ran < ms + ring) frame = requestAnimationFrame(tick);
      else done?.();
    };
    frame = requestAnimationFrame(tick);
  }

  function draw(ms, done) {
    const n = prices.length - 1, week = WEEKS[n - 1];
    const last = n ? (prices[n] / prices[n - 1] - 1) * 100 : 0;
    $("demoMove").textContent = n ? `${last >= 0 ? "+" : "-"}${Math.abs(last).toFixed(1)}% this week` : "You just bought";
    $("demoMove").className = n ? (last >= 0 ? "up" : "down") : "";
    $("demoNews").textContent = week ? week[0] : "You own 10 shares. Press the button and see what a week does.";
    $("demoWhy").textContent = week?.[2] || "";
    $("demoNext").textContent = n < WEEKS.length ? "Next week" : "Start again";
    move(ms, done);
  }
  function advance(done) {
    const n = prices.length - 1;
    prices = n < WEEKS.length ? [...prices, prices[n] * (1 + WEEKS[n][1])] : [START];
    draw(n < WEEKS.length ? 900 : 500, done);
  }
  function stop() {
    playing = false;
    clearTimeout(timer);
    play.textContent = "Play all weeks";
  }
  // Runs the rest of the story, with a pause after each week to read the news.
  function run() {
    advance(() => {
      if (!playing) return;
      if (prices.length > WEEKS.length) return stop();
      timer = setTimeout(run, 1100);
    });
  }
  $("demoNext").addEventListener("click", () => { stop(); advance(); });
  play.addEventListener("click", () => {
    if (playing) return stop();
    if (prices.length > WEEKS.length) { prices = [START]; draw(0); }
    playing = true;
    play.textContent = "Pause";
    run();
  });

  // Slide a finger or the mouse along the line to read any day's price.
  const read = e => {
    const box = chart.getBoundingClientRect();
    hover = Math.max(0, (e.clientX - box.left - LEFT) / (width - LEFT - RIGHT) * all);
    paint();
  };
  chart.addEventListener("pointermove", read);
  chart.addEventListener("pointerdown", read);
  for (const type of ["pointerleave", "pointercancel"]) chart.addEventListener(type, () => { hover = null; paint(); });

  // Drawn at the real size of the box, so the labels are never stretched or shrunk.
  new ResizeObserver(([box]) => {
    const w = Math.round(box.contentRect.width);
    if (!w || w === width && chart.childElementCount) return;
    width = w;
    chart.setAttribute("viewBox", `0 0 ${w} ${H}`);
    paint();
  }).observe(chart.parentElement);
  // The first weeks draw themselves in when the page opens.
  draw(1600);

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
