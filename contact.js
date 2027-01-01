// Real contact details shown in every page footer, plus the thank-you step after the feedback form.
// The address is plain text (no mailto: to avoid scraping) and is read from config.js when set:
//   window.VENTURELAB_CONTACT_EMAIL = "you@example.com"
(function () {
  function add() {
    var main = document.querySelector("main");
    if (!main || document.getElementById("contactLine")) return;
    var email = window.VENTURELAB_CONTACT_EMAIL || "";
    var p = document.createElement("p");
    p.id = "contactLine";
    p.className = "contact-line";
    var form = window.VENTURELAB_FEEDBACK_URL || "";
    p.innerHTML = "Questions or a problem with the site? " +
      (form ? '<a href="' + form + '" target="_blank" rel="noopener noreferrer">Send a message</a>' : "") +
      (email ? (form ? " or email <b>" + email.replace(/</g, "&lt;") + "</b>" : "Email <b>" + email.replace(/</g, "&lt;") + "</b>") : "") +
      (main.querySelector('footer a[href="terms.html"]') ? "" : ' &middot; <a href="terms.html">Terms</a>');
    main.appendChild(p);
  }
  if (document.readyState === "loading") addEventListener("DOMContentLoaded", add);
  else add();
})();
