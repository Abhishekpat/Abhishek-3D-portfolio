// Every square has a piece on it, turned and painted like a chess set. All of them are one mesh, so the whole set costs two draw calls.
import { BufferGeometry, BufferAttribute, BoxGeometry, CylinderGeometry, SphereGeometry, TorusGeometry, LatheGeometry, ExtrudeGeometry, Shape, Vector2, Matrix4, Matrix3, Euler, Quaternion, Vector3, Color } from 'three';

const { PI, sin, cos } = Math;
const CREAM = '#f6ecd0', INK = '#1a1613', GOLD = '#d9a441', ORANGE = '#e8551c', WOOD = '#8a5a34';

function kit() {
  const P = [], N = [], C = [], X = [], I = [], m = new Matrix4(), q = new Quaternion(), e = new Euler(), v = new Vector3(), n3 = new Matrix3(), col = new Color();
  const out = {
    // geo, colour, [x, y, z], { rot, scale, gloss, glow }
    add(geo, color, at = [0, 0, 0], { rot = [0, 0, 0], scale = 1, gloss = .35, glow = 0 } = {}) {
      const g = geo, base = P.length / 3, p = g.attributes.position, n = g.attributes.normal; col.set(color);
      m.compose(v.set(...at), q.setFromEuler(e.set(...rot)), new Vector3(...(Array.isArray(scale) ? scale : [scale, scale, scale]))); n3.getNormalMatrix(m);
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m); P.push(v.x, v.y, v.z); v.fromBufferAttribute(n, i).applyMatrix3(n3).normalize(); N.push(v.x, v.y, v.z); C.push(col.r, col.g, col.b); X.push(gloss, glow); }
      if (g.index) for (let i = 0; i < g.index.count; i++) I.push(base + g.index.getX(i)); else for (let i = 0; i < p.count; i++) I.push(base + i);
      return out;
    },
    box: (w, h, d, c, at, o) => out.add(new BoxGeometry(w, h, d), c, at, o),
    cyl: (r1, r2, h, c, at, o = {}) => out.add(new CylinderGeometry(r1, r2, h, o.n || 24), c, at, o),
    ball: (r, c, at, o = {}) => out.add(new SphereGeometry(r, o.n || 22, o.m || 14), c, at, o),
    ring: (r, t, c, at, o = {}) => out.add(new TorusGeometry(r, t, 10, o.n || 30, o.arc || PI * 2), c, at, o),
    turn: (pts, c, at, o = {}) => out.add(new LatheGeometry(pts.map(([r, y]) => new Vector2(r, y)), o.n || 30), c, at, o),
    cut: (shape, depth, c, at, o = {}) => { const g = new ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelSize: o.bevel ?? .02, bevelThickness: o.bevel ?? .02, bevelSegments: 3, curveSegments: 12 }); g.translate(0, 0, -depth / 2); return out.add(g, c, at, o); },
    // the turned foot every piece shares
    foot: (c) => out.turn([[0, 0], [.36, 0], [.37, .02], [.36, .05], [.31, .075], [.3, .1], [.27, .115], [0, .115]], c, [0, 0, 0], { gloss: .5 }),
    // drop a finished sub-assembly in at an angle
    put(d, rot, at) { const b = P.length / 3; m.compose(v.set(...at), q.setFromEuler(e.set(...rot)), new Vector3(1, 1, 1)); n3.getNormalMatrix(m); for (let i = 0; i < d.P.length; i += 3) { v.fromArray(d.P, i).applyMatrix4(m); P.push(v.x, v.y, v.z); v.fromArray(d.N, i).applyMatrix3(n3).normalize(); N.push(v.x, v.y, v.z); } C.push(...d.C); X.push(...d.X); for (const i of d.I) I.push(i + b); },
    done: () => ({ P, N, C, X, I }),
  };
  return out;
}

