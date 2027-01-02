// Mundo: terreno, cidades, deserto, colisão e raios.
import { CLARAO } from './gi.js';
import { G, MAT, TMAT, SPLAT, LAMPS, DET, SOL, SOLC, TEMPO, K, nevoa, detail, THREE, lin } from './geo.js';
import { rng, noise, fbm, smooth, lerp, clamp } from './util.js';
import { Site, SIGNS } from './buildings.js';
import { Relva } from './relva.js'; import { Arvores } from './arvores.js';
import { Rede } from './luz.js';
import './lugares.js'; import { malhaArte } from './cabare.js';

export const SIZE = 3200, HALF = SIZE / 2, N = 400, CELL = SIZE / N, ARENA = { x: 0, z: 5000 };
// Posições tiradas da imagem do mapa (pixels da imagem -> metros).
const M = (px, py) => ({ x: Math.round((px - 675) / 615 * .91 * HALF), z: Math.round((py - 380) / 360 * .91 * HALF) });
export const TOWNS = [
  { name: 'Povoado Santa Clara', ...M(745, 360), k: 0, a: ['xerife', 'saloon', 'armazem', 'house', 'banco'], b: ['hospital', 'house', 'barbearia', 'igreja'] },
  { name: 'Terra Seca', ...M(440, 165), k: 0, a: ['house', 'saloon', 'armazem', 'house'], b: ['xerife', 'house', 'estabulo'] },
  { name: 'Vila Aurora', ...M(1015, 190), k: 0, a: ['banco', 'saloon', 'correio', 'house'], b: ['hospital', 'house', 'ferreiro', 'house'] },
  { name: 'Rancho Morto', ...M(365, 375), k: 1, a: ['estabulo', 'saloon', 'house'], b: ['house', 'armazem', 'house'] },
  { name: 'Vale Perdido', ...M(345, 570), k: 0, a: ['house', 'saloon', 'ferreiro', 'house'], b: ['igreja', 'armazem', 'house'] },
  { name: 'Porto Seco', ...M(1010, 570), k: 1, a: ['armazem', 'saloon', 'house'], b: ['correio', 'house', 'xerife', 'house'] },
];
export const RANCHES = [
  { ...M(552, 210), name: 'Igreja', kind: 'igreja', k: 0 }, { ...M(826, 247), name: 'Saloon', kind: 'saloon', k: 0 }, { ...M(676, 603), name: 'Estande de Tiro', kind: 'estande', k: 0 },
  ...[[195, 325], [575, 445], [915, 425], [715, 555], [842, 70], [920, 115], [470, 300], [1180, 330], [560, 640], [1120, 420]].map(([x, y], i) => ({ ...M(x, y), k: i % 4, name: 'Rancho', kind: 'rancho' })),
  { x: 740, z: -240, name: 'Igreja Abandonada', kind: 'igrejona', k: 0, r: 66 }, { x: -180, z: -1120, name: 'Usina de Luz', kind: 'usina', k: 0, r: 62 },
  ...[[-1060, 360], [-900, -540], [-1100, 1100], [1100, 1100], [1100, -1080], [-300, 660]].map(([x, z], i) => ({ x, z, k: i % 4, name: 'Poço', kind: 'poco', r: 32 }))];
export const LAKES = [[-1000, -920, 30], [1104, 240, 32], [-208, 1248, 28]].map(([x, z, r]) => ({ x, z, r }));
const line = a => a.map(p => M(p[0], p[1]));
export const ROADS = [
  [[440, 165], [500, 185], [552, 222], [610, 280], [655, 318], [700, 345], [745, 360]],
  [[745, 360], [775, 310], [815, 268], [870, 240], [940, 215], [1015, 190]],
  [[745, 360], [680, 372], [605, 400], [530, 420], [470, 450], [425, 485], [390, 540], [345, 570]],
  [[425, 485], [390, 455], [380, 420], [365, 375]],
  [[745, 360], [690, 425], [685, 480], [692, 540], [695, 603], [750, 655], [800, 700], [830, 740]],
  [[745, 360], [790, 410], [850, 450], [930, 465], [980, 510], [1010, 570]]].map(line);
export const RIVER = [line([[786, -22], [798, 95], [806, 150], [800, 195], [770, 218], [715, 235], [705, 278], [650, 320], [606, 360], [612, 410], [690, 462], [745, 510], [760, 545], [820, 590], [826, 660], [872, 745], [900, 800]]), line([[662, -22], [690, 100], [712, 145], [765, 172], [800, 195]])];
// Montanhas vermelhas da imagem: [px, py, raio, altura]
const PEAKS = [[380, 75, 60, 120], [452, 62, 50, 80], [345, 110, 48, 70], [300, 140, 70, 130], [340, 185, 60, 80], [250, 190, 62, 90], [265, 290, 62, 120], [235, 330, 60, 90], [225, 400, 56, 110], [195, 440, 55, 90], [150, 490, 62, 90], [250, 440, 40, 60], [965, 60, 62, 110], [1015, 82, 58, 90], [1065, 100, 54, 95], [1105, 130, 52, 80], [1160, 165, 50, 70], [1120, 225, 30, 45], [910, 65, 40, 55], [1030, 487, 42, 85], [1065, 500, 40, 80], [1098, 522, 32, 70], [822, 500, 34, 60], [850, 494, 30, 55], [872, 535, 36, 70], [985, 645, 38, 95], [1040, 640, 40, 90], [938, 638, 30, 55], [515, 530, 42, 60], [560, 590, 46, 70], [600, 580, 40, 75], [585, 625, 36, 60], [455, 672, 34, 40], [495, 655, 34, 45], [600, 692, 46, 65], [1040, 290, 26, 40], [610, 95, 24, 35], [935, 285, 22, 40], [1190, 440, 40, 70], [1230, 230, 50, 90], [440, 610, 26, 45], [720, 690, 24, 60]];
const LEN = { cabare: 17, saloon: 15, igreja: 20, hospital: 13, estande: 13, estabulo: 13 };

