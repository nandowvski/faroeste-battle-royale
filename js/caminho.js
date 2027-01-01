// Caminho dos bots: A* repartido entre os quadros, para nunca travar o jogo. Lê só os colisores do mundo,
// então qualquer casa, porta, escada ou móvel novo funciona sem ajuste.
//   fino:  a pé, células de 30 cm, entende andares, degraus e portas
//   largo: longa distância (a pé ou a cavalo), células de 2,5 m, contorna casas, cercas, rochas e água funda
import { coberto } from './rota.js';
import { HALF } from './world.js';
const LIM = HALF - 40, RAIO = .33, ALT = 1.75, DEGRAU = .5, VIZ = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.414], [1, -1, 1.414], [-1, 1, 1.414], [-1, -1, 1.414]];

const toca = (W, c, x, z, r) => c.cyl ? Math.hypot(x - c.x, z - c.z) < r + (c.pr ? W.raioPedra(c, x - c.x, z - c.z) : c.r) : x > c.x0 - r && x < c.x1 + r && z > c.z0 - r && z < c.z1 + r;
const coluna = (W, x, z) => { const L = []; W.near(x, z, RAIO, c => { if (toca(W, c, x, z, RAIO)) L.push(c.y0, c.y1, toca(W, c, x, z, .22) ? 1 : 0); }); return { h: W.height(x, z), L }; };
// altura do piso para quem vem da altura y, ou null se ali não dá para passar
const piso = (o, y) => {
  const { h, L } = o; if (h > y + .9) return null; let g = h; for (let i = 0; i < L.length; i += 3) if (L[i + 2] && L[i + 1] > g && L[i + 1] <= y + DEGRAU) g = L[i + 1];
  for (let i = 0; i < L.length; i += 3) if (g + ALT > L[i] + .02 && g + DEGRAU < L[i + 1]) return null; return g;
};
// debaixo de telhado, encostado em algo ou dentro da planta de uma construção (as muito altas inclusive)
export const abrigado = (W, x, z, r = .9) => coberto(W, x, z, r) || W.builds.some(b => { const o = b.k & 1; return Math.abs(x - b.x) < (o ? b.d : b.w) / 2 + r && Math.abs(z - b.z) < (o ? b.w : b.d) / 2 + r; });
export const linhaPe = (W, a, b) => { const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz), n = Math.ceil(d / .22); let y = a.y; for (let i = 1; i <= n; i++) { const g = piso(coluna(W, a.x + dx * i / n, a.z + dz * i / n), y); if (g === null || y - g > 1.2) return false; y = g; } return b.y === undefined || Math.abs(y - b.y) < 1.3; };
export const linhaLarga = (W, a, b, r = 1.05) => { const dx = b.x - a.x, dz = b.z - a.z, n = Math.ceil(Math.hypot(dx, dz) / 1.5); for (let i = 1; i <= n; i++) if (coberto(W, a.x + dx * i / n, a.z + dz * i / n, r)) return false; return true; };

