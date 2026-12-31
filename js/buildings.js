// Construções de madeira do faroeste: paredes de tábuas, varandas, interiores com móveis e pontos de loot.
import { G, THREE, K } from './geo.js';
import { rng } from './util.js';

const WOOD = [0x9c6e4a, 0x8c6142, 0x7e553a, 0x966a4c, 0x866048], ROOF = 0x84695a, TRIM = 0x664532, FLOOR = 0xa4774f, RED = 0x9a3a2a, PALE = 0xd8c6a6, IRON = 0x4c4a4e;
export const SIGNS = ['SALOON', 'IGREJA', 'HOSPITAL', 'XERIFE', 'BANCO', 'ARMAZÉM', 'HOTEL', 'ESTÁBULO', 'ESTANDE DE TIRO', 'BARBEARIA', 'FERREIRO', 'CORREIO'];

// Um lugar no mundo onde se constrói: guarda malhas (perto, longe, interior), colisores e loot.
export class Site {
  constructor(seed) { this.r = rng(seed); this.g = new G(this.r); this.far = new G(rng(seed + 1)); this.gi = new G(rng(seed + 2)); for (const g of [this.g, this.far, this.gi]) g.kind = 1; this.signs = []; this.lamps = []; this.cols = []; this.loot = []; this.builds = []; }
  at(x, y, z, k, fn) {
    const o = this.o, c = [1, 0, -1, 0], s = [0, 1, 0, -1];
    const K = ((o ? o.k : 0) + k + 8) % 4, P = o ? this.w(x, y, z) : [x, y, z];
    this.o = { x: P[0], y: P[1], z: P[2], k: K, c: c[K], s: s[K] };
    for (const g of [this.g, this.far, this.gi]) { g.stack.push(g.m); g.m = new THREE.Matrix4().makeRotationY(K * Math.PI / 2).setPosition(P[0], P[1], P[2]); }
    fn(); for (const g of [this.g, this.far, this.gi]) g.pop(); this.o = o;
  }
  w(x, y, z) { const o = this.o; return [o.x + x * o.c + z * o.s, o.y + y, o.z - x * o.s + z * o.c]; }
  col(x, y, z, sx, sy, sz, soft = 0) {
    const p = this.w(x, y, z), odd = this.o.k & 1, a = (odd ? sz : sx) / 2, b = (odd ? sx : sz) / 2;
    this.cols.push({ x0: p[0] - a, x1: p[0] + a, y0: p[1] - sy / 2, y1: p[1] + sy / 2, z0: p[2] - b, z1: p[2] + b, soft });
  }
  // caixa sólida: g = detalhe perto, gi = interior
  solid(x, y, z, sx, sy, sz, c, g = this.g, skip = '') { g.box(x, y, z, sx, sy, sz, c, skip); this.col(x, y, z, sx, sy, sz); if (g === this.g && sx * sy * sz > 1.2) this.far.box(x, y, z, sx, sy, sz, c, 'y'); }
  spot(x, y, z, rare = 0, tall = 0) { const p = this.w(x, y, z); this.loot.push({ x: p[0], y: p[1], z: p[2], rare, tall }); }
  sign(i, x, y, z, w, h) { this.signs.push({ i, m: this.g.m.clone(), x, y, z, w, h }); }

