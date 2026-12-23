/* =========================================================
   PV Pros NY — scroll scenes, animated logo, water splashes
   ========================================================= */
(() => {
  'use strict';
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const seg = (p, a, b) => clamp((p - a) / (b - a));
  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const easeOut = t => 1 - Math.pow(1 - t, 3);
  const backOut = t => { const c = 1.6; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };

  /* ---------------------------------------------------------
     1. LOGO — vector rebuild of the PV Pros mark
     --------------------------------------------------------- */
  /* The artwork is the ORIGINAL logo (assets/img/logo.jpg) cut into transparent
     layers by build/split_logo.py, so it looks exactly like the real mark.
     Each layer: [x, y, width, height] in the original 1920x1280 image. */
  const LOGO_DIR = new URL('../assets/img/logo/', (document.currentScript && document.currentScript.src) || location.href).href;
  const L = {
    grass: [1048, 56, 497, 520], v: [453, 543, 355, 483], p: [342, 323, 343, 433],
    chim: [688, 237, 106, 103], roof: [681, 137, 559, 309], win: [895, 368, 119, 114],
    wave: [601, 430, 857, 414], pros: [716, 839, 719, 190], tag: [203, 1102, 1515, 78]
  };
  const lay = (n, cls = 'lg-' + n) => {
    const [x, y, w, h] = L[n];
    return `<image class="${cls}" href="${LOGO_DIR}${n}.webp" x="${x}" y="${y}" width="${w}" height="${h}"/>`;
  };
  let uid = 0;
  function logoSVG(variant) {
    const id = 'pv' + (++uid);
    const mini = variant === 'mini';
    const vb = mini ? '330 44 1228 998' : '186 40 1548 1176';
    const art = `
      <g class="lg-grass">${lay('grass', '')}</g>
      ${lay('roof')}${lay('chim')}${lay('win')}${lay('p')}${lay('v')}
      <g class="lg-wave"><g class="lg-wave-move">${lay('wave', '')}</g></g>
      ${lay('pros')}`;
    const tag = mini ? '' : lay('tag');
    const sheen = mini ? '' : `
      <g class="lg-sheen" mask="url(#${id}m)" pointer-events="none"><g transform="skewX(-22)"><rect x="0" y="0" width="420" height="1280" fill="url(#${id}s)"/></g></g>`;
    return `<svg class="pvlogo" viewBox="${vb}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="PV Pros — Pool + Spa + Home + Lawn">
      <defs>
        <linearGradient id="${id}s" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".75"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
        <filter id="${id}f"><feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 1 0"/></filter>
        <mask id="${id}m" maskUnits="userSpaceOnUse" x="0" y="0" width="1920" height="1280"><g filter="url(#${id}f)"><use href="#${id}a"/></g></mask>
      </defs>
      <g id="${id}a">${art}</g>${tag}${sheen}
    </svg>`;
  }
  document.querySelectorAll('[data-logo]').forEach(el => {
    el.outerHTML = logoSVG(el.dataset.logo);
  });
  const heroSVG = document.querySelector('#tilt .pvlogo');
  const tiltBox = document.getElementById('tilt');
  // Phones: the glow and shine are pre-rendered images (build/logo_fx.py) instead of an
  // animated drop-shadow + SVG mask filter, which made the phone redraw the logo every frame.
  if (heroSVG && matchMedia('(max-width:700px)').matches) {
    const im = n => `<img src="${LOGO_DIR}${n}.webp" alt="" decoding="async">`;
    heroSVG.insertAdjacentHTML('beforebegin', `<div class="lg-glowbox" aria-hidden="true">${im('glow-a')}${im('glow-b')}</div>`);
    const m = `url(${LOGO_DIR}mask.webp)`;
    heroSVG.insertAdjacentHTML('afterend', `<div class="lg-shine" aria-hidden="true" style="-webkit-mask-image:${m};mask-image:${m}"><i></i></div>`);
    tiltBox.classList.add('fx');
    if (reduce) tiltBox.classList.add('lit');
  }
  if (heroSVG && !reduce) {
    // Hold the hero logo hidden until every layer has loaded, then play the build-in.
    heroSVG.classList.add('wait');
    const go = () => { heroSVG.classList.remove('wait'); heroSVG.classList.add('play'); tiltBox.classList.add('lit'); };
    Promise.all(Object.keys(L).map(n => new Promise(res => {
      const im = new Image(); im.onload = im.onerror = res; im.src = LOGO_DIR + n + '.webp';
    }))).then(go);
    setTimeout(go, 1500);
  }

  /* ---------------------------------------------------------
     2. SPLASH ENGINE — droplets, ripples, drops on the "lens"
     --------------------------------------------------------- */
  const cv = document.getElementById('splash');
  const ctx = cv.getContext('2d');
  let W = 0, H = 0, DPR = 1;
  const drops = [], rings = [], lens = [];
  let flash = 0, running = false;

  function size() {
    DPR = Math.min(window.devicePixelRatio || 1, innerWidth < 700 ? 1.5 : 2);
    W = innerWidth; H = innerHeight;
    cv.width = W * DPR; cv.height = H * DPR;
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
  }
  size();

  function burst(x, y, power = 1) {
    if (reduce) return;
    const sp = Math.sqrt(power);
    const n = Math.round(55 * power);
    for (let i = 0; i < n && drops.length < 1400; i++) {
      const a = -Math.PI / 2 + (Math.random() - .5) * Math.PI * 1.05;
      const s = (2.5 + Math.random() * 8.5) * sp;
      drops.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, r: .7 + Math.random() * 2.4 * Math.min(power, 2.2), life: 0, max: 55 + Math.random() * 55 });
    }
    // the crown — big, near-vertical droplets
    for (let i = 0; i < 10 * power; i++) {
      const a = -Math.PI / 2 + (Math.random() - .5) * .7;
      const s = (7 + Math.random() * 8) * sp;
      drops.push({ x: x + (Math.random() - .5) * 30 * sp, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, r: 2 + Math.random() * 3 * Math.min(power, 2), life: 0, max: 80 + Math.random() * 40 });
    }
    rings.push({ x, y, r: 6, max: 90 * sp, a: .9 });
    rings.push({ x, y, r: 2, max: 60 * sp, a: .7, d: 8 });
    kick();
  }

  function lensSplash(count = 18) {
    if (reduce) return;
    for (let i = 0; i < count; i++) {
      setTimeout(() => {
        lens.push({
          x: Math.random() * W, y: Math.random() * H * .85,
          r: 6 + Math.pow(Math.random(), 2) * 38, vy: 0, life: 0,
          max: 220 + Math.random() * 200, hold: 30 + Math.random() * 90
        });
        kick();
      }, Math.random() * 450);
    }
  }

  // <html data-water="dive"> (Thanksgiving edition): keep only the big "Dive in" splash,
  // no drops left on the screen and no other splashes, so the falling leaves are the star.
  const DIVE_ONLY = document.documentElement.dataset.water === 'dive';
  function bigSplash(x, y) {
    burst(x, y, 3.4);
    setTimeout(() => { burst(x - W * .18, y + 20, 1.6); burst(x + W * .18, y + 20, 1.6); }, 110);
    if (!DIVE_ONLY) setTimeout(() => lensSplash(W < 700 ? 12 : 22), 260);
    flash = 1;
  }

  function kick() { if (!running) { running = true; requestAnimationFrame(tick); } }

  function tick() {
    ctx.clearRect(0, 0, W, H);

    if (flash > 0) {
      ctx.fillStyle = `rgba(170,220,255,${flash * .22})`;
      ctx.fillRect(0, 0, W, H);
      flash = Math.max(0, flash - .06);
    }

    // ripples
    for (let i = rings.length - 1; i >= 0; i--) {
      const g = rings[i];
      if (g.d) { g.d--; continue; }
      g.r += (g.max - g.r) * .06 + .6; g.a *= .955;
      ctx.strokeStyle = `rgba(190,232,255,${g.a})`;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.ellipse(g.x, g.y, g.r, g.r * .28, 0, 0, Math.PI * 2); ctx.stroke();
      if (g.a < .03) rings.splice(i, 1);
    }

    // droplets
    for (let i = drops.length - 1; i >= 0; i--) {
      const d = drops[i];
      d.vy += .33; d.vx *= .992; d.x += d.vx; d.y += d.vy; d.life++;
      const a = 1 - d.life / d.max;
      if (a <= 0 || d.y > H + 40) { drops.splice(i, 1); continue; }
      const sp = Math.hypot(d.vx, d.vy);
      ctx.save();
      ctx.translate(d.x, d.y);
      ctx.rotate(Math.atan2(d.vy, d.vx));
      ctx.globalAlpha = a;
      ctx.fillStyle = '#c7ebff';
      ctx.strokeStyle = 'rgba(20,110,200,.55)';
      ctx.lineWidth = .8;
      ctx.beginPath(); ctx.ellipse(0, 0, d.r + sp * .32, d.r, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(d.r * .3, -d.r * .35, d.r * .35, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
    ctx.globalAlpha = 1;

    // drops sitting on the "camera lens", sliding down
    for (let i = lens.length - 1; i >= 0; i--) {
      const l = lens[i];
      l.life++;
      if (l.life > l.hold) { l.vy = Math.min(l.vy + .025, 1.6 + l.r * .02); l.y += l.vy; }
      const grow = easeOut(clamp(l.life / 10));
      const a = Math.min(grow, 1 - seg(l.life, l.max - 60, l.max));
      if (l.life >= l.max) { lens.splice(i, 1); continue; }
      const r = l.r * grow;
      ctx.globalAlpha = a;
      // trail
      if (l.life > l.hold) {
        const tg = ctx.createLinearGradient(l.x, l.y - r * 5, l.x, l.y);
        tg.addColorStop(0, 'rgba(200,235,255,0)'); tg.addColorStop(1, 'rgba(200,235,255,.18)');
        ctx.fillStyle = tg;
        ctx.fillRect(l.x - r * .35, l.y - r * 5, r * .7, r * 5);
      }
      const g = ctx.createRadialGradient(l.x - r * .2, l.y - r * .25, r * .1, l.x, l.y, r);
      g.addColorStop(0, 'rgba(255,255,255,.06)');
      g.addColorStop(.72, 'rgba(210,238,255,.16)');
      g.addColorStop(.92, 'rgba(255,255,255,.55)');
      g.addColorStop(1, 'rgba(0,40,90,.35)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.ellipse(l.x, l.y, r, r * 1.08, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,.85)';
      ctx.beginPath(); ctx.ellipse(l.x - r * .38, l.y - r * .42, r * .18, r * .12, -.6, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(0,30,70,.25)'; ctx.lineWidth = Math.max(1, r * .08);
      ctx.beginPath(); ctx.arc(l.x, l.y, r * .9, .3, Math.PI - .3); ctx.stroke();
    }
    ctx.globalAlpha = 1;

    if (drops.length || rings.length || lens.length || flash > 0) requestAnimationFrame(tick);
    else { running = false; ctx.clearRect(0, 0, W, H); }
  }

  // wave position on screen (for logo splashes)
  function waveScreenPoint(svg, vx = 340, vy = 250) {
    const r = svg.getBoundingClientRect();
    return { x: r.left + vx / 640 * r.width, y: r.top + vy / 475 * r.height, s: r.width / 640 };
  }

  if (heroSVG && !reduce && !DIVE_ONLY) {
    setTimeout(() => {
      const p = waveScreenPoint(heroSVG, 470, 215);
      burst(p.x, p.y, 1.5 * Math.max(.6, p.s));
      const q = waveScreenPoint(heroSVG, 260, 240);
      setTimeout(() => burst(q.x, q.y, .9 * Math.max(.6, p.s)), 180);
    }, 1750);
    // idle splashes off the wave crest while the logo is on screen
    setInterval(() => {
      if (document.hidden || heroP > .2) return;
      const p = waveScreenPoint(heroSVG, 480 + Math.random() * 30, 200);
      burst(p.x, p.y, (.45 + Math.random() * .5) * Math.max(.6, p.s));
    }, 2600);
  }

  // tap anywhere (not on a control) for a splash
  document.addEventListener('pointerdown', e => {
    if (DIVE_ONLY || e.target.closest('a,button,input,.ba,.nav')) return;
    burst(e.clientX, e.clientY, .9);
  });

  /* ---------------------------------------------------------
     3. SCROLL SCENES
     --------------------------------------------------------- */
  const $ = s => document.querySelector(s);
  let heroP = 0;

  const hero = {
    el: $('#hero'), logo: $('#heroLogo'), media: $('.hero-media'), img: $('.hero-media img'),
    copy: $('.hero-copy'), hint: $('.scroll-hint'), aurora: $('.hero-aurora'),
    update(p) {
      heroP = p;
      const lp = ease(seg(p, 0, .45));
      this.logo.style.transform = `translate(-50%, calc(-50% - ${lp * 20}vh)) scale(${1 - lp * .55})`;
      this.logo.style.opacity = 1 - seg(p, .2, .42);
      this.logo.classList.toggle('off', p > .43);
      this.aurora.classList.toggle('off', p > .56);
      const m = ease(seg(p, .1, .62));
      const iv = (1 - m);
      this.media.style.opacity = seg(p, .06, .2);
      this.media.style.clipPath = `inset(${iv * 26}% ${iv * 30}% ${iv * 26}% ${iv * 30}% round ${iv * 40}px)`;
      this.img.style.transform = `scale(${1.3 - .3 * m})`;
      const c = easeOut(seg(p, .58, .8));
      this.copy.style.opacity = c;
      this.copy.style.transform = `translateY(${(1 - c) * 60}px)`;
      this.copy.style.pointerEvents = c > .5 ? 'auto' : 'none';
      this.hint.style.opacity = 1 - seg(p, 0, .05);
      this.aurora.style.opacity = .75 * (1 - seg(p, .15, .55));
    }
  };

  // word-by-word reveal (homepage)
  let words = null;
  const wordsEl = $('#words');
  if (wordsEl) {
    const HL = new Set(['dream', 'outdoor', 'space', 'family.', 'family']);
    wordsEl.innerHTML = wordsEl.textContent.trim().split(/\s+/).map(w => `<span class="${HL.has(w.toLowerCase()) ? 'hl' : ''}">${w}</span>`).join(' ');
    const wordSpans = [...wordsEl.children];
    words = {
      el: wordsEl.closest('.scene'),
      update(p) {
        const k = seg(p, .05, .85) * wordSpans.length;
        wordSpans.forEach((s, i) => s.classList.toggle('on', i < k));
      }
    };
  }

  const dive = {
    el: $('#dive'), bg: $('.dive-bg'), title: $('#diveTitle'), water: $('.dive-water'), after: $('#diveAfter'), fired: false,
    update(p) {
      const s = seg(p, .15, .45);
      this.bg.style.transform = `scale(${1.35 - .35 * seg(p, 0, 1)})`;
      const bright = .28 + .55 * seg(p, .3, .6);
      // Phones: fade over the black section instead of re-blurring a full-screen photo every frame.
      if (innerWidth < 700) this.bg.style.opacity = bright;
      else this.bg.style.filter = `brightness(${bright}) blur(${(1 - seg(p, .26, .42)) * 10}px)`;
      this.title.style.transform = `translate(-50%,-50%) scale(${1 + ease(s) * 3.2})`;
      this.title.style.opacity = 1 - seg(p, .28, .44);
      this.water.style.opacity = seg(p, .28, .36) * (1 - seg(p, .45, .65));
      const a = easeOut(seg(p, .55, .78));
      this.after.style.opacity = a;
      this.after.style.transform = `translateY(${(1 - a) * 60}px)`;
      if (p > .3 && p < .7 && !this.fired) { this.fired = true; bigSplash(W / 2, H * .66); }
      if (p < .12) this.fired = false;
    }
  };

  // horizontal service track (homepage)
  const track = $('#hTrack');
  const hs = track ? {
    el: $('#outdoor'), dist: 0,
    measure() {
      this.dist = Math.max(0, track.scrollWidth - innerWidth);
      this.el.style.height = (this.dist * .55 + innerHeight * 1.15) + 'px';
    },
    update(p) { track.style.transform = `translateX(${-ease(seg(p, .05, .95)) * this.dist}px)`; }
  } : null;

  // house build (homepage)
  let house = null;
  const houseSvg = $('#house');
  if (houseSvg) {
    const houseEl = houseSvg.closest('.scene');
    const houseHead = $('#houseHead');
    const roomLis = [...document.querySelectorAll('#roomList li')];
    const roomGs = [...houseEl.querySelectorAll('.h-rooms .room')];
    const pins = [...houseEl.querySelectorAll('.pin')];
    const bar = $('#houseBar');
    const heads = [
      [0, 'It starts with a<br>solid foundation.'],
      [.16, 'Framed with care.<br>Built to last.'],
      [.36, 'A home that<br>feels like yours.'],
      [.5, 'Then we remodel,<br>room by room.']
    ];
    let curHead = -1;
    house = {
      el: houseEl,
      update(p) {
        const st = houseEl.style;
        st.setProperty('--found', easeOut(seg(p, 0, .08)));
        st.setProperty('--frame', seg(p, .06, .18));
        st.setProperty('--walls', ease(seg(p, .16, .26)));
        st.setProperty('--roof', backOut(seg(p, .24, .34)));
        st.setProperty('--win', seg(p, .32, .4));
        st.setProperty('--lit', seg(p, .4, .46));
        st.setProperty('--cut', ease(seg(p, .5, .6)));
        bar.style.transform = `scaleX(${p})`;

        let hi = 0; heads.forEach((h, i) => { if (p >= h[0]) hi = i; });
        if (hi !== curHead) { curHead = hi; houseHead.innerHTML = heads[hi][1]; }

        let room = null;
        if (p >= .6) room = p < .7 ? 'kitchen' : p < .8 ? 'bath' : p < .9 ? 'living' : 'basement';
        houseEl.classList.toggle('focus', !!room);
        roomGs.forEach(g => g.classList.toggle('on', g.dataset.room === room));
        pins.forEach(g => g.classList.toggle('on', g.dataset.room === room));
        roomLis.forEach(li => li.classList.toggle('on', li.dataset.room === room));
      }
    };
  }

  const baFrame = $('#baFeature');
  const ba = {
    el: $('#transformations'), fired: false,
    update(p) {
      const t = ease(seg(p, .18, .8));
      baFrame.style.setProperty('--pos', (100 - t * 100).toFixed(2));
      baFrame.style.transform = `scale(${.88 + .12 * easeOut(seg(p, 0, .2))})`;
      if (t > .98 && !this.fired && !DIVE_ONLY) {
        this.fired = true;
        const r = baFrame.getBoundingClientRect();
        burst(r.left + r.width * .5, r.top + r.height * .55, 1.4);
      }
      if (t < .5) this.fired = false;
    }
  };

  // inner-page hero: photo card grows to full screen, title lifts away
  const subnav = $('#subnav');
  const phEl = $('[data-scene="phero"]');
  const phero = phEl ? {
    el: phEl, media: phEl.querySelector('.phero-media'), img: phEl.querySelector('.phero-media img'),
    top: phEl.querySelector('.phero-top'), bottom: phEl.querySelector('.phero-bottom'), shade: phEl.querySelector('.phero-shade'),
    update(p) {
      heroP = p;
      const m = ease(seg(p, 0, .55));
      const iv = 1 - m;
      const mob = innerWidth < 700;
      this.media.style.clipPath = `inset(${iv * (mob ? 44 : 40)}% ${iv * (mob ? 4 : 7)}% ${iv * 4}% ${iv * (mob ? 4 : 7)}% round ${iv * 32}px)`;
      // keep the photo centered inside the starting card, then settle as it grows
      this.img.style.transform = `translateY(${iv * (mob ? 20 : 18)}vh) scale(${1.25 - .25 * m})`;
      this.shade.style.opacity = m;
      const t = seg(p, 0, .5);
      this.top.style.transform = `translateY(${-t * 14}vh) scale(${1 - t * .25})`;
      this.top.style.opacity = 1 - seg(p, .3, .55);
      const b = easeOut(seg(p, .5, .78));
      this.bottom.style.opacity = b;
      this.bottom.style.transform = `translateY(${(1 - b) * 50}px)`;
      this.bottom.style.pointerEvents = b > .5 ? 'auto' : 'none';
      if (subnav) subnav.classList.toggle('show', p >= .99);
    }
  } : null;
  if (phEl && subnav) {
    window.addEventListener('scroll', () => {
      const r = phEl.getBoundingClientRect();
      subnav.classList.toggle('show', r.bottom < 60);
    }, { passive: true });
  }

  // zoom bands: rounded card grows to full bleed
  const zooms = [...document.querySelectorAll('[data-scene="zoom"]')].map(el => ({
    el, frame: el.querySelector('.zoom-frame'), img: el.querySelector('img'), cap: el.querySelector('.zoom-cap'),
    update(p) {
      const m = ease(seg(p, 0, .6));
      const iv = 1 - m;
      this.frame.style.clipPath = `inset(${iv * 14}% ${iv * 12}% ${iv * 14}% ${iv * 12}% round ${iv * 36}px)`;
      this.img.style.transform = `scale(${1.2 - .2 * m})`;
      if (this.cap) { const c = seg(p, .55, .8); this.cap.style.opacity = c; this.cap.style.transform = `translateY(${(1 - c) * 30}px)`; }
    }
  }));

  const scenes = [hero, words, dive, hs, house, ba, phero, ...zooms].filter(s => s && s.el);

  function progressOf(el) {
    const r = el.getBoundingClientRect();
    const total = r.height - innerHeight;
    if (r.bottom < -50 || r.top > innerHeight + 50) return null;
    return total > 0 ? clamp(-r.top / total) : 0;
  }

  let ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      for (const s of scenes) {
        const p = progressOf(s.el);
        if (p !== null) s.update(p);
      }
    });
  }
  function onResize() { size(); if (hs) hs.measure(); onScroll(); }

  if (hs) hs.measure();
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onResize);
  window.addEventListener('load', onResize);
  scenes.forEach(s => s.update(progressOf(s.el) ?? 0));

  // splash when a pool-page call-to-action scrolls into view
  if (!reduce && !DIVE_ONLY) {
    const sio = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      const r = e.target.getBoundingClientRect();
      bigSplashLite(r.left + r.width / 2, Math.min(innerHeight * .8, r.top + r.height * .45));
      sio.unobserve(e.target);
    }), { threshold: .45 });
    document.querySelectorAll('[data-splash]').forEach(el => sio.observe(el));
  }
  function bigSplashLite(x, y) {
    burst(x, y, 2.2);
    setTimeout(() => { burst(x - W * .2, y + 10, 1); burst(x + W * .2, y + 10, 1); }, 120);
    setTimeout(() => lensSplash(W < 700 ? 6 : 10), 240);
  }

  /* ---------------------------------------------------------
     4. Hero logo 3D tilt
     --------------------------------------------------------- */
  const tilt = $('#tilt');
  if (tilt && !reduce && matchMedia('(pointer:fine)').matches) {
    window.addEventListener('pointermove', e => {
      if (heroP > .3) return;
      const x = e.clientX / innerWidth - .5, y = e.clientY / innerHeight - .5;
      tilt.style.transform = `rotateY(${x * 14}deg) rotateX(${-y * 12}deg)`;
    });
  }

  /* ---------------------------------------------------------
     5. Before/after drag sliders
     --------------------------------------------------------- */
  document.querySelectorAll('.ba').forEach(fig => {
    const inp = fig.querySelector('input');
    const set = () => fig.style.setProperty('--pos', inp.value);
    inp.addEventListener('input', set); set();
  });

  /* ---------------------------------------------------------
     6. Reveal on scroll + counters
     --------------------------------------------------------- */
  const io = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (!en.isIntersecting) return;
      en.target.classList.add('in');
      en.target.querySelectorAll('[data-count]').forEach(countUp);
      io.unobserve(en.target);
    });
  }, { threshold: .15, rootMargin: '0px 0px -40px 0px' });
  document.querySelectorAll('.reveal').forEach(el => io.observe(el));

  function countUp(el) {
    const to = +el.dataset.count, t0 = performance.now(), dur = 1600;
    if (reduce || !to) { el.textContent = to; return; }
    const step = now => {
      const t = clamp((now - t0) / dur);
      el.textContent = Math.round(easeOut(t) * to);
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  /* ---------------------------------------------------------
     7. Nav — burger, Apple-style flyouts, mobile accordions
     --------------------------------------------------------- */
  const nav = $('#nav'), burger = $('#burger');
  const closeMenu = () => { nav.classList.remove('open'); burger.setAttribute('aria-expanded', 'false'); document.body.style.overflow = ''; };
  burger.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    burger.setAttribute('aria-expanded', open);
    document.body.style.overflow = open ? 'hidden' : '';
  });
  document.querySelectorAll('#navLinks a').forEach(a => a.addEventListener('click', closeMenu));
  document.querySelectorAll('.fly-toggle').forEach(b => b.addEventListener('click', () => {
    const item = b.closest('.nav-item');
    const open = item.classList.toggle('open');
    b.setAttribute('aria-expanded', open);
  }));
  // desktop hover intent: dim the page while a flyout is open
  const items = document.querySelectorAll('.nav-item.has-fly');
  items.forEach(it => {
    let t;
    it.addEventListener('mouseenter', () => { clearTimeout(t); if (innerWidth > 980) { items.forEach(o => o !== it && o.classList.remove('hover')); it.classList.add('hover'); nav.classList.add('flying'); } });
    it.addEventListener('mouseleave', () => { t = setTimeout(() => { it.classList.remove('hover'); if (![...items].some(o => o.classList.contains('hover'))) nav.classList.remove('flying'); }, 120); });
    it.addEventListener('focusin', () => { if (innerWidth > 980) { it.classList.add('hover'); nav.classList.add('flying'); } });
    it.addEventListener('focusout', e => { if (!it.contains(e.relatedTarget)) { it.classList.remove('hover'); nav.classList.remove('flying'); } });
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { items.forEach(o => o.classList.remove('hover')); nav.classList.remove('flying'); closeMenu(); } });

  // mark current page in nav
  const here = location.pathname.replace(/index\.html$/, '');
  document.querySelectorAll('#navLinks a').forEach(a => {
    const p = new URL(a.href, location.href).pathname;
    if (p === here && p !== '/') a.setAttribute('aria-current', 'page');
  });

  /* ---------------------------------------------------------
     8. Inner-page widgets
     --------------------------------------------------------- */
  // team bios
  document.querySelectorAll('.bio-toggle').forEach(b => b.addEventListener('click', () => {
    const card = b.closest('.member');
    const open = card.classList.toggle('open');
    b.setAttribute('aria-expanded', open);
    b.innerHTML = open ? 'Less <span>−</span>' : 'More <span>+</span>';
  }));

  // serving-area search
  const ts = $('#townSearch');
  if (ts) {
    const lis = [...document.querySelectorAll('#towns li')], none = $('#townNone');
    ts.addEventListener('input', () => {
      const q = ts.value.trim().toLowerCase();
      let shown = 0;
      lis.forEach(li => { const m = !q || li.textContent.toLowerCase().includes(q); li.hidden = !m; li.classList.toggle('hit', !!q && m); shown += m; });
      none.hidden = shown > 0;
    });
  }

  // gallery lightbox
  const lb = $('#lightbox');
  if (lb) {
    const img = lb.querySelector('img');
    document.querySelectorAll('.ph').forEach(b => b.addEventListener('click', () => {
      img.src = b.dataset.full; lb.hidden = false; requestAnimationFrame(() => lb.classList.add('on'));
    }));
    const close = () => { lb.classList.remove('on'); setTimeout(() => { lb.hidden = true; }, 300); };
    lb.addEventListener('click', e => { if (e.target !== img) close(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && !lb.hidden) close(); });
  }

  // duplicate marquee content for a seamless loop
  document.querySelectorAll('.marquee-track, .ticker-track, .rv-track').forEach(t => { t.innerHTML += t.innerHTML; });

  /* ---------------------------------------------------------
     9. Reviews — read more, filters, featured slider
     --------------------------------------------------------- */
  document.querySelectorAll('.rv-more').forEach(b => b.addEventListener('click', () => {
    const card = b.closest('.rv');
    const open = card.classList.toggle('open');
    b.setAttribute('aria-expanded', open);
    b.textContent = open ? 'Show less' : 'Read more';
  }));

  const rvGrid = $('#rvGrid');
  if (rvGrid) {
    const cards = [...rvGrid.querySelectorAll('.rv')];
    document.querySelectorAll('.rv-chip').forEach(chip => chip.addEventListener('click', () => {
      document.querySelectorAll('.rv-chip').forEach(c => c.classList.toggle('on', c === chip));
      const f = chip.dataset.filter;
      cards.forEach(c => c.classList.toggle('hide', f !== 'all' && !c.dataset.cat.split(' ').includes(f)));
    }));
  }

  const feature = $('#rvFeature');
  if (feature) {
    const slides = [...feature.querySelectorAll('.rv-slide')], dots = [...feature.querySelectorAll('.rv-dots button')];
    let i = 0, timer;
    const show = n => {
      i = (n + slides.length) % slides.length;
      slides.forEach((s, k) => s.classList.toggle('on', k === i));
      dots.forEach((d, k) => d.classList.toggle('on', k === i));
    };
    const play = () => { clearInterval(timer); if (!reduce) timer = setInterval(() => show(i + 1), 6500); };
    dots.forEach((d, k) => d.addEventListener('click', () => { show(k); play(); }));
    feature.addEventListener('mouseenter', () => clearInterval(timer));
    feature.addEventListener('mouseleave', play);
    play();
  }

  // Jobber request form: it posts its height (e.g. "1830px") so the frame fits without a scrollbar
  const req = document.querySelector('.req-frame');
  if (req) addEventListener('message', e => {
    if (e.origin !== 'https://clienthub.getjobber.com' || e.source !== req.contentWindow) return;
    if (typeof e.data === 'string' && /^\d{3,5}px$/.test(e.data)) req.style.height = e.data;
  });

})();
