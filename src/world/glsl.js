// All shaders. Light is a handful of shared uniforms, so there are no shadow maps and no post-processing.

export const LIGHT = /* glsl */ `
uniform vec3 uL, uLC, uSun, uSunC, uSkyT, uSkyH, uAmb, uGnd;
uniform float uTime, uNight, uFlat;
uniform sampler2D uNoise;

vec3 sky(vec3 d) {
  float h = max(d.y, 0.);
  vec3 c = mix(uSkyH, uSkyT, 1. - exp(-h * 3.6));
  float s = max(dot(d, uSun), 0.);
  c += uSunC * (pow(s, 1400.) * 9. + pow(s, 60.) * .28 + pow(s, 7.) * .16);
  return c;
}
vec3 lit(vec3 a, vec3 n, vec3 v, float gloss, float spec) {
  float nl = max(dot(n, uL), 0.);
  vec3 c = a * (mix(uGnd, uAmb, n.y * .5 + .5) + uLC * nl);
  c += uLC * spec * pow(max(dot(n, normalize(uL + v)), 0.), gloss) * nl;
  c += uSkyH * pow(1. - max(dot(n, v), 0.), 4.) * spec;
  return c;
}
`;

/* A landing sends a ring through the board; the pointer presses squares down. */
export const RIPPLE = /* glsl */ `
uniform vec4 uHit[4];
uniform vec3 uPtr;
float ripple(vec2 c) {
  float y = 0.;
  for (int i = 0; i < 4; i++) {
    float d = distance(c, uHit[i].xy), t = uHit[i].z - d * .085;
    if (t > 0.) y -= uHit[i].w * exp(-t * 3.4) * exp(-d * .3) * sin(t * 13.);
  }
  float p = distance(c, uPtr.xy);
  return y - uPtr.z * .2 * exp(-p * p * .9);
}
`;

export const skyV = /* glsl */ `
uniform mat4 uInvP, uInvV;
varying vec3 vD;
void main() {
  vec4 v = uInvP * vec4(position.xy, 1., 1.);
  vD = mat3(uInvV) * (v.xyz / v.w);
  gl_Position = vec4(position.xy, 1., 1.);
}`;
export const skyF = LIGHT + /* glsl */ `
varying vec3 vD;
void main() {
  vec3 d = normalize(vD);
  vec3 c = sky(d);
  if (d.y > .0) {
    vec2 p = d.xz / (d.y + .16);
    float n = texture2D(uNoise, p * .055 + uTime * .0006).r * .65 + texture2D(uNoise, p * .15 - uTime * .0009).r * .35;
    float k = smoothstep(.5, .78, n) * smoothstep(.015, .2, d.y);
    float s = max(dot(d, uSun), 0.);
    vec3 cloud = mix(uSkyH * 1.12, uSkyT * .9, .32) + uSunC * (.1 + .7 * pow(s, 5.));
    c = mix(c, cloud, k * mix(.62, .2, uNight));
    vec2 q = floor(p * 110.);
    float st = fract(sin(dot(q, vec2(12.9898, 78.233))) * 43758.5453);
    c += vec3(.8, .9, 1.) * step(.9965, st) * uNight * (1. - k) * smoothstep(.05, .4, d.y) * .8;
  }
  gl_FragColor = vec4(c, 1.);
  #include <colorspace_fragment>
}`;

export const seaV = /* glsl */ `
varying vec3 vW;
void main() { vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`;
export const seaF = LIGHT + /* glsl */ `
uniform vec3 uDeep;
varying vec3 vW;
void main() {
  vec3 v = cameraPosition - vW; float dist = length(v); v /= dist;
  vec2 a = texture2D(uNoise, vW.xz * .043 + vec2(uTime * .011, uTime * .004)).rg - .5;
  vec2 b = texture2D(uNoise, vW.zx * .13 - vec2(uTime * .017, uTime * .008)).rg - .5;
  float calm = 1. / (1. + dist * .02);
  vec3 n = normalize(vec3((a + b * .7) * mix(.16, .62, calm), 1.).xzy);
  vec3 r = reflect(-v, n); r.y = abs(r.y);
  float f = .05 + .95 * pow(1. - max(dot(n, v), 0.), 4.);
  vec3 c = mix(uDeep, sky(r), clamp(f, 0., .92));
  float g = pow(max(dot(r, uSun), 0.), 130.);
  c += uSunC * g * 1.7;
  c = mix(c, uSkyH, smoothstep(90., 420., dist) * .9);
  c *= 1. - .45 * exp(-pow(max(max(abs(vW.x), abs(vW.z)) - 4.2, 0.), 2.) * .5);
  gl_FragColor = vec4(c, 1.);
  #include <colorspace_fragment>
}`;

