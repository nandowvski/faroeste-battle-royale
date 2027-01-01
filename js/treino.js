// Campo de treino em Terra Seca: cerca, garrafas, carroça e alvos que só existem durante o tutorial, mais o Trinity e o cavalo dele, o Pé de Pano.
// Tudo usa os mesmos materiais do mundo, então nada aqui pede um desenho novo à placa de vídeo no meio do treino.
import { THREE } from './geo.js';
import { World, TOWNS } from './world.js';
import { Site } from './buildings.js';
import { frente, angN } from './jogo.js'; import { MX, MY, MS } from './mapa.js'; import { SIZE } from './world.js';
import { clamp, damp, dampAng, TAU } from './util.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), VD = [0x4f7a4a, 0x7a4a22, 0x3f6a5a], QX = new THREE.Quaternion(), E1 = new THREE.Euler();
export const VILA = TOWNS.find(t => t.name === 'Terra Seca');
export const lugar = (x, z) => ({ x: VILA.x + x, z: VILA.z + z });
// pontos do treino, em metros a partir do centro da vila
export const P = { nasce: [-15, 20.5], trin: [-16, 5.6], cavT: [-19.5, 4.2], cerca: -4, feno: [7, -3.7], garrafas: 20.5, carroca: [39, -1], ping: [60, 36], cavalo: [63, 40], galope: [124, 76], alvos: [[101, 71, 6.5], [88, 41, -6.5], [72, 54, 6.5]] };

