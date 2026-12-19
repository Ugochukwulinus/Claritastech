/* Hero sun placement and parallax, plus the product zoom loupe */
(function () {
  'use strict';
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  /* sun glow: sit exactly on the sun in the photograph, whatever the crop, then add a light pointer parallax */
  var bgIn = document.getElementById('hero-bg-in'), bgImg = document.getElementById('hero-bg-img'), sun = document.getElementById('hero-sun');
  if (bgIn && bgImg && sun) {
    var SUN = { full: [0.822, 0.391], crop: [0.713, 0.391] };
    function placeSun() {
      var iw = bgImg.naturalWidth, ih = bgImg.naturalHeight, W = bgImg.clientWidth, H = bgImg.clientHeight; if (!iw || !W) return;
      var pos = getComputedStyle(bgImg).objectPosition.split(' '), px = parseFloat(pos[0]) / 100, py = parseFloat(pos[1]) / 100;
      var f = /hero-bg-p/.test(bgImg.currentSrc) ? SUN.crop : SUN.full, sc = Math.max(W / iw, H / ih);
      var x = (W - iw * sc) * px + f[0] * iw * sc, y = (H - ih * sc) * py + f[1] * ih * sc;
      sun.style.left = (x / W * 100).toFixed(2) + '%'; sun.style.top = (y / H * 100).toFixed(2) + '%';
      var run = document.querySelector('.flow-list'); if (run) { run.style.setProperty('--run', Math.max(0, run.offsetHeight - 28) + 'px'); run.style.setProperty('--runx', Math.max(0, run.offsetWidth * 0.8 - 8) + 'px'); }
    }
    if (bgImg.complete) placeSun(); bgImg.addEventListener('load', placeSun);
    window.addEventListener('resize', placeSun); window.addEventListener('claritas:route', placeSun);
    var hero = bgIn.closest('.hero'), tx = 0, ty = 0, cx = 0, cy = 0, raf = 0;
    if (!reduce && window.matchMedia('(pointer:fine)').matches) {
      hero.addEventListener('pointermove', function (e) {
        var r = hero.getBoundingClientRect(); tx = ((e.clientX - r.left) / r.width - 0.5) * -26; ty = ((e.clientY - r.top) / r.height - 0.5) * -16;
        if (!raf) raf = requestAnimationFrame(step);
      });
      hero.addEventListener('pointerleave', function () { tx = 0; ty = 0; if (!raf) raf = requestAnimationFrame(step); });
      function step() { cx += (tx - cx) * 0.08; cy += (ty - cy) * 0.08; bgIn.style.setProperty('--px', cx.toFixed(2) + 'px'); bgIn.style.setProperty('--py', cy.toFixed(2) + 'px'); raf = (Math.abs(tx - cx) > 0.05 || Math.abs(ty - cy) > 0.05) ? requestAnimationFrame(step) : 0; }
    }
  }
  var xp = document.getElementById('xp'), lo = document.getElementById('loupe');
  if (xp && lo) {
    var im = xp.querySelector('img'), Z = 2.4;
    lo.style.backgroundImage = 'url("' + im.getAttribute('src') + '")';
    function mv(e) {
      var r = xp.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top, s = lo.offsetWidth;
      lo.style.transform = 'translate(' + (x - s / 2) + 'px,' + (y - s / 2) + 'px)';
      lo.style.backgroundSize = (r.width * Z) + 'px ' + (r.height * Z) + 'px';
      lo.style.backgroundPosition = (-(x * Z - s / 2)) + 'px ' + (-(y * Z - s / 2)) + 'px';
    }
    xp.addEventListener('pointerenter', function (e) { lo.classList.add('on'); mv(e); });
    xp.addEventListener('pointermove', mv);
    xp.addEventListener('pointerdown', function (e) { lo.classList.add('on'); mv(e); });
    xp.addEventListener('pointerleave', function () { lo.classList.remove('on'); });
    xp.addEventListener('pointerup', function (e) { if (e.pointerType === 'touch') lo.classList.remove('on'); });
    xp.addEventListener('pointercancel', function () { lo.classList.remove('on'); });
  }
})();
