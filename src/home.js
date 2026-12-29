// Home: a board you play. The page never scrolls; you spin it, zoom it, and send the knight wherever you like.
import './bar.js';
import { items, wins, leap } from '../site/data.mjs';
import { createSound } from './sound.js';
import { wireForm } from './form.js';

const $ = (s) => document.querySelector(s), $$ = (s) => [...document.querySelectorAll(s)];
const root = document.documentElement, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const canvas = $('#world'), letter = $('#letter'), sound = createSound(), byId = Object.fromEntries(items.map((i) => [i.id, i]));
wireForm($('#form'));

/* ---------- the letter opens out of the ball ---------- */
let world = null, asked = null;
function openLetter() {
  if (letter.open) return; asked = document.activeElement; const [x, y] = world ? world.body() : [innerWidth / 2, innerHeight / 2];
  letter.style.setProperty('--x', `${x}px`); letter.style.setProperty('--y', `${y}px`); letter.showModal(); requestAnimationFrame(() => letter.classList.add('open')); sound.hit(1.4);
}
function closeLetter() { letter.classList.remove('open'); setTimeout(() => { letter.close(); (asked?.isConnected ? asked : $('#write')).focus({ preventScroll: true }); }, root.classList.contains('live') ? 420 : 0); }
$('#write').addEventListener('click', openLetter); $('.close').addEventListener('click', closeLetter);
letter.addEventListener('cancel', (e) => { e.preventDefault(); closeLetter(); });
$('.bar .hire').addEventListener('click', (e) => { e.preventDefault(); openLetter(); });
$('#sound').addEventListener('click', (e) => { const on = sound.toggle(); e.currentTarget.setAttribute('aria-pressed', on); e.currentTarget.textContent = on ? 'Sound on' : 'Sound off'; });

const flatten = () => { root.classList.remove('live', 'ready'); delete root.dataset.at; canvas.remove(); };
if (root.classList.contains('live')) start().catch((e) => { console.warn('3D unavailable, showing the flat version', e); flatten(); });
else if (location.hash === '#contact') openLetter();