const heart = () => { const s = new Shape(); s.moveTo(0, -.3); s.bezierCurveTo(-.1, -.19, -.34, -.05, -.34, .13); s.bezierCurveTo(-.34, .33, -.09, .36, 0, .17); s.bezierCurveTo(.09, .36, .34, .33, .34, .13); s.bezierCurveTo(.34, -.05, .1, -.19, 0, -.3); return s; };
const bubble = (w, h, r, side) => { const s = new Shape(); s.moveTo(-w + r, -h); if (side < 0) { s.lineTo(-w + r * 1.1, -h - .11); s.lineTo(-w + r * 2.3, -h); } if (side > 0) { s.lineTo(w - r * 2.3, -h); s.lineTo(w - r * 1.1, -h - .11); } s.lineTo(w - r, -h); s.quadraticCurveTo(w, -h, w, -h + r); s.lineTo(w, h - r); s.quadraticCurveTo(w, h, w - r, h); s.lineTo(-w + r, h); s.quadraticCurveTo(-w, h, -w, h - r); s.lineTo(-w, -h + r); s.quadraticCurveTo(-w, -h, -w + r, -h); return s; };
const wing = (a, b, c, d) => { const s = new Shape(); s.moveTo(0, 0); s.lineTo(a, -b); s.lineTo(a, -b - c); s.lineTo(0, -d); s.closePath(); return s; };

