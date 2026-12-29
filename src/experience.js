// Four jobs, one on screen at a time, each with a small working model of the work.
import './bar.js';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), ease = (t) => t * t * (3 - 2 * t), lerp = (a, b, t) => a + (b - a) * t;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches, fmt = (n) => n.toLocaleString('en-IN');
const fit = (c) => { const d = Math.min(devicePixelRatio || 1, 2), w = c.clientWidth, h = c.clientHeight; if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); } const x = c.getContext('2d'); x.setTransform(d, 0, 0, d, 0, 0); return [x, w, h]; };

/* ---------- changing quarter: this one falls flat, the next stands up ---------- */
const shifts = $$('.shift'), tabs = $$('.quarters a'), run = {}, theme = $('meta[name=theme-color]'); let now = null, busy = false;
function show(id, first) {
  const el = shifts.find((s) => s.id === id); if (!el || el === now || busy) return; const old = now; now = el; tabs.forEach((t) => t.toggleAttribute('aria-current', t.hash === `#${id}`)); theme.content = getComputedStyle(el).getPropertyValue('--bg').trim();
  const s = document.body.style; s.setProperty('--bg', el.style.getPropertyValue('--bg')); s.setProperty('--ink', el.style.getPropertyValue('--ink')); if (old) run[old.id]?.stop?.();
  const enter = () => { shifts.forEach((q) => q.classList.toggle('on', q === el)); run[id] ??= toys[id](el); run[id].start?.(); };
  if (first || still || !old) return enter(); busy = true; const right = shifts.indexOf(el) > shifts.indexOf(old), o = { fill: 'both' };
  old.animate([{ transform: 'none' }, { transform: `rotateX(${right ? 86 : -86}deg)`, filter: 'brightness(.6)' }], { duration: 300, easing: 'cubic-bezier(.6,0,.9,.4)', ...o }).finished.then((a) => { a.cancel(); enter(); el.animate([{ transform: `rotateX(${right ? -86 : 86}deg)`, filter: 'brightness(.6)' }, { transform: 'none' }], { duration: 520, easing: 'cubic-bezier(.2,.8,.15,1)', ...o }).finished.then((b) => { b.cancel(); busy = false; }); });
}
tabs.forEach((t) => t.addEventListener('click', (e) => { e.preventDefault(); history.replaceState(null, '', t.hash); show(t.hash.slice(1)); }));
addEventListener('hashchange', () => show(location.hash.slice(1)));
addEventListener('keydown', (e) => { if (e.target.closest('.quarters') && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) { const i = tabs.indexOf(document.activeElement), t = tabs[(i + (e.key === 'ArrowRight' ? 1 : 3)) % 4]; t.focus(); t.click(); } });

const loop = (fn) => { let on = false, last = 0; const tick = (t) => { if (!on) return; requestAnimationFrame(tick); fn(t, Math.min(.05, (t - last) / 1000)); last = t; }; return { start() { if (!on) { on = true; last = performance.now(); requestAnimationFrame(tick); } }, stop() { on = false; } }; };

