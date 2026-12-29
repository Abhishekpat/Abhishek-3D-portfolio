// About: every tool is a ball. They fall in, pile up, and tell you where they were used.
import './page.js';
import { tools, projects, roles } from '../site/data.mjs';
const $ = (s) => document.querySelector(s), { hypot, abs, min, max, sin, cos, sqrt, PI, random } = Math, clamp = (v, a, b) => min(b, max(a, v));
const pit = $('.tools'), room = $('.player'), out = $('#used');
const link = (id) => { if (projects[id]) return `<a href="/projects/#${id}">${projects[id].name}</a>`; const r = roles.find((q) => q.id === id); return r ? `<a href="/experience/#${id}">${r.short || r.name}</a>` : 'this website'; };
const list = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`);

if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
  document.body.classList.add('pit-on'); let W = 0, H = 0, awake = false, last = 0, calm = 0, started = false; const holds = new Map();
  const balls = [...pit.children].map((el, i) => { const [name, , uses] = tools[i], b = el.querySelector('button'); return { el, b, spin: b.firstElementChild, name, uses, x: 0, y: -999, vx: 0, vy: 0, a: 0, w: 0, r: 40, held: null, in: false }; });
  const size = () => {
    W = room.clientWidth; const u = clamp(sqrt(W * 760) * .0385, 25, 46); let area = 0; for (const o of balls) { o.r = u * (1 + min(o.uses.length, 7) * .085); area += PI * o.r * o.r; const d = o.r * 2; o.b.style.width = o.b.style.height = `${d}px`; o.b.style.fontSize = `${min(o.r * .52, d * .84 / (o.name.length * .47)).toFixed(1)}px`; }
    room.style.setProperty('--pit', `${Math.round(area * 1.22 / W + u * 1.3)}px`); H = room.clientHeight; 
  };
  const show = (o) => { o.el.style.transform = `translate3d(${(o.x - o.r).toFixed(1)}px,${(o.y - o.r).toFixed(1)}px,0)`; o.spin.style.transform = `rotate(${o.a.toFixed(3)}rad)`; };
  function step(dt) {
    for (const o of balls) {
      if (!o.in) continue; if (o.held) { const k = 1 - Math.exp(-dt * 34), px = o.x, py = o.y; o.x += (o.held.x - o.x) * k; o.y += (o.held.y - o.y) * k; o.vx += ((o.x - px) / dt - o.vx) * .2; o.vy += ((o.y - py) / dt - o.vy) * .2; }
      else { o.vy += 2300 * dt; o.x += o.vx * dt; o.y += o.vy * dt; } o.a += o.w * dt; o.w += (-sin(o.a) * 60 - o.w * 3.4) * dt; // weighted, so the name rolls back upright
    }
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < balls.length; i++) {
        const o = balls[i]; if (!o.in) continue;
        for (let j = i + 1; j < balls.length; j++) {
          const q = balls[j]; if (!q.in) continue; const dx = q.x - o.x, dy = q.y - o.y, s = o.r + q.r; if (abs(dx) > s || abs(dy) > s) continue; const d = hypot(dx, dy) || .01; if (d >= s) continue;
          const nx = dx / d, ny = dy / d, mo = o.held ? 0 : 1 / (o.r * o.r), mq = q.held ? 0 : 1 / (q.r * q.r), m = mo + mq; if (!m) continue; const k = max(0, s - d - .3) * .5 / m; o.x -= nx * k * mo; o.y -= ny * k * mo; q.x += nx * k * mq; q.y += ny * k * mq;
          const rx = q.vx - o.vx, ry = q.vy - o.vy, vn = rx * nx + ry * ny; if (vn >= 0) continue; const J = -(1 + (vn < -140 ? .42 : 0)) * vn / m; o.vx -= nx * J * mo; o.vy -= ny * J * mo; q.vx += nx * J * mq; q.vy += ny * J * mq;
          const vt = (rx * -ny + ry * nx) * .08; if (abs(vt) > 3) { o.w += vt / o.r; q.w += vt / q.r; }
        }
        if (o.held) continue; const hit = (nx, ny, d) => { o.x += nx * d; o.y += ny * d; const vn = o.vx * nx + o.vy * ny; if (vn < 0) { const e = vn < -160 ? .5 : 0; o.vx -= (1 + e) * vn * nx; o.vy -= (1 + e) * vn * ny; } };
        if (o.y + o.r > H) { hit(0, -1, o.y + o.r - H); if (abs(o.vx) > 30) o.w += (o.vx / o.r - o.w) * .12; o.vx *= .988; } if (o.x < o.r) hit(1, 0, o.r - o.x); if (o.x > W - o.r) hit(-1, 0, o.x + o.r - W);
      }
    }
    for (const o of balls) { const v = hypot(o.vx, o.vy); if (v > 3600) { o.vx *= 3600 / v; o.vy *= 3600 / v; } o.vx *= 1 - .25 * dt; }
  }
  function frame(t) {
    if (!awake) return; const dt = min(.034, (t - last) / 1000 || .016); last = t; const n = Math.ceil(dt / .0045); for (let i = 0; i < n; i++) step(dt / n); let fast = 0; for (const o of balls) if (o.in) { show(o); fast = max(fast, hypot(o.vx, o.vy) - 14, abs(o.w) * 14 - 1, abs(sin(o.a)) * 40 - 2); }
    calm = fast > 6 || holds.size ? 0 : calm + 1; if (calm > 24 && balls.every((o) => o.in)) { awake = false; return; } requestAnimationFrame(frame);
  }
  const wake = () => { calm = 0; if (!awake) { awake = true; last = performance.now(); requestAnimationFrame(frame); } };

  /* choose one: it says where it was used, and everything that worked beside it jumps */
  function tell(o) {
    balls.forEach((q) => q.b.setAttribute('aria-pressed', q === o)); out.innerHTML = o.uses.length ? `<b>${o.name}</b> went into ${list(o.uses.map(link))}.` : `<b>${o.name}</b> is part of my everyday kit.`;
    if (o.uses.length) for (const q of balls) if (q !== o && q.in && !q.held && q.uses.some((u) => u !== 'site' && o.uses.includes(u))) { q.vy -= 520 + random() * 260; q.vx += (random() - .5) * 160; q.w += (random() - .5) * 7; } wake();
  }
  const at = (e) => { const r = room.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  balls.forEach((o) => {
    o.b.addEventListener('pointerdown', (e) => { if (e.button) return; const [x, y] = at(e); holds.set(e.pointerId, { o, dx: o.x - x, dy: o.y - y, sx: x, sy: y, far: false }); try { o.b.setPointerCapture(e.pointerId); } catch {} });
    o.b.addEventListener('pointermove', (e) => { const h = holds.get(e.pointerId); if (!h) return; const [x, y] = at(e); if (!h.far && hypot(x - h.sx, y - h.sy) > 5) { h.far = true; o.el.style.zIndex = 3; o.b.classList.add('held'); } if (h.far) { o.held = { x: clamp(x + h.dx, o.r, W - o.r), y: min(y + h.dy, H - o.r) }; wake(); } });
    const up = (e) => { const h = holds.get(e.pointerId); if (!h) return; holds.delete(e.pointerId); o.held = null; o.el.style.zIndex = ''; o.b.classList.remove('held'); o.skip = h.far; if (h.far) { o.w += clamp(o.vx / o.r * .6, -14, 14); wake(); setTimeout(() => { o.skip = false; }, 0); } }; o.b.addEventListener('pointerup', up); o.b.addEventListener('pointercancel', up);
    o.b.addEventListener('click', () => { if (!o.skip) tell(o); });
  });
  $('#shake').addEventListener('click', () => { for (const o of balls) if (o.in) { o.vy = -(900 + random() * 900); o.vx = (random() - .5) * 1300; o.w = (random() - .5) * 16; } wake(); });

  const rain = () => { if (started) return; started = true; size(); const seen = max(0, -room.getBoundingClientRect().top); balls.map((o) => [random(), o]).sort((a, b) => a[0] - b[0]).forEach(([, o], i) => setTimeout(() => { o.x = o.r + random() * (W - o.r * 2); o.y = seen - o.r - 10; o.vy = 120; o.vx = (random() - .5) * 260; o.w = (random() - .5) * 8; o.in = true; wake(); }, 350 + i * 62)); };
  size(); document.fonts.ready.then(() => { const h = H; size(); if (started && h !== H) wake(); }); new IntersectionObserver(([e], io) => { if (e.isIntersecting) { io.disconnect(); rain(); } }).observe($('#pitline'));
  new ResizeObserver(() => { if (room.clientWidth !== W || room.clientHeight !== H) { size(); for (const o of balls) if (o.in) { o.x = clamp(o.x, o.r, W - o.r); o.y = min(o.y, H - o.r); } wake(); } }).observe(room);
  if (new URLSearchParams(location.search).has('debug')) window.__b = balls;
}
