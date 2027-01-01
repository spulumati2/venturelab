# Opens every page in a real browser. Run with: python tests/pages.py (needs Playwright).
import datetime, functools, threading, http.server, pathlib, sys
from playwright.sync_api import sync_playwright

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass

root = pathlib.Path(__file__).resolve().parent.parent
# A browser that closes mid-download is normal. Printing it from a server thread can crash Python on exit.
class Server(http.server.ThreadingHTTPServer):
    def handle_error(self, *a): pass

server = Server(("127.0.0.1", 0), functools.partial(Quiet, directory=str(root)))
threading.Thread(target=server.serve_forever, daemon=True).start()
base = f"http://127.0.0.1:{server.server_port}/"
MARKETS = ["stocks", "bonds", "crypto", "fx", "property", "derivatives"]
PAGES = ["", "basics.html", "paycheck.html", "vc.html", "progress.html", "tools.html", "teach.html", "glossary.html", "privacy.html", "terms.html", "real.html", "whats-real.html"] + [f"market.html?m={m}" for m in MARKETS]
NO_TOURS = "['home','vc',...%s].forEach(k=>localStorage.setItem('venturelab-tour-'+k,'1'))" % MARKETS
# The cookie banner sits over the bottom of the screen on a phone. Decline it once per context so it
# cannot cover the tab bar the tests click.
NO_BANNER = ";localStorage.setItem('venturelab-analytics-consent','no')"
problems = []

