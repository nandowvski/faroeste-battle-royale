// Construções de madeira do faroeste: paredes de tábuas, varandas, interiores com móveis e pontos de loot.
import { G, THREE, K } from './geo.js';
import { rng } from './util.js';
import { monta } from './moveis.js';

const WOOD = [0x9c6e4a, 0x8c6142, 0x7e553a, 0x966a4c, 0x866048], ROOF = 0x84695a, TRIM = 0x664532, FLOOR = 0xa4774f, RED = 0x7d3a2b, PALE = 0xd8c6a6, IRON = 0x4c4a4e;
// madeiras das casas: crua, gasta de sol, mel, tinta azul desbotada, tinta verde desbotada, creme
const MADEIRAS = [WOOD, [0x9a8c7a, 0x8d8070, 0xa69886, 0x857866], [0xb58452, 0xa87848, 0xc09060, 0x9c6d40], [0x7d8f96, 0x708289, 0x8b9ca1, 0x768a90], [0x8b9474, 0x7f8868, 0x98a07f], [0xcdbb98, 0xc1ae8a, 0xd6c6a6]];
export const SIGNS = ['SALOON', 'IGREJA', 'HOSPITAL', 'XERIFE', 'BANCO', 'ARMAZÉM', 'HOTEL', 'ESTÁBULO', 'ESTANDE DE TIRO', 'BARBEARIA', 'FERREIRO', 'CORREIO', 'USINA DE LUZ'];

// Um lugar no mundo onde se constrói: guarda malhas (perto, longe, interior), colisores e loot.
export class Site {
  constructor(seed) { this.r = rng(seed); this.g = new G(this.r); this.far = new G(rng(seed + 1)); this.gi = new G(rng(seed + 2)); this.gv = new G(rng(seed + 3)); this.raios = []; this.fiosL = []; for (const g of [this.g, this.far, this.gi]) g.kind = 1; this.signs = []; this.pecas = []; this.lamps = []; this.cols = []; this.loot = []; this.builds = []; this.vidros = []; }
  at(x, y, z, k, fn) {
    const o = this.o, c = [1, 0, -1, 0], s = [0, 1, 0, -1];
    const K = ((o ? o.k : 0) + k + 8) % 4, P = o ? this.w(x, y, z) : [x, y, z];
    this.o = { x: P[0], y: P[1], z: P[2], k: K, c: c[K], s: s[K] };
    for (const g of [this.g, this.far, this.gi, this.gv]) { g.stack.push(g.m); g.m = new THREE.Matrix4().makeRotationY(K * Math.PI / 2).setPosition(P[0], P[1], P[2]); }
    fn(); for (const g of [this.g, this.far, this.gi, this.gv]) g.pop(); this.o = o;
  }
  w(x, y, z) { const o = this.o; return [o.x + x * o.c + z * o.s, o.y + y, o.z - x * o.s + z * o.c]; }
  col(x, y, z, sx, sy, sz, soft = 0) {
    const p = this.w(x, y, z), odd = this.o.k & 1, a = (odd ? sz : sx) / 2, b = (odd ? sx : sz) / 2;
    this.cols.push({ x0: p[0] - a, x1: p[0] + a, y0: p[1] - sy / 2, y1: p[1] + sy / 2, z0: p[2] - b, z1: p[2] + b, soft });
  }
  // caixa sólida: g = detalhe perto, gi = interior
  solid(x, y, z, sx, sy, sz, c, g = this.g, skip = '') { g.box(x, y, z, sx, sy, sz, c, skip); this.col(x, y, z, sx, sy, sz); if (g === this.g && sx * sy * sz > 1.2) this.far.box(x, y, z, sx, sy, sz, c, 'y'); }
  spot(x, y, z, rare = 0, tall = 0) { const p = this.w(x, y, z); this.loot.push({ x: p[0], y: p[1], z: p[2], rare, tall }); }
  // móvel ou objeto realista (js/moveis.js): r gira, e escala, fora = aparece de longe
  p(n, x, y, z, r = 0, e = 1, o = {}) { const P = this.w(x, y, z); this.pecas.push({ n, m: monta(P[0], P[1], P[2], this.o.k * Math.PI / 2 + r, e, o.rx, o.rz), b: o.fora ? -1 : this.builds.length - 1, alc: o.alc, x: P[0], y: P[1], z: P[2] }); return this; }
  sign(i, x, y, z, w, h) { this.signs.push({ i, m: this.g.m.clone(), x, y, z, w, h }); }

