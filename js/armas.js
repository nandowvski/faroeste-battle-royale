// Armas com peças que se mexem (tambor, alavanca, canos, cão, cápsulas) e o relógio da recarga, iguais em 1ª e 3ª pessoa.
import { THREE } from './geo.js'; import { CHARMAT } from './render.js'; import { clamp, damp, lerp, smooth } from './util.js'; import { PECAS, skinned, weaponName, weaponViva } from './models.js';
const PI = Math.PI, V = new THREE.Vector3(); export const pico = (a, b, c, d, u) => smooth(a, b, u) * (1 - smooth(c, d, u));
export const PENTE = { rev: 6, winchester: 8, escopeta: 2 };
// u: 0 a 1 da ação; n: quantas balas entram. A mesma conta vale para qualquer duração, então os efeitos de recarga só aceleram tudo.
export function recarga(tipo, u, n) {
  const [a, b] = tipo === 'rev' ? [.31, .84] : tipo === 'winchester' ? [.13, .84] : [.44, .80], slot = (b - a) / n, x = (u - a) / slot, i = clamp(Math.floor(x), 0, n - 1), f = clamp(x - i, 0, 1), on = u >= a && u < b, r = { a, b, slot, i, f, on, postas: u < a ? 0 : u >= b ? n : i + (f > .6 ? 1 : 0), entra: smooth(.3, .6, f), sai: smooth(.66, 1, f) };
  if (tipo === 'rev') Object.assign(r, { io: pico(0, .1, .9, 1, u), ab: smooth(.07, .13, u) * (1 - smooth(.895, .92, u)), sobe: pico(.07, .14, .2, .28, u), desce: pico(.2, .29, .83, .9, u), ej: pico(.15, .175, .2, .24, u), joga: .172, fecha: pico(.86, .905, .92, .99, u), cinto: pico(.2, .255, .26, .31, u) });
  else if (tipo === 'winchester') r.io = pico(0, .1, .85, .97, u), r.fecha = 0, r.al = pico(.87, .915, .92, .975, u);
  else Object.assign(r, { io: pico(0, .1, .9, 1, u), ch: pico(.05, .1, .2, .3, u), ab: smooth(.1, .2, u) * (1 - smooth(.86, .91, u)), ej: smooth(.17, .2, u), joga: .19, cinto: pico(.22, .3, .34, .42, u), fecha: pico(.84, .905, .915, .99, u) });
  return r;
}
export class ArmaViva {
  constructor(grupo, sombra) { this.grupo = grupo; this.sombra = sombra; this.L = new Map(); this.m = null; this.voa = []; this.giro = 0; this.th = PI / 6; this.arma = 0; this.lev = 0; this.ab = 0; this.tS = 9; }
  troca(id, tipo, skin) {
    const k = id + '|' + skin; if (this.k === k) return this.m; this.k = k; this.tipo = tipo; if (this.m) this.m.visible = false; this.voa.length = 0; this.arma = 0; let m = this.L.get(k);
    if (!m) { if (this.L.size > 5) { for (const o of this.L.values()) { this.grupo.remove(o); o.skeleton.dispose(); } this.L.clear(); } m = skinned(weaponViva(id, skin), PECAS[tipo]); m.castShadow = this.sombra; m.nome = weaponName(id, skin); this.grupo.add(m); this.L.set(k, m); }
    m.visible = true; this.m = m; return m;
  }
  some() { if (this.m) this.m.visible = false; this.k = ''; this.voa.length = 0; }
  // solta uma cápsula no ar: v em metros por segundo, no espaço do grupo
  joga(i, vx, vy, vz) { const b = this.m.skeleton.bones[i]; this.m.updateMatrixWorld(true); this.voa = this.voa.filter(c => c.i !== i); this.voa.push({ i, t: 0, p: b.getWorldPosition(new THREE.Vector3()), v: new THREE.Vector3(vx, vy, vz).applyQuaternion(this.grupo.getWorldQuaternion(new THREE.Quaternion())), r: [Math.random() * 9 - 4, Math.random() * 9 - 4] }); }
  // R: resultado de recarga() ou null; act: ação em curso; tiro: acabou de disparar
  posa(dt, { R = null, u = 0, n = 0, tem = 0, tiro = false, lev = 0, saca = 1 } = {}) {
    const B = this.m.skeleton.bones, D = PECAS[this.tipo], t = this.tipo, novo = u < (this.ua ?? 0) || !this.ua; this.ua = R ? u : 0; if (tiro) { this.tS = 0; this.arma = 0; } this.tS += dt; const vis = (i, v) => B[i].scale.setScalar(v ? 1 : .0001);
    // o cão arma sozinho depois do tiro (ou ao sacar) e cai no disparo seguinte
    const arma = !R && this.tS > .1 && saca > .75 || R && u > .93 || t !== 'rev' && lev > .4 ? 1 : 0; this.arma = damp(this.arma, arma, 22, dt);
    if (t === 'rev') {
      if (tiro) this.giro++; const mag = 6, e = clamp(mag - tem, 1, 6), pos = i => (((i - this.giro) % 6) + 6) % 6; // j-ésima câmara vazia, da mais antiga para a mais nova
      if (R) {
        const alvo = -.38 - (R.on || u >= R.b ? (R.i + (R.on ? R.sai : 1)) : 0) * PI / 3 + this.giro * PI / 3, fim = smooth(.86, .97, u), k0 = this.giro * PI / 3 + PI / 6, ini = smooth(.2, .3, u); let th = lerp(k0, alvo, ini); if (fim > 0) { const g = Math.round((alvo - PI / 6) / (PI / 3)) - 6; th = lerp(alvo, g * PI / 3 + PI / 6, fim); this.gf = g; } this.th = th; this.usou = 1;
        B[1].rotation.z = R.ab * 1.78; B[3].position.z = R.ej * .024; if (u >= R.joga && this.jg !== 1 && !novo) { this.jg = 1; for (let j = 0; j < e; j++) this.joga(6 + pos(j + 6 - e + 1 + e - 1 - (6 - e)), -.12 + Math.random() * .3, -.25 - Math.random() * .3, .35 + Math.random() * .35); } if (u < R.joga) this.jg = 0;
        for (let i = 0; i < 6; i++) { let j = -1; for (let q = 0; q < e; q++) if (pos(q) === i) j = q; const b = B[6 + i]; b.position.set(D[6 + i][1], D[6 + i][2], D[6 + i][3] + R.ej * .022); b.rotation.set(0, 0, 0); vis(6 + i, u < R.joga || j < 0 || j < R.postas); }
      } else { if (this.usou) { if (this.gf !== undefined && this.ug > .9) this.giro = ((this.gf % 6) + 6) % 6; this.th = this.giro * PI / 3 + PI / 6; this.usou = 0; this.gf = undefined; for (let i = 0; i < 6; i++) { vis(6 + i, 1); B[6 + i].position.set(...D[6 + i].slice(1)); B[6 + i].rotation.set(0, 0, 0); } } const al = this.giro * PI / 3 + PI / 6; if (this.tS > .08 || !this.giro) this.th = Math.abs(al - this.th) > 3 ? al : damp(this.th, al, 20, dt); B[1].rotation.z = 0; B[3].position.z = 0; }
      this.ug = u; B[2].rotation.z = this.th; B[4].rotation.x = this.arma * .62; B[5].rotation.x = -.32 * (this.tS < .09 ? 1 : 0); vis(12, 0);
    } else if (t === 'winchester') { B[1].rotation.x = lev * .92; B[3].position.z = D[3][3] + smooth(.25, 1, lev) * .046; B[2].rotation.x = Math.max(this.arma * .5, smooth(.3, .9, lev) * .8); B[4].rotation.x = -.3 * (this.tS < .1 ? 1 : 0); B[5].position.x = D[5][1] - (R?.on ? pico(.3, .42, .62, .75, R.f) * .005 : 0); vis(6, 0); if (lev > .75 && !(this.levA > .75) && !R) this.joga(7, 1.0 + Math.random() * .4, 1.0 + Math.random() * .4, .25); this.levA = lev; if (!this.voa.length) { vis(7, 0); B[7].position.set(.016, .054, -.09); } }
    else { const e = clamp(2 - tem, 1, 2); if (tiro) this.tiros = (this.tiros || 0) + 1; if (R) { this.tiros = 0; if (u >= R.joga && !this.jg && !novo) { this.jg = 1; for (let j = 0; j < e; j++) this.joga(7 - j, (j ? -.42 : .3) + Math.random() * .1, .95 + Math.random() * .25, .22); } if (u < R.joga) this.jg = 0; } const ab = R ? R.ab : 0; B[1].rotation.x = -.6 * ab; B[4].rotation.y = -(R ? R.ch : 0) * .55; for (const [i, j] of [[2, 1], [3, 0]]) B[i].rotation.x = .55 * (R ? smooth(.86, .96, u) : (this.tiros || 0) > j ? 0 : 1); B[5].rotation.x = -.25 * (this.tS < .1 ? 1 : 0); for (const j of [0, 1]) { const b = B[7 - j]; if (!this.voa.some(c => c.i === 7 - j)) { b.position.set(D[7 - j][1], D[7 - j][2], D[7 - j][3] + (R && u < R.joga && j < e ? R.ej * .03 : 0)); b.rotation.set(0, 0, 0); vis(7 - j, !R || u < R.joga || j >= e || j < R.postas); } } vis(8, 0); }
    if (this.voa.length) { this.m.updateMatrixWorld(true); this.voa = this.voa.filter(c => { c.t += dt; c.v.y -= 6 * dt; c.p.addScaledVector(c.v, dt); const b = B[c.i], viva = c.t < .75 && !(R && t === 'rev' && u > R.a - .01); vis(c.i, viva); if (!viva) { if (t !== 'rev') b.rotation.set(0, 0, 0); return false; } b.position.copy(b.parent.worldToLocal(V.copy(c.p))); b.rotation.set(c.r[0] * c.t * 3, c.r[1] * c.t * 3, 0); return true; }); }
  }
  // cartucho solto, no espaço da arma (rim na origem, ponta em -z)
  solto(p, esc = 1) { const b = this.m.skeleton.bones[{ rev: 12, winchester: 6, escopeta: 8 }[this.tipo]]; b.position.copy(p); b.rotation.set(0, 0, 0); b.scale.setScalar(Math.max(.0001, esc)); }
  // centro da câmara i no espaço da arma
  camara(i, out) { this.m.skeleton.bones[0].updateMatrixWorld(true); this.m.skeleton.bones[i].getWorldPosition(out); return this.m.worldToLocal(out); }
}