  // parede reta: axis 'x' ou 'z', em (fixo), de a até b, com aberturas [u0,u1,y0,y1]
  wall(axis, fixed, a, b, y0, y1, ops, pal, flip = 1) {
    const t = .16, W = .36, put = (g, u0, u1, v0, v1, c, k) => {
      for (const s of [1, -1]) {
        const f = fixed + s * t / 2, P = (u, v) => axis === 'x' ? [u, v, f] : [f, v, u];
        const q = [P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1)]; if ((axis === 'x') !== (s > 0)) q.reverse();
        g.quad(q[0], q[1], q[2], q[3], c, k * (s * flip > 0 ? 1 : .82));
      }
    };
    const rect = (u0, u1, v0, v1) => {
      if (u1 - u0 < .02 || v1 - v0 < .02) return;
      const c = (u0 + u1) / 2, h = v1 - v0, m = (v0 + v1) / 2;
      axis === 'x' ? this.col(c, m, fixed, u1 - u0, h, t) : this.col(fixed, m, c, t, h, u1 - u0);
      put(this.far, u0, u1, v0, v1, pal[0], .95);
      for (let i = Math.floor(u0 / W); i * W < u1; i++) {
        const p = Math.max(u0, i * W), q = Math.min(u1, i * W + W - .025); if (q - p < .03) continue;
        const R = Math.abs(Math.sin(i * 91.7 + fixed * 13.1 + a)) * 7 % 1;
        put(this.g, p, q, v0, v1, pal[Math.floor(R * pal.length)], .86 + R * .28);
      }
      for (let i = Math.ceil(u0 / W); i * W < u1; i++) put(this.g, i * W - .025, i * W, v0, v1, 0x3a2214, .8);
    };
    let u = a;
    for (const o of [...ops].sort((p, q) => p[0] - q[0])) {
      rect(u, o[0], y0, y1); rect(o[0], o[1], y0, o[2]); rect(o[0], o[1], o[3], y1); u = o[1];
      const c = (o[0] + o[1]) / 2, w = o[1] - o[0], door = o[2] <= y0 + .05, F = o[4] ?? TRIM;
      const bx = (g, uc, v, su, sv, st, col) => axis === 'x' ? g.box(uc, v, fixed, su, sv, st, col) : g.box(fixed, v, uc, st, sv, su, col);
      bx(this.g, c, o[3] + .07, w + .3, .16, .26, F);
      for (const s of [o[0] - .05, o[1] + .05]) bx(this.g, s, (o[2] + o[3]) / 2, .13, o[3] - o[2], .25, F);
      if (!door) { bx(this.g, c, o[2] - .04, w + .34, .1, .34, F); bx(this.g, c, (o[2] + o[3]) / 2, .05, o[3] - o[2], .06, F); bx(this.g, c, (o[2] + o[3]) / 2, w, .05, .06, F); }
    }
    rect(u, b, y0, y1);
  }
  lantern(x, y, z, g = this.g) { this.lamps.push([...this.w(x, y, z), g === this.gi ? 8.5 : 5.5]); g.box(x, y, z, .15, .2, .15, 0xffc860); g.box(x, y + .13, z, .2, .06, .2, IRON); g.box(x, y - .12, z, .2, .05, .2, IRON); }
  barrel(x, z, y = 0, g = this.g, c = 0x8d5a35) { g.suave = 1; g.loft([{ p: [x, y, z], rx: .27, col: c }, { p: [x, y + .16, z], rx: .33, col: IRON }, { p: [x, y + .22, z], rx: .345, col: c }, { p: [x, y + .62, z], rx: .345, col: IRON }, { p: [x, y + .68, z], rx: .33, col: c }, { p: [x, y + .86, z], rx: .27, col: c }], 14); g.suave = 0; this.col(x, y + .43, z, .6, .86, .6); }
  crate(x, z, s = .8, y = 0, g = this.g) {
    this.solid(x, y + s / 2, z, s, s, s, 0x9c6a3c, g); const e = s / 2, t = .09;
    for (const a of [-e, e]) for (const b of [-e, e]) { g.box(x + a, y + e, z + b, t, s + .03, t, 0x74472a); g.box(x, y + e + a, z + b, s, t, t, 0x74472a); g.box(x + a, y + e + b, z, t, t, s, 0x74472a); }
  }
  fence(x0, z0, x1, z1) {
    const n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / 2.4)), ax = Math.abs(x1 - x0) > Math.abs(z1 - z0);
    for (let i = 0; i <= n; i++) this.g.box(x0 + (x1 - x0) * i / n, .55, z0 + (z1 - z0) * i / n, .16, 1.2, .16, 0x775338);
    for (const y of [.45, .88]) this.g.box((x0 + x1) / 2, y, (z0 + z1) / 2, ax ? Math.abs(x1 - x0) : .08, .12, ax ? .08 : Math.abs(z1 - z0), 0x8a5a38);
    this.col((x0 + x1) / 2, .5, (z0 + z1) / 2, ax ? Math.abs(x1 - x0) : .16, 1, ax ? .16 : Math.abs(z1 - z0)); this.cols.at(-1).cerca = 1;
  }
  table(x, z, y, w = 1.7, d = 1, tip) {
    const g = this.gi; for (let i = 0; i < 4; i++) g.box(x, y + .8, z - d / 2 + d * (i + .5) / 4, w, .07, d / 4 - .015, 0xa8703f);
    for (const a of [-1, 1]) for (const b of [-1, 1]) g.box(x + a * (w / 2 - .12), y + .39, z + b * (d / 2 - .12), .1, .77, .1, 0x7e573b);
    this.col(x, y + .42, z, w, .84, d);
  }
  chair(x, z, y, r = 0) {
    const g = this.gi; g.push(x, y, z, 0, r); g.box(0, .46, 0, .46, .05, .46, 0x9a6238);
    for (const a of [-.19, .19]) { g.box(a, .23, .19, .05, .46, .05, 0x7e573b); g.box(a, .5, -.2, .05, 1, .05, 0x7e573b); }
    for (const a of [-.1, 0, .1]) g.box(a, .75, -.2, .05, .4, .03, 0x8c5f40); g.box(0, .98, -.2, .44, .08, .05, 0x8c5f40); g.pop();
  }
  stool(x, z, y) { this.gi.cyl(x, y + .6, z, .2, .2, .06, 0xa06a3c, 8); for (const a of [0, 2.1, 4.2]) this.gi.box(x + Math.cos(a) * .13, y + .3, z + Math.sin(a) * .13, .05, .6, .05, 0x7e573b); }
  bed(x, z, y, c = 0x9c4a35) { const g = this.gi; g.box(x, y + .32, z, 1.1, .14, 2.1, 0x7e573b); g.box(x, y + .46, z + .1, 1, .16, 1.85, 0xe6dcc4); g.box(x, y + .52, z + .4, 1.04, .1, 1.25, c); g.box(x, y + .58, z - .75, .7, .12, .36, 0xf0e8d6); g.box(x, y + .55, z - 1.04, 1.1, 1.1, .08, 0x6b3f24); this.col(x, y + .3, z, 1.1, .6, 2.1); }
  shelf(x, z, y, w, k = 0, h = 2) {
    const g = this.gi; const D = .4, L = k & 1; const b = (u, v, t, su, sv, st, c) => L ? g.box(x + t, y + v, z + u, st, sv, su, c) : g.box(x + u, y + v, z + t, su, sv, st, c);
    for (let i = 0; i < 4; i++) b(0, .1 + i * (h - .15) / 3, 0, w, .05, D, 0x8c5f40);
    for (const s of [-w / 2, w / 2]) b(s, h / 2, 0, .06, h, D, 0x745038);
    for (let i = 1; i < 3; i++) for (let u = -w / 2 + .25; u < w / 2 - .1; u += .3 + this.r() * .45) b(u, .12 + i * (h - .15) / 3 + .14, 0, .11, .24, .11, this.r.pick([0x8fb0a4, 0xc9b48a, 0x6d8f7a, 0xb5683a, 0xd9d2c0]));
    L ? this.col(x, y + h / 2, z, D, h, w) : this.col(x, y + h / 2, z, w, h, D);
  }
  porch(w, d, z, h, rail, y = .3) {
    const n = Math.round(w / 3), g = this.g;
    this.solid(0, y / 2, z + d / 2, w, y, d, 0x8d5c38);
    for (let i = 0; i < d / .3; i++) g.box(0, y + .012, z + .15 + i * .3, w, .025, .27, FLOOR, 'yXx');
    for (let i = 0; i <= n; i++) { const x = -w / 2 + .15 + (w - .3) * i / n; g.box(x, y + (h - y) / 2, z + d - .15, .17, h - y, .17, 0x775338); this.col(x, y + (h - y) / 2, z + d - .15, .2, h - y, .2);
      if (i < n) { g.push(x + .28, h - .32, z + d - .15, 0, 0, -.8); g.box(0, 0, 0, .07, .75, .07, 0x775338); g.pop(); } }
    g.box(0, h - .05, z + d - .15, w, .18, .18, TRIM);
    // telhado inclinado da varanda
    for (const G of [g, this.far]) { const m = G === g ? Math.ceil(w / .45) : 1; for (let i = 0; i < m; i++) { const a = -w / 2 - .2 + (w + .4) * i / m, b = -w / 2 - .2 + (w + .4) * (i + 1) / m - (m > 1 ? .03 : 0), y0 = h + .1, y1 = h + .62, z1 = z + d + .3; G.quad([a, y0, z1], [b, y0, z1], [b, y1, z], [a, y1, z], ROOF); G.quad([a, y1 - .08, z], [b, y1 - .08, z], [b, y0 - .08, z1], [a, y0 - .08, z1], 0x5c4030); G.quad([a, y0 - .08, z1], [b, y0 - .08, z1], [b, y0, z1], [a, y0, z1], TRIM); } }
    this.solid(0, .08, z + d + .25, 2.4, .16, .5, 0x8d5c38, g); { const q = this.r(), a = w / 2 - 1.2; if (q < .5) { this.rocker(-a, z + .75, y, .2); this.rocker(-a + 1, z + .75, y, -.25); } else this.barrel(-a, z + .5, y); if (q > .3) this.sacks(a - .5, z + .5, y); else this.crate(a, z + .6, .7, y); }
    this.lantern(-1.25, h - .5, z + .25); this.lantern(1.25, h - .5, z + .25);
  }
  gable(w, d, h, rise, c = ROOF, ov = .5, wc = WOOD[0]) { // cumeeira no eixo z
    for (const G of [this.g, this.far]) {
      const n = G === this.g ? Math.ceil((d + 2 * ov) / .5) : 1, L = d + 2 * ov, W = w / 2 + ov, e = h - rise * ov / (w / 2);
      for (let i = 0; i < n; i++) { const a = -d / 2 - ov + L * i / n, b = -d / 2 - ov + L * (i + 1) / n - (n > 1 ? .03 : 0);
        for (const s of [1, -1]) { const q = [[s * W, e, a], [s * W, e, b], [0, h + rise, b], [0, h + rise, a]], u = q.map(p => [p[0], p[1] - .12, p[2]]); if (s > 0) q.reverse(); else u.reverse(); const k = G.j(); G.quad(...q, c, k); G.quad(...u, 0x5c4030, k); } }
      for (const s of [1, -1]) { const z = s * d / 2, t = [[-w / 2, h, z], [w / 2, h, z], [0, h + rise, z]]; if (s < 0) t.reverse(); const U = t.map(p => [p[1], p[0], 0, 0, .3]); G.tri(...t, wc, .95, 0, 0, 0, U); G.tri(t[2], t[1], t[0], wc, .7, 0, 0, 0, U); }
    }
  }
  // casca básica com piso, paredes, forro, porta na frente (+z) e janelas
  shell(w, d, h, o = {}) {
    const pal = o.pal || WOOD, F = .3, x = w / 2, z = d / 2, dw = o.door || 1.5, W = (c, s = 1.2) => [c - s / 2, c + s / 2, F + .95, F + 2.25, o.trim ?? RED];
    this.solid(0, F / 2, 0, w, F, d, FLOOR);
    for (let i = 0; i < d / .32; i++) this.g.box(0, F + .012, -z + .16 + i * .32, w - .1, .025, .29, FLOOR, 'yXx');
    const front = [[-dw / 2, dw / 2, F, F + 2.4, o.trim ?? RED]]; if (w > 7) for (const s of [-1, 1]) front.push(W(s * (w / 4 + dw / 4 + .1)));
    const back = o.back === false ? [] : [[x - 2.4, x - 1.2, F, F + 2.3, TRIM]]; if (w > 7) back.push(W(-w / 4));
    const side = []; for (let u = -z + 2.6; u < z - 1.6; u += 4.2) side.push(W(u));
    this.wall('x', z, -x, x, F, h, front, pal, 1); this.wall('x', -z, -x, x, F, h, back, pal, -1);
    this.wall('z', x, -z, z, F, h, o.noSide ? [] : side, pal, 1); this.wall('z', -x, -z, z, F, h, o.noSide ? [] : side, pal, -1);
    for (const a of [-x, x]) for (const b of [-z, z]) this.g.box(a, h / 2, b, .26, h, .26, TRIM);
    if (!o.open2) { this.solid(0, h + .06, 0, w, .12, d, 0x8a5a38); for (let i = 1; i < d / 2.4; i++) this.gi.box(0, h - .1, -z + i * 2.4, w - .2, .2, .2, 0x745038); this.lantern(0, h - .55, -z + 2.4, this.gi); }
    const D = this.w(0, 0, z + 1.6), I = this.w(0, 0, z - 1.4), bk = this.w(0, F, 0); this.builds.push({ x: bk[0], y: bk[1], z: bk[2], out: D, inn: I, w, d, k: this.o.k, loot0: this.loot.length });
    return F;
  }
  facade(w, z, h, top, sign, pal = WOOD) { // frente falsa
    this.wall('x', z + .02, -w / 2 - .1, w / 2 + .1, h, h + top, [], pal, 1);
    this.solid(0, h + top + .06, z + .06, w + .5, .14, .5, TRIM);
    this.g.box(0, h + top - .25, z + .16, w + .2, .1, .14, TRIM);
    if (sign >= 0) { const sw = Math.min(w - .8, 5.4); this.g.box(0, h + top * .52, z + .16, sw, 1.15, .1, 0x6a4024); this.sign(sign, 0, h + top * .52, z + .23, sw - .16, 1); }
  }
  flatRoof(w, d, h) { for (const g of [this.g, this.far]) g.quad([-w / 2 - .2, h + .95, d / 2], [w / 2 + .2, h + .95, d / 2], [w / 2 + .2, h + .2, -d / 2 - .3], [-w / 2 - .2, h + .2, -d / 2 - .3], ROOF); this.solid(0, h + .4, 0, w, .5, d * .98, 0x7d4a2a, this.g, 'y'); this.g.box(w / 3, h + 1.5, -d / 5, .35, 1.6, .35, IRON); }

  // ---------- tipos ----------
  saloon() {
    const w = 15, d = 13, h = 3.7, h2 = 6.9; const F = this.shell(w, d, h, { door: 1.9, open2: 1 }); this.porch(w, 3, d / 2, 3.3); const x = w / 2, z = d / 2, g = this.gi;
    // 2º andar com vão de escada em x[-7.3,-5.9], z[-5.5,0]
    this.solid(.8, h + .08, 0, w - 1.6, .16, d, FLOOR); for (let i = 0; i < 40; i++) this.gi.box(.8, h - .02, -z + .17 + i * .325, w - 1.7, .03, .3, 0x9a6238, 'YXx'); for (let i = 1; i < 5; i++) g.box(.8, h - .14, -z + i * 2.6, w - 1.8, .22, .22, 0x745038); for (const a of [-1.6, 3.4]) for (const q of [-1.3, 3.9]) { this.solid(a + (a < 0 ? -2.2 : 0), h / 2 + .1, q, .22, h - .3, .22, 0x745038, g); } this.solid(-6.7, h + .08, 3.25, 1.6, .16, 6.5, FLOOR); this.solid(-6.7, h + .08, -6, 1.6, .16, 1, FLOOR);
    for (let i = 0; i < 13; i++) { const y = F + (h + .16 - F) * (i + 1) / 13; this.solid(-6.65, y / 2 + .1, 0 - .2 - i * .4, 1.4, y - .2, .4, i & 1 ? 0x9a6238 : 0x8c5f40, g); }
    this.solid(-5.85, h + .65, -2.7, .08, 1, 5.6, 0x775338, g);
    this.solid(-x, h + .08, 0, .2, .18, d, 0x745038); // viga que fecha a fresta entre os andares
    const win = c => [c - .6, c + .6, h + 1.1, h + 2.3, RED];
    this.wall('x', z, -x, x, h + .16, h2, [win(-4.5), [-.7, .7, h + .16, h + 2.4, RED], win(4.5)], WOOD, 1); this.wall('x', -z, -x, x, h + .16, h2, [win(-2), win(4)], WOOD, -1);
    this.wall('z', x, -z, z, h + .16, h2, [win(-3), win(3)], WOOD, 1); this.wall('z', -x, -z, z, h + .16, h2, [win(3)], WOOD, -1);
    this.solid(0, h2 + .06, 0, w, .12, d, 0x8a5a38); this.flatRoof(w, d, h2); this.facade(w, z, h2, 2, 0);
    // sacada
    this.solid(0, h + .02, z + 1.5, w, .14, 3, FLOOR); for (let i = 0; i <= 22; i++) this.g.box(-x + .1 + (w - .2) * i / 22, h + .5, z + 2.9, .07, .9, .07, 0x775338); this.solid(0, h + 1, z + 2.9, w, .1, .12, 0x775338); this.col(0, h + .5, z + 2.9, w, 1, .1);
    // bar
    this.solid(4.9, F + .55, -1, .8, 1.1, 8, 0x7c4526, g); g.box(4.85, F + 1.13, -1, 1, .08, 8.2, 0xa8703f); this.shelf(7.15, -1, F, 8, 1, 2.7); g.box(6.95, F + 2, -1, .06, 1, 2.4, 0xb9b8aa);
    for (let i = 0; i < 5; i++) this.stool(4, -4 + i * 1.5, F);
    for (const [a, b] of [[-3, 3.4], [1, 2.6], [-2.6, -1], [1, -2.8]]) { this.table(a, b, F); this.chair(a - .5, b + .85, F, Math.PI); this.chair(a + .5, b - .85, F); this.chair(a + 1.25, b, F, -1.6); }
    g.box(-1, F + .02, 3, 5, .015, 3.4, 0x8d3527); // tapete
    g.box(-3.6, F + .7, -6, 1.7, 1.4, .6, 0x5e2f1c); g.box(-3.6, F + .78, -5.6, 1.6, .1, .3, 0xeee6d2); this.col(-3.6, F + .7, -5.9, 1.7, 1.4, .8); // piano
    for (const s of [-.3, .3]) g.box(1 + s * 1.2, F + 2.5, -6.36, .5, .07, .07, 0xe8dcc0, ''); g.box(1, F + 2.4, -6.34, .22, .35, .12, 0xe8dcc0); this.lantern(3.9, h - .6, 1, g); this.lantern(-2, h - .6, 1, g);
    this.barrel(6.6, 5.2, F, g);
    this.bed(4, -4.6, h + .16); this.bed(6.4, -4.6, h + .16, 0x3f5f7c); this.table(4.8, 2.8, h + .16, 1.4, .8);
    this.spot(-3, F + .84, 3.4); this.spot(1, F + .84, -2.8); this.spot(5.7, F, 3); this.spot(4.8, h + 1.02, 2.8); this.spot(-2, h + .16, 1); this.spot(0, h + .16, -4);
  }
  store(sign, kind) {
    const w = 9 + this.r.int(0, 1), d = 9, h = 3.5, F = this.shell(w, d, h); this.porch(w, 2.4, d / 2, 3.1); this.flatRoof(w, d, h); this.facade(w, d / 2, h, 2.1, sign); const g = this.gi;
    if (kind === 'xerife') { // cela com grade
      for (let i = 0; i < 14; i++) g.box(-w / 2 + .3 + i * .28, F + 1.4, -1, .05, 2.8, .05, IRON); this.col(-w / 2 + 2, F + 1.4, -1, 3.8, 2.8, .1); this.bed(-w / 2 + 1, -3, F, 0x6a6a60); this.table(1.6, 1, F); this.chair(1.6, .1, F); this.shelf(w / 2 - .4, -1.5, F, 3, 1); this.spot(1.6, F + .84, 1); this.spot(-w / 2 + 2.4, F, -2.6); this.spot(3, F, 3);
    } else if (kind === 'banco') { this.solid(0, F + .6, -.6, w - 2.4, 1.2, .6, 0x7c4526, g); for (let i = 0; i < 16; i++) g.box(-w / 2 + 1.4 + i * (w - 2.8) / 15, F + 1.7, -.6, .04, 1, .04, 0xb08a3a); this.solid(1.4, F + .8, -3.7, 1.5, 1.6, 1.1, 0x55565c, g); g.cyl(1.4, F + .8, -3.12, .22, .22, .05, 0xb08a3a); this.spot(-1.5, F, -2.6); this.spot(3, F, -2.8); this.spot(-3, F, 2.5); }
    else { this.solid(1, F + .5, -1.6, 4.4, 1, .7, 0x7c4526, g); this.shelf(0, -d / 2 + .35, F, 3, 0, 2.3); this.shelf(-w / 2 + .4, 0, F, 4, 1); this.crate(3.4, 2.6, .8, F, g); this.barrel(-2.6, 2.8, F, g); this.barrel(-3.3, 2.4, F, g); this.spot(1, F + 1, -1.6); this.spot(-1, F, 1.4); this.spot(3, F, -3.2); }
  }
  house() {
    const w = 7 + this.r.int(0, 2), d = 7 + this.r.int(0, 1), h = 3, F = this.shell(w, d, h, { trim: this.r.pick([RED, TRIM, 0x4d6b62]) }), g = this.gi; this.porch(w, 2, d / 2, 2.8); this.gable(w, d, h + .1, 1.9);
    this.bed(-w / 2 + .9, -d / 2 + 1.4, F, this.r.pick([0x9c4a35, 0x3f5f7c, 0x7c7a3f])); this.table(1, .3, F, 1.5, .9); this.chair(1, 1.15, F, Math.PI); this.chair(1, -.6, F); this.solid(w / 2 - .7, F + .5, d / 2 - 1.2, .8, 1, .8, IRON, g); g.cyl(w / 2 - .7, F + 1, d / 2 - 1.2, .1, .1, 1.8, IRON, 6); g.box(0, F + .02, 1.5, 2.4, .015, 1.6, 0x8d3527);
    this.spot(1, F + .84, .3); this.spot(-w / 2 + 1.2, F, d / 2 - 1.2); if (this.r() < .5) this.spot(.2, F, -d / 2 + .9);
  }
  church() {
    const w = 10, d = 17, h = 5, pal = [0xdccbab, 0xd2bf9d, 0xe3d4b8, 0xc9b491]; const F = this.shell(w, d, h, { pal, trim: 0x7a4a2c, door: 1.8 }), g = this.gi;
    this.gable(w, d, h + .1, 3.6, 0xb49c80, .5, 0xd8c6a6); for (let i = 0; i < 2; i++) this.solid(0, .08 + i * .08, d / 2 + 1.3 - i * .5, 3.4 - i * .4, .16 + i * .16, 1, 0x8d5c38);
    for (const G of [this.g, this.far]) { G.box(0, 9, d / 2 - 1.7, 3, 6, 3, 0xdccbab); G.loft([{ p: [0, 12, d / 2 - 1.7], rx: 2.7, col: 0xb49c80 }, { p: [0, 16.4, d / 2 - 1.7], rx: .06, col: 0xb49c80 }], 4); G.box(0, 17.3, d / 2 - 1.7, .14, 2, .14, 0x5e3820); G.box(0, 17.6, d / 2 - 1.7, 1, .14, .14, 0x5e3820); }
    for (const a of [-1.51, 1.51]) this.g.box(a, 10.4, d / 2 - 1.7, .06, 1.5, 1.1, 0x3c2b22); this.g.box(0, 10.4, d / 2 - .18, 1.1, 1.5, .06, 0x3c2b22); this.sign(1, 0, 4.1, d / 2 + .12, 2.6, .6);
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { const z = 4 - i * 2; g.box(s * 2.6, F + .45, z, 3, .08, .5, 0x8c5f40); g.box(s * 2.6, F + .75, z + .28, 3, .7, .07, 0x7c4a2a); for (const q of [-1.3, 1.3]) g.box(s * 2.6 + q, F + .22, z, .08, .45, .45, 0x6b3f24); this.col(s * 2.6, F + .5, z + .1, 3, 1, .6); }
    this.solid(0, F + .12, -7, 8, .24, 2.6, 0x8d5c38, g); g.box(0, F + .8, -7, 2.2, 1.1, .8, 0xe8dcc4); this.col(0, F + .7, -7, 2.2, 1.2, .8); g.box(0, F + 3, -8.3, .18, 2.2, .1, 0x5e3820); g.box(0, F + 3.4, -8.3, 1.2, .18, .1, 0x5e3820);
    this.spot(0, F, 2); this.spot(-3, F + .24, -6.6); this.spot(3, F + .24, -6.6); this.spot(0, F, -4.6);
    for (let i = 0; i < 9; i++) { const x = 9 + (i % 3) * 2.2, z = -5 + Math.floor(i / 3) * 3; this.g.box(x, .55, z, .12, 1.1, .1, 0xe4dcc8); this.g.box(x, .75, z, .6, .12, .1, 0xe4dcc8); } this.fence(7.5, -7, 15, -7); this.fence(15, -7, 15, 4);
  }
  hospital() {
    const w = 13, d = 11, h = 3.8, pal = [0xc9bda4, 0xbdae92, 0xd2c8b0]; const F = this.shell(w, d, h, { pal, trim: 0x4d6b62, door: 1.8 }); this.porch(w, 2.4, d / 2, 3.2); this.flatRoof(w, d, h); this.facade(w, d / 2, h, 2.4, 2, pal);
    for (const a of [-5, -2.4, 2.4, 5]) this.bed(a, -3.8, F, 0xd8d2c2); for (const a of [-5.2, 5.2]) this.bed(a, 1.2, F, 0xd8d2c2); this.table(0, -.4, F, 2, .9); this.shelf(0, -5.1, F, 2.2, 0, 2.2); this.wallScreen(-3.7); this.wallScreen(3.7);
    this.spot(0, F + .84, -.4); this.spot(-3.4, F, 3.4); this.spot(3.6, F, 3.2); this.spot(3.7, F, -4.6);
  }
  wallScreen(x) { this.solid(x, 1.2, -3.8, .06, 1.7, 2, 0xe0d8c4, this.gi); }
  stable() {
    const w = 12, d = 14, h = 4, pal = [0x8f3f2a, 0x823725, 0x9a4a30]; const F = this.shell(w, d, h, { pal, trim: PALE, door: 3.2, noSide: 1 }); this.gable(w, d, h + .1, 3, ROOF, .6, 0x8f3f2a); this.sign(7, 0, 3.35, d / 2 + .14, 4.4, .7); const g = this.gi;
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { this.solid(s * 4.5, F + .7, -4 + i * 3.4, 2.8, 1.4, .12, 0x7e573b, g); g.box(s * 4.6, F + .2, -5.4 + i * 3.4, 2, .3, 1.4, 0xd9a94a); }
    this.hay(3.6, 5, F); this.hay(4.6, 5.1, F); this.hay(4, 5, F + .75); this.spot(0, F, -4); this.spot(-4.6, F, 5); this.spot(0, F, 1);
  }
  sacks(x, z, y = 0, g = this.g) { for (const [a, b, c, r] of [[0, 0, 0, .2], [.5, .1, 0, -.3], [.24, .05, .26, .1]]) { g.push(x + a, y + c, z + b, 0, r); const k = g.kind; g.kind = 0; g.loft([{ p: [0, .0, 0], rx: .22, ry: .16, col: 0xcbb084 }, { p: [0, .1, 0], rx: .3, ry: .21, col: 0xcbb084 }, { p: [0, .22, 0], rx: .27, ry: .19, col: 0xd6bd92 }, { p: [0, .3, 0], rx: .14, ry: .1, col: 0xd6bd92 }], 8); g.kind = k; g.pop(); } this.col(x + .25, y + .25, z, 1, .5, .5); }
  logs(x, z, k = 0) { const g = this.g; g.push(x, 0, z, 0, k); for (let r = 0; r < 3; r++) for (let i = 0; i < 5 - r; i++) g.rod((i - (4 - r) / 2) * .24, .12 + r * .21, -.55, .55, .12, r & 1 ? 0x8a5c38 : 0x7a4c2c, 7); g.pop(); this.col(x, .35, z, 1.3, .7, 1.2); }
  rocker(x, z, y, r = 0) { const g = this.g; g.push(x, y, z, 0, r); g.box(0, .44, 0, .52, .05, .5, 0x94582f); for (const s of [-.24, .24]) { g.box(s, .07, 0, .05, .05, .95, 0x6e3f22); g.box(s, .28, .2, .05, .42, .05, 0x7c4a2a); g.box(s, .62, -.24, .05, 1.1, .05, 0x7c4a2a); g.box(s, .66, .0, .06, .04, .5, 0x94582f); } for (const a of [-.14, 0, .14]) g.box(a, .82, -.25, .06, .6, .03, 0x8c5f40); g.box(0, 1.15, -.25, .52, .12, .05, 0x94582f); g.pop(); this.col(x, y + .5, z, .55, 1, .6); }
  hitch(x, z, w = 3) { const g = this.g; for (const s of [-w / 2, w / 2]) { g.box(x + s, .55, z, .15, 1.15, .15, 0x775338); this.col(x + s, .5, z, .2, 1, .2); } g.box(x, 1, z, w + .5, .13, .13, 0x8a5a38); this.col(x, 1, z, w + .5, .13, .13); }
  hay(x, z, y = 0, g = this.g) { const R = () => this.r() - .5; g.box(x, y + .37, z, .99, .74, .8, 0xd9a645, 'xX'); g.box(x, y + .37, z, 1.05, .66, .72, 0xe3b659); for (const a of [-.25, .25]) g.box(x + a, y + .37, z, .035, .765, .825, 0x8a5a2a); for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1, a = R(), b = R(), l = .07 + this.r() * .13, tp = i % 3 === 0, p = tp ? [x + a, y + .74, z + b * .76] : i % 3 === 1 ? [x + a, y + .37 + b * .7, z + s * .4] : [x + s * .525, y + .37 + b * .6, z + a * .7], q = tp ? [R() * l * 2, l, R() * l * 2] : i % 3 === 1 ? [R() * l * 2, R() * l, s * l] : [s * l, R() * l, R() * l * 2], w = .008; const t = [p[0] + q[0], p[1] + q[1], p[2] + q[2]]; g.tri([p[0] - w, p[1] - w, p[2]], [p[0] + w, p[1] + w, p[2]], t, 0xf0cc74); g.tri([p[0] + w, p[1] + w, p[2]], [p[0] - w, p[1] - w, p[2]], t, 0xf0cc74); } this.col(x, y + .37, z, 1.05, .74, .8); }
  range() { // estande de tiro: armas raras
    const w = 12, d = 8, h = 3.6; const F = this.shell(w, d, h, { door: 1.8 }); this.porch(w, 2.4, d / 2, 3.1); this.flatRoof(w, d, h); this.facade(w, d / 2, h, 2.1, 8); const g = this.gi;
    this.solid(-1, F + .5, -.8, 6, 1, .7, 0x7c4526, g); this.shelf(-w / 2 + .4, -1, F, 4, 1); for (let i = 0; i < 4; i++) { g.box(-2.6 + i * 1.2, F + 1.8, -3.86, .07, 1.5, .08, 0x5c3a22); g.box(-2.6 + i * 1.2, F + 1.9, -3.8, .04, .9, .06, IRON); }
    this.spot(-2.5, F + 1, -.8, 1); this.spot(.6, F + 1, -.8, 1); this.spot(4.6, F, -2.6, 1); this.spot(3.6, F, 2.4);
    this.fence(-w / 2, -5, -w / 2, -30); this.fence(w / 2, -5, w / 2, -30); this.solid(0, .5, -8, w - 2, 1, .4, 0x8c5f40);
    for (let i = 0; i < 4; i++) { const x = -4.2 + i * 2.8, z = -18 - (i % 3) * 5; this.g.box(x, .7, z, .14, 1.4, .14, 0x775338); this.g.push(x, 1.7, z + .1, Math.PI / 2); this.g.cyl(0, 0, 0, .62, .62, .08, 0xe8dcc4, 12); this.g.cyl(0, .02, 0, .4, .4, .08, 0xa03020, 12); this.g.cyl(0, .04, 0, .16, .16, .08, 0xe8dcc4, 8); this.g.pop(); this.col(x, 1.1, z, 1, 2.2, .2); }
    for (let i = 0; i < 4; i++) this.hay(-4 + i * 2.6, -31);
  }
  tower() { const G = [this.g, this.far]; for (const g of G) { for (const a of [-1.5, 1.5]) for (const b of [-1.5, 1.5]) g.box(a, 3.4, b, .26, 6.8, .26, 0x6b4028); g.box(0, 6.8, 0, 4.4, .2, 4.4, 0x7e573b); g.cyl(0, 6.9, 0, 1.85, 1.75, 3.1, 0x945c3c, 12); g.loft([{ p: [0, 10, 0], rx: 2.15, col: 0x7a4a38 }, { p: [0, 11.3, 0], rx: .1, col: 0x7a4a38 }], 12); } for (const y of [2, 4.4]) for (const s of [-1.5, 1.5]) { this.g.box(0, y, s, 3, .14, .12, 0x775338); this.g.box(s, y, 0, .12, .14, 3, 0x775338); } for (const y of [7.4, 9.2]) this.g.cyl(0, y, 0, 1.87, 1.87, .1, IRON, 12, false); for (const a of [-1.5, 1.5]) for (const b of [-1.5, 1.5]) this.col(a, 3.4, b, .3, 6.8, .3); this.col(0, 8.6, 0, 3.4, 3.6, 3.4); }
  windmill() { for (const g of [this.g, this.far]) { for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) g.loft([{ p: [a * 1.2, 0, b * 1.2], rx: .1, col: 0x6b4028 }, { p: [a * .25, 9, b * .25], rx: .08, col: 0x6b4028 }], 4); for (let i = 0; i < 14; i++) { const t = i / 14 * Math.PI * 2; g.push(0, 9.3, .5, 0, 0, t); g.quad([-.12, .4, 0], [.12, .4, 0], [.34, 2, .12], [-.34, 2, -.02], 0x9a8a78); g.quad([-.34, 2, -.02], [.34, 2, .12], [.12, .4, 0], [-.12, .4, 0], 0x8a7a68); g.pop(); } g.box(0, 9.3, -1.2, .06, .9, 1.3, 0x9a8a78); } for (let i = 1; i < 5; i++) { const s = 2.4 * (1 - i * .16); this.g.box(0, i * 1.9, s / 2, s, .08, .08, 0x775338); this.g.box(0, i * 1.9, -s / 2, s, .08, .08, 0x775338); this.g.box(s / 2, i * 1.9, 0, .08, .08, s, 0x775338); this.g.box(-s / 2, i * 1.9, 0, .08, .08, s, 0x775338); } this.col(0, 4, 0, 1.6, 8, 1.6); }
  pole() { this.g.box(0, 3.2, 0, .24, 6.4, .24, 0x775338); this.g.box(0, 6, 0, 2.2, .16, .16, 0x775338); this.lantern(.9, 5.6, 0); this.g.box(.9, 5.85, 0, .03, .3, .03, IRON); this.col(0, 3.2, 0, .3, 6.4, .3); this.far.box(0, 3.2, 0, .24, 6.4, .24, 0x775338); }
  trough() { const g = this.g; g.box(0, .5, 0, 2.2, .12, .7, 0x775338); for (const s of [-.33, .33]) g.box(0, .72, s, 2.2, .4, .07, 0x8a5a38); for (const s of [-1.07, 1.07]) g.box(s, .6, 0, .08, .9, .76, 0x775338); g.box(0, .8, 0, 2.04, .02, .6, 0x55645a); this.col(0, .5, 0, 2.2, 1, .7); }
  well() { // poço de pedra: três fiadas de blocos, borda grossa, telhadinho de tábuas, sarilho com corda e balde
    const g = this.g, R = g.rand, T = Math.PI * 2, PED = [0xa39078, 0x8f7c68, 0xb09c82, 0x7f6f60, 0x9a8069], kd = g.kind; g.kind = K.cimento;
    for (let f = 0; f < 3; f++) for (let i = 0; i < 12; i++) { const a = (i + (f % 2) * .5) / 12 * T, h = .29, w = .53 + R() * .05; g.push(Math.cos(a) * .98, .13 + f * .285, Math.sin(a) * .98, (R() - .5) * .04, -a + Math.PI / 2, (R() - .5) * .05); g.box(0, 0, 0, w, h - .012, .27 + R() * .06, PED[R() * 5 | 0]); g.pop(); }
    for (let i = 0; i < 10; i++) { const a = (i + .3) / 10 * T; g.push(Math.cos(a) * .97, .93, Math.sin(a) * .97, 0, -a + Math.PI / 2, (R() - .5) * .03); g.box(0, 0, 0, .64, .13, .43, i % 2 ? 0xb8a58a : 0xa8957c); g.pop(); }
    for (let i = 0; i < 9; i++) { const a = i / 9 * T + .2, q = 1.28 + R() * .16; g.push(Math.cos(a) * q, .02, Math.sin(a) * q, 0, R() * 3, 0); g.box(0, 0, 0, .34 + R() * .2, .08, .28, PED[R() * 5 | 0]); g.pop(); }
    g.loft([{ p: [0, .2, 0], rx: .84, col: 0x3a322b }, { p: [0, .9, 0], rx: .84, col: 0x5a4d41 }], 14, false, true); g.kind = 0;
    { const p = i => { const a = i / 14 * T; return [Math.cos(a) * .85, .5, Math.sin(a) * .85]; }; for (let i = 0; i < 14; i++) g.tri([0, .5, 0], p(i + 1), p(i), i % 3 ? 0x3f4c45 : 0x4a5850); }
    for (const s of [-1, 1]) { g.box(0, 1.45, s * 1.16, .17, 2.9, .17, 0x6e4a32); g.box(0, .12, s * 1.16, .34, .24, .3, 0x5c3d29); for (const q of [-1, 1]) { g.push(q * .3, 2.5, s * 1.16, 0, 0, q * .8); g.box(0, 0, 0, .09, .8, .09, 0x7a5338); g.pop(); } g.box(0, 2.72, s * 1.16, 1.5, .1, .11, 0x664532); }
    g.box(0, 2.98, 0, .13, .13, 2.75, 0x5c3d29); g.rod(0, 1.72, -1.2, 1.2, .085, 0x7f5a3c, 8); g.rod(0, 1.72, -.26, .26, .135, 0xb99a68, 9); for (let i = 0; i < 5; i++) g.rod(0, 1.72, -.24 + i * .105, -.2 + i * .105, .15, 0xd0b27c, 9);
    g.rod(0, 1.72, 1.2, 1.42, .03, 0x4c4a4e, 6); g.box(0, 1.56, 1.42, .05, .36, .05, 0x4c4a4e); g.rod(0, 1.4, 1.4, 1.62, .038, 0x8c6142, 6);
    g.cyl(.14, 1.24, 0, .014, .014, .48, 0xc8a870, 5); g.cyl(.14, .96, 0, .13, .17, .28, 0x8c6142, 9, false); g.cyl(.14, .97, 0, .12, .12, .02, 0x4a3424, 9); for (const y of [1.0, 1.17]) g.cyl(.14, y, 0, .148 + (y - 1) * .15, .152 + (y - 1) * .15, .03, 0x4c4a4e, 9, false); for (const s of [-1, 1]) { g.push(.14, 1.29, s * .08, s * -.75, 0, 0); g.box(0, 0, 0, .014, .24, .014, 0x4c4a4e); g.pop(); }
    for (const s of [-1, 1]) { g.push(0, 3.08, 0, 0, 0, -s * .62); for (let i = 0; i < 4; i++) for (let k = 0; k < 7; k++) { const w = 2.9 / 7; g.box(s * (.2 + i * .33), .02 + (3 - i) * .018 + R() * .012, -1.45 + (k + .5) * w + (R() - .5) * .02, .4 + R() * .05, .035, w - .02, WOOD[R() * 5 | 0]); } g.box(s * .72, -.035, 0, 1.4, .05, 2.6, 0x5c3d29); g.pop(); }
    g.box(0, 3.13, 0, .2, .06, 3, 0x664532); g.kind = kd; this.col(0, .5, 0, 2.3, 1, 2.3); for (const s of [-1, 1]) this.col(0, 1.5, s * 1.16, .2, 3, .2); }
  wagon() { const g = this.g; g.box(0, 1, 0, 3.4, .12, 1.5, 0x8a5a38); for (const s of [-.75, .75]) for (const y of [1.2, 1.5]) g.box(0, y, s, 3.4, .24, .07, 0x945c3c); for (const s of [-1.7, 1.7]) g.box(s, 1.35, 0, .07, .6, 1.5, 0x945c3c); g.box(2.8, .8, 0, 2.2, .1, .1, 0x775338); for (const x of [-1.1, 1.1]) for (const s of [-.95, .95]) { for (let i = 0; i < 12; i++) { g.push(x, .6, s, 0, 0, i * Math.PI / 6); g.box(0, .58, 0, .34, .1, .09, 0x5e3820); if (i < 6) g.box(0, 0, 0, .06, 1.1, .05, 0x775338); g.pop(); } } this.col(0, .85, 0, 3.4, 1.7, 1.9); }
  galpao() { // galpão do duelo de segunda chance
    const w = 14, d = 22, h = 4.6, F = 0; for (let i = 0; i < 37; i++) this.g.box(0, .01, -d / 2 + .3 + i * .594, w, .02, .56, i % 2 ? 0xc89858 : 0xc08f50, 'y'); this.col(0, -.5, 0, w, 1, d);
    const op = [-7, 0, 7].map(u => [u - .7, u + .7, 2.6, 3.7, TRIM]); this.wall('z', w / 2, -d / 2, d / 2, F, h, op, WOOD, -1); this.wall('z', -w / 2, -d / 2, d / 2, F, h, op, WOOD, 1); this.wall('x', d / 2, -w / 2, w / 2, F, h, [], WOOD, -1); this.wall('x', -d / 2, -w / 2, w / 2, F, h, [], WOOD, 1); this.gable(w, d, h, 2.4);
    for (const z of [-10.6, -3.6, 3.6, 10.6]) { this.g.box(0, h - .1, z, w, .28, .28, 0x745038); if (Math.abs(z) < 9) this.lantern(0, h - .6, z); for (const s of [-w / 2 + .2, w / 2 - .2]) this.g.box(s, h / 2, z, .28, h, .28, 0x745038); }
    // metade do galpão espelhada na outra: os dois lados têm a mesma cobertura
    for (const s of [1, -1]) {
      for (const [x, z, t, y] of [[-2.9, 2.7, 1.5], [3.3, 5, 1.6], [-5.8, 6.6, 1.7], [-5.8, 6.6, 1.2, 1.7], [-4.2, 7.1, 1.35], [5.9, 1.3, 1.5], [1.4, 9.7, 1.6]]) this.crate(x * s, z * s, t, y || 0);
      this.barrel(4.8 * s, 5.3 * s); this.barrel(6.2 * s, 2.6 * s); this.barrel(-1.7 * s, 2.9 * s); this.hay(5.9 * s, 9.9 * s); this.hay(5.9 * s, 9.9 * s, .75); this.hay(4.6 * s, 10.2 * s);
    }
  }
  wagonAt(x, z) { this.at(x, 0, z, 0, () => this.wagon()); }
}
export const PAL = { WOOD, TRIM, IRON };
