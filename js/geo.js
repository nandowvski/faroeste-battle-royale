// Construtor de geometria low poly com cor por vértice. Tudo no jogo usa um único material,
// então cada cidade, trecho de deserto ou personagem sai em uma chamada de desenho.
import * as THREE from '../vendor/three.module.min.js';
const cache = new Map(), tmp = new THREE.Color();
export function lin(hex) { let c = cache.get(hex); if (!c) { tmp.setHex(hex); c = [tmp.r, tmp.g, tmp.b]; cache.set(hex, c); } return c; }
const V = new THREE.Vector3();
export class G {
  constructor(rand = Math.random) { this.p = []; this.n = []; this.c = []; this.si = null; this.sw = null; this.m = new THREE.Matrix4(); this.stack = []; this.rand = rand; this.bone = 0; this.jit = .06; this.kind = 0; this.q = []; this.e = []; }
  skin() { this.si = []; this.sw = []; return this; }
  push(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) { this.stack.push(this.m.clone()); this.m.multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')).setPosition(x, y, z)); return this; }
  pop() { this.m = this.stack.pop(); return this; }
  tri(a, b, c, col, k = 1, wa, wb, wc, uv) {
    const e = this.m.elements, q = [];
    for (const v of [a, b, c]) q.push(e[0] * v[0] + e[4] * v[1] + e[8] * v[2] + e[12], e[1] * v[0] + e[5] * v[1] + e[9] * v[2] + e[13], e[2] * v[0] + e[6] * v[1] + e[10] * v[2] + e[14]);
    const ux = q[3] - q[0], uy = q[4] - q[1], uz = q[5] - q[2], vx = q[6] - q[0], vy = q[7] - q[1], vz = q[8] - q[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz);
    if (l < 1e-9) return; nx /= l; ny /= l; nz /= l;
    const L = lin(col);
    for (let i = 0; i < 9; i++) this.p.push(q[i]);
    for (let i = 0; i < 3; i++) { this.n.push(nx, ny, nz); this.c.push(L[0] * k, L[1] * k, L[2] * k); }
    if (uv) for (const w of uv) { this.q.push(w[0], w[1]); this.e.push(w[2], w[3], this.kind, w[4]); } else { this.q.push(0, 0, 0, 0, 0, 0); this.e.push(0, 0, this.kind, 0, 0, 0, this.kind, 0, 0, 0, this.kind, 0); }
    if (this.si) for (const w of [wa, wb, wc]) {
      const W = w || [[this.bone, 1]];
      this.si.push(W[0][0], W[1] ? W[1][0] : 0, 0, 0); this.sw.push(W[0][1], W[1] ? W[1][1] : 0, 0, 0);
    }
  }
  j() { return 1 + (this.rand() - .5) * 2 * this.jit; }
  quad(a, b, c, d, col, k = this.j(), w) { // guarda a direção do veio (lado maior) e a distância até a quina
    const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 2, M = Math.hypot(c[0] - b[0], c[1] - b[1], c[2] - b[2]) / 2, h = Math.abs(Math.sin(a[0] * 12.9 + a[1] * 78.2 + a[2] * 37.7 + L * 5) * 437.5) % 1, f = L >= M;
    const V = (x, y) => f ? [x * L, y * M, x, y, h] : [y * M, x * L, y, x, h], A = V(-1, -1), B = V(1, -1), C = V(1, 1), D = V(-1, 1);
    this.tri(a, b, c, col, k, w, w, w, [A, B, C]); this.tri(a, c, d, col, k, w, w, w, [A, C, D]);
  }
  // caixa; skip: letras das faces omitidas (x X y Y z Z)
  box(x, y, z, sx, sy, sz, col, skip = '') {
    const a = x - sx / 2, A = x + sx / 2, b = y - sy / 2, B = y + sy / 2, c = z - sz / 2, C = z + sz / 2, k = this.j();
    if (!skip.includes('X')) this.quad([A, b, C], [A, b, c], [A, B, c], [A, B, C], col, k);
    if (!skip.includes('x')) this.quad([a, b, c], [a, b, C], [a, B, C], [a, B, c], col, k);
    if (!skip.includes('Y')) this.quad([a, B, C], [A, B, C], [A, B, c], [a, B, c], col, k * 1.04);
    if (!skip.includes('y')) this.quad([a, b, c], [A, b, c], [A, b, C], [a, b, C], col, k);
    if (!skip.includes('Z')) this.quad([a, b, C], [A, b, C], [A, B, C], [a, B, C], col, k);
    if (!skip.includes('z')) this.quad([A, b, c], [a, b, c], [a, B, c], [A, B, c], col, k);
    return this;
  }
  // anéis ao longo de um caminho no plano YZ
  loft(rings, seg = 7, cap = true, two = false) {
    const pts = rings.map((r, i) => {
      const a = rings[Math.max(0, i - 1)].p, b = rings[Math.min(rings.length - 1, i + 1)].p;
      let ty = b[1] - a[1], tz = b[2] - a[2]; const l = Math.hypot(ty, tz) || 1; ty /= l; tz /= l;
      const out = [];
      for (let s = 0; s < seg; s++) { const t = (s + .5) / seg * Math.PI * 2, X = Math.cos(t) * r.rx, N = Math.sin(t) * (r.ry ?? r.rx); out.push([r.p[0] + X, r.p[1] - tz * N, r.p[2] + ty * N]); }
      return out;
    });
    for (let i = 0; i < rings.length - 1; i++) {
      const R = rings[i], S = rings[i + 1], mid = [(R.p[0] + S.p[0]) / 2, (R.p[1] + S.p[1]) / 2, (R.p[2] + S.p[2]) / 2];
      for (let s = 0; s < seg; s++) {
        const t = (s + 1) % seg, a = pts[i][s], b = pts[i][t], c = pts[i + 1][t], d = pts[i + 1][s], k = this.j();
        const col = typeof R.col === 'function' ? R.col((s + 1) / seg * Math.PI * 2, i, s) : R.col; if (col === null) continue;
        if (two) { const o = mid.map((v, q) => 2 * (a[q] + b[q] + c[q]) / 3 - v); this.out(a, b, c, o, col, k * .7, R.w, R.w, S.w); this.out(a, c, d, o, col, k * .7, R.w, S.w, S.w); }
        this.out(a, b, c, mid, col, k, R.w, R.w, S.w); this.out(a, c, d, mid, col, k, R.w, S.w, S.w);
      }
    }
    if (cap) for (const [i, o] of [[0, 1], [rings.length - 1, rings.length - 2]]) {
      const R = rings[i], C0 = rings[Math.min(i, rings.length - 2)].col, C = typeof C0 === 'function' ? C0(0, i, 0) ?? 0x333333 : C0;
      for (let s = 1; s < seg - 1; s++) this.out(pts[i][0], pts[i][s], pts[i][s + 1], rings[o].p, C, 1, R.w, R.w, R.w);
    }
    return this;
  }
  out(a, b, c, from, col, k, wa, wb, wc) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const d = (uy * vz - uz * vy) * ((a[0] + b[0] + c[0]) / 3 - from[0]) + (uz * vx - ux * vz) * ((a[1] + b[1] + c[1]) / 3 - from[1]) + (ux * vy - uy * vx) * ((a[2] + b[2] + c[2]) / 3 - from[2]);
    d >= 0 ? this.tri(a, b, c, col, k, wa, wb, wc) : this.tri(a, c, b, col, k, wa, wc, wb);
  }
  cyl(x, y, z, r0, r1, h, col, seg = 7, cap = true) { return this.loft([{ p: [x, y, z], rx: r0, col }, { p: [x, y + h, z], rx: r1, col }], seg, cap); }
  // cilindro deitado no eixo Z
  rod(x, y, z0, z1, r, col, seg = 7) { return this.loft([{ p: [x, y, z0], rx: r, col }, { p: [x, y, z1], rx: r, col }], seg); }
  rock(x, y, z, sx, sy, sz, col, seg = 7) {
    const R = this.rand, rings = [], n = 4, kd = this.kind; this.kind = .5;
    for (let i = 0; i <= n; i++) { const t = i / n, w = Math.sin(Math.PI * (.22 + t * .7)); rings.push({ p: [x + (R() - .5) * sx * .2, y + t * sy, z + (R() - .5) * sz * .2], rx: sx * w * (.85 + R() * .3), ry: sz * w * (.85 + R() * .3), col }); }
    this.loft(rings, seg); this.kind = kd; return this;
  }
  build() {
    const g = new THREE.BufferGeometry(), f = (a, n) => new THREE.BufferAttribute(new Float32Array(a), n), n = this.p.length / 3, N = new Int8Array(n * 4), C = new Uint16Array(n * 4), E = new Int8Array(n * 4), Q = new Int16Array(n * 2);
    for (let i = 0; i < n; i++) { for (let q = 0; q < 3; q++) { N[i * 4 + q] = this.n[i * 3 + q] * 127; C[i * 4 + q] = Math.min(1, this.c[i * 3 + q]) * 65535; } for (let q = 0; q < 4; q++) E[i * 4 + q] = this.e[i * 4 + q] * 127; Q[i * 2] = this.q[i * 2] * 100; Q[i * 2 + 1] = this.q[i * 2 + 1] * 100; }
    g.setAttribute('position', f(this.p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(N, 4, true)); g.setAttribute('color', new THREE.BufferAttribute(C, 4, true)); g.setAttribute('aE', new THREE.BufferAttribute(E, 4, true)); g.setAttribute('aQ', new THREE.BufferAttribute(Q, 2));
    if (this.si) { g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(this.si), 4)); g.setAttribute('skinWeight', f(this.sw, 4)); }
    g.computeBoundingSphere(); this.p = this.n = this.c = this.q = this.e = null; return g;
  }
}
// ---------- pintura: uma textura de detalhe gerada na hora (veio, pincelada, areia, rocha) ----------
const vn = (P, seed) => { const T = new Float32Array(P * P); let s = seed; for (let i = 0; i < T.length; i++) { s = Math.imul(s ^ s >>> 15, 2246822519) + 0x6D2B79F5 | 0; T[i] = ((s ^ s >>> 13) >>> 0) / 4294967296; } return (x, y, px, py) => { const X = Math.floor(x), Y = Math.floor(y), u = x - X, v = y - Y, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), g = (i, j) => T[((j % py + py) % py) % P * P + ((i % px + px) % px) % P]; return (g(X, Y) * (1 - a) + g(X + 1, Y) * a) * (1 - b) + (g(X, Y + 1) * (1 - a) + g(X + 1, Y + 1) * a) * b; }; };
export const DET = { value: null }, SPLAT = { value: null }, LAMPS = { value: Array.from({ length: 6 }, () => new THREE.Vector4(0, -999, 0, 0)) }, RAIN = { value: new THREE.Vector4(0, 0, 99999, 0) };
export function detail(size = 512, aniso = 8) {
  const D = new Uint8Array(size * size * 4), a = vn(128, 7), b = vn(128, 99), c = vn(128, 31), F = (f, x, y, px, py, o) => { let s = 0, w = .5, t = 0; for (let i = 0; i < o; i++) { s += w * f(x * px, y * py, px, py); t += w; w *= .55; px *= 2; py *= 2; } return s / t; };
  for (let j = 0; j < size; j++) for (let i = 0; i < size; i++) {
    const x = i / size, y = j / size, o = (j * size + i) * 4, wob = (F(a, x, y, 2, 4, 2) - .5) * .06;
    let w = F(b, x, y + wob, 2, 28, 3); w = .5 + (w - .5) * 1.5; const cr = F(c, x, y + wob, 3, 64, 1); if (cr > .86) w -= (cr - .86) * 3.2; const kn = Math.hypot((x - .31) * 3.2, (y - .62) * 14), k2 = Math.hypot((x - .79) * 3.4, (y - .2) * 15); for (const q of [kn, k2]) if (q < 1) w = w * q + (.24 + .2 * Math.sin(q * 16)) * (1 - q);
    let p = F(a, x + y * 0, y, 5, 5, 4); p = .5 + (p - .5) * 1.7;
    let s = F(c, x + y * 0, y, 6, 22, 3) * .6 + F(b, x, y, 48, 48, 2) * .4; s = .5 + (s - .5) * 1.7; const g = F(a, x, y, 90, 90, 1); if (g > .9) s -= (g - .9) * 3.5;
    let r = F(b, x, y + (F(a, x, y, 3, 3, 2) - .5) * .1, 3, 14, 4); r = .5 + (r - .5) * 1.9;
    D[o] = Math.max(0, Math.min(1, w)) * 255; D[o + 1] = Math.max(0, Math.min(1, p)) * 255; D[o + 2] = Math.max(0, Math.min(1, s)) * 255; D[o + 3] = Math.max(0, Math.min(1, r)) * 255;
  }
  const t = new THREE.DataTexture(D, size, size, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; t.needsUpdate = true; DET.value?.dispose(); DET.value = t; return t;
}
export const QL = { lamps: 6 };
function paint(m, terrain) {
  m.onBeforeCompile = s => {
    s.uniforms.det = DET; s.uniforms.splat = SPLAT; s.uniforms.lamps = LAMPS;
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${terrain ? '' : 'attribute vec4 aE; attribute vec2 aQ; varying vec4 vE; varying vec2 vQ;'} varying vec3 vWP; varying vec3 vWN;`).replace('#include <begin_vertex>', `#include <begin_vertex>\n ${terrain ? '' : 'vE=aE; vQ=aQ*.01;'} vWP=(modelMatrix*${terrain ? '' : '\n#ifdef USE_INSTANCING\ninstanceMatrix*\n#endif\n'}vec4(position,1.)).xyz; vWN=normal;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform sampler2D det; uniform sampler2D splat; uniform vec4 lamps[6]; ${terrain ? '' : 'varying vec4 vE; varying vec2 vQ;'} varying vec3 vWP; varying vec3 vWN;`)
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + (terrain ? `
        vec4 sp=texture2D(splat, vWP.xz/4000.+.5);
        float nz=texture2D(det, vWP.xz*.013).g, n2=texture2D(det, vWP.xz*.11).g, sd=texture2D(det, vWP.xz*vec2(.19,.23)).b;
        float steep=smoothstep(.93,.8,normalize(vWN).y);
        float road=smoothstep(.32,.62,sp.r+(n2-.5)*.32);
        vec3 c=diffuseColor.rgb;
        c=mix(c, c*vec3(.80,.72,.64), smoothstep(.52,.74,nz)*.55*(1.-road)); c=mix(c, c*vec3(1.13,1.12,1.06), smoothstep(.5,.28,nz)*.5);
        c=mix(c, vec3(.70,.42,.20), road*.74); float rt=texture2D(det, vWP.xz*vec2(.028,.05)+.3).b; c*=1.-smoothstep(.55,.8,rt)*.26*(.4+.6*road);
        c*=mix(1., .80+.42*sd, .8); c*=.93+.16*n2;
        c=mix(c, diffuseColor.rgb*(.62+.8*texture2D(det, vec2((vWP.x+vWP.z)*.02, vWP.y*.09)).a), steep);
        c*=1.-.5*sp.b*(.8+.4*n2);
        diffuseColor.rgb=c;` : `
        if(vE.z>.75){ float g=texture2D(det, vQ*vec2(.32,.62)+vE.w*vec2(7.3,3.9)).r, g2=texture2D(det, vWP.xy*.09+vWP.zy*.07).g; diffuseColor.rgb*=(.58+.84*g)*(.86+.28*g2);
          vec2 as=abs(vE.xy), dd=vec2(as.x<.5?9.:abs(vQ.x)*(1./max(as.x,.5)-1.), as.y<.5?9.:abs(vQ.y)*(1./max(as.y,.5)-1.)); float e=min(dd.x,dd.y), w=fwidth(vQ.x)+fwidth(vQ.y); float k=smoothstep(.03,.008,e)*clamp(.05/(w+.001)-.6,0.,1.); diffuseColor.rgb*=1.+k*.42; }
        else if(vE.z>.25){ vec3 an=abs(normalize(vWN)); float r=texture2D(det, vec2((vWP.x+vWP.z)*.017, vWP.y*.052)).a, b=texture2D(det, vWP.xz*.03+vWP.y*.02).g, f=texture2D(det, vec2((vWP.x-vWP.z)*.09, vWP.y*.21)).a; diffuseColor.rgb*=mix(.55+.9*r, 1., an.y*an.y)*(.82+.36*b)*(.84+.32*f); }
        else { diffuseColor.rgb*=.88+.24*texture2D(det, vWP.xy*.21+vWP.zz*.17).g; }`))
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        { vec3 wn=normalize(vWN), L=vec3(0.); for(int i=0;i<LN;i++){ vec3 d=lamps[i].xyz-vWP; float q=max(0.,1.-dot(d,d)/(lamps[i].w*lamps[i].w+.001)); L+=q*q*(.45+.55*max(dot(wn,normalize(d)),0.)); } reflectedLight.indirectDiffuse+=L*vec3(1.,.62,.27)*.72*diffuseColor.rgb; }`.replace('LN', QL.lamps));
  }; m.customProgramCacheKey = () => (terrain ? 't' : 'p') + QL.lamps; return m;
}
export const MAT = paint(new THREE.MeshLambertMaterial({ vertexColors: true }), false);
export const TMAT = paint(new THREE.MeshLambertMaterial({ vertexColors: true }), true);
export { THREE };
