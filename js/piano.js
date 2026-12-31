// O piano que toca sozinho: as teclas descem junto com cada nota da gravação (assets/musica/*.notas: ms u32, tecla u8, duração u8 em centésimos).
import { PM } from './moveis.js';
const T = new Map(), alvo = new Float32Array(89);
const pega = n => { let q = T.get(n); if (!q) { T.set(n, q = {}); fetch(`./assets/musica/${n}.notas`).then(r => r.ok ? r.arrayBuffer() : Promise.reject(r.status)).then(b => { const d = new DataView(b), N = b.byteLength / 8; q.t = new Uint32Array(N); q.k = new Uint8Array(N); q.d = new Uint8Array(N); for (let i = 0; i < N; i++) { q.t[i] = d.getUint32(i * 8, true); q.k[i] = d.getUint8(i * 8 + 4); q.d[i] = d.getUint8(i * 8 + 5); } }).catch(() => 0); } return q; };
export function teclado(nome, seg, dt) {
  const q = pega(nome), V = PM.tecla.value; if (!q.t) return; alvo.fill(0); const ms = seg * 1000; let a = 0, b = q.t.length; while (a < b) { const m = a + b >> 1; if (q.t[m] < ms + 28) a = m + 1; else b = m; }
  for (let i = a - 1; i >= 0 && q.t[i] > ms - 2600; i--) if (ms < q.t[i] + Math.max(90, q.d[i] * 10 - 45)) alvo[q.k[i]] = 1;
  for (let i = 1; i < 89; i++) V[i] += (alvo[i] - V[i]) * (1 - Math.exp(-dt * (alvo[i] ? 70 : 34)));
}
