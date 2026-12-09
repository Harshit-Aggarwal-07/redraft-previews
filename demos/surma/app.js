'use strict';
const $ = id => document.getElementById(id);
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };

// Nayra's settings: on a live site these come from one settings file she can edit.
const LOOKS = {
  none:     { label: 'None, family only', name: 'no look for me', min: 0,   fee: 0 },
  light:    { label: 'Light look', name: 'light look',            min: 60,  fee: 9000 },
  bridal:   { label: 'Bridal HD', name: 'bridal HD',      min: 150, fee: 38000 },
  airbrush: { label: 'Bridal airbrush', name: 'bridal airbrush', min: 165, fee: 48000 }
};
const FAMILY = { min: 45, fee: 4500, max: 8 };
const SPARE = 20, SETUP = 20, EARLY_BEFORE = 5 * 60, EARLY_FEE = 2000, ADVANCE = 0.25;
const FNS = {
  haldi:     { label: 'Haldi',     col: '#d99a00', look: 'none',   time: '10:00', fam: 2, off: -2 },
  mehendi:   { label: 'Mehendi',   col: '#5d7d22', look: 'light',  time: '15:00', fam: 1, off: -2 },
  sangeet:   { label: 'Sangeet',   col: '#b02d6b', look: 'light',  time: '19:00', fam: 2, off: -1 },
  wedding:   { label: 'Wedding',   col: '#a8141e', look: 'bridal', time: '18:30', fam: 4, off: 0 },
  reception: { label: 'Reception', col: '#5a1838', look: 'light',  time: '19:30', fam: 2, off: 1 }
};
const ORDER = Object.keys(FNS);

const pad = n => String(n).padStart(2, '0');
const iso = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const parseISO = s => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); return m ? new Date(+m[1], +m[2] - 1, +m[3]) : null; };
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const today = (() => { const t = new Date(); return new Date(t.getFullYear(), t.getMonth(), t.getDate()); })();
const dayName = d => d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
const rupees = n => '₹' + n.toLocaleString('en-IN');
const toMin = s => { const m = /^(\d{1,2}):(\d{2})$/.exec(s || ''); return m ? +m[1] * 60 + +m[2] : null; };
function clock(m) {
  const prev = m < 0; if (prev) m += 1440;
  let h = Math.floor(m / 60), mm = m % 60; const ap = h >= 12 ? 'pm' : 'am'; h = h % 12 || 12;
  return h + ':' + pad(mm) + ' ' + ap + (prev ? ' (night before)' : '');
}
// Demo calendar only: a fixed pattern of dates marked as already booked.
const taken = d => { const n = Math.floor(d.getTime() / 864e5); return (n * 7) % 11 === 3; };

let wedding = addDays(today, 45);
while (taken(wedding) || taken(addDays(wedding, -1))) wedding = addDays(wedding, 1);
const rows = [];
function addRow(key, focus) {
  const f = FNS[key];
  rows.push({ key, date: iso(addDays(wedding, f.off)), time: f.time, look: f.look, fam: f.fam });
  rows.sort((a, b) => ORDER.indexOf(a.key) - ORDER.indexOf(b.key));
  render(); if (focus) $('d-' + key).focus();
}

function plan(r) {
  const R = toMin(r.time), d = parseISO(r.date), look = LOOKS[r.look];
  const out = { r, d, ok: false, lines: [], fee: 0, warn: [] };
  if (R == null || !d) { out.warn.push('Add a date and a ready time.'); return out; }
  if (d < today) out.warn.push('This date has passed.');
  else if (taken(d)) out.warn.push('Nayra is already booked on ' + dayName(d) + ' (demo calendar). Pick another date or ask about her senior artist.');
  if (!look.min && !r.fam) { out.warn.push('Nothing to do yet: choose a look or add family.'); return out; }
  const end = R - SPARE;
  const brideStart = look.min ? end - look.min : null;
  // With a bridal look the assistant does family alone; otherwise both artists share them.
  const famMin = r.fam ? (look.min ? r.fam : Math.ceil(r.fam / 2)) * FAMILY.min : 0;
  const famStart = r.fam ? end - famMin : null;
  const first = Math.min(...[brideStart, famStart].filter(v => v != null));
  const arrive = first - SETUP;
  out.lines.push([arrive, 'Team arrives and sets up lights']);
  if (famStart != null) out.lines.push([famStart, 'Family chair: ' + r.fam + (r.fam > 1 ? ' looks' : ' look') + ' until ' + clock(end)]);
  if (brideStart != null) out.lines.push([brideStart, 'You in the chair: ' + look.name + ', until ' + clock(end)]);
  out.lines.push([R, 'Ready: jewellery done, first photo']);
  out.lines.sort((a, b) => a[0] - b[0]);
  out.fee = look.fee + r.fam * FAMILY.fee;
  if (arrive < EARLY_BEFORE && arrive >= -60) { out.fee += EARLY_FEE; out.early = true; }
  out.abs = Math.floor(d.getTime() / 864e5) * 1440; out.arrive = arrive; out.start = first; out.ready = R; out.ok = !out.warn.length;
  return out;
}

