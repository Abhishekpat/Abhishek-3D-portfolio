// Wins: photographs lying on a basketball court. Drag them, throw them, or roll the ball through them.
import './bar.js';
import { wins } from '../site/data.mjs';
const $ = (s) => document.querySelector(s), { sin, cos, hypot, abs, min, max, round, random, PI, sqrt } = Math, clamp = (v, a, b) => min(b, max(a, v));
const still = matchMedia('(prefers-reduced-motion: reduce)').matches, list = $('.prints'), look = $('#look');

/* ---------- one photograph, up close ---------- */
let head = 60, foot = 80; // room kept clear for the menu and the buttons
let asked = null, moved = false;
function open(id, dir = 0) {
  const i = wins.findIndex((w) => w.id === id), w = wins[i], at = (n) => wins[(i + n + wins.length) % wins.length].id;
  look.innerHTML = `<div class="words"><h2 id="look-h" tabindex="-1">${w.big}</h2><p class="say">${w.name}</p><p class="made">${w.what}</p><p class="step"><button type="button" data-to="${at(-1)}">Previous</button><button type="button" data-to="${at(1)}">Next</button></p></div><img src="/img/me/${id}.webp" alt="${w.alt}" width="${w.w}" height="${w.h}"><button class="close" type="button">Close</button>`;
  if (!look.open) { asked = document.activeElement; look.showModal(); } else if (!still) look.querySelector('img').animate([{ transform: `perspective(1400px) rotateY(${dir < 0 ? -75 : 75}deg)` }, { transform: 'none' }], { duration: 460, easing: 'cubic-bezier(.2,.8,.15,1)' });
  look.scrollTop = 0; $('#look-h').focus({ preventScroll: true }); history.replaceState(null, '', `#${id}`);
}
look.addEventListener('close', () => { history.replaceState(null, '', location.pathname); asked?.focus?.({ preventScroll: true }); });
look.addEventListener('click', (e) => { if (e.target.closest('.close')) look.close(); const b = e.target.closest('[data-to]'); if (b) open(b.dataset.to, b.textContent === 'Previous' ? -1 : 1); });
look.addEventListener('keydown', (e) => { const b = look.querySelectorAll('[data-to]'); if (e.key === 'ArrowRight') b[1].click(); if (e.key === 'ArrowLeft') b[0].click(); });
list.addEventListener('click', (e) => { const b = e.target.closest('button'); if (b && !moved) open(b.dataset.id); });
if (wins.some((w) => w.id === location.hash.slice(1))) open(location.hash.slice(1));

