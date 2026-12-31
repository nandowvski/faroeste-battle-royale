// Maquete da região: miniatura low poly do mapa inteiro, usada na abertura da partida.
// Terreno, rochas, rio, estradas e cidades saem dos mesmos dados do mundo, só que com relevo e casas aumentados.
import { THREE, lin } from './geo.js';
import { TOWNS, RANCHES, LAKES, ROADS, RIVER, HALF, riverDist, roadDist } from './world.js';
import { rng, clamp, lerp, smooth, noise, fbm, TAU } from './util.js';
const LX = 1.28, X0 = -6000, X1 = 6000, Z0 = -4800, Z1 = 3600, S = 60, NX = (X1 - X0) / S, NZ = (Z1 - Z0) / S, ALT = 1.7;
const AREIA = [0xf3d49a, 0xeec283, 0xe6ae68, 0xdd9a58, 0xd4834c].map(lin), ROCHA = [0xc87a50, 0xb5653f, 0xa05335].map(lin), VERDE = [0x9fa050, 0x7f9142].map(lin);
class Malha { // triângulos soltos: cada face tem uma cor chapada
  constructor() { this.p = []; this.c = []; }
  tri(a, b, c, k, s = 1) { this.p.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]); for (let i = 0; i < 3; i++) this.c.push(k[0] * s, k[1] * s, k[2] * s); }
  quad(a, b, c, d, k, s) { this.tri(a, b, c, k, s); this.tri(a, c, d, k, s); }
  mesh(mat, sombra = true) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.computeVertexNormals(); const m = new THREE.Mesh(g, mat); m.castShadow = sombra; m.receiveShadow = true; m.frustumCulled = false; m.matrixAutoUpdate = false; return m; }
}
const mistura = (P, t) => { t = clamp(t, 0, .9999) * (P.length - 1); const i = t | 0, f = t - i; return [0, 1, 2].map(n => lerp(P[i][n], P[i + 1][n], f)); };
export class Maquete {
  constructor(W, foto = false) {
    this.W = W; this.n = 0; const s = this.S = new THREE.Scene(), r = this.r = rng(4711); s.background = new THREE.Color(0x3a1c10); s.fog = new THREE.Fog(0x4a2413, 7600, 11800);
    s.scale.x = LX; const mat = new THREE.MeshLambertMaterial({ vertexColors: true }), cola = new THREE.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -40 }), agua = new THREE.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -7, polygonOffsetUnits: -70, emissive: 0x0c2a34 });
    s.add(this.terreno().mesh(mat)); const e = new Malha(), a = new Malha(), o = new Malha();
    for (const l of ROADS) { this.fita(e, l, 27, lin(0xb98452), 6); this.fita(e, l, 19, lin(0xdcb588), 7); } for (const l of RIVER) { this.fita(e, l, 62, VERDE[0], 5, 1); this.fita(e, l, 44, VERDE[1], 6, 1); this.fita(a, l, 25, lin(0x3f93a6), 8, 1); }
    for (const l of LAKES) { const R = l.r * 1.9; for (let i = 0; i < 14; i++) { const p = q => { const A = q / 14 * TAU, x = l.x + Math.cos(A) * R, z = l.z + Math.sin(A) * R; return [x, this.y(x, z) + 5, z]; }; a.tri([l.x, this.y(l.x, l.z) + 6, l.z], p(i + 1), p(i), lin(0x3f93a6), .95 + r() * .1); } }
    this.rochas(o); this.verde(o); this.lugares(o); s.add(e.mesh(cola, false), a.mesh(agua, false), o.mesh(mat));
    const sol = this.sol = new THREE.DirectionalLight(0xffd9a4, 3.1), c = sol.shadow.camera; sol.position.set(-3900, 3300, 1900); sol.castShadow = true; Object.assign(c, { left: -5600, right: 5600, top: 3600, bottom: -3600, near: 100, far: 12000 }); sol.shadow.mapSize.set(4096, 4096); sol.shadow.bias = -.0006; sol.shadow.normalBias = 4; sol.shadow.autoUpdate = false; sol.shadow.needsUpdate = true; s.add(sol, new THREE.HemisphereLight(0xffe6c4, 0xa85c34, 1.35));
    if (foto) { s.scale.x = 1; s.fog = null; s.children.at(-1).intensity = 2.3; sol.position.set(-3600, 4600, 3000); }
    this.cam = new THREE.PerspectiveCamera(32, 1.78, 40, 14000); this.v = new THREE.Vector3();
  }
  bruto(x, z) { // altura do mundo dentro do mapa; fora dele, serras cada vez mais altas
    const u = clamp(x, -HALF + 12, HALF - 12), w = clamp(z, -HALF + 12, HALF - 12), d = Math.hypot(x - u, z - w), h = this.W.height(u, w), dentro = smooth(1800, 1990, Math.max(Math.abs(u), Math.abs(w))); let y = (h - dentro * 55) * ALT;
    if (d > 0) { const q = fbm(x / 520 + 7, z / 520 + 3, 4); y += smooth(0, 700, d) * (q - .34) * 620 + smooth(1200, 3200, d) * 160; } const rv = d ? 99 : riverDist(x, z); return y + (rv > 40 ? (noise(x * .7 + 5, z * .7) - .5) * 26 * smooth(40, 150, Math.min(rv, d ? 200 : roadDist(x, z) * 2)) : 0);
  }
  terreno() {
    const m = new Malha(), H = this.H = new Float32Array((NX + 1) * (NZ + 1)), V = (i, j) => [X0 + i * S, H[j * (NX + 1) + i], Z0 + j * S]; for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) H[j * (NX + 1) + i] = this.bruto(X0 + i * S, Z0 + j * S);
    const cor = (a, b, c) => { const x = (a[0] + b[0] + c[0]) / 3, z = (a[2] + b[2] + c[2]) / 3, dy = Math.max(a[1], b[1], c[1]) - Math.min(a[1], b[1], c[1]), fora = smooth(HALF - 40, HALF + 900, Math.max(Math.abs(x), Math.abs(z))), t = clamp((fbm(x / 900 + 11, z / 900 + 5, 3) - .3) * 1.7 + (this.r() - .5) * .2 + fora * .4, 0, 1); let k = mistura(AREIA, t); const p = smooth(30, 62, dy) * .9; if (p > 0) { const q = ROCHA[this.r() * 3 | 0]; k = k.map((v, n) => lerp(v, q[n], p)); } const l = (.95 + this.r() * .1) * lerp(1, .62, fora); return [k, l]; };
    for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) { const a = V(i, j), b = V(i + 1, j), c = V(i + 1, j + 1), d = V(i, j + 1); for (const T of (i + j) & 1 ? [[a, d, b], [b, d, c]] : [[a, d, c], [a, c, b]]) m.tri(...T, ...cor(...T)); } return m;
  }
  y(x, z) { // altura exata da face do terreno
    const u = clamp((x - X0) / S, 0, NX - .001), v = clamp((z - Z0) / S, 0, NZ - .001), i = u | 0, j = v | 0, p = u - i, q = v - j, n = NX + 1, H = this.H, a = H[j * n + i], b = H[j * n + i + 1], c = H[(j + 1) * n + i + 1], d = H[(j + 1) * n + i]; return (i + j) & 1 ? (p + q < 1 ? a + (b - a) * p + (d - a) * q : c + (d - c) * (1 - p) + (b - c) * (1 - q)) : p > q ? a + (b - a) * p + (c - b) * q : a + (c - d) * p + (d - a) * q;
  }
  fita(m, l, larg, cor, alto, agua = 0) { // faixa colada no terreno, com curvas suaves
    const V = l.map(p => new THREE.Vector3(p.x, 0, p.z)), sai = (a, b) => a.clone().sub(b).setLength(1300).add(a); if (agua) { if (Math.abs(V[0].z) > 1400) V.unshift(sai(V[0], V[1])); if (Math.abs(V.at(-1).z) > 1400) V.push(sai(V.at(-1), V.at(-2))); }
    const cv = new THREE.CatmullRomCurve3(V, false, 'centripetal'), n = Math.ceil(cv.getLength() / 16), P = []; 
    const N = n; for (let i = 0; i <= N; i++) { const p = cv.getPoint(i / N), t = cv.getTangent(i / N), w = larg * (.88 + noise(p.x / 60, p.z / 60) * .3); P.push([-1, -.5, 0, .5, 1].map(k => { const x = p.x + t.z * w * k, z = p.z - t.x * w * k; return [x, this.y(x, z) + alto, z]; })); } for (let i = 0; i < N; i++) for (let k = 0; k < 4; k++) m.quad(P[i][k + 1], P[i][k], P[i + 1][k], P[i + 1][k + 1], cor, .95 + this.r() * .08);
  }
  rocha(m, x, z, R, h, n = 9) { // coluna facetada em camadas tortas
    const r = this.r, y = this.y(x, z) - 14, off = Array.from({ length: n }, () => .74 + r() * .5), gx = (r() - .5) * R * .3, gz = (r() - .5) * R * .3, C = [[1.28, 0], [1.02, .24], [.96, .5], [.8, .56], [.76, .84], [.56, 1]], P = C.map(([k, u], q) => off.map((o, i) => { const a = (i + (q & 1) * .3) / n * TAU, d = R * k * o * (.92 + r() * .16); return [x + Math.cos(a) * d + gx * u, y + h * u * (.93 + r() * .14), z + Math.sin(a) * d + gz * u]; }));
    for (let q = 0; q < P.length - 1; q++) for (let i = 0; i < n; i++) { const t = (i + 1) % n, k = ROCHA[(q * 2 + r() * 2 | 0) % 3], l = .88 + r() * .34; m.tri(P[q][i], P[q + 1][i], P[q + 1][t], k, l); m.tri(P[q][i], P[q + 1][t], P[q][t], k, l * .95); } const c = [x + gx, y + h * 1.03, z + gz], T = P.at(-1); for (let i = 0; i < n; i++) m.tri(c, T[(i + 1) % n], T[i], AREIA[4], .95 + r() * .15);
  }
  rochas(m) {
    const r = this.r, perto = (x, z, d) => TOWNS.some(t => Math.hypot(x - t.x, z - t.z) < 210 + d) || RANCHES.some(t => Math.hypot(x - t.x, z - t.z) < 100 + d) || roadDist(x, z) < 30 + d || riverDist(x, z) < 50 + d;
    for (const q of this.W.mesaList) if (q.in) { this.rocha(m, q.x, q.z, q.R * 1.25, q.h * 2.1, 10); for (let i = 0; i < (q.R > 34 ? 5 : 2); i++) { const a = r() * TAU, d = q.R * (1.35 + r() * .7), k = .3 + r() * .4, x = q.x + Math.cos(a) * d, z = q.z + Math.sin(a) * d; if (!perto(x, z, q.R * k * .6)) this.rocha(m, x, z, q.R * k, q.h * (.5 + r() * 1.1), 7); } }
    for (let i = 0; i < 150; i++) { const a = r() * TAU, d = 2150 + r() ** 1.4 * 2300, x = Math.cos(a) * d * 1.25, z = Math.sin(a) * d; if (Math.max(Math.abs(x), Math.abs(z)) < 2130) continue; const R = 70 + r() * 170; this.rocha(m, x, z, R, 160 + r() * 330, 9); for (let k = 0; k < 2; k++) this.rocha(m, x + (r() - .5) * R * 3, z + (r() - .5) * R * 3, R * (.3 + r() * .35), 70 + r() * 180, 7); }
    for (let i = 0; i < 420; i++) { const x = r.range(-1950, 1950), z = r.range(-1950, 1950); if (!perto(x, z, 6)) this.rocha(m, x, z, 7 + r() * 14, 10 + r() * 24, 5); }
  }
  copa(m, x, z, R, cor) { const r = this.r, y = this.y(x, z), n = 6, a0 = r() * 3, P = [[.7, .15], [1, .55], [.62, 1.15]].map(([k, u]) => Array.from({ length: n }, (_, i) => { const a = a0 + i / n * TAU, d = R * k * (.8 + r() * .4); return [x + Math.cos(a) * d, y + R * u, z + Math.sin(a) * d]; })), T = [x, y + R * 1.5, z]; for (let i = 0; i < n; i++) { const t = (i + 1) % n; for (let q = 0; q < 2; q++) m.quad(P[q][i], P[q + 1][i], P[q + 1][t], P[q][t], cor, .75 + q * .2 + r() * .2); m.tri(T, P[2][t], P[2][i], cor, 1.15 + r() * .15); } }
  caixa(m, x, y, z, a, sx, sy, sz, cor, l = 1) { const c = Math.cos(a), s = Math.sin(a), p = (u, v, w) => [x + u * sx / 2 * c + w * sz / 2 * s, y + v * sy, z - u * sx / 2 * s + w * sz / 2 * c]; for (const [i, j, k, q, f] of [[[-1, 0, 1], [1, 0, 1], [1, 1, 1], [-1, 1, 1], 1], [[1, 0, -1], [-1, 0, -1], [-1, 1, -1], [1, 1, -1], .92], [[1, 0, 1], [1, 0, -1], [1, 1, -1], [1, 1, 1], .96], [[-1, 0, -1], [-1, 0, 1], [-1, 1, 1], [-1, 1, -1], .96], [[-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1], 1.05]]) m.quad(p(...i), p(...j), p(...k), p(...q), cor, l * f); }
  casa(m, x, z, a, w, d, h, parede, telha, torre) {
    w *= 1.35; d *= 1.3; h *= 1.35; const y = this.y(x, z) - 5, c = Math.cos(a), s = Math.sin(a), p = (u, v, t) => [x + u * c + t * s, y + v, z - u * s + t * c], b = w * .58, e = d * .58, t0 = h, t1 = h + w * .46; this.caixa(m, x, y, z, a, w, h, d, parede); for (const g of [-1, 1]) { const E = [p(-w / 2, h, g * d / 2), p(w / 2, h, g * d / 2), p(0, t1 - 2, g * d / 2)]; m.tri(...(g > 0 ? E : [E[1], E[0], E[2]]), parede, .95); }
    m.quad(p(-b, t0 - 3, e), p(0, t1, e), p(0, t1, -e), p(-b, t0 - 3, -e), telha, .92); m.quad(p(0, t1, e), p(b, t0 - 3, e), p(b, t0 - 3, -e), p(0, t1, -e), telha, 1.08);
    const v = p(0, 0, d * .66); this.caixa(m, v[0], y, v[2], a, w * .94, 5, d * .3, lin(0x8a5a34)); this.caixa(m, v[0], y + h * .62, v[2], a, w, 3, d * .34, telha, .85); const q = p(0, 0, d / 2 + .8); this.caixa(m, q[0], y, q[2], a, w * .2, h * .5, 1.6, lin(0x3a2012)); for (const g of [-.32, .32]) { const f = p(w * g, 0, d / 2 + .8); this.caixa(m, f[0], y + h * .28, f[2], a, w * .13, h * .24, 1.6, lin(0xffc55e), 1.2); }
    if (torre) { const f = p(0, 0, d * .34); this.caixa(m, f[0], y, f[2], a, w * .36, h * 2.1, w * .36, parede, 1.05); const R = w * .27, Y = y + h * 2.1, B = [[-R, R], [R, R], [R, -R], [-R, -R]].map(([u, k]) => { const g = p(u, 0, d * .34 + k); return [g[0], Y, g[2]]; }), T = [f[0], Y + h * 1.1, f[2]]; for (let i = 0; i < 4; i++) m.tri(B[i], B[(i + 1) % 4], T, telha, 1); this.caixa(m, f[0], Y + h * 1.05, f[2], a, 2.4, 15, 2.4, lin(0xf2e6c8)); this.caixa(m, f[0], Y + h * 1.05 + 8, f[2], a, 9, 2.4, 2.4, lin(0xf2e6c8)); }
  }
  lugares(m) {
    const r = this.r, PA = [0xc98a54, 0xb47644, 0xd49c62, 0xa56a40, 0xdcb07a].map(lin), TE = [0x8a5236, 0x9c5a38, 0x74432e, 0xa86c44].map(lin), branca = lin(0xeadfc6), verm = lin(0xb85a40);
    for (const t of TOWNS) { // rua principal com as casas dos dois lados, viradas uma para a outra
      const a = t.k ? Math.PI / 2 : 0, c = Math.cos(a), s = Math.sin(a), em = (u, v) => [t.x + u * c + v * s, t.z - u * s + v * c]; for (const [L, lado] of [[t.a, -1], [t.b, 1]]) { const K = 62, W_ = (L.length - 1) * K; L.forEach((k, i) => { const [x, z] = em(i * K - W_ / 2, lado * 56), ig = k === 'igreja', cel = k === 'estabulo'; this.casa(m, x, z, a + (lado < 0 ? 0 : Math.PI), ig ? 27 : 32 + r() * 8, ig ? 46 : 32 + r() * 8, 18 + r() * 8 + (k === 'saloon' ? 7 : 0), ig ? branca : cel ? verm : r.pick(PA), r.pick(TE), ig); }); }
      for (let i = 0; i < 9; i++) { const [x, z] = em((r() - .5) * 250, (r() < .5 ? -1 : 1) * (122 + r() * 40)); this.casa(m, x, z, a + (r() * 4 | 0) * Math.PI / 2, 22 + r() * 8, 20 + r() * 8, 12 + r() * 5, r.pick(PA), r.pick(TE)); }
      { const [x, z] = em(168, -84), y = this.y(x, z); for (const [u, v] of [[-7, -7], [7, -7], [7, 7], [-7, 7]]) this.caixa(m, x + u, y - 4, z + v, 0, 3, 34, 3, PA[3]); this.caixa(m, x, y + 28, z, .4, 24, 20, 24, PA[0]); this.caixa(m, x, y + 48, z, .4, 28, 4, 28, TE[2]); }
      for (let i = 0; i < 26; i++) { const [x, z] = em((i - 13) * 14, (i % 2 ? -1 : 1) * 196); this.caixa(m, x, this.y(x, z) - 3, z, a, 13, 7, 1.6, PA[1], .8); }
    }
    for (const t of RANCHES) { const a = (t.k || 0) * Math.PI / 2; if (t.kind === 'igreja') this.casa(m, t.x, t.z, 0, 34, 58, 26, branca, TE[0], true); else if (t.kind === 'saloon') this.casa(m, t.x, t.z, 0, 52, 44, 32, PA[2], TE[1]); else { this.casa(m, t.x, t.z, a, 36, 34, 18, t.kind === 'estande' ? PA[4] : r.pick(PA), r.pick(TE)); this.casa(m, t.x + 54, t.z + 22, a, 26, 34, 18, verm, TE[2]); } for (let i = 0; i < 14; i++) { const A = i / 14 * TAU, x = t.x + Math.cos(A) * 82, z = t.z + Math.sin(A) * 70; this.caixa(m, x, this.y(x, z) - 3, z, -A + Math.PI / 2, 30, 7, 1.6, PA[1], .8); } }
  }
  verde(m) {
    const r = this.r, livre = (x, z) => !TOWNS.some(t => Math.hypot(x - t.x, z - t.z) < 190) && !RANCHES.some(t => Math.hypot(x - t.x, z - t.z) < 95) && roadDist(x, z) > 30 && !this.W.mesaList.some(q => q.in && Math.hypot(x - q.x, z - q.z) < q.R * 1.7), V = [0x5f8a34, 0x79a03e, 0x4a7430, 0x93a848].map(lin);
    for (let i = 0; i < 2600; i++) { const l = r.pick(RIVER), k = 1 + (r() * (l.length - 1) | 0), t = r(), g = 44 + r() ** 2 * 120, a = r() * TAU, x = lerp(l[k - 1].x, l[k].x, t) + Math.cos(a) * g, z = lerp(l[k - 1].z, l[k].z, t) + Math.sin(a) * g; if (riverDist(x, z) > 44 && noise(x / 210 + 3, z / 210) > .42 && livre(x, z)) this.copa(m, x, z, 9 + r() * 13, r.pick(V)); }
    for (let i = 0; i < 900; i++) { const x = r.range(-1950, 1950), z = r.range(-1950, 1950); if (!livre(x, z) || riverDist(x, z) < 70) continue; if (i % 2) this.copa(m, x, z, 5 + r() * 6, lin(0x9a8a44)); else { const y = this.y(x, z) - 3, h = 26 + r() * 20, c = lin(0x4f7a3a), a = r() * TAU, u = Math.cos(a) * 9, w = -Math.sin(a) * 9; this.caixa(m, x, y, z, a, 6, h, 6, c); for (const g of [-1, 1]) { const o = h * (.35 + r() * .2); this.caixa(m, x + u * g * .7, y + o, z + w * g * .7, a, 11, 4.500, 4.500, c, .95); this.caixa(m, x + u * g * 1.25, y + o, z + w * g * 1.25, a, 4.500, h * .36, 4.500, c, 1.05); } } }
  }
  // fotografia da maquete, de cima e um pouco inclinada, para o mapa de papel. Cada ponto sobe junto com o chão que tem embaixo,
  // assim o chão bate com as coordenadas do mapa e só as casas, árvores e rochas aparecem em pé
  retratar(R, n, lado) {
    const th = .5, cs = Math.cos(th), sn = Math.sin(th), tg = Math.tan(th), L = HALF, o = new THREE.OrthographicCamera(-L, L, L * cs, -L * cs, 10, 16000), c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = n * lado;
    this.S.traverse(m => { const p = m.geometry?.attributes.position; if (!p) return; for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + this.y(p.getX(i), p.getZ(i)) * tg); });
    o.position.set(0, 7000 * cs, 7000 * sn); o.lookAt(0, 0, 0); o.updateMatrixWorld(); R.setPixelRatio(1); R.setSize(lado, lado, false);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { o.setViewOffset(n * lado, n * lado, i * lado, j * lado, lado, lado); R.clear(); R.render(this.S, o); x.drawImage(R.domElement, i * lado, j * lado, lado, lado); }
    return c;
  }
  // u: 0 = mapa inteiro, 1 = chegando ao lugar onde a pessoa nasce
  mover(u, t, eu, aspecto) {
    const c = this.cam, k = u * u * (3 - 2 * u), largo = Math.max(1, 1.78 / aspecto), D = lerp(6350 * largo, 620, 1 - (1 - k) ** 1.6 * 1), q = lerp(1.06, .62, k), giro = Math.sin(t * .15) * .015 + k * .32, x = lerp(0, eu.x * LX, Math.min(1, k * 1.25)), z = lerp(120, eu.z, Math.min(1, k * 1.25)), y = lerp(0, this.y(eu.x, eu.z), k); c.aspect = aspecto; c.updateProjectionMatrix(); c.position.set(x + Math.sin(giro) * Math.cos(q) * D, y + Math.sin(q) * D, z + Math.cos(giro) * Math.cos(q) * D); { const a = this.y(clamp(c.position.x / LX, X0, X1), clamp(c.position.z, Z0, Z1)) + 120; if (c.position.y < a) c.position.y = a; } c.lookAt(x, y, z); c.updateMatrixWorld();
  }
  tela(x, z, alto, w, h) { const v = this.v.set(x * LX, this.y(x, z) + alto, z), d = v.distanceTo(this.cam.position); v.project(this.cam); return { x: (v.x + 1) / 2 * w, y: (1 - v.y) / 2 * h, d, ok: v.z < 1 }; }
  soltar() { this.S.traverse(o => { o.geometry?.dispose(); o.material?.dispose?.(); }); this.sol.shadow.map?.dispose(); this.sol.shadow.dispose?.(); }
}
