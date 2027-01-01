// Paste your Cloudflare Worker address between the quotes to turn the AI on.
// Leave it empty and the chat uses the built-in answers.
window.VENTURELAB_AI_URL = "https://venturelab-ai.emailsridama.workers.dev/";
// Paste your feedback form's link between the quotes to show "Send feedback" on every page.
window.VENTURELAB_FEEDBACK_URL = "https://docs.google.com/forms/d/e/1FAIpQLScfMsnj9FjsOOPQ-oxRSmdynCkSwcSLTPjcz5C6HUsmO84eeA/viewform";

// Analytics: cookieless, aggregate page counts, loaded ONLY after the visitor presses Accept.
// Empty provider means this script loads nothing. Cloudflare Web Analytics is turned on in the dashboard
// instead: Workers & Pages -> venturelab -> Metrics -> Enable. Cloudflare injects its own beacon, so the
// site does not load one here and there is no double count.
// To use this script instead, set provider to "cloudflare" (with the site token from Web Analytics ->
// Manage site -> JS snippet), "plausible" (with domain) or "umami" (with host and website).
window.VENTURELAB_ANALYTICS = { provider: "", domain: "venturelab.pages.dev", token: "", host: "", website: "" };
// Shown in every page footer as a real contact route next to the feedback form.
window.VENTURELAB_CONTACT_EMAIL = "emailsridama@gmail.com";

// Tells the Worker when something breaks in a player's browser: the error and the page, nothing else.
(() => {
  const url = window.VENTURELAB_AI_URL;
  if (!url || location.protocol !== "https:") return;
  let sent = 0;
  const tell = (message, where) => {
    if (!message || sent++ >= 3) return;
    fetch(new URL("error", url), { method: "POST", keepalive: true, headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: String(message).slice(0, 200), where, page: location.pathname }) }).catch(() => {});
  };
  addEventListener("error", e => tell(e.message, `${(e.filename || "").split("/").pop()}:${e.lineno || 0}`));
  addEventListener("unhandledrejection", e => tell(e.reason?.message || e.reason, "promise"));
})();
