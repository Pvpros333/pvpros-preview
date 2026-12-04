/* =========================================================
   PV Pros NY â€” Thanksgiving edition: falling leaves + greeting bar
   Leaves drift and tumble; scrolling blows them like a gust of wind.
   ========================================================= */
(() => {
  'use strict';
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- greeting bar: tucks away while scrolling down ---------- */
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
  }

  if (reduce) return;

  /* ---------- falling leaves ---------- */
  const cv = document.createElement('canvas');
  cv.id = 'leaves';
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

  // three leaf shapes, drawn in a 1x1 box centered on 0,0 (stem at the bottom)
  const shape = fn => { const p = new Path2D(); const N = 120;
    for (let i = 0; i <= N; i++) { const a = i / N * Math.PI * 2; const r = fn(a);
      const x = Math.cos(a - Math.PI / 2) * r, y = Math.sin(a - Math.PI / 2) * r;
      i ? p.lineTo(x, y) : p.moveTo(x, y); }
    p.closePath(); return p; };
  const maple = shape(a => { const s = Math.abs(Math.cos(a * 2.5)); return .22 + .3 * Math.pow(s, .6) * (a > 2.6 && a < 3.7 ? .35 : 1) + .05 * Math.abs(Math.sin(a * 12)); });
  const oak = shape(a => .5 * (.55 + .45 * Math.abs(Math.cos(a))) * (1 + .13 * Math.sin(a * 9)) * (a > 2.9 && a < 3.4 ? .6 : 1));
  const elm = shape(a => .5 * (.45 + .55 * Math.abs(Math.cos(a))) * (1 + .04 * Math.sin(a * 24)));
  const SHAPES = [maple, maple, oak, elm];
  const COLORS = ['#e0661b', '#c2410c', '#f2a541', '#9a2a1a', '#d4a017', '#b5541c', '#e8892f', '#a83a14'];

  const count = Math.max(10, Math.min(24, Math.round(innerWidth / 70)));
  const rnd = (a, b) => a + Math.random() * (b - a);
  const make = (top) => ({
    x: rnd(0, W), y: top ? rnd(-H * .4, -30) : rnd(-H, H),
    s: rnd(14, 30), vy: rnd(.35, .9), vx: 0,
    sw: rnd(.6, 1.6), ph: rnd(0, 6.28), rot: rnd(0, 6.28), vr: rnd(-.02, .02),
    flip: rnd(0, 6.28), vf: rnd(.015, .04),
    shape: SHAPES[Math.random() * SHAPES.length | 0], color: COLORS[Math.random() * COLORS.length | 0],
    a: rnd(.55, .95)
  });
  const leaves = Array.from({ length: count }, () => make(false));

  // scrolling = wind: scrolling down lifts leaves and spins them faster
  let wind = 0, lastY = scrollY;
  addEventListener('scroll', () => {
    const dy = scrollY - lastY; lastY = scrollY;
    wind += Math.max(-60, Math.min(60, dy)) * .06;
  }, { passive: true });

  let t = 0;
  const tick = () => {
    t += 1;
    wind *= .93;
    ctx.clearRect(0, 0, W, H);
    for (const L of leaves) {
      L.ph += .012 * L.sw;
      L.vx = Math.sin(L.ph) * L.sw * .9 + wind * .25;
      L.y += L.vy - wind * .55 * (L.s / 22);
      L.x += L.vx;
      L.rot += L.vr + Math.cos(L.ph) * .006 + wind * .004;
      L.flip += L.vf * (1 + Math.abs(wind) * .15);
      if (L.y > H + 40) Object.assign(L, make(true));
      if (L.y < -H * .6) L.y = H + 30;
      if (L.x < -40) L.x = W + 30; else if (L.x > W + 40) L.x = -30;

      ctx.save();
      ctx.translate(L.x, L.y);
      ctx.rotate(L.rot);
      ctx.scale(L.s * Math.cos(L.flip), L.s);       // the 3D "tumble"
      ctx.globalAlpha = L.a;
      ctx.fillStyle = L.color;
      ctx.fill(L.shape);
      ctx.globalAlpha = L.a * .45;                  // midrib + stem
      ctx.strokeStyle = '#4a1d0a';
      ctx.lineWidth = .045;
      ctx.beginPath(); ctx.moveTo(0, .62); ctx.lineTo(0, -.4); ctx.stroke();
      ctx.restore();
    }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
})();
