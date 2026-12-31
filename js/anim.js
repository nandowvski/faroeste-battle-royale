// Animação procedural com cinemática inversa nos braços. As mesmas ações (recarregar, beber,
// enfaixar, arremessar...) valem em 1ª e 3ª pessoa; só mudam os pontos-alvo das mãos.
import { THREE } from './geo.js'; import { CHARMAT } from './render.js';
import { clamp, damp, lerp, smooth } from './util.js';
import { SEG } from './data.js';
import { HB, QB, charGeo, horseGeo, skinned, weaponGeo, itemGeo } from './models.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ');
const qe = (q, x, y, z) => q.setFromEuler(E.set(x, y, z)), UA = .29, FA = .26, M4 = new THREE.Matrix4();
const a = V(), b = V(), c = V(), d = V(), e = V(), f = V(), q1 = Q(), q2 = Q(), q3 = Q();
const RX90 = qe(Q(), Math.PI / 2, 0, 0), LFORE = Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(0, 1, 0), V(0, 0, 1), V(1, 0, 0)));

export class Rig {
  constructor(char, hat, { fp = false, jacket = '', gear = '' } = {}) {
    this.fp = fp; this.char = char; this.group = new THREE.Group(); this.look(hat, jacket, gear);
    this.held = new THREE.Mesh(itemGeo('cantil'), CHARMAT); this.held.visible = false; this.held.castShadow = !fp; this.held.frustumCulled = false; this.group.add(this.held);
    if (!fp) { this.back = new THREE.Mesh(itemGeo('cantil'), CHARMAT); this.back.visible = false; this.back.position.set(-.02, .12, .2); this.back.rotation.set(1.15, Math.PI / 2, 0, 'YXZ'); this.back.rotation.set(0, 0, 0); this.back.quaternion.setFromEuler(new THREE.Euler(-Math.PI / 2 + .25, .0, .55, 'ZXY')); this.mesh.skeleton.bones[2].add(this.back); }
    this.ph = 0; this.hp = V(0, 1, 0); this.hq = Q(); this.first = true; this.b = { crouch: 0, aim: 0, ads: 0, ride: 0, down: 0, dead: 0, run: 0, air: 0, yaw: 0 }; this.t = Math.random() * 9; this.flinch = 0;
  }
  look(hat, jacket = '', gear = '') {
    this.lk = [hat, jacket, gear]; const g = charGeo(this.char, hat, jacket.split('-')[0], this.fp, gear.replace(/\d/g, ''), this.lod || 0); if (this.mesh) { this.mesh.geometry = g; return; }
    this.mesh = skinned(g, HB); this.mesh.castShadow = !this.fp; this.group.add(this.mesh);
  }
  setLod(l) { if (l === (this.lod || 0)) return; this.lod = l; this.look(...this.lk); }
  hold(key, geo) { if (this.key === key) return; this.key = key; this.held.visible = !!geo; if (geo) this.held.geometry = geo; }
  // braço por dois ossos. side 1 = direito
  arm(side, T, hand, pole, w = 1) {
    const B = this.mesh.skeleton.bones, i = side > 0 ? 4 : 7, z = side > 0 && this.ombro || 0, S = a.set(side * .2 + .09 * z, .2 - .1 * z, .3 * z).applyQuaternion(this.cq).add(this.cp); const D = b.subVectors(T, S); let L = clamp(D.length(), .12, UA + FA - .004); D.normalize();
    const ca = clamp((UA * UA + L * L - FA * FA) / (2 * UA * L), -1, 1), P = c.copy(pole).addScaledVector(D, -pole.dot(D)).normalize(), up = d.copy(D).multiplyScalar(ca).addScaledVector(P, Math.sqrt(1 - ca * ca)); // direção do braço
    const el = e.copy(S).addScaledVector(up, UA), fd = f.copy(S).addScaledVector(D, L).sub(el).normalize(), hx = a.crossVectors(up, fd); if (hx.lengthSq() < 1e-6) hx.set(1, 0, 0).applyQuaternion(this.cq); hx.normalize();
    const mk = (dir, out) => { const y = c.copy(dir).negate(), z = b.crossVectors(hx, y); return out.setFromRotationMatrix(M4.makeBasis(hx, y, z)); };
    const u = mk(up, q1), inv = q3.copy(this.cq).invert(); const uq = q2.copy(inv).multiply(u); B[i].quaternion.copy(uq);
    const uw = u.clone(), fw = mk(fd, Q()); B[i + 1].quaternion.copy(uw.invert()).multiply(fw); if (hand) B[i + 2].quaternion.copy(fw.clone().invert()).multiply(hand); else B[i + 2].quaternion.identity();
  }
  update(dt, p) {
    const B = this.mesh.skeleton.bones, s = this.b, fp = this.fp; this.t += dt; const k = this.first ? 1e3 : 12; this.first = false;
    s.crouch = damp(s.crouch, p.crouch ? 1 : 0, k, dt); s.aim = damp(s.aim, p.aim ? 1 : 0, 16, dt); s.ads = damp(s.ads, p.ads ? 1 : 0, 15, dt); s.ride = damp(s.ride, p.ride ? 1 : 0, 9, dt); s.down = damp(s.down, p.down ? 1 : 0, 7, dt); s.dead = damp(s.dead, p.dead ? 1 : 0, 6, dt); s.air = damp(s.air, p.air ? 1 : 0, 12, dt); s.run = damp(s.run, p.run ? 1 : 0, 9, dt); this.flinch = damp(this.flinch, 0, 9, dt);
    const sp = p.speed || 0; const back = !fp && (p.mz ?? -1) > .35 ? -1 : 1; this.ph += dt * back * (sp < .1 ? 0 : 4.2 + sp * 1.55); const A = this.A = damp(this.A || 0, (fp ? 1 : 1.12) * Math.sqrt(clamp(sp / 5.5, 0, 1)) * (fp ? .78 : .7), 10, dt), ph = this.ph;
    { const y = this.group.rotation.y, g = Math.max(dt, .001), dy = Math.atan2(Math.sin(y - (this.yA ?? y)), Math.cos(y - (this.yA ?? y))); this.yA = y; this.tr = damp(this.tr || 0, clamp(dy / g, -5, 5), 7, dt); this.ac = damp(this.ac || 0, clamp((sp - (this.spA ?? sp)) / g, -14, 14), 6, dt); this.spA = sp; const gy = this.group.position.y; this.vv = damp(this.vv || 0, dt > 0 ? clamp((gy - (this.gyA ?? gy)) / g, -9, 9) : 0, 22, dt); this.gyA = gy; if (p.air) this.voo = (this.voo || 0) + dt; else { if (this.voo > .15) this.cai = Math.min(.8, .3 + this.voo * .5); this.voo = 0; } this.cai = damp(this.cai || 0, 0, 6, dt); }
    const act = p.act, u = act ? clamp(act.t / act.d, 0, 1) : 0, kn = act?.k === 'revive' ? 1 : 0;
    if (!fp) {
      const mx = p.mx ?? 0, ty = p.ride ? clamp(p.hy || 0, -2, 2) : sp > .2 ? clamp(-mx * back, -1, 1) * .75 : 0; s.yaw = damp(s.yaw, ty, 9, dt);
      const cr = Math.max(s.crouch, kn, this.cai * .6), nr = (1 - s.ride) * (1 - s.dead) * (1 - s.down), yn = (1 - s.dead) * (1 - s.down), C = Math.cos, Sn = Math.sin, fir = 1 - s.aim * .55, qt = (1 - clamp(A * 3, 0, 1)) * nr * (1 - cr), ps = Sn(this.t * .42) * qt * fir;
      // bacia: gira com a perna que avança, cai do lado que está no ar e desloca o peso para o pé de apoio
      const pY = Sn(ph) * A * .3 * nr, pR = (-C(ph) * A * .13 + ps * .05) * nr, pX = (-C(ph) * A * .045 + ps * .028) * nr, vira = clamp(this.tr * sp * .012, -.16, .16) * nr, ace = clamp(this.ac * .016, -.12, .14) * nr + s.air * nr * (this.vv > 0 ? -.1 : .2) * Math.min(1, Math.abs(this.vv) / 4), run = s.run;
      const lean = -(A * .16 * back + run * .16 + ace) * nr - cr * .22, L = this.L = this.L || [{}, {}]; let ap = 0;
      for (const [n, o] of [[0, 0], [1, Math.PI]]) { // ciclo da passada: calcanhar, apoio, impulso e balanço
        const w = ph + o, l = L[n], sd = n ? -1 : 1, bal = Math.max(0, C(w + .5)) ** 1.3, car = Math.max(0, C(w - 2.25)) ** 3, imp = Math.max(0, C(w - 4.5)) ** 4; l.th = Sn(w) * A * (Sn(w) > 0 ? 1.05 : .85) + bal * A * .28 + cr * 1.05 + run * A * .1; l.sh = -(bal * A * lerp(1.5, 2.15, run) + car * A * lerp(.42, .75, run) + cr * 1.75 + .07); const est = 1 - clamp(bal * 2.2, 0, 1); l.pe = lerp(-.3 * A, -(l.th + l.sh), est) - imp * A * .75 + Math.max(0, C(w - 1.5)) ** 6 * A * .3;
        const a = l.th, b = a + l.sh, g = b + l.pe; ap = Math.max(ap, .44 * C(a) + .42 * C(b) + Math.max(.06, .05 * C(g) + .15 * Sn(-g))); }
      const hy = lerp(lerp(lerp(.03 + ap + Sn(ph) ** 2 * run * A * .09, .95, s.ride), .95, s.air * .5 * nr), .14, s.dead);
      this.hipP = this.hipP || V(); this.hipP.set(pX, hy, 0); qe(this.hipQ = this.hipQ || Q(), lerp(lean * .4, 1.45, s.dead), s.yaw * yn + pY, pR + vira * .5); B[0].position.copy(this.hipP); B[0].quaternion.copy(this.hipQ);
      const pt = (p.pitch || 0) * nr, br = Math.sin(this.t * 1.7) * .02, tw = -s.yaw * yn, cY = Sn(ph - .4) * A * .3 * nr * fir, cR = C(ph - .55) * A * .1 * nr * fir - ps * .05, bal2 = Sn(ph * 2 - .7) * A * .06 * nr, lag = clamp(this.tr * -.035, -.16, .16) * nr;
      qe(B[1].quaternion, lean * .3 + pt * .18 + br + bal2, tw * .5 - pY * .7 - cY * .45 + lag, -pR * .8 + cR * .5 + vira * .4); qe(B[2].quaternion, lean * .3 + pt * .22 + this.flinch * .3 - br * .5 + bal2 * .7, tw * .5 + (p.type === 'long' && p.weapon ? -.28 * s.aim : 0) - pY * .3 - cY * .55 + lag, -pR * .2 + cR * .6 + vira * .3);
      this.cq = this.cq || Q(); this.cp = this.cp || V(); const sq = q1.copy(this.hipQ).multiply(B[1].quaternion); this.tc = cY; this.cp.set(0, .12, 0).applyQuaternion(this.hipQ).add(this.hipP).add(a.set(0, .2, 0).applyQuaternion(sq)); this.cq.copy(sq).multiply(B[2].quaternion);
      const dr = act?.k === 'drink' ? smooth(.12, .25, u) * smooth(1, .85, u) : 0; qe(B[3].quaternion, pt * .55 - lean * .75 + dr * .38 - (act?.k === 'reload' ? .28 * smooth(0, .15, u) * smooth(1, .85, u) : 0) - Sn(ph * 2 - 1.5) * A * .07 * nr + s.dead * -.1, (p.type === 'long' && p.weapon ? .28 * s.aim : 0) + (sp < .3 && !p.aim ? Math.sin(this.t * .5) * .18 : 0) + cY * .75 - lag * 1.4, -cR * .8 - vira * .9 + Sn(ph - 1.2) * A * .05 * nr * fir + (p.type === 'long' && s.ads > .3 ? -.13 * s.ads : 0));
      for (const [o, i] of [[0, 10], [Math.PI, 13]]) {
        const sd = i === 10 ? 1 : -1, l = L[i === 10 ? 0 : 1]; let th = l.th, sh = l.sh, zz = sd * (.035 + qt * .03) - pR - vira * .5;
        if (kn) { th = i === 10 ? 1.35 : .1; sh = i === 10 ? -1.5 : -1.75; } { const sb = clamp(this.vv / 4.5, 0, 1), ds = clamp(-this.vv / 5, 0, 1), mid = 1 - Math.max(sb, ds); th = lerp(th, i === 10 ? 1.12 * sb + 1.0 * mid + .48 * ds : -.38 * sb + .42 * mid + .16 * ds, s.air); sh = lerp(sh, i === 10 ? -1.45 * sb - 1.5 * mid - .62 * ds : -.55 * sb - 1.25 * mid - .4 * ds, s.air); } th = lerp(th, 1.12, s.ride); sh = lerp(sh, -1.2, s.ride); zz = lerp(zz, sd * .48, s.ride);
        th = lerp(th, i === 10 ? .1 : .4, s.dead); sh = lerp(sh, i === 10 ? -.15 : -.8, s.dead); zz = lerp(zz, sd * .16, s.dead);
        const pl = lerp(lerp(l.pe, clamp(-(th + sh) * .8, -.6, .6), Math.max(s.ride, kn)), this.vv > 0 ? -.7 : .18, s.air); qe(B[i].quaternion, th - lean * .4 * nr, -pY * .9, zz); qe(B[i + 1].quaternion, sh, 0, 0); qe(B[i + 2].quaternion, clamp(pl, -.75, .75) * (1 - s.dead), 0, 0);
      }
      if (s.down > .01 && s.dead < .99) this.caido(dt, p, sp, s.down * (1 - s.dead));
    } else { this.cp = this.cp || V(); this.cq = this.cq || Q(); { const z = damp(this.fz ?? .1, p.weapon && p.type === 'long' ? -.12 : .06, 14, dt); this.fz = z; this.cp.set(0, -.41 + s.ads * .05, z); this.cq.identity(); B[0].position.set(0, -.73 + s.ads * .05, z); } }
    this.arms(dt, p, act, u, A, ph, sp);
  }
  // caído: de barriga para cima com a mão no ferimento, ou encolhido segurando a perna. Andando, se arrasta.
  caido(dt, p, sp, k) {
    const B = this.mesh.skeleton.bones, perna = p.dor === 1, mv = this.mv = damp(this.mv || 0, sp > .15 ? 1 : 0, 7, dt), t = this.t, e = Math.sin(this.ph * .62), mx = p.mx ?? 0, mz = p.mz ?? -1, alvo = perna ? Math.atan2(-mx, -mz) : Math.atan2(mx, mz);
    if (this.dy === undefined || k < .1) this.dy = 0; if (sp > .15) { const g = Math.atan2(Math.sin(alvo - this.dy), Math.cos(alvo - this.dy)); this.dy += g * (1 - Math.exp(-5 * dt)); }
    const D = this.D = this.D || { y: Q(), h: Q(), P: V(), q: Q() }, ang = Math.sin(t * 1.25), res = Math.sin(t * 2.3), pux = Math.max(0, e) * mv; qe(D.y, 0, this.dy, 0); let r;
    if (perna) { D.P.set(0, .37 + pux * .05 + res * .006, 0); qe(D.h, -.42 - pux * .12, 0, ang * .035); r = [[-.42 + res * .02, .1, ang * .04], [-.46 + res * .03, .08, 0], [.12 - pux * .3 + ang * .06, ang * .12, .1], [2.2 - mv * .35 + e * mv * .12, -.12, .12], [-2.02 + mv * .5 - e * mv * .2, 0, 0], [.25, 0, 0], [1.32 + e * mv * .35, .1, -.2], [-2.38 - e * mv * .15, 0, 0], [-.5, 0, 0]]; }
    else { D.P.set(0, .155 + pux * .035, 0); qe(D.h, 1.3 - pux * .06, 0, ang * .05 * (1 - mv)); const c = p.dor === 3; r = [[-.2 + res * .018, 0, ang * .05], [-.26 + res * .03 - mv * .12, 0, ang * .05], [(c ? -.12 : -.5) + ang * .07, ang * (c ? .3 : .16), c ? .16 : 0], [.95 + e * mv * .38 + ang * .05, -.1, .1], [-1.6 - e * mv * .45 - ang * .06, 0, 0], [.1, 0, 0], [.34 - e * mv * .42, .15, -.16], [-.36 + Math.min(0, e) * mv * .95 + res * .03, 0, 0], [-.35, 0, 0]]; }
    D.h.premultiply(D.y); this.hipP.lerp(D.P, k); this.hipQ.slerp(D.h, k); B[0].position.copy(this.hipP); B[0].quaternion.copy(this.hipQ); [1, 2, 3, 10, 11, 12, 13, 14, 15].forEach((i, n) => B[i].quaternion.slerp(qe(D.q, ...r[n]), k));
    const sq = q1.copy(this.hipQ).multiply(B[1].quaternion); this.cp.set(0, .12, 0).applyQuaternion(this.hipQ).add(this.hipP).add(a.set(0, .2, 0).applyQuaternion(sq)); this.cq.copy(sq).multiply(B[2].quaternion);
  }
  maosCaido(p) {
    const D = this.D, mv = this.mv, e = Math.sin(this.ph * .62), B = this.mesh.skeleton.bones, ap = Math.sin(this.t * 2.3) * .006, gira = v => v.applyQuaternion(D.y), W = sd => { if (p.dor === 1) { const q = Q().copy(this.hipQ).multiply(B[10].quaternion); return V(sd * .035, sd > 0 ? -.27 : -.35, -.115 - ap).applyQuaternion(q).add(V(.095, -.03, 0).applyQuaternion(this.hipQ)).add(this.hipP); } if (p.dor === 3) return V(sd * .06, .38, -.17 - ap).applyQuaternion(this.cq).add(this.cp); if (p.dor === 2) return V(sd * .035 + .03, sd > 0 ? .08 : .04, -.2 - ap).applyQuaternion(this.cq).add(this.cp); return V(sd * .035, sd > 0 ? .2 : .235, -.2 - ap).applyQuaternion(this.hipQ).add(this.hipP); };
    const polo = sd => gira(p.dor === 1 ? V(sd, -.5, .3) : V(sd, .25, -.35)); this.arm(1, W(1), null, polo(1)); const chao = p.dor === 1 ? gira(V(-.27, .05, -.52 + e * .14)).add(V(this.hipP.x, 0, this.hipP.z)) : gira(V(-.42, .05, .18 - e * .14)).add(V(this.cp.x, 0, this.cp.z)); this.arm(-1, W(-1).lerp(chao, mv), null, polo(-1));
  }
  arms(dt, p, act, u, A, ph, sp) {
    const fp = this.fp, s = this.b, sg = SEG[act?.k], segura = !!sg, k = segura ? 'throw' : act?.k, W = p.weapon, long = p.type === 'long', o = this.o = this.o || { p: V(), q: Q(), R: V(), L: V() }; if (segura) u = .1 + Math.sin(this.t * 2) * .01; const pv = fp ? V() : V(0, 1.5 - s.crouch * .33 + (k === 'revive' ? -.33 : 0), -s.crouch * .1), pq = fp ? Q() : qe(Q(), p.pitch || 0, 0, 0), base = v => fp ? v : v.applyQuaternion(pq).add(pv); const abs = (x, y, z) => fp ? V(x, y, z) : V(x, y - s.crouch * .33, z);
    const B = this.mesh.skeleton.bones, poleR = V(fp ? .55 : lerp(.18, .55, s.aim), -1, .25), poleL = V(-.55, -1, .25), swing = Math.sin(ph) * A;
    if (fp) { const z = this.ombro = long && W && !['drink', 'bandage', 'come', 'throw', 'revive', 'mapa'].includes(k) ? 1 : 0; (this.b4 ||= B[4].position.clone()); B[4].position.copy(this.b4).add(V(.09 * z, -.1 * z, .3 * z)); } // em primeira pessoa o ombro direito recua: o braço vem de trás e não atravessa a coronha
    const item = k === 'drink' ? 'cantil' : k === 'bandage' ? 'bandagem' : k === 'come' ? 'bife' : k === 'throw' && u < .55 ? sg || 'dinamite' : null;
    if (s.dead > .3 || s.down > .4) { this.hold(''); const g = this.cp; if (s.dead > .3) { this.arm(1, V(g.x + .5, .06, g.z + .1), null, V(0, 1, .4)); this.arm(-1, V(g.x - .42, .06, g.z - .22), null, V(0, 1, .4)); } else if (fp) { const m = sp > .15 ? 1 : 0, e = Math.sin(this.t * 3.4), r = Math.sin(this.t * 2.3) * .006; this.arm(1, V(.03, -.3 + r, -.36), null, V(1, -.3, 0)); this.arm(-1, m ? V(-.24, -.3 + Math.max(0, e) * .05, -.52 + e * .14) : V(-.07, -.325 + r, -.33), null, V(-1, -.3, 0)); } else this.maosCaido(p); return; }
    if (item) {
      this.hold(item, itemGeo(item)); const P = V(), q = Q(); let R = null, L = null; const io = smooth(0, .16, u) * smooth(1, .88, u);
      if (k === 'come') { const g = Math.max(0, Math.sin(u * Math.PI * 2 * 5)) * io, m = fp ? V(.05, -.2 + g * .045, -.42 + g * .05) : V(.04, 1.57 - s.crouch * .33 + g * .03, -.27 + this.cp.z), st = fp ? V(.2, -.45, -.3) : V(.24, 1 - s.crouch * .33, -.1); P.lerpVectors(st, m, io); qe(q, lerp(0, fp ? .75 : .5, io) + g * .25, .25, 0); R = V(.09, -.06, .06).applyQuaternion(q).add(P); if (fp) L = V(-.2, -.5, -.25); }
      else if (k === 'drink') {
        const gulp = Math.sin(u * 34) * .008 * io, m = fp ? V(.02, -.2 + gulp, -.52) : V(.0, 1.695 + gulp, -.275).add(V(0, -s.crouch * .33, this.cp.z)), st = fp ? V(.2, -.4, -.3) : V(.24, 1.0 - s.crouch * .33, -.1); P.lerpVectors(st, m, io); qe(q, lerp(.1, fp ? 1.05 + Math.sin(u * 17) * .06 : 1.78 + Math.sin(u * 17) * .06, io), 0, lerp(-.2, .12, io)); R = V(.075, -.07, .0).applyQuaternion(q).add(P).add(V(.02, -.03, 0)); if (fp) { const cap = smooth(.02, .1, u) * smooth(.2, .14, u); L = V(-.2, -.45, -.25).lerp(V(-.05, -.12, -.3), cap); }
      } else if (k === 'bandage') {
        const w = u * Math.PI * 2 * 5, c = fp ? V(-.02, -.12, -.46) : abs(-.05, 1.2, -.33); L = fp ? V(.09, -.11, -.47) : abs(.05, 1.2, -.34); L.lerp(fp ? V(-.2, -.5, -.2) : abs(-.24, .95, -.05), 1 - io); P.copy(c).add(V(Math.sin(w * .5) * .04, Math.cos(w) * .085, Math.sin(w) * .085)); P.lerp(fp ? V(.25, -.45, -.25) : abs(.26, .95, -.05), 1 - io); qe(q, w, 0, Math.PI / 2); R = P.clone().add(V(.07, -.03, .05));
      } else { const w = smooth(0, .3, u), r = smooth(.32, .55, u); P.copy(fp ? V(.22, -.3, -.3) : abs(.26, 1.2, -.2)).lerp(fp ? V(.25, .02, -.3) : abs(.36, 1.78, .16), w).lerp(fp ? V(.1, .05, -.6) : abs(.14, 1.7, -.55), r); qe(q, -.4 + r * 1.2, 0, 0); if (segura && fp) { P.set(.19, -.2 + Math.sin(this.t * 2) * .004, -.58); qe(q, -.25, .3, -.15); } R = P.clone().add(V(.03, -.05, .03)); if (fp) L = segura ? V(-.24, -.55, -.2) : V(-.2, -.2, -.45).lerp(V(-.24, -.5, -.2), r); }
      this.held.position.copy(P); this.held.quaternion.copy(q); this.arm(1, R, null, poleR); if (L) this.arm(-1, L, null, k === 'bandage' ? V(-1, -.7, 0) : poleL); else this.free(-1, swing, s); o.set = 0; return;
    }
    if (k === 'throw') { this.hold(''); this.arm(1, fp ? V(.1, -.1, -.6).lerp(V(.25, -.5, -.2), smooth(.6, 1, u)) : abs(.12, 1.55, -.5).lerp(abs(.26, .95, 0), smooth(.6, 1, u)), null, poleR); fp ? this.arm(-1, V(-.24, -.55, -.2), null, poleL) : this.free(-1, swing, s); return; }
    if (k === 'revive') { this.hold(''); const pr = Math.abs(Math.sin(u * 40)) * .05; for (const sd of [1, -1]) this.arm(sd, fp ? V(sd * .08, -.2 - pr, -.5) : V(sd * .08, .42 - pr, -.42), null, V(sd, 0, .4)); return; }
    if (k === 'mapa') { this.hold(''); for (const sd of [1, -1]) { const lh = qe(Q(), 1.35, sd * .35, sd * -.35); fp ? this.arm(sd, V(sd * .385, -.17, -.46), lh, V(sd * .8, -1, .3)) : this.arm(sd, abs(sd * .2, 1.22, -.36), null, V(sd * .6, -1, .2)); } return; }
    if (!W) { this.hold(''); if (k === 'whistle') this.arm(-1, fp ? V(-.13, -.27, -.42) : abs(0, 1.6, -.15), null, poleL); else fp ? this.arm(-1, V(-.26, -.6, -.1 + swing * .1), null, poleL) : this.free(-1, swing, s); if (p.ride) this.arm(1, fp ? V(.05, -.4, -.4) : V(.06, 1.12, -.36), null, poleR); else fp ? this.arm(1, V(.26, -.6, -.1 - swing * .1), null, poleR) : this.free(1, -swing, s); return; }
    // ---- arma na mão ----
    this.hold('w' + W + p.skin, weaponGeo(W, p.skin, this.lod)); const hip = p.type === 'rev' ? (fp ? V(.155, -.175, -.4) : V(.12, .06, -.47)) : fp ? V(.13, -.175, -.25) : V(.1, -.03, -.37), hq = Q(), rifle = p.wt === 'rifle', P = V(), q = Q();
    if (fp) { const ax = p.type === 'rev' ? V(0, -.0865, -.4) : V(0, rifle ? -.0945 : p.wt === 'escopeta' ? -.092 : -.0975, -.17); hip.lerp(ax, s.ads); const sw = 1 - s.ads * .85, bw = clamp(sp / 5, 0, 1.2) * sw; P.copy(hip).add(V(Math.sin(ph * .5) * .011 * bw + Math.sin(this.t * 1.1) * .0016 * sw - (p.swayX || 0) * sw, -Math.abs(Math.cos(ph * .5)) * .013 * bw + Math.sin(this.t * 1.6) * .002 * sw - (p.swayY || 0) * sw, 0)); qe(q, 0, .02 * (1 - s.ads) - (p.swayX || 0) * 1.4 * sw, -(p.swayX || 0) * 1.2 * sw); if (s.run > .02 && !act) { P.lerp(long ? V(.05, -.22, -.3) : V(.2, -.3, -.3), s.run); q.slerp(qe(hq, long ? .25 : -.55, long ? .85 : .1, .1), s.run); } }
    else {
      const lo = long ? V(.12, -.33, -.26) : V(.25, -.44, -.12), lq = long ? qe(Q(), -.42, .75, .1) : qe(Q(), -1.0, .08, 0), rn = s.run * (1 - s.aim); if (long) { lo.lerp(V(.06, -.24, -.29), rn); lq.slerp(qe(hq, .55, .95, .1), rn); } const sl = Math.sin(ph - .35) * A; if (long) { lo.x += sl * .05; lo.z += sl * .045; lq.multiply(qe(hq, Math.sin(ph * 2 - 1) * A * .06, 0, sl * .12)); lo.applyAxisAngle(V(0, 1, 0), -(this.tc || 0) * .8); } else { lo.z += sl * .34; lo.y += Math.max(0, -sl) * .16 + Math.max(0, sl) * .05; lo.x += sl * .05; lq.multiply(qe(hq, -sl * .5, 0, 0)); } lo.y += s.air * (this.vv > 0 ? .05 : .15); lo.x += this.cp.x; lo.z += this.cp.z * .5; lo.y += 1.5 + (this.cp.y - 1.27) - (p.ride ? 0 : 0); hip.y += long ? .02 : .04; const ap = hip.applyQuaternion(pq).add(pv).add(V(0, 0, this.cp.z * .8)); P.copy(lo).lerp(ap, s.aim); q.copy(lq).slerp(pq, s.aim);
    }
    const kick = p.kick || 0; { const kv = V(0, kick * (fp ? .012 : .02), kick * (fp ? .055 : .06)).applyQuaternion(q); P.add(kv); q.multiply(qe(hq, kick * (p.type === 'rev' ? .28 : .1), 0, kick * .03)); }
    let Lh = null, rot = 0; const lw = V();
    if (this.bala) this.bala.visible = false;
    if (k === 'reload') { // arma tomba para o lado, a mão vai ao cinto, traz cada bala e empurra; no fim, fecha com um tranco
      const rv = p.type === 'rev', esc = p.wt === 'escopeta', n = rv ? 6 : esc ? 2 : rifle ? 4 : 5, io = smooth(0, .13, u) * smooth(1, .9, u), t0 = rv ? .27 : .18, t1 = .82, on = u > t0 && u < t1, fr = on ? (u - t0) / (t1 - t0) * n % 1 : 0, go = on ? smooth(0, .42, fr) * (1 - smooth(.62, 1, fr)) : 0, tr = on ? Math.sin(clamp((fr - .4) / .2, 0, 1) * Math.PI) : 0, solta = rv || esc ? smooth(.1, .17, u) * smooth(.28, .2, u) : 0, fecha = smooth(t1, t1 + .05, u) * smooth(t1 + .14, t1 + .06, u);
      P.lerp(fp ? (long ? V(.055, -.185, -.31) : V(.05, -.15, -.385)) : (long ? V(.1, 1.2, -.33) : V(.07, 1.27, -.37)).add(V(0, -s.crouch * .33, 0)), io); q.slerp(long ? qe(hq, esc ? -.32 : .26, .34, .6) : qe(hq, .5, .34, .42), io);
      q.multiply(qe(hq, solta * (rv ? 1.05 : -.25) - fecha * .3 + tr * .035, Math.sin(u * 17) * .02 * io, tr * .07 - fecha * .45)); P.add(V(-fecha * .012, solta * .05 - tr * .01 + fecha * .02, tr * .012));
      const gate = V(-.012, long ? .0 : .03, long ? -.07 : -.06).applyQuaternion(q).add(P).add(V(-.05, -.045, .03)), cinto = fp ? V(-.13, -.47, -.2) : abs(-.13, .97, -.14), sup = long ? V(-.03, -.03, fp ? -.24 : -.3).applyQuaternion(q).add(P) : V(-.055, -.07, .01).add(P);
      if (on) { lw.lerpVectors(cinto, gate, go).add(V(-.05, .015, -.02).multiplyScalar(Math.sin(go * Math.PI))); lw.add(V(.006, .004, -.004).multiplyScalar(tr)); } else lw.lerpVectors(sup, cinto, u < t0 ? smooth(t0 * .55, t0, u) : smooth(t1 + .07, t1, u)); Lh = lw;
      if (on && fr > .05 && fr < .56) { if (!this.bala) { const g = new THREE.CylinderGeometry(.0068, .0068, .036, 8).rotateX(Math.PI / 2); this.bala = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color: 0xe0a948 })); this.bala.frustumCulled = false; this.group.add(this.bala); } const z = esc ? 1.9 : long ? 1.25 : 1; this.bala.material.color.setHex(esc ? 0xb8402c : 0xe0a948); this.bala.scale.set(z, z, z); this.bala.visible = true; this.bala.quaternion.copy(q); this.bala.position.copy(lw).add(V(.045, .05, -.03)); }
      if (long && !esc) rot = Math.sin(clamp((u - .84) / .11, 0, 1) * Math.PI) * .8;
    } else if (k === 'cycle' && long) { rot = Math.sin(u * Math.PI); q.multiply(qe(hq, rot * (rifle ? .05 : .11), 0, rot * .1)); P.y -= rot * .015; }
    else if (k === 'draw') { const w = 1 - smooth(0, 1, u); P.lerp(fp ? V(.22, -.45, -.18) : long ? V(.2, 1.65, .12) : V(.24, .98, -.02), w); q.slerp(qe(hq, long ? 1.2 : -1.2, 0, 0), w); }
    else if (k === 'pickup') { Lh = lw.copy(fp ? V(-.1, -.45, -.35) : V(-.12, .7, -.42)); }
    else if (k === 'whistle') Lh = lw.copy(fp ? V(-.13, -.27, -.42) : abs(0, 1.6, -.15));
    else if (k === 'bate') { const g = Math.abs(Math.sin(u * Math.PI * 3)), e = smooth(0, .12, u) * smooth(1, .88, u); Lh = lw.copy(fp ? V(-.24, -.5, -.2) : abs(-.24, 1.05, -.1)).lerp(fp ? V(-.2, -.42 + g * .24, -.62) : V(-.36, .86 + g * .42, .3), e); } // tapas no cavalo
    else if (k === 'empina') Lh = lw.copy(fp ? V(-.12, -.42, -.5) : abs(-.07, 1.2, -.42)); // firme na rédea
    let sp2 = p.type === 'rev' ? (k === 'draw' ? smooth(.25, .95, u) : p.spin || 0) : 0;
    if (sp2 > 0 && sp2 < 1) { const pv2 = V(0, .012, -.045), h = hq.setFromAxisAngle(V(1, 0, 0), sp2 * Math.PI * 2), Q2 = q.clone().multiply(h); this.held.quaternion.copy(Q2); this.held.position.copy(P).add(pv2.clone().applyQuaternion(q)).sub(pv2.applyQuaternion(Q2)); }
    else { this.held.position.copy(P); this.held.quaternion.copy(q); }
    const rh = q2.copy(q).multiply(RX90).clone(), wr = V(0, long ? 0 : -.012, long ? .035 : .012).applyQuaternion(q).add(P).sub(V(-.022, -.055, 0).applyQuaternion(rh)); if (rot && !rifle) wr.add(V(0, -.05 * rot, .02 * rot)); if (rot && rifle) wr.add(V(.03 * rot, .04 * rot, .05 * rot)); this.arm(1, wr, rh, poleR);
    if (Lh) this.arm(-1, Lh, null, poleL);
    else if (long) { const lh = q.clone().multiply(LFORE); this.arm(-1, V(0, .028, fp ? -.3 : -.36).applyQuaternion(q).add(P).sub(V(.03, -.05, 0).applyQuaternion(lh)), lh, poleL); }
    else if (p.ride && !fp) this.arm(-1, V(-.06, 1.12, -.36), null, poleL);
    else if (s.ads > .25 || (fp && !p.ride && !s.run > .3)) { const lh = rh.clone(); this.arm(-1, V(-.004, -.045, -.0).applyQuaternion(q).add(P).sub(V(.036, -.05, .0).applyQuaternion(lh)), lh, poleL); }
    else fp ? this.arm(-1, V(-.26, -.6, -.1), null, poleL) : this.free(-1, swing, s);
  }
  free(side, sw, s) { // braço solto: ombro, cotovelo e punho atrasados um do outro
    const B = this.mesh.skeleton.bones, i = side > 0 ? 4 : 7, A = this.A || 0, f = -side, a = Math.sin(this.ph - .3) * f, b = Math.sin(this.ph - .95) * f, c = Math.sin(this.ph - 1.5) * f, r = s.run, id = Math.sin(this.t * .9 + side) * .03 * (1 - Math.min(1, A * 3)); const sb = s.air * clamp(this.vv / 4.5, 0, 1), ds = s.air * clamp(.35 - this.vv / 5, 0, 1); qe(B[i].quaternion, (a * A * lerp(.95, 1.25, r) - r * .15 + id) * (1 - s.air) + sb * 1.15 + ds * .55, a * A * -.18 * side, side * (.09 + sb * .35 + ds * 1.05 + r * .06 - a * A * .1)); qe(B[i + 1].quaternion, .24 + r * .95 + (b * .5 + .5) * A * lerp(.95, .8, r), 0, side * -.06); qe(B[i + 2].quaternion, c * A * .35 + .08, 0, 0); }
}