/* 64 squares: painted hardwood, court lines, and a reflection of whichever screens are standing. */
export const boardV = RIPPLE + /* glsl */ `
attribute vec3 aCell; // x, z, parity
attribute float aId;
uniform float uHide[64], uMark[64];
varying vec3 vW, vN; varying vec2 vC; varying float vP, vY, vMk;
void main() {
  float y = ripple(aCell.xy); vMk = uMark[int(aId + .5)];
  vC = position.xz; vP = aCell.z; vN = normal; vY = y;
  vec3 p = position + vec3(aCell.x, y - uHide[int(aId + .5)] * 40., aCell.y);
  vW = p; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.);
}`;
export const boardF = LIGHT + /* glsl */ `
uniform vec3 uDark, uLight, uLine, uBall;
uniform vec3 uQC[2], uQX[2], uQY[2]; uniform float uQA[2];
uniform sampler2D uQ0, uQ1;
varying vec3 vW, vN; varying vec2 vC; varying float vP, vY, vMk;
float ln(float d) { float w = fwidth(d); return 1. - smoothstep(.018 - w, .018 + w, abs(d)); }
vec4 screen(int i, vec3 r, float rough) {
  vec3 C = i == 0 ? uQC[0] : uQC[1], X = i == 0 ? uQX[0] : uQX[1], Y = i == 0 ? uQY[0] : uQY[1];
  vec3 N = cross(X, Y); float dn = dot(r, N);
  if (dn > -.0001) return vec4(0.);
  float t = dot(C - vW, N) / dn; if (t < 0.) return vec4(0.);
  vec3 h = vW + r * t - C; vec2 u = vec2(dot(h, X) / dot(X, X), dot(h, Y) / dot(Y, Y));
  float bl = .02 + t * .05; float m = (1. - smoothstep(1. - bl, 1. + bl, abs(u.x))) * (1. - smoothstep(1. - bl, 1. + bl, abs(u.y)));
  vec2 uv = u * .5 + .5; float lod = 1.5 + t * 1.8 * rough;
  vec3 c = i == 0 ? texture2D(uQ0, uv, lod).rgb : texture2D(uQ1, uv, lod).rgb;
  return vec4(c, m * exp(-t * .35) * (i == 0 ? uQA[0] : uQA[1]));
}
void main() {
  vec3 v = normalize(cameraPosition - vW); vec3 n = normalize(vN);
  vec3 a = mix(uDark, uLight, vP);
  float top = step(.5, n.y); float gl = 0.;
  if (top > .5) {
    vec2 g = vW.xz, w = vP > .5 ? g.yx : g;
    float pl = floor(w.y * 7.), gr = texture2D(uNoise, vec2(w.x * .16 + pl * .37, w.y * 1.7)).g;
    float seam = smoothstep(.0, .035, abs(fract(w.y * 7.) - .5) * -1. + .5);
    a *= mix(1., (.86 + .3 * gr) * mix(.86, 1., seam), 1. - uFlat);
    float e = .5 - max(abs(vC.x), abs(vC.y));
    float L = max(ln(length(g) - 1.), ln(length(vec2(g.x, abs(g.y) - 4.)) - 3.1));
    L = max(L, ln(max(abs(g.x) - 1.02, 2.2 - abs(g.y))));
    a = mix(a, uLine, L * mix(.5, .14, uFlat));
    a *= mix(.55, 1., smoothstep(.0, .02, e + uFlat * .02));
    gl = .35 + .65 * gr;
  } else a *= .55;
  vec3 c = lit(a, n, v, 60., .16 * top);
  if (top > .5) {
    vec3 r = reflect(-v, normalize(n + vec3(gl - .6, 0., .6 - gl) * .03));
    float f = .07 + .75 * pow(1. - max(dot(n, v), 0.), 3.);
    c = mix(c, sky(r), f * .42 * (1. - uFlat));
    vec4 q = screen(0, r, gl); c = mix(c, q.rgb, q.a * min(f * 1.9, .72));
    q = screen(1, r, gl); c = mix(c, q.rgb, q.a * min(f * 1.9, .72));
  }
  vec2 o = vW.xz - uBall.xz; float ao = exp(-dot(o, o) * 7.) * smoothstep(1.3, 0., uBall.y);
  c *= 1. - .6 * ao * (1. - uFlat * .6);
  c = mix(c, a * mix(1., .5, uNight), uFlat);
  if (top > .5 && vMk > .01) { float r = length(vC), w = fwidth(r), k = .43 - .03 * sin(uTime * 3.2); float ring = 1. - smoothstep(.035 - w, .035 + w, abs(r - k)); c = mix(c, vec3(1., .42, .13) * (1. + uNight * .4), ring * min(vMk, 1.)); c += vec3(1., .5, .2) * .12 * smoothstep(.46, 0., r) * vMk; }
  c *= 1. + clamp(vY, -.25, .25) * 2.2 * top;
  gl_FragColor = vec4(c, 1.);
  #include <colorspace_fragment>
}`;