const toys = {
  /* ---------- Advizy: a thousand records, with and without an index ---------- */
  advizy() {
    const c = $('#grid'), out = $('#looked'), find = $('#find'), idx = $('#index'), N = 1000, val = [...Array(N).keys()]; for (let i = N; i--;) { const j = Math.floor(Math.random() * (i + 1)); [val[i], val[j]] = [val[j], val[i]]; }
    let want = 700, sorted = false, mix = 0, seen = new Map(), job = null, cols = 40, size = 10, W = 0, H = 0; const slot = Int32Array.from({ length: N }); val.forEach((v, i) => { slot[v] = i; }); // slot: where a value sits when unsorted
    const xy = (i) => [(i % cols) * size, Math.floor(i / cols) * size], say = (t) => { out.textContent = t; }; say('');
    const stop = () => { job = null; seen.clear(); };
    const L = loop((t, dt) => {
      const [x, w, h] = fit(c); if (w !== W || h !== H) { W = w; H = h; cols = Math.max(12, Math.round(Math.sqrt(N * w / h))); while (Math.ceil(N / cols) * (w / cols) > h) cols++; size = w / cols; }
      mix = clamp(mix + (sorted ? 1 : -1) * dt * (still ? 99 : 1.1)); x.clearRect(0, 0, w, h);
      if (job) { job.t += dt; if (sorted) { while (job && job.t > job.n * .3 && !job.done) { const m = (job.lo + job.hi) >> 1; job.n++; seen.set(m, job.n); say(`Looked at ${job.n} of 1,000 records.`); if (m === want) job.done = true; else if (m < want) job.lo = m + 1; else job.hi = m - 1; } } else { const to = Math.min(N, Math.floor(job.t * (still ? 1e5 : 230))); while (job.n < to && !job.done) { const v = val[job.n++]; seen.set(v, job.n); if (v === want) job.done = true; } say(`Looked at ${fmt(job.n)} of 1,000 records${job.done ? '.' : '…'}`); } if (job.done) { say(sorted ? `Found it after ${job.n} looks, out of 1,000.` : `Found it after ${fmt(job.n)} looks. ${job.n > 60 ? 'Now add an index.' : 'Lucky. Try another one.'}`); job = null; } }
      const g = Math.max(1, size * .1);
      for (let v = 0; v < N; v++) {
        const a = xy(slot[v]), b = xy(v), m = ease(clamp(mix * 1.6 - (v / N) * .6)), px = lerp(a[0], b[0], m), py = lerp(a[1], b[1], m) - Math.sin(m * Math.PI) * 14, look = seen.has(v), f = v / N;
        x.fillStyle = v === want ? '#E8551C' : look ? '#14261D' : `rgb(${lerp(190, 28, f)},${lerp(222, 110, f)},${lerp(176, 66, f)})`; const k = v === want ? size * .18 + Math.sin(t / 160) * size * .06 : 0; x.fillRect(px - k + g / 2, py - k + g / 2, size - g + 2 * k, size - g + 2 * k);
      }
      if (sorted && seen.size > 1 && mix > .98) { x.strokeStyle = '#E8551C'; x.lineWidth = 2.5; const p = [...seen].sort((a, b) => a[1] - b[1]).map(([v]) => { const q = xy(v); return [q[0] + size / 2, q[1] + size / 2]; }); x.beginPath(); p.forEach((q, i) => { if (!i) return x.moveTo(...q); const o = p[i - 1]; x.quadraticCurveTo((o[0] + q[0]) / 2, Math.min(o[1], q[1]) - 40, ...q); }); x.stroke(); }
    });
    c.addEventListener('pointerdown', (e) => { const r = c.getBoundingClientRect(), i = Math.floor((e.clientY - r.top) / size) * cols + Math.floor((e.clientX - r.left) / size); if (i < 0 || i >= N) return; stop(); want = sorted ? i : val[i]; say('Record picked. Now find it.'); });
    find.addEventListener('click', () => { stop(); job = { t: 0, n: 0, lo: 0, hi: N - 1 }; });
    idx.addEventListener('click', () => { sorted = !sorted; stop(); idx.setAttribute('aria-pressed', sorted); idx.textContent = sorted ? 'Drop the index' : 'Add an index'; say(sorted ? 'Sorted. Now each look throws half of them away.' : 'Back to searching one by one.'); });
    return L;
  },

  /* ---------- TCS: follow the value until it goes wrong ---------- */
  tcs() {
    const wire = $('#wire'), btns = $$('button', wire), out = $('#tests'), fix = $('#fix'), qa = $('#qa'); let bug = 0, n = 0, tried = new Set(), last = -1;
    const good = '3 × 12,500 = 37,500', BAD = ['3 × 1,250 = 3,750', '? × 12,500 = NaN', '3 + 12,500 = 12,503', '3 × 12,500 = 32,767'], WHY = ['The form dropped a zero.', 'The API lost the quantity.', 'The service added when it should have multiplied.', 'The database column was too small, so the number hit its ceiling.'];
    const reset = () => { do { bug = Math.floor(Math.random() * 4); } while (bug === last); last = bug; n = 0; tried = new Set(); wire.classList.remove('run', 'ok'); btns.forEach((b) => { b.className = ''; b.disabled = false; $('span', b).textContent = 'Test'; }); btns[4].className = 'bad'; btns[4].disabled = true; $('span', btns[4]).textContent = BAD[bug].split('= ')[1]; tried.add(4); fix.disabled = true; out.textContent = ''; qa.textContent = 'Three desks at ₹12,500 should come to ₹37,500. The report is wrong. Test a step to see what comes out of it.'; };
    btns.forEach((b, i) => b.addEventListener('click', () => { if (tried.has(i)) return; tried.add(i); n++; const ok = i < bug; b.className = ok ? 'good' : 'bad'; $('span', b).textContent = ok ? good : BAD[bug]; const found = !ok && (i === 0 || tried.has(i - 1)) || ok && i + 1 === bug && tried.has(bug); out.textContent = `${n} ${n === 1 ? 'test' : 'tests'}.`; if (found && i <= bug + (ok ? -1 : 0)) { btns[bug].classList.add('here'); qa.textContent = `${WHY[bug]} Found in ${n} ${n === 1 ? 'test' : 'tests'}.`; fix.disabled = false; } }));
    fix.addEventListener('click', () => { fix.disabled = true; wire.classList.add('run'); btns.forEach((b, i) => setTimeout(() => { b.className = 'good'; $('span', b).textContent = i === 4 ? '₹37,500' : good; if (i === 4) { wire.classList.add('ok'); qa.textContent = 'The report says ₹37,500. QA can close the ticket.'; } }, still ? 0 : 260 * i + 120)); });
    $('#newbug').addEventListener('click', reset); reset(); return {};
  },

  /* ---------- Deepcytes: roles and doors ---------- */
  deepcytes() {
    const who = $$('.who button'), doors = $$('.door'), out = $('#lock'), NAME = ['Nobody', 'Viewer', 'Analyst', 'Admin']; let role = 1, timers = [];
    const shut = () => { timers.forEach(clearTimeout); timers = []; doors.forEach((d) => { d.classList.remove('open', 'no'); $('i', d).textContent = ''; }); };
    const knock = (d) => { const ok = role >= +d.dataset.n; d.classList.remove('no'); void d.offsetWidth; $('i', d).textContent = ok ? '200' : role ? '403' : '401'; d.classList.add(ok ? 'open' : 'no'); return ok; };
    who.forEach((b, i) => b.addEventListener('click', () => { role = i; who.forEach((q) => q.setAttribute('aria-pressed', q === b)); shut(); out.textContent = i ? `Signed in as ${NAME[i]}.` : 'Not signed in.'; }));
    doors.forEach((d) => d.addEventListener('click', () => { if (d.classList.contains('open')) { d.classList.remove('open'); $('i', d).textContent = ''; return; } out.textContent = knock(d) ? '200. Come in.' : role ? `403. ${NAME[role]}s can’t do that.` : '401. Sign in first.'; }));
    $('#knock').addEventListener('click', () => { shut(); let n = 0; doors.forEach((d, i) => timers.push(setTimeout(() => { if (knock(d)) n++; if (i === 7) out.textContent = `${n} of 8 doors open for ${role ? NAME[role].toLowerCase() + 's' : 'nobody'}.`; }, still ? 0 : i * 110))); });
    return {};
  },

  /* ---------- DigiVeritaz: four sources that say no, and what to do about it ---------- */
  digiveritaz() {
    const c = $('#lanes'), out = $('#rows'), A = $('#hammer'), B = $('#backoff'), NEED = 14, names = [['Instagram', '#A3195B'], ['Facebook', '#2F6FE0'], ['LinkedIn', '#0C6F8F'], ['Google Search', '#1E9E5A']]; let polite = false, balls = [], lanes = [];
    const reset = () => { balls = []; lanes = names.map((_, i) => ({ heat: 0, got: 0, next: .3 + i * .22, wait: 0, tries: 0, shut: 0, flash: 0 })); };
    const set = (p) => { polite = p; reset(); A.setAttribute('aria-pressed', !p); B.setAttribute('aria-pressed', p); A.classList.toggle('line', p); B.classList.toggle('line', !p); };
    A.addEventListener('click', () => set(false)); B.addEventListener('click', () => set(true)); reset();
    const ask = (i) => balls.push({ i, x: 0, v: 1.25, state: 'go', y: 0, vy: 0, r: Math.random() });
    c.addEventListener('pointerdown', (e) => { const r = c.getBoundingClientRect(), i = Math.floor((e.clientY - r.top) / r.height * 4); for (let k = 0; k < 5; k++) setTimeout(() => ask(clamp(i, 0, 3)), k * 60); });
    return loop((t, dt) => {
      const [x, w, h] = fit(c), lh = h / 4, small = w < 520, x0 = small ? 74 : 132, gate = x0 + (w - x0) * (small ? .4 : .46), tx = gate + (small ? 26 : 46), cell = Math.min((w - tx) / NEED, lh * .62); x.clearRect(0, 0, w, h); x.textBaseline = 'middle';
      lanes.forEach((L, i) => {
        L.heat = Math.max(0, L.heat - dt * 1.6); L.flash = Math.max(0, L.flash - dt * 3); if (L.shut > 0 && L.heat < .5) L.shut = 0; if (L.wait > 0) L.wait -= dt; const y = lh * (i + .5), out_ = balls.filter((b) => b.i === i && b.state === 'go').length;
        if (L.got < NEED) { L.next -= dt; if (L.next <= 0 && L.wait <= 0 && (!polite || !out_)) { ask(i); L.next = polite ? .16 : .24; } }
        x.fillStyle = 'rgba(20,17,15,.14)'; x.fillRect(x0, y - 2, gate - x0, 4); x.fillStyle = '#14110F'; x.font = `700 ${small ? 13 : 17}px Anek, sans-serif`; x.textAlign = 'left'; x.fillText(small && i === 3 ? 'Google' : names[i][0], 0, y);
        for (let k = 0; k < NEED; k++) { x.fillStyle = k < L.got ? names[i][1] : 'rgba(255,248,232,.28)'; const s = cell * .84; x.fillRect(tx + k * cell, y - s / 2, s, s); }
        const shut = L.shut > 0, gh = lh * .72, gap = shut ? 0 : gh * .2; x.fillStyle = shut ? '#14110F' : '#FFF8E8'; x.fillRect(gate - 5, y - gh / 2, 10, gh / 2 - gap); x.fillRect(gate - 5, y + gap, 10, gh / 2 - gap);
        if (L.got >= NEED) return; if (polite && L.wait > 0) { x.fillStyle = '#14110F'; x.font = `800 ${small ? 13 : 18}px Anybody, sans-serif`; x.textAlign = 'center'; x.fillText(`wait ${L.said} s`, (x0 + gate) / 2, y - lh * .27); x.fillRect(x0, y - 2, (gate - x0) * clamp(1 - L.wait / L.full), 4); }
      });
      for (const b of balls) {
        const L = lanes[b.i], y = lh * (b.i + .5); if (b.state === 'go') { b.x += b.v * dt; if (b.x >= 1) { if (L.shut > 0 || L.heat > 3.2) { L.shut = 1; L.heat = Math.min(5, L.heat + (polite ? .5 : 1)); L.flash = 1; b.state = 'no'; b.v = -(.35 + b.r * .5); b.vy = -(90 + b.r * 130); if (polite && L.wait <= 0) { L.said = 2 ** L.tries; L.tries++; L.full = L.wait = L.said * .62; } } else { L.heat += 1; L.tries = 0; b.state = 'in'; b.k = L.got + balls.filter((q) => q.i === b.i && q.state === 'in' && q !== b).length; b.t = 0; } } }
        else if (b.state === 'no') { b.x += b.v * dt; b.vy += 620 * dt; b.y += b.vy * dt; if (b.y > h) b.dead = true; } else { b.t += dt * 4.5; if (b.t >= 1) { L.got = Math.min(NEED, L.got + 1); b.dead = true; } }
        const px = b.state === 'in' ? lerp(gate, tx + Math.min(b.k, NEED - 1) * cell + cell * .42, ease(b.t)) : lerp(x0, gate - 12, b.x), py = y + b.y - (b.state === 'in' ? Math.sin(b.t * Math.PI) * lh * .3 : 0); x.fillStyle = b.state === 'no' ? '#14110F' : names[b.i][1]; x.beginPath(); x.arc(px, py, small ? 6 : 9, 0, 7); x.fill();
      }
      lanes.forEach((L, i) => { if (L.flash > 0 && !(polite && L.wait > 0)) { x.fillStyle = '#FFF8E8'; x.font = `900 ${small ? 19 : 28}px Anybody, sans-serif`; x.textAlign = 'right'; x.fillText('429', gate - 14, lh * (i + .5) - lh * .24); } });
      balls = balls.filter((b) => !b.dead); const got = lanes.reduce((s, l) => s + l.got, 0), no = lanes.filter((l) => l.shut > 0).length, text = got === NEED * 4 ? 'All 56 rows are in, in one table.' : `${got} of 56 rows${no ? polite ? '. Backing off.' : `. ${no === 4 ? 'All four gates are' : `${no} ${no === 1 ? 'gate is' : 'gates are'}`} shut.` : '.'}`; if (out.textContent !== text) out.textContent = text;
    });
  },
};
show(shifts.some((s) => s.id === location.hash.slice(1)) ? location.hash.slice(1) : 'digiveritaz', true);
document.addEventListener('visibilitychange', () => now && (document.hidden ? run[now.id]?.stop?.() : run[now.id]?.start?.()));
