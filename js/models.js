// Modelos low poly: cowboys, cavalos, armas e itens. Um personagem inteiro = uma malha com esqueleto.
import { G, THREE, MAT } from './geo.js';
import { rng } from './util.js';
import { REVOLVERS, HATS, JACKETS, WEAPONS } from './data.js';

// ---------- esqueleto humano ----------
export const HB = [[-1, 0, .95, 0], [0, 0, .12, 0], [1, 0, .2, 0], [2, 0, .3, 0], [2, .2, .2, 0], [4, 0, -.29, 0], [5, 0, -.26, 0], [2, -.2, .2, 0], [7, 0, -.29, 0], [8, 0, -.26, 0], [0, .095, -.03, 0], [10, 0, -.44, 0], [11, 0, -.42, 0], [0, -.095, -.03, 0], [13, 0, -.44, 0], [14, 0, -.42, 0]];
const LOOK = {
  cowboy: { skin: 0xd99a70, shirt: 0x40678c, vest: 0x86492a, pants: 0xb09a72, boot: 0x7c4a2e, hair: 0x4a2a1a, belt: 0x5e3820, roll: 1, pack: 1 },
  xerife: { skin: 0xc98a60, shirt: 0xcdb48a, coat: 0x86552f, len: .62, pants: 0x553826, boot: 0x5e3a24, hair: 0x38241a, belt: 0x4a2c1a, scarf: 0x6e4028, mus: 1, star: 1 },
  foradalei: { skin: 0xc68a62, shirt: 0x34302f, vest: 0x26211f, pants: 0x453d38, boot: 0x3b2a22, hair: 0x1f1815, belt: 0x5e3820, scarf: 0xa5281f, mask: 1, sash: 0xa5281f, glove: 0x2a2422, band: 1, wrap: 1 },
  cowgirl: { skin: 0xe0a47c, shirt: 0xe2d4b6, vest: 0x7a4326, pants: 0x3a5a78, boot: 0x7e3a22, hair: 0x9a3a1c, belt: 0x5e3820, fem: 1, tall: 1, roll: 1 },
  jaqueta: { skin: 0xd2936a, shirt: 0xd6cbb6, vest: 0x40332c, coat: 0x40332d, len: .34, cape: 1, pants: 0x362c28, boot: 0x5a3a26, hair: 0x4a3a30, belt: 0x5e3820, stub: 1 },
};
export function hatGeo(g, id, y0 = 0) {
  const h = HATS[id], c = h.col; g.push(0, y0, 0, .04);
  // aba curvada para cima nas laterais
  const seg = 14, P = (r, t, y) => { const X = Math.cos(t), Z = Math.sin(t); return [X * r * .95, y + Math.pow(Math.abs(X), 3) * (r - .1) * .42 - Math.abs(Z) * (r - .1) * .1, Z * r * 1.12]; };
  for (let i = 0; i < seg; i++) { const a = i / seg * 6.2832, b = (i + 1) / seg * 6.2832; const k = g.j(); g.quad(P(.24, a, .015), P(.24, b, .015), P(.1, b, .03), P(.1, a, .03), c, k); g.quad(P(.24, b, 0), P(.24, a, 0), P(.1, a, .005), P(.1, b, .005), c, k * .7); g.quad(P(.24, a, 0), P(.24, b, 0), P(.24, b, .015), P(.24, a, .015), c, k * .85); }
  g.loft([{ p: [0, .0, 0], rx: .122, ry: .138, col: h.band }, { p: [0, .045, 0], rx: .12, ry: .136, col: c }, { p: [0, .11, 0], rx: .108, ry: .126, col: c }, { p: [0, .155, .01], rx: .07, ry: .1, col: c }, { p: [0, .135, .01], rx: .022, ry: .07, col: c }], 10);
  if (h.star) { g.push(0, .045, -.14); star(g, .034, .012, 0xe8c25a); g.pop(); } g.pop();
}
export function star(g, r, t, c, n = 5) { for (let i = 0; i < n * 2; i++) { const a = i / n * Math.PI + Math.PI / 2, b = (i + 1) / n * Math.PI + Math.PI / 2, R = i & 1 ? r * .45 : r, S = i & 1 ? r : r * .45; g.tri([Math.cos(b) * S, Math.sin(b) * S, 0], [Math.cos(a) * R, Math.sin(a) * R, 0], [0, 0, -t], c, i & 1 ? 1.1 : .9); } }
const cacheC = new Map();
export function charGeo(id, hat, jacket, fp = false, gear = '') {
  const key = [id, hat, jacket, fp, gear].join(); if (cacheC.has(key)) return cacheC.get(key);
  const L = { ...LOOK[id] }, g = new G(rng(5)).skin(); g.jit = .05; const F = L.fem ? .9 : 1;
  if (jacket) { const J = JACKETS[jacket]; if (L.coat) L.coat = J.col; else { L.coat = J.col; L.len = .8; } }
  const w = (a, b, t) => t === undefined ? [[a, 1]] : [[a, 1 - t], [b, t]], up = L.coat || L.shirt;
  const arms = () => { for (const [s, a, f, h] of [[1, 4, 5, 6], [-1, 7, 8, 9]]) {
    const x = s * .2 * (L.fem ? .9 : 1), sk = L.skin, e = L.roll && !jacket, A = L.fem ? .85 : 1;
    g.loft([{ p: [x - s * .05, 1.535, 0], rx: .03, col: up, w: w(2) }, { p: [x - s * .022, 1.515, 0], rx: .058 * A, col: up, w: w(2, a, .3) }, { p: [x - s * .002, 1.475, 0], rx: .073 * A, col: up, w: w(2, a, .6) }, { p: [x + s * .006, 1.4, 0], rx: .07 * A, col: up, w: w(a) }, { p: [x, 1.24, 0], rx: .057 * A, col: up, w: w(a) }, { p: [x, 1.18, .004], rx: .056 * A, col: up, w: w(a, f, .5) }, { p: [x, 1.12, 0], rx: .055 * A, col: e ? sk : up, w: w(f) }, ...(e ? [] : [{ p: [x, .97, 0], rx: .05 * A, col: L.glove || 0xe0d0b0, w: w(f) }]), { p: [x, .94, 0], rx: .036 * A, col: L.glove || sk, w: w(f, h, .5) }, { p: [x, .91, 0], rx: .034 * A, col: sk, w: w(h) }], 8);
    if (e) g.loft([{ p: [x, 1.15, 0], rx: .066 * A, col: L.shirt, w: w(f) }, { p: [x, 1.1, 0], rx: .064 * A, col: L.shirt, w: w(f) }], 8);
    // mão com dedos fechando para a palma
    g.bone = h; const c = L.glove || sk; g.loft([{ p: [x, .925, 0], rx: .024, ry: .034, col: c }, { p: [x, .88, -.003], rx: .023, ry: .043, col: c }, { p: [x, .845, -.003], rx: .02, ry: .042, col: c }], 7);
    for (let i = 0; i < 4; i++) { const z = -.033 + i * .021, l = [.95, 1.05, 1, .8][i]; g.push(x, .848, z, 0, 0, -s * .75); g.box(0, -.019 * l, 0, .019, .042 * l, .019, c); g.push(0, -.038 * l, 0, 0, 0, -s * 1.15); g.box(0, -.016 * l, 0, .017, .036 * l, .018, c); g.pop().pop(); }
    g.push(x - s * .012, .89, -.038, .75, 0, -s * .5); g.box(0, -.022, 0, .02, .056, .02, c); g.pop(); g.bone = 0;
  } };
  if (fp) { arms(); const o = g.build(); cacheC.set(key, o); return o; }
  // pernas e botas
  for (const [s, t, n, f] of [[1, 10, 11, 12], [-1, 13, 14, 15]]) {
    const x = s * .095 * F, bt = L.tall ? .43 : .24, W = L.fem ? .88 : 1;
    g.loft([{ p: [x * .9, .97, 0], rx: .088 * W, ry: .1, col: L.pants, w: w(0, t, .4) }, { p: [x, .86, 0], rx: .092 * W, ry: .1, col: L.pants, w: w(t) }, { p: [x * 1.05, .66, 0], rx: .075 * W, col: L.pants, w: w(t) }, { p: [x * 1.08, .5, -.005], rx: .062 * W, col: L.pants, w: w(t, n, .4) }, { p: [x * 1.08, .44, -.002], rx: .061 * W, col: L.pants, w: w(n) }, { p: [x * 1.1, L.tall ? .4 : .13, .008], rx: .062 * W, col: L.pants, w: w(n) }], 8);
    g.loft([{ p: [x * 1.1, bt, .006], rx: .074 * W, col: L.boot, w: w(n) }, { p: [x * 1.1, bt - .05, .006], rx: .07 * W, col: L.boot, w: w(n) }, { p: [x * 1.1, .1, .006], rx: .056, col: L.boot, w: w(n, f, .5) }, { p: [x * 1.1, .05, .006], rx: .058, col: L.boot, w: w(f) }], 8);
    g.bone = f; g.loft([{ p: [x * 1.1, .05, .06], rx: .048, ry: .052, col: L.boot }, { p: [x * 1.1, .05, -.06], rx: .052, ry: .05, col: L.boot }, { p: [x * 1.12, .035, -.14], rx: .046, ry: .035, col: L.boot }, { p: [x * 1.12, .025, -.2], rx: .02, ry: .022, col: L.boot }], 8); g.box(x * 1.1, .012, .045, .08, .03, .05, 0x2a1c14); g.bone = 0;
    if (L.wrap) for (const y of [.3, .22, .15]) g.loft([{ p: [x * 1.1, y, .006], rx: .07, col: 0x6e4a32, w: w(n) }, { p: [x * 1.1, y - .025, .006], rx: .07, col: 0x6e4a32, w: w(n) }], 8);
  }
  // tronco: camisa na frente, colete/casaco dos lados
  const lay = (o, col, two) => [[.92, .158, .112, 0], [1.02, .148, .106, 0, 1], [1.12, .15, .108, 1], [1.26, .178, .122, 1, 2], [1.4, .198, .126, 2], [1.49, .16, .1, 2], [1.545, .068, .066, 2]].map(([y, a, b, i, j]) => ({ p: [0, y, y > 1.2 && L.fem ? -.012 : 0], rx: a * F * (L.fem && y > 1 && y < 1.2 ? .84 : 1) + o, ry: b * F * (L.fem && Math.abs(y - 1.3) < .1 ? 1.14 : 1) + o, col, w: j === undefined ? w(i) : w(i, j, .5) }));
  g.loft(lay(0, L.shirt), 12); const front = (k, c) => t => { const d = Math.abs(((t - Math.PI * 1.5 + 9.4248) % 6.2832) - Math.PI); return d < k ? null : c; };
  if (L.vest) g.loft(lay(.012, front(.42, L.vest)).slice(1, 6), 12, false, true);
  if (L.vest && !L.coat) for (const s of [-1, 1]) for (const y of [1.12, 1.2, 1.28]) { g.bone = 1; g.box(s * .055, y, -.128, .014, .014, .012, 0xc9a24a); }
  if (L.coat) {
    g.loft(lay(.024, front(L.cape ? .5 : .62, L.coat)).slice(0, 6), 12, false, true); const b = L.len, q = t => Math.cos(t) > 0;
    const sk = (y, a, c, o) => ({ p: [0, y, 0], rx: a, ry: c, col: front(.85, L.coat), w: o });
    // aba do casaco: cada lado segue a coxa
    const seg = 12, R = [[.95, .182, .138, 0], [.8, .205, .165, .45], [b, .235, .2, .6]], pt = (r, s) => { const t = (s + .5) / seg * 6.2832; return [Math.cos(t) * r[1], r[0], Math.sin(t) * r[2]]; }, ww = (r, s) => { const X = Math.cos((s + .5) / seg * 6.2832), T = X > .1 ? 10 : X < -.1 ? 13 : 0; return T && r[3] ? w(0, T, r[3] * Math.min(1, Math.abs(X) * 1.5)) : w(0); };
    for (let i = 0; i < 2; i++) for (let s = 0; s < seg; s++) { if (front(.8, 1)((s + 1) / seg * 6.2832) === null) continue; const t = (s + 1) % seg, A = R[i], B = R[i + 1], a = pt(A, s), b2 = pt(A, t), c = pt(B, t), d = pt(B, s), k = g.j(), u = [0, a[1], 0]; for (const [m, z] of [[u, k], [a.map(v => v * 3), k * .65]]) { g.out(a, b2, c, m, L.coat, z, ww(A, s), ww(A, t), ww(B, t)); g.out(a, c, d, m, L.coat, z, ww(A, s), ww(B, t), ww(B, s)); } }
    g.bone = 2; for (const s of [-1, 1]) { g.push(s * .085, 1.42, -.135, .1, 0, s * .35); g.box(0, 0, 0, .06, .2, .014, L.coat); g.pop(); }
    if (L.cape) g.loft([{ p: [0, 1.55, 0], rx: .09, ry: .085, col: front(.3, L.coat), w: w(2) }, { p: [0, 1.5, 0], rx: .235, ry: .15, col: front(.5, L.coat), w: w(2) }, { p: [0, 1.32, 0], rx: .285, ry: .175, col: L.coat, w: w(2) }], 12, false, true);
  }
  if (jacket === 'la') { g.bone = 2; g.loft([{ p: [0, 1.52, .005], rx: .115, ry: .1, col: 0xd8c8a8 }, { p: [0, 1.57, .015], rx: .1, ry: .095, col: 0xd8c8a8 }], 10); }
  // cinto, fivela, coldre
  g.bone = 0; g.loft([{ p: [0, .93, 0], rx: .172 * F, ry: .126, col: L.belt }, { p: [0, .985, 0], rx: .168 * F, ry: .122, col: L.belt }], 12, false); g.box(0, .957, -.126, .06, .05, .014, 0xd0a848);
  for (let i = 0; i < 9; i++) { const t = -.2 + i * .13; g.box(Math.cos(t + Math.PI) * .174 * F, .96, Math.sin(t + Math.PI) * -.128, .012, .04, .012, 0xc9a24a); }
  if (L.sash) { g.loft([{ p: [0, .985, 0], rx: .17, ry: .125, col: L.sash }, { p: [0, 1.05, 0], rx: .16, ry: .118, col: L.sash }], 12, false); g.push(-.15, .83, -.06, 0, 0, -.1); g.box(0, 0, 0, .05, .34, .02, L.sash); g.pop(); }
  g.bone = 10; g.push(.185 * F, .84, -.01, -.12, 0, .06); g.loft([{ p: [0, .1, 0], rx: .03, ry: .055, col: 0x7a4526 }, { p: [0, -.02, 0], rx: .028, ry: .045, col: 0x7a4526 }, { p: [0, -.16, 0], rx: .016, ry: .024, col: 0x7a4526 }], 7); g.pop();
  // lenço
  g.bone = 2; if (L.scarf) { g.loft([{ p: [0, 1.49, 0], rx: .125, ry: .115, col: L.scarf }, { p: [0, 1.545, -.005], rx: .1, ry: .1, col: L.scarf }, { p: [0, 1.58, -.005], rx: .075, ry: .078, col: L.scarf }], 9, false); g.tri([.1, 1.52, -.1], [-.1, 1.52, -.1], [0, 1.33, -.145], L.scarf); g.tri([-.1, 1.52, -.1], [.1, 1.52, -.1], [0, 1.33, -.13], L.scarf, .7); }
  else for (const s of [-1, 1]) { g.push(s * .045, 1.535, -.07, .5, 0, s * .6); g.box(0, 0, 0, .06, .05, .014, L.shirt); g.pop(); }
  if (L.star) { g.push(-.12, 1.36, -.158, .1); star(g, .05, .014, 0xf0c040, 6); g.pop(); }
  const strap = (c, bul) => { for (let i = 0; i < 26; i++) { const t = i / 26 * 6.2832, X = Math.cos(t), Z = Math.sin(t), O = L.coat ? .03 : .018, y = 1.28 + X * .2, W = Math.abs(y - 1.4) < .07 ? .2 : .178; g.bone = y > 1.22 ? 2 : 1; g.push(X * (W + O), y, Z * (.126 + O), 0, -t, 0); g.box(0, 0, 0, .014, .055, .055, c); if (bul && Z < .3) g.box(.012, 0, 0, .016, .05, .016, 0xd0a040); g.pop(); } };
  if (L.band || gear.includes('b')) strap(0x6a3c22, 1); else if (L.pack) strap(0x6a3c22, 0);
  if (L.pack && !jacket) { g.bone = 2; g.loft([{ p: [0, 1.14, .2], rx: .13, ry: .075, col: 0x84482a }, { p: [0, 1.36, .195], rx: .125, ry: .07, col: 0x84482a }, { p: [0, 1.42, .17], rx: .1, ry: .04, col: 0x74401f }], 8); g.box(0, 1.31, .27, .2, .12, .02, 0x74401f); g.box(0, 1.27, .285, .03, .04, .01, 0xc9a24a); g.push(0, 1.46, .18, 0, 0, Math.PI / 2); g.cyl(0, -.15, 0, .045, .045, .3, 0xa8895c, 8); g.pop(); }
  arms();
  // cabeça
  g.bone = 3; const S = L.skin, dk = 0x2a1a14;
  g.loft([{ p: [0, 1.53, .008], rx: .05, ry: .052, col: S, w: w(2) }, { p: [0, 1.59, 0], rx: .05, ry: .055, col: S }, { p: [0, 1.595, -.02], rx: .058, ry: .072, col: S }, { p: [0, 1.64, -.012], rx: .083 * (L.fem ? .93 : 1), ry: .102, col: S }, { p: [0, 1.72, -.004], rx: .093, ry: .112, col: S }, { p: [0, 1.79, 0], rx: .09, ry: .11, col: L.hair }, { p: [0, 1.84, .005], rx: .06, ry: .08, col: L.hair }], 10);
  for (const s of [-1, 1]) {
    g.box(s * .037, 1.715, -.109, .032, .014, .012, 0xf0e6da); g.box(s * .035, 1.715, -.1125, .014, .015, .012, dk); g.push(s * .038, 1.74, -.113, 0, 0, s * (L.fem ? .05 : .28)); g.box(0, 0, 0, .046, .012, .018, L.hair); g.pop();
    g.box(s * .095, 1.695, .01, .018, .045, .03, S); g.box(s * .088, 1.73, .0, .018, .07, .06, L.hair);
  }
  g.loft([{ p: [0, 1.728, -.108], rx: .01, ry: .01, col: S }, { p: [0, 1.68, -.128], rx: .018, ry: .018, col: S }, { p: [0, 1.668, -.11], rx: .014, ry: .01, col: S }], 5);
  g.box(0, 1.637, -.104, .048, .008, .01, L.fem ? 0xb04a3a : 0x8a4a38);
  if (L.mus) { for (const s of [-1, 1]) { g.push(s * .022, 1.652, -.112, 0, 0, s * -.3); g.box(0, 0, 0, .05, .018, .02, L.hair); g.pop(); } }
  if (L.stub) g.loft([{ p: [0, 1.59, -.022], rx: .06, ry: .075, col: 0x9a7458 }, { p: [0, 1.63, -.014], rx: .083, ry: .103, col: 0x9a7458 }, { p: [0, 1.65, -.012], rx: .085, ry: .103, col: 0x9a7458 }], 10, false);
  if (L.mask) { g.loft([{ p: [0, 1.545, -.03], rx: .07, ry: .085, col: L.scarf }, { p: [0, 1.62, -.018], rx: .09, ry: .112, col: L.scarf }, { p: [0, 1.69, -.012], rx: .098, ry: .124, col: L.scarf }], 10, false); }
  g.loft([{ p: [0, 1.62, .045], rx: .07, ry: .06, col: L.hair }, { p: [0, 1.72, .03], rx: .097, ry: .095, col: L.hair }, { p: [0, 1.79, .02], rx: .094, ry: .1, col: L.hair }], 9);
  if (L.fem) { g.loft([{ p: [0, 1.76, .05], rx: .11, ry: .08, col: L.hair }, { p: [0, 1.64, .075], rx: .125, ry: .065, col: L.hair }, { p: [.02, 1.52, .1], rx: .13, ry: .055, col: L.hair }, { p: [.04, 1.4, .13], rx: .09, ry: .045, col: L.hair }, { p: [.05, 1.32, .14], rx: .03, ry: .02, col: L.hair }], 8); for (const s of [-1, 1]) g.loft([{ p: [s * .095, 1.75, -.02], rx: .02, ry: .035, col: L.hair }, { p: [s * .112, 1.62, -.03], rx: .024, ry: .035, col: L.hair }, { p: [s * .12, 1.5, -.05], rx: .01, ry: .015, col: L.hair }], 6); }
  hatGeo(g, hat, 1.765); const o = g.build(); cacheC.set(key, o); return o;
}

