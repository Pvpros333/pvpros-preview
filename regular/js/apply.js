/* =========================================================
   PV Pros NY — job application (Join Our Team)
   Three steps with a progress bar, chip pickers, an experience slider and
   a résumé drop zone. Sends through Netlify Forms (form name "job-application");
   submissions show up in the Netlify dashboard under Forms.
   Without JavaScript it is still one normal form that posts the same way.
   ========================================================= */
(() => {
  'use strict';
  const form = document.getElementById('applyForm');
  if (!form) return;
  const steps = [...form.querySelectorAll('.step')];
  const bar = form.querySelector('.apply-bar i');
  const side = [...document.querySelectorAll('.apply-steps li')];
  const back = form.querySelector('[data-back]'), next = form.querySelector('[data-next]'), send = form.querySelector('[data-send]');
  const err = form.querySelector('.form-err');
  const done = form.querySelector('.apply-done');
  let at = 0;

  form.classList.add('stepped');

  function show(i, focus) {
    at = i;
    steps.forEach((s, k) => { s.classList.toggle('on', k === i); s.classList.toggle('past', k < i); s.disabled = false; });
    side.forEach((li, k) => { li.classList.toggle('on', k === i); li.classList.toggle('past', k < i); });
    bar.style.width = ((i + 1) / steps.length * 100) + '%';
    back.hidden = i === 0; next.hidden = i === steps.length - 1; send.hidden = i !== steps.length - 1;
    err.hidden = true;
    if (focus) { const f = steps[i].querySelector('input:not([type=hidden]),textarea'); if (f) setTimeout(() => f.focus({ preventScroll: true }), 350); }
  }

  function check(i) {
    const s = steps[i];
    let ok = true;
    s.querySelectorAll('[required]').forEach(el => {
      const bad = !el.value.trim() || (el.type === 'tel' && el.value.replace(/\D/g, '').length < 10);
      el.closest('.f').classList.toggle('bad', bad);
      if (bad && ok) { ok = false; el.focus(); }
    });
    const email = s.querySelector('input[type=email]');
    if (email && email.value && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email.value)) { email.closest('.f').classList.add('bad'); if (ok) email.focus(); ok = false; }
    const need = s.querySelector('[data-need]');
    if (need && !need.querySelector('input:checked')) { need.classList.add('bad'); ok = false; }
    if (!ok) { err.textContent = 'Please fill in the highlighted items.'; err.hidden = false; }
    return ok;
  }

  next.addEventListener('click', () => { if (check(at)) show(at + 1, true); });
  back.addEventListener('click', () => show(at - 1, true));
  form.addEventListener('input', e => { const f = e.target.closest('.f'); if (f) f.classList.remove('bad'); err.hidden = true; });
  form.addEventListener('change', e => { const n = e.target.closest('[data-need]'); if (n) n.classList.remove('bad'); err.hidden = true; });
  form.addEventListener('keydown', e => {
    if (e.key === 'Enter' && e.target.tagName === 'INPUT' && e.target.type !== 'submit' && at < steps.length - 1) { e.preventDefault(); next.click(); }
  });

  // experience slider label
  const range = form.querySelector('.range'), out = form.querySelector('.yrs');
  const paint = () => {
    const v = +range.value;
    out.textContent = v === 0 ? 'Just starting out' : v >= 20 ? '20+ years' : v === 1 ? '1 year' : v + ' years';
    range.style.setProperty('--p', (v / 20 * 100) + '%');
  };
  range.addEventListener('input', paint); paint();

  // résumé drop zone
  const drop = form.querySelector('.drop'), file = drop.querySelector('input'), label = drop.querySelector('span');
  const original = label.textContent;
  const pick = () => {
    const f = file.files[0];
    if (!f) { label.textContent = original; drop.classList.remove('has'); return; }
    if (f.size > 8 * 1024 * 1024) { file.value = ''; label.textContent = 'That file is over 8 MB. Please pick a smaller one.'; drop.classList.remove('has'); return; }
    label.textContent = '✓ ' + f.name; drop.classList.add('has');
  };
  file.addEventListener('change', pick);
  ['dragenter', 'dragover'].forEach(t => drop.addEventListener(t, e => { e.preventDefault(); drop.classList.add('over'); }));
  ['dragleave', 'drop'].forEach(t => drop.addEventListener(t, () => drop.classList.remove('over')));
  drop.addEventListener('drop', e => { e.preventDefault(); if (e.dataTransfer.files.length) { file.files = e.dataTransfer.files; pick(); } });

  function finished() {
    const n = (form.querySelector('[name="first-name"]').value || '').trim();
    done.querySelector('[data-name]').textContent = n ? ', ' + n : '';
    form.classList.add('sent');
    steps.forEach(s => { s.disabled = true; });
    done.hidden = false;
    bar.style.width = '100%';
    side.forEach(li => { li.classList.remove('on'); li.classList.add('past'); });
    form.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }

  form.addEventListener('submit', async e => {
    e.preventDefault();
    for (let i = 0; i < steps.length; i++) if (!check(i)) { show(i, false); check(i); return; }
    send.disabled = true; send.textContent = 'Sending…';
    try {
      const ctl = new AbortController(); const t = setTimeout(() => ctl.abort(), 20000);
      const res = await fetch(form.getAttribute('action') || location.pathname, { method: 'POST', body: new FormData(form), signal: ctl.signal });
      clearTimeout(t);
      if (!res.ok) throw new Error(res.status);
      finished();
    } catch (x) {
      err.innerHTML = 'Sorry, we couldn’t send your application just now. Please try again, or call or text us at <a href="tel:+18453932364">(845) 393-2364</a>.';
      err.hidden = false;
    } finally {
      send.disabled = false; send.textContent = 'Send application';
    }
  });

  if (/[?&]sent=1/.test(location.search)) { finished(); } else show(0, false);
})();