const raw = (x, z) => {
  const r = Math.max(Math.abs(x), Math.abs(z));
  let h = (fbm(x / 430 + 40, z / 430 + 40, 4) - .5) * 95 + (fbm(x / 95 + 9, z / 95 + 3, 3) - .5) * 12;
  const rv = riverDist(x, z); if (rv < 190) h = lerp(bedRaw(x, z) + 2.4, h, smooth(24, 190, rv));
  const m = smooth(34, 90, rv) * smooth(.6, .72, fbm(x / 260 + 80, z / 260 + 11, 3)); h += m * 20; // platôs
  return h + smooth(HALF - 160, HALF, r) * 60;
};
function segDist(x, z, a, b) { const dx = b.x - a.x, dz = b.z - a.z, t = clamp(((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz), 0, 1); return Math.hypot(x - a.x - dx * t, z - a.z - dz * t); }
const poly = (list, x, z) => { let d = 1e9; for (const l of list) for (let i = 1; i < l.length; i++) d = Math.min(d, segDist(x, z, l[i - 1], l[i])); return d; };
export const roadDist = (x, z) => poly(ROADS, x + (noise(x / 90, z / 90) - .5) * 26, z + (noise(x / 90 + 50, z / 90) - .5) * 26);
export const riverDist = (x, z) => poly(RIVER, x + (noise(x / 80 + 9, z / 80) - .5) * 44, z + (noise(x / 80 + 50, z / 80 + 7) - .5) * 44);
const bedRaw = (x, z) => (fbm(x / 700 + 40, z / 700 + 40, 2) - .5) * 60 - 1; // altura suave por onde o rio corre

export class World {
  constructor(scene) {
    this.scene = scene; this.group = new THREE.Group(); scene.add(this.group); this.cells = new Map(); this.stamp = 0; this.loot = []; this.builds = []; this.sites = []; this.water = []; this.view = 1300;
    for (const t of TOWNS) t.y = raw(t.x, t.z); for (const t of RANCHES) t.y = raw(t.x, t.z);
    for (const l of LAKES) { l.y = raw(l.x, l.z); l.level = l.y - .8; }
    this.H = new Float32Array((N + 1) * (N + 1)); this.rd2 = new Float32Array((N + 1) * (N + 1));
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const x = i * CELL - HALF, z = j * CELL - HALF; this.rd2[j * (N + 1) + i] = riverDist(x, z); this.H[j * (N + 1) + i] = this.shape(x, z); }
  }
  shape(x, z) {
    let h = raw(x, z);
    for (const t of TOWNS) { const d = Math.hypot(x - t.x, z - t.z); if (d < 230) h = lerp(t.y, h, smooth(105, 230, d)); }
    for (const t of RANCHES) { const d = Math.hypot(x - t.x, z - t.z); const R = t.r || 42; if (d < R * 2.26) h = lerp(t.y, h, smooth(R * .9, R * 2.26, d)); }
    for (const l of LAKES) { const d = Math.hypot(x - l.x, z - l.z); if (d < l.r * 2.4) { h = lerp(l.y, h, smooth(l.r * 1.1, l.r * 2.4, d)); h -= 1.3 * (1 - smooth(l.r * .55, l.r * 1.05, d)); } }
    const rv = riverDist(x, z); if (rv < 60) { const w = bedRaw(x, z); h = Math.max(h, lerp(w + .6, h, smooth(26, 60, rv))); if (rv < 24) h = lerp(w - lerp(.25, .5, smooth(8, 22, roadDist(x, z))), h, smooth(9, 24, rv)); }
    return h;
  }
  height(x, z) {
    if (x <= -HALF || z <= -HALF || x >= HALF || z >= HALF) return z > 3000 ? 0 : 50;
    const fx = (x + HALF) / CELL, fz = (z + HALF) / CELL, i = fx | 0, j = fz | 0, u = fx - i, v = fz - j, H = this.H, o = j * (N + 1) + i;
    const a = H[o], b = H[o + 1], c = H[o + N + 1], d = H[o + N + 2];
    return u + v < 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
  }
  waterAt(x, z) { for (const l of LAKES) if (Math.hypot(x - l.x, z - l.z) < l.r * 1.15) return l.level; if (z < 3000 && riverDist(x, z) < 17) return bedRaw(x, z); return -1e9; }
  // água que se vê no ponto: rio e lago onde o chão já está coberto, ou o cocho e o poço ao lado
  agua(x, z) { for (const w of this.water) if (Math.hypot(x - w[0], z - w[1]) < 1.15) return this.height(w[0], w[1]) + (w[2] || .83); const a = this.waterAt(x, z); return a > this.height(x, z) + .02 ? a : null; }
  // ponto de água mais perto, para o cavalo ir até lá beber
  margem(h, max = 9) {
    let m = null, md = 1e9; for (const w of this.water) { const d = Math.hypot(h.x - w[0], h.z - w[1]); if (d < 6 && d < md) { md = d; m = [w[0], w[1], 1]; } } if (m) return m;
    for (let r = 0; r <= max; r += .5) for (let k = 0; k < 20; k++) { const a = h.yaw + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * .314, x = h.x - Math.sin(a) * (1.5 + r), z = h.z - Math.cos(a) * (1.5 + r), w = this.waterAt(x, z); if (w > this.height(x, z) + .13 && !this.blocked(x, z)) return [x, z]; } return null;
  }
  nearWater(p, d = 2.4) { const m = d > 3 ? 5 : 0; for (const l of LAKES) if (Math.hypot(p.x - l.x, p.z - l.z) < l.r * 1.08 + m) return true; if (p.z < 3000 && riverDist(p.x, p.z) < 17 + m) return true; for (const w of this.water) if (Math.hypot(p.x - w[0], p.z - w[1]) < d) return true; return false; }

  // ---------- montagem ----------
  *generate(quality) {
    yield ['Assentando a poeira', .05]; detail(quality === 'medio' || quality === 'baixo' ? 256 : 512, quality === 'medio' || quality === 'baixo' ? 2 : 8); yield ['Assentando a poeira', .08]; this.buildTerrain();
    for (let i = 0; i < TOWNS.length; i++) { yield ['Erguendo ' + TOWNS[i].name, .15 + i * .09]; this.town(TOWNS[i], i); }
    yield ['Levantando os ranchos', .7]; for (let i = 0; i < RANCHES.length; i++) this.ranch(RANCHES[i], i);
    this.arena(); this.rim(); this.splat(); yield ['Esticando os fios de luz', .75]; this.rede = new Rede(this); this.rede.montar();
    yield ['Esculpindo as montanhas', .78]; this.mesas();
    yield ['Plantando cactos', .86]; this.props(); this.lakes(); this.sky(); this.cochos(this.pocasL || []); this.relva = new Relva(this);
    yield ['Desenhando o mapa', .94]; this.mapImage();
  }
  buildTerrain() {
    const per = 25, C = N / per, H = this.H, at = (i, j) => H[clamp(j, 0, N) * (N + 1) + clamp(i, 0, N)]; this.chunks = [];
    const S1 = lin(0xd9a262), S2 = lin(0xc98f52), RD = lin(0xe0b67c), R1 = lin(0xc06240), R2 = lin(0xa84e36), GR = lin(0xcfa04c), BED = lin(0xa98a5e), GN = lin(0x93a052);
    // cor por vértice: areia clara e escura, capim dourado, terra vermelha perto das mesas, verde só no rio
    const V = N + 1, CV = new Uint16Array(V * V * 4), NV = new Int8Array(V * V * 4), S3 = lin(0xb57440);
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
      const o = (j * V + i) * 4, x = i * CELL - HALF, z = j * CELL - HALF, y = H[j * V + i], nx = (at(i - 1, j) - at(i + 1, j)) / (2 * CELL), nz = (at(i, j - 1) - at(i, j + 1)) / (2 * CELL), l = 1 / Math.hypot(nx, 1, nz), ny = l;
      NV[o] = nx * l * 127; NV[o + 1] = l * 127; NV[o + 2] = nz * l * 127;
      const n = fbm(x / 60, z / 60, 2); let r = lerp(S1[0], S2[0], smooth(.3, .7, n)), g = lerp(S1[1], S2[1], smooth(.3, .7, n)), b = lerp(S1[2], S2[2], smooth(.3, .7, n)); const mx = (C, k) => { r = lerp(r, C[0], k); g = lerp(g, C[1], k); b = lerp(b, C[2], k); };
      mx(GR, smooth(.52, .7, noise(x / 45 + 7, z / 45)) * .6); mx(S3, smooth(.55, .75, noise(x / 130 + 3, z / 130)) * .7); const rk = smooth(.95, .84, ny); if (rk) mx(R1, rk);
      for (const w of LAKES) { const d = Math.hypot(x - w.x, z - w.z); if (d < w.r * 1.25) mx(BED, smooth(w.r * 1.25, w.r * .8, d)); }
      if (this.rd2[j * V + i] < 60) { const rv = riverDist(x, z); mx(GN, smooth(60, 18, rv) * (.35 + noise(x / 18, z / 18) * .6)); mx(BED, smooth(16, 9, rv)); }
      CV[o] = clamp(r, 0, 1) * 65535; CV[o + 1] = clamp(g, 0, 1) * 65535; CV[o + 2] = clamp(b, 0, 1) * 65535; CV[o + 3] = clamp(smooth(.42, .66, noise(x / 45 + 7, z / 45)) + (this.rd2[j * V + i] < 60 ? smooth(62, 30, riverDist(x, z)) : 0), 0, 1) * 65535;
    }
    const mesh = (ci, cj, st) => {
      const n = per / st, m1 = n + 1, base = m1 * m1, cnt = base + m1 * 4, P = new Float32Array(cnt * 3), Q = new Int8Array(cnt * 4), K = new Uint16Array(cnt * 4), I = [];
      const vert = (k, i, j, dn) => { const gi = ci * per + i * st, gj = cj * per + j * st, o = (gj * V + gi); P[k * 3] = gi * CELL - HALF; P[k * 3 + 1] = H[o] - dn; P[k * 3 + 2] = gj * CELL - HALF; for (let q = 0; q < 4; q++) { Q[k * 4 + q] = NV[o * 4 + q]; K[k * 4 + q] = CV[o * 4 + q]; } };
      for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) vert(j * m1 + i, i, j, 0);
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * m1 + i, b = a + 1, c = a + m1, d = c + 1; I.push(a, c, b, d, b, c); }
      const side = (q, f, flip) => { for (let i = 0; i <= n; i++) { const [x, y] = f(i); vert(base + q * m1 + i, x, y, st > 1 ? 14 : 4); } for (let i = 0; i < n; i++) { const [x0, y0] = f(i), [x1, y1] = f(i + 1), a = y0 * m1 + x0, b = y1 * m1 + x1, c = base + q * m1 + i, d = c + 1; flip ? I.push(a, c, b, b, c, d) : I.push(a, b, c, b, d, c); } };
      side(0, i => [i, 0], 0); side(1, i => [i, n], 1); side(2, i => [0, i], 1); side(3, i => [n, i], 0);
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(Q, 4, true)); g.setAttribute('color', new THREE.BufferAttribute(K, 4, true)); g.setIndex(I); g.computeBoundingSphere();
      const m = new THREE.Mesh(g, TMAT); m.renderOrder = 1; m.matrixAutoUpdate = false; m.receiveShadow = true; this.group.add(m); return m;
    };
    // o mapa inteiro, bem simples e um pouco abaixo, para nunca faltar chão no horizonte
    { const st = 8, q = N / st, P = new Float32Array((q + 1) ** 2 * 3), Q = new Int8Array((q + 1) ** 2 * 4), K_ = new Uint16Array((q + 1) ** 2 * 4), I = []; for (let j = 0; j <= q; j++) for (let i = 0; i <= q; i++) { const k = j * (q + 1) + i, o = j * st * V + i * st; let y = 1e9; for (let a = -st; a <= st; a += 2) for (let b = -st; b <= st; b += 2) y = Math.min(y, at(i * st + a, j * st + b)); P.set([i * st * CELL - HALF, y - 3, j * st * CELL - HALF], k * 3); for (let a = 0; a < 4; a++) { Q[k * 4 + a] = NV[o * 4 + a]; K_[k * 4 + a] = CV[o * 4 + a]; } if (i < q && j < q) I.push(k, k + q + 1, k + 1, k + q + 2, k + 1, k + q + 1); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(Q, 4, true)); g.setAttribute('color', new THREE.BufferAttribute(K_, 4, true)); g.setIndex(I); const m = this.fundo = new THREE.Mesh(g, TMAT); m.renderOrder = 1; m.matrixAutoUpdate = false; m.frustumCulled = false; this.group.add(m); }
    for (let cj = 0; cj < C; cj++) for (let ci = 0; ci < C; ci++) this.chunks.push({ x: (ci + .5) * per * CELL - HALF, z: (cj + .5) * per * CELL - HALF, near: mesh(ci, cj, 1), far: mesh(ci, cj, 5) });
  }
  // estradas, ruas e sombra de contato das construções, pintadas numa textura só
  splat() {
    const S = 2048, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d', { willReadFrequently: true }), P = v => (v + HALF) / SIZE * S, k = S / SIZE; x.fillStyle = '#000'; x.fillRect(0, 0, S, S); x.lineCap = x.lineJoin = 'round'; x.globalCompositeOperation = 'lighter';
    x.filter = 'blur(1.6px)'; x.strokeStyle = '#f00'; x.lineWidth = 13 * k; for (const l of ROADS) { x.beginPath(); let f = 1; for (let i = 1; i < l.length; i++) { const n = Math.ceil(Math.hypot(l[i].x - l[i - 1].x, l[i].z - l[i - 1].z) / 12); for (let q = 0; q <= n; q++) { let X = lerp(l[i - 1].x, l[i].x, q / n), Z = lerp(l[i - 1].z, l[i].z, q / n); const a = X, b = Z; for (let t = 0; t < 3; t++) { X = a - (noise(X / 90, Z / 90) - .5) * 26; Z = b - (noise(X / 90 + 50, Z / 90) - .5) * 26; } f ? x.moveTo(P(X), P(Z)) : x.lineTo(P(X), P(Z)); f = 0; } } x.stroke(); }
    x.fillStyle = '#f00'; for (const t of TOWNS) { const w = (t.k ? 9 : 92) * 2 * k, h = (t.k ? 92 : 9) * 2 * k; x.fillRect(P(t.x) - w / 2, P(t.z) - h / 2, w, h); } for (const t of RANCHES) { x.beginPath(); x.arc(P(t.x), P(t.z), 11 * k, 0, 7); x.fill(); }
    x.filter = 'blur(1.3px)'; x.fillStyle = '#00f'; for (const b of this.builds) { if (b.z > 3000) continue; const od = b.k & 1, w = ((od ? b.d : b.w) + 2.4) * k, d = ((od ? b.w : b.d) + 2.4) * k; x.fillRect(P(b.x) - w / 2, P(b.z) - d / 2, w, d); } x.filter = 'none'; x.globalCompositeOperation = 'source-over';
    const t = new THREE.CanvasTexture(c); t.flipY = false; t.colorSpace = THREE.NoColorSpace; t.anisotropy = 2; SPLAT.value = t;
  }
  rim() { const g = new G(rng(2)), a = [], q = 40; for (let i = 0; i < q; i++) { const t = i / q * Math.PI * 2, m = Math.max(Math.abs(Math.cos(t)), Math.abs(Math.sin(t))); a.push([Math.cos(t) * (HALF - 4) / m, Math.sin(t) * (HALF - 4) / m, Math.cos(t) * 3400, Math.sin(t) * 3400]); } for (let i = 0; i < q; i++) { const A = a[i], B = a[(i + 1) % q]; g.quad([A[0], 45, A[1]], [B[0], 45, B[1]], [B[2], 60, B[3]], [A[2], 60, A[3]].slice(), 0xc98f52); } const m = World.mesh(g.build(), false); const N_ = m.geometry.attributes.normal; for (let i = 0; i < N_.count; i++) N_.setXYZ(i, 0, 1, 0); m.material = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); m.material.onBeforeCompile = s => { nevoa(s); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal;'); }; this.group.add(m); }
  addCol(c) { const S = 16; for (let i = Math.floor(c.x0 / S); i <= Math.floor(c.x1 / S); i++) for (let j = Math.floor(c.z0 / S); j <= Math.floor(c.z1 / S); j++) { const k = i * 4096 + j; let a = this.cells.get(k); if (!a) this.cells.set(k, a = []); a.push(c); } }
  static mesh(g, shadow = true) { const m = new THREE.Mesh(g, MAT); m.matrixAutoUpdate = false; m.castShadow = shadow; m.receiveShadow = true; return m; }
  // só a distância das paredes, antes da pintura: o que fica atrás de outra parede nem chega a ser colorido. O empurrãozinho para trás evita falha na face da frente
  static fundo(m) { const q = new THREE.Mesh(m.geometry, World.mF ||= new THREE.MeshBasicMaterial({ colorWrite: false, fog: false, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 4 })); q.renderOrder = -1; q.matrixAutoUpdate = false; q.visible = false; q.name = 'fundo'; return q; }
  finish(s, x, z, r) {
    if (s.pocas) (this.pocasL ||= []).push(...s.pocas);
    const near = World.mesh(s.g.build()), far = World.mesh(s.far.build(), false), inn = World.mesh(s.gi.build()); const nf = World.fundo(near), nn = World.fundo(inn); this.group.add(nf, nn, near, far, inn);
    let sg = null; if (s.signs.length) { sg = this.signMesh(s.signs); this.group.add(sg); }
    if (s.gv.p.length) this.group.add(sg = juntos(sg, this.vitrais(s)));
    if (s.arte) inn.add(malhaArte(s.arte)); if (s.arteF) this.group.add(sg = juntos(sg, malhaArte(s.arteF)));
    (this.lampL ||= []).push(...s.lamps); s.cols.forEach(c => this.addCol(c)); s.loot.forEach(l => { l.site = this.sites.length; this.loot.push(l); });
    (this.vidroL ||= []).push(...s.vidros);
    s.builds.forEach((b, i) => { b.loot = s.loot.slice(b.loot0, s.builds[i + 1]?.loot0); b.site = this.sites.length; this.builds.push(b); });
    { const D = new Map(); for (const q of s.pecas) { const k = q.b >= 0 ? 'b' + q.b : (q.alc || '') + ':' + Math.floor(q.x / 24) + ',' + Math.floor(q.z / 24); let g = D.get(k); if (!g) D.set(k, g = { L: [], alc: q.alc || (q.b >= 0 ? 30 : 75) }); g.L.push(q); } for (const g of D.values()) { const c = i => { const v = g.L.map(q => q['xyz'[i]]); return (Math.min(...v) + Math.max(...v)) / 2; }; g.x = c(0); g.y = c(1); g.z = c(2); g.r = Math.max(...g.L.map(q => Math.hypot(q.x - g.x, q.z - g.z))); (this.moveisL ||= []).push(g); } }
    this.sites.push({ x, z, r, near, far, inn, sg, nf, nn });
  }
  // vitrais acesos e feixes de sol, sem receber luz; só aparecem de perto
  vitrais(s) {
    const g = s.gv.build(), m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true })); m.matrixAutoUpdate = false; if (!s.raios.length) return m;
    const P = [], C = [], v = new THREE.Vector3(), o = s.builds[0], M = new THREE.Matrix4().makeRotationY(o.k * Math.PI / 2).setPosition(o.x, o.y - .45, o.z); for (const [a, b, d, e, cor, i, f] of s.raios) { const L = lin(cor); for (const [p, k] of [[a, i], [b, i], [d, f], [a, i], [d, f], [e, f]]) { v.set(...p).applyMatrix4(M); P.push(v.x, v.y, v.z); C.push(L[0] * k, L[1] * k, L[2] * k); } }
    const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); const l = new THREE.Mesh(q, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, fog: false })); l.matrixAutoUpdate = false; return juntos(m, l);
  }
  signMesh(list) {
    if (!this.signMat) {
      const c = document.createElement('canvas'); c.width = 1024; c.height = 1200; const x = c.getContext('2d'); x.fillStyle = '#7a4a28'; x.fillRect(0, 0, 1024, 1200);
      SIGNS.forEach((t, i) => { const X = (i % 2) * 512, Y = (i >> 1) * 170; for (let q = 0; q < 5; q++) { x.fillStyle = ['#8a5630', '#7d4c2a', '#905c34', '#82502c', '#8a5630'][q]; x.fillRect(X, Y + q * 34, 512, 32); } x.fillStyle = '#f0d9a8'; x.textAlign = 'center'; x.textBaseline = 'middle'; let f = 96; do { x.font = `${f}px Bevan, Georgia, serif`; f -= 4; } while (x.measureText(t).width > 460); x.fillText(t, X + 256, Y + 90); });
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; this.signMat = new THREE.MeshLambertMaterial({ map: t });
    }
    const P = [], U = [], Nn = [], v = new THREE.Vector3();
    for (const s of list) { const u0 = (s.i % 2) / 2, v1 = 1 - (s.i >> 1) * 170 / 1200, v0 = v1 - 168 / 1200; const q = [[-1, -1, u0, v0], [1, -1, u0 + .5, v0], [1, 1, u0 + .5, v1], [-1, 1, u0, v1]]; const n = new THREE.Vector3(0, 0, 1).transformDirection(s.m); for (const i of [0, 1, 2, 0, 2, 3]) { v.set(s.x + q[i][0] * s.w / 2, s.y + q[i][1] * s.h / 2, s.z).applyMatrix4(s.m); P.push(v.x, v.y, v.z); U.push(q[i][2], q[i][3]); Nn.push(n.x, n.y, n.z); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3)); const m = new THREE.Mesh(g, this.signMat); m.matrixAutoUpdate = false; return m;
  }
  put(s, type) {
    ({ cabare: () => s.cabare(), saloon: () => s.saloon(), igreja: () => s.church(), hospital: () => s.hospital(), estande: () => s.range(), estabulo: () => s.stable(), xerife: () => s.store(3, 'xerife'), banco: () => s.store(4, 'banco'), armazem: () => s.store(5), barbearia: () => s.store(9), ferreiro: () => s.store(10), correio: () => s.store(11), house: () => s.house() })[type]();
    const b = s.builds.at(-1), z = b.d / 2, p = { cabare: [7.4, 8.6, z + .5], saloon: [6.4, 8.3, z + .5], igreja: [2.3, 5.9, z + .5], hospital: [5.4, 5.6, z + .5], estande: [5, 5.2, z + .5], estabulo: [2.4, 4.9, z + .5], house: [1.1, 3.85, z + .45] }[type] || [b.w / 2 - .7, 5.1, z + .5]; b.fio = s.w(...p); b.tipo = type;
  }
  town(t, i) {
    const s = new Site(900 + i * 31), r = s.r;
    s.at(t.x, t.y, t.z, t.k, () => {
      [t.a, t.b].forEach((row, side) => {
        const tot = row.reduce((a, n) => a + (LEN[n] || 10) + 6, 0); let x = -tot / 2; const rua = q => { for (const o of [20, 14, -31, -15.1, 34, 40.6, -5]) if (Math.abs(q - o) < 2.3) q = o + (q < o ? -2.3 : 2.3); return [q, -6.9]; }; if (!side) t.postes = [rua(x - 1.2)];
        for (const n of row) { const w = (LEN[n] || 10); const D = n === 'igreja' ? 8.5 : n === 'estabulo' ? 7 : n === 'saloon' ? 6.5 : n === 'hospital' ? 5.5 : 4.5; const cx = x + w / 2 + 2, z = 11 + D; s.at(side ? -cx : cx, 0, side ? z : -z, side ? 2 : 0, () => this.put(s, n));
          const e = side ? -(x + w + 4) : x + w + 4, ez = side ? 13 : -13; const q = r(); if (q < .3) s.barrel(e, ez); else if (q < .6) { s.crate(e, ez, .9); s.crate(e + .1, ez + (side ? 1 : -1), .75); } else s.hay(e, ez);
          x += w + 6; if (!side) t.postes.push(rua(x - 1)); else { const q = -(x - 1); if (Math.abs(q + 22) > 4 && Math.abs(q - 64) > 4) s.lampiaoRua(q, 7.1, Math.PI / 2); } }
      });
      // o cabaré fica na ponta da rua, sem tirar nenhuma construção do lugar
      const cab = -(t.b.reduce((a, n) => a + (LEN[n] || 10) + 6, 0) / 2 + 10.5), sai = x => Math.abs(x - cab) < 3.4 ? x + (x < -40 ? -5 : 5.5) : x; s.at(cab, 0, 17.5, 2, () => this.put(s, 'cabare')); s.lampiaoRua(cab - 11, 7.1, Math.PI / 2);
      t.postes = t.postes.map(([x, z]) => { const p = s.w(x, 0, z); return [p[0], p[2]]; });
      const W = (x, z) => { const p = s.w(x, 0, z); this.water.push([p[0], p[2]]); };
      s.at(-22, 0, 8.4, 0, () => s.trough()); W(-22, 8.4); s.at(26, 0, -8.6, 0, () => s.trough()); W(26, -8.6); s.at(64, 0, 0, 0, () => s.well()); W(64, 0); this.water.at(-1)[2] = .98;
      s.at(-58, 0, -24, 0, () => s.tower()); s.at(54, 0, 27, 0, () => s.windmill()); s.at(38, 0, 7.5, 0, () => s.wagon()); s.at(-46, 0, -7, 2, () => s.wagon());
      s.fence(-84, 9.5, -66, 9.5); s.fence(-84, -9.5, -66, -9.5); s.fence(72, 9.5, 88, 9.5); s.fence(72, -9.5, 88, -9.5);
      for (const x of [sai(-34), 4, 46]) { s.barrel(x, 7.6); s.barrel(x + .8, 7.9); s.crate(x - 1.1, 7.8, .8); }
      s.fence(-26, 9.8, -18, 9.8); s.hitch(-12, 7.7, 3); s.hitch(14, -7.7, 3); s.hitch(-31, -7.7, 3); s.logs(30, 7.4); s.logs(sai(-52), 7.6, .2); s.logs(20, -7.2, .1); s.hay(-15.6, -7.6); s.hay(-14.6, -7.7); s.hay(-15.1, -7.65, .75); s.hay(8, 7.5); s.sacks(-5, -7.4); s.sacks(34, -7.6); s.barrel(sai(-41), 7.4); s.crate(sai(-42), 7.6, .9); s.crate(40.2, -7.6, .85); s.barrel(41.1, -7.4); s.barrel(41.4, -8.1);
    });
    this.finish(s, t.x, t.z, 110);
  }
  ranch(t, i) {
    const s = new Site(4000 + i * 17), novo = { igrejona: [() => s.igrejona(), 40], usina: [() => s.usina(), 44], poco: [() => { s.descanso(i); const p = s.w(3, 0, -5.2); this.water.push([t.x, t.z, .98], [p[0], p[2]]); }, 16] }[t.kind];
    if (novo) { s.at(t.x, t.y, t.z, t.k, novo[0]); (this.sitesNovos ||= []).push(s); if (s.porticos) this.porticos = s.porticos; return this.finish(s, t.x, t.z, novo[1]); }
    s.at(t.x, t.y, t.z, t.k, () => { s.at(0, 0, t.kind === 'rancho' ? -4 : -6, 0, () => this.put(s, t.kind === 'rancho' ? 'house' : t.kind)); if (t.kind !== 'rancho') { s.hay(10, 8); s.hay(11.1, 8.1); s.barrel(-9, 5); s.crate(-10, 6, .9); s.at(13, 0, 12, 0, () => s.trough()); const q = s.w(13, 0, 12); this.water.push([q[0], q[2]]); return; } s.at(13, 0, -6, 0, () => i % 3 ? s.windmill() : s.tower()); s.at(-9, 0, 6, 1, () => s.wagon()); s.fence(-14, 12, 14, 12); s.fence(-14, -14, -14, 12); s.fence(14, 4, 14, 12); s.hay(8, 7); s.hay(9.1, 7.1); s.hay(8.5, 7, .75); s.barrel(6, -.2); s.crate(-6, 2.4); s.at(4, 0, 8, 0, () => s.trough()); const p = s.w(4, 0, 8); this.water.push([p[0], p[2]]); });
    this.finish(s, t.x, t.z, 26);
  }
  arena() { const s = new Site(77); s.at(ARENA.x, 0, ARENA.z, 0, () => s.galpao()); this.finish(s, ARENA.x, ARENA.z, 24); this.sites.at(-1).arena = true; }
  clear(x, z, pad = 0) { for (const t of TOWNS) if (Math.hypot(x - t.x, z - t.z) < 125 + pad) return false; for (const t of RANCHES) if (Math.hypot(x - t.x, z - t.z) < (t.r || 42) + pad) return false; for (const l of LAKES) if (Math.hypot(x - l.x, z - l.z) < l.r * 1.4 + pad) return false; return roadDist(x, z) > 10 + pad && riverDist(x, z) > 20 + pad; }
  linhaDist(x, z) { let d = 1e9; for (const [a, b] of this.rede.V) d = Math.min(d, segDist(x, z, a, b)); return d; }
  // antes de esculpir: ali vai ter uma das montanhas do mapa?
  pedraEm(x, z, pad) { return (this.picos ||= PEAKS.map(([a, b, R]) => ({ ...M(a, b), R: R * .86 }))).some(p => Math.hypot(p.x - x, p.z - z) < p.R * 1.35 + pad); }
  mesas() {
    const r = rng(55), list = [], TAU = Math.PI * 2; this.mesaList = list;
    const cabe = (x, z, R, k) => this.clear(x, z, R * k) && this.linhaDist(x, z) > R * 1.35 + 3; for (const [px, py, R0, h] of PEAKS) { const p = M(px, py), R = R0 * .86; for (let i = 0; i < 60 && !cabe(p.x, p.z, R, 1.6); i++) { p.x += r.range(-30, 30); p.z += r.range(-30, 30); } if (cabe(p.x, p.z, R, 1.4)) list.push({ x: p.x, z: p.z, R, h, in: 1 }); }
    for (let i = 0; i < 300 && list.length < 56; i++) { const x = r.range(200 - HALF, HALF - 200), z = r.range(200 - HALF, HALF - 200), R = r.range(14, 34); if (this.clear(x, z, R * 1.9 + 40) && this.linhaDist(x, z) > R * 1.4 + 6 && list.every(m => Math.hypot(m.x - x, m.z - z) > m.R + R + 150)) list.push({ x, z, R, h: r.range(30, 80), in: 1 }); }
    for (let i = 0; i < 66; i++) { const a = i / 66 * TAU, q = 1 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))), d = r.range(HALF + 60, HALF + 480) * q, x = Math.cos(a) * d, z = Math.sin(a) * d, h = r.range(100, 260); let R = r.range(80, 220); while (R > 40 && (this.linhaDist(x, z) < R * 1.75 + 20 || RANCHES.some(t => Math.hypot(t.x - x, t.z - z) < R * 1.75 + (t.r || 42)))) R *= .9; list.push({ x, z, R, h }); }
    const groups = new Map();
    for (const m of list) {
      const key = m.in ? Math.floor(m.x / 800) + ',' + Math.floor(m.z / 800) : 'edge' + Math.floor(Math.atan2(m.z, m.x) * 1.5); let g = groups.get(key); if (!g) groups.set(key, g = new G(r)); g.jit = .04; g.kind = .5;
      const seg = m.in ? m.R > 60 ? 40 : 30 : 34, y = this.height(clamp(m.x, 1 - HALF, HALF - 1), clamp(m.z, 1 - HALF, HALF - 1)) - (m.in ? 5 : 30), sd = r() * 900, vv = (a, f, q) => noise(sd + Math.cos(a) * f + 40, sd + Math.sin(a) * f + q); m.y = y;
      // contorno: massa irregular, colunas verticais e fendas que descem a parede inteira
      const off = Array.from({ length: seg }, (_, s) => { const a = s / seg * TAU, c = vv(a, 5.2, 7), f = vv(a, 9, 31); return .80 + vv(a, 1.5, 0) * .42 + (c - .5) * .22 - smooth(.62, .82, f) * .13; });
      const H = m.h, C1 = 0xc4613e, C2 = 0xb04f35, C3 = 0xd27a4e, C4 = 0x9c4430, C5 = 0xdb9462, ring = (k, yy, col, f = 1) => ({ k, yy, col, f });
      const rs = [ring(m.in ? 1.5 : 1.62, 0, 0xcf7f4c, .5), ring(1.34, H * .16, C2, .7), ring(1.12, H * .3, C1, 1), ring(1.02, H * .34, C4, 1.15), ring(.985, H * .43, C1, 1.2), ring(.975, H * .51, C5, 1.1), ring(1, H * .535, C2, 1.05), ring(.95, H * .63, C3, 1.25), ring(.935, H * .72, C1, 1.2), ring(.965, H * .75, C5, 1), ring(.905, H * .85, C3, 1.2), ring(.89, H * .95, C2, 1.1), ring(.86, H * .985, C5, 1), ring(.79, H * 1.005, 0xd89058, .9)];
      const P = rs.map((q, ri) => Array.from({ length: seg }, (_, s) => { const a = s / seg * TAU, k = q.k * (1 + (off[s] - 1) * q.f) * (1 + (vv(a, 7, ri * 3.7) - .5) * (ri > 2 ? .07 : .10)); return [m.x + Math.cos(a) * m.R * k, y + q.yy + (ri > 2 && ri < 11 ? (vv(a, 2.4, ri * 1.3) - .5) * H * .035 : ri > 10 ? (vv(a, 2, 3) - .5) * H * .07 : 0), m.z + Math.sin(a) * m.R * k]; }));
      let pr = null; if (m.in) { // o pé da rocha desce até o chão em volta, mesmo na encosta, e a colisão segue o contorno
        pr = []; for (let s = 0; s < seg; s++) { const p = P[0][s], q = P[1][s], g0 = this.height(p[0], p[2]), g1 = this.height(q[0], q[2]); p[1] = g0 - 3; q[1] = Math.max(q[1], g1 + 2.5); const t = clamp(3.4 / (q[1] - p[1]), 0, 1); pr.push(lerp(Math.hypot(p[0] - m.x, p[2] - m.z), Math.hypot(q[0] - m.x, q[2] - m.z), t)); if (P[2][s][1] < q[1] + 1) P[2][s][1] = q[1] + 1; if (P[3][s][1] < P[2][s][1] + .5) P[3][s][1] = P[2][s][1] + .5; const e = Math.min(12 / (q[1] - p[1]), .8); p[0] += (p[0] - q[0]) * e; p[2] += (p[2] - q[2]) * e; p[1] = Math.min(p[1], this.height(p[0], p[2])) - 12; } m.pr = pr; }
      else { // a serra da borda também desce até o chão dentro do mapa, e ninguém entra nela
        const g = (x, z) => this.height(clamp(x, 1 - HALF, HALF - 1), clamp(z, 1 - HALF, HALF - 1)); pr = []; for (let s = 0; s < seg; s++) { for (const p of [P[0][s], P[1][s]]) if (Math.max(Math.abs(p[0]), Math.abs(p[2])) < HALF + 60) p[1] = Math.min(p[1], g(p[0], p[2]) - (p === P[0][s] ? 30 : -6)); let R = m.R; for (let i = 0; i < 40; i++) { const f = i / 10, k = Math.min(f | 0, 3), a = P[k][s], b = P[k + 1][s], u = f - k, x = lerp(a[0], b[0], u), z = lerp(a[2], b[2], u); if (lerp(a[1], b[1], u) > g(x, z) + 1.6) { R = Math.hypot(x - m.x, z - m.z); break; } } pr.push(R); } m.pr = pr; const B = Math.max(...pr), q = v => clamp(v, -2000, 2000); if (Math.abs(m.x) - B < 1990 && Math.abs(m.z) - B < 1990) this.addCol({ cyl: 1, pr, x: m.x, z: m.z, r: B, y0: y - 160, y1: y + H, x0: q(m.x - B), x1: q(m.x + B), z0: q(m.z - B), z1: q(m.z + B) }); }
      if (m.in) m.P = P; for (let i = 0; i < rs.length - 1; i++) for (let s = 0; s < seg; s++) { const t = (s + 1) % seg, k = g.j(); g.tri(P[i][s], P[i + 1][s], P[i + 1][t], rs[i].col, k); g.tri(P[i][s], P[i + 1][t], P[i][t], rs[i].col, k * .97); }
      for (let s = 0; s < seg; s++) for (let i = 1; i < P.length; i++) P[i][s][1] = Math.max(P[i][s][1], P[i - 1][s][1] + .4);
 const top = P.at(-1), c = [m.x, y + H * 1.01, m.z]; for (let s = 0; s < seg; s++) g.tri(c, top[(s + 1) % seg], top[s], 0xdc9a60);
      if (m.in) { m.c = m.R * 1.04; const M0 = Math.max(...pr); this.addCol({ cyl: 1, x: m.x, z: m.z, r: m.R * 1.06, y0: y - 60, y1: y + H * .98, x0: m.x - m.R * 1.06, x1: m.x + m.R * 1.06, z0: m.z - m.R * 1.06, z1: m.z + m.R * 1.06 }); this.addCol({ cyl: 1, pr, x: m.x, z: m.z, r: m.R * 1.3, y0: y - 60, y1: y + H * .3, x0: m.x - M0, x1: m.x + M0, z0: m.z - M0, z1: m.z + M0 }); }
    }
    for (const g of groups.values()) { const m = World.mesh(g.build(), false); this.group.add(m); }
  }
  props() {
    const r = rng(1234), S = 200, bins = new Map(); this.propCells = [];
    const bin = (x, z) => { const k = Math.floor(x / S) + ',' + Math.floor(z / S); let b = bins.get(k); if (!b) { bins.set(k, b = { g: new G(r), x: (Math.floor(x / S) + .5) * S, z: (Math.floor(z / S) + .5) * S }); b.g.jit = .08; } return b.g; };
    const cyl = (x, z, y, R, h) => this.addCol({ cyl: 1, x, z, r: R, y0: y - 1, y1: y + h, x0: x - R, x1: x + R, z0: z - R, z1: z + R });
    const free = (x, z) => this.mesaList.every(m => !m.in || Math.hypot(m.x - x, m.z - z) > m.R * 1.5);
    const saguaro = (g, x, y, z, s) => { const c = r.pick([0x6f9a45, 0x64903f, 0x7ba04e]), an = (p, q) => ({ p, rx: q * s, col: c }); g.kind = K.cacto; g.suave = 1; g.push(x, y - .2, z, 0, r() * 6, r.range(-.03, .03)); g.loft([an([0, 0, 0], .25), an([0, .8 * s, 0], .29), an([0, 1.9 * s, 0], .315), an([0, 3.2 * s, 0], .285), an([0, 3.65 * s, 0], .245), an([0, 3.88 * s, 0], .16), an([0, 3.97 * s, 0], .05)], 16); for (const d of r() < .75 ? [1, -1] : [1]) { const q = r.range(1, 1.8) * s, e = r.range(1, 1.7) * s; g.push(0, 0, 0, 0, d > 0 ? 0 : Math.PI); g.loft([an([0, q, .1 * s], .13), an([0, q + .02 * s, .42 * s], .155), an([0, q + .10 * s, .60 * s], .17), an([0, q + .28 * s, .72 * s], .178), an([0, q + .5 * s, .755 * s], .18), an([0, q + e, .78 * s], .165), an([0, q + e + .17 * s, .78 * s], .10), an([0, q + e + .23 * s, .78 * s], .03)], 12); g.pop(); } g.pop(); if (r() < .3) { for (let i = 0; i < 5; i++) { const a = i * 1.257 + .4; g.kind = 0; g.push(x + Math.cos(a) * .1 * s, y - .24 + 3.93 * s, z + Math.sin(a) * .1 * s, Math.sin(a) * .5, 0, -Math.cos(a) * .5); g.cyl(0, 0, 0, .035 * s, .06 * s, .1 * s, r.pick([0xf0dcc0, 0xe06a7a, 0xf2c14e]), 6); g.pop(); } } g.kind = 0; g.suave = 0; };
    const bush = (g, x, y, z, s, c) => { if (r() < .42) { g.kind = K.folha; g.suave = .75; const n = 15; for (let i = 0; i < n; i++) { const a = i * 2.4 + r() * .4, t = .2 + i / n * 1.05, l = s * r.range(.7, 1), w = .075 * s, X = Math.cos(a), Z = Math.sin(a), at = (u, e, f) => { const q = t * (.75 + u * .45), R = l * u; return [x + X * R * Math.sin(q) - Z * w * e, y + R * Math.cos(q) + f * w * .55, z + Z * R * Math.sin(q) + X * w * e]; }, up = [X * .5, 1, Z * .5], N = [up, up, up], A = [at(0, -.6, 0), at(0, 0, -.8), at(0, .6, 0)], B = [at(.5, -1, .9), at(.5, 0, 0), at(.5, 1, .9)], T = at(1, 0, 0), k = r.range(.85, 1.15); for (const [p, q, o, m] of [[A[0], A[1], B[1], .62], [A[0], B[1], B[0], .9], [A[1], A[2], B[2], .6], [A[1], B[2], B[1], .85], [B[0], B[1], T, 1.12], [B[1], B[2], T, 1.05]]) { g.tri(p, q, o, c, k * m, 0, 0, 0, null, N); g.tri(q, p, o, c, k * m * .8, 0, 0, 0, null, N); } } g.kind = 0; g.suave = 0; return; } for (let i = 0; i < 16; i++) { const a = r() * 6.28, t = r.range(.25, 1.1), l = s * r.range(.6, 1.1), w = .13 * s, X = Math.cos(a), Z = Math.sin(a), tip = [x + X * l * Math.sin(t), y + l * Math.cos(t), z + Z * l * Math.sin(t)]; g.tri([x - Z * w, y, z + X * w], [x + Z * w, y, z - X * w], tip, c, r.range(.8, 1.15)); g.tri([x + Z * w, y, z - X * w], [x - Z * w, y, z + X * w], tip, c, r.range(.7, 1)); } };
    const tree = (g, x, y, z) => { const c = 0x7a5a42, b = (px, py, pz, a, t, l, w, d) => { const q = [px + Math.cos(a) * Math.sin(t) * l, py + Math.cos(t) * l, pz + Math.sin(a) * Math.sin(t) * l]; const u = [Math.sin(a) * w, 0, -Math.cos(a) * w], v = [Math.cos(a) * w, 0, Math.sin(a) * w]; const A = [[px + u[0], py, pz + u[2]], [px - u[0] * .5 + v[0], py, pz - u[2] * .5 + v[2]], [px - u[0] * .5 - v[0], py, pz - u[2] * .5 - v[2]]], B = A.map(p => [q[0] + (p[0] - px) * .55, q[1], q[2] + (p[2] - pz) * .55]); for (let i = 0; i < 3; i++) { const j = (i + 1) % 3; g.out(A[i], A[j], B[j], [px, py, pz], c, g.j()); g.out(A[i], B[j], B[i], [px, py, pz], c, g.j()); } if (d) for (let i = 0; i < 3; i++) b(q[0], q[1], q[2], a + r.range(-1.6, 1.6), clamp(t + r.range(-.5, .8), 0, 1.5), l * .66, w * .55, d - 1); }; b(x, y - .2, z, r() * 6, .12, 1.8, .2, 2); };
    const place = (n, fn, pad = 0) => { for (let i = 0; i < n; i++) { const x = r.range(40 - HALF, HALF - 40), z = r.range(40 - HALF, HALF - 40); if (!this.clear(x, z, pad) || !free(x, z) || this.rede.perto(x, z, 4)) continue; fn(bin(x, z), x, this.height(x, z), z); } };
    place(1400, (g, x, y, z) => { const s = r.range(.75, 1.5); saguaro(g, x, y, z, s); cyl(x, z, y, .3 * s, 3.9 * s); });
    place(850, (g, x, y, z) => { const s = r.range(.3, .6); g.kind = K.cacto; g.suave = 1; for (let i = 0; i < 3; i++) g.loft([{ p: [x + (i - 1) * s * 1.3, y - .05, z + (i % 2) * s], rx: s * .5, col: 0x71904a }, { p: [x + (i - 1) * s * 1.3, y + s * .6, z + (i % 2) * s], rx: s * .62, col: 0x71904a }, { p: [x + (i - 1) * s * 1.3, y + s * 1.2, z + (i % 2) * s], rx: s * .3, col: 0x86a356 }, { p: [x + (i - 1) * s * 1.3, y + s * 1.32, z + (i % 2) * s], rx: s * .08, col: 0x86a356 }], 12); g.kind = 0; g.suave = 0; });
    place(4300, (g, x, y, z) => bush(g, x, y - .05, z, r.range(.6, 1.3), r.pick([0x8f9350, 0xa8934c, 0xc49a4a, 0x7f8a4a])));
    place(2500, (g, x, y, z) => { const s = r() < .16 ? r.range(1.8, 4) : r.range(.35, 1.2), q = r.range(.7, 1.3); g.rock(x, y - s * .25, z, s, s * r.range(.9, 1.5), s * q, r.pick([0xc0623f, 0xb3573a, 0xc97a50, 0xa85038]), 7); if (s > .7) cyl(x, z, y, s * .9 * Math.min(1, q + .1), s * .95); });
    /* os sorteios antigos continuam iguais, para nada mais mudar de lugar no mapa; o desenho das árvores é de js/arvores.js */ const lixo = new G(r), AR = []; lixo.jit = .08; place(250, (g, x, y, z) => { tree(lixo, x, y, z); AR.push([x, y, z, .85 + (AR.length * .618 % 1) * .5, 1]); cyl(x, z, y, .22, 2); });
    // verde só na beira do rio
    for (let i = 0; i < 2100; i++) { const l = r.pick(RIVER), k = r.int(1, l.length - 1), t = r(), x = lerp(l[k - 1].x, l[k].x, t) + r.range(-60, 60), z = lerp(l[k - 1].z, l[k].z, t) + r.range(-60, 60), d = riverDist(x, z); if (d < 17 || d > 52 || roadDist(x, z) < 9 || Math.abs(x) > HALF - 10 || Math.abs(z) > HALF - 10 || !free(x, z)) continue; if (TOWNS.some(q => Math.hypot(q.x - x, q.z - z) < 100)) continue; const y = this.height(x, z), g = bin(x, z); if (r() < .13) { const s = r.range(1.6, 2.8); lixo.loft([{ p: [x, y - .2, z], rx: .16 * s, col: 0x6b4a34 }, { p: [x, y + 1.3 * s, z], rx: .1 * s, col: 0x6b4a34 }], 5); for (let q = 0; q < 3; q++) lixo.rock(x + r.range(-.6, .6) * s, y + (.9 + q * .35) * s, z + r.range(-.6, .6) * s, s * .75, s * .9, s * .75, r.pick([0x6f9440, 0x7ea04a, 0x5f8438]), 7); AR.push([x, y, z, .62 + s * .17, 0]); cyl(x, z, y, .3, 3); } else bush(g, x, y - .05, z, r.range(.6, 1.2), r.pick([0x7f9c45, 0x6f8f3f, 0x9aa850])); }
    // pedaços de vida perto das cidades
    for (const t of TOWNS) for (let i = 0; i < 46; i++) { const a = r() * 6.28, d = r.range(60, 125), x = t.x + Math.cos(a) * d, z = t.z + Math.sin(a) * d; const lz = Math.abs(t.k ? x - t.x : z - t.z); if (lz < 34 || this.rede.perto(x, z, 3)) continue; const y = this.height(x, z), g = bin(x, z); if (i % 5 === 0) { saguaro(g, x, y, z, r.range(.8, 1.3)); cyl(x, z, y, .3, 3.6); } else bush(g, x, y, z, r.range(.6, 1.2), r.pick([0xa8934c, 0xc49a4a, 0x8f9350])); }
    this.arvores = new Arvores(AR, this.group); for (const b of bins.values()) { const m = World.mesh(b.g.build()); this.group.add(m); this.propCells.push({ x: b.x, z: b.z, m }); }
  }
  // o rio: malha que só existe onde o leito está mais baixo que a água. Cada ponto leva a fundura, a distância da beira (que é lisa e esconde os dentes do chão) e para onde a água corre
  riverMesh(mat) {
    const V = N + 1, H = this.H, P = [], F = [], B = [], C = [], w = new Map(), nivel = o => { let q = w.get(o); if (q === undefined) w.set(o, q = bedRaw((o % V) * CELL - HALF, (o / V | 0) * CELL - HALF)); return q; }, funda = o => this.rd2[o] < 24 && H[o] < nivel(o) + .25, rio = new Map(), corre = (x, z) => { let d = 1e9, r = [1, 0]; for (const l of RIVER) for (let i = 1; i < l.length; i++) { const q = segDist(x, z, l[i - 1], l[i]); if (q < d) { d = q; const dx = l[i].x - l[i - 1].x, dz = l[i].z - l[i - 1].z, n = Math.hypot(dx, dz) || 1; r = [dx / n, dz / n]; } } return r; };
    const pt = o => { const x = (o % V) * CELL - HALF, z = (o / V | 0) * CELL - HALF; let q = rio.get(o); if (!q) rio.set(o, q = [riverDist(x, z), corre(x, z)]); P.push(x, nivel(o), z); F.push(nivel(o) - H[o]); B.push(12.4 - q[0]); C.push(...q[1]); };
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const o = j * V + i; if (this.rd2[o] > 40) continue; const a = o, b = o + 1, c = o + V, d = o + V + 1; if (funda(a) || funda(b) || funda(c)) { pt(a); pt(c); pt(b); } if (funda(b) || funda(c) || funda(d)) { pt(b); pt(c); pt(d); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('fundo', new THREE.Float32BufferAttribute(F, 1)); g.setAttribute('beira', new THREE.Float32BufferAttribute(B, 1)); g.setAttribute('corre', new THREE.Float32BufferAttribute(C, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); this.group.add(new THREE.Mesh(g, mat));
  }
  lakes() { // água: corre rio abaixo, transparente no raso com o fundo aparecendo, verde-azulada no fundo, céu refletido, sol que cintila e espuma fina na beira
    const mat = new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, side: THREE.DoubleSide, forceSinglePass: true, depthWrite: false }); mat.onBeforeCompile = s => { nevoa(s); const U = this.skyU; Object.assign(s.uniforms, { det: DET, tA: TEMPO, cT: U.top, cM: U.mid, cL: U.low });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float fundo,beira; attribute vec2 corre; varying float vF,vB; varying vec2 vR; varying vec3 vA;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvF=fundo; vB=beira; vR=corre; vA=(modelMatrix*vec4(position,1.)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        uniform sampler2D det; uniform float tA; uniform vec3 cT,cM,cL; varying float vF,vB; varying vec2 vR; varying vec3 vA;
        vec2 f1,f2; float mi; float onda(vec2 p){ vec2 a=p-f1, b=p-f2; return mix(texture2D(det,a*.043).g+texture2D(det,a*.151+.3).g*.42,texture2D(det,b*.043+.5).g+texture2D(det,b*.151+.8).g*.42,mi)+sin(dot(p,vec2(.9,1.3))+tA*1.1)*.018; }`)
        .replace('#include <opaque_fragment>', `{ vec3 V=cameraPosition-vA; float D=length(V); V/=D; vec2 w=vA.xz, r0=vR*vec2(.75); float ve=.45+.55*smoothstep(0.,9.,vB), t1=fract(tA*.16), t2=fract(tA*.16+.5); mi=abs(t1*2.-1.); f1=r0*ve*(t1-.5)*6.25; f2=r0*ve*(t2-.5)*6.25;
          float e=.22+D*.006, h=onda(w), hx=onda(w+vec2(e,0.)), hz=onda(w+vec2(0.,e)), lon=1./(1.+D*.020); vec3 n=normalize(vec3((h-hx)*.82*lon,e,(h-hz)*.82*lon)); float nv=max(dot(n,V),0.), fr=.03+.97*pow(1.-nv,4.2); vec3 r=reflect(-V,n); r.y=abs(r.y);
          vec3 ceu=mix(mix(cL*vec3(.70,.80,.90),cM,smoothstep(.0,.14,r.y)),cT,smoothstep(.10,.60,r.y)); ceu=mix(ceu,ceu*vec3(.52,.62,.60),smoothstep(.10,.0,r.y)*.55); vec3 luz=outgoingLight;
          float b=vB+(texture2D(det,w*.021).g-.5)*3.2+(h-.7)*1.1, fu=smoothstep(.6,6.,b); vec3 raso=vec3(.20,.37,.30), fundo=vec3(.012,.115,.125), corpo=mix(raso,fundo,fu)*(luz*1.15+.05); corpo+=vec3(.03,.20,.17)*luz*smoothstep(.55,1.1,h)*(1.-fu*.6)*.8;
          { vec2 q=(w+n.xz*1.6)*1.15-(f1+f2)*.10; float c=1.; for(int i=0;i<2;i++){ float t=tA*(.55+float(i)*.2); q=mat2(.80,.60,-.60,.80)*q+vec2(sin(q.y*.9+t),cos(q.x*.8-t*1.1))*.75; c=min(c,abs(sin(q.x)+cos(q.y*.9+float(i)))*.62); } corpo+=vec3(.55,.68,.50)*luz*pow(1.-min(1.,c),6.)*.34*(1.-fu)*smoothstep(60.,20.,D); }
          float s1=max(dot(r,solD),0.); vec3 o=mix(corpo,ceu,fr*.86)+solC*(pow(s1,900.)*9.+pow(s1,90.)*.42);
          float li=b+sin(tA*.8+w.x*.35+w.y*.27)*.28, es=texture2D(det,w*.23-f1*.8).g, esp=smoothstep(1.05,.35,li)*smoothstep(-.25,.25,li)*smoothstep(.42,.60,es+.10)+smoothstep(.22,.0,abs(li-1.9))*smoothstep(.50,.66,es)*.55; o=mix(o,vec3(.92,.95,.93)*(luz*.9+.12),clamp(esp,0.,1.)*.72*smoothstep(160.,40.,D));
          outgoingLight=o; diffuseColor.a=clamp(smoothstep(-.35,.55,b)*mix(mix(.42,.93,fu),1.,min(1.,fr*1.5)),0.,1.)*smoothstep(.0,.15,vF); }\n#include <opaque_fragment>`); };
    this.riverMesh(mat); for (const l of LAKES) { const g = new THREE.RingGeometry(.01, l.r * 1.13, 64, 16).rotateX(-Math.PI / 2), p = g.attributes.position, F = [], B = [], C = []; for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), d = Math.hypot(x, z); F.push(l.level - this.height(l.x + x, l.z + z)); B.push(l.r * .93 - d); C.push(-z / (l.r * 3), x / (l.r * 3)); } g.setAttribute('fundo', new THREE.Float32BufferAttribute(F, 1)); g.setAttribute('beira', new THREE.Float32BufferAttribute(B, 1)); g.setAttribute('corre', new THREE.Float32BufferAttribute(C, 2)); const m = new THREE.Mesh(g, mat); m.position.set(l.x, l.level, l.z); this.group.add(m); } }
  // água dos cochos: limpa, com o fundo de tábuas aparecendo, ondinhas que batem nas bordas, céu refletido e luz dançando no fundo
  cochos(L) {
    if (!L.length) return; const P = [], U = [], M = []; for (const c of L) for (const i of [0, 2, 1, 0, 3, 2]) { const p = c.P[i]; P.push(p[0], p[1], p[2]); U.push(p[3], p[4]); M.push(c.a, c.red ? 0 : c.b, c.f); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setAttribute('lc', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('md', new THREE.Float32BufferAttribute(M, 3));
    const m = new THREE.MeshLambertMaterial({ color: 0xffffff, transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true }); m.onBeforeCompile = s => { nevoa(s); const q = this.skyU; Object.assign(s.uniforms, { det: DET, tA: TEMPO, cT: q.top, cM: q.mid, cL: q.low });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 lc; attribute vec3 md; varying vec2 vC; varying vec3 vM, vA;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvC=lc; vM=md; vA=(modelMatrix*vec4(position,1.)).xyz;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
        uniform sampler2D det; uniform float tA; uniform vec3 cT,cM,cL; varying vec2 vC; varying vec3 vM, vA;
        float onda(vec2 p){ float t=tA; return sin(dot(p,vec2(7.3,2.9))+t*1.5)*.30+sin(dot(p,vec2(-4.1,9.7))-t*1.9)*.24+sin(dot(p,vec2(13.1,-8.3))+t*2.6)*.11+sin(dot(p,vec2(17.,15.))-t*3.1)*.06+texture2D(det,p*.35+vec2(t*.010,-t*.007)).g*.8; }
        float luzes(vec2 p){ vec2 q=p*7.; float c=1.; for(int n=0;n<3;n++){ float t=tA*(.5+float(n)*.17); q=mat2(.80,.60,-.60,.80)*q+vec2(sin(q.y*.9+t),cos(q.x*.8-t*1.1))*.75; c=min(c,abs(sin(q.x)+cos(q.y*.9+float(n)))*.62); } return pow(1.-min(1.,c),7.); }`)
        .replace('#include <opaque_fragment>', `{ vec3 V=cameraPosition-vA; float D=length(V); V/=D; vec2 w=vA.xz; if(vM.y<=0.&&length(vC)>vM.x) discard; float e=.02, k=1./(1.+D*.06), h=onda(w); vec3 n=normalize(vec3((h-onda(w+vec2(e,0.)))*.016*k,e,(h-onda(w+vec2(0.,e)))*.016*k));
          vec3 r=reflect(-V,n); r.y=abs(r.y); float fr=.05+.95*pow(1.-max(dot(n,V),0.),4.); vec3 ceu=mix(mix(cL,cM,smoothstep(.0,.16,r.y)),cT,smoothstep(.1,.65,r.y)); float s1=max(dot(r,solD),0.);
          vec2 bd=vM.xy-abs(vC); float beira=vM.y>0.?min(bd.x,bd.y):vM.x-length(vC), sombra=smoothstep(0.,.13,beira); vec2 fundo=w-V.xz/max(V.y,.25)*vM.z*.75+n.xz*.35;
          ceu=mix(vec3(dot(ceu,vec3(.3,.59,.11))),ceu,.72); vec3 luz=outgoingLight, corpo=mix(vec3(.030,.062,.055),vec3(.060,.125,.108),sombra)*(luz*.9+.10)+vec3(.62,.66,.46)*luz*luzes(fundo)*.34*sombra*step(.01,vM.y);
          float men=smoothstep(.016,.003,beira); outgoingLight=mix(corpo,ceu*vec3(.95,.95,.92),min(1.,fr*1.1+.05))+solC*(pow(s1,700.)*7.+pow(s1,70.)*.12)*min(1.,dot(luz,vec3(.5)))+ceu*men*.10;
          diffuseColor.a=clamp(mix(vM.y>0.?.46:.90,.96,min(1.,fr*1.7))+(1.-sombra)*.16,0.,1.); }\n#include <opaque_fragment>`); };
    const q = this.pocaM = new THREE.Mesh(g, m); q.matrixAutoUpdate = false; q.receiveShadow = true; q.name = 'cochos'; this.group.add(q);
  }
  sky() { // céu pintado: três faixas de cor, sol com halo e nuvens que andam, iluminadas do lado do sol
    this.skyU = { top: { value: new THREE.Color(0x3f8fd2) }, mid: { value: new THREE.Color(0x8cc3e6) }, low: { value: new THREE.Color(0xd6c4bf) }, sol: SOL, solc: SOLC, t: TEMPO, det: DET, nuv: { value: new THREE.Color(0x8d96a8) }, fecha: { value: 0 }, brilho: { value: 1 }, raio: { value: 0 }, nt: CLARAO.nt, po: { value: 0 }, poC: { value: new THREE.Color(0xd9a673) } };
    const dome = new THREE.Mesh(new THREE.SphereGeometry(3000, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: this.skyU, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); gl_Position.z=gl_Position.w*.9999999;}', fragmentShader: `varying vec3 d; uniform vec3 top,mid,low,sol,solc,nuv,poC; uniform float po; uniform float t,fecha,brilho,raio,nt; uniform sampler2D det; float H(vec3 p){ return fract(sin(dot(p,vec3(12.99,78.23,37.72)))*43758.55); }
      float N(vec2 p){ return texture2D(det,p).g*.50+texture2D(det,p*2.3+vec2(t*.0007,.3)).g*.27+texture2D(det,p*5.7+.6).g*.15+texture2D(det,p*13.1).g*.08; }
      void main(){ vec3 v=normalize(d); float h=v.y, s=max(dot(v,sol),0.); vec3 c=mix(low,mid,smoothstep(-.02,.15,h)); c=mix(c,top,smoothstep(.08,.62,h)); float claro=1.-fecha;
        c+=solc*(pow(s,5.)*.13+pow(s,40.)*.30)*claro*(1.-h*.35); c+=solc*(smoothstep(.99955,.99972,s)*26.+pow(s,900.)*2.2)*claro*brilho;
        if(nt>.02&&h>.0){ vec3 g=v*170., i0=floor(g), f=fract(g)-.5; float r=H(i0), m=step(.9915,r), e=length(f-(vec3(H(i0+1.),H(i0+2.),H(i0+3.))-.5)*.5); c+=vec3(.85,.92,1.15)*m*smoothstep(.16,.02,e)*(.5+2.2*fract(r*977.))*(.75+.25*sin(t*3.+r*900.))*nt*nt*claro*smoothstep(.0,.2,h); float vl=texture2D(det,v.xz*.35+v.y*.2).g; c+=vec3(.16,.20,.34)*pow(max(0.,1.-abs(dot(v,normalize(vec3(.6,.35,.7))))*2.1),2.)*vl*.55*nt*claro; }
        if(h>.015){ vec2 p=v.xz/(h+.16); vec2 q=p*.052+vec2(t*.00042,t*.00016); float n=N(q), m=texture2D(det,q*.31+.17).g, lim=mix(.285,.10,fecha)-(m-.27)*.30, a=smoothstep(lim,lim+.085,n)*smoothstep(.015,.14,h);
          if(a>.003){ vec2 L=normalize(sol.xz)*.013; float n2=N(q+L), luz=clamp(.55+(n-n2)*8.,0.,1.), gordo=smoothstep(lim,lim+.20,n); vec3 k=mix(nuv,vec3(1.18,1.10,1.0)*mix(vec3(1.),vec3(.12,.23,.12),fecha),luz*(1.-gordo*.30)); k*=mix(1.,.085,nt*(1.-fecha)); k+=vec3(.55,.95,.55)*raio*(.3+luz); k+=solc*pow(s,10.)*(1.-gordo)*1.3*claro; k=mix(k,c,smoothstep(.22,.02,h)*.75); c=mix(c,k,a*.94); } }
        c+=vec3(.10,.18,.10)*raio; { float al=texture2D(det,normalize(v.xz+1e-5)*.55+vec2(h*.5-t*.004,h*.8)).g; float k=po*smoothstep(.10+po*.62,-.02,h-(al-.27)*.25*po); c=mix(c,poC*(1.+pow(s,8.)*.9)+solc*pow(s,24.)*.5,clamp(k,0.,1.)); } gl_FragColor=vec4(min(c,vec3(24.)),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` }));
    dome.renderOrder = 2; dome.frustumCulled = false; this.skyG = new THREE.Group(); this.skyG.add(dome); this.scene.add(this.skyG);
  }
  // quanto capim cresce em cada ponto (0 a 1)
  verde(x, z) { const o = this.height(x + 2, z) - this.height(x - 2, z), u = this.height(x, z + 2) - this.height(x, z - 2); if (o * o + u * u > 1.6) return 0; const j = clamp(Math.round((z + HALF) / CELL), 0, N) * (N + 1) + clamp(Math.round((x + HALF) / CELL), 0, N); return clamp(smooth(.34, .66, noise(x / 45 + 7, z / 45)) * (.45 + .75 * noise(x / 7, z / 7)) + (this.rd2[j] < 60 ? smooth(58, 26, riverDist(x, z)) * .75 : 0), 0, 1); }
  semRelva(x, z) { if (roadDist(x, z) < 5.5 || this.waterAt(x, z) > -1e8) return true; for (const t of TOWNS) { const lx = t.k ? z - t.z : x - t.x, lz = Math.abs(t.k ? x - t.x : z - t.z); if (Math.abs(lx) < 74 && lz < 8) return true; } return false; }
  relvaInfo(x, z) { if (Math.abs(x) > HALF - 5 || Math.abs(z) > HALF - 5) return 0; return roadDist(x, z) < 14 || riverDist(x, z) < 30 || LAKES.some(l => Math.hypot(x - l.x, z - l.z) < l.r * 1.3 + 8) || TOWNS.some(t => Math.hypot(x - t.x, z - t.z) < 110) ? 1 : 2; }
  livreEm(x, y, z, r = .3) { let ok = true; this.near(x, z, r, c => { if (c.y1 > y + .12 && c.y0 < y + .5 && (c.cyl ? Math.hypot(x - c.x, z - c.z) < (c.pr ? this.raioPedra(c, x - c.x, z - c.z) : c.r) + r : x > c.x0 - r && x < c.x1 + r && z > c.z0 - r && z < c.z1 + r)) ok = false; }); return ok; }
  blocked(x, z) { const a = this.cells.get(Math.floor(x / 16) * 4096 + Math.floor(z / 16)); if (a) for (const c of a) if (x > c.x0 - .2 && x < c.x1 + .2 && z > c.z0 - .2 && z < c.z1 + .2) return true; return false; }
  // escolhe o detalhe por distância
  update(p) {
    const V = this.view, u = this.ulod ||= [1e9, 1e9, 0]; if (Math.hypot(p.x - u[0], p.z - u[1]) > 1 || V !== u[2]) { u[0] = p.x; u[1] = p.z; u[2] = V; for (const c of this.chunks) { const d = Math.max(Math.abs(p.x - c.x), Math.abs(p.z - c.z)); c.near.visible = d < 400; c.far.visible = !c.near.visible && d < V + 200; }
    for (const s of this.sites) { const d = Math.hypot(p.x - s.x, p.z - s.z) - s.r; s.near.visible = d < 160; s.far.visible = !s.near.visible && d < V; s.nn.visible = s.inn.visible = d < 25 && s.near.visible; s.nf.visible = d < 60; if (s.sg) s.sg.visible = d < 200; }
    for (const c of this.propCells) c.m.visible = Math.hypot(p.x - c.x, p.z - c.z) < V * .42 + 140; }
    if (0) { const L = []; for (const l of this.lampL) { const d = Math.hypot(l[0] - p.x, (l[1] - p.y) * 1.5, l[2] - p.z); if (d < 60) L.push([d - l[3], l]); } L.sort((a, b) => a[0] - b[0]); for (let i = 0; i < 6; i++) L[i] ? LAMPS.value[i].set(...L[i][1]) : LAMPS.value[i].set(0, -999, 0, 0); }
    this.rede.update(p); this.arvores.update(p, V * .42 + 140); this.relva.R = this.grassR; this.relva.update(p); this.skyG.position.set(p.x, 0, p.z);
  }
  // ---------- física ----------
  near(x, z, r, fn) {
    const S = 16, st = ++this.stamp; for (let i = Math.floor((x - r) / S); i <= Math.floor((x + r) / S); i++) for (let j = Math.floor((z - r) / S); j <= Math.floor((z + r) / S); j++) { const a = this.cells.get(i * 4096 + j); if (a) for (const c of a) if (c.st !== st) { c.st = st; fn(c); } }
  }
  // raio contra o contorno irregular da rocha: anda aos poucos, no passo da distância que falta
  rayPedra(c, ox, oy, oz, dx, dy, dz, max) { const M = c.max ||= Math.max(...c.pr), h = Math.hypot(dx, dz); let t = 0; for (let i = 0; i < 90 && t < max; i++) { const x = ox + dx * t - c.x, z = oz + dz * t - c.z, d = Math.hypot(x, z), y = oy + dy * t; if (d > M && x * dx + z * dz > 0) return -1; const f = d > M + 4 ? d - M : d - this.raioPedra(c, x, z); if (f < .06) { if (y > c.y0 && y < c.y1) return i ? t : -1; t += 1; continue; } t += Math.max(.05, f * .7) / Math.max(h, .05); } return -1; }
  raioPedra(c, dx, dz) { const n = c.pr.length, u = (Math.atan2(dz, dx) / (Math.PI * 2) + 1) % 1 * n, i = u | 0; return lerp(c.pr[i % n], c.pr[(i + 1) % n], u - i); }
  // preso embaixo do chão ou dentro de uma rocha?
  limbo(p) { if (!Number.isFinite(p.x + p.y + p.z)) return true; if (p.z > 3000) return p.y < -3; if (p.y < this.height(p.x, p.z) - .5) return true; for (const m of this.mesaList) if (m.pr) { const dx = p.x - m.x, dz = p.z - m.z, d = Math.hypot(dx, dz); if (d < m.R * 1.7 && d < this.raioPedra(m, dx, dz) - .6 && p.y < m.y + m.h * .3) return true; } return false; }
  // empurra um cilindro (raio r, altura h) para fora dos sólidos; degraus até "step" sobem
  collide(p, r, h, step = .45) {
    let hit = false; for (let it = 0; it < 2; it++) this.near(p.x, p.z, r, c => {
      if (c.cerca && p.pula) return; if (p.y + h <= c.y0 + .02 || p.y + step >= c.y1) return;
      if (c.cyl) { const dx = p.x - c.x, dz = p.z - c.z, d = Math.hypot(dx, dz), R = r + (c.pr ? this.raioPedra(c, dx, dz) : c.r); if (d < R && d > 1e-4) { p.x = c.x + dx / d * R; p.z = c.z + dz / d * R; hit = true; } return; }
      const qx = clamp(p.x, c.x0, c.x1), qz = clamp(p.z, c.z0, c.z1), dx = p.x - qx, dz = p.z - qz, d = dx * dx + dz * dz; if (d >= r * r) return; hit = true;
      if (d > 1e-8) { const l = Math.sqrt(d), k = r / l; p.x = qx + dx * k; p.z = qz + dz * k; }
      else { const a = p.x - c.x0, b = c.x1 - p.x, e = p.z - c.z0, f = c.z1 - p.z, m = Math.min(a, b, e, f); if (m === a) p.x = c.x0 - r; else if (m === b) p.x = c.x1 + r; else if (m === e) p.z = c.z0 - r; else p.z = c.z1 + r; }
    }); return hit;
  }
  ground(p, r = .25, step = .5) {
    let y = this.height(p.x, p.z); this.near(p.x, p.z, r, c => { if (c.y1 <= y || c.y1 > p.y + step) return; if (c.cyl ? Math.hypot(p.x - c.x, p.z - c.z) < c.r : p.x > c.x0 - r && p.x < c.x1 + r && p.z > c.z0 - r && p.z < c.z1 + r) y = c.y1; }); return y;
  }
  ceiling(p, h) { let y = 1e9; this.near(p.x, p.z, .2, c => { if (!c.cyl && c.y0 >= p.y + h - .3 && c.y0 < y && p.x > c.x0 - .2 && p.x < c.x1 + .2 && p.z > c.z0 - .2 && p.z < c.z1 + .2) y = c.y0; }); return y; }
  // raio contra terreno e sólidos; devolve distância (ou max)
  ray(ox, oy, oz, dx, dy, dz, max, terrain = true) {
    let best = max; const S = 16, st = ++this.stamp; let i = Math.floor(ox / S), j = Math.floor(oz / S); const si = dx > 0 ? 1 : -1, sj = dz > 0 ? 1 : -1, tx = Math.abs(S / dx), tz = Math.abs(S / dz); let mx = dx ? ((dx > 0 ? (i + 1) * S - ox : ox - i * S) / Math.abs(dx)) : Infinity, mz = dz ? ((dz > 0 ? (j + 1) * S - oz : oz - j * S) / Math.abs(dz)) : Infinity, t = 0;
    while (t < best) {
      const a = this.cells.get(i * 4096 + j); if (a) for (const c of a) { if (c.st === st) continue; c.st = st; const q = c.pr ? this.rayPedra(c, ox, oy, oz, dx, dy, dz, best) : c.cyl ? rayCyl(c, ox, oy, oz, dx, dy, dz) : rayBox(c, ox, oy, oz, dx, dy, dz); if (q >= 0 && q < best) best = q; }
      if (mx < mz) { t = mx; mx += tx; i += si; } else { t = mz; mz += tz; j += sj; }
    }
    if (terrain && oz < 3000) { let p = 0; for (let s = 1.5; p < best; s = Math.min(10, s * 1.12)) { const q = Math.min(best, p + s); if (oy + dy * q < this.height(ox + dx * q, oz + dz * q)) { let a = p, b = q; for (let k = 0; k < 7; k++) { const m = (a + b) / 2; oy + dy * m < this.height(ox + dx * m, oz + dz * m) ? b = m : a = m; } if (b < best) best = b; break; } p = q; if (q >= best) break; } }
    return best;
  }
  los(a, ay, b, by) { const dx = b.x - a.x, dy = by - ay, dz = b.z - a.z, d = Math.hypot(dx, dy, dz) || 1; return this.ray(a.x, ay, a.z, dx / d, dy / d, dz / d, d) >= d - .3; }
  mapImage() {
    const S = 800, c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d'), im = x.createImageData(S, S), hx = h => [h >> 16, h >> 8 & 255, h & 255]; const a = hx(0xd9a868), b = hx(0xb98a50), rd = hx(0xf0d29a), rk = hx(0xb0573a);
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) { const X = (i + .5) / S * SIZE - HALF, Z = (j + .5) / S * SIZE - HALF, h = this.height(X, Z), sl = (this.height(X + 6, Z) - h) + (this.height(X, Z + 6) - h), t = clamp((h + 30) / 80, 0, 1), rock = smooth(3.4, 6, Math.abs(sl)), r = smooth(10, 6, roadDist(X, Z)), k = 1 - clamp(sl * .05, -.28, .28), o = (j * S + i) * 4; for (let q = 0; q < 3; q++) im.data[o + q] = lerp(lerp(lerp(b[q], a[q], t), rk[q], rock * .7), rd[q], r) * k; im.data[o + 3] = 255; }
    x.putImageData(im, 0, 0); const E = S / SIZE, P = v => (v + HALF) * E;
    for (const m of this.mesaList) { if (!m.in) continue; x.fillStyle = '#7d3a28'; x.beginPath(); x.arc(P(m.x) + 2, P(m.z) + 2, m.R * 1.2 * E, 0, 7); x.fill(); x.fillStyle = '#b9603f'; x.beginPath(); x.arc(P(m.x), P(m.z), m.R * 1.15 * E, 0, 7); x.fill(); x.fillStyle = '#d28a58'; x.beginPath(); x.arc(P(m.x) - .6, P(m.z) - .6, m.R * .8 * E, 0, 7); x.fill(); if (m === this.mesaList.filter(q => q.in).sort((a, b) => b.h - a.h)[0]) { x.fillStyle = '#e4f1f8'; x.beginPath(); x.arc(P(m.x) - .6, P(m.z) - .6, m.R * .62 * E, 0, 7); x.fill(); } /* a montanha de topo gelado */ }
    x.lineJoin = x.lineCap = 'round'; for (const [w, c] of [[9, 'rgba(120,150,70,.55)'], [4.5, '#4f94a8']]) for (const l of RIVER) { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); l.forEach((p, i) => i ? x.lineTo(P(p.x), P(p.z)) : x.moveTo(P(p.x), P(p.z))); x.stroke(); }
    for (const l of LAKES) { x.fillStyle = '#5fa3b4'; x.beginPath(); x.arc(P(l.x), P(l.z), l.r * E, 0, 7); x.fill(); }
    for (const q of this.builds) { if (q.z > 3000) continue; const od = q.k & 1, w = (od ? q.d : q.w) * E, d = (od ? q.w : q.d) * E; x.fillStyle = '#5a3018'; x.fillRect(P(q.x) - w / 2, P(q.z) - d / 2, w, d); x.fillStyle = '#8d5a38'; x.fillRect(P(q.x) - w / 2 + .5, P(q.z) - d / 2 + .5, w - 1, d - 1); }
    this.map = c;
  }
}
const juntos = (a, b) => { if (!a) return b; const g = new THREE.Group(); g.add(a, b); return g; };
function rayBox(c, ox, oy, oz, dx, dy, dz) {
  let a = 0, b = 1e9, p, q; p = (c.x0 - ox) / dx; q = (c.x1 - ox) / dx; if (dx === 0) { if (ox < c.x0 || ox > c.x1) return -1; } else { if (p > q) [p, q] = [q, p]; a = Math.max(a, p); b = Math.min(b, q); }
  p = (c.y0 - oy) / dy; q = (c.y1 - oy) / dy; if (dy === 0) { if (oy < c.y0 || oy > c.y1) return -1; } else { if (p > q) [p, q] = [q, p]; a = Math.max(a, p); b = Math.min(b, q); }
  p = (c.z0 - oz) / dz; q = (c.z1 - oz) / dz; if (dz === 0) { if (oz < c.z0 || oz > c.z1) return -1; } else { if (p > q) [p, q] = [q, p]; a = Math.max(a, p); b = Math.min(b, q); }
  return b >= a ? a : -1;
}
function rayCyl(c, ox, oy, oz, dx, dy, dz) {
  const fx = ox - c.x, fz = oz - c.z, A = dx * dx + dz * dz, B = fx * dx + fz * dz, C = fx * fx + fz * fz - c.r * c.r; if (A < 1e-9) return -1; const D = B * B - A * C; if (D < 0) return -1; const s = Math.sqrt(D); let t = (-B - s) / A; if (t < 0) { if (C < 0) t = 0; else return -1; } const y = oy + dy * t; if (y >= c.y0 && y <= c.y1) return t;
  if (dy !== 0) { const q = ((dy < 0 ? c.y1 : c.y0) - oy) / dy; if (q >= t && q <= (-B + s) / A) return q; } return -1;
}
