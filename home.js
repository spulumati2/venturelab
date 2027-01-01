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
  const START = 88, SHARES = 10, W = 360, H = 120;
  const money = v => "$" + v.toFixed(2);
  let prices = [START];
  const low = START * .9, high = START * 1.14, all = PAST.length + WEEKS.length;
  const x = i => 6 + i * (W - 12) / all, y = v => 6 + (high - v) / (high - low) * (H - 12);
  function draw() {
    const n = prices.length - 1, now = prices[n], gain = (now - START) * SHARES, week = WEEKS[n - 1];
    const tone = gain < -.004 ? "down" : "up";
    $("demoPrice").textContent = money(now);
    $("demoHeld").textContent = money(now * SHARES);
    $("demoGain").textContent = (gain > .004 ? "+" : gain < -.004 ? "-" : "") + money(Math.abs(gain));
    $("demoGain").className = n ? tone : "";
    $("demoNews").textContent = week ? week[0] : "You own 10 shares. Press the button and see what a week does.";
    $("demoWhy").textContent = week?.[2] || "";
    $("demoLine").setAttribute("points", [...PAST, ...prices].map((v, i) => `${x(i).toFixed(1)},${y(v).toFixed(1)}`).join(" "));
    $("demoDot").setAttribute("cx", x(PAST.length + n)); $("demoDot").setAttribute("cy", y(now));
    $("demoChart").setAttribute("class", "demo-chart " + tone);
    $("demoBase").setAttribute("y1", y(START)); $("demoBase").setAttribute("y2", y(START));
    $("demoNext").textContent = n < WEEKS.length ? "Next week" : "Start again";
    dispatchEvent(new Event("demo"));
  }
  $("demoNext").addEventListener("click", () => {
    const n = prices.length - 1;
    prices = n < WEEKS.length ? [...prices, prices[n] * (1 + WEEKS[n][1])] : [START];
    draw();
  });
  draw();

  // What the 3D picture reads.
  window.VentureDemo = { past: PAST, weeks: WEEKS.length, start: START, prices: () => prices };
  // The 3D picture is extra. The flat chart stays if the device cannot draw it or asks to save data.
  addEventListener("load", () => {
    const can = document.createElement("canvas").getContext("webgl2");
    if (!can || navigator.connection?.saveData) return;
    const script = document.createElement("script");
    script.src = "home3d.js";
    document.body.append(script);
  });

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
