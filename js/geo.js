// Construtor de geometria low poly com cor por vértice. Tudo no jogo usa um único material,
// então cada cidade, trecho de deserto ou personagem sai em uma chamada de desenho.
import * as THREE from '../vendor/three.module.min.js';
const cache = new Map(), tmp = new THREE.Color();
export function lin(hex) { let c = cache.get(hex); if (!c) { tmp.setHex(hex); c = [tmp.r, tmp.g, tmp.b]; cache.set(hex, c); } return c; }
const V = new THREE.Vector3();
export class G {
  constructor(rand = Math.random) { this.p = []; this.n = []; this.c = []; this.si = null; this.sw = null; this.m = new THREE.Matrix4(); this.stack = []; this.rand = rand; this.bone = 0; this.jit = .06; }
  skin() { this.si = []; this.sw = []; return this; }
  push(x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) { this.stack.push(this.m.clone()); this.m.multiply(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')).setPosition(x, y, z)); return this; }
  pop() { this.m = this.stack.pop(); return this; }
  tri(a, b, c, col, k = 1, wa, wb, wc) {
    const e = this.m.elements, q = [];
    for (const v of [a, b, c]) q.push(e[0] * v[0] + e[4] * v[1] + e[8] * v[2] + e[12], e[1] * v[0] + e[5] * v[1] + e[9] * v[2] + e[13], e[2] * v[0] + e[6] * v[1] + e[10] * v[2] + e[14]);
    const ux = q[3] - q[0], uy = q[4] - q[1], uz = q[5] - q[2], vx = q[6] - q[0], vy = q[7] - q[1], vz = q[8] - q[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz);
    if (l < 1e-9) return; nx /= l; ny /= l; nz /= l;
    const L = lin(col);
    for (let i = 0; i < 9; i++) this.p.push(q[i]);
    for (let i = 0; i < 3; i++) { this.n.push(nx, ny, nz); this.c.push(L[0] * k, L[1] * k, L[2] * k); }
    if (this.si) for (const w of [wa, wb, wc]) {
      const W = w || [[this.bone, 1]];
      this.si.push(W[0][0], W[1] ? W[1][0] : 0, 0, 0); this.sw.push(W[0][1], W[1] ? W[1][1] : 0, 0, 0);
    }
  }
  j() { return 1 + (this.rand() - .5) * 2 * this.jit; }
  quad(a, b, c, d, col, k = this.j(), w) { this.tri(a, b, c, col, k, w, w, w); this.tri(a, c, d, col, k, w, w, w); }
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
    const R = this.rand, rings = [], n = 4;
    for (let i = 0; i <= n; i++) { const t = i / n, w = Math.sin(Math.PI * (.22 + t * .7)); rings.push({ p: [x + (R() - .5) * sx * .2, y + t * sy, z + (R() - .5) * sz * .2], rx: sx * w * (.85 + R() * .3), ry: sz * w * (.85 + R() * .3), col }); }
    return this.loft(rings, seg);
  }
  build() {
    const g = new THREE.BufferGeometry(), f = (a, n) => new THREE.BufferAttribute(new Float32Array(a), n);
    g.setAttribute('position', f(this.p, 3)); g.setAttribute('normal', f(this.n, 3)); g.setAttribute('color', f(this.c, 3));
    if (this.si) { g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(this.si), 4)); g.setAttribute('skinWeight', f(this.sw, 4)); }
    g.computeBoundingSphere(); this.p = this.n = this.c = null; return g;
  }
}
export const MAT = new THREE.MeshLambertMaterial({ vertexColors: true });
export { THREE };
