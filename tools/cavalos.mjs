// Cavalos de sela esculpidos: corpo único suave, arreios moldados sobre o corpo, pesos para o esqueleto QB.
import fs from 'fs'; import { clamp, st, mix, ball, ell, cone, box, U, sub, and, off, mir, chain, noise, fold, bake, pack, grad } from './sdf.mjs';
const H = h => [(h >> 16 & 255) / 255, (h >> 8 & 255) / 255, (h & 255) / 255], L = (a, b, t) => { a = Array.isArray(a) ? a : H(a); b = Array.isArray(b) ? b : H(b); return a.map((v, i) => mix(v, b[i], clamp(t, 0, 1))); };
// ---------- pesos ----------
const neckW = (x, y, z) => { const d = (y - 1.38) * .8 - (z + .52) * .6, e = (y - 1.94) * .25 - (z + .94) * .97 + Math.max(0, y - 2) * .9; const a = z < -.2 ? st(-.09, .25, d) : 0, b = a * st(-.06, .1, e); return [1 - a, a - b, b]; };
const bodyW = (x, y, z) => {
  const [r, n, h] = neckW(x, y, z), o = [[0, r], [1, n], [2, h]]; if (n + h > .6 || y > 1.3) return o.filter(w => w[1] > .004);
  const F = z < 0, X = Math.abs(x), b = F ? (x > 0 ? 4 : 7) : (x > 0 ? 10 : 13), m = y < .7 ? 1 : (F ? st(.23, .11, Math.abs(z + .5)) * st(1.24, .9, y) : st(.36, .2, Math.abs(z - .52)) * st(1.3, .94, y)) * st(.0, .075, X);
  const k = F ? st(.675, .565, y) : st(.72, .575, y), f = st(.245, .155, y); return [[0, r * (1 - m)], [1, n * (1 - m)], [b, m * (1 - k)], [b + 1, m * k * (1 - f)], [b + 2, m * k * f]].filter(w => w[1] > .004);
};
// orelhas (18 direita, 19 esquerda) e a parte solta da crina (22)
const orW = (x, y, z) => { const k = st(2.035, 2.085, y) * st(-.86, -.9, z); return z > -1.03 && Math.abs(x) > .02 && k > .004 ? [[2, 1 - k], [x > 0 ? 18 : 19, k]] : 0; };
const nW = (x, y, z) => neckW(x, y, z).map((w, i) => [i, w]).filter(w => w[1] > .004), only = b => () => [[b, 1]];
// ---------- corpo ----------
const torso = U(.1, ell(0, 1.15, .1, .268, .298, .5), ell(0, 1.145, -.4, .222, .315, .29), ell(0, 1.42, -.32, .06, .095, .26), ell(0, 1.33, .5, .17, .16, .3), mir(ell(.105, 1.25, .54, .15, .225, .25)));
const musc = U(.045, mir(ell(.155, 1.2, -.47, .085, .25, .14, -.25)), mir(ell(.08, 1.13, -.64, .088, .15, .1)), mir(ell(.155, 1.1, .5, .1, .23, .185)), mir(ell(.158, 1.0, .38, .07, .12, .09)));
const neck = U(.05, chain([[0, 1.27, -.46, .25], [0, 1.5, -.64, .21], [0, 1.72, -.81, .157], [0, 1.89, -.92, .113]].map(p => [p[0], p[1], p[2], p[3]]), .05), chain([[0, 1.46, -.32, .06], [0, 1.68, -.53, .062], [0, 1.88, -.7, .056], [0, 2.01, -.85, .052]], .04)), neckS = (x, y, z) => neck(x * mix(1.12, 1.4, st(1.35, 1.7, y)), y, z) * .8;
const head = U(.032, (x, y, z) => cone(0, 1.925, -.99, .112, 0, 1.79, -1.2, .08)(x * 1.28, y, z) * .85, (x, y, z) => cone(0, 1.79, -1.2, .08, 0, 1.69, -1.365, .063)(x * 1.2, y, z) * .88, mir(ell(.05, 1.865, -1.03, .035, .095, .085, .3)), mir(ball(.052, 1.985, -1.045, .036)), ell(0, 1.685, -1.39, .052, .054, .062), ell(0, 1.63, -1.345, .036, .032, .045));
const headD = sub(.006, U(.014, sub(.012, head, mir(ball(.092, 1.945, -1.083, .02))), mir(chain([[.066, 1.978, -1.115, .012], [.086, 1.974, -1.08, .013], [.084, 1.965, -1.04, .01]], .006)), mir(chain([[.044, 1.728, -1.4, .012], [.05, 1.705, -1.432, .013], [.038, 1.68, -1.438, .011]], .006))), mir(ell(.046, 1.702, -1.436, .012, .017, .016)), cone(-.06, 1.652, -1.42, .004, .06, 1.652, -1.42, .004), mir(cone(.05, 1.655, -1.41, .004, .056, 1.68, -1.33, .003)));
const ears = mir(sub(.004, (x, y, z) => cone(.045, 2.03, -.925, .036, .056, 2.185, -.95, .004)(x, y, z + 0) , ell(.052, 2.105, -.985, .016, .06, .03, .1)));
const legF = mir(U(.03, chain([[.14, 1.1, -.5, .1], [.137, .88, -.5, .074], [.135, .69, -.5, .052]], .03), ell(.135, .625, -.508, .05, .066, .053), chain([[.134, .57, -.503, .041], [.132, .4, -.503, .034], [.132, .23, -.5, .036]], .02), cone(.132, .55, -.478, .022, .132, .22, -.476, .024), ell(.132, .185, -.5, .043, .046, .049), cone(.132, .17, -.51, .038, .132, .075, -.55, .041)));
const legH = mir(U(.03, chain([[.145, 1.08, .5, .13], [.145, .9, .47, .095], [.142, .72, .54, .057]], .04), ell(.14, .645, .565, .047, .07, .058), cone(.14, .7, .605, .024, .14, .6, .605, .026), chain([[.14, .59, .577, .044], [.14, .4, .592, .037], [.14, .23, .605, .038]], .02), cone(.14, .56, .605, .02, .14, .22, .632, .023), ell(.14, .19, .608, .045, .046, .05), cone(.14, .175, .6, .039, .14, .075, .568, .042)));
const trunk = U(.05, U(.07, torso, neckS), musc), body0 = U(.02, U(.035, U(.045, trunk, legF, legH), headD), ears);
// boca: o queixo é uma peça à parte (osso 16) e o beiço de cima tem osso próprio (17)
const labio = z => 1.652 + .31 * (z + 1.42), bocaJ = (x, y, z) => Math.max((y - labio(z)) * .95, z + 1.245), body = (x, y, z) => z > -1.1 ? body0(x, y, z) : Math.max(body0(x, y, z), -bocaJ(x, y, z)), queixo = and(.004, U(.018, headD, ell(0, 1.635, -1.39, .037, .022, .042)), (x, y, z) => bocaJ(x, y, z) + .0015);
const headW = (x, y, z) => { const k = st(-1.32, -1.43, z) * st(1.79, 1.72, y); return z < -1.2 && k > .004 ? [[2, 1 - k], [17, k]] : 0; };
const snap = (f, x, y, z, o) => { for (let i = 0; i < 12; i++) { const d = f(x, y, z) - o; if (Math.abs(d) < .001) break; const g = grad(f, x, y, z, .004); x -= g[0] * d; y -= g[1] * d; z -= g[2] * d; } return [x, y, z]; };
let seed = 7; const R = () => (seed = Math.imul(seed, 16807) & 0x7fffffff) / 0x7fffffff, rr = (a, b) => a + R() * (b - a);
// ---------- crina e cauda ----------
const crest = t => { const P = [[1.52, -.31], [1.73, -.5], [1.92, -.67], [2.045, -.83], [2.07, -.93]], q = clamp(t, 0, .9999) * 4, i = q | 0; return [mix(P[i][0], P[i + 1][0], q - i), mix(P[i][1], P[i + 1][1], q - i)]; };
const mane = (() => { const l = []; for (let i = 0; i < 15; i++) { const t = i / 14.5, [y, z] = crest(t), len = rr(.17, .27) * mix(.75, 1.05, Math.sin(t * 3)), sd = 1, p = [[-.006, y - .012, z, .026]]; for (let k = 1; k <= 4; k++) { const u = k / 4, q = snap(trunk, sd * (.05 + u * .08), y + .0 - len * u * .95, z + .035 * u + .06 * u * u, .014 - u * .004); p.push([...q, mix(.03, .003, u * u)]); } l.push(chain(p, .01));
  if (i % 2) { const p2 = [[0, y - .012, z, .024]]; for (let k = 1; k <= 3; k++) { const u = k / 3, q = snap(trunk, -(.045 + u * .05), y - .11 * u, z + .05 * u, .01); p2.push([...q, mix(.022, .003, u)]); } l.push(chain(p2, .01)); } }
  for (const [x, dx] of [[-.012, -.02], [.014, .025], [0, .002]]) l.push(chain([[x, 2.07, -.93, .022], [x + dx * .6, 2.055, -1.0, .021], [x + dx, 1.99, -1.095, .015], [x + dx * 1.4, 1.92 + Math.abs(dx), -1.15, .003]], .01)); return fold(U(.014, ...l), .012, 40, 9, 40); })();
