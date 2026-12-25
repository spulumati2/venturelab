// Real market data. Charts come from TradingView widgets (display only, keep their attribution).
// Exchange rates are European Central Bank reference rates, served by frankfurter.dev.
(() => {
const $ = id => document.getElementById(id);
const dark = () => document.documentElement.dataset.theme ? document.documentElement.dataset.theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;

function widget(box, name, settings, label) {
  box.innerHTML = `<div class="tradingview-widget-container"><div class="tradingview-widget-container__widget"></div><div class="tradingview-widget-copyright"><a href="https://www.tradingview.com/" rel="noopener nofollow" target="_blank">${label} by TradingView</a></div></div>`;
  const script = document.createElement("script");
  script.src = `https://s3.tradingview.com/external-embedding/embed-widget-${name}.js`;
  script.async = true;
  script.textContent = JSON.stringify(settings);
  script.onerror = () => box.innerHTML = '<p class="empty">The chart could not load. Check your connection or ad blocker, then refresh.</p>';
  box.firstChild.appendChild(script);
}

const group = (title, rows) => ({ title, symbols: rows.map(([s, d]) => ({ s, d })) });
function drawWidgets() {
  const colorTheme = dark() ? "dark" : "light";
  widget($("overviewBox"), "market-overview", { colorTheme, locale: "en", width: "100%", height: "100%", isTransparent: true, showChart: true, dateRange: "12M", showSymbolLogo: true, tabs: [
    group("Stocks", [["NASDAQ:AAPL", "Apple"], ["NASDAQ:MSFT", "Microsoft"], ["NASDAQ:NVDA", "Nvidia"], ["NASDAQ:AMZN", "Amazon"], ["NYSE:JPM", "JPMorgan"], ["NYSE:KO", "Coca-Cola"]]),
    group("Funds", [["AMEX:SPY", "S&P 500 fund"], ["NASDAQ:QQQ", "Nasdaq 100 fund"], ["AMEX:VTI", "US total market fund"]]),
    group("Bonds", [["NASDAQ:TLT", "Long US government bond fund"], ["NASDAQ:SHY", "Short US government bond fund"], ["NASDAQ:BND", "Total bond fund"]]),
    group("Crypto", [["BITSTAMP:BTCUSD", "Bitcoin"], ["BITSTAMP:ETHUSD", "Ethereum"]]),
    group("Currencies", [["FX:EURUSD", "Euro"], ["FX:GBPUSD", "British pound"], ["FX:USDJPY", "Japanese yen"]]),
    group("Commodities", [["OANDA:XAUUSD", "Gold"], ["OANDA:XAGUSD", "Silver"], ["AMEX:USO", "Oil fund"]])
  ] }, "Market data");
  widget($("chartBox"), "advanced-chart", { autosize: true, symbol: "AMEX:SPY", interval: "D", theme: colorTheme, locale: "en", style: "2", allow_symbol_change: true, hide_side_toolbar: true }, "Chart");
}

const CURRENCIES = { EUR: "Euro", GBP: "British pound", JPY: "Japanese yen", CNY: "Chinese yuan", INR: "Indian rupee", CAD: "Canadian dollar", MXN: "Mexican peso", CHF: "Swiss franc" };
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
    $("ratesDate").textContent = "Exchange rates could not load right now. Refresh to try again.";
  }
}

drawWidgets(); drawRates();
new MutationObserver(drawWidgets).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
})();
