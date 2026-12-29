// Small, separate behaviours for the inner pages. No 3D library here.
import './bar.js';
const $ = (s) => document.querySelector(s), clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fit = (c, cap = 1.5) => { const d = Math.min(devicePixelRatio || 1, cap), w = c.clientWidth, h = c.clientHeight; if (c.width !== Math.round(w * d) || c.height !== Math.round(h * d)) { c.width = Math.round(w * d); c.height = Math.round(h * d); } return [c.getContext('2d'), c.width, c.height, d]; };

/* the bar steps aside on the way down */
const bar = $('.bar'); let was = scrollY;
if (!document.body.matches('.lost')) addEventListener('scroll', () => { const y = scrollY; if (Math.abs(y - was) < 6 && y > 80) return; bar.classList.toggle('away', y > was && y > 120); bar.classList.toggle('solid', y > innerHeight * .5 && y <= was); was = y; }, { passive: true });
bar.addEventListener('focusin', () => bar.classList.remove('away'));

/* about: the portrait is made of squares, and squares move like knights */
const jig = $('.jig');
if (jig && !still) {
  const C = 6, R = 7, img = jig.querySelector('img'), cells = [], slot = []; let busy = false;
  for (let i = 0; i < C * R; i++) { const e = document.createElement('i'), x = i % C, y = Math.floor(i / C); e.style.cssText = `left:${x / C * 100}%;top:${y / R * 100}%;width:${100 / C + .15}%;height:${100 / R + .15}%;background-size:${C * 100}% ${R * 100}%;background-position:${x / (C - 1) * 100}% ${y / (R - 1) * 100}%`; jig.append(e); cells.push(e); slot.push(i); }
  const knight = (a, b) => Math.abs(a % C - b % C) * Math.abs(Math.floor(a / C) - Math.floor(b / C)) === 2;
  const pairs = (max) => { const used = new Set(), out = []; for (let t = 0; t < 400 && out.length < max; t++) { const a = Math.floor(Math.random() * C * R), b = Math.floor(Math.random() * C * R); if (knight(a, b) && !used.has(a) && !used.has(b)) { used.add(a).add(b); out.push([a, b]); } } return out; };
  const put = (c, s, prev, ms) => { const X = (q) => (q % C - c % C) * 100, Y = (q) => (Math.floor(q / C) - Math.floor(c / C)) * 100, long = Math.abs(X(s) - X(prev)) > 150, mid = long ? [X(s), Y(prev)] : [X(prev), Y(s)]; return cells[c].animate([{ transform: `translate(${X(prev)}%,${Y(prev)}%)` }, { transform: `translate(${mid[0]}%,${mid[1]}%)`, offset: .6 }, { transform: `translate(${X(s)}%,${Y(s)}%)` }], { duration: ms, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' }).finished; };
  const hop = (list, ms) => Promise.all(list.flatMap(([a, b]) => { const p = slot[a], q = slot[b]; slot[a] = q; slot[b] = p; return [put(p, b, a, ms), put(q, a, b, ms)]; }));
  const run = async (rounds, max, ms) => { if (busy) return; busy = true; jig.classList.add('play'); const seq = []; for (let i = 0; i < rounds; i++) { const p = pairs(max); seq.push(p); await hop(p, ms); } await new Promise((r) => setTimeout(r, 140)); for (const p of seq.reverse()) await hop(p, ms); jig.classList.remove('play'); cells.forEach((c) => c.getAnimations().forEach((a) => a.cancel())); busy = false; };
  const go = () => setTimeout(() => run(3, 13, 400), 650); img.complete ? go() : img.addEventListener('load', go, { once: true });
  jig.addEventListener('pointerenter', () => run(1, 10, 420)); jig.addEventListener('click', () => run(3, 14, 360));
}

/* the film: scroll turns the pictures */
const reel = $('.reel');
if (reel && !still) {
  reel.classList.add('moving');
  const c = reel.querySelector('canvas'), step = innerWidth < 760 ? 2 : 1, n = Math.ceil(reel.dataset.count / step), base = reel.dataset.film, im = [], title = reel.querySelector('.title'); let cur = 0, shown = -1, seen = 0, at = 0;
  const order = [...Array(n).keys()].sort((a, b) => (a % 4 ? 1 : 0) - (b % 4 ? 1 : 0) || a - b);
  (async () => { for (let i = 0; i < order.length; i += 4) await Promise.all(order.slice(i, i + 4).map(async (k) => { const g = new Image(); g.src = `${base}${String(k * step).padStart(2, '0')}.webp`; try { await g.decode(); im[k] = g; } catch {} })); })();
  const near = (i) => { for (let d = 0; d < n; d++) { if (im[i - d]) return im[i - d]; if (im[i + d]) return im[i + d]; } };
  const draw = (x, g, W, H, a) => { const s = Math.max(W / g.width, H / g.height), w = g.width * s, h = g.height * s; x.globalAlpha = a; x.drawImage(g, (W - w) / 2, (H - h) / 2, w, h); };
  let top = 0, len = 1; const measure = () => { top = reel.offsetTop; len = reel.offsetHeight - innerHeight; shown = -1; }; measure(); addEventListener('resize', measure);
  (function loop() {
    requestAnimationFrame(loop); const t = clamp((scrollY - top) / len); if (scrollY > top + len + innerHeight) return; const now = performance.now(); if (scrollY !== seen) { seen = scrollY; at = now; } const goal = clamp(t * 1.12) * (n - 1); cur += ((now - at > 160 ? Math.round(goal) : goal) - cur) * .16; if (Math.abs(cur - Math.round(cur)) < .004) cur = Math.round(cur);
    const have = im.filter(Boolean).length, key = cur.toFixed(2) + have + innerWidth; if (key === shown || !have) return; shown = key;
    const [x, W, H] = fit(c), i = Math.floor(cur), a = near(i), b = near(Math.min(n - 1, i + 1)); draw(x, a, W, H, 1); if (b && b !== a) draw(x, b, W, H, clamp((cur - i - .25) * 2));
    const o = clamp(1 - t * 5.5); title.style.opacity = o; title.style.visibility = o ? 'visible' : 'hidden'; title.style.transform = `translateY(${(-t * 420).toFixed(1)}px)`;
  })();
}

/* the gym clock */
const led = $('#led b');
if (led) { const t0 = performance.now() - performance.now(); setInterval(() => { led.textContent = Math.min(1000, Math.floor((performance.now() - t0) / 1000)); }, 250); }

/* voicetrace: a sentence becomes a row */
const wave = $('#wave');
if (wave) {
  const said = $('#spoken'), book = $('.book'), stage = $('#stage'), btns = [...document.querySelectorAll('.tongues button')]; let t0 = performance.now(), seed = 1, seen = true, done = false;
  new IntersectionObserver(([e]) => { seen = e.isIntersecting; }).observe(stage);
  btns.forEach((b, i) => b.addEventListener('click', () => { btns.forEach((q) => q.setAttribute('aria-pressed', q === b)); said.textContent = b.dataset.text; said.lang = b.dataset.lang; seed = i * 3.7 + 1; t0 = performance.now(); done = false; }));
  const cells = () => { const s = stage.getBoundingClientRect(); return [...book.querySelectorAll('tbody td')].map((d) => { const r = d.getBoundingClientRect(); return [r.left - s.left, r.top - s.top, r.width, r.height]; }); };
  let box = []; const ro = new ResizeObserver(() => { box = cells(); done = false; }); ro.observe(stage);
  const ease = (t) => t * t * (3 - 2 * t), N = 132;
  (function loop(now) {
    requestAnimationFrame(loop); if (!seen || done || !box.length) return; const t = still ? 9 : (now - t0) / 1000 || 0, [x, W, H, d] = fit(wave); x.clearRect(0, 0, W, H); const talk = clamp(t / 1.5), fly = clamp((t - 1.5) / 1.5);
    const y0 = (box[0][1] - 40) * .62, span = W / d;
    for (let i = 0; i < N; i++) {
      const u = i / N, amp = Math.abs(Math.sin(i * .37 + seed) * Math.sin(i * .113 + seed * 2.1) + .35 * Math.sin(i * 1.7 + seed)) * Math.sin(Math.PI * u) ** .6, on = clamp((talk * 1.25 - u) * 6);
      const c = box[i % box.length], j = Math.floor(i / box.length) / (N / box.length), f = ease(clamp(fly * 1.8 - u * .8)), h0 = 6 + amp * 120 * on * (1 + .18 * Math.sin(t * 13 + i)), X = u * span, tx = c[0] + j * c[2], ty = c[1] + c[3] - 3;
      const px = X + (tx - X) * f, py = y0 + (ty - y0) * ease(clamp(f * 1.15)) - Math.sin(f * Math.PI) * 60, h = h0 + (5 - h0) * f, w = 4 + (c[2] / (N / 4) + .6 - 4) * f;
      x.fillStyle = `rgba(25,178,107,${(.25 + .75 * on).toFixed(2)})`; x.fillRect(px * d, (py - h / 2) * d, w * d, h * d);
    }
    book.style.setProperty('--in', fly); [...book.querySelectorAll('tbody td')].forEach((q) => { q.style.opacity = still ? 1 : clamp((fly - .72) * 4); }); if (t > 3.4) done = true;
  })(performance.now());
}

/* 404: the rice */
const rice = $('#rice');
if (rice) {
  const btn = $('#double'), out = $('#count'), wrap = $('.top'); let sq = 1, drawn = 0, goal = 1, cap = 262144, x, W, H, d;
  const fresh = () => { [x, W, H, d] = fit(rice, 2); x.clearRect(0, 0, W, H); drawn = 0; }; fresh(); addEventListener('resize', fresh);
  const tint = ['#fbfcf6', '#f3f0df', '#fffdf4', '#e7e2cc'];
  (function loop() {
    requestAnimationFrame(loop); if (drawn >= goal) return; const t0 = performance.now(), step = Math.max(1, goal / 40);
    for (let i = 0; i < step && drawn < goal; i++, drawn++) { const a = Math.random() * 6.283, l = (4.2 + Math.random() * 2.4) * d, px = drawn ? Math.random() * W : W * .7, py = drawn ? Math.random() * H : H * .4; x.save(); x.translate(px, py); x.rotate(a); x.fillStyle = 'rgba(5,40,24,.35)'; x.beginPath(); x.ellipse(1.2 * d, 1.6 * d, l, l * .3, 0, 0, 6.3); x.fill(); x.fillStyle = tint[drawn & 3]; x.beginPath(); x.ellipse(0, 0, l, l * .3, 0, 0, 6.3); x.fill(); x.restore(); if (!(i & 255) && performance.now() - t0 > 9) break; }
  })();
  btn.addEventListener('click', () => {
    if (sq >= 64) return; sq++; const n = 2n ** BigInt(sq - 1); goal = Number(n < BigInt(cap) ? n : BigInt(cap)); wrap.classList.toggle('buried', sq > 12); document.body.classList.toggle('deep', sq > 12);
    out.textContent = n > BigInt(cap) ? `${n.toLocaleString('en-IN')} grains, square ${sq} of 64. Your screen gave up at ${cap.toLocaleString('en-IN')}.` : `${n.toLocaleString('en-IN')} grains, square ${sq} of 64`;
  });
}
