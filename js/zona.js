// Chuva tóxica: o círculo é função do tempo e da semente, então todos os jogadores veem o mesmo sem trocar mensagens.
import { rng, lerp, clamp } from './util.js';
import { HALF } from './world.js';
const RAIO = [2700, 1200, 760, 450, 250, 125, 50, 0], ESPERA = [.09, .07, .06, .055, .045, .04, .03], ENCOLHE = [.13, .11, .1, .085, .07, .06, .055], DANO = [1, 1, 2, 3, 5, 8, 10, 14];
export const duracao = n => n <= 30 ? 1080 : n <= 40 ? 1380 : 1740;
export class Zona {
  constructor(W, seed, T) {
    this.T = T; const r = rng(seed ^ 0x51a7); this.c = [{ x: 0, z: 0, r: RAIO[0] }];
    // o primeiro raio (2700) só quer dizer mapa inteiro; o fechamento parte do canto do mapa, HALF * 1.42
    // o ponto final é sorteado no mapa inteiro e cada círculo cabe dentro do anterior, sempre contendo esse ponto
    let F = { x: 0, z: 0 }; for (let k = 0; k < 80; k++) { const x = (r() * 2 - 1) * HALF * .675, z = (r() * 2 - 1) * HALF * .675; if (W.clear(x, z, 30) && !W.mesaList.some(m => Math.hypot(m.x - x, m.z - z) < m.R * 1.6 + 12)) { F = { x, z }; break; } }
    for (let i = 1; i < RAIO.length; i++) { const p = this.c[i - 1], R = RAIO[i], max = i === 1 ? HALF * .425 : p.r - R, dx = F.x - p.x, dz = F.z - p.z, D = Math.hypot(dx, dz) || 1, m = Math.min(D, max); let b = { x: p.x + dx / D * m, z: p.z + dz / D * m }; for (let k = 0; k < 60 && i < 7; k++) { const a = r() * 6.283, d = Math.sqrt(r()) * R * .72, x = F.x + Math.cos(a) * d, z = F.z + Math.sin(a) * d; if (Math.hypot(x - p.x, z - p.z) <= max) { b = { x, z }; break; } } this.c.push({ ...b, r: R }); }
    let t = 0; this.f = ESPERA.map((e, i) => { const a = t; t += e * T; const b = t; t += ENCOLHE[i] * T; return [a, b, t]; });
  }
  em(t) {
    for (let i = 0; i < 7; i++) { const [, b, c] = this.f[i], A = this.c[i], B = this.c[i + 1]; if (t < b) return { i, x: A.x, z: A.z, r: A.r, nx: B.x, nz: B.z, nr: B.r, tempo: b - t, fechando: false, dano: DANO[i] }; if (t < c) { const u = (t - b) / (c - b); return { i, x: lerp(A.x, B.x, u), z: lerp(A.z, B.z, u), r: lerp(i ? A.r : HALF * 1.42, B.r, u), nx: B.x, nz: B.z, nr: B.r, tempo: c - t, fechando: true, dano: DANO[i] }; } }
    const B = this.c[7]; return { i: 7, x: B.x, z: B.z, r: 0, nx: B.x, nz: B.z, nr: 0, tempo: 0, fechando: true, dano: DANO[7] };
  }
}