function render() {
  const ol = $('rows'); ol.textContent = '';
  rows.forEach(r => {
    const f = FNS[r.key], li = el('li', 'row'); li.style.setProperty('--c', f.col);
    const head = el('div', 'rowhead'); head.append(el('h3', null, f.label));
    const rm = el('button', 'rm', 'Remove'); rm.type = 'button'; rm.setAttribute('aria-label', 'Remove ' + f.label);
    rm.addEventListener('click', () => { rows.splice(rows.indexOf(r), 1); render(); const b = $('add-' + r.key); if (b) b.focus(); });
    head.append(rm); li.append(head);
    const g = el('div', 'grid');
    const lab = (txt, input) => { const l = el('label', null, txt); l.append(input); return l; };
    const di = el('input'); di.type = 'date'; di.id = 'd-' + r.key; di.value = r.date; di.min = iso(today);
    di.addEventListener('change', () => { r.date = di.value; update(); });
    const ti = el('input'); ti.type = 'time'; ti.value = r.time; ti.step = 300;
    ti.addEventListener('change', () => { r.time = ti.value; update(); });
    const se = el('select'); Object.entries(LOOKS).forEach(([k, v]) => { const o = el('option', null, v.label); o.value = k; se.append(o); }); se.value = r.look;
    se.addEventListener('change', () => { r.look = se.value; update(); });
    g.append(lab('Date', di), lab('Ready by', ti), lab('Your look', se));
    const fam = el('div', 'fam'); const fl = el('span', null, 'Family looks'); fl.id = 'fl-' + r.key;
    const minus = el('button', 'step', '−'), plus = el('button', 'step', '+'), num = el('output', 'num', String(r.fam));
    minus.type = plus.type = 'button'; minus.setAttribute('aria-label', 'One fewer family look'); plus.setAttribute('aria-label', 'One more family look');
    num.setAttribute('aria-labelledby', fl.id);
    const step = n => { r.fam = Math.max(0, Math.min(FAMILY.max, r.fam + n)); num.textContent = r.fam; minus.disabled = r.fam === 0; plus.disabled = r.fam === FAMILY.max; update(); };
    minus.addEventListener('click', () => step(-1)); plus.addEventListener('click', () => step(1));
    minus.disabled = r.fam === 0; plus.disabled = r.fam === FAMILY.max;
    fam.append(fl, minus, num, plus); g.append(fam); li.append(g); ol.append(li);
  });
  const adds = $('adds'); adds.textContent = '';
  ORDER.filter(k => !rows.some(r => r.key === k)).forEach(k => {
    const b = el('button', 'chip', '+ ' + FNS[k].label); b.type = 'button'; b.id = 'add-' + k; b.style.setProperty('--c', FNS[k].col);
    b.addEventListener('click', () => addRow(k, true)); adds.append(b);
  });
  $('addL').hidden = !adds.children.length;
  update();
}

