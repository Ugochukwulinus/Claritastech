/* Touchable solar surface: cells charge where light lands, press to send a pulse. */
(function () {
  'use strict';
  var canvas = document.getElementById('touch-canvas'); if (!canvas) return;
  var tilt = document.getElementById('touch-tilt'), wEl = document.getElementById('tp-watts'), cEl = document.getElementById('tp-cells');
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var ctx = canvas.getContext('2d');
  var COLS = 14, ROWS = 8, e = new Float32Array(COLS * ROWS), W = 0, H = 0, dpr = 1;
  /* Only the panels react. Polygon is in 0..1 picture coordinates (the corner of blue roof is excluded). */
  var POLY = [[0, 0], [1, 0], [1, 0.87], [0.95, 1], [0, 1]];
  function inside(x, y) {
    var ins = false;
    for (var i = 0, j = POLY.length - 1; i < POLY.length; j = i++) {
      var xi = POLY[i][0], yi = POLY[i][1], xj = POLY[j][0], yj = POLY[j][1];
      if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) ins = !ins;
    }
    return ins;
  }
  var ok = new Uint8Array(COLS * ROWS), okCount = 0;
  for (var q = 0; q < ROWS * COLS; q++) { ok[q] = inside(((q % COLS) + 0.5) / COLS, (Math.floor(q / COLS) + 0.5) / ROWS) ? 1 : 0; okCount += ok[q]; }
  var ptr = null, ripples = [], visible = false, raf = 0, last = 0, lastRead = 0, hintT = 0;

  function size() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = canvas.clientWidth; if (!w) return;
    W = Math.round(w * dpr); H = Math.round(w * 2 / 3 * dpr);
    canvas.width = W; canvas.height = H; request();
  }
  function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  var BASE = [18, 48, 108], BASE2 = [9, 28, 74], GREEN = [47, 168, 79], SUN = [255, 200, 90];

  function draw(t) {
    var cw = W / COLS, ch = H / ROWS, gap = Math.max(2, 3 * dpr);
    ctx.clearRect(0, 0, W, H);
    ctx.save(); ctx.beginPath(); POLY.forEach(function (p, i) { ctx[i ? 'lineTo' : 'moveTo'](p[0] * W, p[1] * H); }); ctx.closePath(); ctx.clip();
    var total = 0, charged = 0;
    for (var r = 0; r < ROWS; r++) for (var c = 0; c < COLS; c++) {
      var v = ok[r * COLS + c] ? e[r * COLS + c] : 0; total += v; if (v > 0.35) charged++;
      var x = c * cw + gap / 2, y = r * ch + gap / 2, w = cw - gap, h = ch - gap;
      if (v > 0.02) {
        ctx.fillStyle = 'rgba(255,' + Math.round(150 + 80 * v) + ',' + Math.round(40 + 70 * v) + ',' + Math.min(0.62, v * 0.7) + ')';
        ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, y, w, h, 4 * dpr); else ctx.rect(x, y, w, h); ctx.fill();
      }
      if (v > 0.5) { ctx.fillStyle = 'rgba(255,255,255,' + (Math.pow(v, 3) * 0.28) + ')'; ctx.fillRect(x, y, w, h); }
    }
    /* idle light sweep */
    if (!reduce) {
      var sx = ((t / 28) % (W * 1.6)) - W * 0.3, sg = ctx.createLinearGradient(sx - 140 * dpr, 0, sx + 140 * dpr, H * 0.6);
      sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(0.5, 'rgba(255,255,255,.07)'); sg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = sg; ctx.fillRect(0, 0, W, H);
    }
    /* sun glint under pointer */
    if (ptr) {
      var g = ctx.createRadialGradient(ptr.x, ptr.y, 0, ptr.x, ptr.y, 200 * dpr);
      g.addColorStop(0, 'rgba(255,232,170,.45)'); g.addColorStop(0.4, 'rgba(255,190,80,.16)'); g.addColorStop(1, 'rgba(255,170,60,0)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    }
    ripples.forEach(function (rp) {
      ctx.strokeStyle = 'rgba(255,214,120,' + rp.a + ')'; ctx.lineWidth = 3 * dpr;
      ctx.beginPath(); ctx.arc(rp.x, rp.y, rp.r, 0, 6.2832); ctx.stroke();
    });
    ctx.restore();
    return { total: total, charged: charged };
  }

  function step(t) {
    raf = 0;
    if (!visible) return;
    var dt = Math.min(0.05, (t - last) / 1000 || 0.016); last = t;
    var cw = W / COLS, ch = H / ROWS, R = 150 * dpr;
    if (ptr) {
      for (var r = 0; r < ROWS; r++) for (var c = 0; c < COLS; c++) {
        var dx = (c + 0.5) * cw - ptr.x, dy = (r + 0.5) * ch - ptr.y, d = Math.sqrt(dx * dx + dy * dy);
        if (ok[r * COLS + c] && d < R) { var f = 1 - d / R; e[r * COLS + c] = Math.min(1, e[r * COLS + c] + f * f * dt * 5.5); }
      }
    }
    ripples = ripples.filter(function (rp) {
      var old = rp.r; rp.r += 620 * dpr * dt; rp.a -= dt * 1.4;
      for (var r = 0; r < ROWS; r++) for (var c = 0; c < COLS; c++) {
        var dx = (c + 0.5) * cw - rp.x, dy = (r + 0.5) * ch - rp.y, d = Math.sqrt(dx * dx + dy * dy);
        if (ok[r * COLS + c] && d >= old && d < rp.r) e[r * COLS + c] = Math.min(1, e[r * COLS + c] + 0.55);
      }
      return rp.a > 0;
    });
    var decay = Math.pow(0.5, dt / 2.6), any = false;
    for (var i = 0; i < e.length; i++) { e[i] *= decay; if (e[i] < 0.004) e[i] = 0; else any = true; }
    var res = draw(t);
    if (t - lastRead > 120) {
      lastRead = t;
      wEl.textContent = Math.round(res.total * 55).toLocaleString('en-US');
      cEl.textContent = Math.round(res.charged / okCount * 100);
    }
    if (!reduce || ptr || any || ripples.length) raf = requestAnimationFrame(step);
  }
  function request() { if (!raf && visible) { last = performance.now(); raf = requestAnimationFrame(step); } }

  function pos(ev) { var r = canvas.getBoundingClientRect(); return { x: (ev.clientX - r.left) / r.width * W, y: (ev.clientY - r.top) / r.height * H, nx: (ev.clientX - r.left) / r.width, ny: (ev.clientY - r.top) / r.height }; }
  canvas.addEventListener('pointermove', function (ev) {
    var p = pos(ev); if (!inside(p.nx, p.ny)) { ptr = null; request(); return; } ptr = p; request();
    if (!reduce && ev.pointerType !== 'touch') tilt.style.transform = 'rotateX(' + ((0.5 - p.ny) * 10).toFixed(2) + 'deg) rotateY(' + ((p.nx - 0.5) * 12).toFixed(2) + 'deg)';
  });
  canvas.addEventListener('pointerdown', function (ev) { var p = pos(ev); if (!inside(p.nx, p.ny)) return; ptr = p; ripples.push({ x: p.x, y: p.y, r: 0, a: 0.9 }); request(); });
  function leave() { ptr = null; tilt.style.transform = ''; request(); }
  canvas.addEventListener('pointerleave', leave); canvas.addEventListener('pointerup', function (ev) { if (ev.pointerType === 'touch') leave(); }); canvas.addEventListener('pointercancel', leave);

  if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { visible = es[0].isIntersecting; if (visible) { size(); request(); } }, { threshold: 0.05 }).observe(canvas);
  else { visible = true; request(); }
  window.addEventListener('resize', size);
  window.addEventListener('claritas:route', function (ev) { if (ev.detail === 'home') { size(); request(); } });
  size();
  /* seed a gentle demo state so the panel is not empty at rest */
  for (var k = 0; k < e.length; k++) { var r0 = Math.floor(k / COLS), c0 = k % COLS; var d0 = Math.hypot(c0 - 9, r0 - 2); if (ok[k] && d0 < 3.6) e[k] = Math.max(0, 0.9 - d0 * 0.24); }
  if (W) draw(0);
})();
