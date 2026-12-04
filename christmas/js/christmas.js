/* =========================================================
   PV Pros NY â€” Christmas edition
   - greeting bar with a "days to Christmas" count
   - twinkling string lights hung under the nav
   - snowfall (scrolling = wind, the mouse nudges flakes, a tap throws sparkles)
   - homepage: scroll to light the Christmas tree, plus a live countdown
   ========================================================= */
(() => {
  'use strict';
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  /* ---------- countdown: Christmas, then the New Year ---------- */
  function countdown() {
    const now = new Date(), y = now.getFullYear();
    const xmas = new Date(y, 11, 25), after = new Date(y, 11, 26);
    if (now >= xmas && now < after) return { today: 'Merry Christmas!', label: "It's Christmas Day", ms: 0 };
    if (now >= after) return { label: 'Countdown to the New Year', what: 'the New Year', ms: new Date(y + 1, 0, 1) - now };
    return { label: 'Countdown to Christmas', what: 'Christmas', ms: xmas - now };
  }

  /* ---------- greeting bar ---------- */
  const bar = document.getElementById('tgBar');
  if (bar) {
    let closed = false;
    try { closed = sessionStorage.getItem('tgBarClosed') === '1'; } catch (e) {}
    if (closed) bar.classList.add('gone');
    bar.querySelector('.tg-x').addEventListener('click', () => {
      bar.classList.add('tuck');
      setTimeout(() => bar.classList.add('gone'), 500);
      try { sessionStorage.setItem('tgBarClosed', '1'); } catch (e) {}
    });
    let lastY = scrollY;
    addEventListener('scroll', () => {
      const y = scrollY;
      if (Math.abs(y - lastY) < 6) return;
      bar.classList.toggle('tuck', y > lastY && y > 140);
      lastY = y;
    }, { passive: true });
    const days = bar.querySelector('[data-xm-days]');
    const c = countdown();
    if (days) {
      const d = Math.ceil(c.ms / 864e5);
      days.textContent = c.today ? '' : d <= 1 ? `Â· ${c.what} is tomorrow!` : `Â· ${d} days to ${c.what}`;
    }
  }

  /* ---------- homepage countdown boxes ---------- */
  const box = document.getElementById('xmCount');
  if (box) {
    const k = box.querySelector('.xm-count-k'), u = {};
    box.querySelectorAll('[data-u]').forEach(b => { u[b.dataset.u] = b; });
    const tickCount = () => {
      const c = countdown();
      k.textContent = c.label;
      let s = Math.max(0, Math.floor(c.ms / 1000));
      u.d.textContent = Math.floor(s / 86400); s %= 86400;
      u.h.textContent = Math.floor(s / 3600); s %= 3600;
      u.m.textContent = String(Math.floor(s / 60)).padStart(2, '0');
      u.s.textContent = String(s % 60).padStart(2, '0');
    };
    tickCount();
    setInterval(tickCount, 1000);
  }

  /* ---------- string lights under the nav ---------- */
  const BULBS = ['#ff3b3b', '#ffd166', '#2fdc7a', '#4fb3ff', '#fff1c9'];
  const lights = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  lights.id = 'xmLights';
  lights.setAttribute('aria-hidden', 'true');
  document.body.appendChild(lights);
  function hangLights() {
    const W = innerWidth, span = clamp(W / 8, 110, 170), n = Math.ceil(W / span), sag = 12;
    const step = W / n;
    let wire = '', bulbs = '', k = 0;
    for (let i = 0; i < n; i++) {
      const x0 = i * step, x1 = x0 + step;
      wire += `M${x0} 3Q${x0 + step / 2} ${3 + sag * 2} ${x1} 3`;
      for (const t of [.17, .5, .83]) {
        const x = x0 + step * t, y = 3 + 4 * sag * t * (1 - t);
        const c = BULBS[k++ % BULBS.length];
        const d = rnd(0, 2.4).toFixed(2), tt = rnd(1.4, 3).toFixed(2);
        bulbs += `<g style="--d:-${d}s;--t:${tt}s"><circle class="glow" cx="${x}" cy="${y + 9}" r="10" fill="url(#xg${BULBS.indexOf(c)})"/>` +
          `<rect class="sock" x="${x - 2.2}" y="${y - 1}" width="4.4" height="4" rx="1"/>` +
          `<ellipse class="bulb" cx="${x}" cy="${y + 8}" rx="3.4" ry="5.4" fill="${c}"/></g>`;
      }
    }
    const defs = BULBS.map((c, i) => `<radialGradient id="xg${i}"><stop offset="0" stop-color="${c}" stop-opacity=".9"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>`).join('');
    lights.setAttribute('viewBox', `0 0 ${W} 34`);
    lights.innerHTML = `<defs>${defs}</defs><path class="wire" d="${wire}"/>${bulbs}`;
  }
  hangLights();
  let lw = innerWidth;
  addEventListener('resize', () => { if (innerWidth !== lw) { lw = innerWidth; hangLights(); } });

  /* ---------- light-the-tree scene ---------- */
  const tree = document.getElementById('xmTree');
  if (tree) lightTree(tree);

  if (reduce) return;

  /* ---------- snowfall ---------- */
  const cv = document.createElement('canvas');
  cv.id = 'snow';
  cv.setAttribute('aria-hidden', 'true');
  document.body.appendChild(cv);
  const ctx = cv.getContext('2d');
  let W = 0, H = 0, dpr = 1;
  const resize = () => {
    dpr = Math.min(devicePixelRatio || 1, innerWidth < 700 ? 1.25 : 2);
    W = innerWidth; H = innerHeight;
    cv.width = W * dpr; cv.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  resize();
  addEventListener('resize', resize);

  // a six-armed crystal for the few big flakes up close
  const crystal = new Path2D();
  for (let i = 0; i < 6; i++) {
    const a = i * Math.PI / 3, c = Math.cos(a), s = Math.sin(a);
    crystal.moveTo(0, 0); crystal.lineTo(c, s);
    const bx = c * .55, by = s * .55, l = .28;
    crystal.moveTo(bx, by); crystal.lineTo(bx + Math.cos(a + .7) * l, by + Math.sin(a + .7) * l);
    crystal.moveTo(bx, by); crystal.lineTo(bx + Math.cos(a - .7) * l, by + Math.sin(a - .7) * l);
  }

  const count = Math.round(clamp(W / 11, 50, 150));
  const make = top => {
    const z = Math.pow(Math.random(), 1.6) * .9 + .1;          // depth: 0.1 far .. 1 near
    const big = z > .86 && Math.random() < .45;
    return {
      x: rnd(0, W), y: top ? rnd(-60, -10) : rnd(0, H), z, big,
      r: big ? rnd(7, 12) : .7 + z * 2.6,
      vy: .25 + z * 1.1, ph: rnd(0, 6.28), sw: rnd(.4, 1.2),
      rot: rnd(0, 6.28), vr: rnd(-.01, .01), a: .35 + z * .6, px: 0, py: 0
    };
  };
  const flakes = Array.from({ length: count }, () => make(false));
  const pops = [];

  // scrolling = wind + parallax: near flakes move with the page more than far ones
  let wind = 0, lastY = scrollY, mx = -999, my = -999;
  addEventListener('scroll', () => {
    const dy = scrollY - lastY; lastY = scrollY;
    const d = clamp(dy, -80, 80);
    wind += d * .03;
    for (const f of flakes) f.y -= d * f.z * .35;
  }, { passive: true });
  addEventListener('pointermove', e => { mx = e.clientX; my = e.clientY; }, { passive: true });
  document.addEventListener('mouseleave', () => { mx = my = -999; });

  // tap on empty space: a little burst of sparkles and snow
  addEventListener('pointerdown', e => {
    if (e.target.closest('a,button,input,select,textarea,label,.ba,.nav,.tg-bar')) return;
    for (let i = 0; i < 22; i++) {
      const a = rnd(0, Math.PI * 2), v = rnd(1.5, 5.5);
      pops.push({ x: e.clientX, y: e.clientY, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1.5, life: 0, max: rnd(40, 75),
        r: rnd(1.5, 3.6), c: Math.random() < .5 ? '#ffffff' : BULBS[Math.random() * 4 | 0] });
    }
  });

  const tick = () => {
    wind *= .95;
    ctx.clearRect(0, 0, W, H);
    for (const f of flakes) {
      f.ph += .01 * f.sw;
      let vx = Math.sin(f.ph) * f.sw * .6 * f.z + wind * f.z;
      if (mx > -900) {                                   // the cursor gently pushes flakes aside
        const dx = f.x - mx, dy = f.y - my, d2 = dx * dx + dy * dy;
        if (d2 < 9000) { const k = (1 - d2 / 9000) * 2.2; const d = Math.sqrt(d2) || 1; f.px += dx / d * k; f.py += dy / d * k; }
      }
      f.px *= .9; f.py *= .9;
      f.x += vx + f.px; f.y += f.vy + f.py;
      f.rot += f.vr + wind * .002;
      if (f.y > H + 20) Object.assign(f, make(true));
      if (f.y < -80) f.y = H + 10;
      if (f.x < -20) f.x = W + 15; else if (f.x > W + 20) f.x = -15;

      ctx.globalAlpha = f.a;
      if (f.big) {
        ctx.save();
        ctx.translate(f.x, f.y); ctx.rotate(f.rot); ctx.scale(f.r, f.r);
        ctx.strokeStyle = '#fff'; ctx.lineWidth = .11; ctx.lineCap = 'round';
        ctx.stroke(crystal);
        ctx.restore();
      } else {
        ctx.fillStyle = '#fff';
        ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 6.283); ctx.fill();
      }
    }
    for (let i = pops.length - 1; i >= 0; i--) {
      const p = pops[i];
      p.life++; p.vx *= .96; p.vy = p.vy * .96 + .09;
      p.x += p.vx; p.y += p.vy;
      const k = 1 - p.life / p.max;
      if (k <= 0) { pops.splice(i, 1); continue; }
      ctx.globalAlpha = k;
      ctx.fillStyle = p.c;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r * (.5 + k * .5), 0, 6.283); ctx.fill();
    }
    ctx.globalAlpha = 1;
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);

  /* =========================================================
     The tree: a spiral of lights wrapped around a cone that slowly turns.
     Scrolling through the section switches the lights on from the bottom up,
     then the star at the top lights with a burst.
     ========================================================= */
  function lightTree(cv) {
    const sec = cv.closest('.xm-tree-sec');
    const hint = sec.querySelector('.xm-hint');
    const ctx = cv.getContext('2d');
    const COLORS = ['#ff4d4d', '#ffd166', '#3ee08a', '#5cbcff', '#fff1c9', '#ff7ad1'];
    // soft glow sprites, one per color
    const sprite = COLORS.map(c => {
      const s = document.createElement('canvas'); s.width = s.height = 64;
      const g = s.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      gr.addColorStop(0, '#fff'); gr.addColorStop(.18, c); gr.addColorStop(.45, c + '55'); gr.addColorStop(1, c + '00');
      g.fillStyle = gr; g.fillRect(0, 0, 64, 64); return s;
    });
    let w = 0, h = 0, dpr = 1;
    const N = innerWidth < 700 ? 120 : 180;
    const pts = Array.from({ length: N }, (_, i) => {
      const t = Math.sqrt((i + .5) / N);                  // more lights lower down, where the tree is wider
      return { t, a: t * 10 * Math.PI * 2 + rnd(-.08, .08), c: i % COLORS.length, f: rnd(1.5, 4), ph: rnd(0, 6.28) };
    });
    const sparks = [];
    let rot = 0, p = reduce ? 1 : 0, starOn = false, visible = false, raf = 0, time = 0;

    const size = () => {
      dpr = Math.min(devicePixelRatio || 1, innerWidth < 700 ? 1.25 : 2);
      const r = cv.getBoundingClientRect();
      w = r.width; h = r.height;
      cv.width = w * dpr; cv.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    const progress = () => {
      const r = sec.getBoundingClientRect();
      return clamp(-r.top / Math.max(1, r.height - innerHeight), 0, 1);
    };

    function star(x, y, R, rotA) {
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = rotA - Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? R * .42 : R;
        ctx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
      }
      ctx.closePath(); ctx.fill();
    }

    function draw() {
      ctx.clearRect(0, 0, w, h);
      const cx = w / 2, top = h * .13, bot = h * .93;
      const R = Math.min(w * .46, (bot - top) * .46);
      const lit = p / .86;                                // the star takes the last part of the scroll
      // faint tree shape behind the lights
      const g = ctx.createLinearGradient(0, top, 0, bot);
      g.addColorStop(0, 'rgba(47,191,106,.05)'); g.addColorStop(1, 'rgba(47,191,106,.16)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.moveTo(cx, top); ctx.lineTo(cx + R, bot); ctx.quadraticCurveTo(cx, bot + R * .18, cx - R, bot); ctx.closePath(); ctx.fill();

      const list = pts.map(q => {
        const a = q.a + rot, r = R * q.t, z = Math.cos(a);
        return { q, x: cx + Math.sin(a) * r, y: top + q.t * (bot - top) + z * r * .14, z,
          on: clamp((lit - (1 - q.t)) * 9, 0, 1) };
      }).sort((m, n) => m.z - n.z);

      // the wire, dim, only where the lights are on
      ctx.strokeStyle = 'rgba(255,224,160,.10)'; ctx.lineWidth = 1;
      ctx.beginPath();
      let started = false;
      for (const q of pts) {
        if (lit - (1 - q.t) <= 0) { started = false; continue; }
        const a = q.a + rot, r = R * q.t;
        const x = cx + Math.sin(a) * r, y = top + q.t * (bot - top) + Math.cos(a) * r * .14;
        started ? ctx.lineTo(x, y) : ctx.moveTo(x, y); started = true;
      }
      ctx.stroke();

      ctx.globalCompositeOperation = 'lighter';
      for (const L of list) {
        const front = (L.z + 1) / 2;
        const tw = reduce ? 1 : .7 + .3 * Math.sin(time * L.q.f + L.q.ph);
        const dim = .08 + .92 * L.on;                     // unlit bulbs still show faintly
        const s = (6 + 9 * L.q.t) * (.55 + .45 * front) * (h / 700 + .4);
        ctx.globalAlpha = clamp((.25 + .75 * front) * dim * tw, 0, 1);
        ctx.drawImage(sprite[L.q.c], L.x - s, L.y - s, s * 2, s * 2);
      }

      // star
      const sp = clamp((p - .84) / .1, 0, 1);
      const sy = top - 6;
      if (sp > 0) {
        if (!starOn && !reduce) {
          starOn = true;
          for (let i = 0; i < 36; i++) {
            const a = rnd(0, Math.PI * 2), v = rnd(1, 4.5);
            sparks.push({ x: cx, y: sy, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0, max: rnd(40, 80), c: sprite[i % 2 ? 1 : 4] });
          }
        }
        const glowS = (40 + 14 * Math.sin(time * 2)) * sp * (h / 700 + .4);
        ctx.globalAlpha = .9 * sp;
        ctx.drawImage(sprite[1], cx - glowS, sy - glowS, glowS * 2, glowS * 2);
        ctx.globalCompositeOperation = 'source-over';
        ctx.globalAlpha = sp;
        ctx.fillStyle = '#ffe08a';
        star(cx, sy, (16 + 4 * sp) * (h / 700 + .4), Math.sin(time * .8) * .12);
        ctx.globalCompositeOperation = 'lighter';
      } else starOn = false;

      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.life++; s.vx *= .97; s.vy = s.vy * .97 + .04; s.x += s.vx; s.y += s.vy;
        const k = 1 - s.life / s.max;
        if (k <= 0) { sparks.splice(i, 1); continue; }
        ctx.globalAlpha = k;
        ctx.drawImage(s.c, s.x - 8, s.y - 8, 16, 16);
      }
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
      if (hint) hint.classList.toggle('done', p > .8);
    }

    const loop = () => {
      time += 1 / 60;
      rot += .0045;
      p += (progress() - p) * .12;                        // ease toward the scroll position
      draw();
      raf = visible ? requestAnimationFrame(loop) : 0;
    };

    size();
    addEventListener('resize', () => { size(); if (reduce) draw(); });
    if (reduce) { draw(); return; }
    new IntersectionObserver(es => {
      visible = es[0].isIntersecting;
      if (visible && !raf) raf = requestAnimationFrame(loop);
    }, { rootMargin: '100px' }).observe(sec);
  }
})();
