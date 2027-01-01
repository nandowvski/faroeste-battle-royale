// Construtor de geometria low poly com cor por vértice. Tudo no jogo usa um único material,
// então cada cidade, trecho de deserto ou personagem sai em uma chamada de desenho.
import * as THREE from '../vendor/three.module.min.js';
const cache = new Map(), tmp = new THREE.Color();
export function lin(hex) { let c = cache.get(hex); if (!c) { tmp.setHex(hex); c = [tmp.r, tmp.g, tmp.b]; cache.set(hex, c); } return c; }
const V = new THREE.Vector3();
// cor -> superfície: ferro, telha, palha e saco ganham a própria textura sem mudar quem constrói
const SUP = new Map([[0x4c4a4e, 7 / 16], [0x84695a, 1 / 16], [0x7a4a38, 1 / 16], [0xd9a645, 4 / 16], [0xe3b659, 4 / 16], [0xcbb084, 6 / 16], [0xd6bd92, 6 / 16]]);
export class G {
  constructor(rand = Math.random) { this.p = []; this.n = []; this.c = []; this.si = null; this.sw = null; this.m = new THREE.Matrix4(); this.stack = []; this.rand = rand; this.bone = 0; this.jit = .06; this.kind = 0; this.suave = 0; this.q = []; this.e = []; }
  skin() { this.si = []; this.sw = []; return this; }
  push(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) { this.stack.push(this.m.clone()); this.m.multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')).setPosition(x, y, z)); return this; }
  pop() { this.m = this.stack.pop(); return this; }
  tri(a, b, c, col, k = 1, wa, wb, wc, uv, nv) {
    const e = this.m.elements, q = [];
    for (const v of [a, b, c]) q.push(e[0] * v[0] + e[4] * v[1] + e[8] * v[2] + e[12], e[1] * v[0] + e[5] * v[1] + e[9] * v[2] + e[13], e[2] * v[0] + e[6] * v[1] + e[10] * v[2] + e[14]);
    const ux = q[3] - q[0], uy = q[4] - q[1], uz = q[5] - q[2], vx = q[6] - q[0], vy = q[7] - q[1], vz = q[8] - q[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz);
    if (l < 1e-9) return; nx /= l; ny /= l; nz /= l;
    const L = lin(col), kd = SUP.get(col) ?? this.kind, S = nv && this.suave;
    for (let i = 0; i < 9; i++) this.p.push(q[i]);
    for (let i = 0; i < 3; i++) { if (S) { const v = nv[i]; let x = e[0] * v[0] + e[4] * v[1] + e[8] * v[2], y = e[1] * v[0] + e[5] * v[1] + e[9] * v[2], z = e[2] * v[0] + e[6] * v[1] + e[10] * v[2]; const q = S / (Math.hypot(x, y, z) || 1); x = nx * (1 - S) + x * q; y = ny * (1 - S) + y * q; z = nz * (1 - S) + z * q; const h = Math.hypot(x, y, z) || 1; this.n.push(x / h, y / h, z / h); } else this.n.push(nx, ny, nz); this.c.push(L[0] * k, L[1] * k, L[2] * k); }
    if (uv) for (const w of uv) { this.q.push(w[0], w[1]); this.e.push(w[2], w[3], kd, w[4]); } else { this.q.push(0, 0, 0, 0, 0, 0); this.e.push(0, 0, kd, 0, 0, 0, kd, 0, 0, 0, kd, 0); }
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
        if (this.suave) { const nr = (p, o) => [p[0] - o.p[0], p[1] - o.p[1], p[2] - o.p[2]], na = nr(a, R), nb = nr(b, R), nc = nr(c, S), nd = nr(d, S), U = this.kind === K.cacto ? [[s, i], [s + 1, i], [s + 1, i + 1], [s, i + 1]].map(([x, y]) => [x / seg * (rings.vez || 1), rings.slice(0, y + 1).reduce((m, o, q) => q ? m + Math.hypot(o.p[1] - rings[q - 1].p[1], o.p[2] - rings[q - 1].p[2]) : 0, 0) * .9, 0, 0, .5]) : null;
          this.out(a, b, c, mid, col, k, R.w, R.w, S.w, U && [U[0], U[1], U[2]], [na, nb, nc]); this.out(a, c, d, mid, col, k, R.w, S.w, S.w, U && [U[0], U[2], U[3]], [na, nc, nd]); continue; }
        this.out(a, b, c, mid, col, k, R.w, R.w, S.w); this.out(a, c, d, mid, col, k, R.w, S.w, S.w);
      }
    }
    if (cap) for (const [i, o] of [[0, 1], [rings.length - 1, rings.length - 2]]) {
      const R = rings[i], C0 = rings[Math.min(i, rings.length - 2)].col, C = typeof C0 === 'function' ? C0(0, i, 0) ?? 0x333333 : C0;
      for (let s = 1; s < seg - 1; s++) this.out(pts[i][0], pts[i][s], pts[i][s + 1], rings[o].p, C, 1, R.w, R.w, R.w);
    }
    return this;
  }
  out(a, b, c, from, col, k, wa, wb, wc, uv, nv) {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const d = (uy * vz - uz * vy) * ((a[0] + b[0] + c[0]) / 3 - from[0]) + (uz * vx - ux * vz) * ((a[1] + b[1] + c[1]) / 3 - from[1]) + (ux * vy - uy * vx) * ((a[2] + b[2] + c[2]) / 3 - from[2]);
    d >= 0 ? this.tri(a, b, c, col, k, wa, wb, wc, uv, nv) : this.tri(a, c, b, col, k, wa, wc, wb, uv && [uv[0], uv[2], uv[1]], nv && [nv[0], nv[2], nv[1]]);
  }
  cyl(x, y, z, r0, r1, h, col, seg = 7, cap = true) { return this.loft([{ p: [x, y, z], rx: r0, col }, { p: [x, y + h, z], rx: r1, col }], seg, cap); }
  // cilindro deitado no eixo Z
  rod(x, y, z0, z1, r, col, seg = 7) { return this.loft([{ p: [x, y, z0], rx: r, col }, { p: [x, y, z1], rx: r, col }], seg); }
  rock(x, y, z, sx, sy, sz, col, seg = 7) {
    if (seg > 6 && sx > .3) return this.rocha(x, y, z, sx, sy, sz, col, sx > 1.6 ? 13 : 9);
    const R = this.rand, rings = [], n = 4, kd = this.kind; this.kind = .5;
    for (let i = 0; i <= n; i++) { const t = i / n, w = Math.sin(Math.PI * (.22 + t * .7)); rings.push({ p: [x + (R() - .5) * sx * .2, y + t * sy, z + (R() - .5) * sz * .2], rx: sx * w * (.85 + R() * .3), ry: sz * w * (.85 + R() * .3), col }); }
    this.loft(rings, seg); this.kind = kd; return this;
  }
  // pedra esculpida: massa irregular, faces cortadas e topo gasto
  rocha(x, y, z, sx, sy, sz, col, seg) {
    const R = this.rand, n = seg > 10 ? 7 : 5, sd = R() * 90, kd = this.kind, sv = this.suave, h = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7 + sd) * 43758.5; return v - Math.floor(v); }, C = Array.from({ length: 5 }, () => { const a = R() * 6.283, e = R() * 1.2 - .1; return [Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e), .60 + R() * .26]; }); this.kind = .5; this.suave = .45;
    const P = []; for (let i = 0; i <= n; i++) { const v = i / n, f = v * Math.PI * .5, L = []; for (let s = 0; s < seg; s++) { const a = (s + (i % 2) * .5) / seg * 6.283, k = .86 + h(s, i) * .26; let p = [Math.cos(a) * Math.cos(f) * k, Math.sin(f) * (.92 + h(i, s) * .12), Math.sin(a) * Math.cos(f) * k]; for (const c of C) { const d = p[0] * c[0] + p[1] * c[1] + p[2] * c[2]; if (d > c[3]) { const q = (d - c[3]) * .92; p = [p[0] - c[0] * q, p[1] - c[1] * q, p[2] - c[2] * q]; } } L.push([x + p[0] * sx, y + p[1] * sy, z + p[2] * sz]); } P.push(L); }
    const o = [x, y, z], N = p => [(p[0] - x) / (sx * sx), (p[1] - y) / (sy * sy) + .1, (p[2] - z) / (sz * sz)]; for (let i = 0; i < n; i++) for (let s = 0; s < seg; s++) { const t = (s + 1) % seg, a = P[i][s], b = P[i][t], c = P[i + 1][t], d = P[i + 1][s], k = this.j() * (.82 + .2 * (i + 1) / n), T = i % 2 ? [[a, b, c], [a, c, d]] : [[a, b, d], [b, c, d]]; for (const q of T) this.out(q[0], q[1], q[2], o, col, k, 0, 0, 0, null, q.map(N)); }
    this.kind = kd; this.suave = sv; return this;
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
// ---------- texturas pintadas (tools/texturas.py): inclinação em RG, claridade em B, uma camada por superfície ----------
export const TEX = { value: null }, SOL = { value: new THREE.Vector3(0, 1, 0) }, SOLC = { value: new THREE.Color(1, .8, .5) }, TEMPO = { value: 0 };
export const K = { liso: 0, telha: 1 / 16, pedra: 2 / 16, terra: 3 / 16, palha: 4 / 16, couro: 5 / 16, pano: 6 / 16, metal: 7 / 16, rocha: 8 / 16, cacto: 9 / 16, folha: 10 / 16, areia: 11 / 16, cimento: 12 / 16, tijolo: 13 / 16, madeira: 1 };
export async function texturas(dir, size, aniso, cada) {
  const n = 12, D = new Uint8Array(size * size * 4 * n), c = document.createElement('canvas'); c.width = c.height = size; const x = c.getContext('2d', { willReadFrequently: true });
  const B = await Promise.all(Array.from({ length: n }, async (_, i) => { const r = await fetch(`${dir}${i}.jpg`); if (!r.ok) throw new Error('textura ' + i); const b = await createImageBitmap(await r.blob(), { colorSpaceConversion: 'none' }); cada?.(); return b; }));
  B.forEach((b, i) => { x.drawImage(b, 0, 0, size, size); D.set(x.getImageData(0, 0, size, size).data, i * size * size * 4); b.close(); });
  const t = new THREE.DataArrayTexture(D, size, size, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; t.needsUpdate = true; t.onUpdate = () => { t.image.data = null; }; TEX.value = t; return t;
}
// névoa que se acende perto do sol
const NEVOA = `#ifdef USE_FOG
  float fgF=smoothstep(fogNear,fogFar,vFogDepth); fgF*=fgF*.35+.65; float fgS=pow(max(dot(normalize(-vViewPosition),(viewMatrix*vec4(solD,0.)).xyz),0.),6.); gl_FragColor.rgb=mix(gl_FragColor.rgb,mix(fogColor,solC,fgS*.55),fgF);
#endif`;
export function nevoa(s) { s.uniforms.solD = SOL; s.uniforms.solC = SOLC; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 solD, solC;').replace('#include <fog_fragment>', NEVOA); }
const FERRO = `uniform highp sampler2DArray tex; vec3 NB=vec3(0.); vec4 WQ=vec4(0.); float BR=0.;
  vec3 tom(vec3 c,float l,float k){ float v=(l-.5)*k; vec3 s=mix(vec3(dot(c,vec3(.3,.59,.11))),c,1.+max(0.,-v)*.7); return s*exp2(v*2.1); }
  vec3 tri3(vec3 p,vec3 n,float e,float cam){ vec3 w=pow(abs(n),vec3(5.)); w/=w.x+w.y+w.z; vec3 s=vec3(0.); float l=0.;
    if(w.x>.04){ vec3 t=texture(tex,vec3(p.z,-p.y,0.)*e+vec3(0.,0.,cam)).rgb; vec2 q=t.rg*2.-1.; s+=w.x*vec3(0.,-q.y,q.x); l+=w.x*t.b; }
    if(w.y>.04){ vec3 t=texture(tex,vec3(p.x,p.z,0.)*e+vec3(0.,0.,cam)).rgb; vec2 q=t.rg*2.-1.; s+=w.y*vec3(q.x,0.,q.y); l+=w.y*t.b; }
    if(w.z>.04){ vec3 t=texture(tex,vec3(p.x,-p.y,0.)*e+vec3(0.,0.,cam)).rgb; vec2 q=t.rg*2.-1.; s+=w.z*vec3(q.x,-q.y,0.); l+=w.z*t.b; }
    NB+=s; return vec3(l/(w.x*step(.04,w.x)+w.y*step(.04,w.y)+w.z*step(.04,w.z))); }`;
const CHAO = `
  vec4 sp=texture2D(splat, vWP.xz/3200.+.5); vec3 wn0=normalize(vWN); vec2 P=vWP.xz;
  float nz=texture2D(det, P*.013).g, n2=texture2D(det, P*.11).g, steep=smoothstep(.93,.80,wn0.y);
  vec3 Ta=texture(tex,vec3(P*.21,0.)).rgb, Tb=texture(tex,vec3(mat2(.8,.6,-.6,.8)*P*.067,0.)).rgb;
  vec3 Tt=texture(tex,vec3(P*.30,1.)).rgb; float cap=vColor.a;
  float road=smoothstep(.30,.62,sp.r+(n2-.5)*.34+(Tt.b-.5)*.22), gr=smoothstep(.34,.60,cap+(nz-.5)*.35)*(1.-road)*(1.-steep);
  vec3 c=diffuseColor.rgb; c*=mix(vec3(.93,.86,.78),vec3(1.07,1.05,1.0),smoothstep(.3,.68,nz));
  float l=mix(Ta.b,Tb.b,.42); vec2 q=(Ta.rg*2.-1.)*.75+((mat2(.8,-.6,.6,.8)*(Tb.rg*2.-1.)))*.55;
  vec3 areia=tom(c,l,.80);
  vec3 ct=mix(c*vec3(.90,.80,.70),vec3(.62,.36,.17),road*.80); vec3 terra=tom(ct,Tt.b,1.05); float mt=max(road,smoothstep(.56,.76,nz+(Tt.b-.5)*.3)*.85); c=mix(areia,terra,mt); q=mix(q,(Tt.rg*2.-1.)*.95,mt);
  if(gr>.01){ vec3 Tg=texture(tex,vec3(P*.36,2.)).rgb; float k=smoothstep(.0,.35,gr*1.35-(1.-Tg.b)*.35); c=mix(c,tom(diffuseColor.rgb*vec3(.98,.93,.66),Tg.b,1.2),k); q=mix(q,(Tg.rg*2.-1.)*1.1,k); }
  NB=vec3(q.x,0.,q.y)*(1.-steep);
  if(steep>.01){ float r=tri3(vWP,wn0,.085,3.).x; c=mix(c,tom(diffuseColor.rgb*vec3(1.0,.92,.86),r,1.15),steep); }
  c*=1.-.52*sp.b*(.8+.4*n2); diffuseColor.rgb=c;`;
const COISA = `
  int id=int(vE.z*16.+.5); vec3 wn0=normalize(vWN); vec3 c=diffuseColor.rgb; float sujo=texture2D(det, vWP.xz*.07+vWP.yy*.05).g;
  if(id==16){ float tem=step(.001,abs(vE.w)); vec2 uv; if(tem>.5) uv=vQ*vec2(.46,.98)+vE.w*vec2(7.3,3.9); else uv=vec2(vWP.y,dot(vWP.xz,vec2(-wn0.z,wn0.x)))*vec2(.5,1.05);
    vec3 T=texture(tex,vec3(uv,4.)).rgb; WQ=vec4(uv,T.rg*2.-1.); BR=1.; c=tom(c,T.b,1.15)*(.80+.40*sujo);
    if(tem>.5){ vec2 as=abs(vE.xy), dd=vec2(as.x<.5?9.:abs(vQ.x)*(1./max(as.x,.5)-1.), as.y<.5?9.:abs(vQ.y)*(1./max(as.y,.5)-1.)); float e=min(dd.x,dd.y), w=fwidth(vQ.x)+fwidth(vQ.y), v=clamp(.05/(w+.001)-.6,0.,1.); c*=1.+smoothstep(.028,.012,e)*smoothstep(.0,.008,e)*v*.34*(.5+T.b); c*=1.-smoothstep(.010,.0,e)*v*.45; } }
  else if(id==8){ float r=tri3(vWP,wn0,.105,3.).x, m=texture2D(det, vec2((vWP.x+vWP.z)*.011, vWP.y*.031)).a, f=tri3(vWP*1.7+3.,wn0,.31,3.).x; NB*=vec3(.8); c=tom(c,r*.72+f*.28,1.25)*(.74+.52*m)*(.86+.28*sujo); float po=smoothstep(.55,.9,wn0.y); c=mix(c,vec3(.68,.44,.24)*(.7+.6*r),po*.55); }
  else if(id==1){ vec2 h=normalize(vWN.xz+vec2(.0001,.00007)); vec2 uv=vec2(dot(vWP.xz,vec2(-h.y,h.x)), dot(vWP.xz,h)/max(.35,wn0.y))*.52; vec3 T=texture(tex,vec3(uv,5.)).rgb; vec2 q=T.rg*2.-1.; vec3 dn=vec3(h.x*wn0.y,-length(wn0.xz),h.y*wn0.y); NB=vec3(-h.y,0.,h.x)*q.x+dn*q.y; c=tom(c,T.b,1.35)*(.78+.44*sujo); }
  else if(id==2||id==3||id==4||id==11||id==12){ float up=step(.72,abs(wn0.y)); vec2 t=normalize(vec2(-wn0.z,wn0.x)+vec2(.0001,0.)); float cam=id==2?6.:id==3||id==12?1.:id==4?7.:0., e=id==2?.62:id==3?.4:id==4?.8:id==12?1.3:.3; vec2 uv=mix(vec2(dot(vWP.xz,t),-vWP.y),vWP.xz,up)*e; vec3 T=texture(tex,vec3(uv,cam)).rgb; vec2 q=T.rg*2.-1.; NB=mix(vec3(t.x*q.x,-q.y,t.y*q.x),vec3(q.x,0.,q.y),up); c=tom(c,T.b,id==4?1.5:1.15)*(.82+.36*sujo); }
  else if(id==13){ vec2 t=normalize(vec2(-wn0.z,wn0.x)+vec2(.0001,0.)), uv=vec2(dot(vWP.xz,t),vWP.y)*vec2(3.7,10.5), fw=fwidth(uv); float fi=floor(uv.y); uv.x+=mod(fi,2.)*.5; vec2 f=fract(uv), a=min(f,1.-f)*vec2(1.,.36); float perto=1.-smoothstep(.18,.62,max(fw.x,fw.y)), j=smoothstep(.022+fw.x*.3,.05+fw.x*.6,min(a.x,a.y)), h=fract(sin(dot(vec2(floor(uv.x),fi),vec2(12.99,78.23)))*43758.5); vec3 T=texture(tex,vec3(uv*.12,1.)).rgb; vec2 q=T.rg*2.-1.;
    vec3 tj=tom(c*(.72+.5*h)*mix(vec3(1.),vec3(.78,.62,.62),step(.86,h)),T.b,.9); vec3 mm=vec3(dot(c,vec3(.4)))*vec3(1.25,1.12,.95); c=mix(c*.93,mix(mm,tj,j),perto)*(.80+.40*sujo); vec2 b=(step(f,vec2(.07,.14))-step(1.-f,vec2(.07,.14)))*perto*.5; NB=vec3(t.x*(q.x*.5-b.x),-q.y*.5-b.y,t.y*(q.x*.5-b.x)); }
  else if(id==9){ vec3 T=texture(tex,vec3(vQ,11.)).rgb; WQ=vec4(vQ,(T.rg*2.-1.)*.9); BR=1.; c=tom(c,T.b,1.3); }
  else if(id==5||id==6||id==7){ float r=tri3(vWP,wn0,id==5?1.6:id==6?1.3:.9,id==5?8.:id==6?9.:10.).x; c=tom(c,r,id==7?.8:1.1); }
  else if(id==10){ c*=.80+.40*sujo; }
  else if(id==0){ c*=.88+.24*sujo; }
  diffuseColor.rgb=c;`;
const RELEVO = `
  if(BR>.5){ vec3 q0=dFdx(-vViewPosition), q1=dFdy(-vViewPosition); vec2 s0=dFdx(WQ.xy), s1=dFdy(WQ.xy); vec3 a=cross(q1,normal), b=cross(normal,q0), T=a*s0.x+b*s1.x, B=a*s0.y+b*s1.y; float d=max(dot(T,T),dot(B,B)); normal=normalize(normal+(T*WQ.z+B*WQ.w)*(d==0.?0.:inversesqrt(d))); }
  else normal=normalize(normal+(viewMatrix*vec4(NB,0.)).xyz);`;
function paint(m, terrain) {
  m.onBeforeCompile = s => {
    s.uniforms.det = DET; s.uniforms.splat = SPLAT; s.uniforms.lamps = LAMPS; s.uniforms.tex = TEX; nevoa(s);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${terrain ? '' : 'attribute vec4 aE; attribute vec2 aQ; varying vec4 vE; varying vec2 vQ;'} varying vec3 vWP; varying vec3 vWN;`).replace('#include <begin_vertex>', `#include <begin_vertex>\n ${terrain ? '' : 'vE=aE; vQ=aQ*.01;'} vWP=(modelMatrix*${terrain ? '' : '\n#ifdef USE_INSTANCING\ninstanceMatrix*\n#endif\n'}vec4(position,1.)).xyz; vWN=normal;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform sampler2D det; uniform sampler2D splat; uniform vec4 lamps[6]; ${terrain ? '' : 'varying vec4 vE; varying vec2 vQ;'} varying vec3 vWP; varying vec3 vWN; ${FERRO}`)
      .replace('#include <color_fragment>', '#include <color_fragment>\n' + (terrain ? CHAO : COISA)).replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + RELEVO)
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        { vec3 wn=normalize(vWN), L=vec3(0.); for(int i=0;i<LN;i++){ vec3 d=lamps[i].xyz-vWP; float q=max(0.,1.-dot(d,d)/(lamps[i].w*lamps[i].w+.001)); L+=q*q*(.45+.55*max(dot(wn,normalize(d)),0.)); } reflectedLight.indirectDiffuse+=L*vec3(1.,.62,.27)*.72*diffuseColor.rgb; }`.replace('LN', QL.lamps));
  }; m.customProgramCacheKey = () => (terrain ? 't' : 'p') + QL.lamps; return m;
}
// o que é desenhado em cópias usa um material irmão: trocar de tipo no mesmo material obriga o three a refazer as contas do programa a cada quadro
export const MAT = paint(new THREE.MeshLambertMaterial({ vertexColors: true }), false), MATI = paint(new THREE.MeshLambertMaterial({ vertexColors: true }), false);
export const TMAT = paint(new THREE.MeshLambertMaterial({ vertexColors: true }), true);
export { THREE };