export class Campo {
  constructor(W, S, papel) {
    this.W = W; this.S = S; this.g = new THREE.Group(); this.cols = []; S.add(this.g); const y = this.y = W.height(VILA.x, VILA.z);
    this.peca(1, P.cerca, 0, s => { s.fence(0, -6.7, 0, 6.7); });
    this.peca(2, ...P.feno, s => { s.hay(0, 0); s.hay(1.15, .5); });
    this.peca(3, P.garrafas, 0, s => { s.hay(0, -2); s.hay(0, 2); s.g.box(0, .78, 0, .34, .08, 5, 0x8a5a38); s.col(0, .78, 0, .34, .08, 5); });
    this.garrafas = [-1.5, 0, 1.5].map((z, i) => this.solta(10 + i, P.garrafas, .82, z, g => { const c = VD[i]; g.cyl(0, 0, 0, .062, .062, .2, c, 9); g.cyl(0, .2, 0, .062, .024, .07, c, 9, false); g.cyl(0, .27, 0, .024, .022, .09, c, 8); g.cyl(0, .35, 0, .027, .027, .035, 0xc9a06a, 8); g.cyl(0, .06, 0, .0635, .0635, .09, 0xe8d9b4, 9, false); }, { r: .2, cy: .2, tipo: 'garrafa' }));
    this.carroca = this.peca(4, ...P.carroca, s => { s.wagon(); s.g.push(.2, 1.1, .1, 0, .2, 0); s.g.cyl(-.7, 0, 0, .3, .3, .75, 0x7a4a2a, 10); s.g.cyl(.1, 0, .15, .3, .3, .75, 0x6c4226, 10); s.g.pop(); });
    const R = (i, k) => Math.abs(Math.sin(i * 12.9898 + k * 78.233) * 43758.5453) % 1; this.cacos = this.peca(5, ...P.carroca, s => { const g = s.g; for (let i = 0; i < 26; i++) { const a = R(i, 1) * TAU, d = .6 + R(i, 2) * 3.4; g.push(Math.cos(a) * d, .07 + R(i, 3) * .16, Math.sin(a) * d, (R(i, 4) - .5) * .5, R(i, 5) * TAU, (R(i, 6) - .5) * .6); g.box(0, 0, 0, .5 + R(i, 7) * 1.1, .07, .16 + R(i, 8) * .12, [0x3a281c, 0x5a3b26, 0x2a1d15, 0x6a4630][i % 4]); g.pop(); } for (const q of [-1, 1]) { g.push(q * 2.2, .12, q * 1.3, q * .12, 1, .1); for (let i = 0; i < 12; i++) { g.push(0, 0, 0, Math.PI / 2, 0, 0); g.push(0, 0, 0, 0, 0, i * Math.PI / 6); g.box(0, .58, 0, .34, .1, .09, 0x3c2617); if (i < 6) g.box(0, 0, 0, .06, 1.1, .05, 0x4a3222); g.pop(); g.pop(); } g.pop(); } }, false); this.cacos.visible = false;
    this.alvos = P.alvos.map(([x, z], i) => { const o = lugar(x, z), b = lugar(...P.galope), a = Math.atan2(b.x - o.x, b.z - o.z); return this.solta(20 + i, x, null, z, g => { g.box(0, .8, -.07, .12, 1.7, .1, 0x6b4630); g.box(0, .1, -.3, .1, .1, .6, 0x5c3d29); [[.72, 0xe8d6b0], [.56, 0xb03a26], [.4, 0xe8d6b0], [.24, 0xb03a26], [.1, 0xf0e2c0]].forEach(([r, c], k) => g.rod(0, 1.55, 0, .05 + k * .012, r, c, 20)); }, { r: .85, cy: 1.55, ry: a, tipo: 'alvo' }); });
    { const n = 40, p = [], c = [], ix = []; for (let i = 0; i <= n; i++) { const a = i / n * TAU, X = Math.cos(a), Z = Math.sin(a); for (const [r, h, k] of [[.86, .05, 0], [1, .05, .8], [1, .8, 0]]) { p.push(X * r, h, Z * r); c.push(1, .74, .3, k); } if (i) { const o = (i - 1) * 3; for (const q of [0, 1]) ix.push(o + q, o + q + 1, o + q + 3, o + q + 1, o + q + 4, o + q + 3); } } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 4)); g.setIndex(ix); const m = k => new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, color: k });
      this.anel = new THREE.Mesh(g, m(0xffffff)); this.perigo = new THREE.Mesh(g, m(0xff3a1c)); this.perigo.scale.set(15, 1.1, 15); this.perigo.position.set(VILA.x + P.carroca[0], y, VILA.z + P.carroca[1]); this.anel.visible = this.perigo.visible = false; this.g.add(this.anel, this.perigo); }
    // o papel que o Trinity segura é o próprio mapa do jogo, com o X no lugar certo
    { const c = document.createElement('canvas'), x = c.getContext('2d'), w = c.width = 620, h = c.height = 500; x.drawImage(papel.tf.image, 0, 0, w, h); x.drawImage(papel.tb.image, MX / 2, MY / 2, MS / 2, MS / 2); const q = lugar(...P.ping), px = MX / 2 + (q.x / SIZE + .5) * MS / 2, pz = MY / 2 + (q.z / SIZE + .5) * MS / 2; x.lineCap = 'round'; for (const [k, l] of [['#fff1d0', 20], ['#c3220f', 12]]) { x.strokeStyle = k; x.lineWidth = l; x.beginPath(); x.moveTo(px - 22, pz - 22); x.lineTo(px + 22, pz + 22); x.moveTo(px + 22, pz - 22); x.lineTo(px - 22, pz + 22); x.stroke(); }
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; this.folha = new THREE.Mesh(new THREE.PlaneGeometry(.5, .4), new THREE.MeshBasicMaterial({ map: t, side: THREE.DoubleSide, color: 0xe6dccb })); this.folha.frustumCulled = this.folha.visible = false; }
    this.g.traverse(o => { o.frustumCulled = false; });
  }
  poeCol(s) { for (const c of s.cols) { this.W.addCol(c); this.cols.push(c); } return s.cols; }
  peca(n, x, z, fn, col = true) { const s = new Site(6100 + n), p = lugar(x, z); s.at(p.x, this.y, p.z, 0, () => fn(s)); const m = World.mesh(s.g.build()); this.g.add(m); m.cs = col ? this.poeCol(s) : []; return m; }
  solta(n, x, h, z, fn, o) { const s = new Site(6100 + n), p = lugar(x, z); s.at(0, 0, 0, 0, () => fn(s.g)); const m = World.mesh(s.g.build()); m.matrixAutoUpdate = true; m.position.set(p.x, h === null ? this.W.height(p.x, p.z) : this.y + h, p.z); m.rotation.y = o.ry || 0; this.g.add(m); return { m, x: p.x, y: m.position.y + o.cy, z: p.z, r: o.r, tipo: o.tipo, ok: false, cai: 0 }; }
  tira(cs) { const S = new Set(cs); for (const [k, L] of this.W.cells) if (L.some(c => S.has(c))) this.W.cells.set(k, L.filter(c => !S.has(c))); }
  // bala contra garrafas e alvos: o mais perto no caminho, ou null
  raio(ox, oy, oz, dx, dy, dz, max) { let m = null, d = max; for (const q of [...this.garrafas, ...this.alvos]) { if (q.ok || !q.vale) continue; const fx = ox - q.x, fy = oy - q.y, fz = oz - q.z, b = fx * dx + fy * dy + fz * dz, c = fx * fx + fy * fy + fz * fz - q.r * q.r, D = b * b - c; if (D < 0) continue; const t = -b - Math.sqrt(D); if (t > 0 && t < d) { d = t; m = q; } } return m && { d, q: m }; }
  acertou(q, fx, audio) {
    q.ok = true; if (q.tipo === 'garrafa') { q.m.visible = false; audio.tocar('vidro', { x: q.x, y: q.y, z: q.z }); for (let i = 0; i < 22; i++) fx.put(q.x, q.y, q.z, { vx: 1.2 + Math.random() * 3, vy: Math.random() * 3.2, vz: (Math.random() - .5) * 4, s: .02 + Math.random() * .025, g: 0, gr: 9, dr: .4, c: [.5, .75, .5], a: .95, l: .7 }); fx.puff(q.x, q.y, q.z, 5, [.8, .85, .7], .6, .07, .25, .5); }
    else { q.cai = .001; fx.puff(q.x, q.y, q.z, 8, [.75, .6, .42], 1.1, .09, .5, .7); }
  }
  explode() { this.carroca.visible = false; this.cacos.visible = true; this.tira(this.carroca.cs); this.perigo.visible = false; }
  marca(p, r = 1.6) { const a = this.anel; a.visible = !!p; if (!p) return; a.position.set(p.x, (p.y ?? this.W.height(p.x, p.z)) + .03, p.z); a.r = r; }
  update(dt, t) { const k = 1 + Math.sin(t * 3.4) * .07; this.anel.scale.set((this.anel.r || 1.6) * k, 1, (this.anel.r || 1.6) * k); for (const q of this.alvos) if (q.cai && q.cai < 1) { q.cai = Math.min(1, q.cai + dt * 2.2); q.m.rotation.set(-1.5 * q.cai * q.cai, q.m.rotation.y, 0, 'YXZ'); } }
  // mostra tudo de uma vez num quadrinho escondido, antes de o treino começar
  *aquecer() { const L = [this.carroca, this.cacos, this.anel, this.perigo, ...this.garrafas.map(q => q.m), ...this.alvos.map(q => q.m)], v = L.map(o => o.visible), dono = this.folha.parent; this.g.add(this.folha); this.folha.visible = true; for (const o of L) o.visible = true; yield [this.g]; L.forEach((o, i) => { o.visible = v[i]; }); this.folha.visible = false; dono ? dono.add(this.folha) : this.g.remove(this.folha); }
  destruir() { this.tira(this.cols); this.S.remove(this.g); const m = new Set(); this.g.traverse(o => { o.geometry?.dispose(); if (o === this.anel || o === this.perigo) m.add(o.material); }); this.folha.geometry.dispose(); this.folha.material.map.dispose(); this.folha.material.dispose(); m.forEach(q => q.dispose()); }
}

