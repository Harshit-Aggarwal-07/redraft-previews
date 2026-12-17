// Demo only: fake contact details (Ofcom reserves 07700 900xxx for drama use; example.com is reserved for examples).
const TRADE_PHONE_SMS = "+447700900123";
const TRADE_EMAIL = "quotes@example.com";
const TRADE_NAME = "Kestrel Plumbing and Electrical";

var PLUMB = ["Leak or dripping pipe", "Boiler or heating problem", "Tap, toilet or shower repair", "New bathroom or kitchen plumbing"];
var ELEC = ["Socket or light not working", "Fuse board (consumer unit) check or upgrade", "Electric car charger", "Safety test or rewire"];
var $ = function (id) { return document.getElementById(id); };

function addChecks(box, items) {
  items.forEach(function (t) {
    var l = document.createElement("label"); l.className = "chk";
    var c = document.createElement("input"); c.type = "checkbox"; c.value = t;
    var s = document.createElement("span"); s.textContent = t;
    l.appendChild(c); l.appendChild(s); box.appendChild(l);
    c.addEventListener("change", build);
  });
}
addChecks($("listP"), PLUMB);
addChecks($("listE"), ELEC);

// UK outward code: 1-2 letters, a digit, then a digit or letter. Full postcode adds a digit and two letters.
var OUT_RE = /^([A-Z]{1,2}[0-9][0-9A-Z]?)(?:[0-9][A-Z]{2})?$/;
function outward(raw) {
  var m = OUT_RE.exec(raw.toUpperCase().replace(/\s+/g, ""));
  if (!m) return null;
  return m[1];
}
function covered(o) {
  var m = /^(LS|WF)([0-9]{1,2})$/.exec(o);
  if (!m) return false;
  var n = parseInt(m[2], 10);
  return m[1] === "LS" ? (n >= 1 && n <= 19) : (n >= 1 && n <= 4);
}
$("areaForm").addEventListener("submit", function (e) {
  e.preventDefault();
  var out = $("pcOut"), o = outward($("pc").value.trim());
  if (!o) { out.className = "out bad"; out.textContent = "That does not look like a UK postcode. Try something like LS12 4AB."; return; }
  if (covered(o)) { out.className = "out ok"; out.textContent = o + " is in our area. Ask for a quote below."; }
  else { out.className = "out no"; out.textContent = o + " is outside our usual area. Send a request anyway and we will tell you if we can come."; }
});

function selected() {
  return Array.prototype.map.call(document.querySelectorAll("#q input[type=checkbox]:checked"), function (c) { return c.value; });
}
function build() {
  var jobs = selected();
  var lines = ["Hello " + TRADE_NAME + ",", "", "I would like a quote for:"];
  if (jobs.length) jobs.forEach(function (j) { lines.push("- " + j); });
  else lines.push("- (please tick at least one job above)");
  lines.push("", "Home type: " + $("prop").value, "How soon: " + $("when").value);
  var pc = $("qpc").value.trim().toUpperCase().slice(0, 9);
  if (pc) lines.push("Postcode: " + pc);
  var more = $("more").value.trim();
  if (more) lines.push("Details: " + more);
  var nm = $("nm").value.trim();
  lines.push("", "Thanks," + (nm ? " " + nm : ""));
  var text = lines.join("\n");
  $("msg").value = text;
  var ok = jobs.length > 0;
  $("warn").textContent = ok ? "" : "Tick at least one job so the message makes sense.";
  var subj = "Quote request" + (pc ? " - " + pc : "");
  $("mail").href = "mailto:" + TRADE_EMAIL + "?subject=" + encodeURIComponent(subj) + "&body=" + encodeURIComponent(text);
  $("sms").href = "sms:" + TRADE_PHONE_SMS + "?body=" + encodeURIComponent(text);
}
["prop", "when", "nm", "qpc", "more"].forEach(function (id) { $(id).addEventListener("input", build); });
$("q").addEventListener("submit", function (e) { e.preventDefault(); });
$("copy").addEventListener("click", function () {
  var b = $("copy");
  function done(t) { b.textContent = t; setTimeout(function () { b.textContent = "Copy"; }, 2000); }
  try {
    navigator.clipboard.writeText($("msg").value).then(function () { done("Copied"); }, function () { $("msg").select(); done("Select and copy"); });
  } catch (e) { $("msg").select(); done("Select and copy"); }
});
build();
