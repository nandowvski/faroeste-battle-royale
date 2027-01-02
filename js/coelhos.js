// Coelhos na beira do rio: poucos no mapa inteiro. Saem da semente e do relógio da partida, então todo mundo vê os mesmos.
import { THREE } from './geo.js'; import { CHARCOPIA, SOMBRACOPIA } from './render.js'; import { RIVER, HALF, riverDist } from './world.js'; import { rng, clamp, smooth } from './util.js'; import { peca } from './faca.js';
const QTD = 15, PASSO = 3.4, PELO = [[.23, .155, .095], [.30, .235, .17], [.17, .12, .085]];
const h1 = (a, b) => { let h = Math.imul(a + 7919, 374761393) ^ Math.imul(b + 104729, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
// frente em -z, no tamanho real de uma lebre (uns 45 cm)
const GS = new Map(); export function geoCoelho(i = 0) { if (!GS.has(i)) GS.set(i, geo(PELO[i])); return GS.get(i); }
function geo(cor) {
  const g = peca(), cl = cor.map(v => Math.min(1, v * 1.5 + .05)), bola = (x, y, z, a, b, c, k, s = 10, n = 16, t = 0) => { const ct = Math.cos(t), st = Math.sin(t), P = (i, j) => { const u = (i / 9 - .5) * Math.PI, w = j / n * 6.2832, q = [Math.cos(u) * Math.sin(w), Math.sin(u), Math.cos(u) * Math.cos(w)], p = [q[0] * a, q[1] * b, q[2] * c], m = [q[0] / a, q[1] / b, q[2] / c], l = Math.hypot(...m); return [[x + p[0], y + p[1] * ct - p[2] * st, z + p[1] * st + p[2] * ct], [m[0] / l, (m[1] * ct - m[2] * st) / l, (m[1] * st + m[2] * ct) / l]]; }; for (let i = 0; i < 9; i++) for (let j = 0; j < n; j++) { const A = P(i, j), B = P(i, j + 1), C = P(i + 1, j + 1), D = P(i + 1, j); g.quad(A[0], B[0], C[0], D[0], k, s, A[1], B[1], C[1], D[1]); } };
  bola(0, .135, .045, .078, .098, .130, cor, 10, 20, -.25); bola(0, .125, -.075, .058, .075, .080, cor); bola(0, .215, -.145, .044, .046, .062, cor, 10, 16, .15); bola(0, .195, -.195, .024, .024, .024, cl); bola(0, .150, .175, .030, .032, .030, [.85, .80, .72]); bola(0, .075, -.03, .048, .035, .10, cl);
  for (const s of [-1, 1]) { bola(s * .024, .305, -.110, .0125, .072, .019, cor, 10, 10, .28); bola(s * .0245, .305, -.117, .007, .058, .012, [.50, .27, .22], 0, 6, .28); bola(s * .039, .225, -.165, .0075, .0085, .0085, [.012, .008, .006], 7, 6); bola(s * .062, .085, .075, .036, .066, .070, cor); bola(s * .060, .018, .035, .021, .017, .072, cl); bola(s * .034, .045, -.115, .014, .045, .016, cor); bola(s * .034, .010, -.128, .015, .010, .026, cl); } bola(0, .205, -.216, .006, .005, .004, [.10, .04, .04], 0, 6); return g.geo();
}
export class Coelhos {
  constructor(j) {
    this.j = j; const W = j.W, r = rng(j.cfg.seed ^ 0x0c0e); this.L = []; this.mortos = new Set(); const T = []; for (const l of RIVER) for (let i = 1; i < l.length; i++) T.push([l[i - 1], l[i]]);
    for (let k = 0; k < 900 && this.L.length < QTD; k++) { const [a, b] = r.pick(T), t = r(), dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz) || 1, o = (r() < .5 ? 1 : -1) * r.range(24, 46), x = a.x + dx * t - dz / d * o, z = a.z + dz * t + dx / d * o, q = riverDist(x, z); if (q < 21 || q > 38 || Math.max(Math.abs(x), Math.abs(z)) > HALF - 60 || W.blocked(x, z) || W.waterAt(x, z) > W.height(x, z) - .25 || this.L.some(c => Math.hypot(c.x0 - x, c.z0 - z) < 70)) continue; this.L.push({ n: this.L.length, x0: x, z0: z, f: r() * PASSO, cor: r.int(0, 2), x, y: 0, z, yaw: 0, inc: 0 }); }
    this.M = PELO.map(c => { const m = new THREE.InstancedMesh(geo(c), CHARCOPIA, QTD); m.frustumCulled = false; m.castShadow = true; m.customDepthMaterial = SOMBRACOPIA; m.count = 0; j.S.add(m); return m; }); this.m4 = new THREE.Matrix4(); this.q = new THREE.Quaternion(); this.e = new THREE.Euler(0, 0, 0, 'YXZ'); this.p = new THREE.Vector3(); this.u = new THREE.Vector3(1.15, 1.15, 1.15);
  }
  ponto(c, k) { const a = h1(c.n * 31 + k, this.j.cfg.seed | 0) * 6.2832, d = h1(k, c.n * 57 + 5) * 3.6; let x = c.x0 + Math.cos(a) * d, z = c.z0 + Math.sin(a) * d; if (riverDist(x, z) < 20 || this.j.W.blocked(x, z)) { x = c.x0; z = c.z0; } return [x, z]; }
  // dá uns pulinhos até o próximo ponto e para para comer
  onde(c, t) {
    if (c.preso > this.j.t) return c; c.preso = 0; c.meu = false; t += c.f; const k = Math.floor(t / PASSO), u = t - k * PASSO, [ax, az] = this.ponto(c, k), [bx, bz] = this.ponto(c, k + 1), D = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(D / .75)), T = n * .27, s = clamp(u / T, 0, 1) * n, i = Math.min(n - 1, Math.floor(s)), f = s >= n ? 1 : s - i, e = (i + smooth(.05, .95, f)) / n, W = this.j.W; c.x = ax + (bx - ax) * e; c.z = az + (bz - az) * e; const ar = s < n ? Math.sin(f * Math.PI) : 0; c.y = W.height(c.x, c.z) + ar * .17; c.inc = s < n ? Math.cos(f * Math.PI) * .45 : Math.max(0, Math.sin(t * 2.3 + c.n)) * -.10; if (D > .2) { const y = Math.atan2(-(bx - ax), -(bz - az)), y0 = c.y0 ?? y, d = Math.atan2(Math.sin(y - y0), Math.cos(y - y0)); c.y0 = y0 + d * Math.min(1, u * 6 * .05 + .06); c.yaw = c.y0; } return c;
  }
  viva(n) { return this.L[n] && !this.mortos.has(n); }
  perto(a, r) { let m = null, d = r; for (const c of this.L) { if (this.mortos.has(c.n)) continue; const q = Math.hypot(c.x - a.x, c.z - a.z); if (q < d && Math.abs(c.y - a.y) < 2) { d = q; m = c; } } return m; }
  update(cam) {
    const N = [0, 0, 0], lu = this.j.lupa || 1; for (const c of this.L) { if (this.mortos.has(c.n)) continue; if (Math.hypot(c.x0 - cam.x, c.z0 - cam.z) / lu > 130) continue; this.onde(c, Math.max(0, this.j.t)); if (c.meu && this.j.primeira || c.preso && this.j.t > c.some) continue; this.q.setFromEuler(this.e.set(c.inc, c.yaw, c.preso ? 1.35 : 0)); this.m4.compose(this.p.set(c.x, c.y, c.z), this.q, this.u); this.M[c.cor].setMatrixAt(N[c.cor]++, this.m4); }
    this.M.forEach((m, i) => { m.count = N[i]; m.visible = N[i] > 0; m.instanceMatrix.needsUpdate = true; });
  }
  destruir() { for (const m of this.M) { this.j.S.remove(m); m.geometry.dispose(); m.dispose(); } }
}