with sync_playwright() as p:
    browser = p.chromium.launch()
    def context(lang="en", width=390):
        c = browser.new_context(viewport={"width": width, "height": 844}, service_workers="block")
        c.add_init_script(NO_TOURS + NO_BANNER + f";localStorage.setItem('venturelab-lang','{lang}')")
        c.route("**/*workers.dev/**", lambda r: r.abort())
        c.route("**/api.frankfurter.dev/**", lambda r: r.abort())
        return c
    for lang, width in [("en", 390), ("es", 320), ("en", 1280)]:
        c = context(lang, width)
        for url in PAGES:
            page = c.new_page()
            page.on("pageerror", lambda e, u=url: problems.append(f"{lang} {width} {u}: {e}"))
            page.goto(base + url)
            page.wait_for_timeout(400)
            if url.startswith("market"):
                page.click("#weekBtn")
            wide = page.evaluate("document.documentElement.scrollWidth")
            if wide > width:
                problems.append(f"{lang} {width} {url}: scrolls sideways ({wide}px)")
            page.close()
        c.close()

    # Two students with the same class code must see the same prices.
    def play(code, market):
        c = context()
        page = c.new_page()
        page.goto(f"{base}market.html?m={market}&class={code}")
        page.wait_for_timeout(300)
        for _ in range(12):
            page.click("#weekBtn")
        history = page.evaluate(f"JSON.stringify(JSON.parse(localStorage.getItem('venturelab-class-{code}-{market}')).history)")
        score = page.inner_text("#challengeResult")
        c.close()
        return history, score
    for market in MARKETS:
        first, again, other = play("ABC123", market), play("ABC123", market), play("XYZ789", market)
        if first != again: problems.append(f"class {market}: same code gave different prices")
        if first[0] == other[0]: problems.append(f"class {market}: different codes gave the same prices")
        if "$" not in first[1]: problems.append(f"class {market}: no score at week 13")

    # Starting over keeps missions, and lesson words can be tapped.
    c = context()
    page = c.new_page()
    page.on("dialog", lambda d: d.accept())
    page.goto(base + "market.html?m=stocks")
    # Today's news saves the game when it arrives, so let that happen before editing the save.
    page.wait_for_function("JSON.parse(localStorage.getItem('venturelab-stocks'))?.weekly >= Clock.today()")
    page.evaluate("const s=JSON.parse(localStorage.getItem('venturelab-stocks'));s.done=['fund'];s.passed=[0];localStorage.setItem('venturelab-stocks',JSON.stringify(s))")
    page.reload()
    page.click("#resetBtn")
    kept = page.evaluate("JSON.parse(localStorage.getItem('venturelab-stocks'))")
    if "fund" not in kept["done"] or kept["passed"] != [0]: problems.append("start over lost missions or quizzes")
    for lang in ["en", "es"]:
        c = context(lang)
        page = c.new_page()
        page.goto(base + "market.html?m=stocks")
        page.click("[data-view=lessons]:visible")
        page.wait_for_timeout(300)
        page.evaluate("document.querySelectorAll('.lesson details').forEach(d=>d.open=true)")
        page.wait_for_timeout(600)
        words = page.locator(".word:visible")
        if not words.count(): problems.append(f"{lang}: no tappable words in lessons")
        else:
            words.first.click()
            if not page.locator(".meaning").first.inner_text().strip(): problems.append(f"{lang}: empty meaning")
        c.close()
    # Orders are dated, a week can be played a day at a time, and every market takes orders on a Saturday.
    def at(day, market):
        c = browser.new_context(viewport={"width": 1280, "height": 844}, service_workers="block", timezone_id="America/New_York")
        c.add_init_script(NO_TOURS + NO_BANNER)
        c.route("**/*workers.dev/**", lambda r: r.abort())
        page = c.new_page()
        page.clock.set_fixed_time(datetime.datetime(2026, 12, day, 18, 0, tzinfo=datetime.timezone.utc))
        page.goto(f"{base}market.html?m={market}")
        return c, page
    saved = "JSON.parse(localStorage.getItem('venturelab-stocks'))"
    c, page = at(18, "stocks")  # a Friday
    page.click('#quotes [data-asset="PXL"]')
    page.click('#tradeForm button[value="buy"]')
    page.click(".nav[data-view=portfolio] >> visible=true")
    if "Dec 18, 2026, 1:00 PM" not in page.inner_text("#trades"): problems.append("order has no date and time")
    for _ in range(4):
        page.click("#dayBtn")
    state = page.evaluate(saved)
    if state["week"] != 1 or state["partial"]["d"] != 4: problems.append("four days should still be week 1")
    page.click("#dayBtn")
    state = page.evaluate(saved)
    if state["week"] != 2 or state["partial"]: problems.append("the fifth day should finish the week")
    c.close()
    for market in MARKETS:
        c, page = at(19, market)  # a Saturday
        page.click("#quotes [data-asset] >> nth=1")
        if page.locator("#tradeForm button >> nth=0").is_disabled():
            problems.append(f"{market}: cannot order on a Saturday")
        c.close()
    # Start over is an icon on phones, so the icon has to have a size.
    c = browser.new_context(viewport={"width": 375, "height": 800})
    page = c.new_page()
    page.goto(base + "market.html?m=stocks")
    if page.locator("#resetBtn .icon").evaluate("e => e.getBoundingClientRect().width") < 12:
        problems.append("the start over button is invisible on phones")
    c.close()
    # Ordering by dollars, fresh news after moving on, and both chart lines starting together.
    c = browser.new_context(viewport={"width": 375, "height": 800}, service_workers="block")
    page = c.new_page()
    page.goto(base + "market.html?m=stocks")
    page.wait_for_selector("#quotes li button")
    skip = page.locator("dialog[open] .ghost")
    if skip.count():
        skip.first.click()
    page.click('#quotes [data-asset="PXL"]')
    page.fill("#usd", "1000")
    if int(page.input_value("#qty")) < 2:
        problems.append("typing dollars should set the number of shares")
    page.click('#tradeForm button[value="buy"]')
    page.click("#weekBtn")
    state = page.evaluate("JSON.parse(localStorage.getItem('venturelab-stocks'))")
    if state["fresh"]:
        problems.append("today's old headline stays after moving on")
    if abs(state["history"]["VLX"][-len(state["worth"])] - state["indexStart"]) > 0.01:
        problems.append("the index line does not start with the account line")
    c.close()
    browser.close()

print("\n".join(problems) or "pass pages")
sys.exit(1 if problems else 0)
