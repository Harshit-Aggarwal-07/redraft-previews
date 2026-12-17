// BUILD-TIME CONSTANT. MUST be changed to the real studio email on the real domain BEFORE LAUNCH.
// Company inbox we control today; switch to hello@<new domain> once Workspace is live.
const STUDIO_EMAIL = "redraftstudio.hello@gmail.com";

(function () {
  var subject = encodeURIComponent("Free draft request");
  var body = encodeURIComponent("Business name:\nCity:\nWhat you do (one line):\nLink (Instagram, Google Maps or website):\n");
  document.querySelectorAll("[data-email]").forEach(function (a) {
    a.href = "mailto:" + STUDIO_EMAIL + "?subject=" + subject + "&body=" + body;
    a.textContent = "Email " + STUDIO_EMAIL;
  });
  document.querySelectorAll("[data-email-text]").forEach(function (s) {
    s.textContent = "Or write to " + STUDIO_EMAIL + " yourself.";
  });
})();
