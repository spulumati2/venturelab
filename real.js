// Real exchange rates: European Central Bank reference rates, served by frankfurter.dev.
(() => {
const $ = id => document.getElementById(id);

const CURRENCIES = { GBP: "British pound", JPY: "Japanese yen", CNY: "Chinese yuan", INR: "Indian rupee", CAD: "Canadian dollar", MXN: "Mexican peso", CHF: "Swiss franc" };
async function drawRates() {
  try {
    const res = await fetch(`https://api.frankfurter.dev/v1/latest?base=USD&symbols=${Object.keys(CURRENCIES).join(",")}`);
    const data = await res.json();
    if (!res.ok || !data.rates) throw new Error();
    const rows = Object.entries(CURRENCIES).filter(([code]) => Number.isFinite(data.rates[code]));
    $("rates").innerHTML = rows.map(([code, name]) => `<li><span>${name}</span><b>${data.rates[code].toLocaleString("en-US", { maximumFractionDigits: 4 })} ${code}</b></li>`).join("");
    const date = new Date(data.date + "T12:00:00");
    $("ratesDate").textContent = `What 1 US dollar buys, as of ${date.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}.`;
  } catch {
    $("ratesDate").textContent = "Exchange rates could not load right now.";
    $("ratesDate").insertAdjacentHTML("afterend", '<button type="button" class="secondary" id="ratesRetry">Try again</button>');
    $("rates").innerHTML = "";
    $("ratesRetry").addEventListener("click", e => { e.target.remove(); $("ratesDate").textContent = "Loading rates."; drawRates(); });
  }
}

drawRates();
})();
