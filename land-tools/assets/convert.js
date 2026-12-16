/* Core conversion logic. Works in the browser (window.LT) and in Node (require). No dependencies. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) { module.exports = factory(); }
  else { root.LT = factory(); }
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var REGIONAL = {
    bigha: { en: 'Bigha', hi: 'बीघा', short: 'bigha' },
    biswa: { en: 'Biswa', hi: 'बिस्वा', short: 'biswa' },
    katha: { en: 'Katha', hi: 'कट्ठा', short: 'katha' },
    dhur:  { en: 'Dhur', hi: 'धुर', short: 'dhur' },
    nali:  { en: 'Nali', hi: 'नाली', short: 'nali' }
  };
  var FIXED_ORDER = ['sqft', 'sqyd', 'sqm', 'acre', 'hectare', 'kanal', 'marla', 'guntha', 'cent', 'ground'];
  var REGIONAL_ORDER = ['bigha', 'biswa', 'katha', 'dhur', 'nali'];

  function getVariant(data, stateId, variantId) {
    var st = data.states[stateId];
    if (!st) { return null; }
    var vs = st.variants, i;
    for (i = 0; i < vs.length; i++) { if (vs[i].id === variantId) { return vs[i]; } }
    return vs[0];
  }

  /* Units usable in a context. ctx = {data, state, variant} (state optional). */
  function unitTable(data, stateId, variantId) {
    var table = {}, i, k, v;
    for (i = 0; i < FIXED_ORDER.length; i++) {
      k = FIXED_ORDER[i];
      table[k] = { id: k, en: data.units[k].en, hi: data.units[k].hi, short: data.units[k].short, sqft: data.units[k].sqft, regional: false };
    }
    if (stateId) {
      v = getVariant(data, stateId, variantId);
      if (v) {
        if (v.bigha) { table.bigha = { id: 'bigha', en: REGIONAL.bigha.en, hi: REGIONAL.bigha.hi, short: 'bigha', sqft: v.bigha, regional: true }; }
        for (i = 0; i < REGIONAL_ORDER.length; i++) {
          k = REGIONAL_ORDER[i];
          if (k !== 'bigha' && v.sub && v.sub[k]) {
            table[k] = { id: k, en: REGIONAL[k].en, hi: REGIONAL[k].hi, short: REGIONAL[k].short, sqft: v.sub[k], regional: true };
          }
        }
      }
    }
    return table;
  }

  function orderedIds(table) {
    return FIXED_ORDER.concat(REGIONAL_ORDER).filter(function (k) { return table[k]; });
  }

  function toSqft(amount, unitId, table) {
    if (!table[unitId]) { throw new Error('Unit not available in this context: ' + unitId); }
    return amount * table[unitId].sqft;
  }
  function convert(amount, from, to, table) {
    return toSqft(amount, from, table) / table[to].sqft;
  }
  function convertAll(amount, from, table) {
    var sq = toSqft(amount, from, table), out = {};
    orderedIds(table).forEach(function (k) { out[k] = sq / table[k].sqft; });
    return out;
  }

  /* Indian digit grouping, trimmed decimals. */
  function fmt(n) {
    if (!isFinite(n)) { return '-'; }
    var a = Math.abs(n), d = a >= 1000 ? 2 : (a >= 1 ? 4 : 6);
    var s = new Intl.NumberFormat('en-IN', { maximumFractionDigits: d }).format(n);
    return s;
  }
  function inr(n) {
    if (!isFinite(n)) { return '-'; }
    return '₹' + new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }).format(Math.round(n));
  }
  function inrWords(n) {
    if (!isFinite(n)) { return ''; }
    var a = Math.abs(n);
    if (a >= 1e7) { return fmt(n / 1e7) + ' crore'; }
    if (a >= 1e5) { return fmt(n / 1e5) + ' lakh'; }
    return '';
  }

  /* Area helpers for the plot calculator. Lengths in feet. */
  var LENGTH_FT = { ft: 1, m: 1 / 0.3048, yd: 3 };
  function plotArea(shape, a, b, c, lengthUnit) {
    var f = LENGTH_FT[lengthUnit];
    var A = a * f, B = b * f, C = c * f;
    if (shape === 'rect') { return A * B; }
    if (shape === 'triangle') { return A * B / 2; }
    if (shape === 'trapezoid') { return (A + B) / 2 * C; }
    throw new Error('Unknown shape');
  }

  /* Carpet / built-up / super built-up. loading is a percentage. basis: 'carpet' or 'super'. */
  function superFromCarpet(carpet, loadingPct, basis) {
    var l = loadingPct / 100;
    return basis === 'super' ? carpet / (1 - l) : carpet * (1 + l);
  }
  function carpetFromSuper(sup, loadingPct, basis) {
    var l = loadingPct / 100;
    return basis === 'super' ? sup * (1 - l) : sup / (1 + l);
  }
  function loadingFrom(carpet, sup, basis) {
    return basis === 'super' ? (sup - carpet) / sup * 100 : (sup - carpet) / carpet * 100;
  }

  /* Construction cost. */
  function constructionCost(areaSqft, floors, rate, contingencyPct, otherCosts) {
    var base = areaSqft * floors * rate;
    var cont = base * (contingencyPct / 100);
    return { builtUpTotal: areaSqft * floors, base: base, contingency: cont, other: otherCosts, total: base + cont + otherCosts };
  }

  /* RA (running account) bill: net payable. All amounts rounded to whole rupees.
     Retention and advance recovery are on the bill value before GST. */
  function raBill(value, gstPct, retPct, advTotal, advRecovered, recPct) {
    var gst = Math.round(value * gstPct / 100);
    var ret = Math.round(value * retPct / 100);
    var left = Math.max(0, advTotal - advRecovered);
    var rec = Math.max(0, Math.min(Math.round(value * recPct / 100), left));
    return { value: value, gst: gst, retention: ret, recovery: rec, advanceLeftAfter: left - rec, capped: rec < Math.round(value * recPct / 100), net: value + gst - ret - rec };
  }

  return {
    REGIONAL: REGIONAL, FIXED_ORDER: FIXED_ORDER, REGIONAL_ORDER: REGIONAL_ORDER,
    getVariant: getVariant, unitTable: unitTable, orderedIds: orderedIds,
    toSqft: toSqft, convert: convert, convertAll: convertAll,
    fmt: fmt, inr: inr, inrWords: inrWords,
    plotArea: plotArea, superFromCarpet: superFromCarpet, carpetFromSuper: carpetFromSuper, loadingFrom: loadingFrom,
    constructionCost: constructionCost, raBill: raBill
  };
}));