/* The tray the squares sit in, plus poles and other plain solids. */
export const solidV = /* glsl */ `
varying vec3 vW, vN;
void main() {
  mat4 m = modelMatrix;
  #ifdef USE_INSTANCING
  m = m * instanceMatrix;
  #endif
  vec4 w = m * vec4(position, 1.); vW = w.xyz; vN = normalize(mat3(m) * normal);
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
export const solidF = LIGHT + /* glsl */ `
uniform vec3 uC; uniform float uFog;
varying vec3 vW, vN;
void main() {
  vec3 v = cameraPosition - vW; float d = length(v); v /= d;
  vec3 c = mix(lit(uC, normalize(vN), v, 40., .25), uC * mix(1., .5, uNight), uFlat);
  c = mix(c, uSkyH, uFog);
  gl_FragColor = vec4(c, 1.);
  #include <colorspace_fragment>
}`;

/* Project screens. Front is the picture, back is painted like the square it came from. */
export const panelV = RIPPLE + /* glsl */ `
uniform vec2 uCell; uniform float uDown;
varying vec3 vW, vN; varying vec2 vU; varying float vF;
void main() {
  vF = normal.z; vU = position.xy + .5;
  vec4 w = modelMatrix * vec4(position, 1.); w.y += ripple(uCell) * uDown;
  vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
export const panelF = LIGHT + /* glsl */ `
uniform sampler2D uMap, uMapB; uniform float uMix, uHas, uUp, uGlow; uniform vec4 uCrop; uniform vec3 uBack, uBlank;
varying vec3 vW, vN; varying vec2 vU; varying float vF;
void main() {
  vec3 v = normalize(cameraPosition - vW), n = normalize(vN); vec3 c;
  if (vF > .5) {
    vec2 u = uCrop.xy + vU * uCrop.zw;
    vec3 t = texture2D(uMap, u).rgb; if (uMix > .001) t = mix(t, texture2D(uMapB, u).rgb, uMix);
    t = mix(uBlank, t, uHas);
    vec3 r = reflect(-v, n); float f = pow(1. - max(dot(n, v), 0.), 4.);
    vec3 l = mix(lit(t, n, v, 60., .1), t * mix(1., .8, uNight), uFlat);
    c = mix(l, t * uGlow, uUp) + sky(r) * f * .25 * (1. - uFlat);
  } else if (vF < -.5) c = lit(uBack, n, v, 60., .16);
  else c = lit(vec3(.86, .8, .6), n, v, 40., .1);
  gl_FragColor = vec4(c, 1.);
  #include <colorspace_fragment>
}`;

/* One body that is a basketball in the air and a knight on the ground. */
export const BODY = /* glsl */ `
attribute float aPart;
uniform float uMorph; uniform vec3 uSquash;
const vec3 BC = vec3(0., .4, 0.); const float BR = .37;
vec3 body(vec3 p, out vec3 dir) {
  dir = normalize(p - BC + vec3(0., 0., p.z * .6));
  vec3 q = mix(p, BC + dir * BR, uMorph);
  return q * uSquash;
}
`;
export const bodyV = BODY + /* glsl */ `
varying vec3 vW, vN, vL, vDir; varying float vPart;
void main() {
  vec3 d; vec3 p = body(position, d);
  vL = position; vDir = d; vPart = aPart;
  vec4 w = modelMatrix * vec4(p, 1.); vW = w.xyz;
  vN = mat3(modelMatrix) * (mix(normal, d, uMorph) / uSquash);
  gl_Position = projectionMatrix * viewMatrix * w;
}`;
export const bodyF = LIGHT + /* glsl */ `
uniform float uMorph, uFlatB; uniform mat3 uSpin; uniform vec3 uOrange, uInk;
varying vec3 vW, vN, vL, vDir; varying float vPart;
float peb(vec3 p, vec3 n, float s) {
  vec3 w = pow(abs(n), vec3(4.)); w /= w.x + w.y + w.z;
  return texture2D(uNoise, p.zy * s).b * w.x + texture2D(uNoise, p.xz * s).b * w.y + texture2D(uNoise, p.xy * s).b * w.z;
}
float band(float d, float w) { float f = fwidth(d); return 1. - smoothstep(w - f, w + f, d); }
void main() {
  vec3 v = normalize(cameraPosition - vW), n = normalize(vN);
  float ball = step(.5, uMorph);
  vec3 q = uSpin * normalize(vDir);
  float ds = min(min(abs(q.x), abs(q.y)), abs(abs(q.z) - (.44 + .42 * q.x * q.x)));
  float sb = band(ds, .021);
  float dk = abs(vL.z) * .9 + step(.5, vPart);
  dk = min(dk, abs(length(vL.xy - vec2(.105, .625)) - .125) + step(.5, vPart) * 9.);
  dk = min(dk, abs(length(vL.xy - vec2(.56, .20)) - .66) + step(.5, vPart) * 9.);
  float sk = band(dk, .0065);
  float ring = vPart * (step(.079, vL.y) * step(vL.y, .108) + step(.19, vL.y));
  float eye = (1. - vPart) * band(length(vL.xy - vec2(.187, .738)), .017);
  float nos = (1. - vPart) * band(length((vL.xy - vec2(.345, .555)) * vec2(.8, 1.3)), .0095);
  float ink = mix(max(max(sk, ring), max(eye, nos)), sb, ball);
  float h = mix(peb(vL, n, 3.6), peb(q, q, 1.35), ball) * (1. - ink);
  float fade = 1. - smoothstep(.02, .09, fwidth(vL.x) + fwidth(vL.y));
  h = (h - ink * .6) * fade;
  vec3 dx = dFdx(vW), dy = dFdy(vW), r1 = cross(dy, n), r2 = cross(n, dx); float det = dot(dx, r1);
  vec3 g = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2);
  vec3 nb = normalize(abs(det) * n - .0085 * g);
  vec3 a = mix(uOrange * (.88 + .16 * h), uInk, ink);
  vec3 c = lit(a, nb, v, mix(26., 90., eye * (1. - ball)), mix(.2, .5, eye * (1. - ball)));
  c *= mix(.55, 1., smoothstep(-.05, .45, vW.y)) * (1. + uNight * .55);
  c = mix(c, a, uFlatB);
  gl_FragColor = vec4(c, 1.);
  #include <colorspace_fragment>
}`;

/* Shadows are the shape itself pressed flat along the light. */
const PRESS = /* glsl */ `
uniform vec3 uS; varying float vA;
vec4 press(vec3 w) { vA = 1. - smoothstep(.4, 3.4, w.y) * .75; return projectionMatrix * viewMatrix * vec4(w.x - uS.x / uS.y * w.y, .006, w.z - uS.z / uS.y * w.y, 1.); }
`;
export const bodyShadowV = BODY + PRESS + /* glsl */ `void main() { vec3 d; gl_Position = press((modelMatrix * vec4(body(position, d), 1.)).xyz); }`;
export const boxShadowV = PRESS + /* glsl */ `void main() { gl_Position = press((modelMatrix * vec4(position, 1.)).xyz); }`;
export const shadowF = /* glsl */ `uniform float uShade; varying float vA; void main() { gl_FragColor = vec4(0., .035, .025, uShade * vA); }`;

/* Mumbai across the water. Drawn twice: once upright, once upside down as a reflection. */
export const cityV = /* glsl */ `
attribute vec4 aB; // seed, w, h, d
uniform float uMirror;
varying vec3 vP, vN, vW; varying float vS, vWave;
void main() {
  vec3 p = position; vP = (p + vec3(.5, 0., .5)) * vec3(aB.y, aB.z, aB.w); vN = normal; vS = aB.x;
  vec4 w = modelMatrix * instanceMatrix * vec4(p, 1.);
  if (uMirror > .5) w.y = -3.4 - w.y;
  vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w;
}`;
export const cityF = LIGHT + /* glsl */ `
uniform float uMirror;
varying vec3 vP, vN, vW; varying float vS;
float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
void main() {
  float d = distance(cameraPosition, vW);
  vec3 c = lit(mix(vec3(.36, .33, .34), vec3(.5, .42, .36), fract(vS * 7.3)) * .5, normalize(vN), normalize(cameraPosition - vW), 20., .05);
  vec2 g = vec2(abs(vN.x) > .5 ? vP.z : vP.x, vP.y) * vec2(1.5, 1.25); vec2 id = floor(g), f = fract(g);
  float win = step(.22, f.x) * step(f.x, .78) * step(.25, f.y) * step(f.y, .72) * step(abs(vN.y), .5);
  float on = step(1. - uNight * .3, hash(id + floor(vS * 91.))) * (.45 + .55 * hash(id * 3.1 + vS));
  float soft = 1. - smoothstep(.25, .9, fwidth(g.y));
  vec3 lamp = mix(vec3(1., .66, .3), vec3(.8, .92, 1.), step(.78, hash(id * 1.7 + vS)));
  c *= 1. - .3 * mix(.3, win, soft) * (1. - uNight);
  c += lamp * mix(uNight * .16, win * on, soft) * 1.15 * smoothstep(.0, .3, uNight + win * on * .1);
  c = mix(c, uSkyH, smoothstep(40., 230., d) * mix(.8, .55, uNight));
  float al = 1.;
  if (uMirror > .5) { al = .42 * exp(-(-1.7 - vW.y) * .06) * (.6 + .4 * texture2D(uNoise, vec2(vW.x * .02 + vW.z * .02, vW.y * .16 + uTime * .02)).r); }
  gl_FragColor = vec4(c, al);
  #include <colorspace_fragment>
}`;

export const netV = /* glsl */ `
uniform float uSwish; uniform vec4 uPass; varying vec2 vU;
void main() {
  vU = uv; vec3 p = position; float k = 1. - uv.y;
  float b = exp(-pow((k - uPass.x) * 4., 2.)) * uPass.y;
  p.xz *= 1. + b * .55 - k * .12; p.x += sin(uSwish * 9. + k * 3.) * k * .1 * uPass.z; p.y += k * uPass.z * .12 * sin(uSwish * 14.);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.);
}`;
export const netF = /* glsl */ `varying vec2 vU; uniform float uA;
void main() {
  vec2 g = vec2(vU.x * 12., vU.y * 5.); float a = abs(fract(g.x + g.y * .5) - .5), b = abs(fract(g.x - g.y * .5) - .5);
  float l = min(a, b), w = .055 + fwidth(g.x); float k = 1. - smoothstep(w * .6, w, l); if (k < .05) discard;
  gl_FragColor = vec4(vec3(.98, .95, .86), k * uA);
}`;

export const wayV = /* glsl */ `attribute float aT; varying float vT; void main() { vT = aT; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
export const wayF = /* glsl */ `uniform float uT, uA; varying float vT; void main() { if (vT > uT) discard; gl_FragColor = vec4(1., .97, .88, uA); }`;

/* The pieces. One mesh; each vertex knows which piece it belongs to. */
const TOY = (n) => /* glsl */ `
attribute vec3 aC; attribute vec2 aM; attribute float aW;
uniform vec4 uT[${n}]; uniform float uY[${n}];
vec3 turnY(vec3 p, float a) { float s = sin(a), c = cos(a); return vec3(c * p.x + s * p.z, p.y, c * p.z - s * p.x); }
vec3 toy(int i) { vec4 t = uT[i]; if (t.w < .02) return vec3(0., -90., 0.); vec3 w = turnY(position, uY[i]) * t.w + t.xyz; w.y += ripple(t.xz) * exp(-max(t.y, 0.) * 5.); return w; }
`;
export const toyV = (n) => RIPPLE + TOY(n) + /* glsl */ `
varying vec3 vW, vN, vC; varying vec2 vM; varying float vH;
void main() { int i = int(aW + .5); vW = toy(i); vN = turnY(normal, uY[i]); vC = aC; vM = aM; vH = position.y; gl_Position = projectionMatrix * viewMatrix * vec4(vW, 1.); }`;
export const toyF = LIGHT + /* glsl */ `
varying vec3 vW, vN, vC; varying vec2 vM; varying float vH;
void main() {
  vec3 v = normalize(cameraPosition - vW), n = normalize(vN);
  float g = min(vM.x, 1.);
  vec3 c = lit(vC, n, v, mix(10., 120., g), .1 + vM.x * .5);
  vec3 r = reflect(-v, n); float f = .03 + .6 * pow(1. - max(dot(n, v), 0.), 4.);
  c = mix(c, sky(r), f * g * .8);
  c *= mix(.6, 1., smoothstep(-.02, .3, vH));
  c += vC * uNight * .32 + vC * vM.y * (.15 + uNight * 1.5);
  gl_FragColor = vec4(c, 1.);
  #include <colorspace_fragment>
}`;
export const toyShadowV = (n) => RIPPLE + PRESS + TOY(n) + /* glsl */ `void main() { gl_Position = press(toy(int(aW + .5))); }`;
