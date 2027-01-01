// Animação procedural com cinemática inversa nos braços. As mesmas ações (recarregar, beber,
// enfaixar, arremessar...) valem em 1ª e 3ª pessoa; só mudam os pontos-alvo das mãos.
import { THREE, VENTO } from './geo.js'; import { CHARMAT, CAVALO, SOMBRACAVALO } from './render.js';
import { clamp, damp, lerp, smooth } from './util.js';
import { SEG } from './data.js';
import { ArmaViva, PENTE, pico, recarga } from './armas.js'; import { HB, QB, charGeo, usaRoupa, inversos, horseGeo, skinned, weaponGeo, itemGeo } from './models.js'; import { dentada, enfaixa, gole } from './usa.js'; import { geoFaixa, naPeca } from './maos.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ');
const qe = (q, x, y, z) => q.setFromEuler(E.set(x, y, z)), UA = .29, FA = .26, M4 = new THREE.Matrix4();
const a = V(), b = V(), c = V(), d = V(), e = V(), f = V(), q1 = Q(), q2 = Q(), q3 = Q();
const RX90 = qe(Q(), Math.PI / 2, 0, 0), LFORE = Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(0, 1, 0), V(0, 0, 1), V(1, 0, 0)));

const C0 = -.62, B0 = r => r.mesh.skeleton.bones[0];
const br0 = t => Math.sin(t * 1.7) * .004, TAU = Math.PI * 2, wrap = v => v - Math.floor(v), Zf = V(0, 0, -1), h0 = V(), h1 = V(), h2 = V(), h3 = V(), h4 = V(), h5 = V(), h6 = V(), q4 = Q(), q5 = Q(), q6 = Q(), q7 = Q();
export const meiaPassada = (v, cr) => tab(PASSADA, v) * (1 - cr * .16) / 2;
const tab = (T, v) => { let i = 1; while (i < T.length - 1 && v > T[i][0]) i++; const [a, b] = T[i - 1], [c, d] = T[i]; return lerp(b, d, clamp((v - a) / (c - a), 0, 1)); };
const eixo = (out, dir, hx, corr) => { h4.copy(dir).negate(); h5.crossVectors(hx, h4).normalize(); h6.crossVectors(h4, h5); out.setFromRotationMatrix(M4.makeBasis(h6, h4, h5)); return corr ? out.multiply(q7.setFromAxisAngle(h6.set(1, 0, 0), corr)) : out; };
// perna de dois ossos: quadril em H, tornozelo em A (espaço do grupo), dobra para o lado de P. tras: jarrete, dobra para trás. Devolve a rotação da canela em q5.
function perna(B, i, pq, H, A, P, l1, l2, tras, c1 = 0, c2 = 0) {
  const D = h0.subVectors(A, H), L = clamp(D.length(), .2, l1 + l2 - .0015); D.normalize(); const ca = clamp((l1 * l1 + L * L - l2 * l2) / (2 * l1 * L), -1, 1), pp = h1.copy(P).addScaledVector(D, -P.dot(D)).normalize(), hx = h2.crossVectors(D, pp); if (tras) hx.negate();
  const up = h3.copy(D).multiplyScalar(ca).addScaledVector(pp, Math.sqrt(1 - ca * ca)), jx = h1.copy(up).multiplyScalar(-l1).addScaledVector(D, L).normalize(); eixo(q4, up, hx, c1); B[i].quaternion.copy(pq).invert().multiply(q4); eixo(q5, jx, hx, c2); B[i + 1].quaternion.copy(q4).invert().multiply(q5);
}
const SEMCHAO = [0, 0], PE = V();
const BOCA = { cowgirl: [.035, -.128] }, BOCA0 = [.056, -.140]; // boca em relação ao osso da cabeça
// volta do pé no ciclo: q 0..1 desde o toque no chão. Parado no chão enquanto apoia (o corpo é que passa), arco no ar. o: {s avanço, y altura, g inclinação da sola}
function volta(o, q, d, F, T, Lc, alto, gh, gt, k, dobra = 1, t0 = .5) {
  if (q < d) { const t = q / d; o.s = F - T * t; o.y = 0; o.g = gh * Math.max(0, 1 - t / .2) - gt * clamp((t - t0) / (1 - t0), 0, 1) ** 1.6; o.u = 0; }
  else { const u = (q - d) / (1 - d), a = u * u, b = a * u, m = -Lc * (1 - d) * k; o.s = (2 * b - 3 * a + 1) * (F - T) + (b - 2 * a + u) * m + (3 * a - 2 * b) * F + (b - a) * m; o.y = alto * u ** 1.4 * (1 - u) ** 1.9 * 9.48; o.g = lerp(-gt * (1 + (dobra - 1) * Math.sin(Math.min(1, u * 1.6) * Math.PI)), gh, smooth(.2, .92, u)); o.u = Math.min(u, 1 - u); } return o;
}
const PASSADA = [[0, .7], [1, .85], [2.3, 1.42], [3.4, 2.0], [4.4, 2.45], [5.7, 3.0], [8, 3.8]], ANDA = [[0, .5], [1, .56], [2.3, .82], [3.4, .88], [5.7, .96], [8, 1.02]];
// quedas: quadril, giro, coluna, cabeça, mãos em relação ao peito e pés
const QUEDAS = [
  { P: [.04, .15, .42], R: [1.5, .1, .05], c: [-.06, .05, .05], h: [.1, .55, .1], m: [[.5, .12], [-.42, -.2]], f: [[.17, .11, -.36], [-.2, .11, -.29]] },
  { P: [-.04, .15, -.3], R: [-1.5, .12, -.06], c: [.05, 0, .08], h: [.12, 1.0, 0], m: [[.34, -.34], [-.46, .16]], f: [[.13, .1, .5], [-.2, .11, .44]] },
  { P: [.22, .18, .1], R: [.12, .35, -1.42], c: [-.16, -.18, .1], h: [-.22, -.2, .2], m: [[.3, -.42], [.02, -.44]], f: [[-.5, .08, -.12], [-.44, .12, .2]] },
  { P: [.1, .16, -.42], R: [-1.42, .5, .16], c: [.08, .1, .1], h: [.15, -.9, 0], m: [[.42, .22], [-.36, .3]], f: [[.22, .1, .36], [-.04, .11, .38]], joelho: 1 },
];
// pose de quem está parado e sem arma na mão (menu, fotos): mão na fivela, na cintura ou perto do coldre
const dedos = (fx, fy, fz, ax, ay, az) => { const f = V(fx, fy, fz).normalize(), a = V(ax, ay, az); a.addScaledVector(f, -a.dot(f)).normalize(); return Q().setFromRotationMatrix(new THREE.Matrix4().makeBasis(V().crossVectors(f, a), f.negate(), a.negate())); };
const CALMA = {
  cowboy: [[V(.285, .965, -.02), dedos(.02, -1, -.18, -.1, -.1, -1), V(.9, 0, .55)], null], xerife: [[V(.29, .97, .0), dedos(.03, -1, -.15, -.1, -.1, -1), V(.9, 0, .6)], [V(-.155, 1.02, -.185), dedos(.9, -.22, -.35, .2, .95, -.1), V(-1, -.3, .5)]],
  foradalei: [[V(.285, .97, -.03), dedos(.02, -1, -.22, -.1, -.1, -1), V(.9, 0, .5)], [V(-.285, .97, -.04), dedos(-.02, -1, -.22, .1, -.1, -1), V(-.9, 0, .5)]], cowgirl: [[V(.215, 1.03, -.035), dedos(-.32, -.5, -.8, 0, .85, -.55), V(1, .1, .35)], null], jaqueta: [[V(.30, .965, .0), dedos(.03, -1, -.15, -.1, -.1, -1), V(.9, 0, .6)], [V(-.30, .965, .0), dedos(-.03, -1, -.15, .1, -.1, -1), V(-.9, 0, .6)]],
};
export class Rig {
  constructor(char, hat, { fp = false, jacket = '', gear = '' } = {}) {
    this.fp = fp; this.char = char; this.group = new THREE.Group(); this.look(hat, jacket, gear);
    this.held = new THREE.Mesh(itemGeo('cantil'), CHARMAT); this.held.visible = false; this.held.castShadow = !fp; this.held.frustumCulled = false; this.group.add(this.held);
    if (!fp) { this.back = new THREE.Mesh(itemGeo('cantil'), CHARMAT); this.back.visible = false; this.back.position.set(-.02, .12, .2); this.back.rotation.set(1.15, Math.PI / 2, 0, 'YXZ'); this.back.rotation.set(0, 0, 0); this.back.quaternion.setFromEuler(new THREE.Euler(-Math.PI / 2 + .25, .0, .55, 'ZXY')); this.mesh.skeleton.bones[2].add(this.back); }
    this.ph = 0; this.hp = V(0, 1, 0); this.hq = Q(); this.first = true; this.b = { crouch: 0, aim: 0, ads: 0, ride: 0, down: 0, dead: 0, run: 0, air: 0, yaw: 0 }; this.t = Math.random() * 9; this.flinch = 0;
  }
  look(hat, jacket = '', gear = '') {
    this.lk = [hat, jacket, gear]; const g = charGeo(this.char, hat, jacket.split('-')[0], this.fp, gear.replace(/\d/g, ''), this.lod || 0); usaRoupa(g, 1); if (this.mesh) { usaRoupa(this.mesh.geometry, -1); this.mesh.geometry = g; return; }
    this.mesh = skinned(g, HB, undefined, undefined, inversos(this.char)); this.mesh.castShadow = !this.fp; this.group.add(this.mesh);
  }
  setLod(l) { if (l === (this.lod || 0)) return; this.lod = l; this.look(...this.lk); }
  solta() { usaRoupa(this.mesh.geometry, -1); this.mesh.skeleton.dispose(); }
  hold(key, geo) { if (this.viva && key[0] !== 'w') this.viva.some(); if (this.key === key) return; this.key = key; this.held.visible = !!geo; if (geo) this.held.geometry = geo; }
  // braço por dois ossos. side 1 = direito
  arm(side, T, hand, pole, w = 1) {
    const B = this.mesh.skeleton.bones, i = side > 0 ? 4 : 7, z = side > 0 && this.ombro || 0, S = a.set(side * .178 + .09 * z, .18 - .1 * z, .3 * z).applyQuaternion(this.cq).add(this.cp); const D = b.subVectors(T, S); let L = clamp(D.length(), .12, UA + FA - .004); D.normalize();
    const ca = clamp((UA * UA + L * L - FA * FA) / (2 * UA * L), -1, 1), P = c.copy(pole).addScaledVector(D, -pole.dot(D)).normalize(), up = d.copy(D).multiplyScalar(ca).addScaledVector(P, Math.sqrt(1 - ca * ca)); // direção do braço
    const el = e.copy(S).addScaledVector(up, UA), fd = f.copy(S).addScaledVector(D, L).sub(el).normalize(), hx = a.crossVectors(up, fd); if (hx.lengthSq() < 1e-6) hx.set(1, 0, 0).applyQuaternion(this.cq); hx.normalize();
    const mk = (dir, out) => { const y = c.copy(dir).negate(), z = b.crossVectors(hx, y); return out.setFromRotationMatrix(M4.makeBasis(hx, y, z)); };
    const u = mk(up, q1), inv = q3.copy(this.cq).invert(); const uq = q2.copy(inv).multiply(u); B[i].quaternion.copy(uq);
    const uw = u.clone(), fw = mk(fd, Q()); B[i + 1].quaternion.copy(uw.invert()).multiply(fw); if (hand) B[i + 2].quaternion.copy(fw.clone().invert()).multiply(hand); else B[i + 2].quaternion.identity();
  }
  update(dt, p) {
    const B = this.mesh.skeleton.bones, s = this.b, fp = this.fp; this.t += dt; this.redea = 0; const k = this.first ? 1e3 : 12; this.first = false;
    s.crouch = damp(s.crouch, p.crouch ? 1 : 0, k, dt); s.aim = damp(s.aim, p.aim ? 1 : 0, 16, dt); s.ads = damp(s.ads, p.ads ? 1 : 0, 15, dt); s.ride = damp(s.ride, p.ride ? 1 : 0, 9, dt); s.down = damp(s.down, p.down ? 1 : 0, 7, dt); s.dead = damp(s.dead, p.dead ? 1 : 0, 6, dt); s.air = damp(s.air, p.air ? 1 : 0, 12, dt); s.run = damp(s.run, p.run ? 1 : 0, 9, dt); this.flinch = damp(this.flinch, 0, 9, dt);
    const sp = p.speed || 0; if (sp > .15) { const z = p.mz ?? -1; this.re = this.re ? z > .15 : z > .35; } const back = !fp && this.re ? -1 : 1, curta = 1 - Math.min(.55, Math.abs(this.sobe || 0)) * .8, Lc = tab(PASSADA, sp) * (1 - s.crouch * .16) * curta; this.ph += dt * back * (sp < .1 ? 0 : fp ? 4.2 + sp * 1.55 : sp / Lc * TAU); const A = this.A = damp(this.A || 0, (fp ? 1 : 1.12) * Math.sqrt(clamp(sp / 5.5, 0, 1)) * (fp ? .78 : .7), 10, dt), ph = this.ph;
    { const y = this.group.rotation.y, g = Math.max(dt, .001), dy = this.dyw = Math.atan2(Math.sin(y - (this.yA ?? y)), Math.cos(y - (this.yA ?? y))); this.yA = y; this.tr = damp(this.tr || 0, clamp(dy / g, -5, 5), 7, dt); this.ac = damp(this.ac || 0, clamp((sp - (this.spA ?? sp)) / g, -14, 14), 6, dt); this.spA = sp; const gy = this.group.position.y; this.vv = damp(this.vv || 0, dt > 0 ? clamp((gy - (this.gyA ?? gy)) / g, -9, 9) : 0, 22, dt); this.gyA = gy; if (p.air) this.voo = (this.voo || 0) + dt; else { if (this.voo > .15) this.cai = Math.min(.8, .3 + this.voo * .5); this.voo = 0; } this.cai = damp(this.cai || 0, 0, 6, dt); }
    const act = p.act, u = act ? clamp(act.t / act.d, 0, 1) : 0, kn = act?.k === 'revive' ? 1 : 0;
    if (!fp) {
      const mx = p.mx ?? 0, mz = p.mz ?? -1, mv = this.M = damp(this.M || 0, sp > .15 && !p.ride ? 1 : 0, sp > .15 ? 13 : 8, dt), rn = smooth(2.6, 4.6, sp), W = this.W = this.W || { P: V(), of: [0, 0], st: [1, 1], de: [0, 0], fq: [Q(), Q()], A: [V(), V()], H: [V(), V()], o: [{}, {}], x: 0, z: -1, kn: 0 };
      if (sp > .15) { W.x = damp(W.x, mx * back, 11, dt); W.z = damp(W.z, mz * back, 11, dt); } const dl = Math.hypot(W.x, W.z) || 1, dx = W.x / dl, dz = W.z / dl, rumo = -Math.atan2(dx, -dz); W.kn = damp(W.kn, kn, 9, dt); s.yaw = damp(s.yaw, p.ride ? clamp(p.hy || 0, -2, 2) : sp > .15 ? clamp(rumo, -.95, .95) : 0, 9, dt);
      { const f = this.flinch; if (f > (this.fA || 0) + .2) this.fs = Math.random() < .5 ? 1 : -1; this.fA = f; } const fl = this.flinch * (1 - s.dead) * (1 - s.down), fz = (this.fs || 1) * fl;
      const cr = Math.max(s.crouch, W.kn * .4, this.cai * .6), nr = (1 - s.ride) * (1 - s.dead) * (1 - s.down), yn = (1 - s.dead) * (1 - s.down), C = Math.cos, Sn = Math.sin, fir = 1 - s.aim * .55, qt = (1 - mv) * nr * (1 - cr), ps = Sn(this.t * .42) * qt * fir, phb = ph - rn * .35;
      // bacia: gira com a perna que avança, cai do lado que está no ar e desloca o peso para o pé de apoio
      const pY = Sn(phb) * A * .3 * nr, pR = (-C(phb) * A * .12 + ps * .05) * nr, pX = (-C(phb) * A * .04 + ps * .028) * nr, vira = clamp(this.tr * sp * .012, -.16, .16) * nr, ace = clamp(this.ac * .016, -.12, .14) * nr + s.air * nr * (this.vv > 0 ? -.1 : .2) * Math.min(1, Math.abs(this.vv) / 4), run = s.run, gc = p.cav, gg = gc ? gc.gal || 0 : 0, gA = gc ? gc.A || 0 : 0, gf = gc ? gc.f * TAU : 0;
      const lean = -(A * .16 * back + run * .16 + ace + (this.sobe || 0) * .34) * nr - cr * .2 - W.kn * .75 - s.ride * (gg * .3 + gA * .05 + (gc?.arf || 0) * .55 - Sn(gf - .6) * gg * .05);
      const bob = (C(2 * ph) * .016 * (1 - rn) - C(2 * ph - .35) * .034 * rn) * mv; let hy = .946 - (.02 + .018 * rn) * mv - s.crouch * (.315 - .03 * mv) - this.cai * .24 - (1 - s.crouch) * run * .012 + bob * (1 - s.crouch * .4) - ps * ps * .012 - fl * .03 + br0(this.t) * qt;
      hy = lerp(lerp(lerp(hy, .53, W.kn), .95, s.ride), .95, s.air * .7 * nr); this.hipP = this.hipP || V(); this.hipP.set(pX, hy, cr * .05 * nr + lean * -.12 * nr); qe(this.hipQ = this.hipQ || Q(), lean * .4 + fl * .06, s.yaw * yn + pY + fz * .08, pR + vira * .5);
      // pés: presos ao chão no apoio, passo de ajuste quando gira parado
      const D = tab(ANDA, sp) * (1 - s.crouch * .16) * curta, d = D / Lc, F = lerp(.335, .27, rn) * D / tab(ANDA, sp), yF = s.yaw * .92 * yn; let teto = 9; W.P.set(0, 0, -1).applyQuaternion(this.hipQ);
      for (const n of [0, 1]) {
        const sd = n ? -1 : 1, i = n ? 13 : 10, wq = wrap(ph / TAU + n * .5 - .5 + d / 2), o = volta(W.o[n], wq, d, F, D, Lc, lerp(.075, .2 + sp * .02, rn), lerp(.3, .06, rn), lerp(.72, .95, rn) * (1 - s.crouch * .3), lerp(.7, .3, rn));
        if (sp > .3 && (this.wq ||= [0, 0])[n] > .55 && wq < .45) this.pisou = (this.pisou || 0) + 1; if (this.wq) this.wq[n] = wq;
        if (mv < .3 && sp < .15 && dt > 0) { W.of[n] -= this.dyw; if (W.st[n] >= 1 && Math.abs(W.of[n]) > .5 && W.st[1 - n] >= .7) { W.st[n] = 0; W.de[n] = W.of[n]; } if (W.st[n] < 1) { W.st[n] = Math.min(1, W.st[n] + dt / .24); W.of[n] = W.de[n] * (1 - smooth(0, 1, W.st[n])); } } else { W.of[n] = damp(W.of[n], 0, 14, dt); W.st[n] = 1; }
        const pas = W.st[n] < 1 ? Sn(W.st[n] * Math.PI) * .07 : 0, mir = Math.max(s.aim, s.crouch), rx = sd * lerp(.112 + mir * .02 + (p.weapon ? .012 : .05), lerp(.075, .045, rn) + s.crouch * .035, mv), rz = lerp(n ? -.03 - mir * .13 : .035 + mir * .13, 0, mv), of = W.of[n] * (1 - mv), a0 = yF + of; let gg2 = lerp(-s.crouch * (n ? 0 : .55), o.g, mv), fy = o.y * mv + pas + (n === (o.s > 0 ? 1 : 0) ? 1 : .3) * (sp < .15 ? mv * (1 - mv) * .16 : 0), yaw = a0 - sd * lerp(.2, .06, mv);
        const P = W.A[n].set(rx * C(a0) + rz * Sn(a0), 0, -rx * Sn(a0) + rz * C(a0)); P.x += dx * o.s * mv; P.z += dz * o.s * mv; if (W.kn > .01) { P.lerp(h0.set(sd * .12, 0, n ? .36 : -.34), W.kn); gg2 = lerp(gg2, n ? -1.25 : 0, W.kn); }
        const ch = nr > .5 && s.air < .5 && p.solo ? this.chao(n, P, yaw, o, d, wq, dx * Lc * back, dz * Lc * back, mv, back, dt, p) : this.semChao(n); gg2 += (this.ladeira || 0) * (o.u ? .5 : 1) * ch[1];
        const pz = gg2 > 0 ? .075 : -.15, cg = C(gg2), sg = Sn(gg2), oy = -.062 - (-.062 * cg - pz * sg), oz = pz - (-.062 * sg + pz * cg); P.y = .062 + fy + oy + ch[0]; P.x += oz * Sn(yaw); P.z += oz * C(yaw); qe(W.fq[n], gg2, yaw, 0);
        if (s.ride > .01) { const yy = s.yaw; P.lerp(h0.set(sd * .315, .262 - Sn(gf - .6) * gg * .02, -.12).applyAxisAngle(h1.set(0, 1, 0), yy), s.ride); W.fq[n].slerp(qe(q6, .12, yy - sd * .28, 0), s.ride); }
        const H = W.H[n].set(sd * .095, -.03, 0).applyQuaternion(this.hipQ), dh = Math.hypot(P.x - H.x - this.hipP.x, P.z - H.z - this.hipP.z); teto = Math.min(teto, P.y + Math.sqrt(Math.max(.02, .8575 ** 2 - dh * dh)) - H.y + o.u * mv * 1.1 + pas * 4);
      }
      this.assenta(dt, mv, Lc, p.solo && nr > .5 && s.air < .5, p.y);
      { const q = Math.max(0, this.hipP.y - teto), v = this.baixa || 0; this.baixa = q >= v ? q : damp(v, q, lerp(70, 11, Math.min(1, Math.abs(this.sobe || 0) * 4)), dt); teto = this.hipP.y - this.baixa; } // solta a perna esticada aos poucos
      this.hipP.y = lerp(Math.min(this.hipP.y, teto), this.hipP.y, Math.max(s.air, s.ride)); if (p.dead) this.morre(dt, p, W); else this.mt = 0; B[0].position.copy(this.hipP); B[0].quaternion.copy(this.hipQ);
      const mo = p.mon, mk = this.mk = mo && !this.mt && s.down < .2 ? mo.k : 0; if (mk) this.montando(mo, W, mk); for (const n of [0, 1]) { const i = n ? 13 : 10, sd = n ? -1 : 1, P = h6.copy(W.P); if (mk > .5) P.copy(mo.P[n]); else if (s.ride > .01) P.addScaledVector(h5.set(sd * .9, .25, 0).applyAxisAngle(h4.set(0, 1, 0), s.yaw), s.ride); else P.x += sd * (.1 + s.crouch * .22) * C(s.yaw); W.H[n].add(this.hipP); perna(B, i, this.hipQ, W.H[n], W.A[n], h6.clone(), .44, .42); B[i + 2].quaternion.copy(q5).invert().multiply(W.fq[n]); if (this.mt) B[i + 2].quaternion.slerp(qe(q6, this.morte % 2 ? -1.25 : -.42, 0, 0), smooth(.1, .4, this.mt)); }
      if (s.air > .01 && !this.mt) { // salto: impulso com a perna de trás esticada, joelhos recolhidos no alto, pernas abertas para a chegada
        const sb = clamp(this.vv / 4.5, 0, 1), ds = clamp(-this.vv / 5, 0, 1), md = 1 - Math.max(sb, ds); W.jc = p.air ? damp(W.jc || 0, smooth(1, 3.5, sp), 6, dt) : W.jc; const j = W.jc || 0;
        for (const n of [0, 1]) { const i = n ? 13 : 10, dir = [1.05 * sb + 1.02 * md + .52 * ds, -1.35 * sb - 1.5 * md - .6 * ds, -.5 * sb - .35 * md + .1 * ds], esq = [-.42 * sb + .3 * md + .1 * ds, -.5 * sb - 1.35 * md - .42 * ds, -.7 * sb - .5 * md + .12 * ds], pe = [.25 * sb + .95 * md + .42 * ds, -.3 * sb - 1.45 * md - .62 * ds, -.7 * sb - .45 * md + .12 * ds], v = n ? esq : dir; for (let c = 0; c < 3; c++) { const pe2 = pe[c] * (n ? .86 : 1); qe(q6, lerp(pe2, v[c], j) - (c ? 0 : lean * .4), 0, c ? 0 : (n ? -1 : 1) * (.06 + ds * .07) - pR); B[i + c].quaternion.slerp(q6, s.air); } } }
      const pt = (p.pitch || 0) * nr + (p.pitch || 0) * s.ride * .6, br = Math.sin(this.t * 1.7) * .02, tw = -s.yaw * yn * (1 - mk), cY = Sn(phb - .4) * A * .3 * nr * fir, cR = C(phb - .55) * A * .1 * nr * fir - ps * .05, bal2 = Sn(phb * 2 - .7) * A * .06 * nr + (gc ? Sn(gf - 1.2) * gg * .05 * s.ride : 0), lag = clamp(this.tr * -.035, -.16, .16) * nr;
      qe(B[1].quaternion, lean * .3 + pt * .18 + br + bal2 + fl * .1, tw * .5 - pY * .7 - cY * .45 + lag + fz * .12, -pR * .8 + cR * .5 + vira * .4 + fz * .06); qe(B[2].quaternion, lean * .3 + pt * .22 + fl * .16 - br * .5 + bal2 * .7, tw * .5 + (p.type === 'long' && p.weapon ? -.28 * s.aim : 0) - pY * .3 - cY * .55 + lag + fz * .22, -pR * .2 + cR * .6 + vira * .3);
      if (mk) { qe(q6, -mo.dobra * .28 * mk, 0, 0); B[1].quaternion.multiply(q6); B[2].quaternion.multiply(q6); }
      if (this.mt) for (const [i, k] of [[1, 1], [2, 1]]) B[i].quaternion.slerp(qe(q6, ...QUEDAS[this.morte].c.map(v => v * k)), smooth(.15, .7, this.mt));
      this.cq = this.cq || Q(); this.cp = this.cp || V(); const sq = q1.copy(this.hipQ).multiply(B[1].quaternion); this.tc = cY; this.cp.set(0, .12, 0).applyQuaternion(this.hipQ).add(this.hipP).add(a.set(0, .2, 0).applyQuaternion(sq)); this.cq.copy(sq).multiply(B[2].quaternion);
      const gl = act?.k === 'drink' ? gole(u) : 0, dt_ = act?.k === 'come' ? dentada(u) : 0, dr = gl ? gl.boca * .25 + gl.vira * .85 + gl.g * .12 : dt_ ? dt_.b * -.35 + dt_.p * .3 + dt_.mastiga * .03 : act?.k === 'bandage' ? -.75 * enfaixa(u).io : 0; qe(B[3].quaternion, pt * .55 - lean * .75 + dr * .38 - (act?.k === 'reload' ? .28 * smooth(0, .15, u) * smooth(1, .85, u) : 0) - Sn(phb * 2 - 1.5) * A * .07 * nr - fl * .28, (p.type === 'long' && p.weapon ? .28 * s.aim : 0) + (sp < .3 && !p.aim ? Math.sin(this.t * .5) * .18 : 0) + cY * .75 - lag * 1.4 - fz * .25, -cR * .8 - vira * .9 + Sn(phb - 1.2) * A * .05 * nr * fir + (p.type === 'long' && s.ads > .3 ? -.13 * s.ads : 0));
      if (this.mt) B[3].quaternion.slerp(qe(q6, ...QUEDAS[this.morte].h), smooth(.2, .75, this.mt));
      if (s.down > .01 && !this.mt) this.caido(dt, p, sp, s.down);
    } else { this.cp = this.cp || V(); this.cq = this.cq || Q(); { const z = damp(this.fz ?? .1, p.weapon && p.type === 'long' ? -.12 : .06, 14, dt); this.fz = z; this.cp.set(0, -.41 + s.ads * .05, z); this.cq.identity(); B[0].position.set(0, -.73 + s.ads * .05, z); } }
    this.arms(dt, this.mk > .45 ? { ...p, weapon: null } : p, act, u, A, ph, sp);
    if (this.mk && p.mon.pega > .01) { // mãos no arção e na patilha da sela
      const m = p.mon, g = this.bq ||= [4, 5, 6, 7, 8, 9].map(() => Q()); g.forEach((q, i) => q.copy(B[4 + i].quaternion)); for (const n of [0, 1]) this.arm(n ? -1 : 1, h6.copy(m.mao[n]).applyMatrix4(m.M).clone(), null, V(n ? -.8 : .8, -.7, .5).applyQuaternion(this.hipQ)); g.forEach((q, i) => B[4 + i].quaternion.copy(q.slerp(B[4 + i].quaternion, m.pega)));
    }
    if (this.faixa && this.faixa.visible && act?.k !== 'bandage') this.faixa.visible = false;
    if (!fp && B[17]) { // quatro dedos de cada mão: fecham na arma, nas rédeas e no que estiver na mão
      const vivo = !this.mt && s.down < .5, seg = vivo && !!p.weapon, it = vivo && ['drink', 'bandage', 'come', 'throw', 'reload', 'whistle'].includes(act?.k) || vivo && !!SEG[act?.k], D = this.ded ||= [.2, .2], solto = .12 + s.run * .55, k2 = 1 - Math.exp(-12 * dt);
      D[0] += ((seg || it ? .85 : p.ride ? .8 : solto) - D[0]) * k2; D[1] += ((seg && (p.type === 'long' || s.aim > .5) ? .75 : p.ride ? .95 : it ? .6 : solto) - D[1]) * k2; qe(B[16].quaternion, 0, 0, -D[0]); qe(B[17].quaternion, 0, 0, D[1]); B[18].quaternion.identity().slerp(B[10].quaternion, .38); B[18].scale.setScalar(p.weapon && p.type === 'rev' ? .001 : 1); // o revólver some do coldre quando está na mão
    }
    if (!fp) { // guarda a última pose viva: a queda sai dela, sem salto
      const G = this.G = this.G || B.map(() => Q()); if (this.mt) { const k = smooth(.32, 0, this.mt); if (k > 0) for (let i = 1; i < 16; i++) B[i].quaternion.slerp(G[i], k); } else for (let i = 1; i < 16; i++) G[i].copy(B[i].quaternion); (this.GP = this.GP || V()).copy(this.mt ? this.GP : this.hipP); (this.GQ = this.GQ || Q()).copy(this.mt ? this.GQ : this.hipQ); }
  }
  // cada pé pisa na altura do degrau ou do morro que está debaixo dele. Devolve [altura em relação ao grupo, quanto acompanha a ladeira]
  semChao(n) { const g = this.pc; if (g) { g[n].h = null; g[n].r[0] = damp(g[n].r[0], 0, 14, .016); g[n].r[1] = 0; return g[n].r; } return SEMCHAO; }
  chao(n, P, yaw, o, d, wq, ax, az, mv, back, dt, p) {
    const g = (this.pc ||= [0, 1].map(() => ({ h: null, de: 0, alvo: 0, ar: 0, x: 1e9, z: 0, inc: 0, r: [0, 0] })))[n], G = this.group, c = Math.cos(G.rotation.y), s = Math.sin(G.rotation.y), fx = P.x - Math.sin(yaw) * .05, fz = P.z - Math.cos(yaw) * .05, x = G.position.x + fx * c + fz * s, z = G.position.z - fx * s + fz * c, gy = G.position.y;
    const le = (x, z, b = p.y + .12) => { const y = p.solo.ground(PE.set(x, b, z), .05, .5); g.inc = Math.abs(y - p.solo.height(x, z)) < .03 ? 1 : 0; return clamp(y, p.y - .9, p.y + .9); };
    if (g.h === null || Math.abs(g.h - gy) > .9) { g.h = g.alvo = g.de = le(x, z); g.ar = 0; g.x = x; g.z = z; }
    if (mv > .3) {
      if (wq >= d) { const u = back > 0 ? (wq - d) / (1 - d) : (1 - wq) / (1 - d); if (!g.ar) { g.ar = 1; g.de = g.h; const k = 1 - u, vx = (ax * c + az * s) * k, vz = (-ax * s + az * c) * k, m = Math.ceil(Math.hypot(vx, vz) / .6); g.alvo = g.h; for (let i = 1; i <= m; i++) g.alvo = le(x + vx * i / m, z + vz * i / m, g.alvo + .02); } const D = g.alvo - g.de; g.h = g.de + D * (D > 0 ? smooth(0, .5, u) : smooth(.2, .95, u)) + (Math.abs(D) > .08 ? Math.sin(u * Math.PI) * .05 : 0); }
      else { if (g.ar) { g.ar = 0; g.alvo = le(x, z); } g.h = damp(g.h, g.alvo, 30, dt); } g.x = 1e9;
    } else { g.ar = 0; if (Math.abs(x - g.x) + Math.abs(z - g.z) > .03) { g.x = x; g.z = z; g.alvo = le(x, z); } g.h = damp(g.h, g.alvo, 16, dt); }
    g.r[0] = g.h - gy; g.r[1] = damp(g.r[1], g.inc, 12, dt); return g.r;
  }
  // o corpo sobe liso entre os dois pés, sem pular de degrau em degrau
  assenta(dt, mv, Lc, liga, py) {
    const g = this.pc; if (!liga || !g || g[0].h === null || g[1].h === null) { this.wy = undefined; this.sobe = damp(this.sobe || 0, 0, 9, dt); this.ladeira = damp(this.ladeira || 0, 0, 9, dt); return; }
    const t = Math.min(g[0].r[1], g[1].r[1]), al = lerp((g[0].h + g[1].h) * .35 + Math.min(g[0].h, g[1].h) * .3, py, Math.max(mv, t)); this.wy = damp(this.wy ?? this.group.position.y, al, lerp(10, 70, t * t), dt);
    let v = 0; for (const q of g) if (q.ar) v = (q.alvo - q.de) / Lc; this.sobe = damp(this.sobe || 0, clamp(v, -.5, .7) * mv, 5, dt);
  }
  alto(y) { return this.wy === undefined ? y : clamp(this.wy, y - .34, y + .16); } // altura em que o grupo fica
  // subindo ou descendo do cavalo: quadril e pés seguem o caminho, as pernas dobram atrás deles
  montando(m, W, k) {
    m.grupo(this.group); m.corpo(m.w); this.hipP.lerp(h0.copy(m.hq).applyMatrix4(m.M), k); const gy = m.giro + m.hy - this.group.rotation.y; this.hipQ.slerp(qe(q6, -m.dobra * .55, gy, 0), k); m.membros(m.w); m.P ||= [V(), V()];
    for (const n of [0, 1]) { const sd = n ? -1 : 1, longe = n !== m.perto, alto = smooth(C0 + .1, .5, m.pe[n].y); W.A[n].lerp(h0.copy(m.pe[n]).applyMatrix4(m.M), k); W.fq[n].slerp(qe(q6, longe ? -1.1 * alto * smooth(.98, .8, m.w) - .5 * smooth(.3, .45, m.w) * (1 - alto) : .1 * alto, gy * (1 - alto * .7), 0), k); m.P[n].set(sd * (.25 + alto * .5), longe ? -.9 * alto * smooth(1, .85, m.w) : .35, -1).applyQuaternion(qe(q7, 0, gy, 0)); W.H[n].set(sd * .095, -.03, 0).applyQuaternion(this.hipQ); }
    B0(this).position.copy(this.hipP); B0(this).quaternion.copy(this.hipQ);
  }
  // morte: as pernas cedem com os pés no chão, o corpo tomba (de costas, de bruços, de lado ou de joelhos) e assenta
  morre(dt, p, W) {
    if (!this.mt) { this.morte = p.morte ?? (this.b.down > .5 ? 0 : Math.random() * 4 | 0); this.deitado = this.b.down > .5; if (this.GP === undefined) { this.GP = V(0, .93, 0); this.GQ = Q(); this.mt = 5; } } this.mt = (this.mt || 0) + Math.max(dt, .0001); const K = QUEDAS[this.morte], j = K.joelho && !this.deitado, t = this.mt - (j ? .34 : 0), e = clamp((t - .06) / .56, 0, 1) ** 2, q = t > .62 ? Math.sin((t - .62) * 15) * Math.exp(-(t - .62) * 9) * .05 : 0, cede = smooth(0, .4, this.mt), aj = j ? smooth(0, .3, this.mt) : 0;
    this.hipP.lerpVectors(this.GP, h0.set(...K.P), e); this.hipP.y = lerp(this.GP.y, K.P[1], Math.max(e, cede * (j ? 0 : .22))) + Math.abs(q) * .5; if (j) this.hipP.lerp(h0.set(.02, .5, .02), aj * (1 - e)); qe(q6, K.R[0] - q, K.R[1], K.R[2]); this.hipQ.copy(this.GQ).slerp(q6, e); if (j && e < 1) this.hipQ.slerp(qe(q6, .12, 0, .05), aj * (1 - e) * .8);
    W.P.set(0, 0, -1).applyQuaternion(this.hipQ); for (const n of [0, 1]) { const f = smooth(.25, 1, e); if (this.deitado) W.A[n].set(...K.f[n]); else { if (j) { W.A[n].lerp(h0.set(n ? -.11 : .12, .12, .42), aj); W.A[n].y += Math.sin(aj * Math.PI) * .13; } W.A[n].lerp(h0.set(...K.f[n]), f); } W.H[n].set(n ? -.095 : .095, -.03, 0).applyQuaternion(this.hipQ); }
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
    const B = this.mesh.skeleton.bones, poleR = fp ? V(.55, -1, .25) : V(lerp(.32, .55, s.aim), lerp(-.3, -1, s.aim), lerp(1, .25, s.aim)), poleL = V(-.55, -1, .25), swing = Math.sin(ph) * A;
    if (fp) { const z = this.ombro = long && W && !['drink', 'bandage', 'come', 'throw', 'revive', 'mapa'].includes(k) ? 1 : 0; (this.b4 ||= B[4].position.clone()); B[4].position.copy(this.b4).add(V(.09 * z, -.1 * z, .3 * z)); } // em primeira pessoa o ombro direito recua: o braço vem de trás e não atravessa a coronha
    const item = k === 'drink' ? 'cantil' : k === 'bandage' ? 'bandagem' : k === 'come' ? 'bife' : k === 'throw' && u < .55 ? sg || 'dinamite' : null;
    if (this.mt || s.dead > .3 && fp || s.down > .4) { this.hold(''); const g = this.cp; if (this.mt) { const K = QUEDAS[this.morte], q = smooth(.2, .75, this.mt), solta = Math.sin(Math.min(1, this.mt / .6) * Math.PI) * .3; for (const n of [0, 1]) this.arm(n ? -1 : 1, V(g.x + K.m[n][0], lerp(Math.max(.06, g.y - .45), .055, q) + solta, g.z + K.m[n][1]), null, V(0, 1, .4)); } else if (fp) { const m = sp > .15 ? 1 : 0, e = Math.sin(this.t * 3.4), r = Math.sin(this.t * 2.3) * .006; this.arm(1, V(.03, -.3 + r, -.36), null, V(1, -.3, 0)); this.arm(-1, m ? V(-.24, -.3 + Math.max(0, e) * .05, -.52 + e * .14) : V(-.07, -.325 + r, -.33), null, V(-1, -.3, 0)); } else this.maosCaido(p); return; }
    if (item) {
      this.hold(item, itemGeo(item)); const P = V(), q = Q(); let R = null, L = null; const io = smooth(0, .16, u) * smooth(1, .88, u);
      if (k === 'come' || k === 'drink') { // a boca segue a cabeça; a peça encosta nela e a mão agarra a peça como em primeira pessoa
        const g = k === 'come' ? dentada(u) : gole(u), b = k === 'come' ? g.b : g.boca, bo = BOCA[this.char] || BOCA0, boca = V(0, bo[0], bo[1]).applyQuaternion(B[3].quaternion).add(B[3].position).applyQuaternion(this.cq).add(this.cp), t = Q(), S = V(.05, -.02, -.34).applyQuaternion(this.cq).add(this.cp), base = this.cq;
        if (k === 'come') { this.hold(g.n ? 'bife_m' + g.n : 'bife', itemGeo(g.n ? 'bife_m' + g.n : 'bife')); qe(q, .35 + g.mastiga * .02, .3, .05).premultiply(base); qe(t, .12, .1, 0).premultiply(base); S.y += .06; P.copy(boca).sub(h6.set(0, .02, .088).applyQuaternion(t)); }
        else { const n = g.aberto ? 'cantil_aberto' : 'cantil'; this.hold(n, itemGeo(n)); qe(q, .15, -.2, .04).premultiply(base); qe(t, 1.30 + g.vira * .62 + g.g * .05, .04, 0).premultiply(base); P.copy(boca).sub(h6.set(0, .102, 0).applyQuaternion(t)); }
        P.lerpVectors(S, P, b); q.slerp(t, b); if (g.p) P.y -= g.p * .03; const desce = 1 - g.io; P.add(h6.set(.16, -.38, .2).multiplyScalar(desce).applyQuaternion(this.hipQ)); const [T, Hq] = naPeca(k === 'come' ? 'bife' : 'cantil', P, q); this.held.position.copy(P); this.held.quaternion.copy(q); this.arm(1, T, Hq, V(.55, -1, .15).applyQuaternion(this.cq));
        if (g.tampa > .01) { const c = V(-.02, .135, .01).applyQuaternion(q).add(P).add(h6.set(-.035 - .07 * smooth(.165, .22, u), -.035, .045).applyQuaternion(this.cq)); this.free(-1, swing, s); const a0 = [7, 8, 9].map(i => B[i].quaternion.clone()); this.arm(-1, c, null, V(-.7, -1, .2).applyQuaternion(this.cq)); [7, 8, 9].forEach((i, n) => B[i].quaternion.copy(a0[n].slerp(B[i].quaternion, smooth(0, 1, g.tampa)))); } else this.free(-1, swing, s); o.set = 0; return;
      } else if (k === 'bandage') { // antebraço esquerdo na frente do peito; a direita dá voltas com o rolo
        const g = enfaixa(u), W = V(.10, .04, -.33).applyQuaternion(this.cq).add(this.cp).lerp(V(-.27, .94, -.04), 1 - g.braco); W.x -= g.puxa * .01; this.arm(-1, W, null, V(-1, -.55, .1).applyQuaternion(this.cq)); const ab = q2.copy(this.cq).multiply(B[7].quaternion).multiply(B[8].quaternion), ax = V(0, 1, 0).applyQuaternion(ab), pu = V(0, -FA, 0).applyQuaternion(ab), co = V(0, -UA, 0).applyQuaternion(q3.copy(this.cq).multiply(B[7].quaternion)).add(h6.set(-.178, .18, 0).applyQuaternion(this.cq)).add(this.cp); pu.add(co);
        const c = pu.clone().addScaledVector(ax, .055 + g.w * .115), s1 = V(0, 1, 0).addScaledVector(ax, -ax.y).normalize(), s2 = V().crossVectors(ax, s1), v = g.volta + .9, rr = .105 + g.puxa * .05; P.copy(c).addScaledVector(s1, Math.cos(v) * rr).addScaledVector(s2, Math.sin(v) * rr); const H = V(.86, -.42, .30).applyQuaternion(this.cq).applyAxisAngle(ax, Math.sin(v + .6) * .38); H.addScaledVector(ax, -H.dot(ax)).normalize(); const ay = ax.clone().negate(); q.setFromRotationMatrix(M4.makeBasis(H, ay, V().crossVectors(H, ay)));
        P.lerp(V(.28, .9, -.06), 1 - g.io); const [T, Hq] = naPeca('bandagem', P, q); this.held.position.copy(P); this.held.quaternion.copy(q); this.arm(1, T, Hq, V(.7, -1, .3).applyQuaternion(this.cq));
        if (!this.lod) { if (!this.faixa) { this.faixa = new THREE.Mesh(geoFaixa(), CHARMAT); this.faixa.frustumCulled = false; this.faixa.castShadow = true; this.faixa.position.set(0, -FA + .125, 0); this.faixa.scale.set(.92, 1, .92); B[8].add(this.faixa); } const n = this.faixa.geometry.attributes.position.count / 3; this.faixa.visible = g.braco > .3 && g.w > .01; this.faixa.geometry.setDrawRange(0, Math.round(n * g.w) * 3); } o.set = 0; return;
      } else { const w = smooth(0, .3, u), r = smooth(.32, .55, u); P.copy(fp ? V(.22, -.3, -.3) : abs(.26, 1.2, -.2)).lerp(fp ? V(.25, .02, -.3) : abs(.36, 1.78, .16), w).lerp(fp ? V(.1, .05, -.6) : abs(.14, 1.7, -.55), r); qe(q, -.4 + r * 1.2, 0, 0); if (segura && fp) { P.set(.19, -.2 + Math.sin(this.t * 2) * .004, -.58); qe(q, -.25, .3, -.15); } R = P.clone().add(V(.03, -.05, .03)); if (fp) L = segura ? V(-.24, -.55, -.2) : V(-.2, -.2, -.45).lerp(V(-.24, -.5, -.2), r); }
      this.held.position.copy(P); this.held.quaternion.copy(q); this.arm(1, R, null, poleR); if (L) this.arm(-1, L, null, k === 'bandage' ? V(-1, -.7, 0) : poleL); else this.free(-1, swing, s); o.set = 0; return;
    }
    if (k === 'throw') { this.hold(''); this.arm(1, fp ? V(.1, -.1, -.6).lerp(V(.25, -.5, -.2), smooth(.6, 1, u)) : abs(.12, 1.55, -.5).lerp(abs(.26, .95, 0), smooth(.6, 1, u)), null, poleR); fp ? this.arm(-1, V(-.24, -.55, -.2), null, poleL) : this.free(-1, swing, s); return; }
    if (k === 'revive') { this.hold(''); const pr = Math.abs(Math.sin(u * 40)) * .05; for (const sd of [1, -1]) this.arm(sd, fp ? V(sd * .08, -.2 - pr, -.5) : V(sd * .08, .42 - pr, -.42), null, V(sd, 0, .4)); return; }
    if (k === 'mapa') { this.hold(''); for (const sd of [1, -1]) { const lh = qe(Q(), 1.35, sd * .35, sd * -.35); fp ? this.arm(sd, V(sd * .385, -.17, -.46), lh, V(sd * .8, -1, .3)) : this.arm(sd, abs(sd * .2, 1.22, -.36), null, V(sd * .6, -1, .2)); } return; }
    if (!W && !fp && !k && !p.ride && sp < .2 && !p.air && !s.dead) { this.hold(''); const C = CALMA[this.char] || CALMA.cowboy, r = Math.sin(this.t * 1.7) * .003; for (const n of [0, 1]) { const c = C[n], sd = n ? -1 : 1; if (c) this.arm(sd, V(c[0].x, c[0].y + r, c[0].z).applyQuaternion(this.hipQ).add(h1.set(this.hipP.x - 0, this.hipP.y - .946, this.hipP.z)), c[1], c[2]); else this.free(sd, swing * sd * -1, s); } return; }
    if (!W) { this.hold(''); if (k === 'whistle') this.arm(-1, fp ? V(-.13, -.27, -.42) : abs(0, 1.6, -.15), null, poleL); else fp ? this.arm(-1, V(-.26, -.6, -.1 + swing * .1), null, poleL) : this.free(-1, swing, s); if (p.ride) this.arm(1, fp ? V(.05, -.4, -.4) : V(.06, 1.12, -.36), null, poleR); else fp ? this.arm(1, V(.26, -.6, -.1 - swing * .1), null, poleR) : this.free(1, -swing, s); return; }
    // ---- arma na mão ----
    this.hold('w' + W + p.skin, weaponGeo(W, p.skin, this.lod)); const hip = p.type === 'rev' ? (fp ? V(.155, -.175, -.4) : V(.12, .06, -.47)) : fp ? V(.13, -.175, -.25) : V(.1, -.03, -.37), hq = Q(), P = V(), q = Q();
    if (fp) { const ax = p.type === 'rev' ? V(0, -.0865, -.4) : V(0, p.wt === 'escopeta' ? -.092 : -.0975, -.17); hip.lerp(ax, s.ads); const sw = 1 - s.ads * .85, bw = clamp(sp / 5, 0, 1.2) * sw; P.copy(hip).add(V(Math.sin(ph * .5) * .011 * bw + Math.sin(this.t * 1.1) * .0016 * sw - (p.swayX || 0) * sw, -Math.abs(Math.cos(ph * .5)) * .013 * bw + Math.sin(this.t * 1.6) * .002 * sw - (p.swayY || 0) * sw, 0)); qe(q, 0, .02 * (1 - s.ads) - (p.swayX || 0) * 1.4 * sw, -(p.swayX || 0) * 1.2 * sw); if (s.run > .02 && !act) { P.lerp(long ? V(.05, -.22, -.3) : V(.2, -.3, -.3), s.run); q.slerp(qe(hq, long ? .25 : -.55, long ? .85 : .1, .1), s.run); } }
    else {
      const lo = long ? V(.13, -.28, -.20) : V(.25, -.44, -.12), lq = long ? qe(Q(), -.42, .75, .1) : qe(Q(), -1.0, .08, 0), rn = s.run * (1 - s.aim); if (long) { lo.lerp(V(.06, -.24, -.29), rn); lq.slerp(qe(hq, .55, .95, .1), rn); } const sl = Math.sin(ph - .35) * A; if (long) { lo.x += sl * .05; lo.z += sl * .045; lq.multiply(qe(hq, Math.sin(ph * 2 - 1) * A * .06, 0, sl * .12)); lo.applyAxisAngle(V(0, 1, 0), -(this.tc || 0) * .8); } else { lo.z += sl * .34; lo.y += Math.max(0, -sl) * .16 + Math.max(0, sl) * .05; lo.x += sl * .05; lq.multiply(qe(hq, -sl * .5, 0, 0)); } lo.y += s.air * (this.vv > 0 ? .05 : .15); lo.x += this.cp.x; lo.z += this.cp.z * .5; lo.y += 1.5 + (this.cp.y - 1.27) - (p.ride ? 0 : 0); hip.y += long ? .02 : .04; const ap = hip.applyQuaternion(pq).add(pv).add(V(0, 0, this.cp.z * .8)); P.copy(lo).lerp(ap, s.aim); q.copy(lq).slerp(pq, s.aim);
    }
    const kick = p.kick || 0; { const kv = V(0, kick * (fp ? .012 : .02), kick * (fp ? .055 : .06)).applyQuaternion(q); P.add(kv); q.multiply(qe(hq, kick * (p.type === 'rev' ? .28 : .1), 0, kick * .03)); }
    let Lh = null, rot = 0; const lw = V();
    // de perto, a recarga e a alavanca usam a arma com peças soltas; de longe basta a malha fechada
    const viva = !fp && !this.lod && (k === 'reload' || k === 'cycle' && long), mag = PENTE[p.wt] || 6, tem = act?.tem ?? 0, nb = Math.max(1, Math.min(act?.n ?? mag - tem, p.wt === 'winchester' ? 30 : mag)), C = k === 'reload' ? recarga(p.wt, u, nb) : null; let Rh = null;
    if (C) {
      const rv = p.type === 'rev', esc = p.wt === 'escopeta', io = C.io, go = C.on ? smooth(0, .4, C.f) * (1 - smooth(.64, 1, C.f)) : 0, tr = C.on ? pico(.3, .5, .6, .8, C.f) : 0; P.lerp(long ? V(.09, 1.2, -.33) : V(.06, 1.27, -.37), io); P.y -= s.crouch * .33 * io; q.slerp(long ? (esc ? qe(hq, C.ab * .2, .3, .2) : qe(hq, .3, .25, 1.0)) : qe(hq, C.sobe * .8 - C.desce * .35, .3 + C.desce * .3, .1), io); q.multiply(qe(hq, tr * .03, 0, tr * .04 - (C.fecha || 0) * .3)); P.y += (C.fecha || 0) * .02;
      const gate = (rv ? V(-.045, .03, -.02) : esc ? V(.0, .075, -.02) : V(.03, .03, -.03)).add(V(rv || esc ? -.04 : .045, -.02, .05)).applyQuaternion(q).add(P), cinto = abs(rv || esc ? -.15 : .17, .98, -.16); lw.lerpVectors(cinto, gate, C.on ? .72 + go * .28 : u < C.a ? smooth(C.a - .1, C.a, u) * .72 : (1 - smooth(C.b, C.b + .08, u)) * .72);
      if (rv || esc && u > .22 && u < C.b + .02) { if (!rv || u > .1 && u < C.b + .04) Lh = lw; } else if (!esc && u > .06 && u < C.b + .03) Rh = lw; rot = C.al || 0; if (esc && !Lh && C.ab > .02) Lh = lw.set(-.03, -.03 - C.ab * .13, -.27).applyQuaternion(q).add(P);
    } else if (k === 'cycle' && long) { rot = pico(.2, .4, .46, .68, u); q.multiply(qe(hq, rot * .11, 0, rot * .1)); P.y -= rot * .015; }
    else if (k === 'draw') { const w = 1 - smooth(0, 1, u); P.lerp(fp ? V(.22, -.45, -.18) : long ? V(.2, 1.65, .12) : V(.24, .98, -.02), w); q.slerp(qe(hq, long ? 1.2 : -1.2, 0, 0), w); }
    else if (k === 'pickup') { Lh = lw.copy(fp ? V(-.1, -.45, -.35) : V(-.12, .7, -.42)); }
    else if (k === 'whistle') Lh = lw.copy(fp ? V(-.13, -.27, -.42) : abs(0, 1.6, -.15));
    else if (k === 'bate') { const g = Math.abs(Math.sin(u * Math.PI * 3)), e = smooth(0, .12, u) * smooth(1, .88, u); Lh = lw.copy(fp ? V(-.24, -.5, -.2) : abs(-.24, 1.05, -.1)).lerp(fp ? V(-.2, -.42 + g * .24, -.62) : V(-.36, .86 + g * .42, .3), e); } // tapas no cavalo
    else if (k === 'empina') Lh = lw.copy(fp ? V(-.12, -.42, -.5) : abs(-.07, 1.2, -.42)); // firme na rédea
    let sp2 = p.type === 'rev' ? (k === 'draw' ? smooth(.25, .95, u) : p.spin || 0) : 0;
    if (sp2 > 0 && sp2 < 1) { const pv2 = V(0, .012, -.045), h = hq.setFromAxisAngle(V(1, 0, 0), sp2 * Math.PI * 2), Q2 = q.clone().multiply(h); this.held.quaternion.copy(Q2); this.held.position.copy(P).add(pv2.clone().applyQuaternion(q)).sub(pv2.applyQuaternion(Q2)); }
    else { this.held.position.copy(P); this.held.quaternion.copy(q); }
    if (viva) { const v = this.viva ||= new ArmaViva(this.group, true); v.troca(W, p.wt, p.skin); v.m.position.copy(this.held.position); v.m.quaternion.copy(this.held.quaternion); this.held.visible = false; v.posa(dt, { R: C, u, n: nb, tem, lev: rot }); if (C && C.on && C.f > .08 && C.f < .6) { const L = p.type === 'rev' ? .046 : .064, i = p.type === 'rev' ? 6 + (((C.i - v.giro) % 6) + 6) % 6 : p.wt === 'escopeta' ? 7 - Math.min(C.i, 1) : 0, z = L * (1 - C.entra) + .03 * (1 - smooth(0, .3, C.f)); v.solto(i ? v.camara(i, a) .add(b.set(0, 0, z)) : a.set(.02, .031, -.046 + z)); } }
    else { this.viva?.some(); if (this.key) this.held.visible = true; }
    const rh = q2.copy(q).multiply(RX90).clone(), wr = V(0, long ? 0 : -.012, long ? .035 : .012).applyQuaternion(q).add(P).sub(V(-.022, -.055, 0).applyQuaternion(rh)); if (rot) wr.add(V(0, -.05 * rot, .02 * rot)); Rh ? this.arm(1, Rh, null, poleR) : this.arm(1, wr, rh, poleR);
    if (Lh) this.arm(-1, Lh, null, poleL);
    else if (long) { // a mão esquerda segura o guarda-mato da frente no ponto mais longe que o braço alcança
      const lh = q.clone().multiply(LFORE), T = V(), O = V(-.178, .18, 0).applyQuaternion(this.cq).add(this.cp), pu = V(.03, -.05, 0).applyQuaternion(lh); for (let d = fp ? .3 : .36; d > .17; d -= .03) { T.set(0, .028, -d).applyQuaternion(q).add(P).sub(pu); if (fp || T.distanceTo(O) < UA + FA - .012) break; } this.arm(-1, T, lh, poleL); }
    else if (p.ride && !fp) { const y = clamp(p.hy || 0, -1.15, 1.15), c = Math.cos(y), n = Math.sin(y); this.arm(-1, V(-.05 * c - .4 * n, 1.14 - s.crouch * .1, .05 * n - .4 * c), null, poleL); this.redea = 1; }
    else if (s.ads > .25 || (fp && !p.ride && !s.run > .3)) { const lh = rh.clone(); this.arm(-1, V(-.004, -.045, -.0).applyQuaternion(q).add(P).sub(V(.036, -.05, .0).applyQuaternion(lh)), lh, poleL); }
    else fp ? this.arm(-1, V(-.26, -.6, -.1), null, poleL) : this.free(-1, swing, s);
  }
  free(side, sw, s) { // braço solto: ombro, cotovelo e punho atrasados um do outro
    const B = this.mesh.skeleton.bones, i = side > 0 ? 4 : 7, A = this.A || 0, f = -side, a = Math.sin(this.ph - .3) * f, b = Math.sin(this.ph - .95) * f, c = Math.sin(this.ph - 1.5) * f, r = s.run, id = Math.sin(this.t * .9 + side) * .03 * (1 - Math.min(1, A * 3)); const sb = s.air * clamp(this.vv / 4.5, 0, 1), ds = s.air * clamp(.35 - this.vv / 5, 0, 1); qe(B[i].quaternion, (a * A * lerp(.95, 1.25, r) - r * .15 + id) * (1 - s.air) + sb * 1.15 + ds * .55, a * A * -.18 * side, side * (.055 + sb * .35 + ds * 1.05 + r * .06 - a * A * .1)); qe(B[i + 1].quaternion, .24 + r * .95 + (b * .5 + .5) * A * lerp(.95, .8, r), 0, side * -.06); qe(B[i + 2].quaternion, c * A * .35 + .08, 0, 0); }
}

