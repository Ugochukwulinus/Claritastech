/* Claritas site: routing with spatial transitions, theme, tilt, reveal, space view, flip cards, gallery, clips, quote form */
(function () {
  'use strict';
  var D = window.CLARITAS;
  var root = document.documentElement;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, c) { return (c || document).querySelector(s); };
  var $$ = function (s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); };
  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };

  root.classList.add('js');
  if ('IntersectionObserver' in window && !reduce) root.classList.add('js-reveal');

  /* ---------- toast ---------- */
  var toastEl = $('#toast'), toastT;
  function toast(msg) {
    toastEl.textContent = msg; toastEl.hidden = false;
    clearTimeout(toastT); toastT = setTimeout(function () { toastEl.hidden = true; }, 2200);
  }

  /* ---------- theme ---------- */
  (function () {
    var saved = store.get('claritas-theme');
    if (saved === 'light' || saved === 'dark') root.setAttribute('data-theme', saved);
    $('#theme-toggle').addEventListener('click', function () {
      var attr = root.getAttribute('data-theme');
      var isDark = attr ? attr === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches;
      var next = isDark ? 'light' : 'dark';
      root.setAttribute('data-theme', next); store.set('claritas-theme', next);
    });
  })();

  /* ---------- reveal ---------- */
  var revealIO = null;
  if (root.classList.contains('js-reveal')) {
    revealIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('in'); revealIO.unobserve(en.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    $$('.reveal').forEach(function (el, i) { el.style.transitionDelay = ((i % 4) * 70) + 'ms'; revealIO.observe(el); });
    setTimeout(function () { $$('.reveal').forEach(function (el) { el.style.transitionDelay = ''; }); }, 1500);
  }

  /* ---------- header + progress ---------- */
  var header = $('#site-header'), bar = $('#scroll-progress'), ticking = false;
  function onScroll() {
    if (ticking) return; ticking = true;
    requestAnimationFrame(function () {
      var y = window.scrollY, max = document.documentElement.scrollHeight - window.innerHeight;
      header.classList.toggle('is-solid', y > 8);
      bar.style.transform = 'scaleX(' + (max > 0 ? Math.min(1, y / max) : 0).toFixed(4) + ')';
      ticking = false;
    });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);

  /* ---------- router ---------- */
  var order = D.routes.map(function (r) { return r.id; });
  var views = {}; order.forEach(function (id) { views[id] = $('#view-' + id); });
  var navLinks = $$('.main-nav a');
  var current = null, busy = false, pending = null, mainEl = $('#main-content');
  var pendingTab = null, pendingPreset = null, pendingFocus = null;
  function focusSection(id) { var t = document.getElementById(id); if (!t) return; var h = t.querySelector('.section-head') || t; /* wait for the page-turn animation to finish, it scales the view and skews measurements */ setTimeout(function () { var hd = document.getElementById('site-header'), off = (hd ? hd.offsetHeight : 70) + 56; /* +28 for the reveal slide-in */ if (window.ClaritasScroll && !reduce) window.ClaritasScroll.toEl(h, off); else window.scrollTo(0, Math.max(0, h.getBoundingClientRect().top + window.scrollY - off)); }, reduce ? 0 : 640); }

  function routeFromHash() { var h = location.hash.replace('#', ''); return order.indexOf(h) > -1 ? h : 'home'; }

  function setNav(id) {
    navLinks.forEach(function (a) { if (a.getAttribute('href') === '#' + id) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    document.body.setAttribute('data-route', id);
    var m = META[id]; if (m) { document.title = m[0]; var d = document.querySelector('meta[name="description"]'); if (d) d.setAttribute('content', m[1]); }
  }
  var META = {
    home: ['Claritas Technology | Solar, inverter and battery installation in Nigeria', 'Claritas Technology Limited (RC 9861806) installs solar, inverter and lithium battery systems for homes, shops and industrial sites in Nigeria, and also does electrical installation. Size your system and request a free quote.'],
    solutions: ['Solar solutions for homes and businesses | Claritas Technology', 'Residential and commercial solar, inverters, lithium batteries, maintenance and repairs from Claritas Technology Limited. Browse the products we install.'],
    calculator: ['Solar load calculator: size your inverter, battery and panels | Claritas Technology', 'Add the appliances you run and get an indicative inverter, battery and solar panel size with estimated backup time. Final sizing is confirmed after a site survey.'],
    projects: ['Solar installation projects and field clips | Claritas Technology', 'Real rooftop, carport, residential, commercial and battery-room installations by Claritas Technology Limited, with short clips from site.'],
    about: ['About Claritas Technology Limited (RC 9861806)', 'Claritas Technology Limited is a registered Nigerian solar installer with four commitments: expert technicians, quality components, guaranteed performance and dedicated support.'],
    quote: ['Request a free quote | Claritas Technology', 'Tell Claritas Technology your location and what you need. The form prepares a WhatsApp message to the team; nothing is sent until you press send.']
  };

  function afterShow(id) {
    window.dispatchEvent(new CustomEvent('claritas:route', { detail: id }));
    if (pendingTab && id === 'solutions') { selectTab(pendingTab); pendingTab = null; }
    if (pendingPreset && id === 'quote') { applyPreset(pendingPreset); pendingPreset = null; }
    window.dispatchEvent(new Event('scroll'));
  }

  function go(id) {
    if (id === current) { window.scrollTo(0, 0); return; }
    if (busy) { pending = id; return; }
    var prev = current ? views[current] : null, next = views[id];
    var dir = current ? (order.indexOf(id) > order.indexOf(current) ? 1 : -1) : 1;
    current = id; setNav(id);
    function swap() {
      if (prev) { prev.hidden = true; prev.getAnimations().forEach(function (a) { a.cancel(); }); }
      next.hidden = false; window.scrollTo(0, 0);
      if (prev && !reduce) {
        next.style.transformOrigin = '50% 50vh';
        var from = dir > 0 ? 'translateZ(200px) scale(1.03)' : 'translateZ(-240px) scale(.97)';
        next.animate([{ opacity: 0, transform: from }, { opacity: 1, transform: 'translateZ(0) scale(1)' }], { duration: 560, easing: 'cubic-bezier(.2,.8,.2,1)' });
      }
      afterShow(id);
      mainEl.focus({ preventScroll: true });
      if (pendingFocus) { focusSection(pendingFocus); pendingFocus = null; }
      busy = false;
      if (pending && pending !== current) { var p = pending; pending = null; go(p); } else pending = null;
    }
    if (!prev || reduce) { swap(); return; }
    busy = true;
    prev.style.transformOrigin = '50% ' + (window.scrollY + window.innerHeight / 2) + 'px';
    var to = dir > 0 ? 'translateZ(-260px) scale(.96)' : 'translateZ(220px) scale(1.04)';
    var anim = prev.animate([{ opacity: 1, transform: 'translateZ(0) scale(1)' }, { opacity: 0, transform: to }], { duration: 300, easing: 'cubic-bezier(.5,0,.9,.4)', fill: 'forwards' });
    anim.onfinish = swap; anim.oncancel = swap;
  }
  window.addEventListener('hashchange', function () { go(routeFromHash()); });

  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('[data-route-link]');
    if (!a) return;
    if (a.dataset.tab) pendingTab = a.dataset.tab;
    if (a.dataset.focus) pendingFocus = a.dataset.focus;
    if (a.dataset.preset || a.dataset.need) pendingPreset = { type: a.dataset.preset, need: a.dataset.need };
    var id = (a.getAttribute('href') || '').replace('#', '');
    if (id === current) { e.preventDefault(); window.scrollTo({ top: 0 }); if (pendingFocus) { focusSection(pendingFocus); pendingFocus = null; } if (pendingTab) { selectTab(pendingTab); pendingTab = null; } if (pendingPreset) { applyPreset(pendingPreset); pendingPreset = null; } }
  });

  /* ---------- tilt ---------- */
  var activeTilt = null;
  function resetTilt(el) { el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg'); el.classList.remove('is-tilting'); }
  if (!reduce) {
    document.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'touch') return;
      var el = e.target.closest && e.target.closest('[data-tilt],.flip-card');
      if (activeTilt && activeTilt !== el) resetTilt(activeTilt);
      activeTilt = el || null;
      if (!el) return;
      var r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      var max = el.classList.contains('tile') ? 9 : 7;
      el.style.setProperty('--ry', ((x - .5) * 2 * max).toFixed(2) + 'deg');
      el.style.setProperty('--rx', ((.5 - y) * 2 * max).toFixed(2) + 'deg');
      el.style.setProperty('--gx', (x * 100).toFixed(1) + '%'); el.style.setProperty('--gy', (y * 100).toFixed(1) + '%');
      el.classList.add('is-tilting');
    }, { passive: true });
    document.addEventListener('mouseleave', function () { if (activeTilt) { resetTilt(activeTilt); activeTilt = null; } });
  }

  /* ---------- space view ---------- */
  var space = $('#space'), world, spaceOpen = false, lastFocus = null;
  (function buildSpace() {
    var scene = $('#space-scene');
    world = document.createElement('div'); world.className = 'space-world';
    D.routes.forEach(function (r, i) {
      var a = document.createElement('a');
      a.className = 's-tile'; a.href = '#' + r.id; a.style.setProperty('--z', r.z + 'px'); a.style.setProperty('--i', i);
      a.style.backgroundImage = 'url(' + r.img + ')'; a.dataset.route = r.id;
      a.innerHTML = '<span class="s-text"><b>' + r.title + '</b><span>' + r.sub + '</span></span>';
      world.appendChild(a);
    });
    scene.appendChild(world);
  })();
  function openSpace() {
    if (spaceOpen) return; spaceOpen = true; lastFocus = document.activeElement;
    $$('.s-tile', world).forEach(function (t) { if (t.dataset.route === current) t.setAttribute('aria-current', 'page'); else t.removeAttribute('aria-current'); });
    space.classList.remove('is-flying'); space.hidden = false; document.body.style.overflow = 'hidden';
    ['#main-content', '#site-header', '.site-footer', '#wa-float'].forEach(function (s) { var n = $(s); if (n) n.inert = true; });
    $('#space-toggle').setAttribute('aria-expanded', 'true');
    $('#space-close').focus();
  }
  function closeSpace(restore) {
    if (!spaceOpen) return; spaceOpen = false; space.hidden = true; document.body.style.overflow = '';
    ['#main-content', '#site-header', '.site-footer', '#wa-float'].forEach(function (s) { var n = $(s); if (n) n.inert = false; });
    $('#space-toggle').setAttribute('aria-expanded', 'false');
    if (restore !== false && lastFocus) lastFocus.focus();
  }
  $('#space-toggle').addEventListener('click', openSpace);
  $('#space-close').addEventListener('click', function () { closeSpace(); });
  space.addEventListener('mousemove', function (e) {
    if (reduce) return;
    world.style.setProperty('--wx', (((e.clientX / window.innerWidth) - .5) * 12).toFixed(2) + 'deg');
    world.style.setProperty('--wy', ((.5 - (e.clientY / window.innerHeight)) * 9).toFixed(2) + 'deg');
  });
  world.addEventListener('click', function (e) {
    var t = e.target.closest('.s-tile'); if (!t) return; e.preventDefault();
    var id = t.dataset.route;
    if (reduce) { closeSpace(false); location.hash = '#' + id; return; }
    space.classList.add('is-flying');
    setTimeout(function () { closeSpace(false); if (id === current) window.scrollTo(0, 0); else location.hash = '#' + id; }, 480);
  });
  space.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { closeSpace(); return; }
    if (e.key === 'Tab') {
      var f = $$('.s-tile,#space-close', space), i = f.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) { f[f.length - 1].focus(); e.preventDefault(); }
      else if (!e.shiftKey && i === f.length - 1) { f[0].focus(); e.preventDefault(); }
    }
  });

  /* ---------- tabs (solutions) ---------- */
  var tabs = $$('.tab');
  function selectTab(which) {
    tabs.forEach(function (t) {
      var on = t.id === 'tab-' + which;
      t.classList.toggle('is-on', on); t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1;
      var p = $('#' + t.getAttribute('aria-controls')); p.hidden = !on; p.classList.toggle('is-on', on);
    });
  }
  tabs.forEach(function (t, i) {
    t.addEventListener('click', function () { selectTab(t.id.replace('tab-', '')); });
    t.addEventListener('keydown', function (e) {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      var n = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length]; n.focus(); selectTab(n.id.replace('tab-', ''));
    });
  });

  /* ---------- flip cards ---------- */
  (function () {
    var grid = $('#flip-grid');
    D.products.forEach(function (p, i) {
      var el = document.createElement('div'); el.className = 'flip-card reveal';
      el.innerHTML =
        '<div class="flip-inner">' +
        '<button class="face front" type="button" aria-label="Flip the card to read about the ' + p.brand + ' ' + p.name + '">' +
        '<img src="' + p.img + '" alt="" loading="lazy" style="object-position:' + p.pos + '">' +
        '<span class="f-flip" aria-hidden="true"><svg width="14" height="14" viewBox="0 0 24 24"><path d="M4 12a8 8 0 0 1 14-5.3M20 12a8 8 0 0 1-14 5.3M18 3v4h-4M6 21v-4h4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>Flip</span>' +
        '<span class="f-cap"><b>' + p.brand + '</b><span>' + p.name + '</span></span></button>' +
        '<div class="face back" aria-hidden="true"><div><p class="eyebrow eyebrow-light" style="margin-bottom:6px">' + p.brand + '</p><h3>' + p.name + '</h3></div>' +
        '<dl><div><dt>What it does</dt><dd>' + p.what + '</dd></div><div><dt>Where we use it</dt><dd>' + p.where + '</dd></div></dl>' +
        '<div class="back-actions"><a class="btn btn-sun" href="#quote" data-route-link data-need="' + p.preset + '">Ask about this</a><button class="btn btn-ghost-light flip-back" type="button">Flip back</button></div></div>' +
        '</div>';
      var front = $('.front', el), back = $('.back', el);
      back.inert = true;
      function flip(on) {
        el.classList.toggle('is-flipped', on); back.inert = !on; front.inert = on; back.setAttribute('aria-hidden', String(!on));
        (on ? $('.flip-back', el) : front).focus({ preventScroll: true });
      }
      front.addEventListener('click', function () { flip(true); });
      $('.flip-back', el).addEventListener('click', function () { flip(false); });
      grid.appendChild(el);
      if (revealIO) { el.style.transitionDelay = ((i % 3) * 80) + 'ms'; revealIO.observe(el); }
    });
  })();

  /* ---------- gallery + lightbox ---------- */
  var tagLabel = { rooftop: 'Rooftop array', residential: 'Residential', commercial: 'Commercial', rooms: 'Battery room' };
  var galleryEl = $('#gallery'), filtersEl = $('#filters'), countEl = $('#gallery-count');
  var shown = D.projects, activeFilter = 'all';

  function renderGallery() {
    shown = D.projects.filter(function (p) { return activeFilter === 'all' || p.tags.indexOf(activeFilter) > -1; });
    galleryEl.innerHTML = '';
    shown.forEach(function (p, i) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'g-item'; b.setAttribute('data-tilt', '');
      b.style.setProperty('--ar', p.ar); b.style.animationDelay = Math.min(i, 12) * 45 + 'ms';
      b.setAttribute('aria-label', 'Open photo: ' + p.title);
      b.innerHTML = '<span class="g-img"><img src="' + p.f + '" alt="' + p.title + '" loading="lazy"></span><span class="g-cap">' + p.title + '<small>' + (tagLabel[p.tags[0]] || '') + '</small></span>';
      b.addEventListener('click', function () { openLightbox(shown, i, b); });
      galleryEl.appendChild(b);
    });
    countEl.textContent = 'Showing ' + shown.length + ' of ' + D.projects.length + ' photos';
  }
  D.filters.forEach(function (f) {
    var b = document.createElement('button'); b.type = 'button'; b.className = 'fchip'; b.textContent = f.label;
    b.setAttribute('aria-pressed', f.id === 'all');
    b.addEventListener('click', function () {
      activeFilter = f.id; $$('.fchip', filtersEl).forEach(function (c) { c.setAttribute('aria-pressed', c === b); }); renderGallery();
    });
    filtersEl.appendChild(b);
  });
  renderGallery();

  var lb = $('#lightbox'), lbImg = $('#lb-img'), lbCap = $('#lb-cap'), lbList = [], lbIdx = 0, lbFocus = null;
  function paintLB() { var p = lbList[lbIdx]; lbImg.src = p.f; lbImg.alt = p.title; lbCap.textContent = p.title; }
  function openLightbox(list, i, trigger) {
    lbList = list; lbIdx = i; lbFocus = trigger || document.activeElement; paintLB(); lb.hidden = false; document.body.style.overflow = 'hidden';
    ['#main-content', '#site-header', '.site-footer', '#wa-float'].forEach(function (s) { var n = $(s); if (n) n.inert = true; });
    $('#lb-close').focus();
  }
  function closeLB() {
    lb.hidden = true; document.body.style.overflow = '';
    ['#main-content', '#site-header', '.site-footer', '#wa-float'].forEach(function (s) { var n = $(s); if (n) n.inert = false; });
    if (lbFocus) lbFocus.focus({ preventScroll: true });
  }
  function stepLB(d) { lbIdx = (lbIdx + d + lbList.length) % lbList.length; paintLB(); }
  $('#lb-close').addEventListener('click', closeLB);
  $('#lb-prev').addEventListener('click', function () { stepLB(-1); });
  $('#lb-next').addEventListener('click', function () { stepLB(1); });
  lb.addEventListener('click', function (e) { if (e.target === lb) closeLB(); });
  lb.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') closeLB(); else if (e.key === 'ArrowLeft') stepLB(-1); else if (e.key === 'ArrowRight') stepLB(1);
    else if (e.key === 'Tab') {
      var f = $$('#lb-close,#lb-prev,#lb-next', lb), i = f.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) { f[f.length - 1].focus(); e.preventDefault(); } else if (!e.shiftKey && i === f.length - 1) { f[0].focus(); e.preventDefault(); }
    }
  });

  /* ---------- home rail ---------- */
  (function () {
    var rail = $('#home-rail');
    D.projects.slice(0, 10).forEach(function (p, i) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'rail-item';
      b.innerHTML = '<img src="' + p.f + '" alt="" loading="lazy" width="750" height="1000"><span>' + p.title + '</span>';
      b.setAttribute('aria-label', 'Open photo: ' + p.title);
      b.addEventListener('click', function () { openLightbox(D.projects.slice(0, 10), i, b); });
      rail.appendChild(b);
    });
  })();

  /* ---------- clips ---------- */
  (function () {
    var wrap = $('#clips'), vids = [];
    D.clips.forEach(function (c) {
      var el = document.createElement('div'); el.className = 'clip';
      el.innerHTML = '<div class="phone"><video muted loop playsinline preload="none" poster="vid/' + c.f + '.webp" aria-label="' + c.title + '"><source src="vid/' + c.f + '.mp4" type="video/mp4"></video>' +
        '<button class="clip-play" type="button" aria-label="Play video: ' + c.title + '"></button></div><p class="clip-cap">' + c.title + '<small>' + c.sub + '</small></p>';
      var v = $('video', el), btn = $('.clip-play', el);
      var icons = { play: '<svg width="18" height="18" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" fill="currentColor"/></svg>', pause: '<svg width="18" height="18" viewBox="0 0 24 24"><path d="M7 5h4v14H7zM13 5h4v14h-4z" fill="currentColor"/></svg>' };
      btn.innerHTML = icons.play;
      var userPaused = false;
      function sync() { var p = !v.paused; btn.innerHTML = p ? icons.pause : icons.play; btn.setAttribute('aria-label', (p ? 'Pause video: ' : 'Play video: ') + c.title); }
      v.addEventListener('play', sync); v.addEventListener('pause', sync);
      btn.addEventListener('click', function () { if (v.paused) { userPaused = false; v.play().catch(function () {}); } else { userPaused = true; v.pause(); } });
      v._user = function () { return userPaused; };
      vids.push(v); wrap.appendChild(el);
    });
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (es) {
        es.forEach(function (en) {
          var v = en.target;
          if (en.isIntersecting && en.intersectionRatio > .6 && !reduce && !v._user()) v.play().catch(function () {});
          else if (!en.isIntersecting || en.intersectionRatio < .3) v.pause();
        });
      }, { threshold: [0, .3, .6, 1] });
      vids.forEach(function (v) { io.observe(v); });
    }
    function step(d) { wrap.scrollBy({ left: d * (wrap.querySelector('.clip').offsetWidth + 16), behavior: reduce ? 'auto' : 'smooth' }); }
    $('#clip-prev').addEventListener('click', function () { step(-1); });
    $('#clip-next').addEventListener('click', function () { step(1); });
    window.addEventListener('claritas:route', function (e) { if (e.detail !== 'projects') vids.forEach(function (v) { v.pause(); }); });
  })();

  /* ---------- copy buttons ---------- */
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-copy]'); if (!b) return;
    var text = b.getAttribute('data-copy');
    var done = function () { toast('Copied ' + text); };
    var fallback = function () {
      var s = b.parentNode.querySelector('.sel');
      if (s) { var r = document.createRange(); r.selectNodeContents(s); var sel = getSelection(); sel.removeAllRanges(); sel.addRange(r); }
      toast('Press and copy the selected number');
    };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done, fallback); else fallback();
  });

  /* ---------- quote form ---------- */
  var form = $('#quote-form'), resultBox = $('#quote-result'), preview = $('#msg-preview'), attachWrap = $('#attach-wrap'), attach = $('#q-attach');
  function applyPreset(p) {
    if (p.type) { var r = $('input[name=type][value="' + p.type + '"]'); if (r) r.checked = true; }
    if (p.need) {
      var legacy = { 'Maintenance or repair': 'Solar maintenance or repair' };
      var want = legacy[p.need] || p.need, sel = $('#q-need');
      if (sel && $$('option', sel).some(function (o) { return o.value === want; })) { sel.value = want; setErr('need', ''); }
    }
  }
  window.addEventListener('claritas:route', function (e) {
    if (e.detail !== 'quote') return;
    var s = window.ClaritasCalc && window.ClaritasCalc.summary();
    attachWrap.hidden = !s;
  });
  function setErr(id, msg) {
    var el = $('#e-' + id), inp = $('#q-' + id);
    el.hidden = !msg; el.textContent = msg || ''; inp.setAttribute('aria-invalid', msg ? 'true' : 'false');
    if (msg) inp.setAttribute('aria-describedby', 'e-' + id); else inp.removeAttribute('aria-describedby');
    return !msg;
  }
  var waLink = $('#wa-link');
  $('#q-need').addEventListener('change', function () { setErr('need', ''); });
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var name = $('#q-name').value.trim(), phone = $('#q-phone').value.trim(), loc = $('#q-loc').value.trim(), msg = $('#q-msg').value.trim();
    var ok = setErr('name', name.length < 2 ? 'Enter your name so we know who to ask for.' : '');
    ok = setErr('phone', phone.replace(/\D/g, '').length < 7 ? 'Enter a phone number we can reach, with at least 7 digits.' : '') && ok;
    ok = setErr('loc', loc.length < 2 ? 'Tell us the area and city of the site.' : '') && ok;
    var need = $('#q-need').value;
    ok = setErr('need', need ? '' : 'Choose the service you need so we can route your request.') && ok;
    if (!ok) { var first = form.querySelector('[aria-invalid="true"]'); if (first) first.focus(); return; }
    var type = (form.querySelector('input[name=type]:checked') || {}).value || '';
    var lines = ['Hello Claritas, I would like a free quote.', '', 'Name: ' + name, 'Phone: ' + phone, 'Location: ' + loc, 'Property: ' + type];
    lines.push('Service needed: ' + need);
    if (msg) lines.push('Notes: ' + msg);
    var s = window.ClaritasCalc && window.ClaritasCalc.summary();
    if (s && attach.checked) lines.push('', 'My calculator estimate: ' + s);
    var text = lines.join('\n');
    preview.textContent = text;
    waLink.href = 'https://wa.me/' + D.phone + '?text=' + encodeURIComponent(text);
    resultBox.hidden = false;
    resultBox.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'nearest' });
    $('h2', resultBox).setAttribute('tabindex', '-1'); $('h2', resultBox).focus({ preventScroll: true });
  });
  $('#copy-msg').addEventListener('click', function () {
    var t = preview.textContent;
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(function () { toast('Message copied'); }, function () { toast('Select the text and copy it'); });
    else toast('Select the text and copy it');
  });

  /* ---------- init ---------- */
  var start = routeFromHash();
  order.forEach(function (id) { views[id].hidden = id !== start; });
  current = start; setNav(start);
  afterShow(start);
  window.ClaritasApp = { toast: toast, go: function (id) { location.hash = '#' + id; }, reduce: reduce };
  onScroll();
})();
