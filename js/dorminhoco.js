// O homem que dorme no quarto trancado do cabaré. Um boneco só, que fica sempre no cabaré mais perto de quem joga; o peito sobe e desce no ritmo do ronco.
import { THREE } from './geo.js'; import { charGeo, skinned, inversos, HB } from './models.js'; import { smooth } from './util.js';
const CICLO = 4.2;
export class Dorminhoco {
  constructor(j) { this.j = j; this.L = j.W.builds.filter(b => b.sono); this.t = 0; this.m = null; }
  monta() {
    const m = this.m = skinned(charGeo('dorminhoco', ''), HB, undefined, undefined, inversos('dorminhoco')), B = m.skeleton.bones, r = (i, x, y, z) => B[i].rotation.set(x, y, z); m.rotation.order = 'YXZ'; r(3, .22, .38, 0); r(4, -.13, 0, .55); r(5, .22, 0, .10); r(7, -.10, 0, -.66); r(8, .20, 0, .05); r(10, -.03, .34, .10); r(11, -.07, 0, 0); r(12, .50, 0, 0); r(13, -.02, -.30, -.17); r(14, -.08, 0, 0); r(15, .56, 0, 0); r(16, .5, 0, 0); r(17, .5, 0, 0); m.visible = false; this.j.S.add(m); return m;
  }
  update(dt, cam) {
    let b = null, d = 46; for (const q of this.L) { const e = Math.hypot(q.x - cam.x, q.z - cam.z); if (e < d) { d = e; b = q; } } if (!b) { if (this.m) this.m.visible = false; return; }
    const m = this.m || this.monta(), s = b.sono; m.visible = true; m.position.set(...s.p); m.rotation.set(Math.PI / 2, s.yaw, 0); const t0 = this.t; this.t = (this.t + dt) % CICLO; if (this.t < t0) this.ronca(s); this.ouve(s, cam); const a = smooth(.05, 1.6, this.t) * (1 - smooth(1.9, 3.7, this.t)), B = m.skeleton.bones; B[1].scale.set(1 + a * .02, 1, 1 + a * .13); B[2].scale.set(1 + a * .03, 1, (1 + a * .07) / (1 + a * .13)); B[3].scale.set(1 / (1 + a * .02) / (1 + a * .03), 1, 1 / (1 + a * .07)); B[3].rotation.x = .22 - a * .07;
  }
  // só se ouve do segundo andar (ou da sacada); quem desce no meio do ronco deixa de ouvir
  la(s, c) { return c.y > s.p[1] - .15 && c.y < s.p[1] + 3.5 && Math.hypot(c.x - s.p[0], c.z - s.p[2]) < 17; }
  ouve(s, cam) { this.cam = cam; if (this.som && !this.la(s, cam)) { this.som.parar?.(.3); this.som = null; } }
  ronca(s) { const a = this.j.audio; if (a.dura('ronco') && this.cam && this.la(s, this.cam)) this.som = a.tocar('ronco', { x: s.p[0], y: s.p[1] + .3, z: s.p[2] }); }
  // alguém na frente da porta trancada?
  porta(a) { return this.L.some(b => Math.hypot(a.x - b.sono.porta[0], a.z - b.sono.porta[2]) < 1.7 && Math.abs(a.y - b.sono.porta[1]) < 1.2); }
  *aquecer() { if (!this.L.length) return; const m = this.m || this.monta(); m.visible = true; yield [m]; m.visible = false; }
  destruir() { if (this.m) this.j.S.remove(this.m); }
}
