// Demo only: this number is deliberately fake. A real build uses the centre's own WhatsApp number.
const CENTRE_WHATSAPP = "910000000000";
const CENTRE_NAME = "Lakshya Batch Lab";

// Sample batches. Fees and timings are made up for the demo.
var BATCHES = [
  {id: "J11E", exam: "JEE",  cls: "Class 11", shift: "Evening", days: "Mon, Wed, Fri", time: "5:00 pm to 8:00 pm", fee: 60000},
  {id: "J11W", exam: "JEE",  cls: "Class 11", shift: "Morning", days: "Sat, Sun",      time: "9:00 am to 1:00 pm", fee: 60000},
  {id: "J12E", exam: "JEE",  cls: "Class 12", shift: "Evening", days: "Tue, Thu, Sat", time: "5:00 pm to 8:00 pm", fee: 65000},
  {id: "J12W", exam: "JEE",  cls: "Class 12", shift: "Morning", days: "Sat, Sun",      time: "9:00 am to 1:00 pm", fee: 65000},
  {id: "JDM",  exam: "JEE",  cls: "Dropper",  shift: "Morning", days: "Mon to Sat",    time: "8:00 am to 1:00 pm", fee: 85000},
  {id: "N11E", exam: "NEET", cls: "Class 11", shift: "Evening", days: "Tue, Thu, Sat", time: "5:00 pm to 8:00 pm", fee: 60000},
  {id: "N11W", exam: "NEET", cls: "Class 11", shift: "Morning", days: "Sat, Sun",      time: "9:00 am to 1:00 pm", fee: 60000},
  {id: "N12E", exam: "NEET", cls: "Class 12", shift: "Evening", days: "Mon, Wed, Fri", time: "5:00 pm to 8:00 pm", fee: 65000},
  {id: "NDM",  exam: "NEET", cls: "Dropper",  shift: "Morning", days: "Mon to Sat",    time: "8:00 am to 1:00 pm", fee: 85000}
];
var $ = function (id) { return document.getElementById(id); };
var state = {exam: "", cls: "", shift: ""};
var GROUPS = {fExam: ["exam", ["JEE", "NEET"]], fCls: ["cls", ["Class 11", "Class 12", "Dropper"]], fShift: ["shift", ["Morning", "Evening"]]};

function rupees(n) { return "\u20B9" + n.toLocaleString("en-IN"); }
function name(b) { return b.exam + " " + b.cls + ", " + b.shift.toLowerCase(); }

Object.keys(GROUPS).forEach(function (gid) {
  var key = GROUPS[gid][0], vals = ["Any"].concat(GROUPS[gid][1]);
  vals.forEach(function (v, i) {
    var l = document.createElement("label");
    var r = document.createElement("input");
    r.type = "radio"; r.name = gid; r.value = i === 0 ? "" : v; r.checked = i === 0;
    var s = document.createElement("span"); s.textContent = v;
    l.appendChild(r); l.appendChild(s);
    r.addEventListener("change", function () { state[key] = r.value; render(); });
    $(gid).appendChild(l);
  });
});

function cell(tag, text, label) {
  var c = document.createElement(tag); c.textContent = text;
  if (label) c.setAttribute("data-l", label);
  return c;
}

function render() {
  var body = $("batches").tBodies[0];
  body.textContent = "";
  var list = BATCHES.filter(function (b) {
    return (!state.exam || b.exam === state.exam) && (!state.cls || b.cls === state.cls) && (!state.shift || b.shift === state.shift);
  });
  list.forEach(function (b) {
    var tr = document.createElement("tr");
    tr.appendChild(cell("th", name(b)));
    tr.appendChild(cell("td", b.days, "Days"));
    tr.appendChild(cell("td", b.time, "Time"));
    tr.appendChild(cell("td", rupees(b.fee), "Fee per year"));
    var td = document.createElement("td");
    var btn = document.createElement("button");
    btn.type = "button"; btn.className = "pick"; btn.textContent = "Ask for demo class";
    btn.setAttribute("aria-label", "Ask for a demo class: " + name(b));
    btn.addEventListener("click", function () {
      $("batch").value = b.id; link();
      $("demo-class").scrollIntoView();
      $("who").focus();
    });
    td.appendChild(btn); tr.appendChild(td);
    body.appendChild(tr);
  });
  $("count").textContent = list.length + (list.length === 1 ? " batch" : " batches") + " found";
  $("none").hidden = list.length > 0;
  $("batches").hidden = list.length === 0;
}

BATCHES.forEach(function (b) {
  var o = document.createElement("option");
  o.value = b.id; o.textContent = name(b) + " (" + b.days + ", " + b.time + ")";
  $("batch").appendChild(o);
});

function link() {
  var b = BATCHES.filter(function (x) { return x.id === $("batch").value; })[0];
  var who = $("who").value.trim().slice(0, 60);
  var ph = $("who2").value.replace(/[^0-9+ ]/g, "").slice(0, 20).trim();
  var msg = "Hello " + CENTRE_NAME + ". " + (who ? "Student name: " + who + ". " : "") +
    "I would like a free demo class for the " + name(b) + " batch (" + b.days + ", " + b.time + ")." +
    (ph ? " You can call me on " + ph + "." : "") + " Please tell me the next demo date.";
  $("wa").href = "https://wa.me/" + CENTRE_WHATSAPP + "?text=" + encodeURIComponent(msg);
}
["batch", "who", "who2"].forEach(function (id) { $(id).addEventListener("input", link); });
$("f").addEventListener("submit", function (e) { e.preventDefault(); });
render(); link();