/* ---------- the floor: maple, paint and varnish, drawn once ---------- */
async function floor() {
  const c = $('#court'), d = min(devicePixelRatio || 1, 1.5), W = innerWidth, H = innerHeight, x = c.getContext('2d'); await document.fonts.load('900 100px Anybody').catch(() => {}); c.width = round(W * d); c.height = round(H * d); x.scale(d, d);
  let s = 7; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, plank = clamp(H / 19, 30, 52);
  for (let y = 0; y < H; y += plank) for (let px = -r() * 420; px < W;) { const len = 260 + r() * 420; x.fillStyle = `hsl(${31 + r() * 5} ${56 + r() * 12}% ${60 + r() * 9}%)`; x.fillRect(px, y, len, plank); for (let k = 0; k < 7; k++) { x.strokeStyle = `rgba(120,62,14,${.05 + r() * .1})`; x.lineWidth = .6 + r(); const gy = y + r() * plank, w = r() * 5; x.beginPath(); x.moveTo(px, gy); x.bezierCurveTo(px + len * .3, gy + w, px + len * .6, gy - w, px + len, gy); x.stroke(); } x.fillStyle = 'rgba(88,42,8,.42)'; x.fillRect(px, y, 1.2, plank); px += len; }
  x.fillStyle = 'rgba(88,42,8,.34)'; for (let y = 0; y < H; y += plank) x.fillRect(0, y, W, 1.2);
  x.globalCompositeOperation = 'multiply'; const cx = W / 2, cy = (head + H - foot) / 2, R = min(W * .42, H * .4); // paint soaks into the grain
  x.strokeStyle = '#2f7a52'; x.lineWidth = max(7, W * .007); x.beginPath(); x.arc(cx, cy, R, 0, 7); x.stroke(); x.beginPath(); if (W > H) { x.moveTo(cx, 0); x.lineTo(cx, cy - R); x.moveTo(cx, cy + R); x.lineTo(cx, H); } else { x.moveTo(0, cy); x.lineTo(cx - R, cy); x.moveTo(cx + R, cy); x.lineTo(W, cy); } x.stroke();
  x.fillStyle = '#2b7a50'; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; try { x.fontStretch = 'extra-expanded'; } catch {} x.font = '900 100px Anybody'; const tall = H > W, w0 = x.measureText('Wins').width, fs = (tall ? H * .66 : min(W * .9, 1700)) / w0 * 100; x.font = `900 ${fs}px Anybody`; const m = x.measureText('Wins'); x.save(); x.translate(cx, cy); if (tall) x.rotate(PI / 2); x.fillText('Wins', 0, (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2); x.restore();
  x.globalCompositeOperation = 'screen'; for (const [a, b] of [[.2, .22], [.62, .3]]) { const g = x.createRadialGradient(W * a, H * b, 0, W * a, H * b, H * .55); g.addColorStop(0, 'rgba(255,238,204,.4)'); g.addColorStop(1, 'rgba(255,238,204,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H); }
  x.globalCompositeOperation = 'multiply'; const v = x.createLinearGradient(0, H * .55, 0, H); v.addColorStop(0, '#fff'); v.addColorStop(1, '#d9b98f'); x.fillStyle = v; x.fillRect(0, 0, W, H); x.globalCompositeOperation = 'source-over';
}

/* ---------- the ball: one small sphere, shaded for real ---------- */
function makeBall(c) {
  const g = c.getContext('webgl', { antialias: false, premultipliedAlpha: true }); if (!g) { c.classList.add('plain'); return () => {}; }
  const sh = (t, s) => { const o = g.createShader(t); g.shaderSource(o, s); g.compileShader(o); return o; }, p = g.createProgram();
  g.attachShader(p, sh(g.VERTEX_SHADER, 'attribute vec2 a;varying vec2 p;void main(){p=a;gl_Position=vec4(a,0.,1.);}'));
  g.attachShader(p, sh(g.FRAGMENT_SHADER, `precision highp float;varying vec2 p;uniform mat3 m;uniform float s;
    float dots(vec2 u){vec2 c=fract(u*15.)-.5;return smoothstep(.46,.16,length(c));}
    void main(){float r=length(p)*1.02,e=2.6/s;if(r>1.){gl_FragColor=vec4(0.);return;}vec3 n=vec3(p*1.02,sqrt(max(0.,1.-r*r))),q=m*n;
    float d=min(min(abs(q.x),abs(q.y)),abs(abs(q.z)-(.44+.42*q.x*q.x))),k=1.-smoothstep(.02,.02+e*1.4,d);vec3 w=pow(abs(q),vec3(5.));w/=w.x+w.y+w.z;
    float h=(dots(q.yz)*w.x+dots(q.xz)*w.y+dots(q.xy)*w.z)*(1.-k);vec3 l=normalize(vec3(-.5,.72,.7));float f=max(0.,dot(n,l));
    vec3 c=mix(vec3(.86,.29,.075)*(.8+.3*h),vec3(.07,.05,.04),k);c*=.34+.86*f+.2*pow(1.-n.z,2.);c+=vec3(1.,.9,.75)*pow(max(0.,dot(n,normalize(l+vec3(0.,0.,1.)))),26.)*.3*(.5+.7*h)*(1.-k);c+=vec3(.55,.3,.1)*max(0.,-n.y)*.22;
    float a=1.-smoothstep(1.-e*1.6,1.,r);gl_FragColor=vec4(c*a,a);}`));
  g.linkProgram(p); g.useProgram(p); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.bindAttribLocation(p, 0, 'a'); g.linkProgram(p); g.useProgram(p); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
  const um = g.getUniformLocation(p, 'm'), us = g.getUniformLocation(p, 's');
  return (m) => { const z = round(c.clientWidth * min(devicePixelRatio || 1, 2)); if (c.width !== z) { c.width = c.height = z; } g.viewport(0, 0, z, z); g.uniform1f(us, z); g.uniformMatrix3fv(um, false, m); g.drawArrays(g.TRIANGLES, 0, 3); };
}

/* ---------- the game ---------- */
if (!still) {
  document.body.classList.add('court-on'); let W = 0, H = 0, top = 1, awake = false, last = 0, calm = 0, ready = false;
  const cards = [...list.children].map((el, i) => ({ el, i, body: el.querySelector('.card'), shade: el.querySelector('.shade'), x: 0, y: 0, a: 0, vx: 0, vy: 0, w: 0, z: 0, vz: 0, rx: 0, ry: 0, flip: 0, T: 0, air: 0, hw: 100, hh: 80, held: null, go: null, z0: 0 }));
  const bc = $('#ball'), bs = $('#ballshade'), ball = { x: -300, y: 300, vx: 0, vy: 0, r: 60, held: null, m: new Float32Array([.8, .36, -.48, 0, .8, .6, .6, -.48, .64]) }, paint = makeBall(bc), holds = new Map();
  const spots = () => { const wide = W > H * 1.05, cols = wide ? 3 : 2, rows = 6 / cols, t = head + 6, b = H - foot - 6, cw = min(W - (wide ? 90 : 26), wide ? 1500 : 760) / cols, ch = (b - t) / rows; return cards.map((c, i) => ({ x: W / 2 + (i % cols - (cols - 1) / 2) * cw, y: t + (Math.floor(i / cols) + .5) * ch })); };
  const size = () => {
    W = innerWidth; H = innerHeight; head = $('.bar').offsetHeight + 6; foot = $('.tray').offsetHeight + 8; const wide = W > H * 1.05, cw = wide ? min(W * .245, (H - head - foot) * .53, 440) : min(W * .43, (H - head - foot) * .33, 340); list.style.setProperty('--w', `${cw}px`); ball.r = clamp(min(W, H) * .092, 40, 92); bc.style.width = bc.style.height = bs.style.width = bs.style.height = `${ball.r * 2}px`;
    for (const c of cards) { c.hw = c.body.offsetWidth / 2; c.hh = c.body.offsetHeight / 2; c.shade.style.height = `${c.hh * 2}px`; c.x = clamp(c.x, 0, W); c.y = clamp(c.y, 0, H); } floor();
  };
  const show = (c) => {
    c.body.style.transform = `translate3d(${(c.x - c.hw).toFixed(1)}px,${(c.y - c.hh - c.z * 46).toFixed(1)}px,0) perspective(1100px) rotateX(${(c.rx + c.flip).toFixed(4)}rad) rotateY(${c.ry.toFixed(4)}rad) rotate(${c.a.toFixed(4)}rad) scale(${(1 + c.z * .26).toFixed(4)})`;
    c.shade.style.transform = `translate3d(${(c.x - c.hw + 5 + c.z * 34).toFixed(1)}px,${(c.y - c.hh + 7 + c.z * 44).toFixed(1)}px,0) rotate(${c.a.toFixed(4)}rad) scale(${(1 + c.z * .1).toFixed(3)},${((1 + c.z * .1) * max(.12, abs(cos(c.flip)))).toFixed(3)})`; c.shade.style.opacity = (.62 / (1 + c.z * 1.1)).toFixed(3);
  };
  const lift = (c) => { c.el.style.zIndex = ++top; };
  const toss = (c, vx, vy, vz, turns) => { lift(c); c.go = null; c.vx = vx; c.vy = vy; c.vz = vz; c.T = 2 * vz / 9; const end = (random() - .5) * .5, near = Math.round((c.a - end) / (2 * PI)) * 2 * PI + end; c.w = (near - c.a) / c.T; // lands the right way up
     c.air = 0; c.turns = turns; wake(); };

  /* a ball meets a sheet of card: find the nearest edge, then share the push */
  function bump(c) {
    if (c.z > .3) return; const ca = cos(c.a), sa = sin(c.a), dx = ball.x - c.x, dy = ball.y - c.y, lx = dx * ca + dy * sa, ly = -dx * sa + dy * ca; let nx, ny, depth, px, py;
    if (abs(lx) < c.hw && abs(ly) < c.hh) { const ox = c.hw - abs(lx), oy = c.hh - abs(ly); if (ox < oy) { nx = lx < 0 ? -1 : 1; ny = 0; depth = ox + ball.r; } else { nx = 0; ny = ly < 0 ? -1 : 1; depth = oy + ball.r; } px = lx; py = ly; }
    else { px = clamp(lx, -c.hw, c.hw); py = clamp(ly, -c.hh, c.hh); const ex = lx - px, ey = ly - py, d = hypot(ex, ey); if (d >= ball.r) return; nx = ex / d; ny = ey / d; depth = ball.r - d; }
    const NX = nx * ca - ny * sa, NY = nx * sa + ny * ca, rx = px * ca - py * sa, ry = px * sa + py * ca, mb = ball.held ? 0 : 1, mc = c.held ? 0 : 1.25, I = c.held ? 0 : 3.4 / (c.hw * c.hw + c.hh * c.hh), rn = rx * NY - ry * NX, sum = mb + mc + rn * rn * I; if (!sum) return;
    const k = min(depth, 26) / (mb + mc || 1); ball.x += NX * k * mb; ball.y += NY * k * mb; c.x -= NX * k * mc; c.y -= NY * k * mc;
    const vn = (ball.vx - c.vx + c.w * ry) * NX + (ball.vy - c.vy - c.w * rx) * NY; if (vn >= 0) return; const j = -1.5 * vn / sum; ball.vx += NX * j * mb; ball.vy += NY * j * mb; c.vx -= NX * j * mc; c.vy -= NY * j * mc; c.w -= rn * j * I; if (mc && j > 260 && c.z < .05) { c.vz = min(2.6, j / 420); c.T = 0; }
  }
  const slow = (o, mu, k, dt) => { const v = hypot(o.vx, o.vy); if (!v) return; const n = max(0, v - (mu + v * k) * dt) / v; o.vx *= n; o.vy *= n; };
  function step(dt) {
    for (const c of cards) {
      if (c.held) { const h = c.held, ca = cos(c.a), sa = sin(c.a), rx = h.gx * ca - h.gy * sa, ry = h.gx * sa + h.gy * ca, dx = h.x - c.x - rx, dy = h.y - c.y - ry, px = c.x, py = c.y; const da = clamp((rx * dy - ry * dx) / (rx * rx + ry * ry + c.hw * c.hh * .9), -.3, .3) * .8; c.a += da; const c2 = cos(c.a), s2 = sin(c.a); c.x = h.x - (h.gx * c2 - h.gy * s2); c.y = h.y - (h.gx * s2 + h.gy * c2); const q = 1 - Math.exp(-dt * 26); c.vx += ((c.x - px) / dt - c.vx) * q; c.vy += ((c.y - py) / dt - c.vy) * q; c.w += (da / dt - c.w) * q; const e = 1 - Math.exp(-dt * 12); c.z += (.42 - c.z) * e; c.rx += (clamp(-c.vy / 2600, -.7, .7) - c.rx) * e; c.ry += (clamp(c.vx / 2600, -.7, .7) - c.ry) * e; continue; }
      if (c.go) { const k = 1 - Math.exp(-dt * 7); c.x += (c.go.x - c.x) * k; c.y += (c.go.y - c.y) * k; c.a += (c.go.a - c.a) * k; c.rx *= 1 - k; c.ry *= 1 - k; c.vx = c.vy = c.w = 0; c.z += (0 - c.z) * k; if (abs(c.go.x - c.x) + abs(c.go.y - c.y) < .4 && abs(c.go.a - c.a) < .002) c.go = null; continue; }
      if (c.z > 0 || c.vz > 0) { c.air += dt; c.vz -= 9 * dt; c.z = max(0, c.z + c.vz * dt); if (c.T) c.flip = c.turns * 2 * PI * min(1, c.air / c.T); if (!c.z) { if (c.T) { c.vx *= .22; c.vy *= .22; c.w *= .22; } c.vz = c.vz < -2 ? -c.vz * .2 : 0; c.flip = 0; c.T = 0; } } else slow(c, 620, 1.9, dt);
      const e = Math.exp(-dt * 9); c.rx *= e; c.ry *= e; c.w *= Math.exp(-dt * (c.T ? 0 : 3.6)); if (abs(c.w) < .02) c.w = 0; c.x += c.vx * dt; c.y += c.vy * dt; c.a += c.w * dt;
      const ca = abs(cos(c.a)), sa = abs(sin(c.a)), ex = c.hw * ca + c.hh * sa, ey = c.hw * sa + c.hh * ca, mx = min(ex * .8, W * .3), mt = head + ey, mb = foot + ey; if (c.x < mx) { c.x = mx; c.vx = abs(c.vx) * .4; } if (c.x > W - mx) { c.x = W - mx; c.vx = -abs(c.vx) * .4; } if (c.y < mt) { c.y = mt; c.vy = abs(c.vy) * .4; } if (c.y > H - mb) { c.y = H - mb; c.vy = -abs(c.vy) * .4; }
    }
    const b = ball, ox = b.x, oy = b.y; if (b.held) { const k = 1 - Math.exp(-dt * 30), px = b.x, py = b.y; b.x += (b.held.x - b.x) * k; b.y += (b.held.y - b.y) * k; b.vx += ((b.x - px) / dt - b.vx) * .25; b.vy += ((b.y - py) / dt - b.vy) * .25; } else if (b.go) { const k = 1 - Math.exp(-dt * 5); b.x += (b.go.x - b.x) * k; b.y += (b.go.y - b.y) * k; b.vx = b.vy = 0; if (hypot(b.go.x - b.x, b.go.y - b.y) < .6) b.go = null; } else { slow(b, 46, .34, dt); b.x += b.vx * dt; b.y += b.vy * dt; }
    if (ready) { if (b.x < b.r) { b.x = b.r; b.vx = abs(b.vx) * .78; } if (b.x > W - b.r) { b.x = W - b.r; b.vx = -abs(b.vx) * .78; } } if (b.y < b.r) { b.y = b.r; b.vy = abs(b.vy) * .78; } if (b.y > H - foot - b.r) { b.y = H - foot - b.r; b.vy = -abs(b.vy) * .78; } if (b.x > b.r && b.x < W - b.r) ready = true;
    if (!b.go) for (const c of cards) if (!c.go) bump(c); roll(b.x - ox, b.y - oy);
  }
  function roll(dx, dy) { // turn the ball by exactly the distance it covered
    const d = hypot(dx, dy); if (d < 1e-4) return; const t = d / ball.r, ax = -dy / d, ay = -dx / d, c = cos(-t), s = sin(-t), k = 1 - c, R = [c + ax * ax * k, ax * ay * k, -ay * s, ax * ay * k, c + ay * ay * k, ax * s, ay * s, -ax * s, c], m = ball.m, o = new Float32Array(9); // o = m * R, column by column
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) o[i * 3 + j] = m[j] * R[i * 3] + m[3 + j] * R[i * 3 + 1] + m[6 + j] * R[i * 3 + 2]; ball.m = o;
  }
  function frame(t) {
    if (!awake) return; const dt = min(.034, (t - last) / 1000 || .016); last = t; const n = Math.ceil(dt / .006); for (let i = 0; i < n; i++) step(dt / n);
    for (const c of cards) show(c); const b = ball; bc.style.transform = `translate3d(${(b.x - b.r).toFixed(1)}px,${(b.y - b.r).toFixed(1)}px,0)`; bs.style.transform = `translate3d(${(b.x - b.r * .78).toFixed(1)}px,${(b.y - b.r * .56).toFixed(1)}px,0)`; paint(b.m);
    const busy = holds.size || b.go || hypot(b.vx, b.vy) > 1 || cards.some((c) => c.go || c.z > .002 || c.vz > 0 || abs(c.w) > .02 || hypot(c.vx, c.vy) > 1 || abs(c.rx) + abs(c.ry) > .002); calm = busy ? 0 : calm + 1; if (calm > 8) { awake = false; return; } requestAnimationFrame(frame);
  }
  function wake() { calm = 0; if (!awake) { awake = true; last = performance.now(); requestAnimationFrame(frame); } }

  addEventListener('pointerdown', (e) => {
    if (e.button || look.open) return; moved = false; const on = e.target.closest('.card'), c = on && cards.find((q) => q.body === on), near = hypot(e.clientX - ball.x, e.clientY - ball.y) < ball.r * 1.15 && !e.target.closest('a, .tray button, .bar'), h = { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY };
    if (near) { e.preventDefault(); h.dx = ball.x - e.clientX; h.dy = ball.y - e.clientY; ball.go = null; ball.held = { x: ball.x, y: ball.y }; holds.set(e.pointerId, { h, ball: true }); document.body.classList.add('grab'); wake(); }
    else if (c && !c.held) { const ca = cos(c.a), sa = sin(c.a), dx = e.clientX - c.x, dy = e.clientY - c.y; h.gx = dx * ca + dy * sa; h.gy = -dx * sa + dy * ca; holds.set(e.pointerId, { h, c }); }
  });
  addEventListener('pointermove', (e) => { const q = holds.get(e.pointerId); if (!q) { document.body.classList.toggle('near', e.pointerType === 'mouse' && hypot(e.clientX - ball.x, e.clientY - ball.y) < ball.r); return; } q.h.x = e.clientX; q.h.y = e.clientY; if (q.ball) { ball.held = { x: e.clientX + q.h.dx, y: e.clientY + q.h.dy }; wake(); return; } if (!q.on && hypot(e.clientX - q.h.sx, e.clientY - q.h.sy) > 6) { q.on = moved = true; q.c.held = q.h; q.c.go = null; q.c.flip = 0; q.c.T = 0; lift(q.c); document.body.classList.add('grab'); } if (q.on) wake(); });
  const up = (e) => { const q = holds.get(e.pointerId); if (!q) return; holds.delete(e.pointerId); const o = q.ball ? ball : q.c, v = hypot(o.vx, o.vy), k = v > 3400 ? 3400 / v : 1; if (q.ball || q.on) { o.vx *= k; o.vy *= k; o.held = null; o.vz = 0; } if (!holds.size) document.body.classList.remove('grab'); wake(); setTimeout(() => { moved = false; }, 0); };
  addEventListener('pointerup', up); addEventListener('pointercancel', up); addEventListener('dragstart', (e) => e.preventDefault());

  $('#throw').addEventListener('click', () => { const s = spots().sort(() => random() - .5); cards.forEach((c, i) => setTimeout(() => { const vz = 6 + random() * 2.4, T = 2 * vz / 9; toss(c, (s[i].x + (random() - .5) * 90 - c.x) / T, (s[i].y + (random() - .5) * 60 - c.y) / T, vz, random() < .5 ? -1 : 1); }, i * 55)); ball.go = null; const a = random() * 6.3; ball.vx += cos(a) * 900; ball.vy += sin(a) * 600; });
  $('#tidy').addEventListener('click', () => { const s = spots(); cards.forEach((c, i) => { c.go = { ...s[i], a: 0 }; c.a = ((c.a + PI) % (2 * PI) + 2 * PI) % (2 * PI) - PI; c.flip = 0; c.vz = 0; c.T = 0; }); ball.go = { x: W - ball.r - 12, y: H - foot - ball.r - 4 }; wake(); });
  addEventListener('resize', () => { size(); wake(); });

  /* opening: the photographs are dealt on to the court, then the ball comes through */
  size(); const s = spots(); cards.forEach((c, i) => { const a = i / 6 * 6.28 + .6; c.x = W / 2 + cos(a) * W; c.y = H / 2 + sin(a) * H; c.a = (random() - .5) * 2; show(c); });
  const deal = (c, i) => { const vz = 4.4, T = 2 * vz / 9, tilt = (random() - .5) * .26; c.x = i % 2 ? W + c.hw : -c.hw; c.y = H * (.15 + random() * .7); c.a = tilt + (random() - .5) * 3; toss(c, (s[i].x + (random() - .5) * 26 - c.x) / T, (s[i].y + (random() - .5) * 18 - c.y) / T, vz, 0); };
  cards.forEach((c, i) => { c.x = -9999; show(c); setTimeout(() => deal(c, i), 420 + i * 120); }); ball.x = -ball.r * 3; ball.y = H * .5; setTimeout(() => { ready = false; ball.x = -ball.r * 2; ball.y = H * .54; ball.vx = clamp(W * 1.05, 620, 1700); ball.vy = -H * .1; wake(); }, 2100);
  if (new URLSearchParams(location.search).has('debug')) window.__c = { cards, ball };
}