let plans = [];
function update() {
  plans = rows.map(plan);
  const s = $('sheet'); s.textContent = '';
  if (!plans.length) s.append(el('p', 'empty', 'Add a function to see the call sheet.'));
  // Two functions on one day: the second can't start before the first is ready plus 30 min to travel.
  const timed = plans.filter(p => p.arrive != null).sort((a, b) => (a.abs + a.ready) - (b.abs + b.ready));
  for (let i = 1; i < timed.length; i++) { const p = timed[i], q = timed[i - 1]; if (p.abs + p.arrive < q.abs + q.ready + 30) { p.warn.push('Clashes with ' + FNS[q.r.key].label + ': Nayra can arrive by ' + clock(q.ready + 30 + q.abs - p.abs) + ' at the earliest.'); p.ok = false; } }
  let total = 0;
  plans.slice().sort((a, b) => a.r.date.localeCompare(b.r.date) || (a.arrive || 0) - (b.arrive || 0)).forEach(p => {
    const f = FNS[p.r.key], b = el('section', 'fn'); b.style.setProperty('--c', f.col);
    const h = el('h3'); h.append(el('span', 'sw'), document.createTextNode(f.label + (p.d ? ' · ' + dayName(p.d) : ''))); b.append(h);
    if (p.lines.length) { const ul = el('ul', 'times'); p.lines.forEach(([m, t]) => { const li = el('li'); li.append(el('time', null, clock(m)), el('span', null, t)); ul.append(li); }); b.append(ul); }
    p.warn.forEach(w => b.append(el('p', 'warn', w)));
    if (p.fee) { b.append(el('p', 'fee', rupees(p.fee) + (p.early ? ' incl. ' + rupees(EARLY_FEE) + ' night start (team arrives between 11 pm and 5 am)' : ''))); if (p.ok) total += p.fee; else b.append(el('p', 'small', 'Not in the estimate until this is fixed.')); }
    s.append(b);
  });
  $('total').textContent = rupees(total);
  $('totalNote').textContent = total ? 'Advance to hold the dates: ' + rupees(Math.round(total * ADVANCE / 100) * 100) + ' (25%). The rest on the last day.' : '';
  const good = plans.filter(p => p.ok);
  $('recap').textContent = good.length ? good.length + (good.length > 1 ? ' functions' : ' function') + ', estimate ' + rupees(total) + '.' : 'Add at least one function above first.';
  $('adv').textContent = total ? 'Advance ' + rupees(Math.round(total * ADVANCE / 100) * 100) : '';
}

$('f').addEventListener('submit', e => {
  e.preventDefault(); $('err').textContent = '';
  const bad = [];
  const ck = (id, ok, msg) => { $(id).setAttribute('aria-invalid', String(!ok)); if (!ok) bad.push([id, msg]); };
  const name = $('n').value.trim(), phone = $('w').value.replace(/[\s\-()]/g, ''), city = $('c').value.trim();
  ck('n', name.length >= 2, 'Add your name.');
  ck('w', /^\+?\d{10,13}$/.test(phone), 'Add a WhatsApp number with 10 to 13 digits.');
  ck('c', city.length >= 2, 'Add the city of the wedding.');
  ck('ok', $('ok').checked, 'Tick the box so Nayra can keep your details for planning.');
  if (!plans.length || plans.some(p => !p.ok)) bad.unshift(['rows', 'Fix the functions marked on the call sheet first.']);
  if (bad.length) { $('err').textContent = bad.map(b => b[1]).join(' '); const t = bad[0][0] === 'rows' ? $('sheet') : $(bad[0][0]); if (bad[0][0] === 'rows') { t.tabIndex = -1; } t.focus(); return; }
  const lines = ['Hi Nayra, I’d like to hold these dates:'];
  plans.slice().sort((a, b) => a.r.date.localeCompare(b.r.date)).forEach(p => {
    const lk = LOOKS[p.r.look];
    lines.push('• ' + FNS[p.r.key].label + ', ' + dayName(p.d) + ': ready by ' + clock(p.ready) + '; ' + lk.name + (p.r.fam ? ' + ' + p.r.fam + ' family' : '') + '. Team arrives ' + clock(p.arrive) + '.');
  });
  lines.push('Estimate ' + $('total').textContent + '. ' + name + ', ' + city + '.');
  $('msg').textContent = lines.join('\n');
  $('f').hidden = true; $('done').hidden = false; $('done').focus();
});
$('again').addEventListener('click', () => { $('done').hidden = true; $('f').hidden = false; $('planH').tabIndex = -1; $('planH').focus(); });
['n', 'w', 'c', 'ok'].forEach(id => $(id).addEventListener('input', () => $(id).removeAttribute('aria-invalid')));

addRow('sangeet'); addRow('wedding');
