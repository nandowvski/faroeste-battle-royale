// Chuva tóxica: o círculo é função do tempo e da semente, então todos os jogadores veem o mesmo sem trocar mensagens.
import { rng, lerp, clamp } from './util.js';
const RAIO = [2700, 1500, 950, 560, 300, 140, 50, 0], ESPERA = [.09, .07, .06, .055, .045, .04, .03], ENCOLHE = [.13, .11, .1, .085, .07, .06, .055], DANO = [1, 1, 2, 3, 5, 8, 10, 14];
export const duracao = n => n <= 30 ? 1080 : n <= 40 ? 1380 : 1740;
export class Zona {
  constructor(W, seed, T) {
    this.T = T; const r = rng(seed ^ 0x51a7); this.c = [{ x: 0, z: 0, r: RAIO[0] }];
    // o ponto final é sorteado no mapa inteiro e cada círculo cabe dentro do anterior, sempre contendo esse ponto
    let F = { x: 0, z: 0 }; for (let k = 0; k < 80; k++) { const x = (r() * 2 - 1) * 1350, z = (r() * 2 - 1) * 1350; if (W.clear(x, z, 30)) { F = { x, z }; break; } }
    for (let i = 1; i < RAIO.length; i++) { const p = this.c[i - 1], R = RAIO[i], max = i === 1 ? 850 : p.r - R, dx = F.x - p.x, dz = F.z - p.z, D = Math.hypot(dx, dz) || 1, m = Math.min(D, max); let b = { x: p.x + dx / D * m, z: p.z + dz / D * m }; for (let k = 0; k < 60 && i < 7; k++) { const a = r() * 6.283, d = Math.sqrt(r()) * R * .72, x = F.x + Math.cos(a) * d, z = F.z + Math.sin(a) * d; if (Math.hypot(x - p.x, z - p.z) <= max) { b = { x, z }; break; } } this.c.push({ ...b, r: R }); }
    let t = 0; this.f = ESPERA.map((e, i) => { const a = t; t += e * T; const b = t; t += ENCOLHE[i] * T; return [a, b, t]; });
  }
  em(t) {
    for (let i = 0; i < 7; i++) { const [, b, c] = this.f[i], A = this.c[i], B = this.c[i + 1]; if (t < b) return { i, x: A.x, z: A.z, r: A.r, nx: B.x, nz: B.z, nr: B.r, tempo: b - t, fechando: false, dano: DANO[i] }; if (t < c) { const u = (t - b) / (c - b); return { i, x: lerp(A.x, B.x, u), z: lerp(A.z, B.z, u), r: lerp(A.r, B.r, u), nx: B.x, nz: B.z, nr: B.r, tempo: c - t, fechando: true, dano: DANO[i] }; } }
    const B = this.c[7]; return { i: 7, x: B.x, z: B.z, r: 0, nx: B.x, nz: B.z, nr: 0, tempo: 0, fechando: true, dano: DANO[7] };
  }
}
