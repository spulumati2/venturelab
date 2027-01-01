import json
# Uses the site the way a student would. Run with: python tests/use.py (needs Playwright).
import functools, http.server, os, threading, time
from playwright.sync_api import sync_playwright

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
DELAY = [0]


class Handler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

    def do_GET(self):
        time.sleep(DELAY[0])
        super().do_GET()


# A browser that closes mid-download is normal. Printing it from a server thread can crash Python on exit.
class Server(http.server.ThreadingHTTPServer):
    def handle_error(self, *a): pass

server = Server(("127.0.0.1", 0), functools.partial(Handler, directory=ROOT))
server.daemon_threads = True
threading.Thread(target=server.serve_forever, daemon=True).start()
BASE = f"http://127.0.0.1:{server.server_port}/"
failed = []


def check(ok, what):
    print(("pass " if ok else "FAIL ") + what)
    if not ok:
        failed.append(what)


with sync_playwright() as p:
    browser = p.chromium.launch()

    def open_page(worker="block"):
        context = browser.new_context(service_workers=worker, viewport={"width": 320, "height": 700})
        context.route("**/*workers.dev/**", lambda route: route.abort())
        context.add_init_script("['stocks','vc','home','bonds','crypto','fx','property','derivatives'].forEach(k => localStorage.setItem('venturelab-tour-' + k, '1'));localStorage.setItem('venturelab-analytics-consent','no')")
        page = context.new_page()
        errors = []
        page.on("pageerror", lambda e: errors.append(str(e)))
        return page, errors

    # Buying and selling.
    page, errors = open_page()
    page.goto(BASE + "market.html?m=stocks&lang=es")
    page.wait_for_selector("#quotes li button")
    tops = page.eval_on_selector_all(".topbar > *", "els => els.map(e => e.getBoundingClientRect().top)")
    bottom = page.eval_on_selector(".topbar > div:first-child", "e => e.getBoundingClientRect().bottom")
    check(tops[1] < bottom, "the header is one row on a small phone in Spanish")
    page.locator("#quotes li button").first.click()
    check(page.locator("#tradeForm [value=sell]").count() == 0, "no Sell button before you own any")
    page.click("#tradeForm [value=buy]")
    check(page.evaluate("document.activeElement.dataset.asset") == "VLX", "focus returns to what you bought")
    page.locator("#quotes li button").first.click()
    page.click("#tradeForm [value=sell]")
    check(page.evaluate("Object.keys(JSON.parse(localStorage.getItem('venturelab-stocks')).holdings).length") == 0, "selling empties the holding")
    check(not errors, f"no errors while trading {errors}")

    # Buying says what it costs and what is left, and news shows what it did.
    page, errors = open_page()
    page.goto(BASE + "market.html?m=bonds&lang=en")
    page.locator("#quotes li button").nth(1).click()
    check("You will have $" in page.inner_text("#tradePreview"), "the cost box says what you will have left")
    check("Coupon rate" in page.inner_text("#dialogContent"), "bonds show the coupon rate")
    page.click("#tradeForm [value=buy]")
    check("left" in page.inner_text("#toast") and "It cost $" in page.inner_text("#toast"), "the popup says the cost and what is left")
    for market in ["stocks", "bonds", "crypto", "fx", "property", "derivatives"]:
        page.goto(BASE + f"market.html?m={market}&lang=en")
        page.wait_for_selector("#freshList .impact b")
        check(page.locator("#freshList .impact b").count() > 0, f"{market}: today's news shows the price change")
    check(not errors, f"no errors {errors}")

    # The extra numbers real trading screens show.
    page, errors = open_page()
    for market, asset, word in [("stocks", "PXL", "Market cap"), ("crypto", "BLOK", "All-time high"), ("fx", "NOK", "Spread in pips"), ("property", "STU", "Value and rent over time"), ("derivatives", "OIL", "Open interest"), ("derivatives", "PXL", "Option chain")]:
        page.goto(BASE + f"market.html?m={market}&lang=en")
        page.click(f'#quotes [data-asset="{asset}"]')
        check(word in page.inner_text("#dialogContent"), f"{market} {asset}: shows {word.lower()}")
    page.locator('.chain [data-opt="cell"]').first.click()
    check(page.locator(".chain button.on").count() == 1, "tapping the chain picks that contract")
    page.goto(BASE + "market.html?m=stocks&lang=en")
    page.click('#quotes [data-asset="PXL"]')
    page.locator(".stats .word").first.click()
    check(page.locator(".stats .meaning").count() == 1, "tapping a number's name explains it")
    page.goto(BASE + "market.html?m=bonds&lang=en")
    page.click(".compare-box summary")
    page.click('[data-sort="yield"]')
    yields = [float(x.strip("%")) for x in page.locator('.compare-box td[data-label="Yield"]').all_inner_texts()]
    check(len(yields) == 6 and yields == sorted(yields, reverse=True), "bonds can be compared and sorted")
    check(not errors, f"no errors in the extra numbers {errors}")

    # A year in a few minutes, with stops on big news and a report at the end.
    page, errors = open_page()
    page.goto(BASE + "market.html?m=stocks&lang=en")
    page.click('#quotes [data-asset="PXL"]'); page.click("#tradeForm [value=buy]")
    page.click("#yearBtn")
    stops = 0
    while page.locator('[data-ff="go"]').count() and stops < 6:
        stops += 1; page.click('[data-ff="go"]')
    check(stops <= 4, f"a year pauses only a few times ({stops})")
    check("Your year in review" in page.inner_text("#dialogContent") and "Habit to work on" in page.inner_text("#dialogContent"), "a year ends with a report")
    check(json.loads(page.evaluate("localStorage.getItem('venturelab-stocks')"))["week"] == 53, "fast forward moves exactly one year")
    page.goto(BASE + "index.html?lang=en")
    check(page.locator(".go-first").is_visible() and not page.locator("#modes").is_visible(), "home leads with stocks and folds the other markets")
    check(not errors, f"no errors in fast forward {errors}")

    # The paycheck game, start to finish.
    page, errors = open_page()
    page.goto(BASE + "paycheck.html?lang=en")
    for _ in range(8):
        page.locator("#game button:not(.word)").first.click()
    check("no card debt" in page.inner_text("#game h2"), "paying the card first clears it")
    check("Best so far" in page.inner_text("#game"), "the best result is kept")
    check(not errors, f"no errors in the paycheck game {errors}")

    # News every day, even when the timer has not run.
    page, errors = open_page()
    page.route("**/weekly.json", lambda route: route.fulfill(json={"week": "2020-01-01", "markets": {}}))
    page.goto(BASE + "market.html?m=stocks")
    page.wait_for_selector("#quotes li button")
    today = page.evaluate("Clock.today()")
    check(page.evaluate("Weekly.get().then(d => d.week)") == today, "an old file is replaced with today's news")
    check(page.evaluate("Weekly.get().then(d => ['stocks','bonds','crypto','fx','property','derivatives'].every(m => d.markets[m].length) && d.startups.length === 1)"), "every market gets news")

    # Weekends move prices too.
    page.evaluate("const s = JSON.parse(localStorage.getItem('venturelab-stocks')); s.lastDay = new Date(Date.parse(Clock.today() + 'T12:00:00Z') - 8 * 864e5).toISOString().slice(0, 10); localStorage.setItem('venturelab-stocks', JSON.stringify(s))")
    days = "(() => { const s = JSON.parse(localStorage.getItem('venturelab-stocks')); return (s.week - 1) * 5 + (s.partial?.d || 0) })()"
    before = page.evaluate(days)
    page.reload()
    page.wait_for_selector("#quotes li button")
    after = page.evaluate(days)
    check(after - before == 8, f"eight days away, weekends included, moves eight days ({after - before})")

    # Very slow Wi-Fi falls back to the saved copy.
    page, errors = open_page("allow")
    page.goto(BASE + "market.html?m=stocks")
    page.evaluate("navigator.serviceWorker.ready.then(() => 1)")
    page.reload()
    page.wait_for_selector("#quotes li button")
    DELAY[0] = 8
    start = time.time()
    page.reload(wait_until="commit")
    page.wait_for_selector("#quotes li button", timeout=60000)
    took = time.time() - start
    DELAY[0] = 0
    check(took < 15, f"slow Wi-Fi uses the saved copy ({took:.0f}s)")

    browser.close()

server.shutdown()
if failed:
    raise SystemExit(f"{len(failed)} failed")
print("pass use")
