// Animação procedural com cinemática inversa nos braços. As mesmas ações (recarregar, beber,
// enfaixar, arremessar...) valem em 1ª e 3ª pessoa; só mudam os pontos-alvo das mãos.
import { THREE } from './geo.js'; import { CHARMAT } from './render.js';
import { clamp, damp, lerp, smooth } from './util.js';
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
    this.lk = [hat, jacket, gear]; const g = charGeo(this.char, hat, jacket, this.fp, gear, this.lod || 0); if (this.mesh) { this.mesh.geometry = g; return; }
    this.mesh = skinned(g, HB); this.mesh.castShadow = !this.fp; this.group.add(this.mesh);
  }
  setLod(l) { if (l === (this.lod || 0)) return; this.lod = l; this.look(...this.lk); }
  hold(key, geo) { if (this.key === key) return; this.key = key; this.held.visible = !!geo; if (geo) this.held.geometry = geo; }
  // braço por dois ossos. side 1 = direito
  arm(side, T, hand, pole, w = 1) {
    const B = this.mesh.skeleton.bones, i = side > 0 ? 4 : 7, S = a.set(side * .2, .2, 0).applyQuaternion(this.cq).add(this.cp); const D = b.subVectors(T, S); let L = clamp(D.length(), .12, UA + FA - .004); D.normalize();
    const ca = clamp((UA * UA + L * L - FA * FA) / (2 * UA * L), -1, 1), P = c.copy(pole).addScaledVector(D, -pole.dot(D)).normalize(), up = d.copy(D).multiplyScalar(ca).addScaledVector(P, Math.sqrt(1 - ca * ca)); // direção do braço
    const el = e.copy(S).addScaledVector(up, UA), fd = f.copy(S).addScaledVector(D, L).sub(el).normalize(), hx = a.crossVectors(up, fd); if (hx.lengthSq() < 1e-6) hx.set(1, 0, 0).applyQuaternion(this.cq); hx.normalize();
    const mk = (dir, out) => { const y = c.copy(dir).negate(), z = b.crossVectors(hx, y); return out.setFromRotationMatrix(M4.makeBasis(hx, y, z)); };
    const u = mk(up, q1), inv = q3.copy(this.cq).invert(); const uq = q2.copy(inv).multiply(u); B[i].quaternion.copy(uq);
    const uw = u.clone(), fw = mk(fd, Q()); B[i + 1].quaternion.copy(uw.invert()).multiply(fw); if (hand) B[i + 2].quaternion.copy(fw.clone().invert()).multiply(hand); else B[i + 2].quaternion.identity();
  }
  update(dt, p) {
    const B = this.mesh.skeleton.bones, s = this.b, fp = this.fp; this.t += dt; const k = this.first ? 1e3 : 12; this.first = false;
    s.crouch = damp(s.crouch, p.crouch ? 1 : 0, k, dt); s.aim = damp(s.aim, p.aim ? 1 : 0, 16, dt); s.ads = damp(s.ads, p.ads ? 1 : 0, 15, dt); s.ride = damp(s.ride, p.ride ? 1 : 0, 9, dt); s.down = damp(s.down, p.down ? 1 : 0, 7, dt); s.dead = damp(s.dead, p.dead ? 1 : 0, 6, dt); s.air = damp(s.air, p.air ? 1 : 0, 12, dt); s.run = damp(s.run, p.run ? 1 : 0, 9, dt); this.flinch = damp(this.flinch, 0, 9, dt);
    const sp = p.speed || 0; this.ph += dt * (sp < .1 ? 0 : 4.2 + sp * 1.55); const A = clamp(sp / 5.5, 0, 1) * .78, ph = this.ph;
    const act = p.act, u = act ? clamp(act.t / act.d, 0, 1) : 0, kn = act?.k === 'revive' ? 1 : 0;
    if (!fp) {
      const mz = p.mz ?? -1, mx = p.mx ?? 0, back = mz > .35 ? -1 : 1, ty = p.ride ? clamp(p.hy || 0, -2, 2) : sp > .2 ? clamp(-mx * back, -1, 1) * .75 : 0; s.yaw = damp(s.yaw, ty, 9, dt);
      const cr = Math.max(s.crouch, kn), nr = (1 - s.ride) * (1 - s.dead) * (1 - s.down), yn = (1 - s.dead) * (1 - s.down), bob = Math.abs(Math.sin(ph)) * A * .05 * nr;
      const hy = lerp(lerp(lerp(.95 - cr * .33 + bob, .95, s.ride), .3, s.down), .14, s.dead), lean = -(A * .22 * back + s.run * .1) * nr - cr * .22;
      this.hipP = this.hipP || V(); this.hipP.set(0, hy, 0); qe(this.hipQ = this.hipQ || Q(), lerp(lerp(lean * .4, -1.25, s.down), 1.45, s.dead), s.yaw * yn, Math.sin(ph) * A * .05); B[0].position.copy(this.hipP); B[0].quaternion.copy(this.hipQ);
      const pt = (p.pitch || 0) * nr, br = Math.sin(this.t * 1.7) * .012, tw = -s.yaw * yn;
      qe(B[1].quaternion, lean * .3 + pt * .18 + br, tw * .5, Math.sin(ph) * A * -.04); qe(B[2].quaternion, lean * .3 + pt * .22 + this.flinch * .3 + (s.down * .35), tw * .5 + (p.type === 'long' && p.weapon ? -.28 * s.aim : 0) + Math.sin(ph) * A * .1 * (1 - s.aim), 0);
      this.cq = this.cq || Q(); this.cp = this.cp || V(); const sq = q1.copy(this.hipQ).multiply(B[1].quaternion); this.cp.set(0, .12, 0).applyQuaternion(this.hipQ).add(this.hipP).add(a.set(0, .2, 0).applyQuaternion(sq)); this.cq.copy(sq).multiply(B[2].quaternion);
      const dr = act?.k === 'drink' ? smooth(.12, .25, u) * smooth(1, .85, u) : 0; qe(B[3].quaternion, pt * .55 - lean * .7 + dr * .38 + s.down * .7 + s.dead * -.1, (p.type === 'long' && p.weapon ? .28 * s.aim : 0) + (sp < .3 && !p.aim ? Math.sin(this.t * .5) * .18 : 0), p.type === 'long' && s.ads > .3 ? -.13 * s.ads : 0);
      for (const [o, i] of [[0, 10], [Math.PI, 13]]) {
        const sd = i === 10 ? 1 : -1, w = Math.sin(ph + o), sw = Math.max(0, Math.cos(ph + o)); let th = w * A * back + cr * 1.05 + A * .12, sh = -(sw * A * 1.35 + cr * 1.75 + .06 + A * .15), zz = sd * .035;
        if (kn) { th = i === 10 ? 1.35 : .1; sh = i === 10 ? -1.5 : -1.75; } th = lerp(th, i === 10 ? .75 : .25, s.air); sh = lerp(sh, i === 10 ? -1.2 : -.7, s.air); th = lerp(th, 1.12, s.ride); sh = lerp(sh, -1.2, s.ride); zz = lerp(zz, sd * .48, s.ride);
        th = lerp(th, .15 + (sp > .2 ? w * .5 : 0), s.down); sh = lerp(sh, -.5 - (sp > .2 ? sw * .7 : 0), s.down); th = lerp(th, i === 10 ? .1 : .4, s.dead); sh = lerp(sh, i === 10 ? -.15 : -.8, s.dead); zz = lerp(zz, sd * .16, s.dead);
        qe(B[i].quaternion, th - lean * .4 * nr, 0, zz); qe(B[i + 1].quaternion, sh, 0, 0); qe(B[i + 2].quaternion, clamp(-(th + sh) * .8, -.6, .6) * (1 - s.dead) * (1 - s.down), 0, 0);
      }
    } else { this.cp = this.cp || V(); this.cq = this.cq || Q(); { const z = damp(this.fz ?? .1, p.weapon && p.type === 'long' ? -.12 : .06, 14, dt); this.fz = z; this.cp.set(0, -.41 + s.ads * .05, z); this.cq.identity(); B[0].position.set(0, -.73 + s.ads * .05, z); } }
    this.arms(dt, p, act, u, A, ph, sp);
  }
  arms(dt, p, act, u, A, ph, sp) {
    const fp = this.fp, s = this.b, k = act?.k, W = p.weapon, long = p.type === 'long', o = this.o = this.o || { p: V(), q: Q(), R: V(), L: V() }; const pv = fp ? V() : V(0, 1.5 - s.crouch * .33 + (k === 'revive' ? -.33 : 0), -s.crouch * .1), pq = fp ? Q() : qe(Q(), p.pitch || 0, 0, 0), base = v => fp ? v : v.applyQuaternion(pq).add(pv); const abs = (x, y, z) => fp ? V(x, y, z) : V(x, y - s.crouch * .33, z);
    const B = this.mesh.skeleton.bones, poleR = V(fp ? .55 : lerp(.18, .55, s.aim), -1, .25), poleL = V(-.55, -1, .25), swing = Math.sin(ph) * A;
    const item = k === 'drink' ? 'cantil' : k === 'bandage' ? 'bandagem' : k === 'throw' && u < .55 ? 'dinamite' : null;
    if (s.dead > .3 || s.down > .4) { this.hold(''); const cr = Math.sin(ph) * (sp > .2 ? .22 : .02), g = this.cp; if (s.dead > .3) { this.arm(1, V(g.x + .5, .06, g.z + .1), null, V(0, 1, .4)); this.arm(-1, V(g.x - .42, .06, g.z - .22), null, V(0, 1, .4)); } else { this.arm(1, V(.27, .06, g.z - .38 - cr), null, V(1, .6, 0)); this.arm(-1, V(-.27, .06, g.z - .38 + cr), null, V(-1, .6, 0)); } return; }
    if (item) {
      this.hold(item, itemGeo(item)); const P = V(), q = Q(); let R = null, L = null; const io = smooth(0, .16, u) * smooth(1, .88, u);
      if (k === 'drink') {
        const gulp = Math.sin(u * 34) * .008 * io, m = fp ? V(.015, -.12 + gulp, -.36) : V(.0, 1.695 + gulp, -.275).add(V(0, -s.crouch * .33, this.cp.z)), st = fp ? V(.2, -.4, -.3) : V(.24, 1.0 - s.crouch * .33, -.1); P.lerpVectors(st, m, io); qe(q, lerp(.1, fp ? 1.05 + Math.sin(u * 17) * .06 : 1.78 + Math.sin(u * 17) * .06, io), 0, lerp(-.2, .12, io)); R = V(.075, -.07, .0).applyQuaternion(q).add(P).add(V(.02, -.03, 0)); if (fp) { const cap = smooth(.02, .1, u) * smooth(.2, .14, u); L = V(-.2, -.45, -.25).lerp(V(-.05, -.12, -.3), cap); }
      } else if (k === 'bandage') {
        const w = u * Math.PI * 2 * 5, c = fp ? V(-.02, -.12, -.46) : abs(-.05, 1.2, -.33); L = fp ? V(.09, -.11, -.47) : abs(.05, 1.2, -.34); L.lerp(fp ? V(-.2, -.5, -.2) : abs(-.24, .95, -.05), 1 - io); P.copy(c).add(V(Math.sin(w * .5) * .04, Math.cos(w) * .085, Math.sin(w) * .085)); P.lerp(fp ? V(.25, -.45, -.25) : abs(.26, .95, -.05), 1 - io); qe(q, w, 0, Math.PI / 2); R = P.clone().add(V(.07, -.03, .05));
      } else { const w = smooth(0, .3, u), r = smooth(.32, .55, u); P.copy(fp ? V(.22, -.3, -.3) : abs(.26, 1.2, -.2)).lerp(fp ? V(.25, .02, -.3) : abs(.36, 1.78, .16), w).lerp(fp ? V(.1, .05, -.6) : abs(.14, 1.7, -.55), r); qe(q, -.4 + r * 1.2, 0, 0); R = P.clone().add(V(.03, -.05, .03)); if (fp) L = V(-.2, -.2, -.45).lerp(V(-.24, -.5, -.2), r); }
      this.held.position.copy(P); this.held.quaternion.copy(q); this.arm(1, R, null, poleR); if (L) this.arm(-1, L, null, k === 'bandage' ? V(-1, -.7, 0) : poleL); else this.free(-1, swing, s); o.set = 0; return;
    }
    if (k === 'throw') { this.hold(''); this.arm(1, fp ? V(.1, -.1, -.6).lerp(V(.25, -.5, -.2), smooth(.6, 1, u)) : abs(.12, 1.55, -.5).lerp(abs(.26, .95, 0), smooth(.6, 1, u)), null, poleR); fp ? this.arm(-1, V(-.24, -.55, -.2), null, poleL) : this.free(-1, swing, s); return; }
    if (k === 'revive') { this.hold(''); const pr = Math.abs(Math.sin(u * 40)) * .05; for (const sd of [1, -1]) this.arm(sd, fp ? V(sd * .08, -.2 - pr, -.5) : V(sd * .08, .42 - pr, -.42), null, V(sd, 0, .4)); return; }
    if (k === 'mapa') { this.hold(''); for (const sd of [1, -1]) { const lh = qe(Q(), 1.35, sd * .35, sd * -.35); fp ? this.arm(sd, V(sd * .385, -.17, -.46), lh, V(sd * .8, -1, .3)) : this.arm(sd, abs(sd * .2, 1.22, -.36), null, V(sd * .6, -1, .2)); } return; }
    if (!W) { this.hold(''); if (k === 'whistle') this.arm(-1, fp ? V(-.02, -.12, -.16) : abs(0, 1.6, -.15), null, poleL); else fp ? this.arm(-1, V(-.26, -.6, -.1 + swing * .1), null, poleL) : this.free(-1, swing, s); if (p.ride) this.arm(1, fp ? V(.05, -.4, -.4) : V(.06, 1.12, -.36), null, poleR); else fp ? this.arm(1, V(.26, -.6, -.1 - swing * .1), null, poleR) : this.free(1, -swing, s); return; }
    // ---- arma na mão ----
    this.hold('w' + W + p.skin, weaponGeo(W, p.skin, this.lod)); const hip = p.type === 'rev' ? (fp ? V(.155, -.175, -.4) : V(.12, .06, -.47)) : fp ? V(.13, -.175, -.25) : V(.1, -.03, -.37), hq = Q(), rifle = p.wt === 'rifle', P = V(), q = Q();
    if (fp) { const ax = p.type === 'rev' ? V(0, -.0865, -.4) : V(0, rifle ? -.0945 : -.0975, -.17); hip.lerp(ax, s.ads); const sw = 1 - s.ads * .85, bw = clamp(sp / 5, 0, 1.2) * sw; P.copy(hip).add(V(Math.sin(ph * .5) * .011 * bw + Math.sin(this.t * 1.1) * .0016 * sw - (p.swayX || 0) * sw, -Math.abs(Math.cos(ph * .5)) * .013 * bw + Math.sin(this.t * 1.6) * .002 * sw - (p.swayY || 0) * sw, 0)); qe(q, 0, .02 * (1 - s.ads) - (p.swayX || 0) * 1.4 * sw, -(p.swayX || 0) * 1.2 * sw); if (s.run > .02 && !act) { P.lerp(long ? V(.05, -.22, -.3) : V(.2, -.3, -.3), s.run); q.slerp(qe(hq, long ? .25 : -.55, long ? .85 : .1, .1), s.run); } }
    else {
      const lo = long ? V(.12, -.33, -.26) : V(.25, -.44, -.12), lq = long ? qe(Q(), -.42, .75, .1) : qe(Q(), -1.0, .08, 0), rn = s.run * (1 - s.aim); if (long) { lo.lerp(V(.06, -.24, -.29), rn); lq.slerp(qe(hq, .55, .95, .1), rn); } lo.y += Math.abs(Math.sin(ph)) * A * .03; lo.z += swing * (long ? .02 : .1); lo.y -= s.crouch * .33; lo.y += 1.5; hip.y += long ? .02 : .04; const ap = hip.applyQuaternion(pq).add(pv).add(V(0, 0, this.cp.z * .8)); P.copy(lo).lerp(ap, s.aim); q.copy(lq).slerp(pq, s.aim);
    }
    const kick = p.kick || 0; { const kv = V(0, kick * (fp ? .012 : .02), kick * (fp ? .055 : .06)).applyQuaternion(q); P.add(kv); q.multiply(qe(hq, kick * (p.type === 'rev' ? .28 : .1), 0, kick * .03)); }
    let Lh = null, rot = 0; const lw = V();
    if (k === 'reload') {
      const io = smooth(0, .12, u) * smooth(1, .88, u), n = p.type === 'rev' ? 3 : rifle ? 1 : 4, cy = (u * .76 - .12) / .64 * n, fr = cy - Math.floor(cy), go = Math.sin(clamp(fr, 0, 1) * Math.PI);
      P.lerp(fp ? (long ? V(.06, -.15, -.26) : V(.07, -.13, -.36)) : (long ? V(.1, 1.24, -.32) : V(.08, 1.3, -.36)).add(V(0, -s.crouch * .33, 0)), io); q.slerp(long ? qe(hq, .22, .35, .55) : qe(hq, .75, .3, .35), io);
      const gate = V(-.01, long ? .0 : .03, long ? -.07 : -.06).applyQuaternion(q).add(P).add(V(-.05, -.045, .03)); lw.copy(fp ? V(-.12, -.42, -.18) : abs(-.12, .98, -.13)).lerp(gate, u > .1 && u < .9 ? go : 0); Lh = lw;
    } else if (k === 'cycle' && long) { rot = Math.sin(u * Math.PI); q.multiply(qe(hq, rot * (rifle ? .05 : .11), 0, rot * .1)); P.y -= rot * .015; }
    else if (k === 'draw') { const w = 1 - smooth(0, 1, u); P.lerp(fp ? V(.22, -.45, -.18) : long ? V(.2, 1.65, .12) : V(.24, .98, -.02), w); q.slerp(qe(hq, long ? 1.2 : -1.2, 0, 0), w); }
    else if (k === 'pickup') { Lh = lw.copy(fp ? V(-.1, -.45, -.35) : V(-.12, .7, -.42)); }
    else if (k === 'whistle') Lh = lw.copy(fp ? V(-.02, -.13, -.16) : abs(0, 1.6, -.15));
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
  free(side, sw, s) { const B = this.mesh.skeleton.bones, i = side > 0 ? 4 : 7; qe(B[i].quaternion, -sw * -.9 * 1, 0, side * (.1 + s.air * .5)); qe(B[i + 1].quaternion, .22 + Math.abs(sw) * .7, 0, 0); B[i + 2].quaternion.identity(); }
}

