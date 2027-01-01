// Beber, comer e enfaixar: um relógio só para a primeira pessoa, para quem vê de fora e para o som.
import { smooth, clamp } from './util.js';
const pico = (a, b, c, d, u) => smooth(a, b, u) * (1 - smooth(c, d, u));
// beber: 0–.10 sobe, .12–.17 destampa, .24–.36 leva à boca, três goles virando o cantil, baixa e tampa
export const GOLES = [.40, .56, .72], MORDE = [.20, .45, .70];
export const gole = u => { let g = 0; for (const t of GOLES) g += pico(t, t + .03, t + .05, t + .12, u); return { io: smooth(0, .10, u) * smooth(1, .91, u), tampa: pico(.04, .11, .165, .25, u), gira: smooth(.10, .165, u), aberto: u > .16 && u < .945, boca: smooth(.23, .36, u) * smooth(.90, .79, u), vira: smooth(.34, .74, u) * smooth(.88, .78, u), g }; };
// comer: três dentadas; a peça muda de forma em cada uma e a mão dá um puxão
export const dentada = u => { let b = 0, p = 0, n = 0; MORDE.forEach((t, i) => { b += pico(t - .11, t - .015, t + .015, t + .075, u); p += pico(t + .012, t + .035, t + .045, t + .13, u); if (u > t + .012) n = Math.min(2, i + 1); }); return { io: smooth(0, .09, u) * smooth(1, .90, u), b, p, n, mastiga: Math.sin(u * 62) * clamp((u - .22) * 12, 0, 1) * smooth(1, .9, u) * (1 - b) }; };
// enfaixar: o rolo dá voltas no antebraço e a faixa aparece volta a volta; no fim, um puxão para firmar
export const enfaixa = u => { const w = smooth(.12, .80, u) * .25 + clamp((u - .12) / .68, 0, 1) * .75; return { io: smooth(0, .10, u) * smooth(1, .92, u), braco: smooth(0, .09, u) * smooth(1, .93, u), w, volta: w * 7 * Math.PI * 2, puxa: pico(.80, .84, .87, .92, u) }; };
