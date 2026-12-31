// Pássaros: bandos pequenos planando baixo. Tudo sai da semente e do relógio da partida, então todo mundo vê os mesmos.
import { THREE } from './geo.js';
import { HALF } from './world.js';
import { CHARMAT } from './render.js';
import { clamp, TAU } from './util.js';
const CEL = 130, MAX = 48, RAIO = .72, VOLTA = 150; // célula do mapa (m), pássaros na tela, tamanho do alvo, segundos até outro ocupar o lugar
const h1 = (a, b, c, s) => { let h = Math.imul(a + 7919, 374761393) ^ Math.imul(b + 104729, 668265263) ^ Math.imul(c + 31, 2246822519) ^ Math.imul(s | 0, 3266489917); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
function malha(tris) { const p = [], c = [], C = new THREE.Color(); for (const [a, b, d, cor] of tris) { p.push(...a, ...b, ...d); C.setHex(cor); for (let i = 0; i < 3; i++) c.push(C.r, C.g, C.b); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); return g; }
function corpo() { // frente em -z
  const T = [], an = [[-.44, 0, .012], [-.36, .012, .045], [-.27, .015, .062], [-.12, 0, .105], [.08, -.01, .1], [.24, 0, .045]], cor = [0xd8a23a, 0xf0e8dc, 0xe8dccb, 0x3a2a20, 0x33251c]; for (let i = 0; i < 5; i++) for (let j = 0; j < 8; j++) { const P = (k, q) => { const a = q / 8 * TAU, [z, y, r] = an[k]; return [Math.cos(a) * r, y + Math.sin(a) * r * .85, z]; }; T.push([P(i, j), P(i, j + 1), P(i + 1, j + 1), cor[i]], [P(i, j), P(i + 1, j + 1), P(i + 1, j), cor[i]]); }
  for (const s of [1, -1]) { const q = [[0, .012, .2], [s * .13, .004, .5], [0, 0, .54]]; T.push([...(s > 0 ? q : [q[0], q[2], q[1]]), 0xe9ddcb], [...(s > 0 ? [q[0], q[2], q[1]] : q), 0xcdbda6]); } return malha(T);
}
function asa(s) { // da raiz para fora em +x (s=1) ou -x
  const F = [[0, -.15], [.32, -.2], [.62, -.12], [.86, .02]], B = [[0, .13], [.3, .16], [.58, .14], [.8, .13]], T = []; const v = (p, y) => [s * p[0], y, p[1]]; for (const [y, k] of [[.012, 0], [0, 1]]) for (let i = 0; i < 3; i++) { const c = k ? [0x8a7460, 0x7c6652, 0x2a1e17][i] : [0x4a3628, 0x3d2c21, 0x241a14][i], q = [v(F[i], y), v(F[i + 1], y), v(B[i + 1], y), v(B[i], y)], up = (s > 0) !== !!k; T.push(up ? [q[0], q[2], q[1], c] : [q[0], q[1], q[2], c], up ? [q[0], q[3], q[2], c] : [q[0], q[2], q[3], c]); }
  for (let i = 0; i < 3; i++) { const z = -.02 + i * .055, q = [[s * .78, .006, z], [s * 1.02, .02, z + .02], [s * .78, .006, z + .05]]; T.push([...q, 0x1e1511], [q[0], q[2], q[1], 0x1e1511]); } return malha(T);
}
export class Aves {
  constructor(j) { this.j = j; this.s = j.cfg.seed; this.mortas = new Map(); this.caindo = []; this.L = []; this.m = [corpo(), asa(1), asa(-1)].map(g => { const m = new THREE.InstancedMesh(g, CHARMAT, MAX); m.frustumCulled = false; m.count = 0; j.S.add(m); return m; }); }
  destruir() { for (const m of this.m) { this.j.S.remove(m); m.geometry.dispose(); m.dispose(); } }
  // onde está o pássaro `id` no instante t
  onde(id, t) {
    const [cx, cz, k] = id, q = n => h1(cx, cz, k * 0 + n, this.s), b = n => h1(cx, cz, k * 17 + n + 100, this.s), W = this.j.W, x0 = (cx + .2 + q(1) * .6) * CEL, z0 = (cz + .2 + q(2) * .6) * CEL, R = 22 + q(3) * 26 + (b(1) - .5) * 5, sg = q(4) < .5 ? 1 : -1, w = (6.5 + q(5) * 3) / R * sg, a = q(6) * TAU + w * t - sg * k * (3 + b(2) * 2.5) / R, x = x0 + Math.cos(a) * R, z = z0 + Math.sin(a) * R * .8;
    const y = Math.max(W.height(x0, z0) + 9 + q(7) * 6, W.height(x, z) + 7.5) + Math.sin(t * .5 + b(3) * 9) * 1.1 + (b(4) - .5) * 2.4; return { x, y, z, yaw: Math.atan2(Math.sin(a) * sg, -Math.cos(a) * .8 * sg), rol: sg * .28, bat: Math.sin(t * .33 + b(5) * 20) > .1 ? Math.sin(t * 11 + b(6) * 9) * .55 : .16 + Math.sin(t * 2 + b(6) * 9) * .05 };
  }
  viva(ch) { const m = this.mortas.get(ch); return m === undefined || this.j.t - m > VOLTA; }
  update(dt) {
    const j = this.j, c = j.cam, t = j.t, M = this.M ||= new THREE.Matrix4(), N = this.N ||= new THREE.Matrix4(), e = this.e ||= new THREE.Euler(0, 0, 0, 'YXZ'), q = this.q ||= new THREE.Quaternion(), p = this.p ||= new THREE.Vector3(), um = this.um ||= new THREE.Vector3(1.25, 1.25, 1.25); let n = 0; this.L.length = 0; if (!c) return;
    const poe = (o, rx = 0) => { q.setFromEuler(e.set(rx, o.yaw, o.rol)); M.compose(p.set(o.x, o.y, o.z), q, um); this.m[0].setMatrixAt(n, M); for (const s of [1, -1]) { N.makeRotationZ(s * o.bat); N.setPosition(s * .06, .02, -.02); this.m[s > 0 ? 1 : 2].setMatrixAt(n, N.premultiply(M)); } n++; };
    if (c.z < 3000) { const A = Math.floor(c.x / CEL), B = Math.floor(c.z / CEL); for (let i = A - 2; i <= A + 2; i++) for (let k = B - 2; k <= B + 2; k++) { const h = h1(i, k, 0, this.s), qt = h < .22 ? 0 : h < .5 ? 1 : h < .78 ? 2 : 3; for (let m = 0; m < qt && n < MAX - 6; m++) { const id = [i, k, m], ch = id.join(); if (!this.viva(ch)) continue; const o = this.onde(id, t); if (Math.abs(o.x) > HALF - 20 || Math.abs(o.z) > HALF - 20 || Math.hypot(o.x - c.x, o.z - c.z) > 270) continue; o.ch = ch; this.L.push(o); poe(o); } } }
    for (const o of this.caindo) { o.vy -= 13 * dt; o.x += o.vx * dt; o.z += o.vz * dt; o.y += o.vy * dt; o.g += dt * 9; o.bat = -.5 + Math.sin(o.g * 3) * .5; const g = j.W.height(o.x, o.z) + .12; if (o.y < g) { o.y = g; o.vx = o.vz = o.vy = 0; o.g -= dt * 9; o.fim ??= 4; o.fim -= dt; } if (n < MAX) poe(o, o.y > g ? o.g : 0); } this.caindo = this.caindo.filter(o => !(o.fim <= 0));
    for (const m of this.m) { m.count = n; m.visible = n > 0; m.instanceMatrix.needsUpdate = true; }
  }
  // tiro: pássaro mais perto na linha, até a distância d
  acerta(ox, oy, oz, dx, dy, dz, d) { let r = null; for (const o of this.L) { const x = ox - o.x, y = oy - o.y, z = oz - o.z, b = x * dx + y * dy + z * dz, D = b * b - (x * x + y * y + z * z - RAIO * RAIO); if (D < 0) continue; const t = -b - Math.sqrt(D); if (t > 0 && t < d) { d = t; r = { d: t, ch: o.ch, fim: [ox + dx * t, oy + dy * t, oz + dz * t] }; } } return r; }
  caiu(ch, t = this.j.t) { this.mortas.set(ch, t); const o = this.onde(ch.split(',').map(Number), t), f = [-Math.sin(o.yaw), -Math.cos(o.yaw)]; this.caindo.push({ ...o, vx: f[0] * 5, vz: f[1] * 5, vy: 1.5, g: 0 }); return o; }
}