export class HorseRig {
  constructor(coat) { this.group = new THREE.Group(); this.mesh = skinned(horseGeo(coat), QB); this.coat = coat; this.group.add(this.mesh); this.ph = 0; this.t = Math.random() * 9; this.sp = 0; this.dead = 0; this.g = 0; }
  setLod(l) { if (l === (this.lod || 0)) return; this.lod = l; this.mesh.geometry = horseGeo(this.coat, l); }
  update(dt, p) {
    const B = this.mesh.skeleton.bones; this.t += dt; this.sp = damp(this.sp, p.speed, 8, dt); const v = this.sp, gal = smooth(7, 10, v), A = clamp(v / 6, 0, 1) * lerp(.42, .72, gal); this.ph += dt * (v < .15 ? 0 : lerp(3.2 + v * 1.25, 6.6 + v * .5, gal)); const ph = this.ph; this.dead = damp(this.dead, p.dead ? 1 : 0, 5, dt); this.g = damp(this.g, p.graze && v < .3 ? 1 : 0, 2, dt); const D = this.dead;
    const bob = Math.sin(ph + .6) * A * (.05 + gal * .07); B[0].position.y = lerp(1.2 + bob, .3, D); qe(B[0].quaternion, Math.sin(ph) * gal * .075 * (1 - D), 0, D * 1.5 + (p.turn || 0) * -.05 * clamp(v / 8, 0, 1));
    qe(B[1].quaternion, -Math.sin(ph) * (A * .1 + gal * .1) - gal * .3 - this.g * 1.15 - D * .5 + Math.sin(this.t * .8) * .03, (p.turn || 0) * .25, 0); qe(B[2].quaternion, Math.sin(ph) * A * .08 + gal * .28 + this.g * .5 + Math.sin(this.t * 1.1) * .04, (p.turn || 0) * .15 + Math.sin(this.t * .37) * .12 * (1 - A), 0);
    qe(B[3].quaternion, gal * .75 + Math.sin(ph) * A * .12, 0, Math.sin(this.t * 2.1) * (.12 + A * .1));
    const off = gal > .5 ? [0, .7, 3.5, 4.1] : v > 3.4 ? [0, Math.PI, Math.PI, 0] : [0, Math.PI, 4.7, 1.57];
    [4, 7, 10, 13].forEach((i, n) => { const w = ph + off[n], S = Math.sin(w) * A, lift = Math.max(0, Math.cos(w)) * A, fr = n < 2; qe(B[i].quaternion, (S + lift * .25) * (1 - D) + (fr ? .06 : 0) * D, 0, D * .1); if (fr) { qe(B[i + 1].quaternion, -lift * 1.9 * (1 - D) - D * .5, 0, 0); qe(B[i + 2].quaternion, -lift * .9, 0, 0); } else { qe(B[i + 1].quaternion, (-lift * 1.2 + Math.min(0, S) * -.2) * (1 - D) - D * .3, 0, 0); qe(B[i + 2].quaternion, lift * .6, 0, 0); } });
  }
}
