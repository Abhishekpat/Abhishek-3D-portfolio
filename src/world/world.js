import {
  WebGLRenderer, Scene, PerspectiveCamera, Mesh, InstancedMesh, Group, BufferGeometry, BufferAttribute, InstancedBufferAttribute,
  BoxGeometry, PlaneGeometry, CylinderGeometry, SphereGeometry, TorusGeometry, ShaderMaterial, Color, Vector2, Vector3, Vector4, Matrix3, Matrix4,
  Quaternion, DataTexture, Texture, CanvasTexture, RGBAFormat, RepeatWrapping, LinearFilter, LinearMipmapLinearFilter, SRGBColorSpace, LessDepth, DoubleSide,
} from 'three';
import * as G from './glsl.js';
import { buildToys, HEIGHT } from './toys.js';
import { items, START, leap } from '../../site/data.mjs';

const { PI, sin, cos, tan, abs, min, max, hypot, atan2, sqrt, exp, floor } = Math;
const clamp = (v, a = 0, b = 1) => min(b, max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
const seg = (a, b, v) => clamp((v - a) / (b - a));
const ease = (t) => t * t * (3 - 2 * t);
const ease5 = (t) => t * t * t * (t * (t * 6 - 15) + 10);
// How the ball gets there: bounces on the first leg, height, bounces on the second leg, height.
const MOVES = [[1, 1.35, 1, .95], [3, .5, 2, .42], [1, 2.4, 1, 1.3], [1, 1.1, 2, .6]];
const SEA = -1.7, PW = 3, PH = 1.875, SCALE = 1.12, DUSK = 7;

const at = (sq) => new Vector3(sq.charCodeAt(0) - 97 - 3.5, 0, 3.5 - (+sq[1] - 1));
const cellId = (sq) => (+sq[1] - 1) * 8 + sq.charCodeAt(0) - 97;
const SQUARES = [...Array(64)].map((_, i) => 'abcdefgh'[i % 8] + ((i >> 3) + 1));
// the shortest way there for a knight
function route(a, b) { const from = { [a]: null }, q = [a]; for (const s of q) { if (s === b) break; for (const n of SQUARES) if (!(n in from) && leap(s, n)) { from[n] = s; q.push(n); } } const way = []; for (let s = b; s && s !== a; s = from[s]) way.unshift(s); return way; }

/* ---------- light through the day: one row per moment, blended by stop number ---------- */
const DAY = [
  // stop, zenith,    horizon,   sun,       power, height, ambient,   ground,    sea,       night
  [0, '#1f8794', '#bfe5d0', '#fff0cc', 1.55, 44, '#b9d9d2', '#3f5a48', '#0b5a5c', 0],
  [4, '#2f86a4', '#ffe9b8', '#ffe0a0', 1.55, 27, '#b8c9c4', '#4a5644', '#0d5560', 0],
  [8, '#4a6fa6', '#ffb56a', '#ffb964', 1.6, 13, '#a9a7ae', '#4d4a42', '#12475c', .12],
  [12, '#46408c', '#ff7450', '#ff8748', 1.45, 5, '#8f7fa0', '#46393c', '#1a3352', .45],
  [15, '#2a2468', '#e2506c', '#ff6a58', .95, 0.5, '#6d6296', '#33293a', '#151f42', .8],
  [18, '#0d1440', '#5a3a72', '#c9b6ff', .75, -9, '#4d5688', '#20243a', '#0a1430', 1],
  [21, '#050b20', '#1a2a50', '#dfe6ff', .85, -12, '#46557f', '#1a2236', '#060e22', 1],
].map((r) => [r[0], new Color(r[1]), new Color(r[2]), new Color(r[3]), r[4], r[5], new Color(r[6]), new Color(r[7]), new Color(r[8]), r[9]]);

function noiseTexture() {
  const N = 256, d = new Uint8Array(N * N * 4);
  let s = 7; const R = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  const layer = (n) => { const g = Float32Array.from({ length: n * n }, R); return (x, y) => { const X = x * n / N, Y = y * n / N, i = floor(X), j = floor(Y), u = ease(X - i), v = ease(Y - j), a = (p, q) => g[(q % n) * n + (p % n)]; return lerp(lerp(a(i, j), a(i + 1, j), u), lerp(a(i, j + 1), a(i + 1, j + 1), u), v); }; };
  const o = [4, 8, 16, 32].map(layer), hi = layer(64), hi2 = layer(128), C = 26, px = [];
  for (let i = 0; i < C * C; i++) px.push([R() * .7 + .15, R() * .7 + .15]);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const k = (y * N + x) * 4; d[k] = 255 * (o[0](x, y) * .5 + o[1](x, y) * .27 + o[2](x, y) * .15 + o[3](x, y) * .08); d[k + 1] = 255 * (hi(x, y) * .6 + hi2(x, y) * .4);
    const X = x * C / N, Y = y * C / N, i = floor(X), j = floor(Y); let m = 9;
    for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) { const q = px[((j + b + C) % C) * C + ((i + a + C) % C)], e = hypot(i + a + q[0] - X, j + b + q[1] - Y); if (e < m) m = e; }
    d[k + 2] = 255 * clamp(1.15 - m * 1.55); d[k + 3] = 255;
  }
  const t = new DataTexture(d, N, N, RGBAFormat); t.wrapS = t.wrapT = RepeatWrapping; t.magFilter = LinearFilter; t.minFilter = LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}

