// Rede de luz: a partir da usina, os postes seguem as estradas até cada lugar do mapa. O caminho sai dos dados do mundo, igual para todos.
import { THREE } from './geo.js';
import { Site } from './buildings.js';
import { TOWNS, RANCHES, LAKES, HALF, SIZE, roadDist, riverDist } from './world.js';
import { clamp, noise } from './util.js';
const ALTURA = 8.2, VAO = 38, S = 12.5;
// ponto da estrada como ela aparece no chão (a tinta e o cálculo usam a mesma ondulação)
export const naEstrada = (a, b) => { let x = a, z = b; for (let t = 0; t < 3; t++) { const u = a - (noise(x / 90, z / 90) - .5) * 26, v = b - (noise(x / 90 + 50, z / 90) - .5) * 26; x = u; z = v; } return [x, z]; };
const PE = { usina: [13.5, 27.5], igrejona: [7, 27.5], poco: [6.2, -3.4] };
export class Rede {
  constructor(W) { this.W = W; this.P = []; this.V = []; this.L = []; this.tracar(); }
  poste(x, z, op = {}) { const p = { i: this.P.length, x, z, y: this.W.height(x, z), h: ALTURA, viz: [], ...op }; this.P.push(p); return p; }
  liga(a, b) { if (a === b || a.viz.includes(b)) return; a.viz.push(b); b.viz.push(a); this.V.push([a, b]); }
  perto(x, z, d = 1e9) { let m = null; for (const p of this.P) { const q = Math.hypot(p.x - x, p.z - z); if (q < d) { d = q; m = p; } } return m; }
  solido(x, z, r) { let b = false; this.W.near(x, z, r, c => { if (b) return; b = c.cyl ? Math.hypot(x - c.x, z - c.z) < c.r + r : x > c.x0 - r && x < c.x1 + r && z > c.z0 - r && z < c.z1 + r; }); return b; }
  serve(x, z) { return Math.max(Math.abs(x), Math.abs(z)) < HALF - 60 && roadDist(x, z) > 9 && riverDist(x, z) > 23 && !this.W.pedraEm(x, z, 3) && !this.solido(x, z, 1.6) && !LAKES.some(l => Math.hypot(x - l.x, z - l.z) < l.r * 1.5) && !this.P.some(p => Math.hypot(p.x - x, p.z - z) < 8) && !TOWNS.some(t => { const u = Math.abs(t.k ? x - t.x : z - t.z), v = Math.abs(t.k ? z - t.z : x - t.x); return u < 9.8 && v < 92; }); }
  ajusta(x, z) { for (let d = 0; d < 26; d += 1.6) for (let i = 0, n = d ? Math.ceil(d * 2) : 1; i < n; i++) { const a = i / n * 6.2832, u = x + Math.cos(a) * d, v = z + Math.sin(a) * d; if (this.serve(u, v)) return [u, v]; } return null; }
  barriga(a, b) { return Math.min(1.9, .85 * (Math.hypot(a.x - b.x, a.z - b.z) / 40) ** 2 + .12); }
  // o fio passa longe do chão e não atravessa casa?
  livre(a, b) { const f = this.barriga(a, b), W = this.W, A = a.y + a.h - .4, B = b.y + b.h - .4; for (let i = 1; i < 12; i++) { const t = i / 12, y = A + (B - A) * t - f * 4 * t * (1 - t); if (y < W.height(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t) + 4) return false; } const dx = b.x - a.x, dy = B - A - .6, dz = b.z - a.z, d = Math.hypot(dx, dy, dz); return W.ray(a.x + dx / d * .5, A - f * .5, a.z + dz / d * .5, dx / d, dy / d, dz / d, d - 1, false) >= d - 1.01; }
  puxa(a, b, n = 0) { if (n > 3 || this.livre(a, b) && Math.hypot(a.x - b.x, a.z - b.z) < 62) return this.liga(a, b); const q = this.ajusta((a.x + b.x) / 2, (a.z + b.z) / 2); if (!q) return this.liga(a, b); const m = this.poste(...q); this.puxa(a, m, n + 1); this.puxa(m, b, n + 1); }
  tracar() {
    const W = this.W, N = SIZE / S, M = N * N, custo = new Float32Array(M), dist = new Float32Array(M).fill(1e9), pai = new Int32Array(M).fill(-1), P = i => (i + .5) * S - HALF, C = (x, z) => clamp((x + HALF) / S | 0, 0, N - 1) + N * clamp((z + HALF) / S | 0, 0, N - 1), H = [];
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = P(i), z = P(j), m = Math.max(Math.abs(x), Math.abs(z)); let c = 1; if (m > HALF - 70) c = 60; else { const r = roadDist(x, z); if (r < 9) c = 1.5; else if (r < 24) c = .42; if (riverDist(x, z) < 26) c += 2; if (W.pedraEm(x, z, 12)) c += 14; if (this.solido(x, z, 4)) c += 40; c += Math.abs(W.height(x + 6, z) - W.height(x - 6, z)) * .12 + Math.abs(W.height(x, z + 6) - W.height(x, z - 6)) * .12; } custo[j * N + i] = c; }
    const poe = (f, q) => { let n = H.length; H.push([f, q]); while (n) { const p = (n - 1) >> 1; if (H[p][0] <= f) break; H[n] = H[p]; n = p; } H[n] = [f, q]; }, tira = () => { const t = H[0], u = H.pop(); if (H.length) { let n = 0; for (;;) { let c = 2 * n + 1; if (c >= H.length) break; if (c + 1 < H.length && H[c + 1][0] < H[c][0]) c++; if (H[c][0] >= u[0]) break; H[n] = H[c]; n = c; } H[n] = u; } return t; };
    const semente = (x, z) => { const q = C(x, z); dist[q] = 0; pai[q] = -1; poe(0, q); }, espalha = () => { while (H.length) { const [f, q] = tira(); if (f > dist[q]) continue; const i = q % N, j = q / N | 0; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { if (!a && !b || i + a < 0 || j + b < 0 || i + a >= N || j + b >= N) continue; const k = q + a + b * N, g = f + (custo[q] + custo[k]) * .5 * (a && b ? 1.414 : 1); if (g < dist[k] - 1e-4) { dist[k] = g; pai[k] = q; poe(g, k); } } } };
    // onde a luz tem de chegar: as duas pontas de cada rua e o poste de cada rancho, igreja, poço...
    const alvos = []; for (const t of TOWNS) { const L = t.postes.map(([x, z]) => this.poste(x, z, { lampada: t.k ? 0 : -Math.PI / 2, cidade: t })); t.lp = L; alvos.push({ L, pontas: [L[0], L.at(-1)] }); }
    for (const t of RANCHES) { const [x, z] = PE[t.kind] || [-6, 13.8], c = [1, 0, -1, 0][t.k], s = [0, 1, 0, -1][t.k], p = this.poste(t.x + x * c + z * s, t.z - x * s + z * c, { lampada: t.kind === 'usina' ? 0 : t.kind === 'poco' ? Math.PI : .6, lugar: t }); t.lp = [p]; alvos.push({ L: [p], pontas: [p], raiz: t.kind === 'usina' }); }
    for (const a of alvos) for (let i = 1; i < a.L.length; i++) this.liga(a.L[i - 1], a.L[i]);
    const R = alvos.find(a => a.raiz); this.raiz = R.L[0]; let falta = alvos.filter(a => a !== R); semente(R.L[0].x, R.L[0].z); espalha(); const rede = new Set(R.L);
    while (falta.length) { // o lugar mais perto da rede entra primeiro, e os seguintes aproveitam os postes que já existem
      let m = null, mp = null, md = 1e9; for (const a of falta) for (const p of a.pontas) { const d = dist[C(p.x, p.z)]; if (d < md) { md = d; m = a; mp = p; } } falta = falta.filter(a => a !== m);
      const L = []; for (let q = C(mp.x, mp.z); q >= 0; q = pai[q]) L.push([P(q % N), P(q / N | 0)]); const fim = L.at(-1); let J = null, jd = 1e9; for (const p of rede) { const d = Math.hypot(p.x - fim[0], p.z - fim[1]); if (d < jd) { jd = d; J = p; } }
      L[0] = [mp.x, mp.z]; L[L.length - 1] = [J.x, J.z]; for (let k = 0; k < 4; k++) for (let i = 1; i < L.length - 1; i++) L[i] = [(L[i - 1][0] + L[i][0] * 2 + L[i + 1][0]) / 4, (L[i - 1][1] + L[i][1] * 2 + L[i + 1][1]) / 4];
      const ac = [0]; for (let i = 1; i < L.length; i++) ac.push(ac[i - 1] + Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1])); const T = ac.at(-1), n = Math.max(1, Math.round(T / VAO)); let u = mp, k = 1; const i0 = this.P.length;
      for (let i = 1; i < n; i++) { const s = T * i / n; while (ac[k] < s) k++; const f = (s - ac[k - 1]) / (ac[k] - ac[k - 1]), q = this.ajusta(L[k - 1][0] + (L[k][0] - L[k - 1][0]) * f, L[k - 1][1] + (L[k][1] - L[k - 1][1]) * f); if (!q) continue; const p = this.poste(...q); this.puxa(u, p); u = p; } this.puxa(u, J);
      for (const p of [...m.L, ...this.P.slice(i0)]) { rede.add(p); semente(p.x, p.z); } for (const [x, z] of L) if (this.perto(x, z, 30)) semente(x, z); espalha();
    }
  }
  // postes, fios e descidas para as casas
  montar() {
    const W = this.W, D = new Map(), site = (x, z) => { const S = 240, k = Math.floor(x / S) + ',' + Math.floor(z / S); let s = D.get(k); if (!s) { D.set(k, s = new Site(7000 + D.size * 13)); s.cx = (Math.floor(x / S) + .5) * S; s.cz = (Math.floor(z / S) + .5) * S; } return s; };
    for (const p of this.P) { let c = 0, s = 0; for (const q of p.viz) { const a = Math.atan2(q.z - p.z, q.x - p.x) * 2; c += Math.cos(a); s += Math.sin(a); } const a = Math.atan2(s, c) / 2 + Math.PI / 2; p.yaw = -a; p.ax = Math.cos(a); p.az = Math.sin(a); const st = site(p.x, p.z); st.at(p.x, p.y, p.z, 0, () => st.poste(p.yaw, p.h, p.lampada === undefined ? 0 : p.lampada - p.yaw || .001)); }
    const T = (p, s) => [p.x + p.ax * .95 * s - p.az * .13 * (s ? 1 : 0), p.y + p.h + (s ? -.28 : .19), p.z + p.az * .95 * s + p.ax * .13 * (s ? 1 : 0)];
    for (const [a, b] of this.V) { const f = this.barriga(a, b), k = a.ax * b.ax + a.az * b.az < 0 ? -1 : 1; for (const s of [-1, 0, 1]) this.fio(T(a, s), T(b, s * k), f, .024); }
    // cada construção com luz: do poste mais perto que enxerga a parede até um isolador preso nela
    this.semLuz = 0; for (const b of W.builds) { if (!b.fio || b.z > 3000) continue; const [x, y, z] = b.fio, L = this.P.filter(p => Math.hypot(p.x - x, p.z - z) < 75).sort((p, q) => Math.hypot(p.x - x, p.z - z) - Math.hypot(q.x - x, q.z - z)), ve = p => { const o = [p.x, p.y + p.h - .4, p.z], d = Math.hypot(x - o[0], y - o[1], z - o[2]); return W.ray(o[0], o[1], o[2], (x - o[0]) / d, (y - o[1]) / d, (z - o[2]) / d, d, false) > d - .7; }, p = L.find(ve); if (!p) { this.semLuz++; continue; }
      b.poste = p; const n = [b.out[0] - b.inn[0], b.out[2] - b.inn[2]], l = Math.hypot(...n), nx = n[0] / l, nz = n[1] / l, st = site(x, z); st.at(x, y, z, 0, () => { for (const s of [-.22, .22]) { st.viga(-nz * s - nx * .4, -.12, nx * s - nz * .4, -nz * s, -.12, nx * s, .045, 0x4c4a4e, st.g); st.isolador(-nz * s, -.1, nx * s, 1, .08); } });
      const f = Math.min(.9, .3 + Math.hypot(p.x - x, p.z - z) * .012), lado = (x - p.x) * p.ax + (z - p.z) * p.az > 0 ? 1 : -1; for (const s of [-.22, .22]) this.fio([p.x + p.ax * (.72 * lado + s), p.y + p.h - .28, p.z + p.az * (.72 * lado + s)], [x - nz * s * (nx * p.az - nz * p.ax > 0 ? 1 : -1), y, z + nx * s], f, .016); }
    for (const s of W.sitesNovos || []) for (const [a, b, f] of s.fiosL) this.fio(a, b, f, .03);
    { const t = RANCHES.find(q => q.kind === 'usina'), p = this.raiz; if (t && W.porticos) W.porticos.forEach((q, i) => this.fio(q, T(p, i - 1), 1, .03)); }
    for (const s of D.values()) W.finish(s, s.cx, s.cz, 130); this.malha();
  }
  fio(a, b, f, r) { this.L.push([a, b, f, r]); }
  // cada fio é uma fita que olha para a câmera, com no mínimo um pixel de largura; longe, vai ficando transparente em vez de piscar
  malha() {
    const G = new Map(), Q = 800; for (const l of this.L) { const k = Math.floor((l[0][0] + l[1][0]) / 2 / Q) + ',' + Math.floor((l[0][2] + l[1][2]) / 2 / Q); G.has(k) ? G.get(k).push(l) : G.set(k, [l]); }
    const mat = this.mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: true, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), alt: { value: 720 } },
      vertexShader: '#include <fog_pars_vertex>\nattribute vec4 dir; uniform float alt; varying float vA, vL; void main(){ vec4 mvPosition=modelViewMatrix*vec4(position,1.); vec3 T=(modelViewMatrix*vec4(dir.xyz,0.)).xyz; float r=abs(dir.w), d=max(.1,-mvPosition.z), m=1.15*d/(projectionMatrix[1][1]*alt*.5), w=max(r,m); vL=sign(dir.w); vA=max(pow(min(1.,r/m),.62),.13)*(1.-smoothstep(700.,1150.,d)); mvPosition.xyz+=normalize(cross(T,mvPosition.xyz)+1e-5)*w*vL; gl_Position=projectionMatrix*mvPosition;\n#include <fog_vertex>\n}',
      fragmentShader: '#include <common>\n#include <fog_pars_fragment>\nvarying float vA, vL; void main(){ gl_FragColor=vec4(vec3(.022,.017,.015)*(1.6-abs(vL)*.6),vA*smoothstep(1.,.55,abs(vL)));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n#include <fog_fragment>\n}' });
    const v4 = new THREE.Vector4(); this.G = []; for (const L of G.values()) { const P = [], D = [], I = []; for (const [a, b, f, r] of L) { const n = Math.max(6, Math.min(12, Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / 4))), o = P.length / 3; for (let i = 0; i <= n; i++) { const t = i / n, dy = b[1] - a[1] - f * 4 * (1 - 2 * t); for (const s of [-1, 1]) { P.push(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - f * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t); D.push(b[0] - a[0], dy, b[2] - a[2], s * r); } if (i) { const q = o + i * 2; I.push(q - 2, q - 1, q, q, q - 1, q + 1); } } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('dir', new THREE.Float32BufferAttribute(D, 4)); g.setIndex(I); g.computeBoundingSphere(); const m = new THREE.Mesh(g, mat); m.matrixAutoUpdate = false; m.onBeforeRender = R => { mat.uniforms.alt.value = R.getCurrentViewport(v4).w; }; this.W.group.add(m); this.G.push({ m, c: g.boundingSphere.center, r: g.boundingSphere.radius }); }
  }
  update(p) { for (const g of this.G) g.m.visible = Math.hypot(p.x - g.c.x, p.z - g.c.z) - g.r < 1150; }
}
