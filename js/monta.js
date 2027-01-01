// Subir e descer do cavalo. O jogo resolve a troca na hora; aqui fica o movimento que se vê: pé no estribo, impulso, a perna de fora passa por trás da sela e o corpo assenta.
// Tudo é calculado no espaço da sela (x para o lado de quem sobe, z negativo para a cabeça do cavalo) e serve ao boneco e à câmera de 1ª pessoa.
import { THREE } from './geo.js';
import { clamp, lerp, smooth } from './util.js';
const SELA = .62, C = -SELA;
// [fração do movimento, x do lado, altura, z]; o primeiro ponto é onde a pessoa estava
const QUADRIL = [[.17, .68, C + .92, .06], [.30, .60, C + .90, .03], [.48, .47, .60, 0], [.66, .28, 1.04, .01], [.83, .08, 1.13, .03], [1, 0, .95, 0]];
const PERTO = [[.15, .60, C + .45, -.02], [.25, .35, .262, -.11], [.6, .33, .262, -.11], [1, .315, .262, -.12]];
const LONGE = [[.17, .80, C + .062, .14], [.34, .78, C + .075, .15], [.50, .66, -.20, .46], [.65, .36, .78, .82], [.77, -.02, 1.13, .66], [.89, -.33, .74, .27], [1, -.315, .262, -.12]];
const GIRO = [[.17, 1.25], [.48, 1.10], [.68, .68], [.86, .16], [1, 0]], CURVA = [[0, 0], [.17, .08], [.40, .40], [.64, .66], [.84, .34], [1, 0]];
const MP = [[0, .30, 1.02, -.30], [.2, .05, 1.10, -.37], [1, .02, 1.12, -.37]], ML = [[0, .42, .60, .10], [.24, .10, 1.00, .27], [.52, .09, 1.02, .25], [.74, -.03, 1.08, -.29], [1, -.10, 1.10, -.33]];
// curva suave pelos pontos; p0, se houver, entra como ponto de partida
function curva(K, w, c, p0) {
  const n = K.length + (p0 ? 1 : 0), T = i => p0 ? i ? K[i - 1][0] : 0 : K[i][0], X = i => p0 ? i ? K[i - 1][c] : p0[c] : K[i][c]; let i = 0; while (i < n - 2 && w > T(i + 1)) i++;
  const a = T(i), b = T(i + 1), h = b - a, u = clamp((w - a) / h, 0, 1), A = X(i), B = X(i + 1), m0 = i ? (B - X(i - 1)) / (b - T(i - 1)) * h : 0, m1 = i < n - 2 ? (X(i + 2) - A) / (T(i + 2) - a) * h : 0, q = u * u, r = q * u;
  return (2 * r - 3 * q + 1) * A + (r - 2 * q + u) * m0 + (3 * q - 2 * r) * B + (r - q) * m1;
}
const V = () => new THREE.Vector3(), p0 = [0, 0, 0, 0], ang = v => Math.atan2(Math.sin(v), Math.cos(v));
export class Monta {
  // sobe: true para montar. h: cavalo. x,y,z: onde a pessoa estava (subir); ao descer, o lugar acompanha a pessoa
  constructor(sobe, h, a) {
    this.sobe = sobe; this.h = h; this.a = a; this.t = this.u = 0; this.s = V().set(a.x, a.y, a.z); this.y = a.yaw; this.H = new THREE.Matrix4(); this.I = new THREE.Matrix4(); this.M = new THREE.Matrix4(); this.hq = V(); this.pe = [V(), V()]; this.mao = [V(), V()]; this.sl = V(); this.olhoO = V(); this.quadro();
    this.local(); this.lado = this.sl.x > 0 ? 1 : -1; const d = Math.hypot(this.sl.x, this.sl.z); this.d = sobe ? .8 + clamp(d - 1.1, 0, 3) * .11 : .62; this.passo(0);
  }
  // a sela no mundo. Ao descer vale o lugar onde o cavalo estava, porque ele pode sair andando
  quadro() { const h = this.h; this.hy = h.yaw; this.H.makeRotationY(h.yaw).setPosition(h.x, h.y + SELA, h.z); this.I.copy(this.H).invert(); }
  local() { if (!this.sobe) this.s.set(this.a.x, this.a.y, this.a.z); this.sl.copy(this.s).applyMatrix4(this.I); }
  passo(dt) {
    this.t += dt; const u = this.u = clamp(this.t / this.d, 0, 1); if (this.sobe) this.quadro(); this.local(); const e = lerp(u, smooth(0, 1, u), .55); this.w = this.sobe ? e : 1 - e;
    // quanto deste movimento vale sobre a pose comum: entra e sai sem salto
    this.k = smooth(0, .12, u) * smooth(1, .86, u); this.pega = this.k * smooth(.04, .2, this.w); this.preso = this.sobe ? u < .84 : u < .5; return u < 1;
  }
  ponto(K, w, o, x, y, z) { p0[1] = x * this.lado; p0[2] = y; p0[3] = z; return o.set(curva(K, w, 1, p0) * this.lado, curva(K, w, 2, p0), curva(K, w, 3, p0)); }
  corpo(w) { const s = this.sl, g0 = this.lado * ang((this.sobe ? this.y : this.a.yaw) - this.hy); p0[1] = g0; this.giro = curva(GIRO, w, 1, p0) * this.lado; this.dobra = curva(CURVA, w, 1); return this.ponto(QUADRIL, w, this.hq, s.x, s.y + .94, s.z); }
  membros(w) {
    const s = this.sl, L = this.lado, y = (this.sobe ? this.y : this.a.yaw) - this.hy, c = Math.cos(y) * .11, n = -Math.sin(y) * .11, perto = L > 0 ? 0 : 1, sg = perto ? -1 : 1;
    this.perto = perto; this.ponto(PERTO, w, this.pe[perto], s.x + c * sg, s.y + .062, s.z + n * sg); this.ponto(LONGE, w, this.pe[1 - perto], s.x - c * sg, s.y + .062, s.z - n * sg);
    for (const [i, K] of [[perto, MP], [1 - perto, ML]]) this.mao[i].set(curva(K, w, 1) * L, curva(K, w, 2), curva(K, w, 3));
  }
  // do espaço da sela para o do boneco
  grupo(g) { g.updateMatrix(); return this.M.copy(g.matrix).invert().multiply(this.H); }
  cabeca(w, o) { const q = this.corpo(w), l = this.dobra * .8, f = Math.sin(l) * .67; return o.set(q.x - Math.sin(this.giro) * f, q.y + Math.cos(l) * .67, q.z - Math.cos(this.giro) * f).applyMatrix4(this.H); }
  // quanto a câmera de 1ª pessoa se afasta do lugar comum dela
  camera(o) { const f = this.cabeca(this.sobe ? 1 : 0, this.olhoO); this.cabeca(this.w, o); return o.sub(f); }
  get tomba() { return this.lado * Math.sin(Math.PI * clamp((this.w - .15) / .85, 0, 1)); }
}