const PIECES = {
  me(k) { k.foot(ORANGE); k.box(.3, .22, .22, '#e9b72c', [0, .26, 0]); k.box(.34, .05, .26, INK, [0, .16, 0]); k.cyl(.05, .05, .1, INK, [0, .41, 0]); k.box(.06, .16, .06, INK, [-.2, .27, 0]); k.box(.06, .16, .06, INK, [.2, .27, 0]); k.ball(.045, ORANGE, [-.2, .18, 0]); k.ball(.045, ORANGE, [.2, .18, 0]); },
  head(k) { k.box(.46, .32, .26, '#f2c230', [0, .6, 0], { gloss: .6 }); k.box(.38, .24, .02, INK, [0, .6, .135], { gloss: .8 }); for (const x of [-.09, .09]) k.ball(.045, '#ff6a4a', [x, .61, .145], { glow: 1 }); k.cyl(.012, .012, .12, INK, [0, .82, 0]); k.ball(.035, ORANGE, [0, .9, 0], { glow: 1 }); },
  oriel(k) { k.foot('#c9bb92'); k.box(.24, 1.12, .24, '#6b4a3c', [0, .67, -.02]); for (let i = 0; i < 14; i++) { const w = i > 11 ? .3 : .38; k.box(w, .022, .34, CREAM, [0, .16 + i * .078, .01]); k.box(w - .05, .046, .27, i % 5 === 3 ? '#ffd58a' : '#3c5a66', [0, .16 + i * .078 + .036, .01], { glow: i % 3 ? .75 : .15, gloss: .9 }); } k.box(.2, .1, .18, '#6b4a3c', [0, 1.25, 0]); },
  thousand(k) { k.foot('#1f3fd6'); k.cyl(.03, .03, .1, '#aab2b6', [0, .15, 0]); k.box(.2, .1, .12, INK, [0, .2, 0]); const r = [0, 0, PI / 2]; k.cyl(.026, .026, .86, '#d4dadd', [0, .46, 0], { rot: r, gloss: 1 }); for (const s of [-1, 1]) { k.box(.035, .3, .035, INK, [s * .12, .33, 0]); k.cyl(.23, .23, .055, '#2f55ff', [s * .25, .46, 0], { rot: r, glow: .25, gloss: .6 }); k.cyl(.18, .18, .05, CREAM, [s * .315, .46, 0], { rot: r }); k.cyl(.12, .12, .05, INK, [s * .375, .46, 0], { rot: r }); } },
  bebinca(k) { k.foot('#2f7a68'); k.cyl(.36, .3, .035, CREAM, [0, .15, 0], { gloss: .8 }); for (let i = 0; i < 9; i++) k.box(.44 - i * .004, .042, .32, i % 2 ? '#f1c98a' : '#8a4a22', [0, .19 + i * .042, 0], { gloss: .5 }); k.box(.44, .02, .32, '#5d2c12', [0, .565, 0], { gloss: .9 }); k.ball(.055, '#b8262f', [.08, .62, .03], { gloss: 1 }); },
  voicetrace(k) { k.foot('#19b26b'); k.cyl(.03, .045, .34, INK, [0, .28, 0]); k.turn([[0, 0], [.12, .02], [.17, .1], [.17, .2], [.12, .23], [0, .23]], INK, [0, .42, 0], { gloss: .8 }); k.ball(.19, '#c8d2cc', [0, .77, 0], { scale: [1, 1.12, 1], gloss: .9 }); k.ring(.185, .022, '#19b26b', [0, .72, 0], { rot: [PI / 2, 0, 0], glow: .8 }); for (const a of [0, PI / 3, PI * 2 / 3]) k.ring(.194, .007, '#5f6c66', [0, .77, 0], { rot: [0, a, 0], scale: [1, 1.12, 1] }); },
  healthai(k) { k.foot(CREAM); k.cyl(.025, .025, .14, '#aab2b6', [0, .17, 0]); k.cut(heart(), .15, '#e2403c', [0, .56, 0], { gloss: .8, bevel: .05 }); k.box(.05, .2, .04, CREAM, [0, .58, .125]); k.box(.2, .05, .04, CREAM, [0, .58, .125]); },
  chat(k) { k.foot('#2fa7a0'); k.cut(bubble(.24, .15, .08, -1), .09, '#2fa7a0', [-.07, .42, .06], { gloss: .6 }); k.cut(bubble(.2, .13, .07, 1), .09, CREAM, [.1, .72, -.06], { gloss: .6 }); for (const x of [-.1, 0, .1]) k.ball(.028, CREAM, [-.07 + x, .42, .125], { n: 10, m: 8 }); },
  libre(k) { k.foot('#5a1a30'); k.turn([[0, 0], [.17, 0], [.19, .02], [.19, .52], [.17, .62], [.08, .74], [.062, .8], [.062, .98], [0, .98]], '#3a0f22', [0, .115, 0], { gloss: 1 }); k.turn([[.193, .14], [.195, .15], [.195, .43], [.193, .44]], CREAM, [0, .115, 0]); k.turn([[.196, .24], [.197, .34]], '#d8433b', [0, .115, 0]); k.turn([[.067, .82], [.07, .83], [.07, .99], [.06, 1.005], [0, 1.005]], GOLD, [0, .115, 0], { gloss: 1 }); },
  watch(k) { k.foot('#0b2a78'); const r = [PI / 2, 0, 0], y = .57; k.box(.2, .3, .05, '#16305f', [0, y + .29, -.03], { rot: [-.12, 0, 0] }); k.box(.2, .3, .05, '#16305f', [0, y - .29, -.03], { rot: [.12, 0, 0] }); k.cyl(.27, .27, .1, '#d99a78', [0, y, 0], { rot: [PI / 2, PI / 8, 0], n: 8, gloss: 1 }); k.cyl(.23, .23, .11, '#eab597', [0, y, .003], { rot: r, n: 32, gloss: 1 }); k.cyl(.2, .2, .112, '#0f2350', [0, y, .008], { rot: r, n: 32, gloss: .9 }); for (let i = 0; i < 12; i++) k.box(.012, .035, .01, CREAM, [sin(i * PI / 6) * .165, y + cos(i * PI / 6) * .165, .068], { rot: [0, 0, -i * PI / 6], glow: .4 }); k.box(.016, .11, .01, CREAM, [-.03, y + .035, .072], { rot: [0, 0, .75], glow: .5 }); k.box(.012, .15, .01, CREAM, [.045, y + .05, .075], { rot: [0, 0, -.75], glow: .5 }); k.cyl(.025, .025, .05, '#d99a78', [.3, y, 0], { rot: [0, 0, PI / 2] }); },
  quint(k) { k.foot('#1e2622'); k.turn([[0, 0], [.23, 0], [.25, .03], [.25, .27], [.22, .32], [.08, .35], [.08, .42], [0, .42]], '#a8662a', [0, .115, 0], { gloss: 1, glow: .35 }); k.box(.22, .14, .01, CREAM, [0, .28, .25]); k.cyl(.09, .09, .04, INK, [0, .54, 0]); [[.16, .1], [-.18, .05], [.05, -.2], [-.08, .2], [.2, -.12]].forEach(([a, b]) => k.cyl(.009, .009, .62, '#d9c39a', [a * .55 * 1.1, .82, b * .9], { rot: [b * 1.6, 0, -a * 1.6], n: 6 })); },
  cubbie(k) { const b = '#5aa6ef', l = '#bfe0ff'; k.foot('#2f7fd6'); k.ball(.21, b, [0, .32, 0], { scale: [1, .98, .9], gloss: .08 }); k.ball(.13, l, [0, .31, .09], { scale: [1, 1.05, .9], gloss: .08 }); k.ball(.2, b, [0, .63, .01], { scale: [1.06, .94, .94], gloss: .08 }); for (const s of [-1, 1]) { k.ball(.078, b, [s * .155, .79, 0], { gloss: .08 }); k.ball(.045, l, [s * .155, .79, .045], { gloss: .08 }); k.ball(.024, INK, [s * .075, .665, .185], { n: 10, m: 8, gloss: 1 }); k.ball(.075, b, [s * .2, .38, .07], { scale: [.8, 1.3, .8], gloss: .08 }); k.ball(.085, b, [s * .13, .17, .13], { gloss: .08 }); } k.ball(.075, l, [0, .59, .17], { scale: [1.1, .8, .8], gloss: .08 }); k.ball(.026, INK, [0, .615, .232], { n: 10, m: 8 }); },
  sasva(k) { k.foot('#5b5130'); k.cyl(.2, .24, .42, '#d9b45a', [0, .33, 0], { n: 6, gloss: 1, glow: .2 }); k.cyl(.205, .205, .16, INK, [0, .31, 0], { n: 6, gloss: .4 }); k.cyl(.07, .09, .07, GOLD, [0, .575, 0], { n: 12, gloss: 1 }); k.ball(.125, '#7d6a32', [0, .73, 0], { n: 8, m: 5, gloss: 1 }); },
  infinity(k) { k.foot('#0c5563'); k.ring(.25, .018, '#8fe0ea', [0, .13, 0], { rot: [PI / 2, 0, 0], gloss: 1 }); k.ring(.15, .014, '#8fe0ea', [0, .14, 0], { rot: [PI / 2, 0, 0], gloss: 1 }); k.turn([[0, 0], [.1, .02], [.19, .1], [.225, .22], [.2, .35], [.13, .5], [.06, .64], [.018, .75], [0, .78]], '#2fb4cc', [0, .2, 0], { gloss: 1.4, glow: .15 }); },
  shiorra(k) { k.foot('#a8432f'); k.turn([[0, 0], [.2, 0], [.215, .02], [.215, .42], [.18, .47], [.15, .49], [0, .49]], CREAM, [0, .115, 0], { gloss: .6 }); k.turn([[.217, .08], [.219, .09], [.219, .34], [.217, .35]], '#c8553c', [0, .115, 0]); k.cyl(.175, .175, .13, '#8c3322', [0, .67, 0], { n: 20 }); k.add(new SphereGeometry(.07, 14, 8, 0, PI * 2, 0, PI / 2), '#c8553c', [.27, .19, .17], { rot: [0, 0, PI / 2] }); k.add(new SphereGeometry(.07, 14, 8, 0, PI * 2, 0, PI / 2), CREAM, [.25, .19, .17], { rot: [0, 0, -PI / 2] }); },
  tatvyra(k) { k.foot('#4b2a7b'); k.turn([[0, 0], [.21, 0], [.235, .03], [.235, .33], [.2, .39], [.18, .4], [0, .4]], '#e39a1f', [0, .115, 0], { gloss: 1.2, glow: .3 }); k.turn([[.237, .09], [.239, .1], [.239, .27], [.237, .28]], CREAM, [0, .115, 0]); k.cyl(.195, .195, .09, '#4b2a7b', [0, .56, 0], { gloss: .8 }); k.cyl(.018, .018, .34, WOOD, [.02, .8, 0], { rot: [0, 0, -.25] }); for (let i = 0; i < 4; i++) k.ball(.065 - Math.abs(i - 1.5) * .008, WOOD, [.02 + .042 + i * .011, .97 + i * .042, 0], { scale: [1, .32, 1], rot: [0, 0, -.25], n: 14, m: 8 }); },
  yobo(k) { k.foot('#8e1236'); k.box(.42, .3, .42, '#c01e4c', [0, .27, 0]); k.box(.46, .1, .46, '#d62a5c', [0, .46, 0]); k.box(.075, .305, .43, CREAM, [0, .27, 0]); k.box(.43, .305, .075, CREAM, [0, .27, 0]); k.box(.08, .105, .47, CREAM, [0, .46, 0]); k.box(.47, .105, .08, CREAM, [0, .46, 0]); for (const s of [-1, 1]) k.ring(.085, .026, CREAM, [s * .085, .58, 0], { rot: [0, 0, 0], scale: [1.1, .8, 1.2] }); k.ball(.045, CREAM, [0, .54, 0]); },
  advizy(k) { k.foot('#efe7c9'); [[-.21, .2, '#23804f'], [-.07, .36, '#2f9a62'], [.07, .55, '#e9b72c'], [.21, .82, ORANGE]].forEach(([x, h, c]) => k.box(.11, h, .16, c, [x, .115 + h / 2, 0], { gloss: .5 })); },
  tcs(k) { k.foot('#123d8c'); k.cyl(.035, .045, .34, INK, [.0, .27, 0]); k.ring(.24, .04, '#3f7be0', [0, .7, 0], { gloss: .9 }); k.cyl(.225, .225, .02, '#d5e8ff', [0, .7, 0], { rot: [PI / 2, 0, 0], gloss: 1.4, glow: .25 }); k.ball(.055, ORANGE, [.03, .72, .03], { scale: [1.3, .9, .6] }); for (const s of [-1, 1]) for (const a of [-.05, 0, .05]) k.box(.012, .075, .01, INK, [.03 + a, .72 + s * .06, .03], { rot: [0, 0, a * s * -6] }); },
  deepcytes(k) { k.foot('#101614'); k.box(.42, .34, .2, '#1f8f5c', [0, .3, 0], { gloss: .7 }); k.ring(.14, .038, '#c8d2cc', [0, .5, 0], { arc: PI, gloss: 1 }); k.cyl(.045, .045, .03, INK, [0, .33, .1], { rot: [PI / 2, 0, 0] }); k.box(.03, .1, .03, INK, [0, .27, .1]); k.ball(.018, '#7cf0b4', [.15, .42, .1], { glow: 1, n: 8, m: 6 }); },
  digiveritaz(k) { k.foot(ORANGE); k.turn([[.035, 0], [.05, .02], [.05, .2], [.28, .44], [.3, .46], [.3, .5], [.27, .5], [.26, .47], [.03, .22]], ORANGE, [0, .1, 0], { gloss: .8 }); [['#d6457f', -.13, .66, .05], ['#2f7fd6', .12, .68, .07], ['#19b26b', .02, .7, -.13], ['#e9b72c', 0, .84, .02]].forEach(([c, x, y, z]) => k.ball(.095, c, [x, y, z], { gloss: .8 })); },
  sport(k) { k.foot(INK); k.box(.3, .1, .3, WOOD, [0, .16, 0]); k.turn([[0, 0], [.1, 0], [.09, .03], [.03, .06], [.03, .16], [.07, .2], [.17, .3], [.215, .44], [.225, .6], [.2, .6], [.19, .45], [.12, .32], [0, .27]], GOLD, [0, .21, 0], { gloss: 1.5 }); for (const s of [-1, 1]) k.ring(.1, .02, GOLD, [s * .235, .66, 0], { gloss: 1.4 }); k.ball(.13, ORANGE, [0, .87, 0]); k.ring(.131, .007, INK, [0, .87, 0]); k.ring(.131, .007, INK, [0, .87, 0], { rot: [0, PI / 2, 0] }); k.ring(.131, .007, INK, [0, .87, 0], { rot: [PI / 2, 0, 0] }); },
  shot() {},
  contact(k) { const R = '#c7261f'; k.cyl(.25, .27, .13, INK, [0, .065, 0]); k.cyl(.22, .22, .62, R, [0, .44, 0], { gloss: .8 }); k.cyl(.26, .24, .05, R, [0, .77, 0], { gloss: .8 }); k.add(new SphereGeometry(.24, 26, 10, 0, PI * 2, 0, PI / 2), R, [0, .79, 0], { scale: [1, .55, 1], gloss: .8 }); k.box(.22, .035, .03, INK, [0, .64, .215]); k.box(.24, .02, .06, R, [0, .672, .225]); k.box(.17, .15, .015, CREAM, [0, .47, .217], { glow: .3 }); k.ring(.224, .012, INK, [0, .3, 0], { rot: [PI / 2, 0, 0] }); },
};

