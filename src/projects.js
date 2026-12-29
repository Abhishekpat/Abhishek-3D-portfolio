// Projects: every square is stuck to a ball you can roll in any direction. It never runs out, because the far side is the near side.
import './bar.js';
import { projects } from '../site/data.mjs';
const $ = (s) => document.querySelector(s), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), { sin, cos, round, hypot, abs, PI } = Math;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches, wall = $('.mosaic'), look = $('#look');

/* ---------- one project, up close ---------- */
const ids = [...wall.children].map((l) => l.dataset.id); let asked = null;
function open(id, dir = 0) {
  const p = projects[id], i = ids.indexOf(id), at = (n) => ids[(i + n + ids.length) % ids.length]; look.style.setProperty('--bg', p.bg || { world: '#0b1b16', product: '#17643e' }[p.kind]);
  look.innerHTML = `<div class="words"><h2 id="look-h" tabindex="-1">${p.name}</h2><p class="say">${p.what || p.say}</p><p class="made">${p.made || `Built at DigiVeritaz. ${p.stack}`}</p><p class="go">${p.page ? `<a class="btn" href="${p.page}">How I built it</a>` : ''}${p.live ? `<a${p.page ? '' : ' class="btn"'} href="${p.live}" target="_blank" rel="noopener">${p.liveText || 'Visit the site'}</a>` : ''}${p.note ? `<span class="note">${p.note}</span>` : ''}</p><p class="step"><button type="button" data-to="${at(-1)}">Previous</button><button type="button" data-to="${at(1)}">Next</button></p></div><img src="${p.img}" alt="${p.alt}" width="1120" height="700"><button class="close" type="button">Close</button>`;
  if (!look.open) { asked = document.activeElement; look.showModal(); } else if (!still) look.animate([{ transform: `perspective(1500px) rotateX(${dir < 0 ? 80 : -80}deg)` }, { transform: 'none' }], { duration: 480, easing: 'cubic-bezier(.2,.8,.15,1)' }); look.scrollTop = 0; $('#look-h').focus({ preventScroll: true }); history.replaceState(null, '', `#${id}`);
}
const shut = () => { look.close(); };
look.addEventListener('close', () => { history.replaceState(null, '', location.pathname); asked?.focus?.({ preventScroll: true }); });
look.addEventListener('click', (e) => { if (e.target.closest('.close')) shut(); const b = e.target.closest('[data-to]'); if (b) open(b.dataset.to, b.textContent === 'Previous' ? -1 : 1); });
look.addEventListener('keydown', (e) => { if (e.key === 'ArrowRight') look.querySelectorAll('[data-to]')[1].click(); if (e.key === 'ArrowLeft') look.querySelectorAll('[data-to]')[0].click(); });
const plain = (e) => !(e.ctrlKey || e.metaKey || e.shiftKey || e.button);
wall.addEventListener('click', (e) => { const li = e.target.closest('li'); if (!li || !plain(e)) return; e.preventDefault(); if (moved) return; if (li.classList.contains('ask')) location.href = '/#contact'; else open(li.dataset.id); });