export class HorseRig {
  constructor(coat) { this.group = new THREE.Group(); this.mesh = skinned(horseGeo(coat), QB); this.coat = coat; this.group.add(this.mesh); this.ph = 0; this.t = Math.random() * 9; this.sp = 0; this.dead = 0; this.g = 0; }
  setLod(l) { if (l === (this.lod || 0)) return; this.lod = l; this.mesh.geometry = horseGeo(this.coat, l); }
  update(dt, p) {
    const B = this.mesh.skeleton.bones; this.t += dt; this.sp = damp(this.sp, p.speed, 8, dt); const v = this.sp, gal = smooth(7, 10, v), A = clamp(v / 6, 0, 1) * lerp(.42, .72, gal); this.ph += dt * (v < .15 ? 0 : lerp(3.2 + v * 1.25, 6.6 + v * .5, gal)); const ph = this.ph; this.dead = damp(this.dead, p.dead ? 1 : 0, 5, dt); { const m = this.bo = damp(this.bo || 0, p.boca || 0, 22, dt), v = Math.sin(this.t * 34) * m; qe(B[16].quaternion, -(m * .5 + v * .035), 0, v * .03); qe(B[17].quaternion, m * .42 + v * .07, 0, Math.sin(this.t * 27) * m * .06); B[17].position.y = -.329 + m * .012; const w = this.ma = p.graze && !p.boca ? Math.max(0, Math.sin(this.t * 7)) * .13 * this.g : 0; if (w > .01) { qe(B[16].quaternion, -w, Math.sin(this.t * 3.5) * .06, 0); } } this.g = damp(this.g, p.graze && v < .3 ? 1 : 0, 2, dt); const D = this.dead;
    const bob = Math.sin(ph + .6) * A * (.05 + gal * .07); B[0].position.y = lerp(1.2 + bob, .3, D); qe(B[0].quaternion, Math.sin(ph) * gal * .075 * (1 - D), 0, D * 1.5 + (p.turn || 0) * -.05 * clamp(v / 8, 0, 1));
    qe(B[1].quaternion, -Math.sin(ph) * (A * .1 + gal * .1) - gal * .3 - this.g * 1.15 - D * .5 + Math.sin(this.t * .8) * .03, (p.turn || 0) * .25, 0); qe(B[2].quaternion, Math.sin(ph) * A * .08 + gal * .28 + this.g * .5 + Math.sin(this.t * 1.1) * .04, (p.turn || 0) * .15 + Math.sin(this.t * .37) * .12 * (1 - A), 0);
    qe(B[3].quaternion, gal * .75 + Math.sin(ph) * A * .12, 0, Math.sin(this.t * 2.1) * (.12 + A * .1));
    // no ar: patas da frente recolhidas na subida e esticadas na descida; empinado: patadas no ar
    const ar = this.ar = damp(this.ar || 0, p.ar ? 1 : 0, 14, dt), de = this.de = damp(this.de || 0, p.vy < 0 ? 1 : 0, 9, dt), em = p.emp || 0; this.po = p.pouso || 0; if (ar > .01 || em > .01 || this.po > 0 || p.boca > .01) { B[0].position.y -= Math.sin(Math.min(1, this.po) * Math.PI) * .13; q1.copy(B[1].quaternion); qe(q2, lerp(.12, -.3, de) * ar + em * .12 + (p.boca || 0) * em * .1, Math.sin(this.t * 5) * em * .05, 0); B[1].quaternion.copy(q1.multiply(q2)); q1.copy(B[2].quaternion); qe(q2, lerp(-.1, .3, de) * ar - em * .45 + (p.boca || 0) * (.32 + Math.sin(this.t * 30) * .02), Math.sin(this.t * 6) * em * .08, 0); B[2].quaternion.copy(q1.multiply(q2)); q1.copy(B[3].quaternion); qe(q2, ar * .7 + em * .4, 0, 0); B[3].quaternion.copy(q1.multiply(q2)); }
    const off = gal > .5 ? [0, .7, 3.5, 4.1] : v > 3.4 ? [0, Math.PI, Math.PI, 0] : [0, Math.PI, 4.7, 1.57];
    [4, 7, 10, 13].forEach((i, n) => { const w = ph + off[n], S = Math.sin(w) * A, lift = Math.max(0, Math.cos(w)) * A, fr = n < 2; qe(B[i].quaternion, (S + lift * .25) * (1 - D) + (fr ? .06 : 0) * D, 0, D * .1); if (fr) { qe(B[i + 1].quaternion, -lift * 1.9 * (1 - D) - D * .5, 0, 0); qe(B[i + 2].quaternion, -lift * .9, 0, 0); } else { qe(B[i + 1].quaternion, (-lift * 1.2 + Math.min(0, S) * -.2) * (1 - D) - D * .3, 0, 0); qe(B[i + 2].quaternion, lift * .6, 0, 0); }
      if (ar > .01 || em > .01) { const k = Math.max(ar, em), sd = n % 2 ? 1 : 0, pt = Math.sin(this.t * 9.5 + sd * 2.7), pd = Math.sin(this.t * 9.5 + sd * 2.7 - .9), P = em > ar ? (fr ? [.95 + pt * .55, -1.45 + pd * .8, -.75 + pd * .5] : [-.42 + Math.sin(this.t * 4 + sd * 3) * .06, -.12, .25]) : fr ? [lerp(1.05 + sd * .12, .7 + sd * .1, de), lerp(-1.95 + sd * .2, -.3, de), lerp(-1, .1, de)] : [lerp(-.75 + sd * .1, .15 + sd * .12, de), lerp(-.25, -1.25, de), lerp(-.5, .7, de)]; for (let c = 0; c < 3; c++) { qe(q1, P[c], 0, 0); B[i + c].quaternion.slerp(q1, k); } } });
  }
}
