// Resolução automática: se a placa não alcança o alvo, baixa logo e na medida certa; quando sobra placa, devolve a nitidez.
import { clamp } from './util.js';
export const MINIMA = .6;
export class Nitidez {
  constructor() { this.k = 1; this.zera(); }
  zera() { this.lento = this.sobra = 0; }
  // fps: média recente; cpu: parte do quadro gasta no processador (0 a 1); lim: limite de FPS escolhido (0 = sem). Devolve true quando a resolução mudou
  passo(dt, fps, cpu, lim) {
    const alvo = lim ? Math.min(lim * .92, 55) : 75, pesa = fps < alvo && cpu < .6; this.lento = pesa ? this.lento + dt : Math.max(0, this.lento - dt * 2);
    if (this.lento > .9 && this.k > MINIMA) { this.k = Math.max(MINIMA, this.k * clamp(Math.sqrt(fps / (alvo * 1.15)), .72, .95)); this.zera(); return true; }
    // só sobe se a conta diz que ainda sobra folga depois: assim não fica indo e voltando
    const q = Math.min(1, this.k * 1.12); this.sobra = !lim && this.k < 1 && fps * (this.k / q) ** 2 > alvo * 1.7 ? this.sobra + dt : 0; if (this.sobra > 5) { this.k = q; this.zera(); return true; } return false;
  }
}