// O Trinity: anda, corre, pula, monta, mostra com o corpo o que é para fazer e aponta para onde ir
export class Guia {
  constructor(j, a, h, campo) { Object.assign(this, { j, a, h, campo }); this.fila = []; this.g = { k: '', w: 0 }; this.fala = 0; this.t = 0; this.olha = null; a.trin = true; a.yaw = Math.PI; const veste = j.veste; j.veste = b => { veste.call(j, b); if (b === a) this.liga(b.rig); }; }
  liga(R) { const u = R.update, eu = this; R.group.add(this.campo.folha); R.update = function (dt, p) { const d = ['winchester', 'revolver'].includes(eu.arma); u.call(this, dt, d ? { ...p, weapon: eu.arma, type: eu.arma === 'winchester' ? 'long' : 'rev', wt: eu.arma === 'winchester' ? 'winchester' : 'rev' } : { ...p, weapon: null, type: 'rev', aim: 0 }); eu.mimica(this, dt); }; }
  // gesto: acena, aponta (para o), folha, chapeu ou nada
  gesto(k, o = null, dura = 1e9) { if (this.g.k !== k || this.g.o !== o) this.g = { k, o, w: this.g.k === k ? this.g.w : 0, t: dura }; }
  faz(...L) { this.fila = L; this.ok = false; }
  ir(x, z, vel) { let t = 0, px = 1e9, pz = 1e9; const p = lugar(x, z); return dt => { const o = this.a.cav !== null ? this.h : this.a, d = Math.hypot(p.x - o.x, p.z - o.z); if (d < (this.a.cav !== null ? 2.6 : .5)) return true; if (this.a.cav !== null) { this.andouCav = true; this.h.st = 'montado'; this.j.andarCavalo(this.h, p.x, p.z, Math.min(vel, 2.5 + d), dt); this.a.yaw = this.h.yaw; } else this.passo(p, Math.min(vel, 1.4 + d * 1.6), dt); if ((t += dt) > 1.2) { const q = Math.hypot(o.x - px, o.z - pz); if (q < .5) { o.x += (p.x - o.x) / d * 1.5; o.z += (p.z - o.z) / d * 1.5; } px = o.x; pz = o.z; t = 0; } return false; }; }
  passo(p, v, dt) { const a = this.a, dx = p.x - a.x, dz = p.z - a.z, d = Math.hypot(dx, dz) || 1, k = a.chao ? 9 : 1.5; a.vx = damp(a.vx, dx / d * v, k, dt); a.vz = damp(a.vz, dz / d * v, k, dt); a.yaw = dampAng(a.yaw, Math.atan2(-dx, -dz), 9, dt); a.corre = v > 4.4 ? 1 : 0; this.andou = true; if (a.chao && v > 2) { const X = a.x + dx / d * 1.25, Z = a.z + dz / d * 1.25; let c0 = false; this.j.W.near(X, Z, .4, c => { if (c.cerca && X > c.x0 - .4 && X < c.x1 + .4 && Z > c.z0 - .4 && Z < c.z1 + .4) c0 = true; }); if (c0) { a.vy = 6; a.chao = false; } } }
  monta() { let t = 0; return dt => { const { a, h } = this; if (a.cav !== null) return (t += dt) > .9; const d = Math.hypot(h.x - a.x, h.z - a.z); if (d > 1.9) { this.passo(h, 4.6, dt); return false; } h.vel = 0; this.gesto(''); this.j.avisar('monta', { i: a.id, h: h.id, g: 0 }); return false; }; }
  age(k, d) { let foi = false; return () => { if (!foi) { foi = true; this.gesto(''); this.j.acao(this.a, k, d); } return !this.a.act; }; }
  // o Pé de Pano anda atrás do dono, e pula a cerca também
  cavalo(dt) { const { a, h } = this; if (h.r !== null) return; const d = Math.hypot(a.x - h.x, a.z - h.z); if (this.segue && (d > 6 || h.indo && d > 3.6)) { h.indo = true; h.st = 'vem'; this.j.andarCavalo(h, a.x, a.z, d > 12 ? 8.5 : 4.2, dt); } else { h.indo = false; if (h.ar) { this.j.andarCavalo(h, h.x + frente(h.yaw)[0] * 9, h.z + frente(h.yaw)[2] * 9, 5, dt); return; } h.st = 'livre'; h.t = 1; h.vel = damp(h.vel, 0, 4, dt); h.y = damp(h.y, this.j.W.height(h.x, h.z), 10, dt); } }
  update(dt) {
    const { a, j, h } = this; this.t += dt; if (this.fala > 0) this.fala -= dt; this.andou = this.andouCav = false; if (this.fila.length) { if (this.fila[0](dt)) this.fila.shift(); } else this.ok = true;
    if (a.cav === null) { if (!this.andou) { a.vx = damp(a.vx, 0, 10, dt); a.vz = damp(a.vz, 0, 10, dt); a.corre = 0; const o = this.olha || j.eu, q = Math.atan2(-(o.x - a.x), -(o.z - a.z)); a.yaw = dampAng(a.yaw, q, 5, dt); if (this.olha && this.arma === 'winchester') { const d = Math.hypot(o.x - a.x, o.z - a.z); a.pitch = damp(a.pitch, Math.atan2(o.y - a.y - 1.5, d), 8, dt); a.aim = 1; } } if (!(this.olha && this.arma === 'winchester')) { a.aim = 0; a.pitch = damp(a.pitch, 0, 6, dt); } j.mover(a, dt); }
    else if (this.fila.length === 0 || !this.andouCav) { h.vel = damp(h.vel, 0, 2.4, dt); if (!this.fila.length) { const f = frente(h.yaw); h.x += f[0] * h.vel * dt; h.z += f[2] * h.vel * dt; h.y = damp(h.y, j.W.height(h.x, h.z), 14, dt); const o = j.eu, q = Math.atan2(-(o.x - h.x), -(o.z - h.z)); a.yaw = h.yaw + clamp(angN(q - h.yaw), -1.1, 1.1); } }
    this.cavalo(dt);
  }
  mimica(R, dt) {
    const g = this.g, B = R.mesh.skeleton.bones, t = this.t, m = R.group, a = this.a; if (g.t < 1e8 && (g.t -= dt) < 0) this.gesto(''); g.w = damp(g.w, 1, 7, dt); const ocupado = a.act && a.act.k !== 'mapa' || this.arma === 'winchester', w = g.w; this.campo.folha.visible = g.k === 'folha' && !ocupado;
    if (B[3]) { const n = this.fala > 0 ? Math.sin(t * 7.3) * .045 + Math.sin(t * 11.9) * .03 : 0, v = this.fala > 0 ? Math.sin(t * 3.1) * .07 : 0; B[3].quaternion.multiply(QX.setFromEuler(E1.set(n + (g.k === 'chapeu' ? -.3 * w : g.k === 'folha' ? -.16 * w : 0), v, 0))); }
    if (!g.k || ocupado) return; const S = (s, x, y, z, px = s * .6, py = -1, pz = .3) => { const r = V(s * .24, .95, -.04).lerp(V(x, y, z), w); R.arm(s, r, null, V(px, py, pz)); };
    if (g.k === 'acena') S(1, .46 + Math.sin(t * 8.5) * .13, 1.9, -.16, 1, -.4, .2);
    else if (g.k === 'chapeu') S(1, .13, 1.77, -.2, 1, -.5, .1);
    else if (g.k === 'folha') { const f = this.campo.folha; f.position.set(-.1, 1.3, -.46); f.rotation.set(.3, .12, .03); S(-1, -.34, 1.24, -.4); S(1, .1 + Math.sin(t * 2) * .03, 1.36 + Math.abs(Math.sin(t * 5)) * .025, -.49 - Math.abs(Math.sin(t * 5)) * .03); }
    else if (g.k === 'aponta') { const o = typeof g.o === 'function' ? g.o() : g.o; if (!o) return; const c = Math.cos(m.rotation.y), s = Math.sin(m.rotation.y), X = o.x - m.position.x, Z = o.z - m.position.z, Y = (o.y ?? this.j.W.height(o.x, o.z) + 1) - m.position.y, lx = X * c - Z * s, lz = X * s + Z * c, sd = lx >= 0 ? 1 : -1, d = V(lx - sd * .2, Y - 1.45, lz).normalize(), k = .54 + Math.sin(t * 5) * .02; if (d.z > .55) { d.z = .55; d.normalize(); } S(sd, sd * .2 + d.x * k, 1.45 + clamp(d.y, -.5, .5) * k + Math.sin(t * 5) * .015, d.z * k); }
  }
}
