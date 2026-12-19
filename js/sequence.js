/* Scroll-driven image sequence (story) and drag-to-spin product viewer (Blender render frames) */
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (id) { return document.getElementById(id); };
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function pad(n) { return String(n).padStart(3, '0'); }

  /* ================= story ================= */
  (function () {
    var story = $('story'), canvas = $('story-canvas'); if (!story || !canvas) return;
    var ctx = canvas.getContext('2d'), N = 120, frames = new Array(N), asked = {}, curP = 0, drawn = -1, running = false, near = false;
    var steps = Array.prototype.slice.call(document.querySelectorAll('#story-steps li')), fill = $('story-fill'), cue = $('story-cue');
    var curStep = -1;

    function ask(i) {
      if (asked[i]) return; asked[i] = true;
      var im = new Image(); im.decoding = 'async';
      im.onload = function () { frames[i] = im; if (nearest(Math.round(curP * (N - 1))) === i) draw(true); };
      im.src = 'seq/s' + pad(i + 1) + '.webp';
    }
    var loadQueue = [];
    (function build() {
      var coarse = [], rest = [];
      var c = navigator.connection || {}, lite = !!(window.innerWidth < 700 || c.saveData || /(^|-)(2g|3g)$/.test(c.effectiveType || ''));
      for (var i = 0; i < N; i++) { if (lite && i % 2 === 1 && i !== N - 1) continue; (i % 6 === 0 || i === N - 1 ? coarse : rest).push(i); }
      loadQueue = coarse.concat(rest);
    })();
    function pump(n) { for (var k = 0; k < n && loadQueue.length; k++) ask(loadQueue.shift()); if (loadQueue.length) setTimeout(function () { pump(6); }, 60); }

    function nearest(i) {
      for (var d = 0; d < N; d++) { if (frames[i - d]) return i - d; if (frames[i + d]) return i + d; }
      return -1;
    }
    function size() {
      var dpr = Math.min(window.devicePixelRatio || 1, 2), w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr);
      if (w && (canvas.width !== w || canvas.height !== h)) { canvas.width = w; canvas.height = h; drawn = -1; }
    }
    function draw(force) {
      var want = Math.round(curP * (N - 1)), use = nearest(want);
      if (use < 0 || (use === drawn && !force)) return;
      var im = frames[use], cw = canvas.width, ch = canvas.height, s = Math.max(cw / im.naturalWidth, ch / im.naturalHeight);
      var w = im.naturalWidth * s, h = im.naturalHeight * s;
      ctx.drawImage(im, (cw - w) / 2, (ch - h) / 2, w, h); drawn = use;
    }
    function progress() {
      var r = story.getBoundingClientRect(), pin = story.firstElementChild;
      var stick = pin ? (parseFloat(getComputedStyle(pin).top) || 0) : 0;
      var total = story.offsetHeight - (pin ? pin.offsetHeight : window.innerHeight);
      return total > 0 ? clamp((stick - r.top) / total, 0, 1) : 0;
    }
    function tick() {
      running = false;
      if (!near) return;
      var p = progress();
      curP += (p - curP) * (reduce ? 1 : 0.18);
      if (Math.abs(p - curP) < 0.0008) curP = p;
      draw(false);
      var st = curP < 0.34 ? 0 : curP < 0.67 ? 1 : 2;
      if (st !== curStep) { curStep = st; steps.forEach(function (li, i) { li.classList.toggle('is-on', i === st); }); }
      fill.style.transform = 'scaleX(' + curP.toFixed(4) + ')';
      if (cue) cue.style.opacity = curP > 0.04 ? 0 : 1;
      if (curP !== p) schedule();
    }
    function schedule() { if (!running) { running = true; requestAnimationFrame(tick); } }
    window.addEventListener('scroll', function () { if (near) schedule(); }, { passive: true });
    window.addEventListener('resize', function () { size(); schedule(); });

    function activate() { if (near) return; near = true; size(); pump(24); schedule(); }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es) {
        near = es[0].isIntersecting;
        if (near) { size(); if (loadQueue.length) pump(24); schedule(); }
      }, { rootMargin: '700px 0px 700px 0px' }).observe(story);
    } else activate();
    window.addEventListener('claritas:route', function (e) { if (e.detail === 'home') { size(); schedule(); } });
    ask(0); size();
  })();

})();