  // parede reta de verdade: miolo grosso, tábuas em relevo por fora, forro por dentro. axis 'x' ou 'z', em (fixo), de a até b, com aberturas [u0,u1,y0,y1]
  // o.liso: sem relevo nem colisor extra; o.t: grossura; o.ripa: tábua em pé com mata-junta (senão, tábuas deitadas uma sobre a outra)
  wall(axis, fixed, a, b, y0, y1, ops, pal, flip = 1, o = {}) {
    const t = o.t ?? .28, W = .36, ripa = o.ripa ?? this.ripa, X = axis === 'x';
    // quatro pontos [u, v, afastamento] numa das faces, sempre virados para fora dela
    const face = (g, s, q, c, k) => { const p = q.map(([u, v, d]) => X ? [u, v, fixed + s * (t / 2 + d)] : [fixed + s * (t / 2 + d), v, u]); if (X !== (s > 0)) p.reverse(); g.quad(...p, c, k); };
    const bloco = (g, s, u0, u1, v0, v1, d0, d1, c, k, pontas = 1) => { face(g, s, [[u0, v0, d1], [u1, v0, d1], [u1, v1, d1], [u0, v1, d1]], c, k); if (!pontas) return; face(g, s, [[u0, v0, d0], [u0, v0, d1], [u0, v1, d1], [u0, v1, d0]], c, k * .9); face(g, s, [[u1, v0, d1], [u1, v0, d0], [u1, v1, d0], [u1, v1, d1]], c, k * .9); };
    const acaso = (i, n = 1) => Math.abs(Math.sin(i * 91.7 + n * 37.3 + fixed * 13.1 + a)) * 7 % 1;
    const rect = (u0, u1, v0, v1) => {
      if (u1 - u0 < .02 || v1 - v0 < .02) return;
      const c = (u0 + u1) / 2, h = v1 - v0, m = (v0 + v1) / 2;
      X ? this.col(c, m, fixed, u1 - u0, h, t) : this.col(fixed, m, c, t, h, u1 - u0);
      for (const s of [1, -1]) face(this.far, s, [[u0, v0, 0], [u1, v0, 0], [u1, v1, 0], [u0, v1, 0]], pal[0], s * flip > 0 ? .95 : .78);
      const fora = flip, g = this.g; face(g, fora, [[u0, v0, 0], [u1, v0, 0], [u1, v1, 0], [u0, v1, 0]], 0x3a2214, .8);
      if (ripa) for (let i = Math.floor(u0 / W); i * W < u1; i++) { const p = Math.max(u0, i * W + .012), q = Math.min(u1, i * W + W - .012), R = acaso(i); if (q - p > .03) bloco(g, fora, p, q, v0, v1, 0, .018 + R * .02, pal[Math.floor(R * pal.length)], .84 + acaso(i, 2) * .3); if (i * W > u0 + .03 && i * W < u1 - .03) bloco(g, fora, i * W - .042, i * W + .042, v0, v1, 0, .075, pal[Math.floor(acaso(i, 3) * pal.length)], .8 + acaso(i, 4) * .25); }
      else { const A = .23; for (let j = Math.floor(v0 / A); j * A < v1; j++) { const p = Math.max(v0, j * A), q = Math.min(v1, j * A + A); if (q - p < .03) continue; const f = (q - p) / A, D = v => .078 - .062 * (v - j * A) / A; let u = u0; for (let n = 0; u < u1 - .01; n++) { const L = 2.2 + acaso(j, n + 5) * 2.6, e = u1 - u - L < .7 ? u1 : u + L, R = acaso(j, n + 9), k = .84 + R * .28, cor = pal[Math.floor(acaso(j, n + 13) * pal.length)], z = R * .008; face(g, fora, [[u + .006, p, D(p) + z], [e - .006, p, D(p) + z], [e - .006, q, D(q) + z], [u + .006, q, D(q) + z]], cor, k); if (f > .3) face(g, fora, [[u, p, .0], [e, p, .0], [e, p, D(p) + z], [u, p, D(p) + z]], cor, k * .62); u = e; } } }
      if (o.liso) return face(g, -flip, [[u0, v0, 0], [u1, v0, 0], [u1, v1, 0], [u0, v1, 0]], pal[0], .8);
      for (let i = Math.floor(u0 / W); i * W < u1; i++) { const p = Math.max(u0, i * W), q = Math.min(u1, i * W + W - .022); if (q - p < .03) continue; const R = acaso(i, 6); face(g, -flip, [[p, v0, .01], [q, v0, .01], [q, v1, .01], [p, v1, .01]], pal[Math.floor(R * pal.length)], .70 + R * .22); }
      face(g, -flip, [[u0, v0, 0], [u1, v0, 0], [u1, v1, 0], [u0, v1, 0]], 0x2e1a0f, .8);
    };
    let u = a;
    for (const o of [...ops].sort((p, q) => p[0] - q[0])) {
      rect(u, o[0], y0, y1); rect(o[0], o[1], y0, o[2]); rect(o[0], o[1], o[3], y1); u = o[1];
      const c = (o[0] + o[1]) / 2, w = o[1] - o[0], hh = o[3] - o[2], vm = (o[2] + o[3]) / 2, door = o[2] <= y0 + .05, F = o[4] ?? TRIM, T = t + .24;
      const bx = (g, uc, v, su, sv, st, col, out = 0) => X ? g.box(uc, v, fixed + out * flip, su, sv, st, col) : g.box(fixed + out * flip, v, uc, st, sv, su, col);
      // caixilho fundo, verga com pingadeira e peitoril apoiado em mãos de madeira
      for (const s of [o[0] - .06, o[1] + .06]) { bx(this.g, s, vm, .16, hh, T, F); bx(this.far, s, vm, .16, hh, T, F); }
      bx(this.g, c, o[3] + .08, w + .34, .2, T + .04, F); bx(this.g, c, o[3] + .21, w + .5, .07, .24, F, t / 2 + .1); bx(this.far, c, o[3] + .1, w + .4, .26, T + .04, F);
      if (!door) {
        if (!this.semVidro && o.vidro !== false) { const p = X ? this.w(c, vm, fixed) : this.w(fixed, vm, c); this.vidros.push({ x: p[0], y: p[1], z: p[2], e: X === !(this.o.k & 1) ? 0 : 1, w: w - .1, h: hh - .1 }); }
        bx(this.g, c, o[2] - .05, w + .42, .11, T + .16, F); for (const s of [-w * .36, w * .36]) bx(this.g, c + s, o[2] - .19, .1, .18, .16, F, t / 2 + .09);
        bx(this.g, c, vm, .06, hh, .08, F); bx(this.g, c, vm, w, .06, .08, F); for (const s of [o[0] + .04, o[1] - .04]) bx(this.g, s, vm, .05, hh, .1, F); for (const v of [o[2] + .03, o[3] - .03]) bx(this.g, c, v, w, .05, .1, F);
        // venezianas abertas, com travessas em relevo
        if (this.venez && w < 1.4) for (const s of [-1, 1]) { const q = c + s * (w / 2 + .14 + .27), of = t / 2 + .13; if (q - .28 < a + .2 || q + .28 > b - .2) continue; bx(this.g, q, vm, .5, hh + .04, .05, F, of); for (const v of [o[2] + .12, vm, o[3] - .12]) bx(this.g, q, v, .5, .11, .05, F, of + .04); for (const e of [-.21, .21]) bx(this.g, q + e, vm, .08, hh + .04, .05, F, of + .035); }
      } else if (w < 2.2 && !this.semFolha) for (const s of [-1, 1]) { // porta de duas folhas aberta, encostada por dentro
        const L = w / 2 - .02, q = c + s * (w / 2 + .1 + L / 2), of = -(t / 2 + .07); bx(this.g, q, vm - .02, L, hh - .06, .06, F, of); for (const v of [o[2] + .2, vm, o[3] - .25]) bx(this.g, q, v, L - .04, .16, .05, F, of - .045); bx(this.g, q + s * (L / 2 - .1), vm, .05, .16, .05, IRON, of - .09); }
    }
    rect(u, b, y0, y1);
  }
  // água de telhado: E beiral e C cumeeira, da esquerda para a direita de quem olha de fora; telhas em fiadas sobrepostas, tábuas embaixo, caibros e testeira
  agua(E0, E1, C0, C1, o = {}) {
    const th = o.th ?? .13, cor = o.cor ?? ROOF, sub = (a, b) => a.map((v, i) => v - b[i]), tam = v => Math.hypot(...v), un = v => { const l = tam(v); return v.map(q => q / l); }, mais = (a, d, k) => a.map((v, i) => v + d[i] * k);
    const L = tam(sub(E1, E0)), D = tam(sub(C0, E0)), x = un(sub(E1, E0)), sb = un(sub(C0, E0)), n = [x[1] * sb[2] - x[2] * sb[1], x[2] * sb[0] - x[0] * sb[2], x[0] * sb[1] - x[1] * sb[0]], P = (u, v, h) => mais(mais(mais(E0, x, u), sb, v), n, h);
    const g = this.g, F = this.far; F.quad(P(0, 0, .05), P(L, 0, .05), P(L, D, .02), P(0, D, .02), cor, .95); F.quad(P(0, D, -th), P(L, D, -th), P(L, 0, -th), P(0, 0, -th), 0x5c4030, .8); F.quad(P(0, 0, -th), P(L, 0, -th), P(L, 0, .05), P(0, 0, .05), TRIM); F.quad(P(0, D, -th), P(0, 0, -th), P(0, 0, .05), P(0, D, .05), TRIM); F.quad(P(L, 0, -th), P(L, D, -th), P(L, D, .05), P(L, 0, .05), TRIM);
    const m = Math.max(3, Math.round(D / .42)), f = D / m; for (let i = 0; i < m; i++) { let u = 0; for (; u < L - .01;) { const q = L - u < 3.4 ? L : u + 1.4 + this.r() * 1.6, k = .86 + this.r() * .26, e = .062 + this.r() * .014; g.quad(P(u, i * f - (i ? 0 : .05), e), P(q, i * f - (i ? 0 : .05), e), P(q, i * f + f, .012), P(u, i * f + f, .012), cor, k); g.quad(P(u, i * f - (i ? 0 : .05), -.02), P(q, i * f - (i ? 0 : .05), -.02), P(q, i * f - (i ? 0 : .05), e), P(u, i * f - (i ? 0 : .05), e), cor, k * .7); if (u) g.quad(P(u, i * f, 0), P(u, i * f, e), P(u, i * f + f, .012), P(u, i * f + f, 0), cor, .6); u = q; } }
    // forro de tábuas fechado
    const N = Math.max(1, Math.round(D / .3)); for (let i = 0; i < N; i++) { const a = D * i / N, b = D * (i + 1) / N; g.quad(P(0, b, -th), P(L, b, -th), P(L, a, -th), P(0, a, -th), [0x7a5438, 0x6d4a31, 0x845c3d][i * 7 % 3], .8 + this.r() * .2); }
    const cx = (u, v0, v1, h, w, e, c) => { const a = P(u, v0, h), b = P(u, v1, h), y = w / 2, M = (p, i, j) => mais(mais(p, x, i * y), n, j * e / 2), q = (p, r, s, t) => g.quad(p, r, s, t, c); q(M(a, -1, -1), M(a, 1, -1), M(a, 1, 1), M(a, -1, 1)); q(M(b, 1, -1), M(b, -1, -1), M(b, -1, 1), M(b, 1, 1)); q(M(a, 1, -1), M(b, 1, -1), M(b, 1, 1), M(a, 1, 1)); q(M(b, -1, -1), M(a, -1, -1), M(a, -1, 1), M(b, -1, 1)); q(M(b, -1, -1), M(b, 1, -1), M(a, 1, -1), M(a, -1, -1)); q(M(a, -1, 1), M(a, 1, 1), M(b, 1, 1), M(b, -1, 1)); };
    const K_ = Math.max(2, Math.round(L / (o.vao ?? .95))); for (let i = 0; i <= K_; i++) cx(.12 + (L - .24) * i / K_, .06, D - .02, -th - .085, .11, .17, 0x6b4730);
    // tábuas de arremate nas duas pontas e na beirada
    for (const u of [-.035, L + .035]) cx(u, -.05, D, -.06, .07, .3, o.arr ?? TRIM); { const a = P(L / 2, -.03, -.09); const c = o.arr ?? TRIM, y = .13, z = .035, M = (u, i, j) => mais(mais(P(u, -.03, -.09), n, i * y), sb, j * z); void a; g.quad(M(-.07, -1, -1), M(L + .07, -1, -1), M(L + .07, 1, -1), M(-.07, 1, -1), c); g.quad(M(L + .07, -1, 1), M(-.07, -1, 1), M(-.07, 1, 1), M(L + .07, 1, 1), c); g.quad(M(-.07, -1, 1), M(L + .07, -1, 1), M(L + .07, -1, -1), M(-.07, -1, -1), c, .8); }
  }
  // poste de varanda: pé, fuste e capitel, com duas mãos-francesas
  coluna(x, z, y, h, e = 1, d = 1) {
    const g = this.g, c = 0x775338, m = (y + h) / 2; g.box(x, m, z, .2, h - y, .2, c); g.box(x, y + .16, z, .3, .32, .3, 0x6b4a32); g.box(x, y + .36, z, .25, .07, .25, c); g.box(x, h - .1, z, .34, .12, .34, 0x6b4a32); g.box(x, h - .24, z, .27, .08, .27, c); this.far.box(x, m, z, .22, h - y, .22, c);
    for (const s of [e && -1, d && 1]) if (s) this.viga(x + s * .08, h - .78, z, x + s * .62, h - .16, z, .12, c, g); this.col(x, m, z, .24, h - y, .24);
  }
  lantern(x, y, z, g = this.g) { this.lamps.push([...this.w(x, y, z), g === this.gi ? 8.5 : 5.5]); this.p('lampiao2', x, y - .3, z, x * 2.3 + z, 1, { fora: g !== this.gi }); }
  barrel(x, z, y = 0, g = this.g) { this.p('barril2', x, y, z, x * 3.7 + z * 2.1, .94, { fora: g !== this.gi }); this.col(x, y + .43, z, .6, .86, .6); }
  crate(x, z, s = .8, y = 0, g = this.g) { this.p('caixote', x, y, z, (Math.sin(x * 7 + z * 3) > 0 ? 0 : Math.PI / 2) + Math.sin(x * 9) * .08, Math.sin(x * 7 + z * 3) > 0 ? [s / .53, s / .46, s / 1.17] : [s / .53, s / .46, s / 1.17], { fora: g !== this.gi }); this.col(x, y + s / 2, z, s, s, s); }
  fence(x0, z0, x1, z1) {
    const n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / 2.4)), ax = Math.abs(x1 - x0) > Math.abs(z1 - z0);
    for (let i = 0; i <= n; i++) this.g.box(x0 + (x1 - x0) * i / n, .55, z0 + (z1 - z0) * i / n, .16, 1.2, .16, 0x775338);
    for (const y of [.45, .88]) this.g.box((x0 + x1) / 2, y, (z0 + z1) / 2, ax ? Math.abs(x1 - x0) : .08, .12, ax ? .08 : Math.abs(z1 - z0), 0x8a5a38);
    this.col((x0 + x1) / 2, .5, (z0 + z1) / 2, ax ? Math.abs(x1 - x0) : .16, 1, ax ? .16 : Math.abs(z1 - z0)); this.cols.at(-1).cerca = 1;
  }
  // l: conjunto em cima da mesa (0 nada, 1 baralho, 2 bebida, 3 jantar)
  table(x, z, y, w = 1.7, d = 1, l = 0) { this.p('mesa', x, y, z, 0, [w / 1.97, 1.06, d / .93]); this.col(x, y + .42, z, w, .84, d); if (l) this.naMesa(x, z, y + .84, l); }
  mesaR(x, z, y, l = 1, e = .8) { this.p('mesa_redonda', x, y, z, x + z, e); this.col(x, y + .4, z, 1, .8, 1); if (l) this.naMesa(x, z, y + e, l); }
  naMesa(x, z, y, l) {
    const r = this.r, q = (n, a, b, g = r() * 6.3, e = 1, o) => this.p(n, x + a, y, z + b, g, e, o), v = r() * 6.3, c = (k, d) => [Math.cos(v + k) * d, Math.sin(v + k) * d];
    if (l === 1) { this.p('cartas', x, y, z, v); q('fichas', ...c(1, .22)); q('fichas', ...c(3.4, .3)); q('moedas', ...c(4.6, .2)); q('dose', ...c(.3, .36)); q('dose', ...c(2.6, .38)); q('uisque', ...c(5.6, .3)); q('lamp_oleo', ...c(2, .12), 0, .55); }
    else if (l === 2) { q('uisque', ...c(0, .2)); q('bourbon', ...c(.6, .16)); q('caneca', ...c(2, .3)); q('caneca', ...c(3.6, .34)); q('dose', ...c(4.4, .3)); this.p('dose', ...[x + c(5, .2)[0], y + .025, z + c(5, .2)[1]], 1, 1, { rz: Math.PI / 2 }); q('garrafa2', ...c(5.3, .3)); q('moedas', ...c(1.3, .36)); }
    else { q('bandeja', ...c(0, .22)); q('jarro', ...c(1.7, .3)); q('taca', ...c(3, .3), 0, .7); q('castical', ...c(4.4, .14)); q('panela', ...c(5.4, .34)); }
  }
  chair(x, z, y, r = 0, n = 'cadeira') { this.p(n, x, y, z, r + (Math.sin(x * 31 + z * 17) * .12)); }
  caida(x, z, y, r = 0, n = 'cadeira') { this.p(n, x, y + .26, z, r, 1, { rx: -Math.PI / 2 }); } // tombada na correria
  stool(x, z, y) { this.p('banqueta', x, y, z, x * 5 + z * 3); }
  bed(x, z, y, c = 0x9c4a35) { this.p('cama', x, y, z, 0, [1.18, 1, 1.03]); this.p(c === 0x3f5f7c ? 'colchao2' : 'colchao', x, y + .3, z, 0, [1.1, 1, 1.02]); this.col(x, y + .3, z, 1.1, .6, 2.1); }
  shelf(x, z, y, w, k = 0, h = 2) {
    const g = this.gi; const D = .4, L = k & 1; const b = (u, v, t, su, sv, st, c) => L ? g.box(x + t, y + v, z + u, st, sv, su, c) : g.box(x + u, y + v, z + t, su, sv, st, c);
    for (let i = 0; i < 4; i++) b(0, .1 + i * (h - .15) / 3, 0, w, .05, D, 0x8c5f40);
    for (const s of [-w / 2, w / 2]) b(s, h / 2, 0, .06, h, D, 0x745038);
    for (let i = 1; i < 3; i++) for (let u = -w / 2 + .25; u < w / 2 - .1; u += .3 + this.r() * .45) b(u, .12 + i * (h - .15) / 3 + .14, 0, .11, .24, .11, this.r.pick([0x8fb0a4, 0xc9b48a, 0x6d8f7a, 0xb5683a, 0xd9d2c0]));
    L ? this.col(x, y + h / 2, z, D, h, w) : this.col(x, y + h / 2, z, w, h, D);
  }
  porch(w, d, z, h, rail, y = .3) {
    const n = this.nCol || Math.round(w / 3), g = this.g; this.nCol = 0;
    this.solid(0, y / 2, z + d / 2, w, y, d, 0x8d5c38);
    for (let i = 0; i < d / .3; i++) g.box(0, y + .012, z + .15 + i * .3, w, .025, .27, FLOOR, 'yXx');
    for (const x of [-w / 2 + .06, w / 2 - .06]) g.box(x, y - .06, z + d / 2, .16, .2, d + .1, TRIM); g.box(0, y - .06, z + d - .02, w + .1, .2, .16, TRIM); for (let i = 0; i <= n * 2; i++) { const x = -w / 2 + .12 + (w - .24) * i / n / 2; g.box(x, y / 2 - .1, z + d + .02, .2, y - .06, .14, 0x6b4a32); }
    for (let i = 0; i <= n; i++) this.coluna(-w / 2 + .17 + (w - .34) * i / n, z + d - .2, y, h - .02, i, i < n);
    g.box(0, h + .08, z + d - .2, w + .3, .24, .22, 0x6b4a32); this.far.box(0, h + .08, z + d - .2, w + .3, .24, .22, 0x6b4a32); g.box(0, h + .5, z + .24, w + .1, .2, .14, 0x6b4a32);
    this.agua([-w / 2 - .25, h + .3, z + d + .4], [w / 2 + .25, h + .3, z + d + .4], [-w / 2 - .25, h + .86, z + .12], [w / 2 + .25, h + .86, z + .12]);
    this.solid(0, .08, z + d + .25, 2.4, .16, .5, 0x8d5c38, g); { const q = this.r(), a = w / 2 - 1.2; if (q < .5) { this.rocker(-a, z + .75, y, .2); this.rocker(-a + 1, z + .75, y, -.25); } else this.barrel(-a, z + .5, y); if (q > .3) this.sacks(a - .5, z + .5, y); else this.crate(a, z + .6, .7, y); }
    this.lantern(-1.25, h - .5, z + .25); this.lantern(1.25, h - .5, z + .25);
  }
  gable(w, d, h, rise, c = ROOF, ov = .5, wc = WOOD[0]) { // cumeeira no eixo z
    const W = w / 2 + ov, e = h - rise * ov / (w / 2) + .16, Z = d / 2 + ov, T = h + rise + .16, t = .28, g = this.g, pal = this.pal || WOOD, arr = this.arr ?? TRIM;
    this.agua([W, e, Z], [W, e, -Z], [0, T, Z], [0, T, -Z], { cor: c, arr }); this.agua([-W, e, -Z], [-W, e, Z], [0, T, -Z], [0, T, Z], { cor: c, arr });
    g.box(0, T + .06, 0, .34, .1, 2 * Z + .1, arr); g.box(0, T + .13, 0, .16, .1, 2 * Z + .1, arr);
    for (const s of [1, -1]) { // oitão grosso, com as mesmas tábuas da parede
      const z = s * (d / 2 + t / 2), zi = s * (d / 2 - t / 2), tri = (G, q, cor, k) => { const v = [[-w / 2, h, q], [w / 2, h, q], [0, h + rise, q]]; if ((q === z) !== (s > 0)) v.reverse(); const U = v.map(p => [p[1], p[0], 0, 0, .3]); G.tri(...v, cor, k, 0, 0, 0, U); };
      tri(this.far, z, wc, .95); tri(this.far, zi, wc, .7); tri(g, z, 0x3a2214, .8); tri(g, zi, wc, .75); const A = .23; for (let j = 0; j * A < rise - .08; j++) { const v0 = j * A, v1 = Math.min(rise, v0 + A), a = w / 2 * (1 - v0 / rise), b = w / 2 * (1 - v1 / rise), k = .84 + this.r() * .26, cor = pal[j * 5 % pal.length], q = [[-a, h + v0, z + s * .078], [a, h + v0, z + s * .078], [b, h + v1, z + s * .016], [-b, h + v1, z + s * .016]], l = [[-a, h + v0, z], [a, h + v0, z], q[1], q[0]]; if (s < 0) { q.reverse(); l.reverse(); } g.quad(...q, cor, k); g.quad(...l, cor, k * .62); }
      g.box(0, h + .02, z + s * .05, w + .3, .22, .16, arr); if (rise > 1.6) { const y = h + rise * .42; g.box(0, y, z + s * .06, .9, .9, .14, arr); for (let i = 0; i < 4; i++) { g.push(0, y - .27 + i * .18, z + s * .14, s * .5); g.box(0, 0, 0, .7, .16, .04, pal[0]); g.pop(); } }
    }
  }
  // casca básica com piso, paredes, forro, porta na frente (+z) e janelas
  shell(w, d, h, o = {}) {
    this.pal = o.pal || MADEIRAS[this.r.pick(o.pals || [0, 1, 2, 2, 3, 4, 5])]; this.arr = o.arr ?? TRIM; this.ripa = o.ripa ?? this.r() < .5; this.venez = o.venez ?? this.r() < .6; const pal = this.pal, F = .3, x = w / 2, z = d / 2, dw = o.door || 1.5, W = (c, s = 1.2) => [c - s / 2, c + s / 2, F + .95, F + 2.25, o.trim ?? RED];
    this.solid(0, F / 2, 0, w, F, d, FLOOR);
    for (let i = 0; i < d / .32; i++) this.g.box(0, F + .012, -z + .16 + i * .32, w - .1, .025, .29, FLOOR, 'yXx');
    const front = [[-dw / 2, dw / 2, F, F + 2.4, o.trim ?? RED]]; if (w > 7) for (const s of [-1, 1]) front.push(W(s * (w / 4 + dw / 4 + .1)));
    const back = o.back === false ? [] : [[x - 2.4, x - 1.2, F, F + 2.3, TRIM]]; if (w > 7) back.push(W(-w / 4));
    const side = []; for (let u = -z + 2.6; u < z - 1.6; u += 4.2) side.push(W(u));
    this.wall('x', z, -x, x, F, h, front, pal, 1); this.wall('x', -z, -x, x, F, h, back, pal, -1);
    this.wall('z', x, -z, z, F, h, o.noSide ? [] : o.soD ? side.filter(q => o.soD.includes(side.indexOf(q))) : side, pal, 1); this.wall('z', -x, -z, z, F, h, o.noSide ? [] : side, pal, -1);
    for (const a of [-x, x]) for (const b of [-z, z]) { for (const G of [this.g, this.far]) G.box(a, h / 2, b, .46, h, .46, this.arr); this.g.box(a, .2, b, .56, .4, .56, this.arr); this.g.box(a, h - .06, b, .54, .14, .54, this.arr); }
    { const kd = this.g.kind; for (const G of [this.g, this.far]) { G.kind = K.pedra; for (const s of [1, -1]) { G.box(0, .1, s * (z + .1), w + .36, .36, .3, 0x9a8a76); G.box(s * (x + .1), .1, 0, .3, .36, d + .1, 0x9a8a76); } G.kind = kd; } } // baldrame de pedra
    for (const s of [1, -1]) { this.g.box(s * (x + .17), h - .06, 0, .16, .22, d, this.arr); this.g.box(0, h - .06, s * (z + .17), w, .22, .16, this.arr); }
    if (!o.open2) { this.solid(0, h + .06, 0, w, .12, d, 0x8a5a38); for (let i = 1; i < d / 2.4; i++) this.gi.box(0, h - .1, -z + i * 2.4, w - .2, .2, .2, 0x745038); this.lantern(0, h - .55, -z + 2.4, this.gi); }
    const D = this.w(0, 0, z + 1.6), I = this.w(0, 0, z - 1.4), bk = this.w(0, F, 0); this.builds.push({ x: bk[0], y: bk[1], z: bk[2], out: D, inn: I, w, d, h: o.topo ?? h, k: this.o.k, loot0: this.loot.length });
    return F;
  }
  facade(w, z, h, top, sign, pal = this.pal || WOOD) { // frente falsa: um corpo de meio metro de fundo, com cornija, mãos e escoras atrás
    const f = z - .16, t = .6, g = this.g, A = this.arr ?? TRIM, y = h + top, W = w + .1, fr = f + t / 2, tr = f - t / 2;
    this.wall('x', f, -W / 2, W / 2, h, y, [], pal, 1, { t, liso: 1 }); this.wall('x', f, -W / 2, W / 2, h, y, [], pal, -1, { t, liso: 1 }); for (const s of [1, -1]) { for (const G of [g, this.far]) { G.box(s * W / 2, h + top / 2, f, .3, top, t + .16, A); } this.g.box(s * W / 2, h + .5, f, .4, .2, t + .26, A); }
    const topo = (x0, x1, Y) => { const c = (x0 + x1) / 2, L = x1 - x0; for (const G of [g, this.far]) { G.box(c, Y + .02, f, L + .3, .2, t + .3, A); G.box(c, Y + .2, f + .02, L + .62, .16, t + .66, A); } g.box(c, Y + .31, f + .02, L + .74, .07, t + .78, A); const n = Math.round(L / 1.05); for (let i = 0; i <= n; i++) { const x = x0 + .1 + (L - .2) * i / n; g.box(x, Y - .02, fr + .16, .13, .3, .3, A); g.box(x, Y - .25, fr + .1, .13, .2, .17, A); } this.col(c, Y + .15, f, L + .5, .4, t + .5); };
    if ([0, 2, 4, 6].includes(sign)) { const c = w * .27, e = .75; topo(-W / 2, -c, y); topo(c, W / 2, y); for (const k of [1, -1]) this.wall('x', f, -c, c, y, y + e, [], pal, k, { t, liso: 1 }); for (const s of [1, -1]) for (const G of [g, this.far]) G.box(s * c, y + e / 2, f, .26, e, t + .14, A); topo(-c, c, y + e); } else topo(-W / 2, W / 2, y);
    g.box(0, h + .12, fr + .06, W, .2, .14, A); for (const x of [-w * .32, 0, w * .32]) { this.viga(x, y - .4, tr - .02, x, h + .45, tr - 1.5, .16, 0x6b4a32, g); this.viga(x, h + top * .5, tr - .02, x, h + .45, tr - .75, .13, 0x6b4a32, g); }
    if (sign >= 0) { const sw = Math.min(w - 1.2, 5.4), Y = h + top * .52; for (const G of [g, this.far]) G.box(0, Y, fr + .12, sw + .16, 1.24, .12, 0x6a4024); this.sign(sign, 0, Y, fr + .2, sw - .16, 1); for (const v of [-.6, .6]) g.box(0, Y + v, fr + .19, sw + .3, .12, .14, A); for (const u of [-1, 1]) g.box(u * (sw / 2 + .06), Y, fr + .19, .12, 1.3, .14, A); }
  }
  flatRoof(w, d, h) { // laje de tábuas com platibanda de verdade em volta: paredes que continuam, sem fresta, e degraus junto da frente
    const x = w / 2, z = d / 2, H = .8, A = this.arr ?? TRIM, pal = this.pal || WOOD, g = this.g; this.solid(0, h + .1, 0, w - .1, .3, d - .1, 0x7d4a2a, g);
    for (const G of [g, this.far]) G.quad([-x, h + .5, z], [x, h + .5, z], [x, h + .28, -z], [-x, h + .28, -z], ROOF);
    this.wall('x', -z, -x, x, h, h + H, [], pal, -1, { liso: 1 }); for (const s of [1, -1]) { this.wall('z', s * x, -z, z, h, h + H, [], pal, s, { liso: 1 }); this.wall('z', s * x, z - 2.1, z - .3, h + H, h + H + .62, [], pal, s, { liso: 1 }); for (const G of [g, this.far]) { G.box(s * x, h + H + .06, -.95, .52, .13, d - 1.7, A); G.box(s * x, h + H + .68, z - 1.2, .52, .13, 2, A); G.box(s * x, h + H + .3, z - 2.12, .4, .62, .16, A); } g.box(s * (x + .18), h + H - .08, -.2, .14, .16, d, A); }
    for (const G of [g, this.far]) G.box(0, h + H + .06, -z, w + .52, .13, .52, A); g.box(0, h + H - .08, -z - .18, w, .16, .14, A); for (const s of [-1, 1]) g.box(s * x, h + H / 2, -z, .42, H, .42, A);
    this.chamine(w / 3, h + .3, -d / 5, 1.5);
  }
  chamine(x, y, z, h) { for (const G of [this.g, this.far]) { const k = G.kind; G.kind = K.tijolo; G.box(x, y + h / 2, z, .62, h, .62, 0x96523c); G.box(x, y + h - .12, z, .78, .24, .78, 0x8a4834); G.kind = K.cimento; G.box(x, y + h + .04, z, .68, .08, .68, 0x9a9088); G.kind = k; } this.g.cyl(x, y + h + .06, z, .14, .12, .3, IRON, 8); }

  // ---------- tipos ----------
  saloon() {
    const w = 15, d = 13, h = 3.7, h2 = 6.9; const F = this.shell(w, d, h, { door: 1.9, open2: 1, pals: [0, 2], topo: 6.9, soD: [2] }); this.porch(w, 3, d / 2, 3.3); const x = w / 2, z = d / 2, g = this.gi;
    // 2º andar com vão de escada em x[-7.3,-5.9], z[-5.5,0]
    this.solid(.8, h + .08, 0, w - 1.6, .16, d, FLOOR); for (let i = 0; i < 40; i++) this.gi.box(.8, h - .02, -z + .17 + i * .325, w - 1.7, .03, .3, 0x9a6238, 'YXx'); for (let i = 1; i < 5; i++) g.box(.8, h - .14, -z + i * 2.6, w - 1.8, .22, .22, 0x745038); for (const a of [-1.6, 3.4]) for (const q of [-1.3, 3.9]) { this.solid(a + (a < 0 ? -2.2 : 0), h / 2 + .1, q, .22, h - .3, .22, 0x745038, g); } this.solid(-6.7, h + .08, 3.25, 1.6, .16, 6.5, FLOOR); this.solid(-6.7, h + .08, -6, 1.6, .16, 1, FLOOR);
    for (let i = 0; i < 13; i++) { const y = F + (h + .16 - F) * (i + 1) / 13; this.solid(-6.65, y / 2 + .1, 0 - .2 - i * .4, 1.4, y - .2, .4, i & 1 ? 0x9a6238 : 0x8c5f40, g); }
    this.solid(-5.85, h + .65, -2.7, .08, 1, 5.6, 0x775338, g);
    this.solid(-x, h + .08, 0, .2, .18, d, 0x745038); // viga que fecha a fresta entre os andares
    const win = c => [c - .6, c + .6, h + 1.1, h + 2.3, RED];
    this.wall('x', z, -x, x, h + .16, h2, [win(-4.5), [-.7, .7, h + .16, h + 2.4, RED], win(4.5)], this.pal, 1); this.wall('x', -z, -x, x, h + .16, h2, [win(-2), win(4)], this.pal, -1);
    this.wall('z', x, -z, z, h + .16, h2, [win(-3), win(3)], this.pal, 1); this.wall('z', -x, -z, z, h + .16, h2, [win(3)], this.pal, -1);
    this.solid(0, h2 + .06, 0, w, .12, d, 0x8a5a38); this.flatRoof(w, d, h2); this.facade(w, z, h2, 2, 0);
    // sacada
    this.solid(0, h + .02, z + 1.5, w, .14, 3, FLOOR); for (let i = 0; i <= 22; i++) this.g.box(-x + .1 + (w - .2) * i / 22, h + .5, z + 2.9, .07, .9, .07, 0x775338); this.solid(0, h + 1, z + 2.9, w, .1, .12, 0x775338); this.col(0, h + .5, z + 2.9, w, 1, .1);
    // bar: quatro módulos de balcão, estante com espelho e tudo que ficou em cima
    const B = -Math.PI / 2, q = (n, a, b, y = F, r = 0, e = 1, o) => this.p(n, a, y, b, r, e, o), rr = this.r, T = F + 1.105;
    for (let i = 0; i < 4; i++) q('balcao', 4.95, -4 + i * 2, F, B); this.col(4.9, F + .55, -1, .8, 1.1, 8); for (const b of [-2.9, .5]) q('estante_bar', 7.12, b, F, B); this.col(7.1, F + 1.3, -1.2, .5, 2.6, 6.7);
    for (const m of [-2.9, .5]) for (const s of [-1.04, 1.04]) for (const y of [.945, 1.295, 1.635, 1.975]) for (let u = -.33; u < .34; u += .085 + rr() * .07) if (rr() < .86) q(rr.pick(['uisque', 'bourbon', 'tonico', 'garrafa1', 'garrafa2', 'garrafa3', 'garrafa4', 'uisque', 'bourbon']), 7.06 + rr() * .08, m + s + u, F + y, B + (rr() - .5) * .8, .96);
    for (const m of [-2.9, .5]) { for (let u = -.5; u < .5; u += .13) if (rr() < .7) q('dose', 6.95, m + u, F + .945, 0); q('taca', 7, m - .1, F + .945, 0, .8); q('castical3', 7, m + .35, F + .945, B, .8); }
    q('registradora', 5.0, -3.5, T, -B, .8); q('caneca', 4.8, -2.2, T, 1); q('caneca', 4.72, -1.95, T, 2.5); q('uisque', 4.95, -1.2, T, B); q('dose', 4.75, -1.05, T); q('dose', 4.7, -.4, T); q('bandeja', 5.05, .1, T); q('caneca', 4.75, .9, T, 4); q('caneca', 4.7, 1.9, T, .4); q('bourbon', 4.9, 2.1, T, B); q('lamp_oleo', 5.1, 2.6, T, 0, .75); q('lamp_oleo', 5.1, -4.4, T, 0, .75); q('jarro', 5.05, -2.7, T, 1.8); q('moedas', 4.8, 1.3, T); q('cartaz1', 4.76, .55, T + .003, -.9, .55, { rx: -Math.PI / 2 }); this.lamps.push([...this.w(5.1, T + .6, 2.6), 5], [...this.w(5.1, T + .6, -4.4), 5]);
    for (let i = 0; i < 5; i++) if (i !== 3) this.stool(4.02 + rr() * .1, -4 + i * 1.5, F); q('banqueta', 3.7, .7, F + .22, .7, 1, { rz: Math.PI / 2 }); q('escarradeira', 4.3, 3.2); q('escarradeira', -5.4, .6);
    // salão: mesas de jogo largadas no meio da rodada
    for (const [a, b, l, c] of [[-3, 3.5, 1, [[.6, 1.05, 3.4], [-.95, -.3, 1.2], [.95, -.5, -1.4, 1]]], [1.2, 3, 2, [[0, .98, 3.0], [-.98, .1, 1.5], [.7, -1.1, .4, 1]]], [-3.2, -1.1, 2, [[.3, .98, 2.9], [.95, -.3, -1.2], [-.75, -1.1, .5, 1]]], [.9, -1.9, 1, [[-.96, .2, 1.4], [.4, -1, -.3], [1, .55, -2.2], [-.4, 1.25, 2.6, 1]]]]) { this.mesaR(a, b, F, l); for (const [u, v, r, t] of c) t ? this.caida(a + u, b + v, F, r) : this.chair(a + u, b + v, F, r); }
    q('tapete', -.6, .6, F + .025, .06, [1.05, 1, 1.05]); q('cartas', -.4, 2, F + .04, 2); q('garrafa2', -1.5, 1.9, F + .07, 1, 1, { rz: Math.PI / 2 }); q('moedas', 2.2, .6, F + .035); q('dose', -.9, -2.6, F + .055, 1, 1, { rx: Math.PI / 2 });
    // piano que toca sozinho, com o banco puxado
    q('piano', -3.7, -5.96, F); q('piano_teclas', -3.7, -5.96, F); q('banco_piano', -3.5, -5, F, .6); Object.assign(this.builds.at(-1), { musica: 'saloon', mp: this.w(-3.7, F + 1, -5.9), piano: 1 }); this.col(-3.7, F + .62, -5.98, 1.56, 1.24, .72); q('castical3', -4.25, -6.05, F + 1.235, 0, .8); q('caneca', -3.1, -5.95, F + 1.235, 1); q('livros', -3.6, -6.1, F + 1.235, 0, .8); this.lamps.push([...this.w(-3.7, F + 1.8, -5.2), 6]);
    // paredes
    q('touro', 1.6, -6.3, F + 2.15, 0, 1.9); q('quadro2', .1, -6.33, F + 1.35, 0, 1.5); q('quadro1', -1.4, -6.34, F + 1.5, 0, 1.6); q('espelho', 2.95, -6.34, F + 1.2, 0, 1.5); q('cartaz', 3.0, 6.34, F + 1.3, Math.PI, 1.1); q('cartaz1', -1.6, 6.34, F + 1.4, Math.PI); q('relogio_pe', 7.05, 3.1, F, B); this.col(7.1, F + 1.1, 3.1, .5, 2.2, .7); q('quadro1', 7.33, 5.5, F + 1.5, B, 1.4); q('relogio_p', 0, 6.33, F + 2.75, Math.PI, 1.2);
    // canto da lareira de barril, sofá e baús
    q('fogao_barril', -6.8, 2.1, F, -B); this.col(-6.8, F + .43, 2.1, .6, .86, .6); q('sofa', -6.9, 4.8, F, -B, 1.05); this.col(-6.95, F + .4, 4.8, .7, .8, 1.6); q('poltrona', -5.6, 5.8, F, 2.6); q('malas', -5.1, 3.4, F, .5, .8); this.barrel(6.8, 5.6, F, this.gi); this.barrel(6.1, 5.95, F, this.gi); q('caneca', 6.1, 5.95, F + .87); q('lampiao', 6.85, 5.6, F + .87, 1); q('tina', 5.3, 5.9, F, 1); q('vassoura', 6.6, -6.2, F, .3, 1, { rx: -.12 });
    for (const [a, b] of [[-1.2, 1.6], [2.2, -.6]]) { q('lustre', a, b, h - 1.5, a, 1.5); this.lamps.push([...this.w(a, h - 1.0, b), 10]); }
    for (const s of [-1, 1]) this.p('vaivem', s * .93, F + .42, z, s < 0 ? -.42 : Math.PI + .7); for (const a of [-4.325, 4.325]) { q('cortina', a + .95, 6.28, F + .85, Math.PI, [.8, 1, 1]); q('cortina', a - .95, 6.28, F + .85, 0, [.8, 1, 1]); }
    // quartos em cima
    const U = h + .16; this.bed(4, -5.1, U); this.bed(6.4, -5.1, U, 0x3f5f7c); q('criado2', 5.2, -5.9, U); q('lamp_oleo', 5.2, -5.9, U + .7, 0, .7); this.lamps.push([...this.w(5.2, U + 1.3, -5.7), 5]); q('armario', 2.2, -6.1, U); this.col(2.2, U + .6, -6.1, 1.2, 1.2, .6); q('castical5', 2.2, -6.1, U + 1.18, 0, .7); this.table(4.8, 2.8, U, 1.4, .8, 3); this.chair(4.8, 3.7, U, Math.PI); this.caida(3.7, 2.4, U, 1); q('tapete', 4.6, .4, U + .003, .1, .8); q('bau', 6.8, 1, U, B); this.col(6.8, U + .3, 1, .55, .6, 1); q('gaveteiro', -2.6, -5.9, U, 0, .8); this.col(-2.6, U + .45, -5.9, 1.4, .9, .8); q('espelho', -2.6, -6.34, U + 1.05, 0, 1.6); q('malas', -4.4, 4.8, U, 1.2); q('poltrona', 6.6, 4.9, U, B - .4); q('quadro2', 7.3, .9, U + 1.2, B, 1.3); this.lantern(1, h2 - .55, 2, this.gi);
    this.spot(-3, F + .84, 3.4); this.spot(1, F + .84, -2.8); this.spot(5.9, F, 3.6); this.spot(4.8, h + 1.02, 2.8); this.spot(-2, h + .16, 1); this.spot(0, h + .16, -4);
  }
  store(sign, kind) {
    const w = 9 + this.r.int(0, 1), d = 9, h = 3.5, F = this.shell(w, d, h); this.porch(w, 2.4, d / 2, 3.1); this.flatRoof(w, d, h); this.facade(w, d / 2, h, 2.1, sign); const x = w / 2, B = Math.PI / 2, T = F + 1.105, r = this.r;
    const q = (n, a, b, y = F, g = 0, e = 1, o) => this.p(n, a, y, b, g, e, o), par = (n, l, u, y, e = 1) => l === 'f' ? q(n, u, -4.34, y, 0, e) : l === 'e' ? q(n, -x + .16, u, y, B, e) : l === 'd' ? q(n, x - .16, u, y, -B, e) : q(n, u, 4.34, y, Math.PI, e);
    if (kind === 'xerife') { // cela com grade e porta aberta
      this.musica('xerife', [1.6, F + 1, 1]); q('grade', -x + 1.2, -1, F, 0, [1, 1.18, 1]); this.col(-x + 1.2, F + 1.5, -1, 2, 3, .1); q('grade_porta', -x + 2.24, -1, F, 1.9, [1.05, 1.18, 1]); q('grade', -x + 3.62, -1, F, 0, [.24, 1.18, 1]); this.col(-x + 3.64, F + 1.5, -1, .5, 3, .1); q('grade', -x + 3.88, -2.68, F, B, [1.68, 1.18, 1]); this.col(-x + 3.88, F + 1.5, -2.68, .1, 3, 3.3);
      this.bed(-x + .9, -3.1, F, 0x3f5f7c); q('balde', -x + 2.9, -4, F, 1); q('banquinho', -x + 2.2, -3.9, F, .4); q('caneca', -x + 2.2, -3.9, F + .45); q('jarro', -x + 2.05, -2.1, F, 2, .8);
      this.table(1.7, .6, F, 1.9, 1); this.chair(1.7, -.35, F, .1); q('lamp_oleo', 2.4, .35, F + .84, 0, .75); this.lamps.push([...this.w(2.4, F + 1.4, .4), 5.5]); q('livros', 1.05, .3, F + .84, .15, .9); q('caneca', 1.5, .85, F + .84, 2); q('cartaz1', 1.9, .95, F + .845, .2, .6, { rx: -B }); q('moedas', 1.2, .85, F + .84); q('cartas', 2.25, .8, F + .845, 1.2, .7); q('poltrona', 3.4, 2.7, F, -2.2); this.chair(-1.1, 3.6, F, 2.6);
      par('armas_parede', 'd', .2, F + 1.15, 1.35); par('cartaz', 'f', 1.15, F + 1.5, 1.1); par('quadro1', 'e', .3, F + 1.7, 1.2); par('relogio_p', 'f', -.3, F + 2.2, 1.2); par('cartaz1', 't', -1.35, F + 1.35); q('estante', 1.1, -4.05, F, 0, [.95, .62, .8]); this.col(1.1, F + .6, -4.05, 1.3, 1.2, .5); q('livros', .8, -4.05, F + 1.28, 0, 1); q('cavalo_bronze', 1.5, -4.05, F + 1.28, .8, 1.4); q('fogao_barril', -x + .75, 1.1, F, B); this.col(-x + .75, F + .43, 1.1, .6, .86, .6); q('tapete', 1.6, 1.2, F + .025, 0, .8); q('escarradeira', .3, 1.5); q('malas', -x + .5, 2.6, F, B, .7); q('vassoura', x - .4, 3.8, F, .4, 1, { rx: -.1 });
      this.spot(1.6, F + .84, 1); this.spot(-x + 2.4, F, -2.6); this.spot(3, F, 3); return; }
    if (kind === 'banco') { // guichês com grade dourada, cofre e sala de espera
      this.musica('banco', [0, F + 1.5, 0]); const n = 4, L = (w - 2.4) / n; for (let i = 0; i < n; i++) { const a = -x + 1.2 + L * (i + .5); q('balcao', a, -.6, F, 0, [L / 2, 1.05, .8]); q('grade_caixa', a, -.6, F + 1.16, 0, [L / 2, 1, 1]); } this.col(0, F + .6, -.6, w - 2.4, 1.2, .6); q('lamp_oleo', -2.2, -.72, F + 1.16, 0, .6); q('moedas', 1.05, -.8, F + 1.16); q('moedas', 1.3, -.72, F + 1.16, 2); q('livros', 2.4, -.75, F + 1.16, .1, .7); this.lamps.push([...this.w(-2.2, F + 1.7, -.9), 5]);
      q('cofre', 1.4, -3.75, F, 0, 1.25); this.col(1.4, F + .9, -3.7, 1.4, 1.8, 1.2); q('cofre', -.4, -3.95, F, 0, .8); this.col(-.4, F + .55, -3.95, .9, 1.1, .8); q('saco', .3, -3.2, F, .6, .8); q('saco', .55, -2.9, F, 2, .75, { rx: -1.3 }); q('moedas', .8, -2.75, F + .02); q('moedas', .5, -2.6, F + .02, 2); q('gaveteiro', -3, -3.95, F, 0, .8); this.col(-3, F + .45, -3.95, 1.4, .9, .8); q('livros', -3.2, -3.95, F + .87, .1); this.table(-2.6, -2, F, 1.5, .8); q('livros', -2.9, -2.05, F + .84, .5, .8); q('fichas', -2.3, -1.9, F + .84); this.chair(-2.6, -2.75, F, 0);
      q('tapete', 0, 2.1, F + .025, 0, [1.1, 1, 1]); q('banco', -x + .55, 2.6, F, B, 1.3); this.col(-x + .55, F + .4, 2.6, .6, .8, 1.5); q('banco', x - .55, 2.6, F, -B, 1.3); this.col(x - .55, F + .4, 2.6, .6, .8, 1.5); q('relogio_pe', x - .4, .5, F, -B); this.col(x - .4, F + 1.1, .5, .45, 2.2, .65); q('vaso', -x + .55, 3.9, F, 0, 1.6); q('vaso', x - .55, 3.9, F, 0, 1.6); par('quadro2', 'e', .4, F + 1.3, 1.5); par('quadro1', 'f', -.4, F + 1.7, 1.6); par('quadro1', 'd', -3.3, F + 1.5, 1.3); par('cartaz1', 't', 1.35, F + 1.35); q('lustre', 0, 1.9, h - 1.25, .4, 1.2); this.lamps.push([...this.w(0, h - .9, 1.9), 8]); this.caida(1.4, 2.2, F, 1.1);
      this.spot(-1.5, F, -2.6); this.spot(3, F, -2.8); this.spot(-3, F, 2.5); return; }
    this.spot(1, F + 1.12, -1.6); this.spot(-1, F, 1.4); this.spot(3, F, -3.2);
    if (sign === 9) { // barbearia
      this.musica('barbearia', [0, F + 1.4, 0]); for (const a of [-.9, 1.05]) { q('barbeiro', a, -1.7, F, Math.PI + .25 * a); this.col(a, F + .6, -1.7, .8, 1.2, 1.1); par('espelho', 'f', a, F + 1.15, 1.9); q('aparador', a, -4.02, F, 0, [1, 1.15, .75]); this.col(a, F + .4, -4.02, 1.2, .8, .5); for (const [n, u] of [['tonico', -.45], ['garrafa3', -.32], ['bourbon', -.2], ['castical', .45], ['tonico', .3]]) q(n, a + u, -4.05 + Math.abs(u) * .2, F + .8, u * 9); q('jarro', a, -3.95, F + .8, a); q('bandeja', a + .15, -3.85, F + .8, 0, .8); }
      q('armario', -x + .5, -.4, F, B, 1.1); this.col(-x + .5, F + .65, -.4, .7, 1.3, 1.3); for (const [n, u] of [['tonico', -.4], ['tonico', -.25], ['uisque', -.05], ['garrafa1', .1], ['vaso', .4]]) q(n, -x + .5, -.4 + u, F + 1.3, u * 7); q('banco', x - .5, 1.6, F, -B, 1.3); this.col(x - .5, F + .4, 1.6, .6, .8, 1.5); q('poltrona', x - .7, -.6, F, -B); q('sofa', -x + .6, 2.6, F, B); this.col(-x + .6, F + .4, 2.6, .7, .8, 1.6); q('mesa_p', 0, 2.6, F, .1, [.8, .7, .8]); q('livros', 0, 2.6, F + .56, .4, .8); q('tina', 2.9, -2.6, F); q('tapete', -.3, .6, F + .025, .05, .85); par('quadro2', 'd', 3.6, F + 1.3, 1.2); par('quadro1', 'e', .95, F + 1.6, 1.3); par('cartaz1', 't', -1.35, F + 1.35); par('relogio_p', 'f', .08, F + 2.4, 1.2); this.caida(1.3, .9, F, 2); q('vassoura', x - .35, 3.9, F, .3, 1, { rx: -.1 }); return; }
    if (sign === 10) { // ferreiro
      this.musica('ferreiro', [0, F + 1.4, 0]); q('fogao_barril', -x + 1, -3.4, F, .5, 1.35); this.col(-x + 1, F + .6, -3.4, .9, 1.2, .9); this.lamps.push([...this.w(-x + 1, F + 1, -2.8), 7]); this.table(1.2, -3.8, F, 2.4, .8); for (const [n, u, y, g, e] of [['torno', .9, 0, 0, 1], ['serrote', -.2, .05, 1.2, 1], ['machado', .35, .06, 2, 1], ['lampiao', -.95, 0, 1, 1], ['balde', -.6, 0, 0, .6]]) q(n, 1.2 + u, -3.8, F + .84 + y, g, e, n === 'serrote' || n === 'machado' ? { rz: B } : {}); this.table(1, -1.6, F, 2, .8); q('torno', 1.7, -1.6, F + .84, 2); q('caneca', .4, -1.5, F + .84); q('picareta', .9, -1.55, F + .9, .4, 1, { rx: B });
      q('cepo', -1.3, -1.7, F - .1, 0, .55); this.col(-1.3, F + .25, -1.7, .7, .6, .7); q('machado', -1.3, -1.7, F + .42, .7, 1.1, { rx: Math.PI }); q('tina', -2.7, -1.6, F, 0, 1.3); for (const [n, b, y, e] of [['picareta', -.9, 1.1, 1], ['pa', -.4, 1.1, 1.1], ['serrote', .1, 1.4, 1.2], ['machado', .5, 1.3, 1.2], ['picareta', 1.1, 1.1, 1], ['armas_parede', 3.7, 1.1, 1.1]]) q(n, x - .2, b, F + y, -B, e); this.barrel(-2.9, 2.8, F, this.gi); this.barrel(-3.5, 2.2, F, this.gi); this.crate(3.4, 2.8, .8, F, this.gi); this.crate(3.4, 2.8, .6, F + .8, this.gi); q('escadinha', -x + .6, .6, F, B); q('balde', -1.7, 3.5, F); this.caida(.6, 1.4, F, .6, 'banquinho'); par('cartaz1', 'f', -1.2, F + 1.5); return; }
    // armazém e correio: balcão, prateleiras cheias e mercadoria no chão
    const co = sign === 11; this.musica(co ? 'correio' : 'armazem', [0, F + 1.4, 0]); for (const a of [-.1, 1.95]) { q('balcao', a, -1.6, F); if (co) q('grade_caixa', a, -1.6, T); } this.col(1, F + .55, -1.6, 4.2, 1.1, .7); if (!co) q('registradora', 2.4, -1.7, T, Math.PI, .8); q('lamp_oleo', -.8, -1.7, T, 0, .7); this.lamps.push([...this.w(-.8, T + .5, -1.7), 5]);
    const cheia = (a, b, g) => { q('estante', a, b, F, g); const c = Math.cos(g), s = Math.sin(g), P = co ? ['livros', 'livros', 'malas', 'saco', 'caixote'] : ['uisque', 'tonico', 'jarro', 'vaso', 'garrafa2', 'livros', 'lampiao', 'leite', 'bourbon', 'cesta', 'garrafa4', 'balde', 'caneca']; for (const y of [.18, .62, 1.04, 1.46]) for (let u = -.5; u < .55;) { const n = r.pick(P), l = { livros: .3, malas: .5, saco: .3, caixote: .4, cesta: .24, balde: .2, vaso: .13, jarro: .15, leite: .13 }[n] || .07; if (u + l > .58) { u += .1; continue; } u += l; q(n, a + c * u, b - s * u, F + y, g + (r() - .5) * .4, { malas: .5, saco: .6, caixote: [.7, .7, .35], vaso: .75, balde: .7, leite: 1.1, cesta: 1 }[n] || 1); u += l + .02; } };
    cheia(-1.2, -4.05, 0); cheia(.25, -4.05, 0); this.col(-.45, F + 1, -4.05, 2.9, 2, .55); cheia(-x + .5, -.6, B); cheia(-x + .5, .9, B); this.col(-x + .5, F + 1, .15, .55, 2, 2.9);
    if (co) { for (const [a, b, g, e] of [[-2.7, 2.9, 0, 1], [-2.2, 3.2, 1, 1], [-3, 3.4, 2, .9], [3.3, 2.9, 1, 1], [2.8, 3.3, 3, .9]]) q('saco', a, b, F, g, e); q('malas', 3.4, .6, F, -B); q('malas', 3.2, 1.8, F, .3, .8); q('gaveteiro', x - .65, -1, F, -B, .8); this.col(x - .65, F + .45, -1, .8, .9, 1.4); q('livros', x - .65, -1.2, F + .87, B); this.table(-1, 1.7, F, 1.5, .8); for (let i = 0; i < 6; i++) q('cartaz1', -1.5 + r(), 1.5 + r() * .5, F + .845 + i * .001, r() * 6, .3, { rx: -B }); this.caida(-.8, 2.7, F, .4); par('relogio_p', 'f', 2, F + 2.3, 1.4); par('cartaz', 't', 1.42, F + 1.4, .9); par('quadro1', 'd', 1, F + 1.6, 1.4); }
    else { this.crate(3.4, 2.6, .8, F, this.gi); this.crate(3.5, 2.7, .55, F + .8, this.gi); this.barrel(-2.6, 2.8, F, this.gi); this.barrel(-3.3, 2.4, F, this.gi); q('cesta', -2.6, 2.8, F + .87); q('tina', -3.3, 3.5, F); this.sacks(1.6, 3.6, F, this.gi); q('escadinha', 2.9, -3.7, F, .3); q('vassoura', x - .3, .4, F, -B, 1, { rx: -.1 }); q('pa', x - .25, .9, F, -B, 1.1); q('picareta', x - .25, 1.4, F, -B); q('leite', 1.1, 3.1, F, 0, 1.4); q('leite', .8, 3.4, F, 0, 1.3); q('balde', x - .6, -.6, F); q('balde', x - .5, -.95, F + .02, 2); q('cristaleira', x - .5, -2.6, F, -B, .8); this.col(x - .5, F + .9, -2.6, .55, 1.8, 1.6); q('cesta', .3, -1.6, T); q('jarro', 1.3, -1.7, T, 2); par('cartaz', 't', 1.42, F + 1.4, .9); par('relogio_p', 'f', 1.6, F + 2.4, 1.2); for (let i = 0; i < 4; i++) q('lampiao', -1 + i * .7, .2, h - .75, i, 1.2); }
  }
  musica(n, p) { Object.assign(this.builds.at(-1), { musica: n, mp: this.w(...p) }); }
  house() {
    const r = this.r, w = 7 + r.int(0, 2), d = 7 + r.int(0, 1), h = 3, F = this.shell(w, d, h, { trim: r.pick([RED, TRIM, 0x4d6b62]) }), x = w / 2, z = d / 2, B = Math.PI / 2; this.porch(w, 2, z, 2.55); this.gable(w, d, h + .1, 1.9); this.chamine(x - 1.3, h + .5, -d / 5, 1.9); this.musica('casa', [0, F + 1.2, 0]);
    const q = (n, a, b, y = F, g = 0, e = 1, o) => this.p(n, a, y, b, g, e, o), v = r.int(0, 2), c = r.pick([0x9c4a35, 0x3f5f7c]);
    this.bed(-x + .85, -z + 1.35, F, c); q('criado', -x + 1.75, -z + .5, F, .05); q('lamp_oleo', -x + 1.75, -z + .5, F + .62, 0, .65); this.lamps.push([...this.w(-x + 1.75, F + 1.2, -z + .7), 5]); q('bau', -x + .85, -z + 2.85, F, Math.PI, .9); this.col(-x + .85, F + .28, -z + 2.85, .9, .56, .5);
    this.table(1, .3, F, 1.5, .9, 3); this.chair(1, 1.15, F, Math.PI); if (v) this.chair(1, -.6, F); else this.caida(.8, -1, F, .8); this.chair(2.1, .3, F, -B, 'cadeira2'); q('tapete', .6, 1.4, F + .025, 0, [.72, 1, .8]);
    q('fogao', x - .75, z - 1.15, F, -B, [.95, .98, .95]); this.col(x - .7, F + .5, z - 1.2, .8, 1, .9); this.lamps.push([...this.w(x - 1.4, F + .7, z - 1.15), 4]); q('panela', x - .7, z - 1.35, F + .86, 1); q('jarro', x - .75, z - .95, F + .86, 2, .9); q('balde', x - .5, z - 2, F);
    if (v === 0) { q('armario', x - .45, .75, F, -B); this.col(x - .45, F + .6, .75, .6, 1.2, 1.2); q('vaso', x - .45, .55, F + 1.18, 0, .8); q('livros', x - .45, .95, F + 1.18, -B, .8); q('balanco', -x + .9, z - 1, F, 2.4); q('roca', -x + 1.9, z - .8, F, 2); }
    else if (v === 1) { q('estante', x - .45, .75, F, -B, [.9, .85, .8]); this.col(x - .45, F + .85, .75, .5, 1.7, 1.2); for (const [n, a, y] of [['livros', -.25, .16], ['livros', .25, .53], ['vaso', -.3, .53], ['jarro', .3, .88], ['livros', -.2, .88], ['caneca', .1, 1.24], ['taca', -.3, 1.24], ['relogio', .3, 1.72]]) q(n, x - .45, .75 + a, F + y, -B + a, .85); q('poltrona', -x + .75, z - 1, F, 2.2); q('mesa_p', -x + 1.75, z - .7, F, .1, [.6, .75, .7]); q('garrafa2', -x + 1.7, z - .7, F + .6); q('dose', -x + 1.9, z - .75, F + .6); }
    else { q('cristaleira', x - .45, .75, F, -B, .7); this.col(x - .45, F + .8, .75, .5, 1.6, 1.4); q('sofa', -x + .55, z - 1.6, F, B); this.col(-x + .55, F + .4, z - 1.6, .7, .8, 1.6); q('cesta', -x + 1.3, z - .7, F, 1); }
    const Z = -z + .16; q('quadro1', .3, Z, F + 1.5, 0, 1.3); q(v ? 'espelho' : 'quadro2', -x + .17, .35 - z + 3.6, F + 1.25, B, 1.1); q('relogio_p', .3, Z, F + 2.2, 0, 1); q('vassoura', x - .28, -z + .6, F, -B, 1, { rx: -.1 }); if (r() < .6) q('armas_parede', -.75, Z + .06, F + 1.3, 0, .9); q('malas', -.1, -z + .5, F, .15, .7);
    this.spot(1, F + .84, .3); this.spot(-x + 1.2, F, z - 1.2); if (r() < .5) this.spot(.2, F, -z + 1.3);
  }
  church() {
    const w = 10, d = 17, h = 5, pal = [0xdccbab, 0xd2bf9d, 0xe3d4b8, 0xc9b491]; const F = this.shell(w, d, h, { pal, trim: 0x7a4a2c, door: 1.8, ripa: false, venez: false, arr: 0xb9a583 }), g = this.gi;
    this.gable(w, d, h + .1, 3.6, 0xb49c80, .5, 0xd8c6a6); for (let i = 0; i < 2; i++) this.solid(0, .08 + i * .08, d / 2 + 1.3 - i * .5, 3.4 - i * .4, .16 + i * .16, 1, 0x8d5c38);
    for (const G of [this.g, this.far]) { G.box(0, 9, d / 2 - 1.7, 2.6, 6, 2.6, 0x2c2019); G.loft([{ p: [0, 12.2, d / 2 - 1.7], rx: 2.9, col: 0xb49c80 }, { p: [0, 16.4, d / 2 - 1.7], rx: .06, col: 0xb49c80 }], 4); G.box(0, 17.3, d / 2 - 1.7, .14, 2, .14, 0x5e3820); G.box(0, 17.6, d / 2 - 1.7, 1, .14, .14, 0x5e3820); }
    { const z = d / 2 - 1.7, A = this.arr, jan = [[-.5, .5, 9.7, 11.1, 0x8a6a48]]; for (const s of [1, -1]) { this.wall('x', z + s * 1.5, -1.5, 1.5, 5.6, 12, jan, pal, s, { liso: 1 }); this.wall('z', s * 1.5, z - 1.5, z + 1.5, 5.6, 12, jan.map(j => [z - .5, z + .5, ...j.slice(2)]), pal, s, { liso: 1 }); for (const q of [1, -1]) for (const G of [this.g, this.far]) G.box(s * 1.5, 8.8, z + q * 1.5, .44, 6.5, .44, A); } for (const G of [this.g, this.far]) { G.box(0, 12.1, z, 3.8, .22, 3.8, A); G.box(0, 9.1, z, 3.6, .18, 3.6, A); } } this.sign(1, 0, 4.1, d / 2 + .12, 2.6, .6);
    for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { const z = 4 - i * 2; this.p('banco', s * 1.85, F, z, Math.PI, [1.3, 1.1, 1.05]).p('banco', s * 3.35, F, z, Math.PI, [1.3, 1.1, 1.05]); if ((i + s) % 3) this.p('livros', s * (1.4 + i * .4), F + .52, z, i, .5); this.col(s * 2.6, F + .5, z + .1, 3, 1, .6); }
    this.solid(0, F + .12, -7, 8, .24, 2.6, 0x8d5c38, g); { const q = (n, a, b, y = F + .24, r = 0, e = 1, o) => this.p(n, a, y, b, r, e, o), B = Math.PI / 2; this.musica('igreja', [-3.4, F + 1.6, -7.6]); q('altar', 0, -7, F + .24, 0, 1.05); this.col(0, F + .7, -7, 2.2, 1.2, .8); for (const a of [-.75, .75]) q('castical3', a, -7, F + 1.32, 0, .95); q('taca', .25, -6.9, F + 1.32); q('livros', -.3, -6.95, F + 1.32, .2, .7); q('cruz', 0, -8.3, F + 1.5, 0, 1.15); for (const a of [-1.35, 1.35]) q('cortina', a + (a < 0 ? 0 : 0), -8.28, F + .5, 0, [1.1, 1.9, 1]);
      q('orgao', -3.7, -7.8, F + .24, .5, 1.05); this.col(-3.7, F + 1.2, -7.8, 1.6, 2.4, 1); q('banquinho', -3.25, -6.95, F + .24, .5, 1.05); q('pulpito', 2.7, -6.2, F + .24, -.3); this.col(2.7, F + .8, -6.2, .8, 1.3, .7); for (const a of [-1.5, 1.5]) q('castical5', a, -6.3, F + .24, a, 1.5); q('vaso', 1.9, -7.6, F + .24, 0, 1.5); q('vaso', -1.9, -7.6, F + .24, 0, 1.5);
      q('tapete', 0, -1.2, F + .025, B, [2.75, 1, .62]); for (const b of [3.4, -2.4]) { q('lustre', 0, b, 3.7, b, 1.35); this.lamps.push([...this.w(0, 4.2, b), 9]); } this.lamps.push([...this.w(0, F + 2, -6), 7]); for (const a of [-1, 1]) for (const b of [.4, -3.8]) q('quadro2', a * (w / 2 - .17), b, F + 1.4, -a * B, 1.2); q('armario', -3.6, 7.6, F, Math.PI, .9); q('livros', -3.6, 7.6, F + 1.06, .1); this.col(-3.6, F + .5, 7.6, 1.1, 1, .6); q('sino', 0, d / 2 - 1.7, 9.9, 0, 1.5); }
    this.spot(0, F, 2); this.spot(-3, F + .24, -6.6); this.spot(3, F + .24, -6.6); this.spot(0, F, -4.6);
    for (let i = 0; i < 9; i++) { const x = 9 + (i % 3) * 2.2, z = -5 + Math.floor(i / 3) * 3; this.g.box(x, .55, z, .12, 1.1, .1, 0xe4dcc8); this.g.box(x, .75, z, .6, .12, .1, 0xe4dcc8); } this.fence(7.5, -7, 15, -7); this.fence(15, -7, 15, 4);
  }
  hospital() {
    const w = 13, d = 11, h = 3.8, pal = [0xc9bda4, 0xbdae92, 0xd2c8b0]; const F = this.shell(w, d, h, { pal, trim: 0x4d6b62, door: 1.8, ripa: false, back: false, arr: 0x8f8468 }); this.porch(w, 2.4, d / 2, 3.2); this.flatRoof(w, d, h); this.facade(w, d / 2, h, 2.4, 2, pal); this.musica('hospital', [0, F + 1.4, 0]);
    const q = (n, a, b, y = F, g = 0, e = 1, o) => this.p(n, a, y, b, g, e, o), B = Math.PI / 2; for (const [a, b] of [[-5, -3.8], [-2.4, -3.8], [2.4, -3.8], [5, -3.8], [-5.2, 1.2], [5.2, 1.2]]) { this.bed(a, b, F, 0x3f5f7c); const s = Math.abs(a) > 5.1 ? -Math.sign(a) : Math.abs(a) > 4 ? -Math.sign(a) : Math.sign(a); q('criado2', a + s * .85, b - .85, F, 0, .85); q(Math.abs(a) > 4 ? 'tonico' : 'jarro', a + s * .95, b - .85, F + .6, a, .8); q('castical', a + s * .75, b - .85, F + .6, 0, .8); }
    this.table(0, -.4, F, 2, .9); q('bandeja', .5, -.4, F + .84); for (const [n, a, b] of [['tonico', -.7, -.55], ['tonico', -.58, -.4], ['tonico', -.75, -.25], ['uisque', -.45, -.6], ['livros', 0, -.6], ['lamp_oleo', .85, -.6]]) q(n, a, b, F + .84, a * 5, n === 'lamp_oleo' ? .7 : 1); this.lamps.push([...this.w(.85, F + 1.5, -.6), 6]); q('cristaleira', 0, -5.05, F); this.col(0, F + 1.1, -5.05, 2, 2.2, .6); this.wallScreen(-3.7); this.wallScreen(3.7);
    q('lousa', -1.9, 4.3, F, 2.8); q('poltrona', 2.1, 4.4, F, -2.6); q('banco', -5.9, 3.7, F, B, 1.3); this.col(-5.95, F + .4, 3.7, .6, .8, 1.5); q('tina', 5.4, 3.6, F, 0, 1.2); q('jarro', 5.4, 3.6, F + .1); q('balde', 4.7, 4.3, F); q('armario', 5.9, 4.6, F, -B); this.col(5.9, F + .6, 4.6, .65, 1.2, 1.2); for (let i = 0; i < 5; i++) q('tonico', 5.9, 4.15 + i * .2, F + 1.18, i); this.chair(.9, .8, F, 3); this.caida(-1.2, .9, F, 1.2); q('relogio_p', 1.7, -5.34, F + 2.2, 0, 1.4); q('quadro1', -1.7, -5.34, F + 1.7, 0, 1.4); for (const a of [-1, 1]) this.lantern(a * 3.2, h - .6, 2.4, this.gi);
    this.spot(0, F + .84, -.4); this.spot(-3.4, F, 3.4); this.spot(3.6, F, 3.2); this.spot(3.7, F, -4.6);
  }
  wallScreen(x) { this.solid(x, 1.2, -3.8, .06, 1.7, 2, 0xe0d8c4, this.gi); }
  stable() {
    const w = 12, d = 14, h = 4, pal = [0x8f3f2a, 0x823725, 0x9a4a30]; const F = this.shell(w, d, h, { pal, trim: PALE, door: 3.2, noSide: 1, ripa: true, arr: PALE }); this.gable(w, d, h + .1, 3, ROOF, .6, 0x8f3f2a); this.sign(7, 0, 3.35, d / 2 + .14, 4.4, .7); const g = this.gi;
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { this.solid(s * 4.5, F + .7, -4 + i * 3.4, 2.8, 1.4, .12, 0x7e573b, g); g.box(s * 4.6, F + .2, -5.4 + i * 3.4, 2, .3, 1.4, 0xd9a94a); }
    this.hay(3.6, 5, F); this.hay(4.6, 5.1, F); this.hay(4, 5, F + .75); { const q = (n, a, b, y = F, r = 0, e = 1, o) => this.p(n, a, y, b, r, e, o), B = Math.PI / 2; for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { q('tina', s * 5.3, -5 + i * 3.4, F + .02, i, 1.1); if (i !== 1) q('balde', s * 3.4, -4.7 + i * 3.4, F, i + s); } this.barrel(-2.3, 6.2, F, this.gi); this.barrel(-5.3, 5.9, F, this.gi); this.sacks(-4.4, 6.2, F, this.gi); for (const [n, b, y] of [['pa', 4.6, 1.1], ['picareta', 5.1, 1.1], ['machado', 5.6, 1.3], ['vassoura', 4.1, .7]]) q(n, -5.8, b, F + y, B, 1.1); q('escadinha', 1.9, -6.2, F, .4, 1.2); this.table(-.6, -6.2, F, 1.6, .7); q('torno', -.1, -6.2, F + .84); q('lampiao', -1.1, -6.2, F + .84, 1); this.lantern(0, h - .7, 3.2, this.gi); this.musica('estabulo', [0, F + 1.5, 0]); } this.spot(0, F, -4); this.spot(-4.6, F, 5); this.spot(0, F, 1);
  }
  sacks(x, z, y = 0, g = this.g) { const o = { fora: g !== this.gi }; this.p('saco', x, y, z, .3, 1, o); this.p('saco', x + .5, y, z + .08, 2.1, .95, o); this.p('saco', x + .25, y + .17, z + .3, 4, .9, { ...o, rx: -1.35 }); this.col(x + .25, y + .25, z, 1, .5, .5); }
  logs(x, z, k = 0) { const g = this.g; g.push(x, 0, z, 0, k); for (let r = 0; r < 3; r++) for (let i = 0; i < 5 - r; i++) g.rod((i - (4 - r) / 2) * .24, .12 + r * .21, -.55, .55, .12, r & 1 ? 0x8a5c38 : 0x7a4c2c, 7); g.pop(); this.col(x, .35, z, 1.3, .7, 1.2); }
  rocker(x, z, y, r = 0) { this.p('balanco', x, y, z, r, 1.08, { fora: 1 }); this.col(x, y + .5, z, .55, 1, .6); }
  hitch(x, z, w = 3) { const g = this.g; for (const s of [-w / 2, w / 2]) { g.box(x + s, .55, z, .15, 1.15, .15, 0x775338); this.col(x + s, .5, z, .2, 1, .2); } g.box(x, 1, z, w + .5, .13, .13, 0x8a5a38); this.col(x, 1, z, w + .5, .13, .13); }
  hay(x, z, y = 0, g = this.g) { const R = () => this.r() - .5; g.box(x, y + .37, z, .99, .74, .8, 0xd9a645, 'xX'); g.box(x, y + .37, z, 1.05, .66, .72, 0xe3b659); for (const a of [-.25, .25]) g.box(x + a, y + .37, z, .035, .765, .825, 0x8a5a2a); for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1, a = R(), b = R(), l = .07 + this.r() * .13, tp = i % 3 === 0, p = tp ? [x + a, y + .74, z + b * .76] : i % 3 === 1 ? [x + a, y + .37 + b * .7, z + s * .4] : [x + s * .525, y + .37 + b * .6, z + a * .7], q = tp ? [R() * l * 2, l, R() * l * 2] : i % 3 === 1 ? [R() * l * 2, R() * l, s * l] : [s * l, R() * l, R() * l * 2], w = .008; const t = [p[0] + q[0], p[1] + q[1], p[2] + q[2]]; g.tri([p[0] - w, p[1] - w, p[2]], [p[0] + w, p[1] + w, p[2]], t, 0xf0cc74); g.tri([p[0] + w, p[1] + w, p[2]], [p[0] - w, p[1] - w, p[2]], t, 0xf0cc74); } this.col(x, y + .37, z, 1.05, .74, .8); }
  range() { // estande de tiro: armas raras
    const w = 12, d = 8, h = 3.6; const F = this.shell(w, d, h, { door: 1.8 }); this.porch(w, 2.4, d / 2, 3.1); this.flatRoof(w, d, h); this.facade(w, d / 2, h, 2.1, 8); const g = this.gi;
    { const q = (n, a, b, y = F, r = 0, e = 1, o) => this.p(n, a, y, b, r, e, o), B = Math.PI / 2, T = F + 1.105; this.musica('estande', [0, F + 1.4, 0]); for (let i = 0; i < 3; i++) q('balcao', -3 + i * 2, -.8, F); this.col(-1, F + .5, -.8, 6, 1.1, .7); for (const a of [-5.05, -1.6, -.1, 1.4]) q('armas_parede', a, -3.78, F + 1.2, 0, 1.15); for (const b of [.1, 1.6]) { q('estante', -w / 2 + .5, b, F, B); this.col(-w / 2 + .5, F + 1, b, .55, 2, 1.4); for (const [n, u, y] of [['caixote', 0, .18], ['livros', .3, .62], ['jarro', -.4, .62], ['malas', 0, 1.04], ['lampiao', .3, 1.46], ['garrafa1', -.3, 1.46]]) q(n, -w / 2 + .5, b + u, F + y, B, n === 'caixote' ? [.7, .7, .7] : n === 'malas' ? .6 : 1); } q('moedas', -.6, -.9, T); q('lamp_oleo', 1.7, -.9, T, 0, .7); q('caneca', -2.8, -.8, T, 1); this.lamps.push([...this.w(1.7, T + .5, -.9), 5]); for (const a of [-3, -.9, 1.1]) this.stool(a, .1, F); this.crate(5.2, 2.6, .8, F, this.gi); this.crate(5.1, 1.7, .7, F, this.gi); this.barrel(4.4, 3.2, F, this.gi); q('cartaz', 2.75, -3.83, F + 1.5, 0, 1); q('touro', -5.84, 3.1, F + 1.9, B, 1.8); q('tapete', -.8, 2, F + .025, 0, .85); this.chair(-3.5, 2.6, F, 2.4); q('quadro1', 5.83, .4, F + 1.6, -B, 1.5); }
    this.spot(-2.5, F + 1, -.8, 1); this.spot(.6, F + 1, -.8, 1); this.spot(4.6, F, -2.6, 1); this.spot(3.6, F, 2.4);
    this.fence(-w / 2, -5, -w / 2, -30); this.fence(w / 2, -5, w / 2, -30); this.solid(0, .5, -8, w - 2, 1, .4, 0x8c5f40);
    for (let i = 0; i < 4; i++) { const x = -4.2 + i * 2.8, z = -18 - (i % 3) * 5; this.g.box(x, .7, z, .14, 1.4, .14, 0x775338); this.g.push(x, 1.7, z + .1, Math.PI / 2); this.g.cyl(0, 0, 0, .62, .62, .08, 0xe8dcc4, 12); this.g.cyl(0, .02, 0, .4, .4, .08, 0xa03020, 12); this.g.cyl(0, .04, 0, .16, .16, .08, 0xe8dcc4, 8); this.g.pop(); this.col(x, 1.1, z, 1, 2.2, .2); }
    for (let i = 0; i < 4; i++) this.hay(-4 + i * 2.6, -31);
  }
  tower() { const G = [this.g, this.far]; for (const g of G) { for (const a of [-1.5, 1.5]) for (const b of [-1.5, 1.5]) g.box(a, 3.4, b, .26, 6.8, .26, 0x6b4028); g.box(0, 6.8, 0, 4.4, .2, 4.4, 0x7e573b); g.cyl(0, 6.9, 0, 1.85, 1.75, 3.1, 0x945c3c, 12); g.loft([{ p: [0, 10, 0], rx: 2.15, col: 0x7a4a38 }, { p: [0, 11.3, 0], rx: .1, col: 0x7a4a38 }], 12); } for (const y of [2, 4.4]) for (const s of [-1.5, 1.5]) { this.g.box(0, y, s, 3, .14, .12, 0x775338); this.g.box(s, y, 0, .12, .14, 3, 0x775338); } for (const y of [7.4, 9.2]) this.g.cyl(0, y, 0, 1.87, 1.87, .1, IRON, 12, false); for (const a of [-1.5, 1.5]) for (const b of [-1.5, 1.5]) this.col(a, 3.4, b, .3, 6.8, .3); this.col(0, 8.6, 0, 3.4, 3.6, 3.4); }
  windmill() { for (const g of [this.g, this.far]) { for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) g.loft([{ p: [a * 1.2, 0, b * 1.2], rx: .1, col: 0x6b4028 }, { p: [a * .25, 9, b * .25], rx: .08, col: 0x6b4028 }], 4); for (let i = 0; i < 14; i++) { const t = i / 14 * Math.PI * 2; g.push(0, 9.3, .5, 0, 0, t); g.quad([-.12, .4, 0], [.12, .4, 0], [.34, 2, .12], [-.34, 2, -.02], 0x9a8a78); g.quad([-.34, 2, -.02], [.34, 2, .12], [.12, .4, 0], [-.12, .4, 0], 0x8a7a68); g.pop(); } g.box(0, 9.3, -1.2, .06, .9, 1.3, 0x9a8a78); } for (let i = 1; i < 5; i++) { const s = 2.4 * (1 - i * .16); this.g.box(0, i * 1.9, s / 2, s, .08, .08, 0x775338); this.g.box(0, i * 1.9, -s / 2, s, .08, .08, 0x775338); this.g.box(s / 2, i * 1.9, 0, .08, .08, s, 0x775338); this.g.box(-s / 2, i * 1.9, 0, .08, .08, s, 0x775338); } this.col(0, 4, 0, 1.6, 8, 1.6); }
  trough() { const g = this.g; g.box(0, .5, 0, 2.2, .12, .7, 0x775338); for (const s of [-.33, .33]) g.box(0, .72, s, 2.2, .4, .07, 0x8a5a38); for (const s of [-1.07, 1.07]) g.box(s, .6, 0, .08, .9, .76, 0x775338); this.poca(0, .83, 0, 1.03, .295, .27); this.col(0, .5, 0, 2.2, 1, .7); }
  // água parada de cocho: centro, meia largura, meia fundura e profundidade (a malha fica em world.js)
  poca(x, y, z, a, b, f, red = false) { const P = [[-a, -b], [a, -b], [a, b], [-a, b]].map(([i, j]) => [...this.w(x + i, y, z + j), i, j]); (this.pocas ||= []).push({ P, a, b, f, red }); }
  well() { // poço de pedra: três fiadas de blocos, borda grossa, telhadinho de tábuas, sarilho com corda e balde
    const g = this.g, R = g.rand, T = Math.PI * 2, PED = [0xa39078, 0x8f7c68, 0xb09c82, 0x7f6f60, 0x9a8069], kd = g.kind; g.kind = K.cimento;
    for (let f = 0; f < 3; f++) for (let i = 0; i < 12; i++) { const a = (i + (f % 2) * .5) / 12 * T, h = .29, w = .53 + R() * .05; g.push(Math.cos(a) * .98, .13 + f * .285, Math.sin(a) * .98, (R() - .5) * .04, -a + Math.PI / 2, (R() - .5) * .05); g.box(0, 0, 0, w, h - .012, .27 + R() * .06, PED[R() * 5 | 0]); g.pop(); }
    for (let i = 0; i < 10; i++) { const a = (i + .3) / 10 * T; g.push(Math.cos(a) * .97, .93, Math.sin(a) * .97, 0, -a + Math.PI / 2, (R() - .5) * .03); g.box(0, 0, 0, .64, .13, .43, i % 2 ? 0xb8a58a : 0xa8957c); g.pop(); }
    for (let i = 0; i < 9; i++) { const a = i / 9 * T + .2, q = 1.28 + R() * .16; g.push(Math.cos(a) * q, .02, Math.sin(a) * q, 0, R() * 3, 0); g.box(0, 0, 0, .34 + R() * .2, .08, .28, PED[R() * 5 | 0]); g.pop(); }
    g.loft([{ p: [0, .2, 0], rx: .84, col: 0x3a322b }, { p: [0, .9, 0], rx: .84, col: 0x5a4d41 }], 14, false, true); g.kind = 0;
    { const p = i => { const a = i / 14 * T; return [Math.cos(a) * .85, .28, Math.sin(a) * .85]; }; for (let i = 0; i < 14; i++) g.tri([0, .28, 0], p(i + 1), p(i), 0x1c211d); } this.poca(0, .62, 0, .84, .84, 1.2, true);
    for (const s of [-1, 1]) { g.box(0, 1.45, s * 1.16, .17, 2.9, .17, 0x6e4a32); g.box(0, .12, s * 1.16, .34, .24, .3, 0x5c3d29); for (const q of [-1, 1]) { g.push(q * .3, 2.5, s * 1.16, 0, 0, q * .8); g.box(0, 0, 0, .09, .8, .09, 0x7a5338); g.pop(); } g.box(0, 2.72, s * 1.16, 1.5, .1, .11, 0x664532); }
    g.box(0, 2.98, 0, .13, .13, 2.75, 0x5c3d29); g.rod(0, 1.72, -1.2, 1.2, .085, 0x7f5a3c, 8); g.rod(0, 1.72, -.26, .26, .135, 0xb99a68, 9); for (let i = 0; i < 5; i++) g.rod(0, 1.72, -.24 + i * .105, -.2 + i * .105, .15, 0xd0b27c, 9);
    g.rod(0, 1.72, 1.2, 1.42, .03, 0x4c4a4e, 6); g.box(0, 1.56, 1.42, .05, .36, .05, 0x4c4a4e); g.rod(0, 1.4, 1.4, 1.62, .038, 0x8c6142, 6);
    g.cyl(.14, 1.24, 0, .014, .014, .48, 0xc8a870, 5); g.cyl(.14, .96, 0, .13, .17, .28, 0x8c6142, 9, false); g.cyl(.14, .97, 0, .12, .12, .02, 0x4a3424, 9); for (const y of [1.0, 1.17]) g.cyl(.14, y, 0, .148 + (y - 1) * .15, .152 + (y - 1) * .15, .03, 0x4c4a4e, 9, false); for (const s of [-1, 1]) { g.push(.14, 1.29, s * .08, s * -.75, 0, 0); g.box(0, 0, 0, .014, .24, .014, 0x4c4a4e); g.pop(); }
    for (const s of [-1, 1]) { g.push(0, 3.08, 0, 0, 0, -s * .62); for (let i = 0; i < 4; i++) for (let k = 0; k < 7; k++) { const w = 2.9 / 7; g.box(s * (.2 + i * .33), .02 + (3 - i) * .018 + R() * .012, -1.45 + (k + .5) * w + (R() - .5) * .02, .4 + R() * .05, .035, w - .02, WOOD[R() * 5 | 0]); } g.box(s * .72, -.035, 0, 1.4, .05, 2.6, 0x5c3d29); g.pop(); }
    g.box(0, 3.13, 0, .2, .06, 3, 0x664532); g.kind = kd; this.col(0, .5, 0, 2.3, 1, 2.3); for (const s of [-1, 1]) this.col(0, 1.5, s * 1.16, .2, 3, .2); }
  wagon() { const g = this.g; g.box(0, 1, 0, 3.4, .12, 1.5, 0x8a5a38); for (const s of [-.75, .75]) for (const y of [1.2, 1.5]) g.box(0, y, s, 3.4, .24, .07, 0x945c3c); for (const s of [-1.7, 1.7]) g.box(s, 1.35, 0, .07, .6, 1.5, 0x945c3c); g.box(2.8, .8, 0, 2.2, .1, .1, 0x775338); for (const x of [-1.1, 1.1]) for (const s of [-.95, .95]) { for (let i = 0; i < 12; i++) { g.push(x, .6, s, 0, 0, i * Math.PI / 6); g.box(0, .58, 0, .34, .1, .09, 0x5e3820); if (i < 6) g.box(0, 0, 0, .06, 1.1, .05, 0x775338); g.pop(); } } this.col(0, .85, 0, 3.4, 1.7, 1.9); }
  galpao() { // galpão do duelo de segunda chance
    const w = 14, d = 22, h = 4.6, F = 0; this.pal = WOOD; this.arr = TRIM; this.ripa = true; this.venez = false; for (let i = 0; i < 37; i++) this.g.box(0, .01, -d / 2 + .3 + i * .594, w, .02, .56, i % 2 ? 0xc89858 : 0xc08f50, 'y'); this.col(0, -.5, 0, w, 1, d);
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