// ---------- armas ----------
const cacheI = new Map(), item = (k, fn) => { if (!cacheI.has(k)) { const g = new G(rng(9)); g.jit = .04; fn(g); cacheI.set(k, g.build()); } return cacheI.get(k); };
const ST = 0x4a4a50, BR = 0xc09a44, WD = 0x9a5630;
export const revolverGeo = id => item('rev_' + id, g => {
  const r = REVOLVERS[id], B = r.barrel, z0 = -.115;
  g.push(0, .045, 0); g.rod(0, .012, z0, z0 - B, .0115, r.metal, 8); g.rod(.004, -.008, z0, z0 - B * .72, .006, r.metal, 6);
  g.box(0, .03, z0 - B + .014, .005, .018, .02, r.metal); g.box(0, .029, -.012, .014, .012, .012, r.metal); // miras
  g.rod(0, 0, -.052, -.108, .0235, r.metal, 10); for (let i = 0; i < 6; i++) { const t = i / 6 * 6.2832 + .5; g.push(Math.cos(t) * .0215, Math.sin(t) * .0215, -.088, 0, 0, t); g.box(0, 0, 0, .006, .011, .038, 0x2a2a2e); g.pop(); }
  g.box(0, .024, -.075, .02, .01, .095, r.frame); g.box(0, -.024, -.07, .02, .012, .1, r.frame); g.box(0, 0, -.117, .024, .046, .012, r.frame); g.box(0, -.002, -.03, .026, .05, .04, r.frame);
  g.push(0, .028, .002, -.5); g.box(0, .006, 0, .01, .034, .012, r.metal); g.pop();
  for (let i = 0; i < 6; i++) { const t = i / 6 * Math.PI; g.push(0, -.03 - Math.sin(t + .26) * .026, -.052 - Math.cos(t + .26) * .024, -(t + .26) + Math.PI / 2); g.box(0, 0, 0, .007, .005, .015, r.frame); g.pop(); } g.push(0, -.042, -.047, .25); g.box(0, 0, 0, .006, .022, .006, ST); g.pop();
  g.loft([{ p: [0, .004, -.012], rx: .0145, ry: .024, col: r.frame }, { p: [0, -.022, .0], rx: .0155, ry: .02, col: r.grip }, { p: [0, -.06, .012], rx: .017, ry: .019, col: r.grip }, { p: [0, -.095, .034], rx: .019, ry: .023, col: r.grip }, { p: [0, -.108, .042], rx: .017, ry: .022, col: r.grip }], 8); g.pop();
});
export const winchesterGeo = rare => item('win' + (rare ? 1 : 0), g => {
  const M = rare ? 0xc8ccd4 : BR, W = rare ? 0x5e3322 : WD;
  g.rod(0, .06, -.14, -.72, .011, ST, 8); g.rod(0, .034, -.14, -.66, .0095, ST, 8); // cano e tubo
  g.loft([{ p: [0, .042, -.15], rx: .022, ry: .028, col: W }, { p: [0, .042, -.4], rx: .019, ry: .023, col: W }], 8); g.box(0, .046, -.4, .044, .05, .014, M); g.box(0, .046, -.6, .03, .05, .012, M);
  g.box(0, .04, -.075, .034, .07, .17, M); g.box(.0175, .05, -.08, .002, .022, .06, 0x33302c); g.box(0, .078, -.06, .018, .012, .12, ST); g.push(0, .088, .02, -.5); g.box(0, 0, 0, .01, .03, .01, ST); g.pop();
  g.box(0, .082, -.71, .005, .024, .014, ST); g.box(0, .084, -.2, .018, .014, .02, ST);
  g.loft([{ p: [0, .038, -.005], rx: .016, ry: .03, col: W }, { p: [0, .014, .07], rx: .017, ry: .024, col: W }, { p: [0, -.012, .16], rx: .02, ry: .038, col: W }, { p: [0, -.035, .33], rx: .021, ry: .06, col: W }], 8); g.box(0, -.037, .335, .04, .125, .012, M);
  const loop = [[0, .0, -.13], [0, -.028, -.11], [0, -.032, -.05], [0, -.03, .0], [0, -.05, .05], [0, -.045, .085], [0, -.008, .075]]; for (let i = 1; i < loop.length; i++) { const a = loop[i - 1], b = loop[i], dy = b[1] - a[1], dz = b[2] - a[2]; g.push(0, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, Math.atan2(-dy, dz)); g.box(0, 0, 0, .009, .007, Math.hypot(dy, dz) + .005, ST); g.pop(); } g.push(0, -.012, -.045, .3); g.box(0, 0, 0, .006, .028, .006, ST); g.pop();
});
export const rifleGeo = rare => item('rif' + (rare ? 1 : 0), g => {
  const W = rare ? 0x4e2c1e : 0x8a4c2a, S = rare ? 0xb8963e : 0x34343a;
  g.rod(0, .058, -.12, -.72, .0115, 0x34343a, 8); g.loft([{ p: [0, .034, .0], rx: .021, ry: .028, col: W }, { p: [0, .036, -.2], rx: .021, ry: .026, col: W }, { p: [0, .042, -.55], rx: .016, ry: .02, col: W }], 8);
  g.rod(0, .062, .03, -.16, .016, S, 8); g.box(0, .046, -.5, .038, .042, .014, 0x34343a); g.box(0, .078, -.21, .014, .016, .05, 0x34343a); g.box(0, .08, -.7, .005, .022, .014, 0x34343a); g.box(0, .083, .02, .016, .014, .01, 0x34343a);
  g.push(.02, .055, .012, 0, 0, -.7); g.box(.02, 0, 0, .045, .01, .01, S); g.rock(.045, -.009, 0, .011, .018, .011, S, 6); g.pop();
  g.loft([{ p: [0, .034, .01], rx: .019, ry: .027, col: W }, { p: [0, .008, .08], rx: .018, ry: .025, col: W }, { p: [0, -.014, .17], rx: .02, ry: .04, col: W }, { p: [0, -.036, .33], rx: .021, ry: .06, col: W }], 8); g.box(0, -.038, .336, .042, .128, .016, 0x1f1d1e);
  for (let i = 0; i < 6; i++) { const t = (i + .5) / 6 * Math.PI; g.push(0, .006 - Math.sin(t) * .03, -.04 - Math.cos(t) * .034, -t + Math.PI / 2); g.box(0, 0, 0, .008, .005, .02, 0x34343a); g.pop(); } g.push(0, -.008, -.035, .3); g.box(0, 0, 0, .006, .024, .006, ST); g.pop();
});
export const weaponGeo = (id, skin) => { const w = WEAPONS[id]; return w.type === 'rev' ? revolverGeo(w.skin || skin || 'cano_longo') : w.type === 'rifle' ? rifleGeo(w.rare) : winchesterGeo(w.rare); };
export const muzzle = { rev: [0, .057, -.36], rifle: [0, .058, -.74], winchester: [0, .06, -.74] };
export const itemGeo = id => item('it_' + id, g => {
  const rope = (p, r, c) => { for (let i = 1; i < p.length; i++) { const a = p[i - 1], b = p[i]; g.loft([{ p: a, rx: r, col: c }, { p: b, rx: r, col: c }], 5, false); } };
  if (id === 'dinamite') { for (let i = 0; i < 7; i++) { const t = i / 6 * 6.2832, x = i < 6 ? Math.cos(t) * .036 : 0, z = i < 6 ? Math.sin(t) * .036 : 0; g.cyl(x, -.1, z, .018, .018, .2, 0xc02a22, 8); } for (const y of [-.05, .05]) g.cyl(0, y, 0, .057, .057, .014, 0xb8945a, 10, false); rope([[0, .1, 0], [0, .14, .02], [0, .165, -.015], [0, .2, -.045]], .005, 0xc8a468); rope([[.03, .1, 0], [.02, .13, .0], [0, .14, .02]], .004, 0xc8a468); }
  if (id === 'cantil') { const c = 0x8a4e2c; g.loft([{ p: [0, -.11, 0], rx: .04, ry: .03, col: c }, { p: [0, -.085, 0], rx: .08, ry: .05, col: c }, { p: [0, -.02, 0], rx: .102, ry: .062, col: c }, { p: [0, .045, 0], rx: .08, ry: .05, col: c }, { p: [0, .075, 0], rx: .03, ry: .028, col: 0x6a3a20 }, { p: [0, .1, 0], rx: .026, ry: .026, col: 0x9a5a32 }, { p: [0, .104, 0], rx: .031, ry: .031, col: 0x9a5a32 }, { p: [0, .13, 0], rx: .026, ry: .026, col: 0x9a5a32 }], 10); for (let i = 0; i < 16; i++) { const t = i / 16 * 6.2832; g.push(Math.cos(t) * .098, -.02 + Math.sin(t) * .09, 0, 0, 0, t); g.box(0, 0, 0, .014, .042, .03, 0x5e3018); g.pop(); } }
  if (id === 'bandagem') { g.cyl(0, -.045, 0, .05, .05, .09, 0xe8dfcc, 12); g.cyl(0, .046, 0, .02, .02, .002, 0x9a8a74, 8); g.box(0, 0, -.05, .014, .046, .006, 0xc02a22); g.box(0, 0, -.05, .046, .014, .006, 0xc02a22); g.quad([.04, -.045, .03], [.11, -.05, .045], [.11, .04, .045], [.04, .045, .03], 0xe8dfcc); g.quad([.04, .045, .03], [.11, .04, .045], [.11, -.05, .045], [.04, -.045, .03], 0xd8cdb8); }
  if (id === 'bandoleira') for (let i = 0; i < 30; i++) { const t = i / 30 * 6.2832; g.push(Math.cos(t) * .16, .03 + Math.sin(t) * .05, Math.sin(t) * .13, 0, -t); g.box(0, 0, 0, .01, .05, .036, 0x74401f); if (i % 30 > 2) { g.box(.01, 0, 0, .014, .044, .014, BR); } g.pop(); }
  if (id === 'coldre') { g.push(0, .05, 0, .2); g.loft([{ p: [0, .09, 0], rx: .035, ry: .07, col: 0x84482a }, { p: [0, 0, 0], rx: .034, ry: .06, col: 0x84482a }, { p: [0, -.13, .01], rx: .018, ry: .032, col: 0x84482a }], 9); g.box(.037, .1, .02, .01, .12, .1, 0x74401f); g.box(0, .02, 0, .08, .025, .13, 0x5e3018); g.pop(); }
  if (id === 'esporas') for (const s of [-.07, .07]) { for (let i = 0; i < 9; i++) { const t = (i + .5) / 9 * Math.PI, q = (i + 1) / 9 * Math.PI, p = i / 9 * Math.PI, P = (u, r, y) => [s + Math.cos(u) * r, y, .05 - Math.sin(u) * r * 1.9]; for (const [r, f] of [[.05, 1], [.042, 0]]) { const k = [P(p, r, .02), P(q, r, .02), P(q, r, .05), P(p, r, .05)]; if (f) k.reverse(); g.quad(...k, 0x84482a); } g.quad(P(p, .05, .05), P(p, .042, .05), P(q, .042, .05), P(q, .05, .05), 0x95553a); g.quad(P(q, .05, .05), P(q, .042, .05), P(p, .042, .05), P(p, .05, .05), 0x95553a); } g.box(s, .035, -.1, .01, .014, .06, 0x84482a); g.push(s, .04, -.135, 0, Math.PI / 2); for (let i = 0; i < 9; i++) { g.push(0, 0, 0, 0, 0, i * .698); g.box(0, .022, 0, .011, .022, .008, 0x77767c); g.pop(); } g.cyl(0, 0, 0, .001, .001, .001, 0x77767c); g.push(0, 0, -.004, Math.PI / 2); g.cyl(0, 0, 0, .019, .019, .008, 0x8a898f, 9); g.pop().pop(); }
  if (id === 'agua') g.cyl(0, 0, 0, .1, .1, .1, 0x5fa3b4);
  if (id.startsWith('am_')) { const c = { rev: 0x8c2a22, rifle: 0x4d6b42, win: 0x3f5f7c }[id.slice(3)]; g.box(0, .055, 0, .2, .11, .14, 0x8a5a34); g.box(0, .055, -.071, .13, .06, .004, c); for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) g.cyl(-.07 + i * .035, .11, -.04 + j * .04, .011, .008, .03, BR, 6); }
  if (HATS[id]) hatGeo(g, id, .01);
  if (id.startsWith('jq_')) { const c = JACKETS[id.slice(3)].col; g.box(0, .04, 0, .36, .07, .26, c); g.box(0, .085, 0, .32, .03, .24, c); g.push(-.08, .105, -.02, 0, .3); g.box(0, 0, 0, .2, .014, .06, c); g.pop(); g.push(.08, .105, .02, 0, -.3); g.box(0, 0, 0, .2, .014, .06, c); g.pop(); for (let i = 0; i < 3; i++) g.box(0, .104, -.08 + i * .07, .012, .01, .012, BR); }
  if (id === 'feno') { const r = rng(4); for (let i = 0; i < 150; i++) { const a = r() * 6.28, b = Math.acos(r() * 2 - 1), q = r.range(.3, .42), P = (a, b, q) => [Math.sin(b) * Math.cos(a) * q, Math.cos(b) * q, Math.sin(b) * Math.sin(a) * q], p = P(a, b, q), s = P(a + r.range(-.9, .9), b + r.range(-.9, .9), q * r.range(.75, 1.1)), t = [s[0] + .012, s[1] + .018, s[2] + .012]; const c = r.pick([0xb8945a, 0xa07c48, 0xc8a468, 0x8a6a3c]); g.tri(p, s, t, c); g.tri(s, p, t, c); } }
  if (id === 'cruz') g.box(0, .5, 0, .1, 1, .1, 0xe4dcc8);
});

