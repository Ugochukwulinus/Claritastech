/* Inertial smooth scrolling (the glide you feel on iOS and macOS) for mouse wheels and the keyboard.
   - Touch devices keep their native momentum scrolling, which is already the iOS feel.
   - Off for visitors who ask for reduced motion.
   - Anything that scrolls inside itself (the assistant chat, text boxes, the Space view) is left alone.
   - Native scroll changes (scrollbar drag, anchors, route changes) are picked up and the glide re-syncs. */
(function () {
  'use strict';
  var root = document.documentElement;
  var fine = window.matchMedia('(pointer:fine)').matches, reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function max() { return Math.max(0, root.scrollHeight - window.innerHeight); }
  function clamp(v) { return Math.max(0, Math.min(max(), v)); }
  var cur = window.scrollY, target = cur, last = cur, raf = 0, EASE = 0.11;

  function scrollTo(y, instant) {
    target = clamp(y);
    if (instant || !on) { cur = target; last = cur; window.scrollTo(0, cur); return; }
    kick();
  }
  window.ClaritasScroll = { to: function (y) { scrollTo(y); }, toEl: function (el, off) { if (el) scrollTo(el.getBoundingClientRect().top + window.scrollY - (off || 0)); } };
  var on = fine && !reduce;
  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('[data-scroll-to]'); if (!t) return;
    var el = document.getElementById(t.getAttribute('data-scroll-to')); if (!el) return;
    e.preventDefault(); var h = document.getElementById('site-header');
    window.ClaritasScroll.toEl(el, (h ? h.offsetHeight : 0) - 1);
  });
  if (!on) return;

  function step() {
    raf = 0;
    var d = target - cur;
    if (Math.abs(d) < 0.4) { cur = target; } else { cur += d * EASE; }
    last = cur; window.scrollTo(0, cur);
    if (cur !== target) raf = requestAnimationFrame(step);
  }
  function kick() { if (!raf) raf = requestAnimationFrame(step); }

  /* scroll changes we did not cause (scrollbar, anchors, route change): adopt them */
  window.addEventListener('scroll', function () {
    if (Math.abs(window.scrollY - last) > 1.5) { cur = target = last = window.scrollY; }
  }, { passive: true });

  function locked() { var sp = document.getElementById('space'); return (sp && !sp.hidden) || getComputedStyle(root).overflow === 'hidden' || getComputedStyle(document.body).overflow === 'hidden'; }
  function innerScroller(el, dy) {
    for (; el && el !== document.body && el !== root; el = el.parentElement) {
      var cs = getComputedStyle(el), oy = cs.overflowY;
      if ((oy === 'auto' || oy === 'scroll') && el.scrollHeight > el.clientHeight + 1) {
        if (dy < 0 && el.scrollTop > 0) return true; if (dy > 0 && el.scrollTop + el.clientHeight < el.scrollHeight - 1) return true;
      }
      if (el.tagName === 'TEXTAREA') return true;
    }
    return false;
  }
  window.addEventListener('wheel', function (e) {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || Math.abs(e.deltaX) > Math.abs(e.deltaY) || locked()) return;
    if (innerScroller(e.target, e.deltaY)) return;
    var dy = e.deltaMode === 1 ? e.deltaY * 18 : e.deltaMode === 2 ? e.deltaY * window.innerHeight : e.deltaY;
    e.preventDefault();
    if (Math.abs(window.scrollY - last) > 1.5) cur = target = last = window.scrollY;
    target = clamp(target + dy); kick();
  }, { passive: false });

  window.addEventListener('keydown', function (e) {
    if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || locked()) return;
    var a = document.activeElement, tag = a && a.tagName;
    if (a && a !== document.body && a.id !== 'main-content' && (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || tag === 'BUTTON' || tag === 'A' || a.isContentEditable || tag === 'SUMMARY')) return;
    var k = e.key, v = window.innerHeight, d = 0;
    if (k === 'ArrowDown') d = 70; else if (k === 'ArrowUp') d = -70; else if (k === 'PageDown' || (k === ' ' && !e.shiftKey)) d = v * 0.88; else if (k === 'PageUp' || (k === ' ' && e.shiftKey)) d = -v * 0.88;
    else if (k === 'Home') { e.preventDefault(); scrollTo(0); return; } else if (k === 'End') { e.preventDefault(); scrollTo(max()); return; } else return;
    e.preventDefault(); if (Math.abs(window.scrollY - last) > 1.5) cur = target = last = window.scrollY; target = clamp(target + d); kick();
  });
  window.addEventListener('resize', function () { target = clamp(target); });
})();
