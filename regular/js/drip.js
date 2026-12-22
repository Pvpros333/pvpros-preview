/* =========================================================
   Lil Drip — the PV Pros NY mascot, as an interactive cartoon.
   Any element with  data-drip  becomes a Lil Drip:
     - his eyes follow your mouse / finger, and he blinks
     - click, tap or press Enter: he gives you a thumbs up (with a word bubble)
     - he waves when you hover, leans when you scroll, and gives
       a thumbs up on his own the first time he scrolls into view
   Holiday editions (<html class="tg"> / <html class="xm">) give him a hat
   and holiday sayings automatically.
   ========================================================= */
(() => {
  'use strict';
  const root = document.documentElement;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const holiday = root.classList.contains('xm') ? 'xm' : root.classList.contains('tg') ? 'tg' : '';

  const SAYINGS = {
    '': ['Lookin’ good!', 'Pool’s open!', 'You rock!', 'Stay cool!', 'Hi, neighbor!', 'Make a splash!', 'Free estimates? 👍', 'Nailed it!'],
    tg: ['Happy Thanksgiving!', 'Gobble gobble!', 'Thankful for you!', 'Save me some pie!', 'Lookin’ good!', 'Hi, neighbor!'],
    xm: ['Merry Christmas!', 'Ho ho ho!', 'Stay frosty!', 'Happy holidays!', 'You’re on the nice list!', 'Hi, neighbor!'],
  }[holiday];
  const BITS = {
    '': ['#5cc0ff', '#ffffff', '#2e9bf0', '#9ed8ff'],
    tg: ['#e0661b', '#f2a541', '#c2410c', '#d4a017'],
    xm: ['#ffffff', '#ffd166', '#e0303a', '#2fbf6a'],
  }[holiday];

  // ---------- the drawing (colors live here, not in CSS, so holiday recoloring never turns him orange) ----------
  const INK = '#0b0b10';   // Drip's official look: build/brand/lil-drip-official.png (black outlines)
  const SVG = id => `
<svg class="drip-svg" viewBox="0 0 400 500" aria-hidden="true" focusable="false">
  <defs>
    <radialGradient id="${id}b" cx="34%" cy="30%" r="80%">
      <stop offset="0" stop-color="#7fd8ff"/><stop offset=".45" stop-color="#10b0fb"/><stop offset="1" stop-color="#0089d2"/>
    </radialGradient>
    <linearGradient id="${id}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#e3e7ef"/></linearGradient>
    <linearGradient id="${id}t" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fcd03a"/><stop offset="1" stop-color="#f6a21e"/></linearGradient>
    <linearGradient id="${id}i" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#030408"/><stop offset=".55" stop-color="#062a55"/><stop offset="1" stop-color="#1e94d2"/></linearGradient>
  </defs>
  <ellipse class="d-shadow" cx="200" cy="488" rx="124" ry="12" fill="#000" opacity=".28"/>
  <!-- legs + work boots, like the big inflatable -->
  <g class="d-legs" stroke="${INK}" stroke-width="4" stroke-linejoin="round">
    <rect x="140" y="376" width="40" height="64" rx="16" fill="#141519"/>
    <rect x="220" y="376" width="40" height="64" rx="16" fill="#141519"/>
    <path d="M132 470c-2-18 4-36 10-46h36c6 10 12 28 10 46z" fill="#eaa82a"/>
    <path d="M212 470c-2-18 4-36 10-46h36c6 10 12 28 10 46z" fill="#eaa82a"/>
    <path d="M108 480c0-22 22-36 52-36s52 14 52 36z" fill="url(#${id}t)"/>
    <path d="M188 480c0-22 22-36 52-36s52 14 52 36z" fill="url(#${id}t)"/>
    <rect x="104" y="476" width="112" height="11" rx="5.5" fill="#d88a14"/>
    <rect x="184" y="476" width="112" height="11" rx="5.5" fill="#d88a14"/>
    <path d="M151 428l18 12M169 428l-18 12M231 428l18 12M249 428l-18 12" stroke="#5f1009" stroke-width="3" stroke-linecap="round"/>
  </g>
  <g class="d-bob">
    <g class="d-lean">
      <!-- waving arm (right side of the picture) -->
      <g class="d-arm d-arm-l">
        <path d="M326 290c18 16 28 38 30 64" fill="none" stroke="${INK}" stroke-width="30" stroke-linecap="round"/>
        <path d="M326 290c18 16 28 38 30 64" fill="none" stroke="#141519" stroke-width="21" stroke-linecap="round"/>
        <g class="d-glove" transform="translate(358 366)">
          <ellipse rx="25" ry="23" fill="url(#${id}g)" stroke="#1a1a1f" stroke-width="4"/>
          <path d="M-12 -4v14M0 -7v16M12 -4v14" stroke="#b9c1cf" stroke-width="3" stroke-linecap="round"/>
          <path d="M-22 -12c4-6 10-9 16-9" stroke="#1a1a1f" stroke-width="4" fill="none" stroke-linecap="round"/>
        </g>
      </g>
      <path class="d-body" d="M214 20C236 78 342 160 342 272c0 80-62 128-142 128S58 352 58 272C58 168 176 92 214 20z"
            fill="url(#${id}b)" stroke="#0b0b10" stroke-width="6" stroke-linejoin="round"/>
      <!-- shine, like the inflatable -->
      <path d="M262 92c22 16 38 38 48 64" fill="none" stroke="#fff" stroke-opacity=".85" stroke-width="12" stroke-linecap="round"/>
      <circle cx="318" cy="180" r="6.5" fill="#fff" fill-opacity=".85"/>
      <g class="d-brows" fill="none" stroke="#0b0b10" stroke-width="9" stroke-linecap="round">
        <path d="M128 192c18-14 38-16 56-8"/><path d="M216 184c20-10 40-8 56 6"/>
      </g>
      <g class="d-eyes">
        <g class="d-eye" transform="translate(158 238)">
          <ellipse rx="30" ry="36" fill="#fff" stroke="#0b0b10" stroke-width="6"/>
          <g class="d-pupil">
            <ellipse cy="4" rx="21" ry="25" fill="url(#${id}i)"/><ellipse cy="2" rx="12" ry="15" fill="#020306"/>
            <circle cx="-6" cy="-5" r="6.5" fill="#fff"/><circle cx="7" cy="12" r="2.8" fill="#fff"/>
          </g>
        </g>
        <g class="d-eye" transform="translate(244 234)">
          <ellipse rx="31" ry="37" fill="#fff" stroke="#0b0b10" stroke-width="6"/>
          <g class="d-pupil">
            <ellipse cy="4" rx="21" ry="25" fill="url(#${id}i)"/><ellipse cy="2" rx="12" ry="15" fill="#020306"/>
            <circle cx="-6" cy="-5" r="6.5" fill="#fff"/><circle cx="7" cy="12" r="2.8" fill="#fff"/>
          </g>
        </g>
      </g>
      <g class="d-mouth">
        <path d="M116 292c44 20 128 20 174-6-6 50-42 78-86 78s-80-28-88-72z" fill="#070709" stroke="#0b0b10" stroke-width="3" stroke-linejoin="round"/>
        <path d="M158 346c14-16 76-18 94-2-12 12-30 20-48 20s-34-6-46-18z" fill="#f9827c"/>
        <path d="M106 284c4 8 10 11 16 10M300 278c-4 9-10 12-16 11" fill="none" stroke="#0b0b10" stroke-width="5" stroke-linecap="round"/>
      </g>

      <!-- holiday hats (shown only in the holiday editions) -->
      <g class="d-hat d-hat-tg" transform="rotate(10 214 70)">
        <ellipse cx="214" cy="96" rx="70" ry="14" fill="#1b1d22" stroke="${INK}" stroke-width="5"/>
        <path d="M182 92l6-74h52l6 74z" fill="#1b1d22" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
        <path d="M184 72h60l2 18h-64z" fill="#6b3a1e"/>
        <rect x="201" y="70" width="26" height="22" rx="3" fill="none" stroke="#f2c14e" stroke-width="5"/>
      </g>
      <g class="d-hat d-hat-xm">
        <path d="M150 96c18-40 50-74 98-82 34-6 60 10 70 34-22-8-44-6-58 8-10 12-14 26-14 40z" fill="#e0303a" stroke="#7a0f17" stroke-width="5" stroke-linejoin="round"/>
        <path d="M140 100c0-14 34-22 76-22s82 6 82 20-36 22-78 22-80-6-80-20z" fill="#fff" stroke="#cfd8e3" stroke-width="4"/>
        <circle cx="322" cy="56" r="20" fill="#fff" stroke="#cfd8e3" stroke-width="4"/>
      </g>

      <!-- thumbs-up arm (left side of the picture, same hand as the inflatable) -->
      <g class="d-arm d-arm-r">
        <path class="d-sleeve" d="M74 290c-18 16-28 38-30 64" fill="none" stroke="${INK}" stroke-width="30" stroke-linecap="round"/>
        <path class="d-sleeve" d="M74 290c-18 16-28 38-30 64" fill="none" stroke="#141519" stroke-width="21" stroke-linecap="round"/>
        <g class="d-hand-open" transform="translate(42 366)">
          <ellipse rx="25" ry="23" fill="url(#${id}g)" stroke="#1a1a1f" stroke-width="4"/>
          <path d="M-12 -4v14M0 -7v16M12 -4v14" stroke="#b9c1cf" stroke-width="3" stroke-linecap="round"/>
          <path d="M22 -12c-4-6-10-9-16-9" stroke="#1a1a1f" stroke-width="4" fill="none" stroke-linecap="round"/>
        </g>
        <g transform="translate(42 364)"><g class="d-thumb-turn"><g class="d-hand-thumb">
          <rect x="-27" y="-14" width="54" height="42" rx="18" fill="url(#${id}g)" stroke="#1a1a1f" stroke-width="4"/>
          <rect x="-11" y="-52" width="22" height="46" rx="11" fill="#fff" stroke="#1a1a1f" stroke-width="4"/>
          <path d="M-20 2h34M-20 14h34" stroke="#b9c1cf" stroke-width="3" stroke-linecap="round"/>
        </g></g></g>
      </g>
    </g>
  </g>
</svg>`;

  let uid = 0;
  const all = [];
  document.querySelectorAll('[data-drip]').forEach(el => all.push(make(el)));
  if (!all.length) return;

  function make(el) {
    const id = 'drip' + (uid++);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'drip-btn';
    btn.setAttribute('aria-label', 'Lil Drip, the PV Pros mascot. Tap him for a thumbs up.');
    btn.innerHTML = SVG(id) + '<span class="drip-say" aria-live="polite"></span>';
    el.appendChild(btn);
    el.classList.add('drip-ready');
    const svg = btn.querySelector('svg');
    const say = btn.querySelector('.drip-say');
    const pupils = [...btn.querySelectorAll('.d-pupil')];
    const eyes = btn.querySelector('.d-eyes');
    const lean = btn.querySelector('.d-lean');
    const countEl = document.querySelector('[data-drip-count]');
    let busy = 0, last = -1;

    const D = { el, btn, svg, pupils, lean, eyes };

    function bits(n) {
      if (reduce) return;
      const r = btn.getBoundingClientRect();
      for (let i = 0; i < n; i++) {
        const b = document.createElement('i');
        b.className = 'drip-bit' + (holiday === 'xm' ? ' snow' : holiday === 'tg' ? ' leaf' : '');
        const a = -Math.PI / 2 + (Math.random() - .5) * 2.2, v = 70 + Math.random() * 120;
        b.style.cssText = `left:${r.width * .1}px;top:${r.height * .5}px;--x:${Math.cos(a) * v}px;--y:${Math.sin(a) * v}px;` +
          `--r:${(Math.random() - .5) * 540}deg;background:${BITS[i % BITS.length]};animation-delay:${Math.random() * .08}s`;
        btn.appendChild(b);
        setTimeout(() => b.remove(), 1300);
      }
    }

    function thumbsUp(auto) {
      clearTimeout(busy);
      el.classList.remove('thumbs');
      void el.offsetWidth;                    // restart the animation
      el.classList.add('thumbs');
      let k; do { k = Math.random() * SAYINGS.length | 0; } while (k === last && SAYINGS.length > 1);
      last = k;
      say.textContent = SAYINGS[k];
      bits(14);
      if (countEl && auto !== true) {
        let n = 0;
        try { n = (+localStorage.getItem('dripThumbs') || 0) + 1; localStorage.setItem('dripThumbs', n); } catch (e) { n = (+countEl.textContent || 0) + 1; }
        countEl.textContent = n;
      }
      busy = setTimeout(() => el.classList.remove('thumbs'), 1900);
    }
    D.thumbsUp = thumbsUp;
    btn.addEventListener('click', () => thumbsUp());

    if (countEl) { try { countEl.textContent = +localStorage.getItem('dripThumbs') || 0; } catch (e) {} }

    // say hi with a thumbs up the first time he scrolls into view
    new IntersectionObserver((es, io) => {
      if (es[0].isIntersecting) { io.disconnect(); setTimeout(() => thumbsUp(true), reduce ? 0 : 500); }
    }, { threshold: .6 }).observe(el);

    // blink every few seconds
    if (!reduce) (function blink() {
      setTimeout(() => { eyes.classList.add('blink'); setTimeout(() => { eyes.classList.remove('blink'); blink(); }, 150); }, 2200 + Math.random() * 3200);
    })();
    return D;
  }

  // ---------- eyes follow the pointer ----------
  let px = innerWidth / 2, py = innerHeight / 3, raf = 0;
  const look = () => {
    raf = 0;
    for (const D of all) {
      const r = D.svg.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) continue;
      const s = r.width / 400;                                  // svg units per px
      D.pupils.forEach((p, i) => {
        const ex = r.left + (i ? 244 : 158) * s, ey = r.top + (i ? 234 : 238) * s;
        const dx = px - ex, dy = py - ey, d = Math.hypot(dx, dy) || 1, m = Math.min(1, d / 260);
        p.setAttribute('transform', `translate(${(dx / d * 8 * m).toFixed(1)} ${(dy / d * 9 * m).toFixed(1)})`);
      });
    }
  };
  const queue = () => { if (!raf) raf = requestAnimationFrame(look); };
  addEventListener('pointermove', e => { px = e.clientX; py = e.clientY; queue(); }, { passive: true });
  addEventListener('pointerdown', e => { px = e.clientX; py = e.clientY; queue(); }, { passive: true });
  look();

  // ---------- lean with the scroll ----------
  if (!reduce) {
    let lastY = scrollY, tilt = 0, run = false;
    const step = () => {
      tilt *= .88;
      all.forEach(D => D.lean.style.transform = `rotate(${tilt.toFixed(2)}deg)`);
      if (Math.abs(tilt) > .05) requestAnimationFrame(step); else run = false;
    };
    addEventListener('scroll', () => {
      const dy = scrollY - lastY; lastY = scrollY;
      tilt = Math.max(-9, Math.min(9, tilt + dy * .06));
      queue();
      if (!run) { run = true; requestAnimationFrame(step); }
    }, { passive: true });
  }
})();
