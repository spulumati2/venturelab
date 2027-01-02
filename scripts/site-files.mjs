// The list of files and folders that make up the served site.
// deploy.yml copies exactly these into a clean folder before uploading, so the repo's own
// tooling (tests, docs, scripts, the Worker, workflows) never reaches the public site.
// tests/regression.js checks this list covers every file the pages actually load.

export const SITE_FILES = [
  // Pages
  "index.html", "vc.html", "market.html", "stocks.html", "real.html", "whats-real.html",
  "founder.html",
  "basics.html", "paycheck.html", "progress.html", "tools.html", "glossary.html",
  "teach.html", "privacy.html", "terms.html", "thanks.html", "analytics.html",
  "404.html", "500.html",
  // Scripts and styles
  "styles.css", "config.js", "analytics.js", "contact.js", "theme.js", "lang.js",
  "es.js", "es-names.js", "home.js", "account.js", "feedback.js", "tour.js", "share.js",
  "market.js", "stockchart.js", "extras.js", "review.js", "report.js", "daily.js",
  "weekly.js", "weekly.json", "pro.js", "coach.js", "challenge.js", "words.js",
  "class.js", "progress.js", "basics.js", "paycheck.js", "tools.js", "real.js",
  "mentor.js", "app.js", "back.js", "boot.js", "load.js", "switch.js", "lessons.js",
  "data.js", "founder.js", "sw.js", "theme-init.js", "register.js", "home-tour.js", "home-saves.js",
  "sheet.js",
  "glossary.js", "home.css", "home3d.js", "figures.js",
  // Manifests and metadata
  "manifest.webmanifest", "robots.txt", "sitemap.xml", "_headers",
  // Folders
  "assets", "modes",
];