// começo do apoio de cada pata (fração do ciclo) no passo, no trote e no galope: dianteira direita e esquerda, traseira direita e esquerda
const W2 = new THREE.Vector3(), PISA = [[.75, .25, .5, 0], [1, .5, .5, 0], [.94, .8, .44, .3]], QUADRIL = [[.168, -.12, -.5], [-.168, -.12, -.5], [.17, -.06, .52], [-.17, -.06, .52]], CRESTA = V(0, .66, -.75).normalize(), CF = Math.atan2(.052, .56), CJ = Math.atan2(.04, .38), LF = Math.hypot(.56, .052), LJ = Math.hypot(.38, .04);
export class HorseRig {
  constructor(coat) { this.group = new THREE.Group(); this.mesh = skinned(horseGeo(coat), QB, CAVALO, SOMBRACAVALO); this.mesh.skeleton.bones[23].matrixWorld.identity(); this.vt = V(); this.coat = coat; this.group.add(this.mesh); this.f = Math.random(); this.t = Math.random() * 40; this.sp = 0; this.dead = 0; this.g = 0; this.sobe = this.arf = this.gal = this.A = 0; this.o = [{}, {}, {}, {}]; this.of = [0, 0, 0, 0]; this.st = [1, 1, 1, 1]; this.de = [0, 0, 0, 0]; this.hq = [0, 0, 0, 0]; this.toques = []; this.rq = Q(); this.cr = { a: 0, v: 0, y: 0, vy: 0 }; this.rabo = { x: 0, v: 0 }; this.tique = 3; this.or = [0, 0]; }
  setLod(l) { if (l === (this.lod || 0)) return; this.lod = l; this.mesh.geometry = horseGeo(this.coat, l); }
  get ph() { return this.f * TAU; }
  update(dt, p) {
    const B = this.mesh.skeleton.bones, S = Math.sin, C = Math.cos; this.t += dt; const t = this.t; this.sp = damp(this.sp, p.speed, 9, dt); const v = p.ar ? Math.max(this.sp, 0) : p.speed, mv = this.mv = damp(this.mv || 0, v > .15 ? 1 : 0, 7, dt), tr = this.trt = damp(this.trt || 0, smooth(2.7, 3.7, v), 5, dt), gal = this.gal = damp(this.gal, smooth(7.6, 9.4, v), 5, dt), D = this.mt = p.dead ? (this.mt || (dt > 0 ? 0 : 0)) + dt : 0, turn = p.turn || 0;
    // passada e apoio: o casco no chão anda exatamente a velocidade do cavalo
    const T = lerp(lerp(.5 + Math.min(1.6, v) * .22, .86, tr), 1.02, gal), duty = lerp(lerp(.64, clamp(.52 - v * .016, .38, .5), tr), clamp(.31 - v * .0085, .17, .25), gal), Lc = T / duty; this.f = wrap(this.f + dt * (v < .15 ? 0 : v / Lc)); const f = this.f, A = this.A = mv * lerp(.35, 1, Math.max(tr * .7, gal)), a1 = f * TAU, passo = mv * (1 - tr), trote = mv * tr * (1 - gal), g = mv * gal;
    this.g = damp(this.g, p.graze && v < .3 ? 1 : 0, 2.2, dt); const pas = this.g, ar = this.ar = damp(this.ar || 0, p.ar ? 1 : 0, 14, dt), de = this.des = damp(this.des || 0, p.vy < 0 ? 1 : 0, 9, dt), em = p.emp || 0, bo = this.bo = damp(this.bo || 0, p.boca || 0, 22, dt), pou = S(Math.min(1, p.pouso || 0) * Math.PI), chao = (1 - ar), repouso = (1 - mv) * (1 - pas * .6) * (1 - em) * smooth(.35, .6, S(t * .16));
    // corpo
    const sobe = (-C(2 * TAU * (f - .32)) * .009 * passo - C(2 * TAU * (f - duty / 2)) * .03 * trote - C(a1 - TAU * .58) * .058 * g) * chao - (.022 * passo + .035 * trote + .06 * g) * chao; this.arf = (C(a1 - TAU * .36) * .085 * g + S(2 * a1) * .008 * (passo + trote)) * chao;
    const bp = this.P = this.P || V(), bq = this.Q = this.Q || Q(); bp.set(repouso * -.018 - S(a1) * .012 * passo, 1.2 + sobe - pou * .13 - repouso * .012 + S(t * 1.3) * .003, 0); qe(bq, this.arf + em * .12 - pas * .07, S(a1 - .5) * .03 * passo, -turn * .09 * clamp(v / 8, 0, 1) + S(a1) * .022 * passo + repouso * .03);
    const M = D ? clamp((D - .1) / .62, 0, 1) ** 2 : 0; if (D) { const cede = smooth(0, .35, D), q = D > .72 ? Math.abs(S((D - .72) * 13)) * Math.exp(-(D - .72) * 8) * .05 : 0; bp.set(-.35 * M, lerp(1.2 - cede * .24, .3, M) + q, 0); qe(bq, -.16 * cede * (1 - M), 0, 1.5 * M + .06 * cede - q); }
    // patas
    const pu = this.pu = this.pu || [V(), V(), V(), V()], ho = this.ho = this.ho || [Q(), Q(), Q(), Q()], H = this.H = this.H || V(), Pf = h6, y = this.group.rotation.y, dy = Math.atan2(S(y - (this.yA ?? y)), C(y - (this.yA ?? y))); this.yA = y; let teto = 9;
    for (let n = 0; n < 4; n++) {
      const fr = n < 2, sd = n % 2 ? -1 : 1, c0 = lerp(lerp(PISA[0][n], PISA[1][n], tr), PISA[2][n] + .22, gal), hq = wrap(f - c0), o = volta(this.o[n], hq, duty, T * (fr ? .46 : .5), T, Lc, fr ? lerp(lerp(.1, .2, tr), .34, gal) : lerp(lerp(.075, .15, tr), .27, gal), .1, lerp(.6, .8, gal), lerp(.8, .17, gal), lerp(1.5, 2, Math.max(tr * .5, gal)), .62);
      if (mv > .4 && !D && !p.ar && this.hq[n] > .55 && hq < .45 && this.toques.length < 8) this.toques.push(n); this.hq[n] = hq;
      if (mv < .3 && v < .15 && !D && em < .05) { this.of[n] -= dy; const par = this.st[n ^ 1], di = this.st[n ^ 2]; if (this.st[n] >= 1 && Math.abs(this.of[n]) > .2 && par >= 1 && di >= .6) { this.st[n] = 0; this.de[n] = this.of[n]; } if (this.st[n] < 1) { this.st[n] = Math.min(1, this.st[n] + dt / .3); this.of[n] = this.de[n] * (1 - smooth(0, 1, this.st[n])); } } else { this.of[n] = damp(this.of[n], 0, 12, dt); this.st[n] = 1; }
      const ps = this.st[n] < 1 ? S(this.st[n] * Math.PI) * .1 : 0, of = this.of[n] * (1 - mv), bx = sd * lerp(.165, .12, gal * mv), bz = (fr ? -.5 : .6) + (n === 1 ? -.03 : n === 0 ? .03 : 0) * (1 - mv) - pas * (n === 0 ? .16 : n === 1 ? -.05 : 0), des = n === 2 ? repouso : 0; let gg = o.g * mv - des * .55, yy = o.y * mv + ps + (o.u > 0 ? mv * (1 - mv) * .2 : 0);
      if (em > 0 && !fr) gg = -.72 * em; const P = pu[n].set(bx * C(of) + bz * S(of), 0, -bx * S(of) + bz * C(of) - o.s * mv); if (em > 0 && !fr) { P.y = .3 * em; P.z += .34 * em; } const pz = em > 0 ? -.03 : gg > 0 ? -.01 : -.115, cg = C(gg), sg = S(gg); P.y += .2 + yy + (-.2 - (-.2 * cg - pz * sg)); P.z += pz - (-.2 * sg + pz * cg); qe(ho[n], gg, of, 0);
      // a escápula e a garupa acompanham a pata: dão alcance e tiram a dureza
      const J = B[4 + n * 3], R = QUADRIL[n], k = clamp((P.z - bz) / .5, -1, 1) * (1 - em) * chao; J.position.set(R[0], R[1] + (fr ? Math.abs(k) * .012 + Math.min(.03, o.y * .1) * mv : Math.min(.02, o.y * .08) * mv), R[2] + k * (fr ? .075 : .06)); H.copy(J.position).applyQuaternion(bq); const dh = Math.hypot(P.x - H.x - bp.x, P.z - H.z - bp.z), L = fr ? .879 : LF + LJ - .003; teto = Math.min(teto, P.y + Math.sqrt(Math.max(.05, L * L - dh * dh)) - H.y + o.u * mv * 1.4 + ps * 4 + (fr && em ? 9 : 0));
    }
    if (!D) bp.y = lerp(Math.min(bp.y, teto), bp.y, ar); this.sobe = (bp.y - 1.2) * (1 - ar) + pou * .13; B[0].position.copy(bp); B[0].quaternion.copy(bq); Pf.set(0, 0, -1).applyQuaternion(bq); const frente = (this.Pf = this.Pf || V()).copy(Pf), atras = (this.Pt = this.Pt || V()).copy(Pf).negate();
    for (let n = 0; n < 4; n++) {
      const i = 4 + n * 3, fr = n < 2, sd = n % 2; H.copy(B[i].position).applyQuaternion(bq).add(bp); fr ? perna(B, i, bq, H, pu[n], frente, .54, .34) : perna(B, i, bq, H, pu[n], atras, LF, LJ, true, CF, CJ); B[i + 2].quaternion.copy(q5).invert().multiply(ho[n]);
      const k = D ? smooth(.12, .6, D) : fr ? Math.max(ar, em) : ar; if (k < .01) continue; // no ar, empinado e caído: ângulos direto nos ossos
      const pt = S(t * 9.5 + sd * 2.7), pd = S(t * 9.5 + sd * 2.7 - .9), X = D ? (fr ? [[.35, -.5, -.3], [.1, -.95, -.5]][sd] : [[-.18, .3, -.2], [.12, .5, -.3]][sd]) : fr ? em > ar ? [.95 + pt * .5, -1.45 + pd * .75, -.75 + pd * .5] : [lerp(1.05 + sd * .14, .62 + sd * .16, de), lerp(-1.95 + sd * .22, -.26, de), lerp(-1.05, .12, de)] : [lerp(-.72 + sd * .1, -.32 + sd * .14, de), lerp(.12, .95 - sd * .1, de), lerp(-.6, -.75, de)];
      for (let c = 0; c < 3; c++) { qe(q6, X[c], 0, D && !c ? sd ? -.03 : -.3 : 0); B[i + c].quaternion.slerp(q6, k); }
    }
    // pescoço e cabeça: o balanço do pescoço paga o do corpo e a cabeça fica quase nivelada
    const nod = S(2 * a1 - 1.1) * .045 * passo + S(2 * a1 - .4) * .018 * trote + C(a1 - TAU * .72) * .12 * g, olha = S(t * .37) * .14 + S(t * .83 + 2) * .06, bx = B[1].quaternion;
    qe(bx, -this.arf * .7 - nod - .05 * trote - g * .3 - pas * 1.47 + S(t * .8) * .025 * (1 - mv) + lerp(.12, -.3, de) * ar + em * (.12 + (p.boca || 0) * .1) - pou * .16 - M * .42, turn * .27 + olha * .3 * (1 - A) * (1 - pas) + S(t * 5) * em * .05, 0);
    qe(B[2].quaternion, -this.arf * .2 + nod * .75 + g * .24 + pas * .62 + S(t * 1.1) * .03 * (1 - mv) + lerp(-.1, .3, de) * ar - em * .45 + (p.boca || 0) * (.32 + S(t * 30) * .02), turn * .17 + olha * (1 - A * .8) * (1 - pas * .7), S(t * .61) * .035 * (1 - A) + S(t * 6) * em * .08);
    { const w = Math.max(0, S(t * 7)) * .13 * pas * (bo < .05 ? 1 : 0), q = S(t * 34) * bo; if (w > .004) { qe(B[16].quaternion, -w, S(t * 3.5) * .06, 0); qe(B[17].quaternion, w * .4, 0, 0); } else { qe(B[16].quaternion, -(bo * .5 + q * .035), 0, q * .03); qe(B[17].quaternion, bo * .42 + q * .07, 0, S(t * 27) * bo * .06); } B[17].position.y = -.329 + bo * .012; }
    // orelhas: atentas, viram sozinhas, coladas para trás no galope e no relincho
    this.tique -= dt; if (this.tique < 0) { this.tique = .7 + Math.random() * 3.2; const q = Math.random(); if (q < .7) this.or[Math.random() * 2 | 0] = 1; else this.rabo.v += (Math.random() < .5 ? -1 : 1) * 9 * (1 - g); } const tras = Math.max(g * .55, bo * .8, em * .4, M);
    for (const n of [0, 1]) { const k = this.or[n] = Math.max(0, this.or[n] - dt * 2.6), sd = n ? -1 : 1, q = S(k * Math.PI) ; qe(B[18 + n].quaternion, tras * .75 + q * .28 + S(t * .7 + n * 2) * .06, sd * (q * -.9 - S(t * .43 + n) * .16 * (1 - g)), sd * (-tras * .12 - q * .12)); }
    // cauda e crina: mola com atraso, sobem com o vento do galope
    const R = this.rabo, cr = this.cr, h = Math.min(dt, .05), va = dt > 0 ? clamp((sobe - (cr.y || 0)) / Math.max(dt, .004), -2, 2) : 0; cr.y = sobe; R.v += (-R.x * 26 - R.v * 3.4 - turn * 7 * clamp(v / 5, 0, 1) + S(a1) * (passo * 1.4 + g * .8)) * h; R.x = clamp(R.x + R.v * h, -.9, .9); cr.v += (-cr.a * 70 - cr.v * 7 - va * 9) * h; cr.a = clamp(cr.a + cr.v * h, -.5, .5);
    const er = g * .85 + trote * .22 + ar * .5 + em * .4 + bo * .1; qe(B[3].quaternion, er + cr.a * .5 + S(t * 1.2) * .02 - M * .2, R.x * .25, R.x * .55); qe(B[20].quaternion, g * .34 + S(a1 - .9) * .16 * g + S(2 * a1 - .9) * .05 * trote + cr.a * .5, R.x * .2, R.x * .5 - R.v * .022); qe(B[21].quaternion, g * .1 + S(a1 - 1.9) * .24 * g + S(2 * a1 - 1.8) * .07 * trote, 0, R.x * .3 - R.v * .05);
    // vento que os fios sentem: o do mundo menos a corrida do cavalo, com um pouco de atraso
    { const y = this.group.rotation.y, W = VENTO.value, k = .5 + W.z * 5.5, e = B[23].matrixWorld.elements; W2.set(W.x * k + S(y) * v, -p.vy * .5 || 0, W.y * k + C(y) * v); this.vt.lerp(W2, 1 - Math.exp(-5 * dt)); e[12] = this.vt.x; e[13] = this.vt.y; e[14] = this.vt.z; }
    { const a = p.redea, r = this.rd ||= V(0, .442, -.262); this.rk = damp(this.rk || 0, a ? 1 : 0, 11, dt); if (a) r.copy(a).sub(bp).applyQuaternion(q6.copy(bq).invert()); B[24].position.set(0, .442, -.262).lerp(r, this.rk); } // rédeas: na mão de quem monta ou pousadas no pescoço
    B[22].quaternion.setFromAxisAngle(CRESTA, -Math.max(0, g * (.42 + S(a1 * 2 - .7) * .16 + S(t * 13) * .06) + Math.abs(cr.a) * .8 + trote * .08 + ar * .3 + em * .22 + S(t * 1.6) * .015));
  }
}
