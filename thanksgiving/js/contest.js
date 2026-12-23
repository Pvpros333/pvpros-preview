/* Ugly Bathroom Contest: moves itself from "open" to "voting" to "winner" to "over"
   by date (New York time, set in build/content.json) and runs the countdowns. */
(() => {
  'use strict';
  const src = document.querySelector('[data-ct-close]');
  if (!src) return;
  const close = Date.parse(src.dataset.ctClose), win = Date.parse(src.dataset.ctWinner), end = Date.parse(src.dataset.ctEnd);
  const boxes = document.querySelectorAll('.ct-count'), left = document.querySelectorAll('.ct-left');
  const two = n => String(n).padStart(2, '0');
  let timer = 0;
  function tick() {
    const now = Date.now();
    document.documentElement.dataset.ct = now < close ? 'open' : now < win ? 'voting' : now < end ? 'winner' : 'over';
    if (now >= end) { clearInterval(timer); return; }
    let s = Math.max(0, Math.floor((close - now) / 1000));
    const d = Math.floor(s / 86400), h = Math.floor(s % 86400 / 3600), m = Math.floor(s % 3600 / 60);
    s %= 60;
    boxes.forEach(b => {
      const u = b.querySelectorAll('b');
      [d, two(h), two(m), two(s)].forEach((v, i) => { if (u[i].textContent !== String(v)) u[i].textContent = v; });
    });
    left.forEach(e => { e.textContent = d ? `${d} day${d > 1 ? 's' : ''} ${h} hr left` : `${h}:${two(m)}:${two(s)} left`; });
  }
  tick();
  timer = setInterval(tick, 1000);

  const bar = document.getElementById('ctBar');
  if (!bar) return;
  try { if (sessionStorage.getItem('ctBarClosed') === '1') bar.classList.add('gone'); } catch (e) {}
  bar.querySelector('button').addEventListener('click', () => {
    bar.classList.add('gone');
    try { sessionStorage.setItem('ctBarClosed', '1'); } catch (e) {}
  });
  // tucks away while reading down the page, comes back on the way up
  let y0 = scrollY;
  addEventListener('scroll', () => {
    if (Math.abs(scrollY - y0) < 6) return;
    bar.classList.toggle('tuck', scrollY > y0 && scrollY > 140);
    y0 = scrollY;
  }, { passive: true });
})();
