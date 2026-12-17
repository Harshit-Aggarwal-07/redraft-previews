// Demo only: this number is deliberately fake. A real build uses the clinic's own WhatsApp number.
const CLINIC_WHATSAPP = "910000000000";
const CLINIC_NAME = "Neem Court Dental and Physio Clinic";

var PROBLEMS = [
  {id: "tooth", label: "Tooth pain", hint: "ache, sensitivity", visit: "Dental check-up",
   text: "A dentist looks at the tooth first. Do not wait if you have swelling or fever with the pain."},
  {id: "gums", label: "Bleeding gums", hint: "or bad breath", visit: "Dental check-up and cleaning",
   text: "Usually a check-up and a scaling. The dentist tells you after looking."},
  {id: "smile", label: "Crooked teeth", hint: "braces or aligners", visit: "Braces consultation",
   text: "A first talk about options and how long it could take. No work is done on the first visit."},
  {id: "back", label: "Back or neck pain", hint: "sitting, lifting, sleep", visit: "Physiotherapy assessment",
   text: "The physio checks how you move and then plans exercises. Bring any scan reports you have."},
  {id: "knee", label: "Knee or shoulder pain", hint: "after a fall or sport", visit: "Physiotherapy assessment",
   text: "The physio checks the joint and tells you if you need a scan or a doctor first."},
  {id: "rehab", label: "Recovering after surgery", hint: "or a fracture", visit: "Rehab session",
   text: "Bring your surgeon's notes. The physio plans a safe, step-by-step recovery with you."}
];
var DAYS = ["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
var SLOTS = ["Morning (9:30 am to 1:30 pm)","Evening (5:00 pm to 8:00 pm)"];

var chosen = null;
var $ = function (id) { return document.getElementById(id); };

function fill(sel, items) {
  items.forEach(function (t) {
    var o = document.createElement("option");
    o.value = t; o.textContent = t; sel.appendChild(o);
  });
}
fill($("day"), DAYS);
fill($("slot"), SLOTS);

PROBLEMS.forEach(function (p) {
  var w = document.createElement("label");
  w.className = "opt";
  var i = document.createElement("input");
  i.type = "radio"; i.name = "problem"; i.value = p.id;
  var s = document.createElement("span");
  s.textContent = p.label;
  var sm = document.createElement("small");
  sm.textContent = p.hint;
  s.appendChild(sm);
  w.appendChild(i); w.appendChild(s);
  i.addEventListener("change", function () { chosen = p; update(); });
  $("problems").appendChild(w);
});

function message() {
  var name = $("name").value.trim().slice(0, 60);
  return "Hello " + CLINIC_NAME + ". " + (name ? "My name is " + name + ". " : "") +
    "I would like to book a visit: " + chosen.visit + " (problem: " + chosen.label.toLowerCase() + "). " +
    "Preferred day: " + $("day").value + ", " + $("slot").value.split(" (")[0].toLowerCase() + ". Please confirm if this works.";
}

function update() {
  var a = $("wa");
  if (!chosen) return;
  $("result").hidden = false;
  $("rTitle").textContent = "Suggested: " + chosen.visit;
  $("rText").textContent = chosen.text;
  a.removeAttribute("aria-disabled");
  a.textContent = "Open WhatsApp with my message";
  a.href = "https://wa.me/" + CLINIC_WHATSAPP + "?text=" + encodeURIComponent(message());
  a.target = "_blank"; a.rel = "noopener noreferrer";
}
["day", "slot", "name"].forEach(function (id) { $(id).addEventListener("input", update); });
$("f").addEventListener("submit", function (e) { e.preventDefault(); });