export async function createWorld(canvas, { small, on }) {
  const gl = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', stencil: false });
  gl.debug.checkShaderErrors = import.meta.env.DEV;
  gl.autoClear = false;
  const scene = new Scene(), cam = new PerspectiveCamera(34, 1, .1, 900);
  const white = new DataTexture(new Uint8Array([200, 200, 200, 255]), 1, 1); white.needsUpdate = true;

  /* shared uniforms */
  const U = {
    uL: { value: new Vector3(0, 1, 0) }, uLC: { value: new Color() }, uSun: { value: new Vector3(0, 1, 0) }, uSunC: { value: new Color() }, uSkyT: { value: new Color() }, uSkyH: { value: new Color() },
    uAmb: { value: new Color() }, uGnd: { value: new Color() }, uTime: { value: 0 }, uNight: { value: 0 }, uFlat: { value: 1 }, uNoise: { value: noiseTexture() },
    uHit: { value: [0, 1, 2, 3].map(() => new Vector4(0, 0, 99, 0)) }, uPtr: { value: new Vector3() },
    uMorph: { value: 1 }, uSquash: { value: new Vector3(1, 1, 1) }, uS: { value: new Vector3(0, 1, 0) }, uShade: { value: .4 },
  };
  const mat = (vertexShader, fragmentShader, uniforms = {}, opt = {}) => new ShaderMaterial({ vertexShader, fragmentShader, uniforms: { ...U, ...uniforms }, ...opt });
  const add = (geo, m, order = 0, parent = scene) => { const o = new Mesh(geo, m); o.renderOrder = order; o.frustumCulled = false; parent.add(o); return o; };

  /* sky + sea */
  const tri = new BufferGeometry(); tri.setAttribute('position', new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const skyU = { uInvP: { value: cam.projectionMatrixInverse }, uInvV: { value: cam.matrixWorld } };
  add(tri, mat(G.skyV, G.skyF, skyU, { depthWrite: false, depthTest: false }), -10);
  const deep = { value: new Color() };
  const sea = add(new PlaneGeometry(1400, 1400).rotateX(-PI / 2), mat(G.seaV, G.seaF, { uDeep: deep }, { depthWrite: false }), -9); sea.position.y = SEA;

  /* city, on the arc of horizon away from the sunset */
  const SUNAZ = -2.35; // radians, compass direction of sunset
  const nB = small ? 260 : 460, box = new BoxGeometry(1, 1, 1).translate(0, .5, 0), bInfo = new Float32Array(nB * 4), M = new Matrix4(), Q = new Quaternion(), UP = new Vector3(0, 1, 0);
  let s = 11; const rnd = () => ((s = (s * 48271) % 2147483647) / 2147483647);
  const mirror = { value: 1 };
  const cityA = new InstancedMesh(box.clone(), mat(G.cityV, G.cityF, { uMirror: { value: 0 } }), nB), cityB = new InstancedMesh(cityA.geometry, mat(G.cityV, G.cityF, { uMirror: mirror }, { transparent: true, depthWrite: false, side: DoubleSide }), nB);
  for (let i = 0; i < nB; i++) {
    const t = rnd(), az = SUNAZ + .75 + t * (2 * PI - 1.5), r = 58 + rnd() ** .7 * 70, core = exp(-(((t - .34) * 5) ** 2)) + .8 * exp(-(((t - .74) * 6) ** 2));
    const w = 3 + rnd() * 5, d = 3 + rnd() * 5, h = (3 + rnd() * 9) * (.7 + core * 1.5) * (rnd() > .9 ? 1.7 : 1);
    M.compose(new Vector3(sin(az) * r, SEA, cos(az) * r), Q.setFromAxisAngle(UP, az + (rnd() - .5) * .5), new Vector3(w, h, d));
    cityA.setMatrixAt(i, M); cityB.setMatrixAt(i, M); bInfo.set([rnd() * 9, w, h, d], i * 4);
  }
  cityA.geometry.setAttribute('aB', new InstancedBufferAttribute(bInfo, 4));
  cityA.frustumCulled = cityB.frustumCulled = false; cityB.renderOrder = -8; cityA.renderOrder = -7; scene.add(cityB, cityA);

  /* the Sea Link, standing where the sun goes down */
  const link = new Group(), haze = { value: .55 }, dark = mat(G.solidV, G.solidF, { uC: { value: new Color('#4a4650') }, uFog: haze });
  const bar = (a, b, w) => { const v = b.clone().sub(a), o = new Mesh(new BoxGeometry(w, v.length(), w), dark); o.position.copy(a).addScaledVector(v, .5); o.quaternion.setFromUnitVectors(UP, v.normalize()); link.add(o); };
  const V = (x, y, z) => new Vector3(x, y, z);
  bar(V(-90, 2.4, 0), V(90, 2.4, 0), .8); bar(V(-90, 2.4, 3), V(90, 2.4, 3), .8);
  for (const x of [-13, 13]) {
    bar(V(x - 1.6, -2, 1.5), V(x, 23, 1.5), .9); bar(V(x + 1.6, -2, 1.5), V(x, 23, 1.5), .9);
    for (let i = 1; i < 9; i++) for (const k of [-1, 1]) bar(V(x + k * i * 2.7, 2.6, 1.5), V(x, 10 + i * 1.5, 1.5), .11);
  }
  for (let x = -84; x < 90; x += 9) bar(V(x, -2, 1.5), V(x, 2.4, 1.5), .7);
  link.position.set(sin(SUNAZ + .2) * 88, SEA, cos(SUNAZ + .2) * 88); link.rotation.y = SUNAZ + .2; scene.add(link);

  /* board */
  const col = (h) => ({ value: new Color(h) }), GREEN = [new Color('#17643e'), new Color('#23804f')];
  const cells = new Float32Array(192), ids = new Float32Array(64);
  for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) { const i = r * 8 + f; cells.set([f - 3.5, 3.5 - r, (f + r) % 2], i * 3); ids[i] = i; }
  const slab = new BoxGeometry(.992, .5, .992).translate(0, -.25, 0);
  slab.setAttribute('aCell', new InstancedBufferAttribute(cells, 3)); slab.setAttribute('aId', new InstancedBufferAttribute(ids, 1));
  const hide = new Float32Array(64), mark = new Float32Array(64), qa = [0, 0], BQ = {
    uHide: { value: hide }, uMark: { value: mark }, uDark: { value: GREEN[0] }, uLight: { value: GREEN[1] }, uLine: col('#efe6c6'), uBall: { value: new Vector3() },
    uQC: { value: [V(0, 0, 0), V(0, 0, 0)] }, uQX: { value: [V(1, 0, 0), V(1, 0, 0)] }, uQY: { value: [V(0, 1, 0), V(0, 1, 0)] }, uQA: { value: qa }, uQ0: { value: white }, uQ1: { value: white },
  };
  const board = new InstancedMesh(slab, mat(G.boardV, G.boardF, BQ), 64); board.frustumCulled = false; board.renderOrder = 1; scene.add(board);
  const solid = (h) => mat(G.solidV, G.solidF, { uC: col(h), uFog: { value: 0 } });
  const buff = solid('#c9bb92'), ink = solid('#14211b'), orange = solid('#e8551c'), steel = solid('#8d9690');
  const tray = add(new BoxGeometry(8.7, .55, 8.7), ink, 1); tray.position.y = -.62;
  for (const [x, z, w, d] of [[0, 4.2, 8.7, .35], [0, -4.2, 8.7, .35], [4.2, 0, .35, 8.7], [-4.2, 0, .35, 8.7]]) { const o = add(new BoxGeometry(w, .5, d), buff, 1); o.position.set(x, -.24, z); }

  /* the body */
  const bodyU = { uFlatB: { value: 1 }, uSpin: { value: new Matrix3() }, uOrange: col('#e8551c'), uInk: col('#14110f') };
  const bodyM = mat(G.bodyV, G.bodyF, bodyU), shadeOpt = { transparent: true, depthFunc: LessDepth, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 };
  const sphere = new SphereGeometry(.37, 64, 40).translate(0, .4, 0); sphere.setAttribute('aPart', new BufferAttribute(new Float32Array(sphere.attributes.position.count), 1));
  const ball = add(sphere, bodyM, 3), ballS = add(sphere, mat(G.bodyShadowV, G.shadowF, {}, shadeOpt), 2);
  const buf = await (await fetch('/geo/knight.bin')).arrayBuffer(), [nv, ni] = new Uint32Array(buf, 0, 2);
  const kp = new Int16Array(buf, 8, nv * 4), kn = new Int8Array(buf, 8 + nv * 8, nv * 4), kg = new BufferGeometry(), fp = new Float32Array(nv * 3), fn = new Float32Array(nv * 3), pt = new Float32Array(nv);
  for (let i = 0; i < nv; i++) { for (let j = 0; j < 3; j++) { fp[i * 3 + j] = kp[i * 4 + j] / 32767 * 1.05; fn[i * 3 + j] = kn[i * 4 + j] / 127; } pt[i] = kp[i * 4 + 3] / 32767; }
  kg.setAttribute('position', new BufferAttribute(fp, 3)); kg.setAttribute('normal', new BufferAttribute(fn, 3)); kg.setAttribute('aPart', new BufferAttribute(pt, 1)); kg.setIndex(new BufferAttribute(new Uint16Array(buf, 8 + nv * 12, ni), 1));
  bodyM.side = DoubleSide;
  const knight = add(kg, bodyM, 3), knightS = add(kg, mat(G.bodyShadowV, G.shadowF, {}, { ...shadeOpt, side: DoubleSide }), 2);

  /* the pieces */
  const NT = items.length + 1, uT = { value: Array.from({ length: NT }, () => new Vector4()) }, uY = { value: new Float32Array(NT) }, toyG = buildToys(items.map((i) => i.id));
  add(toyG, mat(G.toyV(NT), G.toyF, { uT, uY }, { side: DoubleSide }), 3); add(toyG, mat(G.toyShadowV(NT), G.shadowF, { uT, uY }, { ...shadeOpt, side: DoubleSide }), 2);
  const toys = items.map((it, i) => ({ it, i, id: it.id, home: at(it.sq), p: at(it.sq), tall: HEIGHT[it.id], s: 0, v: 0, yaw: 0, lift: 0, pop: 9, place: 'home', stage: null }));
  const T = Object.fromEntries(toys.map((t) => [t.id, t]));
  { const left = toys.filter((t) => t.id !== 'shot'); left.forEach((t, i) => { const side = i % 2 ? 1 : -1; t.tray = new Vector3(side * 4.2, .01, 3.9 - (i >> 1) * .66); }); }

  /* project screens */
  const pg = new BoxGeometry(1, 1, .045), S = {};
  for (const it of items) {
    if (it.id === 'shot') continue; const p = at(it.sq), par = (it.sq.charCodeAt(0) - 97 + +it.sq[1] - 1) % 2;
    const u = { uMap: { value: white }, uMapB: { value: white }, uMix: { value: 0 }, uHas: { value: 0 }, uUp: { value: 0 }, uGlow: { value: 1 }, uCrop: { value: new Vector4(0, 0, 1, 1) }, uBack: { value: GREEN[par] }, uBlank: col('#1d5a3d'), uCell: { value: new Vector2(p.x, p.z) }, uDown: { value: 1 } };
    const m = add(pg, mat(G.panelV, G.panelF, u), 1), sh = add(pg, mat(G.boxShadowV, G.shadowF, { uShade: { value: 0 } }, { ...shadeOpt, side: DoubleSide }), 2);
    m.matrixAutoUpdate = sh.matrixAutoUpdate = false; m.visible = sh.visible = false;
    S[it.id] = { it, id: it.id, m, sh, u, cell: cellId(it.sq), pos: p, aspect: 1.6, want: false, face: 0, th: PI, f: 0, goal: 0 };
  }

  /* hoop, standing over c1 */
  const hoop = new Group(), HX = T.shot.home.x, HZ = T.shot.home.z + .1, HY = 2.55;
  const put = (geo, m, x, y, z) => { const o = add(geo, m, 1, hoop); o.position.set(x, y, z); return o; };
  put(new CylinderGeometry(.075, .09, 3.6, 16), steel, HX, 1.55, HZ + .86); put(new BoxGeometry(.09, .09, .5), steel, HX, 2.95, HZ + .68);
  put(new BoxGeometry(1.7, 1.08, .05), buff, HX, HY + .5, HZ + .46);
  for (const [x, y, w, h] of [[0, .1, .56, .045], [0, .5, .56, .045], [-.26, .3, .045, .44], [.26, .3, .045, .44]]) put(new BoxGeometry(w, h, .02), orange, HX + x, HY + .14 + y, HZ + .425);
  put(new TorusGeometry(.45, .03, 10, 48).rotateX(PI / 2), orange, HX, HY, HZ - .04); put(new BoxGeometry(.2, .05, .14), orange, HX, HY, HZ + .41);
  const net = { uSwish: { value: 0 }, uPass: { value: new Vector4() }, uA: { value: 1 } };
  put(new CylinderGeometry(.44, .27, .62, 36, 10, true).translate(0, -.31, 0), mat(G.netV, G.netF, net, { side: DoubleSide, transparent: true }), HX, HY, HZ - .04).renderOrder = 4;
  scene.add(hoop);

  /* ---------- textures: decoded off the main thread, one upload per frame ---------- */
  const queue = [], ready = [];
  // The screen you are standing at goes first, then its film, then everything else.
  const load = (url, done, id, late = 0) => queue.push({ url, done, id, late }); let busy = 0;
  const next = (list) => { let b = 0, v = 1e9; list.forEach((j, i) => { const c = (j.id === open ? 0 : 100) + j.late; if (c < v) { v = c; b = i; } }); return list.splice(b, 1)[0]; };
  function pump() {
    while (busy < 4 && queue.length) {
      const j = next(queue); busy++;
      fetch(j.url).then((r) => r.blob()).then((b) => createImageBitmap(b, { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' })).then((img) => ready.push({ ...j, img })).catch(() => {}).finally(() => { busy--; });
    }
    if (!ready.length) return; const { img, done } = next(ready), t = new Texture(img), a = img.width / img.height; t.flipY = false; finish(t); gl.initTexture(t); img.close?.(); done(t, a);
  }
  const finish = (t) => { t.colorSpace = SRGBColorSpace; t.generateMipmaps = true; t.minFilter = LinearMipmapLinearFilter; t.magFilter = LinearFilter; t.anisotropy = 8; t.needsUpdate = true; return t; };
  const sheet = (bg) => { const c = document.createElement('canvas'); c.width = 1120; c.height = 700; const x = c.getContext('2d'); x.fillStyle = bg; x.fillRect(0, 0, 1120, 700); x.set = (w, px, wd) => { x.font = `${w} ${px}px Anybody, sans-serif`; if ('fontStretch' in x) x.fontStretch = wd; }; return x; };
  function painted(it) {
    if (it.role) {
      const r = it.role, x = sheet(r.bg), name = r.short || r.name; x.fillStyle = r.ink; x.set(900, 470, 'ultra-expanded'); x.fillText(r.q, 44, 400);
      let px = 92; x.set(800, px, 'expanded'); while (x.measureText(name).width > 1000 && px > 40) { px -= 4; x.set(800, px, 'expanded'); } x.textAlign = 'right'; x.fillText(name, 1068, 648); return x.canvas;
    }
    if (it.id === 'contact') { // an envelope, addressed
      const x = sheet('#e8551c'); x.fillStyle = '#d2440f'; x.beginPath(); x.moveTo(0, 0); x.lineTo(1120, 0); x.lineTo(560, 372); x.fill(); x.strokeStyle = '#14110f'; x.lineWidth = 5; x.beginPath(); x.moveTo(0, 0); x.lineTo(560, 372); x.lineTo(1120, 0); x.stroke();
      x.fillStyle = '#14110f'; x.set(900, 96, 'expanded'); x.fillText('Your move.', 60, 620); return x.canvas;
    }
    const x = sheet('#efe7c9'); x.fillStyle = '#e2d7b0'; for (let i = 0; i < 40; i++) if ((i % 8 + (i >> 3)) % 2) x.fillRect((i % 8) * 140, (i >> 3) * 140, 140, 140); return x.canvas;
  }
  function want(id, film) {
    const p = S[id]; if (!p || (film ? p.film : p.want)) return; const it = p.it, pr = it.project, show = (t, a) => { p.u.uMap.value = t; p.u.uHas.value = 1; p.aspect = a; p.still = t; };
    if (!p.want) {
      p.want = true;
      if (pr?.film) load(`${pr.film[0]}00.webp`, show, id); else if (pr) load(pr.img, show, id); else if (id === 'sport') load('/img/work/court.webp', show, id);
      else { const c = painted(it), t = finish(new CanvasTexture(c)); gl.initTexture(t); show(t, 1.6); if (id === 'me') { const g = new Image(); g.src = '/img/me/portrait.webp'; g.decode().then(() => { const x = c.getContext('2d'), h = 690, w = h * g.width / g.height; x.drawImage(g, 500, 700 - h, w, h); x.fillStyle = '#14110f'; x.set(900, 112, 'expanded'); x.fillText('Hello.', 56, 170); t.needsUpdate = true; }).catch(() => {}); } }
    }
    if (film && pr?.film) { const [base, n] = pr.film, step = n > 10 ? (small ? 4 : 2) : 1, frames = p.film = []; p.count = Math.ceil(n / step); for (let i = 0; i < n; i += step) load(`${base}${String(i).padStart(2, '0')}.webp`, (t) => { if (p.film !== frames) return t.dispose(); frames[i / step] = t; }, id, (i / step) % 4 ? 14 : 7); }
  }
  function drop(id) { // leaving: keep one picture for the floor and free the rest of the film
    const p = S[id]; if (!p?.film) return; for (let i = queue.length; i--;) if (queue[i].id === id) queue.splice(i, 1); const keep = p.film[Math.round(p.f * (p.count - 1))] || p.still;
    for (const t of p.film) if (t && t !== keep) t.dispose(); if (p.still && p.still !== keep) p.still.dispose(); p.film = null; p.still = keep; p.u.uMix.value = 0; p.u.uMap.value = p.u.uMapB.value = keep;
  }

  /* ---------- things that take time ---------- */
  const jobs = new Set(); let clock = 0, rate = 1;
  const run = (sec, fn, e = (x) => x) => new Promise((r) => { const j = { t: 0, sec, fn, e, r }; jobs.add(j); fn(e(0)); });
  const step = (dt) => { for (const j of [...jobs]) { j.t = min(1, j.t + dt / j.sec); j.fn(j.e(j.t)); if (j.t >= 1) { jobs.delete(j); j.r(); } } };
  const wait = (sec) => run(sec, () => {});

  /* ---------- state ---------- */
  // flat: the opening, seen from above. board: free to explore. travel: the knight is on its way. stop: a screen is up. hoop: shooting.
  let mode = 'flat', here = START, open = null, filter = null, hover = null, trip = 0, hopping = Promise.resolve(), intro = 0, tilt = 0, tod = DUSK, todTo = DUSK, manual = false;
  const seen = new Set(), near = (a, b) => { while (a - b > PI) a -= 2 * PI; while (a - b < -PI) a += 2 * PI; return a; }, arc = (u, H) => 4 * H * u * (1 - u), quarter = (a) => Math.round(a / (PI / 2)) * (PI / 2);
  const bod = { ...{ x: at(START).x, y: 0, z: at(START).z, morph: 1, sq: 1, spin: 0, rx: .4, rz: 1, yaw: 0, size: SCALE } }, orbit = { yaw: .62, pitch: .4, zoom: 1, vy: 0, vp: 0, y: .62, p: .4, z: 1 }, par = { x: 0, y: 0, tx: 0, ty: 0 };
  const hits = []; const hit = (x, z, power, quiet) => { hits.unshift({ x, z, t: clock, w: .13 * power }); hits.length = min(hits.length, 4); if (!quiet) on.hit?.(power); };
  const popAt = (p) => { for (const t of toys) if (t.place === 'home' && t.s > .5 && hypot(t.home.x - p.x, t.home.z - p.z) < .1) t.pop = 0; };

  /* ---------- camera ---------- */
  let vw = 1, vh = 1, asp = 1, wide = true;
  const pose = (x, y, z, yaw, pitch, H, fov, ox, oy) => ({ x, y, z, yaw, pitch, H, fov, ox, oy });
  const C = pose(0, 0, 0, 0, 0, 1, 34, 0, 0), A = { ...C }, up = new Vector3(), tgt = new Vector3(), D = { x: 0, z: 0 };
  const VIEWS = {
    flat() { const fh = wide ? min(7.72 / asp, 7.7) : 5.6; return pose(wide ? 0 : clamp(3.86 - fh * asp / 2, 0, 2.15), 0, wide ? .1 : 1.18, 0, PI / 2, fh, 8, 0, 0); },
    board() { const W = wide ? max(15.4, 8.9 * asp) : asp > .8 ? 12.4 : 10.2; return pose(0, .15, 0, orbit.y, orbit.p, W / asp / orbit.z, 38, wide ? .15 : 0, wide ? -.025 : .03); },
    stop() { const p = S[open], W = wide ? max(7, 3.85 * asp) : asp > .8 ? 5 : 3.75; return pose(p.pos.x, .92, p.pos.z, p.face + par.x * .09, (wide ? .2 : .3) + par.y * .05, W / asp, 34, wide ? .195 : .02, wide ? .015 : .2); },
    inside() { const p = S[open]; return pose(p.pos.x - sin(p.face) * .38, PH / 2 + .03, p.pos.z - cos(p.face) * .38, p.face, 0, min(PW / asp, PH) * .965, 34, 0, 0); },
    hoop() { const d = shot.d; return pose(HX, 1.72, HZ - d * .52, PI + par.x * .05, .12 + par.y * .03, max(4.7, d * .85 + 2.5) * (wide ? 1 : 1.35), 34, wide ? .1 : 0, wide ? 0 : .17); },
  };
  let view = 'flat', q = 1, lift = 0, inside = 0, insideTo = 0;
  const mix = (o, a, b, t) => { for (const k of ['x', 'y', 'z', 'pitch', 'ox', 'oy']) o[k] = lerp(a[k], b[k], t); o.yaw = lerp(a.yaw, near(b.yaw, a.yaw), t); o.H = exp(lerp(Math.log(a.H), Math.log(b.H), t)); const f = PI / 360; o.fov = Math.atan(exp(lerp(Math.log(tan(a.fov * f)), Math.log(tan(b.fov * f)), t))) / f; };
  function fly(to, sec, high = 0) { Object.assign(A, C); view = to; lift = high; const mine = fly.n = (fly.n || 0) + 1; q = 0; return run(sec, (u) => { if (fly.n === mine) q = u; }, ease5); }
  function aim(o) {
    const d = o.H / 2 / tan(o.fov * PI / 360), sp = sin(o.pitch), cp = cos(o.pitch), sy = sin(o.yaw), cy = cos(o.yaw);
    tgt.set(o.x, o.y, o.z); cam.position.set(o.x + d * sy * cp, o.y + d * sp, o.z + d * cy * cp); up.set(-sy * sp, cp, -cy * sp); cam.up.copy(up); cam.lookAt(tgt);
    cam.fov = o.fov; cam.near = mode === 'flat' ? .25 : d > 14 ? d * .2 : .12; cam.aspect = asp; cam.setViewOffset(vw, vh, -o.ox * vw, o.oy * vh, vw, vh); cam.updateMatrixWorld();
  }

  /* ---------- the knight ---------- */
  function hop(to, first, last, J, sec) {
    const P0 = { x: bod.x, z: bod.z }, a = at(here), P1 = at(to), c = abs(P1.x - a.x) > 1.5 ? new Vector3(P1.x, 0, a.z) : new Vector3(a.x, 0, P1.z); let was = 0;
    const cross = (h, v) => was < v && h >= v, y0 = bod.yaw, y1 = near(atan2(-(P1.z - c.z || c.z - P0.z), P1.x - c.x || c.x - P0.x), y0);
    return run(sec, (u) => {
      const h = lerp(first ? 0 : .07, last ? .9 : .76, u), u1 = seg(.07, .5, h), u2 = seg(.5, .76, h);
      if (h <= .5) { bod.x = lerp(P0.x, c.x, u1); bod.z = lerp(P0.z, c.z, u1); bod.y = arc((u1 * J[0]) % 1, J[1]); } else { bod.x = lerp(c.x, P1.x, u2); bod.z = lerp(c.z, P1.z, u2); bod.y = arc((u2 * J[2]) % 1, J[3]); }
      bod.morph = (first ? ease(seg(.07, .16, h)) : 1) * (last ? 1 - ease(seg(.62, .755, h)) : 1); bod.sq = 1; for (const [e, amt] of [[first ? .07 : -1, .3], [.5, .26], [.76, .34]]) bod.sq *= 1 - amt * exp(-(((h - e) / .035) ** 2));
      bod.rx = h < .5 ? c.z - P0.z : P1.z - c.z; bod.rz = h < .5 ? -(c.x - P0.x) : -(P1.x - c.x); bod.spin = h < .5 ? u1 * 5 : u2 * 3; bod.yaw = lerp(y0, y1, ease(seg(.5, .9, h)));
      for (let n = 1; n < J[0]; n++) if (cross(h, .07 + .43 * n / J[0])) hit(bod.x, bod.z, .5); if (cross(h, .5)) { hit(c.x, c.z, .8); popAt(c); } if (cross(h, .55) && !last) popAt(P1);
      if (last && cross(h, .5)) last(); if (cross(h, .76)) hit(P1.x, P1.z, last ? 1.3 : .8); was = h;
    }).then(() => { here = to; });
  }
  async function walk(to, mine, arriving) {
    const way = route(here, to), n = way.length; if (!n) { arriving?.(); return true; }
    for (let i = 0; i < n; i++) { if (mine !== trip) return false; hopping = hop(way[i], !i, i === n - 1 && (arriving || (() => {})), MOVES[n === 1 ? 0 : (i + n) % 4], n === 1 ? .95 : i === n - 1 ? .62 : .5); await hopping; }
    return mine === trip;
  }
  function toss(x, z, H, sec, yaw) { const x0 = bod.x, z0 = bod.z, y0 = bod.yaw, y1 = yaw == null ? y0 : near(yaw, y0), y = bod.y, k = bod.size; let done = false; bod.rx = z - z0; bod.rz = x0 - x; return run(sec, (u) => { bod.x = lerp(x0, x, u); bod.z = lerp(z0, z, u); bod.y = lerp(y, 0, u) + arc(u, H); bod.size = lerp(k, SCALE, u); bod.morph = min(1, sin(PI * u) * 1.9); bod.spin = u * 5; bod.yaw = lerp(y0, y1, u); bod.sq = 1 - .28 * exp(-(((u - 1) / .1) ** 2)); if (u >= 1 && !done) { done = true; hit(x, z, .5); bod.sq = 1; } }); }

  /* ---------- pieces moving about ---------- */
  function send(t, place, spot) {
    const a = t.p.clone(), b = place === 'home' ? t.home : place === 'tray' ? t.tray : spot; t.place = place; const mine = t.go = (t.go || 0) + 1, high = .7 + a.distanceTo(b) * .12;
    return run(place === 'stage' ? .55 : .8, (u) => { if (t.go !== mine) return; const e = ease(u); t.p.lerpVectors(a, b, e); t.p.y += arc(u, high); });
  }
  const axes = (a) => ({ f: { x: sin(a), z: cos(a) }, r: { x: cos(a), z: -sin(a) } });
  // Turn the screen so the knight and the piece both have board to stand on, without swinging the camera further than needed.
  function chooseFace(p) {
    let best = 0, v = 1e9; const off = (x, z) => max(0, abs(x) - 4.05) + max(0, abs(z) - 4.05);
    for (let i = 0; i < 48; i++) { const a = i / 48 * 2 * PI, { kn, ty } = spots(p, a), c = off(kn.x, kn.z) * 3 + off(ty.x, ty.z) * 2 + .3 * abs(near(a, C.yaw) - C.yaw) + .45 * (1 - cos(a - SUNAZ - PI - .25)); if (c < v) { v = c; best = a; } }
    return best;
  }
  const spots = (p, a) => { const { f, r } = axes(a), L = wide ? 1.72 : 1.02, R = wide ? 1.5 : 1.12, k = wide ? .85 : 1; const c = (x) => clamp(x, -4, 4); return { kn: { x: c(p.x - r.x * L + f.x * k), z: c(p.z - r.z * L + f.z * k) }, ty: { x: c(p.x + r.x * R + f.x * .72), z: c(p.z + r.z * R + f.z * .72) } }; };
  function blocks(t) {
    if (mode === 'hoop' || (mode === 'travel' && view === 'hoop')) return abs(t.p.x - HX) < 3.3;
    const p = S[open]; if (!p || t.id === open) return false; const { f, r } = axes(p.face), dx = t.p.x - p.pos.x, dz = t.p.z - p.pos.z, a = dx * f.x + dz * f.z, b = dx * r.x + dz * r.z; return a > -.75 && b < 3.4 && b > -3 || (wide && b < -1.5 && a > -3.2);
  }

  /* ---------- going places ---------- */
  function shut() { // the screen falls on its back and stays there as a picture; its piece is captured
    if (mode === 'hoop') { endShots(); return; } const id = open; if (!id) return; const p = S[id], th = p.th; open = null; insideTo = 0; seen.add(id); drop(id); run(.5, (u) => { if (open !== id) p.th = lerp(th, 0, u * u); }).then(() => { if (open !== id) hit(p.pos.x, p.pos.z, 1); });
    if (T[id].place === 'stage') send(T[id], id === 'me' || id === 'contact' ? 'home' : 'tray'); if (!manual) todTo = min(21, todTo + .75);
  }
  async function go(id) {
    const mine = ++trip, t = T[id]; if (!t) return; on.leave?.(id); want(id); if (mode === 'flat') { if (!(await begin(mine))) return; } await hopping; if (mine !== trip) return;
    if (open === id) return on.open?.(id); shut(); filter = null; hover = null; mode = 'travel'; const n = route(here, t.it.sq).length, sec = n ? n === 1 ? .95 : n * .5 + .12 : .1;
    if (id === 'shot') { shot.i = 0; shot.d = SPOTS[0]; fly('hoop', sec + .9, .12); if (await walk(t.it.sq, mine)) startShots(); return; }
    const p = S[id]; p.face = near(chooseFace(p.pos), C.yaw); open = id; p.f = p.goal = 0; want(id, true); fly('stop', sec + .85, n > 1 ? .5 : .2); const { kn, ty } = spots(p.pos, p.face);
    const clear = () => { send(t, 'stage', new Vector3(ty.x, 0, ty.z)); }; const ok = await walk(t.it.sq, mine, clear); if (!ok) { if (open === id) open = null; if (t.place === 'stage') send(t, seen.has(id) ? 'tray' : 'home'); return; }
    mode = 'stop'; on.open?.(id); const th = p.th; run(.62, (u) => { if (open === id) p.th = lerp(th, PI / 2, 1 - (1 - u) ** 2.6); }); const { f, r } = axes(p.face); toss(kn.x, kn.z, .95, .5, atan2(-(r.z + f.z * .3), r.x + f.x * .3)); on.hit?.(.9);
    if (t.it.project?.film) wait(1).then(() => { const s0 = p.touched; run(2.4, (u) => { if (open === id && p.touched === s0) p.goal = .3 * u; }, ease); });
  }
  async function wander(sq) { if (mode !== 'board' || sq === here) return; const mine = ++trip; await hopping; if (mine === trip) walk(sq, mine); }
  async function home() {
    const mine = ++trip; if (mode === 'flat') return begin(mine); await hopping; if (mine !== trip || mode === 'board') return; if (open || mode === 'hoop') { shut(); const c = at(here); toss(c.x, c.z, .6, .5); }
    orbit.yaw = orbit.y = near(C.yaw, orbit.yaw); orbit.vy = 0; mode = 'board'; fly('board', 1.15, .1); on.board?.();
  }
  async function begin(mine = ++trip) { // the page tips over and turns out to be a board
    if (mode !== 'flat') return true; intro = 1; mode = 'tilting'; on.tilt?.(); fly('board', 2.3, .35); toys.forEach((t) => { t.wait = 1.05 + hypot(t.home.x - bod.x, t.home.z - bod.z) * .11; }); hoopAt = 1.7;
    const k = bod.y; let land = false; await run(2.05, (u) => { tilt = u; const j = seg(.1, .62, u); bod.y = lerp(k, 0, seg(0, .1, u)) * (j > 0 ? 0 : 1) + arc(j, 2.1); bod.morph = 1 - ease(seg(.44, .6, u)); bod.rx = .4; bod.rz = .2; bod.spin = u * 9; bod.sq = 1 - .3 * exp(-(((u - .63) / .03) ** 2)); if (u >= .62 && !land) { land = true; hit(bod.x, bod.z, 1.8); } }); tilt = 1; mode = 'board'; on.board?.(true); return mine === trip;
  }

  /* ---------- the hoop ---------- */
  const SPOTS = [2.2, 2.9, 3.7, 4.7, 6], RIM = new Vector3(HX, HY, HZ - .04), GRAV = 7.5, BR = .27, dots = new InstancedMesh(new SphereGeometry(.035, 10, 8), solid('#fff8e6'), 18); dots.frustumCulled = false; dots.renderOrder = 5; dots.count = 0; scene.add(dots);
  const shot = { i: 0, d: SPOTS[0], on: false, state: 'idle', p: new Vector3(), v: new Vector3(), pull: null, t: 0, made: 0 };
  function startShots() { mode = 'hoop'; shot.on = true; shot.made = 0; shot.i = 0; ready1(true); on.open?.('shot'); }
  function endShots() { shot.on = false; shot.state = 'idle'; dots.count = 0; seen.add('shot'); }
  function ready1(first) { const p0 = { x: bod.x, y: bod.y + .4 * bod.size, z: bod.z }, k = bod.size, d0 = shot.d, d1 = SPOTS[shot.i]; shot.state = 'set'; shot.pull = null; run(first ? .5 : .6, (u) => { if (!shot.on) return; const e = ease(u); shot.d = lerp(d0, d1, e); shot.p.set(lerp(p0.x, HX, e), lerp(p0.y, 1, e) + arc(u, .5), lerp(p0.z, RIM.z - d1, e)); bod.size = lerp(k, BR / .37, e); bod.morph = first ? min(1, u * 3) : 1; }).then(() => { if (shot.on) shot.state = 'ready'; }); }
  function throwAt(px, py, out) { // pulled back by this much of the screen: which way and how hard
    const d = SPOTS[shot.i], LOB = Math.atan(1.25 + 2 * (HY - 1) / d), v = sqrt(GRAV * d * d / (2 * cos(LOB) ** 2 * (d * tan(LOB) - (HY - 1)))); // steep enough to drop in, whatever the distance
    let k = .62 + .62 * clamp(py / .24, 0, 1.25), a = px * 1.5; if (abs(k - 1) < .06) k = 1; if (abs(a) < .05) a = 0;
    return out.set(sin(a) * cos(LOB), sin(LOB), cos(a) * cos(LOB)).multiplyScalar(v * k);
  }
  function shoot() { if (!shot.pull || shot.state !== 'ready') return; throwAt(shot.pull.x, shot.pull.y, shot.v); shot.pull = null; shot.state = 'fly'; shot.t = 0; shot.in = false; dots.count = 0; on.hit?.(.5); }
  function flyBall(dt) {
    const p = shot.p, v = shot.v; for (let n = 0; n < 4; n++) {
      const h = dt / 4, y = p.y; v.y -= GRAV * h; p.addScaledVector(v, h); const dx = p.x - RIM.x, dz = p.z - RIM.z, l = hypot(dx, dz) || 1;
      if (y > HY && p.y <= HY && l < .34 && !shot.in) { shot.in = true; shot.made++; net.uPass.value.y = 1; shot.sw = clock; v.x *= .3; v.z *= .3; on.hit?.('net'); on.score?.(shot.made); }
      const r = tgt.set(RIM.x + dx / l * .45, HY, RIM.z + dz / l * .45), e = r.distanceTo(p); if (e < BR + .03 && !shot.in) { const nn = p.clone().sub(r).divideScalar(e), s = v.dot(nn); if (s < 0) { v.addScaledVector(nn, -1.6 * s); p.copy(r).addScaledVector(nn, BR + .031); on.hit?.(.7); } }
      const bz = HZ + .43; if (p.z + BR > bz && p.z < bz + .2 && abs(p.x - HX) < .92 && p.y > HY - .1 && p.y < HY + 1.1 && v.z > 0) { v.z *= -.55; p.z = bz - BR; on.hit?.(.9); }
      if (p.y < BR && v.y < 0) { if (abs(p.x) < 4.4 && abs(p.z) < 4.4) { p.y = BR; v.y *= -.62; v.x *= .8; v.z *= .8; if (v.y > .5) hit(p.x, p.z, min(1.4, v.y * .4)); } }
    }
    shot.t += dt; if (shot.t > (shot.in ? 1.7 : 2.3) || p.y < -3) { if (shot.in) { if (shot.i < 4) shot.i++; else { shot.state = 'won'; on.won?.(); ready1(); return; } } else on.miss?.(); p.y = max(p.y, BR); bod.x = p.x; bod.z = p.z; bod.y = p.y - .4 * bod.size; ready1(); }
  }

  /* ---------- drawing ---------- */
  const spinQ = new Quaternion(), spinM = new Matrix4(), axis = new Vector3(), B = new Vector3(), ptr = { a: 0, on: 0 }; let hoopS = .001, hoopV = 0, hoopAt = 0, headYaw = 0;
  function setPanel(p, side) { // th: 180 face down, 90 standing, 0 face up
    const th = p.th, g = ease(clamp(sin(th))), w = lerp(.985, PW, g), h = lerp(.985, PH, g), y = lerp(near(quarter(p.face), p.face), p.face, g);
    const a = w / h, R = p.aspect; p.u.uCrop.value.set(0, 0, min(1, a / R), min(1, R / a)); const c = p.u.uCrop.value; c.x = (1 - c.z) / 2; c.y = (1 - c.w) * .5;
    Q.setFromAxisAngle(UP, y); spinQ.setFromAxisAngle(axis.set(1, 0, 0), th - PI / 2); Q.multiply(spinQ);
    M.compose(B.set(p.pos.x - sin(p.face) * .38 * g, max(-.02, h / 2 * sin(th) + .01 * g) - .003 * (1 - g), p.pos.z - cos(p.face) * .38 * g), Q, tgt.set(w, h, 1)); p.m.matrix.copy(M); p.sh.matrix.copy(M);
    p.m.matrixWorldNeedsUpdate = p.sh.matrixWorldNeedsUpdate = true; p.u.uUp.value = g; p.u.uDown.value = 1 - g; p.m.visible = true; p.sh.visible = g > .05; p.sh.material.uniforms.uShade.value = .42 * g; hide[p.cell] = 1;
    if (side >= 0) { const e = M.elements; BQ.uQC.value[side].set(e[12], e[13], e[14]); BQ.uQX.value[side].set(e[0] / 2, e[1] / 2, e[2] / 2); BQ.uQY.value[side].set(e[4] / 2, e[5] / 2, e[6] / 2); qa[side] = g * p.u.uHas.value; BQ[side ? 'uQ1' : 'uQ0'].value = p.u.uMap.value; }
  }
  function light(s) {
    let i = 0; while (i < DAY.length - 2 && s > DAY[i + 1][0]) i++; const a = DAY[i], b = DAY[i + 1], t = seg(a[0], b[0], s), N = lerp(a[9], b[9], t), el = lerp(a[5], b[5], t) * PI / 180;
    U.uSkyT.value.lerpColors(a[1], b[1], t); U.uSkyH.value.lerpColors(a[2], b[2], t); U.uAmb.value.lerpColors(a[6], b[6], t); U.uGnd.value.lerpColors(a[7], b[7], t); deep.value.lerpColors(a[8], b[8], t); U.uNight.value = N;
    U.uSun.value.set(sin(SUNAZ) * cos(el), sin(el), cos(SUNAZ) * cos(el)); U.uLC.value.lerpColors(a[3], b[3], t).multiplyScalar(lerp(a[4], b[4], t)); U.uSunC.value.lerpColors(a[3], b[3], t).multiplyScalar(clamp(1 - (N - .8) * 5) * .8);
    const lamp = ease(seg(.5, 1, N)); U.uL.value.copy(U.uSun.value); U.uL.value.y = max(U.uL.value.y, .3); U.uL.value.lerp(tgt.set(.35, 1, .3), lamp).normalize(); U.uS.value.copy(U.uL.value); U.uS.value.y = max(U.uS.value.y, .42);
    haze.value = lerp(.5, .72, N); return N;
  }
  function draw(dt) {
    clock += dt; U.uTime.value += dt; step(dt * rate); if (!jobs.size) rate = 1; tod += (todTo - tod) * (1 - exp(-dt * 1.6));
    const flat = mode === 'flat' ? 1 : mode === 'tilting' ? 1 - ease(seg(.03, .3, tilt)) : 0; U.uFlat.value = flat; const N = light(lerp(tod, 0, flat));
    /* screens */
    hide.fill(0); qa[0] = qa[1] = 0; BQ.uQ0.value = BQ.uQ1.value = white; let other = 1;
    for (const p of Object.values(S)) {
      p.m.visible = p.sh.visible = false; if (p.th > PI - .001) continue; const sideN = p.id === open ? 0 : p.th > .02 && other ? other-- : -1;
      if (p.id === open && p.film) { const calm = clock - (p.at || 0) > .16; p.f += (p.goal - p.f) * (1 - exp(-dt * 11)); const raw = clamp(p.f * (p.count - 1), 0, p.count - 1), f = calm ? lerp(raw, Math.round(raw), min(1, (clock - (p.at || 0) - .16) * 3)) : raw, n0 = floor(f), a = p.film[n0], b = p.film[min(n0 + 1, p.count - 1)]; if (a) { p.u.uMap.value = a; if (b) { p.u.uMapB.value = b; p.u.uMix.value = ease(seg(.25, .75, f - n0)); } else p.u.uMix.value = 0; } }
      setPanel(p, sideN);
    }
    /* pieces */
    const flatOn = mode === 'flat'; if (hoopAt > 0) hoopAt -= dt;
    for (const t of toys) {
      if (t.wait > 0) t.wait -= dt; const isHere = t.place === 'home' && here === t.it.sq && mode !== 'flat'; let goal = flatOn || t.wait > 0 || t.id === 'shot' ? 0 : t.place === 'tray' ? .5 : t.place === 'stage' ? 1 : isHere ? 0 : 1;
      if (goal && t.place !== 'stage' && (open || mode === 'hoop' || view === 'hoop') && blocks(t)) goal = 0; if (goal && filter) goal *= t.it.group === filter ? (t.place === 'tray' ? 1.5 : 1.16) : .3; if (hover === t.id && mode === 'board') goal *= 1.14;
      t.v += ((goal - t.s) * 210 - t.v * 17) * min(dt, .03); t.s = max(0, t.s + t.v * min(dt, .03)); if (!goal && t.s < .02) t.s = t.v = 0;
      t.lift += ((hover === t.id && mode === 'board' ? .2 : filter === t.it.group ? .1 + .05 * sin(clock * 3 + t.i) : 0) - t.lift) * (1 - exp(-dt * 10)); t.pop += dt * 2.1; t.tw = (t.tw || 0) + ((hover === t.id && mode === 'board' ? 2.6 : 0) - (t.tw || 0)) * (1 - exp(-dt * 6));
      const face = t.place === 'stage' && S[t.id] ? S[t.id].face - .35 + (t.turn || 0) + sin(clock * .7) * .25 : C.yaw + (t.tw > .05 ? 0 : 0); t.yaw += (near(face, t.yaw) - t.yaw) * (1 - exp(-dt * (2.2 + t.i % 4))) + t.tw * dt; if (t.spin) { t.turn = (t.turn || 0) + t.spin * dt; t.spin *= exp(-dt * 3); if (abs(t.spin) < .02) t.spin = 0; }
      uT.value[t.i].set(t.p.x, t.p.y + t.lift + (t.pop < 1 ? arc(t.pop, .6) : 0), t.p.z, t.s); uY.value[t.i] = t.yaw;
    }
    { const m = T.me; headYaw += ((mode === 'stop' ? 0 : ptr.hx || 0) * .9 - headYaw) * (1 - exp(-dt * 8)); uT.value[NT - 1].copy(uT.value[m.i]); uY.value[NT - 1] = m.yaw + headYaw; }
    /* rings: where the knight can go next */
    const show = mode === 'board' && !filter; for (let i = 0; i < 64; i++) { const g = show && leap(here, SQUARES[i]) ? (hover && T[hover]?.it.sq === SQUARES[i] ? 1.3 : .85) : 0; mark[i] += (g - mark[i]) * (1 - exp(-dt * 7)); }
    /* the opening: the ball drops in from above */
    if (flatOn) {
      const s = at(START), P = VIEWS.flat(), d0 = P.H / 2 / tan(4 * PI / 180) - 2.1, i0 = intro; intro = min(1, intro + dt / 2.5); const u = seg(0, .46, intro); bod.x = s.x; bod.z = s.z; bod.morph = 1; bod.spin = clock * .5; bod.rx = .4; bod.rz = .2; for (const [v, w] of [[.46, 2.2], [.76, 1.2], [.999, .6]]) if (i0 < v && intro >= v) hit(s.x, s.z, w);
      if (intro < .46) { bod.y = d0 * (1 - u * u); const m = ease(clamp(u * 1.15)); bod.x = lerp(P.x, s.x, m); bod.z = lerp(P.z, s.z, m); } else if (intro < .76) bod.y = arc(seg(.46, .76, intro), 5.2); else if (intro < 1) bod.y = arc(seg(.76, 1, intro), 1.5); else { bod.y = max(0, sin(clock * 5.2)) ** .8 * .9; const f = floor(clock * 5.2 / (2 * PI) + .5); if (f !== draw.f && draw.f != null) hit(s.x, s.z, .5); draw.f = f; }
    }
    /* the hoop */
    { const g = flatOn || hoopAt > 0 ? .001 : mode === 'hoop' || view === 'hoop' ? 1 : filter === 'win' || hover === 'shot' ? .6 : filter ? .36 : open && blocksHoop() ? .001 : .46; hoopV += ((g - hoopS) * 120 - hoopV * 15) * min(dt, .03); hoopS = max(.001, hoopS + hoopV * min(dt, .03)); hoop.scale.setScalar(hoopS); hoop.position.set(HX * (1 - hoopS), 0, (HZ + .55) * (1 - hoopS)); hoop.visible = hoopS > .02; T.shot.p.set(HX, 0, HZ + .1); }
    net.uPass.value.x = clamp((clock - (shot.sw ?? -9)) / .35); net.uPass.value.y = net.uPass.value.x < 1 ? 1 : 0; net.uPass.value.z = exp(-max(0, clock - (shot.sw ?? -9)) * 2.6); net.uSwish.value = clock;
    if (shot.on) {
      if (shot.state === 'fly') flyBall(min(dt, .033)); const bob = shot.state === 'ready' && !shot.pull ? sin(clock * 3) * .03 : 0; bod.x = shot.p.x; bod.z = shot.p.z; bod.y = shot.p.y + bob - .4 * bod.size; bod.sq = 1; bod.rx = 1; bod.rz = 0; bod.spin = shot.state === 'fly' ? -shot.t * 5 : 0;
      if (shot.pull && shot.state === 'ready') { const v = throwAt(shot.pull.x, shot.pull.y, B), pos = tgt.copy(shot.p), vel = { x: v.x, y: v.y, z: v.z }; bod.x -= v.x * .035; bod.z -= v.z * .035; bod.y -= v.y * .03; let n = 0; for (let i = 1; i < 90 && n < 18; i++) { vel.y -= GRAV / 60; pos.x += vel.x / 60; pos.y += vel.y / 60; pos.z += vel.z / 60; if (pos.y < HY && vel.y < 0) break; if (i % 5 === 0) { M.compose(pos, Q.identity(), axis.setScalar(1.15 - n * .03)); dots.setMatrixAt(n++, M); } } dots.count = n; dots.instanceMatrix.needsUpdate = true; } else dots.count = 0;
    } else if (mode === 'board' || mode === 'stop') { const { f, r } = axes(mode === 'stop' ? S[open]?.face ?? C.yaw : C.yaw), want1 = near(atan2(-(r.z + f.z * .35), r.x + f.x * .35), bod.yaw); if (!jobs.size) bod.yaw += (want1 - bod.yaw) * (1 - exp(-dt * 3)); }
    /* ripples and the pointer */
    U.uHit.value.forEach((v, n) => { const h = hits[n]; if (h) v.set(h.x, h.z, clock - h.t, h.w); }); ptr.a = lerp(ptr.a, ptr.on, 1 - exp(-dt * 7)); U.uPtr.value.z = ptr.a;
    /* the body */
    const isBall = bod.morph > .985, sq = bod.sq; ball.visible = ballS.visible = isBall; knight.visible = knightS.visible = !isBall; U.uMorph.value = isBall ? 1 : bod.morph; U.uSquash.value.set(1 / sqrt(sq), sq, 1 / sqrt(sq));
    for (const o of [ball, ballS, knight, knightS]) { o.position.set(bod.x, bod.y, bod.z); o.rotation.y = isBall ? 0 : bod.yaw; o.scale.setScalar(bod.size); }
    axis.set(bod.rx || .001, 0, bod.rz); if (flatOn) axis.set(.4, 1, .2); spinQ.setFromAxisAngle(axis.normalize(), flatOn ? bod.spin * .7 : -bod.spin * 1.4); bodyU.uSpin.value.setFromMatrix4(spinM.makeRotationFromQuaternion(spinQ));
    bodyU.uFlatB.value = flat * (flatOn ? ease(seg(.1, .5, intro)) : 1); U.uShade.value = lerp(.42, .3, N) * (1 - flat * .45); BQ.uBall.value.set(bod.x, bod.y, bod.z);
    /* the camera */
    orbit.yaw += orbit.vy * dt; orbit.pitch = clamp(orbit.pitch + orbit.vp * dt, .1, 1.45); const k = exp(-dt * 4.2); orbit.vy *= k; orbit.vp *= k; const e = 1 - exp(-dt * 12); orbit.y += (orbit.yaw - orbit.y) * e; orbit.p += (orbit.pitch - orbit.p) * e; orbit.z += (orbit.zoom - orbit.z) * (1 - exp(-dt * 9)); par.x += (par.tx - par.x) * (1 - exp(-dt * 4)); par.y += (par.ty - par.y) * (1 - exp(-dt * 4));
    if (view === 'stop' && !open) view = 'board'; const B1 = VIEWS[view](); mix(C, A, B1, q); if (q < 1) { const l = sin(PI * q); C.H *= 1 + lift * l; C.pitch += .3 * lift * l; } inside += (insideTo - inside) * (1 - exp(-dt * 5)); if (inside > .001 && open) mix(C, { ...C }, VIEWS.inside(), ease(clamp(inside)));
    aim(C); skyU.uInvP.value = cam.projectionMatrixInverse; sea.visible = flat < .98;
  }
  const blocksHoop = () => { const p = S[open]; if (!p) return false; const { f, r } = axes(p.face), dx = HX - p.pos.x, dz = HZ - p.pos.z, a = dx * f.x + dz * f.z, b = dx * r.x + dz * r.z; return a > -.75 && abs(b) < 4; };

  const ray = (nx, ny) => new Vector3(nx, ny, .5).unproject(cam).sub(cam.position);
  const toScreen = (v) => { v.project(cam); return [(v.x * .5 + .5) * vw, (-v.y * .5 + .5) * vh, v.z]; };
  function onScreen(nx, ny) { const p = S[open]; if (!p?.m.visible || p.u.uUp.value < .9) return false; const o = cam.position, d = ray(nx, ny), e = p.m.matrix.elements, c = new Vector3(e[12], e[13], e[14]), n = new Vector3(e[8], e[9], e[10]).normalize(), t = c.clone().sub(o).dot(n) / d.dot(n); if (t < 0) return false; const h = o.clone().addScaledVector(d, t).sub(c), x = new Vector3(e[0], e[1], e[2]), y = new Vector3(e[4], e[5], e[6]); return abs(h.dot(x) / x.lengthSq()) < .5 && abs(h.dot(y) / y.lengthSq()) < .5; }
  function pick(nx, ny) {
    const o = cam.position, d = ray(nx, ny); let best = null, bt = 1e9;
    for (const t of toys) { const s = t.id === 'shot' ? hoopS : t.s; if (s < .2) continue; const w = t.id === 'shot' ? .5 : .42 * s, h = t.id === 'shot' ? 3.6 * s : t.tall * s, y = t.p.y; let a = 0, b = 1e9; for (const [p0, dd, lo, hi] of [[o.x, d.x, t.p.x - w, t.p.x + w], [o.y, d.y, y, y + h], [o.z, d.z, t.p.z - w, t.p.z + w]]) { const i = (lo - p0) / dd, j = (hi - p0) / dd; a = max(a, min(i, j)); b = min(b, max(i, j)); } if (a < b && a < bt) { bt = a; best = t; } }
    if (best) return { id: best.id, sq: best.it.sq }; const t = -o.y / d.y, x = o.x + d.x * t, z = o.z + d.z * t; if (t < 0 || abs(x) > 4 || abs(z) > 4) return null; const sq = 'abcdefgh'[floor(x + 4)] + (8 - floor(z + 4)), it = items.find((i) => i.sq === sq); return { id: it?.id, sq };
  }

  return {
    gl, cam, U, toys: T, go, home, wander, begin, seen, pick, onScreen,
    resize(w, h, dpr) { vw = w; vh = h; asp = vw / vh; const w0 = wide; wide = asp > 1.05; if (!wide && w0) orbit.pitch = orbit.p = .74; gl.setPixelRatio(dpr); gl.setSize(w, h, false); },
    render(dt) { draw(dt); pump(); gl.clear(); gl.render(scene, cam); },
    prepare() { draw(0); const all = [knight, ball, hoop, ...Object.values(S).slice(0, 1).flatMap((p) => [p.m, p.sh])]; for (const o of all) o.visible = true; dots.count = 1; return gl.compileAsync(scene, cam).then(() => { dots.count = 0; }); },
    // coming back: no opening, captured pieces already off the board
    restore(list, sq) { for (const id of list) { if (!T[id]) continue; seen.add(id); if (S[id]) { S[id].th = 0; S[id].face = 0; want(id); } if (!['me', 'contact', 'shot'].includes(id)) { T[id].place = 'tray'; T[id].p.copy(T[id].tray); } } todTo = tod = min(21, DUSK + list.length * .75); here = sq || START; const c = at(here); Object.assign(bod, { x: c.x, y: 0, z: c.z, morph: 0 }); intro = tilt = 1; mode = 'board'; view = 'board'; q = 1; for (const t of toys) t.wait = .1 + t.i * .02; },
    skip() { rate = 3.5; },
    pointer(nx, ny, lit) { // the squares under the pointer sink a little
      ptr.hx = nx; par.tx = lit ? nx : 0; par.ty = lit ? ny : 0; const p = ray(nx, ny), t = -cam.position.y / p.y; if (lit && t > 0) { const x = cam.position.x + p.x * t, z = cam.position.z + p.z * t; if (abs(x) < 4.4 && abs(z) < 4.4) { const s = ptr.a < .05 ? 1 : .35; U.uPtr.value.x = lerp(U.uPtr.value.x, x, s); U.uPtr.value.y = lerp(U.uPtr.value.y, z, s); ptr.on = 1; return; } } ptr.on = 0;
    },
    hover(id) { hover = id; if (id) want(id); }, filter(g) { filter = g; }, sun(v) { manual = true; todTo = clamp(v, 0, 21); }, get sunAt() { return todTo; },
    turn(dx, dy) { orbit.yaw -= dx; orbit.pitch = clamp(orbit.pitch + dy, .1, 1.45); }, fling(vx, vy) { orbit.vy = -clamp(vx, -4, 4); orbit.vp = clamp(vy, -2, 2); }, zoom(f) { orbit.zoom = clamp(orbit.zoom * f, .72, 2.4); return orbit.zoom; },
    twist(v) { if (open) T[open].spin = clamp((T[open].spin || 0) + v, -14, 14); }, overToy(nx, ny) { const h = pick(nx, ny); return h && h.id === open; },
    scrub(v) { const p = S[open]; if (!p) return; p.touched = (p.touched || 0) + 1; p.goal = clamp(v); p.at = clock; }, get film() { return S[open]?.goal ?? 0; }, near(v) { insideTo = v ? 1 : 0; },
    pull(x, y) { if (shot.state === 'ready') shot.pull = y > .015 ? { x, y } : null; }, shoot, auto() { if (shot.state === 'ready') { shot.pull = { x: 0, y: .24 * (.38 / .62) }; shoot(); } }, again() { shot.i = 0; shot.made = 0; ready1(); },
    spot(id) { const t = T[id], h = id === 'shot' ? 3.75 * hoopS : t.tall * t.s; return toScreen(new Vector3(t.p.x, t.p.y + t.lift + h + .1, t.p.z)).concat(id === 'shot' ? hoopS > .1 : t.s > .2); },
    body() { return toScreen(new Vector3(bod.x, bod.y + .4, bod.z)); },
    get mode() { return mode; }, get here() { return here; }, get open() { return open; },
    busy: () => jobs.size > 0 || queue.length + ready.length + busy > 0 || abs(orbit.vy) > .02,
    debug: () => ({ info: gl.info.render, C: { ...C }, orbit, shot }),
  };
}
