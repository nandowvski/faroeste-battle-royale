// Caminho do cavalo solto: A* numa malha larga, preferindo rua e sem passar por casa, varanda ou rocha.
import { roadDist, HALF } from './world.js';
const LIM = HALF - 40;
export const coberto = (W, x, z, r = 1, pula) => { // há parede, telhado ou obstáculo neste ponto?
  const g = W.height(x, z); let b = false; W.near(x, z, r, c => { if (b || pula && c.cerca || c.y1 < g + .45) return; if (c.cyl) { const d = Math.hypot(x - c.x, z - c.z); if (d < r + (c.pr ? W.raioPedra(c, x - c.x, z - c.z) : c.r)) b = true; } else if (x > c.x0 - r && x < c.x1 + r && z > c.z0 - r && z < c.z1 + r) b = true; }); return b || W.waterAt(x, z) > g + 1;
};
export const livreProximo = (W, x, z, r = 1.2) => { for (let d = 0; d < 90; d += 1.5) for (let i = 0, n = d ? Math.ceil(d * 2.4) : 1; i < n; i++) { const a = i / n * 6.2832, X = x + Math.cos(a) * d, Z = z + Math.sin(a) * d; if (Math.abs(X) < LIM && Math.abs(Z) < LIM && !coberto(W, X, Z, r) && !W.limbo({ x: X, y: W.height(X, Z), z: Z })) return { x: X, z: Z }; } return null; };
const reta = (W, a, b, pula) => { const d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(d / 1.5); for (let i = 1; i < n; i++) if (coberto(W, a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n, 1.05, pula)) return false; return true; };
// Gerador: faz um pedacinho por vez, porque um caminho difícil de achar levaria mais de um quadro inteiro. Quem chama avança até acabar o tempo que tem.
export function* rotaAosPoucos(W, x0, z0, x1, z1, pula) { // pula: as cercas não atrapalham
  const S = 2.5, N = 4096, k = (i, j) => (i + 2048) * N + j + 2048, I0 = Math.round(x0 / S), J0 = Math.round(z0 / S), I1 = Math.round(x1 / S), J1 = Math.round(z1 / S), G = new Map(), P = new Map(), C = new Map(), feito = new Set(), H = [];
  const custo = (i, j) => { const q = k(i, j); let c = C.get(q); if (c === undefined) { const x = i * S, z = j * S; c = Math.abs(x) > LIM || Math.abs(z) > LIM || coberto(W, x, z, 1.15, pula) ? 0 : roadDist(x, z) < 7 ? 1 : 1.7; C.set(q, c); } return c; }, h = (i, j) => Math.hypot(i - I1, j - J1);
  const poe = (f, i, j) => { let n = H.length; H.push([f, i, j]); while (n) { const p = (n - 1) >> 1; if (H[p][0] <= f) break; H[n] = H[p]; n = p; } H[n] = [f, i, j]; }, tira = () => { const t = H[0], u = H.pop(); if (H.length) { let n = 0; for (;;) { let c = 2 * n + 1; if (c >= H.length) break; if (c + 1 < H.length && H[c + 1][0] < H[c][0]) c++; if (H[c][0] >= u[0]) break; H[n] = H[c]; n = c; } H[n] = u; } return t; };
  G.set(k(I0, J0), 0); poe(h(I0, J0), I0, J0); let m = [I0, J0], mh = h(I0, J0), v = 0, vm = 0;
  while (H.length && v++ < 9000) { if (v % 12 === 0) yield; const [, i, j] = tira(), q = k(i, j); if (feito.has(q)) continue; feito.add(q); const d = h(i, j); if (d < mh) { mh = d; m = [i, j]; if (d < 1) break; } /* o alvo pode estar dentro de uma casa: chegando perto, já serve */ if (mh < 5 && v > vm + 700) break; if (d <= mh) vm = v; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { if (!a && !b) continue; const c = custo(i + a, j + b); if (!c || a && b && (!custo(i + a, j) || !custo(i, j + b))) continue; const w = k(i + a, j + b), g = G.get(q) + c * (a && b ? 1.414 : 1); if (g < (G.get(w) ?? 1e9)) { G.set(w, g); P.set(w, [i, j]); poe(g + h(i + a, j + b), i + a, j + b); } } }
  const L = []; let c = m; while (c) { L.push([c[0] * S, c[1] * S]); c = P.get(k(c[0], c[1])); } L.reverse();
  const R = [L[0]]; let i = 0; while (i < L.length - 1) { yield; let j = Math.min(L.length - 1, i + 9); while (j > i + 1 && !reta(W, L[i], L[j], pula)) j--; R.push(L[j]); i = j; } return R;
}
export const rota = (...a) => { const g = rotaAosPoucos(...a); let r; while (!(r = g.next()).done); return r.value; };
