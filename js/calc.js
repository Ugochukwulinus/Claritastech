/* System calculator: appliances -> inverter, battery and panel estimate (indicative) */
(function () {
  'use strict';
  var D = window.CLARITAS;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var list = $('#appliances'); if (!list) return;
  var items = D.appliances.map(function (a) { return { id: a.id, n: a.n, w: a.w, s: a.s, h: a.h, q: a.q, custom: false }; });
  var customN = 0;
  var INV = [1, 1.5, 2.5, 3.5, 5, 6.2, 8, 10, 12, 15, 20, 30, 50];
  var MODULE_KWH = 5.12, DOD = 0.9, EFF = 0.92, PF = 0.8, DIVERSITY = 0.85, DERATE = 0.72;
  var COLORS = ['#f5a623', '#2f80ed', '#8fb8ff', '#c9d7e8', '#6c8bb3', '#3a5a82'];
  var last = null;

  function fmt(n, d) { return Number(n).toLocaleString('en-US', { minimumFractionDigits: d || 0, maximumFractionDigits: d || 0 }); }
  function esc(t) { return String(t).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function fill(el) { el.style.setProperty('--fill', ((el.value - el.min) / (el.max - el.min) * 100) + '%'); }

  /* ---- UI ---- */
  function row(it) {
    var el = document.createElement('div'); el.className = 'app'; el.dataset.id = it.id;
    el.innerHTML =
      '<div class="app-name">' + esc(it.n) + '<small>' + it.w + ' W' + (it.s > 1 ? ' \u00b7 start-up \u00d7' + it.s : '') + '</small></div>' +
      '<div class="stepper" role="group" aria-label="' + esc(it.n) + ' quantity"><button type="button" data-d="-1" aria-label="Fewer ' + esc(it.n) + '">\u2212</button><output aria-live="off">' + it.q + '</output><button type="button" data-d="1" aria-label="More ' + esc(it.n) + '">+</button></div>' +
      '<label class="app-hours"><span>Hours a day</span><input type="range" min="0.5" max="24" step="0.5" value="' + it.h + '" aria-label="Hours a day for ' + esc(it.n) + '"><output>' + it.h + ' h</output></label>';
    var out = el.querySelector('.stepper output'), rng = el.querySelector('input'), ho = el.querySelector('.app-hours output');
    function paint() { out.textContent = it.q; el.classList.toggle('is-on', it.q > 0); el.classList.toggle('is-off', it.q === 0); ho.textContent = it.h + ' h'; fill(rng); }
    el.querySelectorAll('.stepper button').forEach(function (b) {
      b.addEventListener('click', function () { it.q = Math.max(0, Math.min(40, it.q + (+b.dataset.d))); paint(); update(); });
    });
    rng.addEventListener('input', function () { it.h = +rng.value; paint(); update(); });
    paint();
    return el;
  }
  function render() { list.innerHTML = ''; items.forEach(function (it) { list.appendChild(row(it)); }); }

  /* custom appliance */
  var cf = $('#custom-form'), cerr = $('#cu-err');
  cf.addEventListener('submit', function (e) {
    e.preventDefault();
    var n = $('#cu-name').value.trim().slice(0, 40), w = +$('#cu-watts').value, h = +$('#cu-hours').value, msg = '';
    if (n.length < 2) msg = 'Give the appliance a name.';
    else if (!(w >= 1 && w <= 20000)) msg = 'Enter the power in watts, between 1 and 20,000.';
    else if (!(h >= 0.5 && h <= 24)) msg = 'Enter hours a day between 0.5 and 24.';
    cerr.hidden = !msg; cerr.textContent = msg;
    if (msg) return;
    var it = { id: 'c' + (++customN), n: n, w: Math.round(w), s: 1.5, h: h, q: 1, custom: true };
    items.push(it); list.appendChild(row(it)); cf.reset(); update();
    window.ClaritasApp && window.ClaritasApp.toast('Added ' + n);
  });

  /* ---- sliders ---- */
  var inShare = $('#in-share'), inSun = $('#in-sun'), inPanel = $('#in-panel');
  function bindSlider(el, out, f) { el.addEventListener('input', function () { out.textContent = f(+el.value); fill(el); update(); }); fill(el); }
  bindSlider(inShare, $('#o-share'), function (v) { return v + '%'; });
  bindSlider(inSun, $('#o-sun'), function (v) { return v.toFixed(1) + ' h'; });
  inPanel.addEventListener('change', update);

  /* ---- maths ---- */
  function compute() {
    var run = 0, wh = 0, surge = 0, parts = [], heat = false, ac = false;
    items.forEach(function (it) {
      if (it.q <= 0) return;
      var w = it.q * it.w; run += w; wh += w * it.h; surge = Math.max(surge, it.w * (it.s - 1));
      parts.push({ n: it.n, wh: w * it.h });
      if (it.id === 'kettle' || it.id === 'iron' || it.id === 'micro') heat = true;
      if (it.id === 'ac1' || it.id === 'ac15') ac = true;
    });
    var share = +inShare.value / 100, sun = +inSun.value, panelW = +inPanel.value;
    var design = run * DIVERSITY, peak = design + surge;
    var needVA = Math.max(design * 1.2 / PF, peak / 1.6);
    var kva = 0, multi = false;
    if (run > 0) {
      kva = INV.filter(function (s) { return s * 1000 >= needVA; })[0];
      if (!kva) { kva = Math.ceil(needVA / 10000) * 10; multi = true; }
    }
    var batKwh = wh * share / (DOD * EFF) / 1000;
    var modules = run > 0 ? Math.max(1, Math.ceil(batKwh / MODULE_KWH - 1e-9)) : 0;
    var installed = modules * MODULE_KWH;
    var usable = installed * 1000 * DOD * EFF;
    var autonomy = design > 0 ? usable / design : 0;
    var pvWh = wh / DERATE;
    var panels = run > 0 ? Math.max(1, Math.ceil(pvWh / (sun * panelW) - 1e-9)) : 0;
    var kwp = panels * panelW / 1000, gen = kwp * sun * DERATE;
    return { run: run, peak: peak, wh: wh, kva: kva, multi: multi, modules: modules, installed: installed, autonomy: autonomy, panels: panels, kwp: kwp, gen: gen, panelW: panelW, parts: parts, heat: heat, ac: ac, share: share };
  }

  var reduceM = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function num(el, to, f) {
    var from = el._v == null ? 0 : el._v; el._v = to;
    if (reduceM || from === to) { el.textContent = f(to); return; }
    var t0 = performance.now(), dur = 380; cancelAnimationFrame(el._r);
    (function tick(t) { var k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 3); el.textContent = f(from + (to - from) * e); if (k < 1) el._r = requestAnimationFrame(tick); else el.textContent = f(to); })(t0);
  }
  function meter(id, v) { var el = $('#' + id); if (el) el.style.setProperty('--m', Math.max(0, Math.min(100, v)).toFixed(0) + '%'); }
  function update() {
    var r = compute(); last = r;
    num($('#r-inv'), r.run ? r.kva : 0, function (v) { return fmt(v, r.kva % 1 ? 1 : 0); });
    $('#r-inv-s').textContent = r.run ? (r.multi ? 'Several inverters or three-phase' : 'Load uses ' + Math.round(r.run / (r.kva * 1000 * PF) * 100) + '% of its rating') : 'Add an appliance';
    num($('#r-bat'), r.run ? r.installed : 0, function (v) { return fmt(v, 1); });
    $('#r-bat-s').textContent = r.run ? r.modules + ' \u00d7 ' + MODULE_KWH + ' kWh lithium module' + (r.modules > 1 ? 's' : '') : '';
    num($('#r-pan'), r.panels, function (v) { return fmt(Math.round(v)); });
    $('#r-pan-s').textContent = r.panels ? fmt(r.kwp, 1) + ' kWp \u00b7 about ' + fmt(r.gen, 1) + ' kWh a day' : '';
    num($('#r-load'), r.run, function (v) { return fmt(v) + ' W'; });
    num($('#r-peak'), r.peak, function (v) { return fmt(v) + ' W'; });
    num($('#r-energy'), r.wh / 1000, function (v) { return fmt(v, 1) + ' kWh'; });
    $('#r-auto').textContent = r.run ? (r.autonomy >= 48 ? '48+' : fmt(r.autonomy, 1)) + ' h' : '0 h';

    /* compact indicators: share of inverter rating in use, backup hours out of 24, daily use against array output */
    meter('m-inv', r.run ? r.run / (r.kva * 1000 * PF) * 100 : 0);
    meter('m-bat', r.run ? r.autonomy / 24 * 100 : 0);
    meter('m-pan', r.gen ? r.wh / (r.gen * 1000) * 100 : 0);
    /* mix bar */
    var bar = $('#mix-bar'), leg = $('#mix-legend'); bar.innerHTML = ''; leg.innerHTML = '';
    var sorted = r.parts.slice().sort(function (a, b) { return b.wh - a.wh; }), top = sorted.slice(0, 5), rest = sorted.slice(5).reduce(function (s, p) { return s + p.wh; }, 0);
    if (rest > 0) top.push({ n: 'Other', wh: rest });
    top.forEach(function (p, i) {
      var seg = document.createElement('i'); seg.style.flexBasis = (r.wh ? p.wh / r.wh * 100 : 0) + '%'; seg.style.background = COLORS[i % COLORS.length]; seg.title = p.n; bar.appendChild(seg);
      var li = document.createElement('li'); li.innerHTML = '<i style="background:' + COLORS[i % COLORS.length] + '"></i>' + esc(p.n) + ' ' + Math.round(r.wh ? p.wh / r.wh * 100 : 0) + '%'; leg.appendChild(li);
    });

    /* notes */
    var notes = [];
    if (!r.run) notes.push('Add at least one appliance to see your estimate.');
    else {
      if (r.multi) notes.push('This load is above what one residential inverter handles. We would design it as a multi-inverter or three-phase system.');
      if (r.heat) notes.push('Kettles, irons and microwaves draw a lot of power. Running them from the battery shortens your backup time.');
      if (r.ac && r.share > 0.5) notes.push('Air conditioners empty batteries quickly. Consider limiting their hours when you are on battery.');
    }
    $('#r-note').textContent = notes.join(' ');

    var f = $('#flow'); f.style.setProperty('--flow', Math.max(0.5, 2.2 - Math.min(1, r.wh / 15000) * 1.6).toFixed(2) + 's');
    var paused = r.run ? 'running' : 'paused'; f.querySelectorAll('.flow-line path').forEach(function (p) { p.style.animationPlayState = paused; });
  }

  function summary() {
    var r = last || compute();
    if (!r.run) return '';
    return 'inverter about ' + fmt(r.kva, r.kva % 1 ? 1 : 0) + ' kVA, battery about ' + fmt(r.installed, 1) + ' kWh (' + r.modules + ' module' + (r.modules > 1 ? 's' : '') + '), ' + r.panels + ' panels of ' + r.panelW + ' W, daily use ' + fmt(r.wh / 1000, 1) + ' kWh, running load ' + fmt(r.run) + ' W';
  }
  function apply(map, reset) {
    if (reset) items.forEach(function (it) { it.q = 0; });
    Object.keys(map).forEach(function (id) {
      var it = items.filter(function (i) { return i.id === id; })[0];
      if (it) { it.q = Math.max(0, Math.min(40, Math.round(map[id].q))); if (map[id].h) it.h = map[id].h; }
    });
    render(); update(); return compute();
  }
  window.ClaritasCalc = { summary: summary, compute: compute, apply: apply };

  $('#calc-send').addEventListener('click', function () {
    if (!compute().run) { window.ClaritasApp && window.ClaritasApp.toast('Add an appliance first'); return; }
    var a = document.getElementById('q-attach'); if (a) a.checked = true;
    location.hash = '#quote';
  });

  render(); update();
})();