// lotus petals lean outwards, which is easier to do by hand than with one Euler angle
PIECES.naari = (k) => {
  k.foot('#7b2032'); const q = new Quaternion(), e = new Euler();
  for (const [n, lean, y, len, c] of [[9, 1.0, .17, .3, '#a81b52'], [8, .58, .18, .34, '#d62f73'], [5, .22, .2, .33, '#f27aa6']]) for (let i = 0; i < n; i++) {
    const a = i / n * PI * 2 + n * .7; q.setFromAxisAngle(new Vector3(0, 1, 0), a).multiply(new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), lean)); e.setFromQuaternion(q);
    k.ball(1, c, [sin(a) * sin(lean) * len * .75, y + cos(lean) * len * .75, cos(a) * sin(lean) * len * .75], { rot: [e.x, e.y, e.z], scale: [.115, len * .72, .035], n: 12, m: 10, gloss: .4 });
  }
  k.ball(.07, GOLD, [0, .34, 0], { glow: .5, gloss: 1 });
};
// the toy plane: built pointing along +z, then the whole thing banks
PIECES.aeroplane = (k) => {
  k.foot('#2e2670'); k.cyl(.016, .016, .36, '#aab2b6', [0, .28, 0]);
  const p = kit(), flat = [PI / 2, 0, 0];
  p.turn([[0, -.42], [.03, -.41], [.065, -.22], [.09, .08], [.08, .27], [.045, .37], [0, .4]], CREAM, [0, 0, 0], { rot: flat, gloss: .7 });
  for (const s of [-1, 1]) { p.cut(wing(s * .5, .14, .12, .24), .016, ORANGE, [0, -.02, .16], { rot: flat, bevel: .006, gloss: .6 }); p.cut(wing(s * .2, .06, .07, .13), .012, ORANGE, [0, .02, -.26], { rot: flat, bevel: .004 }); p.cyl(.035, .03, .11, INK, [s * .22, -.05, .1], { rot: flat, n: 12 }); }
  p.cut(wing(.2, .1, .06, .16), .014, ORANGE, [0, .05, -.24], { rot: [PI / 2, -PI / 2, 0], bevel: .004 }); p.box(.1, .035, .05, '#223a66', [0, .06, .24], { gloss: 1.2 });
  k.put(p.done(), [-.28, .6, .22], [0, .58, 0]);
};

