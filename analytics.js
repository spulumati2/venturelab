// Page analytics for VentureLab. Cookieless, aggregate only, and loaded ONLY after the visitor presses Accept
// on the cookie banner. Pressing "Essential only" (or ignoring the banner) loads nothing at all.
// Configure a provider in config.js: window.VENTURELAB_ANALYTICS = { provider: "plausible", domain: "venturelab.pages.dev" }
// Supported: "plausible" (script from plausible.io), "cloudflare" (Cloudflare Web Analytics beacon, token required),
// "umami" (script from your own host, website id required). Empty/unset means analytics stays off.
(function () {
  var cfg = window.VENTURELAB_ANALYTICS || {};
  var KEY = "venturelab-analytics-consent";
  var choice = null;
  try { choice = localStorage.getItem(KEY); } catch (e) {}

  function load() {
    if (window.__venturelabAnalyticsLoaded) return;
    window.__venturelabAnalyticsLoaded = true;
    var s = document.createElement("script");
    s.defer = true;
    if (cfg.provider === "cloudflare") s.type = "module";
    if (cfg.provider === "plausible") {
      s.src = "https://plausible.io/js/script.js";
      s.dataset.domain = cfg.domain || location.hostname;
    } else if (cfg.provider === "cloudflare") {
      if (!cfg.token) return;
      s.src = "https://static.cloudflareinsights.com/beacon.min.js";
      s.dataset.cfBeacon = JSON.stringify({ token: cfg.token });
    } else if (cfg.provider === "umami") {
      if (!cfg.website || !cfg.host) return;
      s.src = cfg.host.replace(/\/$/, "") + "/script.js";
      s.dataset.websiteId = cfg.website;
    } else {
      return; // no provider configured: nothing is measured
    }
    document.head.appendChild(s);
  }

  function remember(value) {
    try { localStorage.setItem(KEY, value); } catch (e) {}
    choice = value;
    if (value === "yes") load();
  }

  function banner() {
    // Nothing to ask about until a page counter is set up in config.js.
    if (!cfg.provider || choice || document.getElementById("cookieBanner")) return;
    var bar = document.createElement("div");
    bar.id = "cookieBanner";
    bar.className = "cookie-banner";
    bar.setAttribute("role", "region");
    bar.setAttribute("aria-label", "Cookie choice");
    bar.innerHTML = '<p>VentureLab uses no advertising cookies. May we count pages visited, without cookies, to see what is useful?</p>' +
      '<p class="cookie-actions"><button type="button" class="primary" data-consent="yes">Accept</button> ' +
      '<button type="button" class="secondary" data-consent="no">Essential only</button> ' +
      '<a href="privacy.html">Privacy</a></p>';
    bar.addEventListener("click", function (e) {
      var b = e.target.closest("[data-consent]");
      if (!b) return;
      remember(b.getAttribute("data-consent"));
      bar.remove();
    });
    document.body.appendChild(bar);
  }

  if (choice === "yes") load();
  else if (!choice) {
    if (document.readyState === "loading") addEventListener("DOMContentLoaded", banner);
    else banner();
  }
})();