async function start() {
  const { createWorld } = await import('./world/world.js');
  const small = matchMedia('(pointer: coarse)').matches && Math.min(screen.width, screen.height) < 820;
  await document.fonts.load('900 40px Anybody').catch(() => {});
  let quiet = true, made = 0;
  const memory = (() => { try { return JSON.parse(sessionStorage.board || 'null'); } catch { return null; } })();
  const save = () => { sessionStorage.board = JSON.stringify({ seen: [...W.seen], here: W.here }); };
  const at = (name) => { root.dataset.at = name; };

  /* ---------- what the page shows in each state ---------- */
  const lobby = $('#lobby'), next = $('#next'), nextList = next.querySelector('ul'), count = $('#count'), stops = Object.fromEntries($$('.stop').map((s) => [s.id, s])), prizes = items.length - 3; let shown = null, chosen = null, byKey = false;
  const show = (id) => { if (shown) stops[shown].classList.remove('on'); shown = id; if (id) stops[id].classList.add('on'); };
  const tally = () => { const n = [...W.seen].filter((i) => !['me', 'contact', 'shot'].includes(i)).length; count.textContent = n ? n === prizes ? `You took all ${prizes}. The board is yours.` : `${n} of ${prizes} captured` : ''; };
  const pick = (g) => { chosen = g; W.filter(g); for (const b of $$('.groups button')) { const on = b.dataset.group === g; b.setAttribute('aria-expanded', on); b.parentElement.classList.toggle('on', on); } lobby.classList.toggle('picked', !!g); };
  const focus = (el) => { if (byKey) el?.focus({ preventScroll: true }); };
  const url = (hash) => { const to = location.pathname + location.search + hash; if (to !== location.pathname + location.search + location.hash) history.pushState(null, '', to); };
  const card = (w) => { $('#card').innerHTML = w ? `<img src="/img/me/${w.id}.webp" alt="${w.alt}" width="${w.w}" height="${w.h}"><p><b>${w.big}, ${w.name}.</b> ${w.what}</p>` : ''; };

  const W = await createWorld(canvas, { small, on: {
    hit: (p) => { if (!quiet) sound.hit(p); },
    tilt: () => { at('tilt'); },
    leave: () => { show(null); pick(null); at('travel'); },
    board: (first) => { show(null); at('board'); tally(); save(); url(''); $('#sun').value = W.sunAt * 10; if (!first) focus(lobby.querySelector('h2')); },
    open(id) {
      show(id); at(id === 'shot' ? 'shot' : 'stop'); url(`#${id}`); save(); $('#sun').value = W.sunAt * 10; const drag = stops[id].querySelector('.drag input'); if (drag) drag.value = 0;
      nextList.innerHTML = items.filter((i) => leap(i.sq, byId[id].sq)).map((i) => `<li><a href="#${i.id}">${i.name}</a></li>`).join('');
      if (id === 'shot') { made = 0; card(null); $('#tip').textContent = 'Pull the ball back, line the dots up with the ring, let go.'; $('#auto').textContent = 'Shoot for me'; } focus(stops[id].querySelector('h2'));
    },
    score(n) { made = n; card(wins[(n - 1) % 5]); $('#tip').textContent = n < 5 ? `${n} of 5. Now from further back.` : 'All five. From half court, too.'; if (n >= 5) $('#auto').textContent = 'Again'; },
    miss() { $('#tip').textContent = 'Missed. Line the last dot up with the middle of the ring.'; },
    won() {},
  } });
  world = W;

  /* ---------- size ---------- */
  let vw = 0, vh = 0, dpr = Math.min(devicePixelRatio || 1, 1.5), dead = false;
  const resize = () => { if (dead) return; const w = canvas.clientWidth, h = canvas.clientHeight; if (w === vw && h === vh) return; vw = w; vh = h; W.resize(w, h, dpr); };
  resize(); addEventListener('resize', resize); new ResizeObserver(resize).observe(canvas);

  /* ---------- labels ---------- */
  const tags = $('#tags'), tag = Object.fromEntries(items.map((i) => { const a = document.createElement('a'); a.href = `#${i.id}`; a.tabIndex = -1; a.textContent = i.name; a.style.visibility = 'hidden'; tags.append(a); return [i.id, { a, w: 0, on: false }]; })); let over = null;
  const SPOTS = [[0, 0], [-.6, 24], [.6, 24], [0, -31], [-.75, -16], [.75, -16], [0, 58], [-.9, 52], [.9, 52]];
  function labels() {
    const board = W.mode === 'board', list = [];
    for (const i of items) {
      const t = tag[i.id], on = board && (over === i.id || (chosen ? i.group === chosen : leap(W.here, i.sq) && W.here !== i.sq)); let pos = on && W.spot(i.id);
      if (!pos || !pos[3]) { if (t.on) { t.on = false; t.a.style.visibility = 'hidden'; t.a.classList.remove('in'); } continue; }
      if (!t.w) t.w = t.a.offsetWidth; list.push({ i, t, x: clamp(pos[0], t.w / 2 + 8, vw - t.w / 2 - 8), y: pos[1], z: pos[2] });
    }
    // Nearest pieces choose first; a label that would land on another tries beside, then above.
    list.sort((a, b) => (b.i.id === over) - (a.i.id === over) || a.z - b.z); const put = [];
    for (const l of list) {
      const w = l.t.w, free = (n) => { const [a, b] = SPOTS[n], x = clamp(l.x + a * w, w / 2 + 8, vw - w / 2 - 8), y = l.y + b; return put.every((p) => Math.abs(p.x - x) > (p.w + w) / 2 + 4 || Math.abs(p.y - y) > 29) && { x, y, w }; };
      let n = l.t.n || 0, q = free(n) || SPOTS.reduce((r, _, m) => r || ((n = m), free(m)), null); if (!q) { n = 0; q = { x: l.x, y: l.y - 90, w }; } l.t.n = n; put.push(q);
      l.t.a.style.transform = `translate(${q.x.toFixed(1)}px,${q.y.toFixed(1)}px) translate(-50%,-100%)`; if (!l.t.on) { l.t.on = true; l.t.a.style.visibility = 'visible'; l.t.a.classList.add('in'); } l.t.a.classList.toggle('hot', l.i.id === over);
    }
  }

  /* ---------- going places ---------- */
  function go(id) { if (id === 'start' || !byId[id]) return false; if (W.mode === 'travel') W.skip(); if (W.open === id && W.mode === 'stop') return true; W.go(id); return true; }
  const home = () => { if (W.mode !== 'board') W.home(); };
  document.addEventListener('click', (e) => { const a = e.target.closest('a[href^="#"]'); if (e.target.closest('#tags')) return e.preventDefault(); if (a && !a.classList.contains('skip') && !a.classList.contains('hire') && go(a.getAttribute('href').slice(1))) e.preventDefault(); const b = e.target.closest('[data-go]'); if (b) go(b.dataset.go); const g = e.target.closest('[data-group]'); if (g) pick(chosen === g.dataset.group ? null : g.dataset.group); });
  $('.bar .me').addEventListener('click', (e) => { if (W.mode === 'flat') return; e.preventDefault(); home(); });
  $('#play').addEventListener('click', () => W.begin()); $('#back').addEventListener('click', home);
  $('#auto').addEventListener('click', () => { if (made >= 5) { made = 0; card(null); W.again(); $('#auto').textContent = 'Shoot for me'; $('#tip').textContent = 'From the top.'; } else W.auto(); });
  $('#sun').addEventListener('input', (e) => W.sun(e.target.value / 10));
  for (const r of $$('.drag input')) { r.addEventListener('input', () => { W.scrub(r.value / 1000); lean(); }); }
  let leaning = 0; const lean = () => { W.near(true); clearTimeout(leaning); leaning = setTimeout(() => { if (!hold) W.near(false); }, 2200); };
  for (const b of $$('.names a, .groups button')) { const id = b.hash?.slice(1); if (id) { b.addEventListener('pointerenter', () => { over = id; W.hover(id); }); b.addEventListener('pointerleave', () => { over = null; W.hover(null); }); b.addEventListener('focus', () => { over = id; W.hover(id); }); b.addEventListener('blur', () => { over = null; W.hover(null); }); } }

  /* ---------- hands ---------- */
  const ui = 'a,button,input,textarea,label,dialog,.panel,.lobby,.next,.dock', fingers = new Map(); let hold = null, pinch = 0, busy = 0, wheel = 0, wheelAt = 0;
  const n = (e) => [e.clientX / vw * 2 - 1, 1 - e.clientY / vh * 2], stir = () => { busy = performance.now(); };
  const link = () => stops[W.open]?.querySelector('.go a.btn, .go .btn');
  addEventListener('pointerdown', (e) => {
    byKey = false; stir(); const tag = e.target.closest('#tags a')?.hash.slice(1); if (e.button || letter.open || (!tag && e.target.closest(ui))) return; fingers.set(e.pointerId, e); if (fingers.size === 2) { const [a, b] = [...fingers.values()]; pinch = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); hold = null; return; }
    const [x, y] = n(e); W.pointer(x, y, true); hold = { id: e.pointerId, x: e.clientX, y: e.clientY, px: e.clientX, py: e.clientY, t: performance.now(), vx: 0, vy: 0, far: false, tag, on: W.mode === 'stop' ? W.onScreen(x, y) ? 'screen' : W.overToy(x, y) ? 'toy' : 'air' : W.mode, film: W.film };
    try { canvas.setPointerCapture(e.pointerId); } catch {}
  });
  addEventListener('pointermove', (e) => {
    const [x, y] = n(e), mouse = e.pointerType !== 'touch'; if (fingers.has(e.pointerId)) fingers.set(e.pointerId, e); stir();
    if (fingers.size === 2 && W.mode === 'board') { const [a, b] = [...fingers.values()], d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); if (pinch) W.zoom(d / pinch); pinch = d; return; }
    if (hold && hold.id === e.pointerId) {
      const dx = e.clientX - hold.px, dy = e.clientY - hold.py, now = performance.now(), dt = Math.max(8, now - hold.t) / 1000; hold.px = e.clientX; hold.py = e.clientY; hold.t = now; hold.vx = hold.vx * .6 + dx / dt * .4; hold.vy = hold.vy * .6 + dy / dt * .4; const gx = e.clientX - hold.x, gy = e.clientY - hold.y; if (Math.hypot(gx, gy) > 6) hold.far = true; if (!hold.far) return; root.classList.add('grab');
      if (hold.on === 'board') { W.turn(dx * .0052, dy * .0042); if (over) { over = null; W.hover(null); } } else if (hold.on === 'screen') { const r = stops[W.open]?.querySelector('.drag input'); if (r) { const v = clamp(hold.film + gx / (vw * .42)); W.scrub(v); r.value = v * 1000; W.near(true); clearTimeout(leaning); } } else if (hold.on === 'toy') W.twist(dx * .09); else if (hold.on === 'hoop') W.pull(gx / vh, gy / vh); return;
    }
    if (!mouse) return; const free = !e.target.closest?.(ui) || e.target.closest('#tags'); W.pointer(x, y, free); if (!free) { if (over && !e.target.closest('.names')) { over = null; W.hover(null); } canvas.style.cursor = ''; return; }
    if (W.mode === 'board') { const p = e.target.closest?.('#tags a') ? { id: e.target.hash.slice(1) } : W.pick(x, y); const id = p?.id && p.sq !== W.here ? p.id : null; if (id !== over) { over = id; W.hover(id); } canvas.style.cursor = p ? 'pointer' : 'grab'; }
    else if (W.mode === 'stop') canvas.style.cursor = W.onScreen(x, y) ? byId[W.open].project?.film ? 'ew-resize' : link() ? 'pointer' : '' : W.overToy(x, y) ? 'grab' : ''; else canvas.style.cursor = W.mode === 'hoop' ? 'grab' : '';
  }, { passive: true });
  const up = (e) => {
    fingers.delete(e.pointerId); if (fingers.size < 2) pinch = 0; if (!hold || hold.id !== e.pointerId) return; const h = hold; hold = null; root.classList.remove('grab'); const [x, y] = n(e); if (e.pointerType === 'touch') W.pointer(0, 0, false);
    if (h.on === 'hoop') return W.shoot(); if (h.on === 'screen' && h.far) return lean(); if (h.on === 'board' && h.far) { if (performance.now() - h.t < 60) W.fling(h.vx * .0052, h.vy * .0042); return; } if (h.far || e.type === 'pointercancel') return; if (h.tag) return void go(h.tag);
    if (W.mode === 'flat') return void W.begin(); if (W.mode === 'travel' || W.mode === 'tilting') return W.skip();
    if (W.mode === 'board') { const p = W.pick(x, y); if (p?.id && p.sq !== W.here) go(p.id); else if (p?.id && p.id !== 'shot') go(p.id); else if (p) W.wander(p.sq); else if (chosen) pick(null); } else if (h.on === 'screen') link()?.click();
  };
  addEventListener('dragstart', (e) => { if (e.target.closest?.('#tags')) e.preventDefault(); }); addEventListener('pointerup', up); addEventListener('pointercancel', up); document.addEventListener('mouseleave', () => W.pointer(0, 0, false));
  // No scrolling here: the wheel leans in and out, and the first turn of it tips the board over.
  addEventListener('wheel', (e) => {
    if (letter.open) return; e.preventDefault(); stir(); if (W.mode === 'flat') return void W.begin(); const d = clamp(e.deltaY * (e.deltaMode ? 30 : 1), -140, 140); if (W.mode === 'board') return void W.zoom(Math.exp(-d * (e.ctrlKey ? .009 : .0016)));
    if (W.mode !== 'stop' && W.mode !== 'hoop') return; const t = performance.now(); if (t - wheelAt > 400) wheel = 0; wheelAt = t; wheel += d; if (wheel < -90 && W.mode === 'stop') { W.near(true); clearTimeout(leaning); wheel = 0; } if (wheel > 260) { wheel = -1e3; W.near(false); home(); }
  }, { passive: false });
  addEventListener('touchmove', (e) => { if (!letter.open && !e.target.closest('.names, .groups, .next, .panel, .bar')) e.preventDefault(); if (W.mode === 'flat') W.begin(); }, { passive: false });
  addEventListener('keydown', (e) => {
    byKey = true; stir(); if (letter.open || e.ctrlKey || e.metaKey || e.altKey || e.target.matches('input[type=range]')) return; const k = e.key;
    if (W.mode === 'flat') { if (['ArrowDown', 'ArrowRight', ' ', 'PageDown', 'Enter'].includes(k) && !e.target.closest('a,button')) { e.preventDefault(); W.begin(); } return; }
    if (k === 'Escape') { if (chosen) pick(null); else home(); } else if (W.mode === 'board') { const s = { ArrowLeft: [-.3, 0], ArrowRight: [.3, 0], ArrowUp: [0, .15], ArrowDown: [0, -.15] }[k]; if (s) { e.preventDefault(); W.turn(...s); } else if (k === '+' || k === '=') W.zoom(1.15); else if (k === '-') W.zoom(1 / 1.15); }
    else if ((k === 'ArrowRight' || k === 'ArrowLeft') && W.mode === 'stop') { const i = items.findIndex((q) => q.id === W.open); go(items[(i + (k === 'ArrowRight' ? 1 : -1) + items.length) % items.length].id); }
  });
  addEventListener('popstate', () => { const id = location.hash.slice(1); if (byId[id]) go(id); else home(); });

  /* ---------- the loop ---------- */
  let last = performance.now(), frames = [], slow = 0, skip = false, idle = 0;
  function govern(ms) { if (ms > 100) return; frames.push(ms); if (frames.length < 50) return; const m = frames.sort((a, b) => a - b)[25]; frames = []; if (m > 20.5) { if (++slow > 1 && dpr > .75) { dpr = Math.max(.75, dpr * .82); slow = 0; W.resize(vw, vh, dpr); } } else slow = 0; }
  function frame(t) {
    if (dead) return; requestAnimationFrame(frame); if (document.hidden) { last = t; return; }
    if (W.mode === 'board' && !W.busy() && t - busy > 4000) { skip = !skip; if (skip) return; } else skip = false; const raw = t - last; last = t; if (!skip) govern(raw);
    if (W.mode === 'flat') { idle += raw; if (idle > 7500) W.begin(); } W.render(Math.min(raw / 1000, .05)); labels(); if (!hold && W.mode === 'stop') { const r = stops[W.open]?.querySelector('.drag input'); if (r && document.activeElement !== r) r.value = W.film * 1000; }
  }
  const id = location.hash.slice(1), jump = byId[id];
  if (memory || jump) { W.restore(memory?.seen || [], memory?.here); at('board'); tally(); quiet = false; } else at('flat');
  await W.prepare(); W.render(0); root.classList.add('ready'); last = performance.now() + 120; setTimeout(() => { quiet = false; requestAnimationFrame(frame); }, 120);
  if (jump) { setTimeout(() => { W.go(id); W.skip(); if (id === 'contact') openLetter(); }, 130); }

  /* The graphics chip can be taken away (phones do this in the background). Show the flat page, then start again. */
  canvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); dead = true; save(); root.classList.remove('live', 'ready'); delete root.dataset.at; canvas.style.display = 'none'; if (W.open) stops[W.open].scrollIntoView({ behavior: 'instant' }); });
  canvas.addEventListener('webglcontextrestored', () => { if (Date.now() - +(sessionStorage.lost || 0) < 60000) return; sessionStorage.lost = Date.now(); location.reload(); });
  if (import.meta.env.DEV || /[?&]debug/.test(location.search)) window.__w = { W, dpr: () => dpr };
}