class Busca {
  // sair: termina na primeira célula ao ar livre (para deixar uma casa rumo a um lugar distante)
  constructor(W, a, b, fino, sair = false) {
    Object.assign(this, { W, b, fino, sair, S: fino ? .3 : 2.5, max: fino ? 7000 : 6000, n: 0, feita: false, cancelada: false, pts: null, chegou: false }); this.x0 = a.x; this.z0 = a.z; this.y0 = a.y; this.N = new Map(); this.C = new Map(); this.H = [];
    const o = { i: 0, j: 0, y: a.y, g: 0, p: null, f: 0 }; o.f = o.e = this.falta(o); this.N.set(this.chave(0, 0, a.y), o); this.poe(o); this.melhor = o;
  }
  chave(i, j, y) { return ((i + 512) * 1024 + j + 512) * 32 + (this.fino ? Math.max(0, Math.min(31, Math.round((y - this.y0) / 1.5) + 16)) : 0); }
  falta(o) { const x = this.x0 + o.i * this.S - this.b.x, z = this.z0 + o.j * this.S - this.b.z; return Math.hypot(x, z) + (this.fino && !this.sair && this.b.y !== undefined ? Math.abs(o.y - this.b.y) * 2 : 0); }
  poe(o) { const H = this.H; let n = H.length; H.push(o); while (n) { const p = (n - 1) >> 1; if (H[p].f <= o.f) break; H[n] = H[p]; n = p; } H[n] = o; }
  tira() { const H = this.H, t = H[0], u = H.pop(); if (H.length) { let n = 0; for (;;) { let c = 2 * n + 1; if (c >= H.length) break; if (c + 1 < H.length && H[c + 1].f < H[c].f) c++; if (H[c].f >= u.f) break; H[n] = H[c]; n = c; } H[n] = u; } return t; }
  entra(i, j, y) {
    const q = (i + 512) * 1024 + j + 512, x = this.x0 + i * this.S, z = this.z0 + j * this.S; let c = this.C.get(q);
    if (!this.fino) { if (c === undefined) this.C.set(q, c = Math.abs(x) > LIM || Math.abs(z) > LIM || coberto(this.W, x, z, 1.15) ? null : 0); return c; }
    if (c === undefined) this.C.set(q, c = coluna(this.W, x, z)); const g = piso(c, y); return g === null || y - g > 1.2 ? null : g;
  }
  passo() { // abre um nó; devolve true quando acaba
    const o = this.H.length && this.n++ < this.max ? this.tira() : null; if (!o) return this.fecha(this.melhor); if (o.ok) return false; o.ok = true;
    if (o.e < this.melhor.e) this.melhor = o; if (this.sair ? o.p && !abrigado(this.W, this.x0 + o.i * this.S, this.z0 + o.j * this.S) : o.e < (this.fino ? .35 : 2)) { this.chegou = true; return this.fecha(o); }
    for (const [a, b, c] of VIZ) {
      const i = o.i + a, j = o.j + b; if (Math.abs(i) > 510 || Math.abs(j) > 510) continue; const y = this.entra(i, j, o.y); if (y === null) continue; if (!this.fino && a && b && (this.entra(i, o.j) === null || this.entra(o.i, j) === null)) continue;
      const k = this.chave(i, j, y), g = o.g + c * this.S, v = this.N.get(k); if (v) { if (v.ok || v.g <= g) continue; const w = { i, j, y, g, p: o, e: v.e, f: g + v.e * 1.35 }; this.N.set(k, w); v.ok = true; this.poe(w); } else { const w = { i, j, y, g, p: o, f: 0, e: 0 }; w.e = this.falta(w); w.f = g + w.e * 1.35; this.N.set(k, w); this.poe(w); }
    } return false;
  }
  fecha(o) { // junta os passos em trechos retos
    if (!this.sair && o.e < (this.fino ? 1.6 : 5)) this.chegou = true; const L = []; for (let q = o; q; q = q.p) L.push({ x: this.x0 + q.i * this.S, y: this.fino ? q.y : undefined, z: this.z0 + q.j * this.S }); L.reverse(); const R = [], W = this.W; let i = 0;
    while (i < L.length - 1) { let m = i + 1; for (const p of this.fino ? [32, 16, 8, 4, 2] : [16, 8, 4, 2]) { const j = Math.min(L.length - 1, i + p); if (j > i + 1 && (this.fino ? linhaPe(W, L[i], L[j]) : linhaLarga(W, L[i], L[j]))) { m = j; break; } } R.push(L[m]); i = m; }
    this.pts = R; this.feita = true; this.N = this.C = this.H = null; return true;
  }
}
export class Caminhos {
  constructor(W) { this.W = W; this.fila = []; }
  pede(a, b, fino, sair) { const q = new Busca(this.W, a, b, fino, sair); this.fila.push(q); return q; }
  // gasta no máximo ms milissegundos por quadro
  update(ms = 1.2) { if (!this.fila.length) return; const t = performance.now() + ms; while (this.fila.length) { const q = this.fila[0]; if (q.cancelada) { this.fila.shift(); continue; } for (let i = 0; i < 24; i++) if (q.passo()) { this.fila.shift(); break; } if (performance.now() > t) return; } }
}
