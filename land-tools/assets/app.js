/* UI wiring. No inline handlers, no network calls. Needs window.LT (convert.js) and window.LT_DATA (data.js). */
(function () {
  'use strict';
  var LT = window.LT, DATA = window.LT_DATA;
  if (!LT || !DATA) { return; }

  function $(root, sel) { return root.querySelector(sel); }
  function num(el) {
    var v = parseFloat(String(el.value).replace(/,/g, ''));
    return isFinite(v) ? v : NaN;
  }
  function text(el, s) { el.textContent = s; }
  function clear(el) { while (el.firstChild) { el.removeChild(el.firstChild); } }
  function mk(tag, cls, txt) {
    var e = document.createElement(tag);
    if (cls) { e.className = cls; }
    if (txt !== undefined) { e.textContent = txt; }
    return e;
  }

  /* ---------- state + variant selectors shared by tools ---------- */
  function fillVariants(stateSel, variantSel, wantVariant) {
    var prev = wantVariant || variantSel.value;
    clear(variantSel);
    var st = DATA.states[stateSel.value];
    if (!st) {
      variantSel.disabled = true;
      var o = mk('option', '', 'Not needed (standard units only)'); o.value = '';
      variantSel.appendChild(o);
      return;
    }
    variantSel.disabled = st.variants.length < 2;
    st.variants.forEach(function (v) {
      var opt = mk('option', '', v.label); opt.value = v.id;
      variantSel.appendChild(opt);
    });
    var ok = st.variants.some(function (v) { return v.id === prev; });
    variantSel.value = ok ? prev : st.variants[0].id;
  }

  function currentTable(stateSel, variantSel) {
    return LT.unitTable(DATA, stateSel.value || null, variantSel.value || null);
  }

  function fillUnitSelect(sel, table, want) {
    var prev = want || sel.value;
    clear(sel);
    LT.orderedIds(table).forEach(function (k) {
      var u = table[k];
      var opt = mk('option', '', u.en + ' (' + u.hi + ')'); opt.value = k;
      sel.appendChild(opt);
    });
    sel.value = table[prev] ? prev : 'sqft';
  }

  function stateNotice(box, stateSel, variantSel) {
    clear(box);
    var st = DATA.states[stateSel.value];
    if (!st) { return; }
    var vals = st.variants.filter(function (v) { return v.bigha; }).map(function (v) { return v.bigha; });
    var lo = Math.min.apply(null, vals), hi = Math.max.apply(null, vals);
    if (st.variants.length > 1 && lo !== hi) {
      box.appendChild(mk('p', 'warn', 'Sources disagree for ' + st.name + ': 1 bigha is reported as ' + LT.fmt(lo) + ' to ' + LT.fmt(hi) + ' sq ft depending on district or source. Pick the variant that matches your document, and confirm with the local patwari or tehsil office.'));
    } else {
      box.appendChild(mk('p', 'hint', 'Values vary by district. Confirm with the local patwari or tehsil office before any deal.'));
    }
    var v = LT.getVariant(DATA, stateSel.value, variantSel.value);
    if (v && v.note) { box.appendChild(mk('p', 'hint', v.note)); }
  }

  function resultTable(container, sqft, table, highlight) {
    clear(container);
    var t = mk('table', 'results');
    var cap = mk('caption', 'sr-only', 'Equivalent areas'); t.appendChild(cap);
    var tb = mk('tbody');
    LT.orderedIds(table).forEach(function (k) {
      var r = mk('tr', k === highlight ? 'hl' : '');
      var th = mk('th', '', table[k].en + ' (' + table[k].hi + ')'); th.scope = 'row';
      var td = mk('td', '', LT.fmt(sqft / table[k].sqft));
      r.appendChild(th); r.appendChild(td); tb.appendChild(r);
    });
    t.appendChild(tb); container.appendChild(t);
  }

  /* ---------- 1. unit converter ---------- */
  function initConverter(root) {
    var amount = $(root, '[name=amount]'), from = $(root, '[name=from]'), to = $(root, '[name=to]');
    var stateSel = $(root, '[name=state]'), varSel = $(root, '[name=variant]');
    var head = $(root, '[data-out=headline]'), tbl = $(root, '[data-out=table]'), note = $(root, '[data-out=notice]');
    var wantFrom = root.getAttribute('data-from') || 'bigha', wantTo = root.getAttribute('data-to') || 'sqft';
    var wantVariant = root.getAttribute('data-variant') || '';

    function rebuild(initial) {
      fillVariants(stateSel, varSel, initial ? wantVariant : '');
      var table = currentTable(stateSel, varSel);
      fillUnitSelect(from, table, initial ? wantFrom : '');
      fillUnitSelect(to, table, initial ? wantTo : '');
      calc();
    }
    function calc() {
      var table = currentTable(stateSel, varSel);
      stateNotice(note, stateSel, varSel);
      var a = num(amount);
      if (!isFinite(a) || a < 0) { text(head, 'Enter a number to convert.'); clear(tbl); return; }
      var sq = LT.toSqft(a, from.value, table);
      text(head, LT.fmt(a) + ' ' + table[from.value].en + ' = ' + LT.fmt(sq / table[to.value].sqft) + ' ' + table[to.value].en);
      resultTable(tbl, sq, table, to.value);
    }
    stateSel.addEventListener('change', function () { rebuild(false); });
    varSel.addEventListener('change', function () {
      var table = currentTable(stateSel, varSel);
      fillUnitSelect(from, table); fillUnitSelect(to, table); calc();
    });
    [amount, from, to].forEach(function (el) { el.addEventListener('input', calc); el.addEventListener('change', calc); });
    var swap = $(root, '[data-act=swap]');
    if (swap) { swap.addEventListener('click', function () { var t = from.value; from.value = to.value; to.value = t; calc(); }); }
    rebuild(true);
  }

  /* ---------- 2. plot area ---------- */
  function initPlot(root) {
    var shape = $(root, '[name=shape]'), lu = $(root, '[name=lunit]');
    var A = $(root, '[name=a]'), B = $(root, '[name=b]'), C = $(root, '[name=c]');
    var stateSel = $(root, '[name=state]'), varSel = $(root, '[name=variant]');
    var head = $(root, '[data-out=headline]'), tbl = $(root, '[data-out=table]'), note = $(root, '[data-out=notice]');
    var labA = $(root, '[data-lab=a]'), labB = $(root, '[data-lab=b]'), rowC = $(root, '[data-row=c]');

    function labels() {
      var s = shape.value;
      text(labA, s === 'rect' ? 'Length' : (s === 'triangle' ? 'Base' : 'Parallel side 1'));
      text(labB, s === 'rect' ? 'Width' : (s === 'triangle' ? 'Height (perpendicular)' : 'Parallel side 2'));
      rowC.hidden = s !== 'trapezoid';
    }
    function calc() {
      var table = currentTable(stateSel, varSel);
      stateNotice(note, stateSel, varSel);
      var a = num(A), b = num(B), c = shape.value === 'trapezoid' ? num(C) : 0;
      if (!(a > 0) || !(b > 0) || (shape.value === 'trapezoid' && !(c > 0))) { text(head, 'Enter all the measurements to see the area.'); clear(tbl); return; }
      var sq = LT.plotArea(shape.value, a, b, c, lu.value);
      text(head, 'Plot area = ' + LT.fmt(sq) + ' sq ft = ' + LT.fmt(sq / 9) + ' gaj');
      resultTable(tbl, sq, table, 'sqft');
    }
    shape.addEventListener('change', function () { labels(); calc(); });
    stateSel.addEventListener('change', function () { fillVariants(stateSel, varSel); calc(); });
    [lu, A, B, C, varSel].forEach(function (el) { el.addEventListener('input', calc); el.addEventListener('change', calc); });
    fillVariants(stateSel, varSel, root.getAttribute('data-variant') || '');
    labels(); calc();
  }

  /* ---------- 3. carpet / built-up / super built-up ---------- */
  function initCarpet(root) {
    var mode = $(root, '[name=mode]'), basis = $(root, '[name=basis]');
    var c = $(root, '[name=carpet]'), s = $(root, '[name=super]'), l = $(root, '[name=loading]'), p = $(root, '[name=price]');
    var rowC = $(root, '[data-row=carpet]'), rowS = $(root, '[data-row=super]'), rowL = $(root, '[data-row=loading]');
    var out = $(root, '[data-out=result]');

    function rows() {
      rowC.hidden = mode.value === 'fromSuper';
      rowS.hidden = mode.value === 'fromCarpet';
      rowL.hidden = mode.value === 'both';
    }
    function line(label, value) {
      var li = mk('li'); li.appendChild(mk('span', 'k', label)); li.appendChild(mk('strong', '', value)); return li;
    }
    function calc() {
      clear(out);
      var ul = mk('ul', 'kv'), carpet = num(c), sup = num(s), load = num(l), price = num(p), b = basis.value;
      if (mode.value === 'fromCarpet') {
        if (!(carpet > 0) || !isFinite(load) || load < 0 || (b === 'super' && load >= 100)) { out.appendChild(mk('p', 'hint', 'Enter the carpet area and a loading percentage (below 100 if measured on super area).')); return; }
        sup = LT.superFromCarpet(carpet, load, b);
      } else if (mode.value === 'fromSuper') {
        if (!(sup > 0) || !isFinite(load) || load < 0 || (b === 'super' && load >= 100)) { out.appendChild(mk('p', 'hint', 'Enter the super built-up area and a loading percentage.')); return; }
        carpet = LT.carpetFromSuper(sup, load, b);
      } else {
        if (!(carpet > 0) || !(sup > 0)) { out.appendChild(mk('p', 'hint', 'Enter both the carpet and the super built-up area.')); return; }
        if (sup < carpet) { out.appendChild(mk('p', 'warn', 'Super built-up area is usually larger than carpet area. Please check the numbers.')); return; }
        load = LT.loadingFrom(carpet, sup, b);
      }
      ul.appendChild(line('Carpet area', LT.fmt(carpet) + ' sq ft'));
      ul.appendChild(line('Super built-up area', LT.fmt(sup) + ' sq ft'));
      ul.appendChild(line('Extra area you pay for', LT.fmt(sup - carpet) + ' sq ft'));
      ul.appendChild(line('Loading (on ' + (b === 'super' ? 'super built-up area' : 'carpet area') + ')', LT.fmt(load) + '%'));
      ul.appendChild(line('Loading expressed the other way', LT.fmt(b === 'super' ? LT.loadingFrom(carpet, sup, 'carpet') : LT.loadingFrom(carpet, sup, 'super')) + '% (on ' + (b === 'super' ? 'carpet' : 'super') + ' area)'));
      ul.appendChild(line('Carpet as share of super area', LT.fmt(carpet / sup * 100) + '%'));
      if (price > 0) {
        ul.appendChild(line('Price you pay per carpet sq ft', LT.inr(price * sup / carpet)));
        ul.appendChild(line('Total price on super area', LT.inr(price * sup)));
      }
      out.appendChild(ul);
    }
    rows();
    mode.addEventListener('change', function () { rows(); calc(); });
    root.addEventListener('input', calc); root.addEventListener('change', calc);
    var ex = $(root, '[data-act=example]');
    if (ex) { ex.addEventListener('click', function () { mode.value = 'fromCarpet'; c.value = '1000'; l.value = '30'; p.value = '6000'; rows(); calc(); }); }
    calc();
  }

  /* ---------- 4. construction cost ---------- */
  var AREA_SQFT = { sqft: 1, sqm: 10.763910416709722, sqyd: 9 };
  function initCost(root) {
    var area = $(root, '[name=area]'), au = $(root, '[name=aunit]'), fl = $(root, '[name=floors]');
    var rate = $(root, '[name=rate]'), ru = $(root, '[name=runit]'), cont = $(root, '[name=cont]'), other = $(root, '[name=other]');
    var out = $(root, '[data-out=result]');
    function line(label, value, extra) {
      var li = mk('li'); li.appendChild(mk('span', 'k', label));
      li.appendChild(mk('strong', '', value + (extra ? ' (' + extra + ')' : ''))); return li;
    }
    function calc() {
      clear(out);
      /* area and rate are both converted to square feet: rate per sq m / 10.7639 = rate per sq ft */
      var a = num(area) * AREA_SQFT[au.value], f = num(fl), r = num(rate) / AREA_SQFT[ru ? ru.value : 'sqft'], ct = num(cont), o = num(other);
      if (!isFinite(ct)) { ct = 0; } if (!isFinite(o)) { o = 0; }
      if (!(a > 0) || !(f >= 1) || !(r > 0)) { out.appendChild(mk('p', 'hint', 'Enter the built-up area, number of floors and your rate. We do not guess a rate: use your contractor’s written quote.')); return; }
      var res = LT.constructionCost(a, Math.floor(f), r, ct, o);
      var ul = mk('ul', 'kv');
      ul.appendChild(line('Total built-up area', LT.fmt(res.builtUpTotal) + ' sq ft'));
      ul.appendChild(line('Construction at your rate', LT.inr(res.base), LT.inrWords(res.base)));
      if (ct > 0) { ul.appendChild(line('Contingency buffer', LT.inr(res.contingency))); }
      if (o > 0) { ul.appendChild(line('Other costs you added', LT.inr(res.other))); }
      ul.appendChild(line('Estimated total', LT.inr(res.total), LT.inrWords(res.total)));
      ul.appendChild(line('Total per sq ft built', LT.inr(res.total / res.builtUpTotal)));
      out.appendChild(ul);
    }
    root.addEventListener('input', calc); root.addEventListener('change', calc);
    var ex = $(root, '[data-act=example]');
    if (ex) { ex.addEventListener('click', function () { area.value = '1200'; au.value = 'sqft'; fl.value = '2'; rate.value = '2000'; if (ru) { ru.value = 'sqft'; } cont.value = '10'; other.value = '0'; calc(); }); }
    calc();
  }

  /* ---------- 5. RA bill ---------- */
  function initRa(root) {
    var f = function (n) { return $(root, '[name=' + n + ']'); };
    var out = $(root, '[data-out=result]');
    function line(label, value, extra) {
      var li = mk('li'); li.appendChild(mk('span', 'k', label));
      li.appendChild(mk('strong', '', value + (extra ? ' (' + extra + ')' : ''))); return li;
    }
    function val(n, dflt) { var x = num(f(n)); return isFinite(x) ? x : dflt; }
    function calc() {
      clear(out);
      var v = num(f('value')), g = val('gst', 0), r = val('ret', 0), at = val('adv', 0), ar = val('advrec', 0), rp = val('recpct', 0);
      if (!(v > 0)) { out.appendChild(mk('p', 'hint', 'Enter the value of work in this bill to see the net payable.')); return; }
      if (g < 0 || r < 0 || rp < 0 || at < 0 || ar < 0 || g > 100 || r > 100 || rp > 100) { out.appendChild(mk('p', 'hint', 'Percentages must be between 0 and 100, and amounts cannot be negative.')); return; }
      var res = LT.raBill(v, g, r, at, ar, rp);
      var ul = mk('ul', 'kv');
      ul.appendChild(line('Value of work this bill', LT.inr(res.value)));
      ul.appendChild(line('Add: GST at ' + LT.fmt(g) + '%', LT.inr(res.gst)));
      ul.appendChild(line('Less: retention at ' + LT.fmt(r) + '%', LT.inr(res.retention)));
      ul.appendChild(line('Less: advance recovery', LT.inr(res.recovery), res.capped ? 'capped at the advance still to recover' : ''));
      ul.appendChild(line('Net payable this bill', LT.inr(res.net), LT.inrWords(res.net)));
      if (at > 0) { ul.appendChild(line('Advance left to recover after this bill', LT.inr(res.advanceLeftAfter))); }
      out.appendChild(ul);
    }
    root.addEventListener('input', calc); root.addEventListener('change', calc);
    var ex = $(root, '[data-act=example]');
    if (ex) { ex.addEventListener('click', function () { f('value').value = '770800'; f('gst').value = '18'; f('ret').value = '5'; f('adv').value = '200000'; f('advrec').value = '106140'; f('recpct').value = '10'; calc(); }); }
    calc();
  }

  function init() {
    Array.prototype.forEach.call(document.querySelectorAll('form'), function (f) {
      f.addEventListener('submit', function (e) { e.preventDefault(); });
    });
    var map = { converter: initConverter, plot: initPlot, carpet: initCarpet, cost: initCost, ra: initRa };
    Array.prototype.forEach.call(document.querySelectorAll('[data-tool]'), function (el) {
      var fn = map[el.getAttribute('data-tool')]; if (fn) { fn(el); }
    });
  }
  if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', init); } else { init(); }
}());