export const HEIGHT = { me: .95, oriel: 1.3, thousand: .72, bebinca: .7, voicetrace: 1, healthai: .95, chat: .88, libre: 1.14, watch: 1, aeroplane: .8, quint: 1.15, cubbie: .9, naari: .62, sasva: .88, infinity: 1, shiorra: .75, tatvyra: 1.12, yobo: .7, advizy: .95, tcs: .98, deepcytes: .7, digiveritaz: .95, sport: 1.02, shot: 1.8, contact: .93 };

// order: the ids in the order their transforms are passed in; the robot's head comes last so it can turn on its own
export function buildToys(ids) {
  const P = [], N = [], C = [], X = [], I = [], W = [], names = [...ids, 'head'];
  names.forEach((id, n) => {
    const k = kit();
    PIECES[id](k); const d = k.done(), at = P.length / 3;
    for (const [a, b] of [[P, d.P], [N, d.N], [C, d.C], [X, d.X]]) for (const x of b) a.push(x);
    for (const i of d.I) I.push(i + at); for (let i = 0; i < d.P.length / 3; i++) W.push(n);
  });
  const g = new BufferGeometry(), set = (k, a, s) => g.setAttribute(k, new BufferAttribute(new Float32Array(a), s));
  set('position', P, 3); set('normal', N, 3); set('aC', C, 3); set('aM', X, 2); set('aW', W, 1); g.setIndex(new BufferAttribute(new Uint32Array(I), 1)); return g;
}