const tail = (() => { const l = []; for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283, s = i ? .03 : 0, x = Math.cos(a) * s, z = Math.sin(a) * s, e = rr(.42, .66); l.push(chain([[0, 1.425, .735, .034], [x * .5, 1.39, .83 + z * .4, .036], [x * 1.3, 1.2, .905 + z, .037], [x * 1.7, .95, .93 + z * 1.4, .036], [x * 1.9 + rr(-.015, .015), .74, .935 + z * 1.5, .026], [x * 1.6 + rr(-.03, .03), e, .96 + z * 1.8 + rr(-.02, .04), .003]], .02)); } return fold(U(.016, ...l), .014, 34, 5, 34); })();
const crinaW = (x, y, z) => { const w = nW(x, y, z); if (z < -.96 || x < .02) return w; let d = 9; for (let i = 0; i <= 12; i++) { const [cy, cz] = crest(i / 12); d = Math.min(d, Math.hypot(y - cy, z - cz, x)); } const k = st(.05, .2, d) * .85; return [...w.map(([i, v]) => [i, v * (1 - k)]), [22, k]].filter(q => q[1] > .004); };
// superfície de cada peça para o material: 1 metal, 4 couro, 5 pano, 8 crina, 9 pelo
const SUP = [[/^(corpo|queixo)/, 9], [/^(crina|cauda)/, 8], [/^(manta|bar)/, 5], [/^(saia|sela|pito|loro|cilha|cabecada|redea)/, 4], [/^(roseta|estribo|fiv|argola)/, 1]];
// ---------- modelo ----------
const LEA = 0x5f3a26, DK = 0x4a281a, leath = (c, v = .16) => (x, y, z) => H(c).map(q => q * (1 + (noise(x * 30, y * 30, z * 30) - .5) * v * 2));
const L2 = c => { const v = L(c, 0xe6d6ae, .45).map(q => Math.round(q * 255)); return v[0] << 16 | v[1] << 8 | v[2]; }, slab = (nx, ny, nz, d, w) => { const l = Math.hypot(nx, ny, nz); return (x, y, z) => Math.abs((Math.abs(x) * nx + y * ny + z * nz) / l - d / l) - w; }, plane = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export function horse(o) {
  const G = [], add = (n, f, col, tris, w, x = {}) => G.push({ n, f, col, tris, w, h: .007, facet: .12, ...x }), W0 = only(0), W0c = (x, y, z) => headW(x, y, z) || [[2, 1]];
  const coat = (x, y, z, n) => {
    const v = noise(x * 7, y * 7, z * 7) - .5, v2 = noise(x * 22 + 9, y * 22, z * 22) - .5; let c;
    if (o.spot) {
      const wx = x + (noise(x * 9, y * 9, z * 9 + 3) - .5) * .09, wy = y + (noise(x * 9 + 7, y * 9, z * 9) - .5) * .09, sd = x > 0 ? 3.7 : 11.3; let s = 0;
      const nk = (y - 1.34) * .7 - (z + .5) * .75, isH = z < -.95 && y > 1.55; // pescoço e peito castanhos
      if (!isH && z < -.36 && y > .92 + .1 * v) s = st(-.03, -.02, nk + (noise(wx * 6 + sd, wy * 6, z * 6) - .5) * .75); if (y > 1.5 && !isH && z < -.5) s = Math.max(s, st(.39, .391, noise(wx * 8 + 2, wy * 8, z * 8)));
      if (isH) s = Math.max(st(.53, .531, noise(wx * 11 + 4, wy * 11, z * 11)), st(-1.3, -1.301, z), st(2.03, 2.031, y));
      if (z > -.4 && y > .55) { s = Math.max(s, st(.63, .631, noise(wx * 5 + sd, wy * 5 + 1, z * 5)), st(.7, .701, noise(wx * 13 + sd, wy * 13, z * 13 + 5))); if (z > .35) s = Math.max(s, st(.54, .541, noise(wx * 6 + sd, wy * 6 + 4, z * 6))); }
      if (y < .95 && y > .3) s = Math.max(s, st(.69, .691, noise(wx * 15, y * 11, z * 15 + 8))); c = L(o.a, o.spot, s);
    } else c = L(o.a, o.b, st(1.15, .85, y) * .45 + st(.0, .3, v) * .5);
    if (o.leg) c = L(c, o.leg, st(.86, .62, y) * .92); if (o.sock) for (const [sx, F, h] of o.sock) if (y < h + v * .1 && Math.sign(x) === sx && z < 0 === !!F) c = H(0xe9e2d8);
    if (z < -1.2) c = L(c, o.muz, st(-1.29, -1.38, z) * .85); if (y > 1.62 && z < -1.41 && Math.hypot(Math.abs(x) - .046, y - 1.702) < .013) c = [.07, .05, .05]; if (y > 2.05 && Math.abs(n[0]) < .75 && n[2] < -.5) c = L(c, o.muz, .6);
    if (Math.hypot(Math.abs(x) - .086, y - 1.945, z + 1.083) < .026) c = L(c, 0x1a1210, .7); const k = 1 + v * .14 + v2 * .09; return c.map(q => q * k);
  };
  const carne = (x, y, z, n) => Math.abs(y - labio(z)) < .0045 && z < -1.25 && Math.abs(n[1]) > .7 && Math.abs(x) < .034 ? H(0x9a4c48) : 0;
  add('queixo', queixo, (x, y, z, n) => carne(x, y, z, n) || coat(x, y, z, n).map(q => q * .9), 230, only(16), { h: .0055, bh: .012, facet: .1, keep: 1 });
  add('dentes', U(0, box(0, 1.651, -1.412, .021, .013, .007, .003), box(0, 1.655, -1.4, .026, .01, .008, .003)), 0xe2d6b4, 60, W0c, { h: .0035, bh: .008, keep: 1 }); add('dentesb', box(0, 1.65, -1.404, .02, .011, .007, .003), 0xd8caa4, 40, only(16), { h: .0035, bh: .008, keep: 1 });
  add('corpo', body, (x, y, z, n) => carne(x, y, z, n) || coat(x, y, z, n), o.spot ? 4100 : 4400, (x, y, z) => orW(x, y, z) || headW(x, y, z) || bodyW(x, y, z), { h: .0105, bh: .03, facet: .1, jit: .02, crisp: !!o.spot });
  add('olhos', mir(ball(.0835, 1.945, -1.083, .0185)), (x, y, z) => Math.hypot(y - 1.953, z + 1.092) < .0032 ? 0xcfc8bc : 0x140c08, 120, only(2), { h: .004, bh: .01, facet: 0, jit: 0, keep: 1 });
  for (const [n, x, z] of [['fr', .132, -.562], ['tr', .14, .556]]) add('casco' + n, mir((X, Y, Z) => { const t = clamp(Y / .09, 0, 1), c = z - .016 * (1 - t); return Math.max((Math.hypot(X - x, (Z - c) * .92) - mix(.06, .046, t)) * .9, -Y, Y - .088); }), (X, Y, Z) => { const w = o.sock?.some(s => s[0] === Math.sign(X) && !!s[1] === Z < 0); return L(w ? 0x9a8a7c : 0x4a4446, 0x2a2628, noise(X * 20, Y * 60, Z * 20) * .5 + st(.012, 0, Y) * .3); }, 130, (X, Y, Z) => [[(z < 0 ? X > 0 ? 6 : 9 : X > 0 ? 12 : 15), 1]], { h: .006, keep: 1 });
  const hc = (x, y, z) => { const q = noise(x * 60, y * 10, z * 60); return L(o.mane, o.mane2, q * q * 1.4); };
  add('crina', mane, hc, 1500, crinaW, { h: .0075, facet: .15 }); add('cauda', tail, hc, 800, (x, y, z) => { const t = st(.735, .83, z), a = st(1.24, 1.02, y), b = st(.98, .74, y); return [[0, 1 - t], [3, t * (1 - a)], [20, t * a * (1 - b)], [21, t * a * b]].filter(w => w[1] > .004); }, { h: .009, facet: .15 });
  // manta
  const zb = [-.335, .335], yb = 1.075, edge = (x, y, z) => Math.min(y - yb, z - zb[0], zb[1] - z);
  const cr0 = (c, v = .22) => (x, y, z) => H(c).map(q => q * (1 + (noise(x * 90, y * 90, z * 90) - .5) * v)), band = (n, c, q, t, a = .0265) => add(n, and(.002, off(trunk, a), q), cr0(c), t, W0, { h: .0075, bh: .03, keep: 1 }), E = (x, y, z) => -edge(x, y, z);
  band('manta', o.cl, E, 480, .023);
  if (o.stripe) { band('bar1', 0xc9582c, (x, y, z) => Math.max(E(x, y, z), Math.abs(y - yb - .03) - .016), 260); band('bar2', 0x8a3422, (x, y, z) => Math.max(E(x, y, z), Math.abs(y - yb - .082) - .012), 240); band('bar3', 0xe0cfa4, (x, y, z) => Math.max(E(x, y, z), .018 - (Math.min(z - zb[0], zb[1] - z) < .018 ? .018 : 0)), 260); }
  else { band('bar1', 0xe6d8b4, (x, y, z) => Math.max(E(x, y, z), edge(x, y, z) - .024), 320); band('bar2', L2(o.cl), (x, y, z) => Math.abs(edge(x, y, z) - .045) - .006, 300, .0255); }
  // sela
  const skirt = and(.012, off(trunk, .042), (x, y, z) => Math.hypot(Math.max(0, Math.abs(z - .0) - .17), Math.max(0, 1.33 - y)) - .1, (x, y) => 1.0 - y);
  const seat = U(.03, sub(.05, U(.04, ell(0, 1.455, .02, .165, .07, .27), ell(0, 1.535, .262, .185, .115, .036, -.42)), ell(0, 1.62, .04, .115, .1, .17)), mir(ell(.05, 1.52, -.205, .085, .055, .05, .3)));
  add('saia', skirt, (x, y, z) => { const e = .1 - Math.hypot(Math.max(0, Math.abs(z) - .17), Math.max(0, 1.33 - y)), c = leath(0x64402a)(x, y, z); return e > .012 && e < .02 ? L(c, 0xc08a52, .55) : e < .008 ? c.map(q => q * .75) : c; }, 700, W0, { keep: 1, h: .0075, bh: .03 });
  add('sela', seat, (x, y, z) => L(leath(LEA)(x, y, z), 0x9a5c36, st(1.6, 1.64, y) * .6), 720, W0, { h: .006, keep: 1, facet: .5 });
  add('pito', U(.012, cone(0, 1.55, -.215, .034, 0, 1.655, -.245, .02), ell(0, 1.672, -.25, .046, .017, .052, .12)), leath(DK), 220, W0, { h: .005, keep: 1 });
  add('roseta', mir((x, y, z) => { const p = ROS; return Math.max(Math.hypot(y - p[1], z - p[2]) - .02, Math.abs(x - p[0]) - .008) * .9; }), 0xc8a050, 50, W0, { h: .004, bh: .008, keep: 1 });
  // paralama, loro e estribo
  const drop = (y, a) => { const q = snap(trunk, .3, y, -.03, a); return q[0]; }, xs = [1.42, 1.32, 1.2, 1.1, 1.0].map(y => drop(y, .052)), XF = y => { if (y < 1.0) return mix(.335, xs[4], st(.92, 1.0, y)); const t = clamp((1.42 - y) / .105, 0, 3.999), i = t | 0; return mix(xs[i], xs[i + 1], t - i); };
  add('loro', mir(U(.004, (x, y, z) => { const wd = y > 1.02 ? mix(.085, .05, st(1.05, 1.32, y)) : mix(.022, .085, st(.975, 1.05, y)); return Math.max(Math.abs(x - XF(y)) - .009, Math.abs(z + .035 + (y - 1.2) * .05) - wd, y - 1.42, .93 - y) * .8; })), (x, y, z) => { const wd = y > 1.02 ? mix(.085, .05, st(1.05, 1.32, y)) : mix(.022, .085, st(.975, 1.05, y)), e = wd - Math.abs(z + .035 + (y - 1.2) * .05), c = leath(0x6a432c)(x, y, z); return y > 1.03 && e > .009 && e < .016 ? L(c, 0xc08a52, .5) : c; }, 300, W0, { h: .006, keep: 1, bh: .012 });
  const RG = [[.936, 0, .009], [.925, .022, .009], [.8, .058, .009], [.79, .045, .011], [.79, -.045, .011], [.8, -.058, .009], [.925, -.022, .009], [.936, 0, .009]].map(p => [.345, p[0], -.045 + p[1], p[2]]);
  add('estribo', mir(U(.004, chain(RG, .004), box(.345, .789, -.045, .024, .007, .05, .005))), (x, y) => y < .803 ? 0x7a7672 : 0xb4b0aa, 300, W0, { h: .0042, bh: .01, keep: 1, facet: .4 });
  add('fiv', mir(sub(.002, box(drop(1.03, .062), 1.035, -.035, .006, .02, .025, .004), box(drop(1.03, .062), 1.035, -.035, .02, .011, .016))), 0xd0cac0, 90, W0, { h: .0035, bh: .008, keep: 1 });
  add('cilha', U(0, and(.004, off(trunk, .015), (x, y, z) => Math.abs(z + .2 - (1.2 - y) * .12) - .036, (x, y) => y - 1.3), and(.004, off(trunk, .013), (x, y, z) => Math.abs(z - .2) - .02, (x, y) => y - 1.3)), leath(DK), 260, W0, { h: .008, bh: .03, keep: 1 });
  // cabeçada
  const hs = f => and(.002, off(headD, .0065), f), ax = (x, y, z) => (y - 1.925) * -.545 + (z + .99) * -.838; // ao longo da cabeça
  const cheek = (x, y, z) => { const u = ax(x, y, z), v = (y - 1.925) * .838 - (z + .99) * .545; return Math.max(Math.abs(v - mix(.018, -.018, st(-.02, .3, u))) - .0095, -.06 - u, u - .33, .035 - Math.abs(x)); };
  add('cabecada', U(.002, hs((x, y, z) => Math.abs(ax(x, y, z) - .262) - .012), hs((x, y, z) => Math.max(Math.abs(ax(x, y, z) - .035 - (y - 1.95) * .15) - .009, 1.93 - y)), hs(cheek), and(.002, off(U(.02, headD, trunk), .0075), (x, y, z) => Math.abs(z + .905 + (y - 1.9) * .1) - .011, (x, y) => 1.76 - y)), leath(0x5a321e, .12), 640, nW, { h: .0055, bh: .02, keep: 1 });
  const bit = snap(headD, .06, 1.7, -1.325, .008); add('argola', mir((x, y, z) => { const q = Math.hypot(y - bit[1], z - bit[2]) - .023; return Math.hypot(q, x - bit[0] - .004) - .0045; }), 0xc4beb4, 150, only(2), { h: .0032, bh: .007, keep: 1, facet: .2 });
  const rp = [[bit[0] + .006, bit[1] - .02, bit[2] + .01], [.105, 1.56, -1.21], [.135, 1.455, -1.03], snap(trunk, .2, 1.43, -.84, .013), snap(trunk, .2, 1.45, -.68, .012), snap(trunk, .18, 1.52, -.54, .012), snap(trunk, .12, 1.6, -.44, .014), [.03, 1.625, -.32], [.016, 1.6, -.245]];
  const cr = []; for (let i = 0; i < rp.length - 1; i++) { const P = k => rp[clamp(k, 0, rp.length - 1)]; for (let s = 0; s < 3; s++) { const t = s / 3; let q = [0, 1, 2].map(a => .5 * (2 * P(i)[a] + (P(i + 1)[a] - P(i - 1)[a]) * t + (2 * P(i - 1)[a] - 5 * P(i)[a] + 4 * P(i + 1)[a] - P(i + 2)[a]) * t * t + (3 * P(i)[a] - P(i - 1)[a] - 3 * P(i + 1)[a] + P(i + 2)[a]) * t * t * t)); if (trunk(...q) < .01) q = snap(trunk, ...q, .012); cr.push([...q, .0078]); } } cr.push([...rp.at(-1), .0078]);
  add('redea', mir(chain(cr, .001)), leath(0x5a321e, .12), 420, (x, y, z) => { const h = st(-.98, -1.28, z), w = neckW(x, Math.max(y, 1.38 + (-z - .52) * .5), z), s = st(-.42, -.3, z); return [[0, w[0] * (1 - h) * (1 - s) + s], [1, (w[1] + w[2]) * (1 - h) * (1 - s)], [2, h]].filter(q => q[1] > .004); }, { h: .005, bh: .014, keep: 1, facet: .2 });
  for (const g of G) { g.k = SUP.find(([r]) => r.test(g.n))?.[1] ?? 0; g.jit = Math.min(g.jit ?? .02, .02); } return G;
}
const ROS = snap(trunk, .2, 1.36, -.2, .05);
export const COATS = {
  baio: { a: 0xa5623e, b: 0x84482c, leg: 0x3a231b, sock: [[1, 1, .3], [-1, 0, .36]], mane: 0x38211a, mane2: 0x6e4430, muz: 0x4a2a20, cl: 0xb89a6c, stripe: 1 },
  preto: { a: 0x34353f, b: 0x25262e, mane: 0x1b1b21, mane2: 0x4a4a56, muz: 0x1e1e24, cl: 0xa8261f },
  branco: { a: 0xefeae4, b: 0xdcd4cc, mane: 0xd2c8bc, mane2: 0xf6f1ea, muz: 0xb49a90, cl: 0x34588f },
  pampa: { a: 0xefe8df, spot: 0x8e4c32, mane: 0x4a261a, mane2: 0x8a4a30, muz: 0x7a4030, cl: 0x2f7440 },
};
// cor nítida por face + cabeça maior e mais inclinada, pernas mais encorpadas
const PV = [1.95, -.95], HS = .13, HA = .13;
function finish(G, B, lod) {
  const cols = G.map(g => g.col); G.forEach(g => { if (g.crisp) g.col = [.8, .8, .8]; }); const O = bake(G, B, lod); G.forEach((g, i) => g.col = cols[i]);
  O.forEach((g, gi) => { const P = g.p, src = G[gi];
    if (src.crisp && lod === 1) { const K = ['p', 'nr', 'c'], N = { p: [], nr: [], c: [], w: [] }, cls = k => src.col(P[k * 3], P[k * 3 + 1], P[k * 3 + 2], [0, 1, 0])[2] > .45, mw = (a, b) => { const m = new Map(); for (const [i, w] of [...a, ...b]) m.set(i, (m.get(i) || 0) + w / 2); return [...m]; };
      for (let t = 0; t < P.length / 3; t += 3) { const q = [t, t + 1, t + 2].map(k => ({ p: P.slice(k * 3, k * 3 + 3), nr: g.nr.slice(k * 3, k * 3 + 3), c: g.c.slice(k * 3, k * 3 + 3), w: g.w[k] })), s = [0, 1, 2].map(i => cls(t + i)), mid = (a, b) => ({ p: a.p.map((v, i) => (v + b.p[i]) / 2), nr: a.nr.map((v, i) => (v + b.nr[i]) / 2), c: a.c.map((v, i) => (v + b.c[i]) / 2), w: mw(a.w, b.w) }); const [a, b, c] = q; let T = [q]; if (s[0] !== s[1] || s[1] !== s[2]) { const d = mid(a, b), e = mid(b, c), f = mid(c, a); T = [[a, d, f], [d, b, e], [f, e, c], [d, e, f]]; } for (const tr of T) for (const v of tr) { for (const k of K) N[k].push(...v[k]); N.w.push(v.w); } }
      P.length = 0; for (const v of N.p) P.push(v); g.nr = N.nr; g.c = N.c; g.w = N.w; }
    if (src.crisp) for (let i = 0; i < P.length; i += 9) { const m = k => (P[i + k] + P[i + 3 + k] + P[i + 6 + k]) / 3, c = src.col(m(0), m(1), m(2), [g.nr[i], g.nr[i + 1], g.nr[i + 2]]); for (let q = 0; q < 9; q++) g.c[i + q] = clamp(g.c[i + q] / .8 * c[q % 3], 0, 1); }
    for (let i = 0; i < P.length; i += 3) { let [x, y, z] = [P[i], P[i + 1], P[i + 2]]; const h = y > 1.4 && z < -.6 ? st(-.1, .14, (y - 1.94) * .25 - (z + .94) * .97 + Math.max(0, y - 2) * .9) : 0;
      if (h) { const s = 1 + HS * h, a = HA * h, dy = (y - PV[0]) * s, dz = (z - PV[1]) * s, co = Math.cos(a), si = Math.sin(a); P[i] = x * s; P[i + 1] = PV[0] + dy * co + dz * si; P[i + 2] = PV[1] + dz * co - dy * si; }
      else if (y < 1 && /corpo|casco/.test(g.n)) { const F = z < -.05, cx = (F ? .134 : .141) * Math.sign(x), cz = F ? mix(-.545, -.5, st(.08, .18, y)) : y > .62 ? mix(.57, .47, st(.62, .9, y)) : mix(.56, .6, st(.08, .2, y)), k = 1 + .17 * st(1.0, .74, y) * (Math.abs(x) > .04 ? 1 : 0); P[i] = cx + (x - cx) * k; P[i + 2] = cz + (z - cz) * k; } }
  }); return O;
}
if (process.argv[1].endsWith('cavalos.mjs')) {
  const M = {}, B = [-.45, -.02, -1.6, .45, 2.25, 1.15], t0 = Date.now(), sel = process.argv[2] ? process.argv[2].split(',') : 0; const nt = a => a.reduce((s, g) => s + g.p.length / 9, 0); let shared;
  for (const [k, c] of Object.entries(COATS)) { if (sel && !sel.includes(k)) continue; const G = horse(c); if (shared) for (const g of G) { const q = shared.find(s => s.n === g.n && !/bar/.test(g.n)); if (q) { g.bb = q.bb; g.m = q.m; } } M['cav_' + k] = finish(G, B, 1); M['cav_' + k + '_1'] = finish(G, B, .25); shared ||= G; console.log(k, nt(M['cav_' + k]), nt(M['cav_' + k + '_1']), Date.now() - t0); if (process.argv[3]) console.log(M['cav_' + k].map(g => g.n + ':' + g.p.length / 9).join(' ')); }
  const out = new URL('../assets/cavalos.bin', import.meta.url); fs.writeFileSync(out, pack(M)); console.log('ok', fs.statSync(out).size);
}
