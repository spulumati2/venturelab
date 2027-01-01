// Paste your Cloudflare Worker address between the quotes to turn the AI on.
// Leave it empty and the chat uses the built-in answers.
window.VENTURELAB_AI_URL = "https://venturelab-ai.emailsridama.workers.dev/";
// Paste your feedback form's link between the quotes to show "Send feedback" on every page.
window.VENTURELAB_FEEDBACK_URL = "https://docs.google.com/forms/d/e/1FAIpQLScfMsnj9FjsOOPQ-oxRSmdynCkSwcSLTPjcz5C6HUsmO84eeA/viewform";

// Analytics: cookieless, aggregate page counts, loaded ONLY after the visitor presses Accept.
// Cloudflare Web Analytics is on, but it stays off until a visitor presses Accept on the banner.
// Paste the site token from the Cloudflare dashboard (Web Analytics -> Manage site -> JS snippet) between
// the quotes below. With no token nothing is loaded, so the site keeps working until you paste it.
// Other options: "plausible" (domain), "umami" (host + website). Empty provider means nothing is measured.
window.VENTURELAB_ANALYTICS = { provider: "cloudflare", domain: "venturelab.pages.dev", token: "", host: "", website: "" };
// Shown in every page footer as a real contact route next to the feedback form.
window.VENTURELAB_CONTACT_EMAIL = "emailsridama@gmail.com";