// ---------- cavalo ----------
export const QB = [[-1, 0, 1.2, 0], [0, 0, .18, -.52], [1, 0, .56, -.42], [0, 0, .16, .72], [0, .13, -.12, -.5], [4, 0, -.46, 0], [5, 0, -.42, 0], [0, -.13, -.12, -.5], [7, 0, -.46, 0], [8, 0, -.42, 0], [0, .14, -.06, .52], [10, 0, -.5, .04], [11, 0, -.44, .05], [0, -.14, -.06, .52], [13, 0, -.5, .04], [14, 0, -.44, .05]];
export const COATS = { baio: { a: 0xa45a30, leg: 0x4a2c20, sock: 0xe0d6c8, mane: 0x3e241a, cloth: 0xb0402a, name: 'Baio' }, preto: { a: 0x34343c, leg: 0x2a2a30, mane: 0x1e1e24, cloth: 0xa02822, name: 'Preto' }, branco: { a: 0xe2dcd4, leg: 0xd6d0c8, mane: 0xc8beb2, cloth: 0x3a5a94, name: 'Branco' }, pampa: { a: 0xe2dacf, leg: 0xe2dacf, mane: 0x4a2418, cloth: 0x3a7a46, spot: 0x9a4a28, name: 'Pampa' } };
export const horseGeo = id => item('horse_' + id, g => {
  g.skin(); g.jit = .05; const C = COATS[id], r = rng(31); let n = 0; const w = (a, b, t) => t === undefined ? [[a, 1]] : [[a, 1 - t], [b, t]];
  const A = C.spot ? () => r() < .42 ? C.spot : C.a : C.a, LG = C.spot ? () => r() < .25 ? C.spot : C.leg : C.leg, NK = C.spot ? () => r() < .72 ? C.spot : C.a : C.a;
  g.loft([{ p: [0, 1.28, .78], rx: .09, ry: .13, col: A }, { p: [0, 1.25, .66], rx: .2, ry: .24, col: A }, { p: [0, 1.22, .45], rx: .265, ry: .29, col: A }, { p: [0, 1.19, .15], rx: .27, ry: .28, col: A }, { p: [0, 1.19, -.2], rx: .265, ry: .285, col: A }, { p: [0, 1.22, -.48], rx: .235, ry: .29, col: A }, { p: [0, 1.24, -.68], rx: .15, ry: .2, col: NK }, { p: [0, 1.25, -.76], rx: .06, ry: .1, col: NK }], 11);
  g.loft([{ p: [0, 1.22, -.42], rx: .19, ry: .28, col: NK, w: w(0) }, { p: [0, 1.4, -.58], rx: .155, ry: .22, col: NK, w: w(0, 1, .5) }, { p: [0, 1.62, -.75], rx: .115, ry: .165, col: NK, w: w(1) }, { p: [0, 1.84, -.9], rx: .092, ry: .13, col: NK, w: w(1) }, { p: [0, 1.99, -.95], rx: .075, ry: .1, col: NK, w: w(1, 2, .7) }], 9);
  const hd = C.spot ? () => r() < .35 ? C.spot : C.a : C.a, mz = id === 'branco' ? 0xb8a8a0 : id === 'preto' ? 0x26262c : 0x5a3424;
  g.bone = 2; g.loft([{ p: [0, 2.0, -.86], rx: .07, ry: .08, col: hd }, { p: [0, 1.96, -.98], rx: .092, ry: .125, col: hd }, { p: [0, 1.87, -1.12], rx: .082, ry: .108, col: hd }, { p: [0, 1.76, -1.27], rx: .06, ry: .075, col: hd }, { p: [0, 1.69, -1.37], rx: .062, ry: .07, col: mz }, { p: [0, 1.65, -1.44], rx: .045, ry: .048, col: mz }], 9);
  for (const s of [-1, 1]) { g.loft([{ p: [s * .05, 2.05, -.9], rx: .028, ry: .02, col: C.spot || C.a }, { p: [s * .056, 2.11, -.905], rx: .026, ry: .016, col: C.spot || C.a }, { p: [s * .052, 2.18, -.92], rx: .004, ry: .004, col: C.a }], 5); g.box(s * .083, 1.95, -1.05, .016, .032, .034, 0x14100e); g.box(s * .05, 1.68, -1.41, .014, .018, .02, 0x1a1210); }
  // rédea e cabresto
  const lea = 0x4a2a1a; g.loft([{ p: [0, 1.79, -1.225], rx: .073, ry: .088, col: lea }, { p: [0, 1.775, -1.25], rx: .069, ry: .084, col: lea }], 9, false); g.loft([{ p: [0, 2.0, -.93], rx: .092, ry: .125, col: lea }, { p: [0, 1.99, -.955], rx: .096, ry: .13, col: lea }], 9, false);
  for (const s of [-1, 1]) { g.push(s * .086, 1.88, -1.09, .68); g.box(0, 0, 0, .008, .02, .3, lea); g.pop(); const P = [[1.75, -1.24, .08, 2], [1.56, -1.02, .15, 1], [1.5, -.72, .16, 0], [1.56, -.4, .06, 0]]; for (let i = 1; i < 4; i++) { const [y0, z0, x0, b0] = P[i - 1], [y1, z1, x1, b1] = P[i]; g.loft([{ p: [s * x0, y0, z0], rx: .009, col: lea, w: w(b0) }, { p: [s * x1, y1, z1], rx: .009, col: lea, w: w(b1) }], 4, false); } }
  // crina
  for (let i = 0; i < 9; i++) { const t = i / 8, y = 1.55 + t * .5, z = -.5 - t * .36, b = t > .85 ? 2 : 1; for (const s of [-1, 1]) { const a = [0, y + .1, z + .02], q = [s * .02, y - .02, z + .14], e = [s * (.1 + r() * .03), y - .13 - r() * .06, z + .03]; g.tri(a, q, e, C.mane, g.j(), w(b), w(b), w(b)); g.tri(a, e, q, C.mane, g.j(), w(b), w(b), w(b)); const u = [s * .04, y + .02, z - .09]; g.tri(a, e, u, C.mane, 1.1, w(b), w(b), w(b)); g.tri(a, u, e, C.mane, .9, w(b), w(b), w(b)); } } g.bone = 2; g.box(0, 2.05, -1.0, .05, .05, .12, C.mane);
  // cauda
  g.loft([{ p: [0, 1.4, .74], rx: .035, col: C.mane, w: w(0) }, { p: [0, 1.36, .86], rx: .055, col: C.mane, w: w(3) }, { p: [0, 1.1, .96], rx: .075, col: C.mane, w: w(3) }, { p: [0, .8, .98], rx: .065, col: C.mane, w: w(3) }, { p: [0, .55, .95], rx: .012, col: C.mane, w: w(3) }], 7);
  const sock = i => C.sock && (i === 10 || i === 13) ? C.sock : LG;
  for (const [s, a] of [[1, 4], [-1, 7]]) { const x = s * .13; g.loft([{ p: [x * .8, 1.4, -.46], rx: .05, ry: .09, col: A, w: w(0) }, { p: [x, 1.26, -.5], rx: .112, ry: .17, col: A, w: w(0) }, { p: [x, 1.08, -.5], rx: .1, ry: .135, col: A, w: w(0, a, .6) }, { p: [x, .84, -.5], rx: .062, ry: .072, col: LG, w: w(a) }, { p: [x, .64, -.505], rx: .055, ry: .06, col: LG, w: w(a, a + 1, .5) }, { p: [x, .56, -.5], rx: .043, ry: .047, col: LG, w: w(a + 1) }, { p: [x, .24, -.5], rx: .038, ry: .042, col: sock(a), w: w(a + 1) }, { p: [x, .16, -.505], rx: .046, ry: .05, col: sock(a), w: w(a + 1, a + 2, .5) }, { p: [x, .09, -.525], rx: .044, ry: .046, col: 0x3a2e28, w: w(a + 2) }, { p: [x, 0, -.545], rx: .06, ry: .066, col: 0x3a2e28, w: w(a + 2) }], 8); }
  for (const [s, a] of [[1, 10], [-1, 13]]) { const x = s * .14; g.loft([{ p: [x * .7, 1.46, .5], rx: .05, ry: .1, col: A, w: w(0) }, { p: [x, 1.33, .5], rx: .118, ry: .2, col: A, w: w(0) }, { p: [x, 1.12, .52], rx: .125, ry: .19, col: A, w: w(0, a, .6) }, { p: [x, .86, .5], rx: .082, ry: .115, col: A, w: w(a) }, { p: [x, .67, .56], rx: .055, ry: .066, col: LG, w: w(a, a + 1, .4) }, { p: [x, .57, .585], rx: .046, ry: .055, col: LG, w: w(a + 1) }, { p: [x, .26, .575], rx: .04, ry: .044, col: sock(a), w: w(a + 1) }, { p: [x, .16, .58], rx: .047, ry: .05, col: sock(a), w: w(a + 1, a + 2, .5) }, { p: [x, .09, .565], rx: .044, ry: .046, col: 0x3a2e28, w: w(a + 2) }, { p: [x, 0, .55], rx: .06, ry: .066, col: 0x3a2e28, w: w(a + 2) }], 8); }
  // manta, sela, estribos
  g.bone = 0; const arc = (z0, z1, o, col, tb, te, y0 = 1.19) => { const m = 8; for (let i = 0; i < m; i++) { const a = tb + (te - tb) * i / m, b = tb + (te - tb) * (i + 1) / m, P = (t, z) => [Math.sin(t) * (.27 + o), y0 + Math.cos(t) * (.285 + o), z]; g.quad(P(a, z1), P(b, z1), P(b, z0), P(a, z0), col); } };
  arc(-.36, .3, .022, C.cloth, -1.75, 1.75); arc(-.36, -.32, .027, 0xe0cfa8, -1.75, 1.75); arc(.26, .3, .027, 0xe0cfa8, -1.75, 1.75); arc(-.28, .2, .035, 0x5e3422, -1.15, 1.15); arc(-.12, .02, .04, 0x4a2a1a, -2.2, 2.2);
  g.loft([{ p: [0, 1.5, .24], rx: .19, ry: .06, col: 0x6e3e26 }, { p: [0, 1.515, .05], rx: .15, ry: .045, col: 0x6e3e26 }, { p: [0, 1.54, -.2], rx: .12, ry: .055, col: 0x6e3e26 }], 9); g.loft([{ p: [0, 1.52, .2], rx: .17, ry: .04, col: 0x5e3422 }, { p: [0, 1.64, .27], rx: .13, ry: .03, col: 0x5e3422 }], 9); g.loft([{ p: [0, 1.55, -.2], rx: .035, col: 0x5e3422 }, { p: [0, 1.66, -.23], rx: .022, col: 0x5e3422 }, { p: [0, 1.665, -.23], rx: .045, col: 0x4a2a1a }, { p: [0, 1.69, -.235], rx: .04, col: 0x4a2a1a }], 8);
  for (const s of [-1, 1]) { g.push(s * .3, 1.12, -.05, 0, 0, s * .06); g.box(0, 0, 0, .014, .5, .06, 0x5e3422); g.box(0, .08, .03, .02, .3, .24, 0x6e3e26); g.pop(); g.box(s * .33, .8, -.05, .09, .02, .12, 0x9a9890); for (const q of [-.045, .045]) g.box(s * .33 + q, .87, -.05, .012, .14, .03, 0x9a9890); }
});
export function skeleton(def) {
  const bones = def.map(([p, x, y, z]) => { const b = new THREE.Bone(); b.position.set(x, y, z); return b; }); def.forEach(([p], i) => { if (p >= 0) bones[p].add(bones[i]); });
  bones[0].updateMatrixWorld(true); return { bones, inv: bones.map(b => b.matrixWorld.clone().invert()) };
}
export function skinned(geo, def, mat = MAT) { const s = skeleton(def), m = new THREE.SkinnedMesh(geo, mat); m.add(s.bones[0]); m.bind(new THREE.Skeleton(s.bones, s.inv), new THREE.Matrix4()); m.frustumCulled = false; m.castShadow = true; return m; }