/* ---------- the ball ---------- */
let moved = false;
if (!still) {
  document.body.classList.add('globe-on'); const N = 6; // six by six: seventeen projects and one empty pair, for yours
  wall.insertAdjacentHTML('beforeend', '<li class="ask" data-id=""><a href="/#contact"><span class="pic" aria-hidden="true">?</span><span class="txt"><strong>Yours</strong><span>There’s one square left on this ball.</span><em>Tell me about it</em></span></a></li>');
  for (const li of wall.children) if (li.firstElementChild.tagName === 'DIV') { const d = li.firstElementChild; d.tabIndex = 0; d.setAttribute('role', 'button'); d.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(li.dataset.id); } }); }
  const cells = []; [...wall.children].forEach((li, i) => { const r = Math.floor(i / 3), c = (i % 3) * 2, [p, t] = li.firstElementChild.children, odd = r % 2; cells.push({ el: p, c: c + odd, r, li }, { el: t, c: c + 1 - odd, r, li }); });
  let S = 300, R = 900, vw = 0, vh = 0, x = 0, y = 0, vx = 26, vy = -9, held = null, to = null, over = null, kind = '', turn = 0, touched = false, last = performance.now(), lift = 0;
  const size = () => { vw = innerWidth; vh = innerHeight; S = Math.max(vw / 4.7, Math.min(vh / 2.35, vw / 1.55), 200); if (S * N < vw + S) S = (vw + S) / N + 20; R = Math.max(vw * .7, vh * .74); wall.style.setProperty('--s', `${S}px`); }; size(); addEventListener('resize', size);
  const wrap = (v) => { const L = S * N; return ((v % L) + L * 1.5) % L - L / 2; };
  const place = (q) => [wrap((q.c + .5) * S - S * N / 2 + x), wrap((q.r + .5) * S - S * N / 2 + y)];
  function draw(t) {
    requestAnimationFrame(draw); const dt = Math.min(.05, (t - last) / 1000); last = t; if (look.open || document.hidden) return;
    if (to) { const k = 1 - Math.exp(-dt * 5); x += to[0] * k; y += to[1] * k; to[0] *= 1 - k; to[1] *= 1 - k; if (hypot(...to) < .5) to = null; } else if (!held) { x += vx * dt; y += vy * dt; const k = Math.exp(-dt * (touched ? 2.4 : 0)); vx *= k; vy *= k; } lift += ((over ? 1 : 0) - lift) * (1 - Math.exp(-dt * 10));
    const P = Math.max(vw, 900) * 1.05, cx = vw > 760 ? vw * .1 : 0;
    for (const q of cells) { // a true ball: rows get narrower towards the poles
      const [px, py] = place(q), a = px / R, b = py / R; if (abs(a) > 1.4 || abs(b) > 1.25) { if (q.on !== false) { q.on = false; q.el.style.visibility = 'hidden'; } continue; } if (q.on !== true) { q.on = true; q.el.style.visibility = 'visible'; }
      const k = cos(b), z = R * (cos(a) * k - 1) + (q.li === over ? 30 * lift : 0); q.el.style.transform = `translateX(${cx.toFixed(1)}px) perspective(${P.toFixed(0)}px) translate3d(${(R * sin(a) * k).toFixed(1)}px,${(R * sin(b)).toFixed(1)}px,${z.toFixed(1)}px) rotateY(${a.toFixed(4)}rad) rotateX(${(-b).toFixed(4)}rad) scale(${(k * 1.004).toFixed(4)},1.004)`;
    }
  }
  requestAnimationFrame(draw);
  const go = (li) => { const q = cells.find((c) => c.li === li), [px, py] = place(q), far = vw > 760 ? S * .5 : 0; to = [-px - (q.c % 2 === q.r % 2 ? S * .5 : -S * .5) + far * .2, -py]; vx = vy = 0; touched = true; };

  /* point at a square and see where a knight could go from there */
  const leaps = (c) => { cells.forEach((q) => q.el.classList.remove('leap')); if (!c) return; const at = cells.find((q) => q.el === c); for (const q of cells) { let dx = abs(q.c - at.c), dy = abs(q.r - at.r); dx = Math.min(dx, N - dx); dy = Math.min(dy, N - dy); if (dx * dy === 2) q.el.classList.add('leap'); } };
  wall.addEventListener('pointerover', (e) => { if (held || e.pointerType === 'touch') return; over = e.target.closest('li'); leaps(e.target.closest('.pic, .txt')); }); wall.addEventListener('pointerleave', () => { over = null; leaps(null); });
  wall.addEventListener('pointerdown', (e) => { if (e.button) return; moved = false; touched = true; to = null; vx = vy = 0; held = { x: e.clientX, y: e.clientY, t: performance.now(), sx: e.clientX, sy: e.clientY, id: e.pointerId }; });
  addEventListener('pointermove', (e) => { if (!held || held.id !== e.pointerId) return; const dx = e.clientX - held.x, dy = e.clientY - held.y, t = performance.now(), dt = Math.max(8, t - held.t) / 1000; if (!moved && hypot(e.clientX - held.sx, e.clientY - held.sy) > 7) { moved = true; wall.classList.add('held'); over = null; leaps(null); try { wall.setPointerCapture(e.pointerId); } catch {} } if (!moved) return; held.x = e.clientX; held.y = e.clientY; held.t = t; x += dx * 1.15; y += dy * 1.15; vx = vx * .6 + dx / dt * .4; vy = vy * .6 + dy / dt * .4; });
  const up = (e) => { if (!held || held.id !== e.pointerId) return; if (performance.now() - held.t > 80) vx = vy = 0; vx = clamp(vx, -3200, 3200); vy = clamp(vy, -3200, 3200); held = null; wall.classList.remove('held'); setTimeout(() => { moved = false; }, 0); }; addEventListener('pointerup', up); addEventListener('pointercancel', up); wall.addEventListener('dragstart', (e) => e.preventDefault());
  addEventListener('wheel', (e) => { if (look.open) return; e.preventDefault(); touched = true; to = null; const k = e.deltaMode ? 30 : 1; vx -= (e.shiftKey ? e.deltaY : e.deltaX) * k * 3.4; vy -= (e.shiftKey ? 0 : e.deltaY) * k * 3.4; vx = clamp(vx, -2600, 2600); vy = clamp(vy, -2600, 2600); }, { passive: false });
  addEventListener('keydown', (e) => { if (look.open || e.target.closest('.finder')) return; const m = { ArrowLeft: [1, 0], ArrowRight: [-1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key]; if (m) { e.preventDefault(); touched = true; to = [(to?.[0] || 0) + m[0] * S, (to?.[1] || 0) + m[1] * S]; vx = vy = 0; } });
  wall.addEventListener('focusin', (e) => { if (e.target.matches(':focus-visible')) { over = e.target.closest('li'); go(over); } }); scrollTo(0, 0); addEventListener('scroll', () => scrollTo(0, 0));
  const btns = [...document.querySelectorAll('.finder button')]; btns.forEach((b) => b.addEventListener('click', () => {
    const same = kind === b.dataset.kind; kind = b.dataset.kind; turn = same ? turn + 1 : 0; btns.forEach((q) => q.setAttribute('aria-pressed', q === b)); const fits = [...wall.children].filter((l) => l.dataset.id && (!kind || projects[l.dataset.id].kind === kind)); for (const q of cells) q.el.classList.toggle('away', !!kind && !fits.includes(q.li)); if (kind) go(fits[turn % fits.length]);
  }));
}
const first = location.hash.slice(1); if (projects[first]) open(first);
