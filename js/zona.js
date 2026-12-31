// Chuva tóxica: o círculo é função do tempo e da semente, então todos os jogadores veem o mesmo sem trocar mensagens.
import { rng, lerp, clamp } from './util.js';
const RAIO = [2700, 1500, 950, 560, 300, 140, 50, 0], ESPERA = [.09, .07, .06, .055, .045, .04, .03], ENCOLHE = [.13, .11, .1, .085, .07, .06, .055], DANO = [1, 1, 2, 3, 5, 8, 10, 14];
export const duracao = n => n <= 30 ? 1080 : n <= 40 ? 1380 : 1740;
export class Zona {
  constructor(W, seed, T) {
    this.T = T; const r = rng(seed ^ 0x51a7); this.c = [{ x: 0, z: 0, r: RAIO[0] }];
    for (let i = 1; i < RAIO.length; i++) { const p = this.c[i - 1]; let b = { x: p.x, z: p.z }; for (let k = 0; k < 60; k++) { const a = r() * 6.283, d = Math.sqrt(r()) * Math.max(0, Math.min(p.r, 1900) - RAIO[i]) * (i === 1 ? .32 : .8), x = clamp(p.x + Math.cos(a) * d, -1650, 1650), z = clamp(p.z + Math.sin(a) * d, -1650, 1650); if (i < 4 || W.clear(x, z, Math.min(30, RAIO[i] * .2))) { b = { x, z }; break; } } this.c.push({ ...b, r: RAIO[i] }); }
    let t = 0; this.f = ESPERA.map((e, i) => { const a = t; t += e * T; const b = t; t += ENCOLHE[i] * T; return [a, b, t]; });
  }
  em(t) {
    for (let i = 0; i < 7; i++) { const [, b, c] = this.f[i], A = this.c[i], B = this.c[i + 1]; if (t < b) return { i, x: A.x, z: A.z, r: A.r, nx: B.x, nz: B.z, nr: B.r, tempo: b - t, fechando: false, dano: DANO[i] }; if (t < c) { const u = (t - b) / (c - b); return { i, x: lerp(A.x, B.x, u), z: lerp(A.z, B.z, u), r: lerp(A.r, B.r, u), nx: B.x, nz: B.z, nr: B.r, tempo: c - t, fechando: true, dano: DANO[i] }; } }
    const B = this.c[7]; return { i: 7, x: B.x, z: B.z, r: 0, nx: B.x, nz: B.z, nr: 0, tempo: 0, fechando: true, dano: DANO[7] };
  }
}
