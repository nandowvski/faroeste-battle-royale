// Bots: perto dos jogadores pensam e lutam de verdade; longe, só caminham para a zona. O diretor cuida do ritmo da partida.
import { WEAPONS } from './data.js';
import { TOWNS } from './world.js';
import { frente, angN, RIDE_Y } from './jogo.js';
import { clamp, damp, dampAng, TAU } from './util.js';
const R = Math.random, dst = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export class Bots {
  constructor(j) { this.j = j; this.L = j.atores.filter(a => a.bot); for (const a of this.L) { a.b = { pensa: R() * .4, meta: null, alvo: null, visto: 0, reag: 0, lado: 1, ladoT: 0, tiro: 0, pente: WEAPONS.revolver.mag, preso: 0, fila: [], casas: new Set(), band: 1 + (R() * 2 | 0), errou: 0 }; } this.acumD = 0; }
  perto(a) { let m = 1e9; for (const h of this.j.atores) if (!h.bot) { const c = h === this.j.eu && this.j.cam.z < 3000 ? this.j.cam : this.j.atores[h.olha] || h; m = Math.min(m, Math.hypot(c.x - a.x, c.z - a.z)); } return m; }
  update(dt) {
    this.fr = (this.fr || 0) + 1; let n = 0; for (const a of this.L) { if (!this.j.vivo(a)) continue; const b = a.b; b.dt = (b.dt || 0) + dt; if ((this.fr + a.id) % 20 === 0 || b.d === undefined) { const o = b.d; b.d = this.perto(a); if (o > 230 && b.d <= 230) this.assentar(a); } if (b.d < 230) { this.pleno(a, b.dt); b.dt = 0; n++; } else if ((this.fr + a.id) % 12 === 0) { this.longe(a, b.dt); b.dt = 0; } }
    this.ativos = n;
  }
  assentar(a) { const W = this.j.W, h = a.cav !== null ? this.j.cavalos[a.cav] : null, p = h || a; for (let k = 0; k < 20 && W.blocked(p.x, p.z); k++) { p.x += (R() - .5) * 9; p.z += (R() - .5) * 9; } p.y = W.height(p.x, p.z); a.x = p.x; a.z = p.z; a.y = p.y; a.chao = true; a.b.fila = []; a.b.meta = null; }
  // ---------- eventos ----------
  ouviu(q, onde = q) { for (const a of this.L) if (this.j.vivo(a) && a.time !== q.time && !a.b.alvo && a.b.d < 260) { const d = dst(a, onde); if (d < 130 && R() < .5) { a.b.som = { x: onde.x + (R() - .5) * d * .25, z: onde.z + (R() - .5) * d * .25, t: 6 }; } } }
  apanhou(a, by) { if (by.time === a.time) return; const b = a.b; b.ladoT = 0; if (!b.alvo || R() < .6) { if (b.alvo !== by) b.reag = .25 + R() * .4; b.alvo = by; b.visto = 0; } }
  ganhou(a, it) { const b = a.b; if (it.t === 'arma') { a.arma = it.id; b.pente = WEAPONS[it.id].mag; } else if (it.t === 'bandagem') b.band += it.n || 1; else if (it.t === 'jaqueta') this.j.avisar('look', { a: a.id, o: { jaqueta: it.id } }); }
  // ---------- longe: abstrato ----------
  metaLonge(a) { const j = this.j, z = j.z, b = a.b; const fora = z && Math.hypot(a.x - z.nx, a.z - z.nz) > z.nr * .85; if (fora) { const an = R() * TAU, d = Math.sqrt(R()) * z.nr * .75; return { x: z.nx + Math.cos(an) * d, z: z.nz + Math.sin(an) * d }; } if (R() < .5) { const c = TOWNS.filter(t => !z || Math.hypot(t.x - z.nx, t.z - z.nz) < z.nr); if (c.length) { const t = c[R() * c.length | 0]; return { x: t.x + (R() - .5) * 60, z: t.z + (R() - .5) * 60 }; } } const an = R() * TAU, d = 100 + R() * 250; return { x: clamp(a.x + Math.cos(an) * d, -1800, 1800), z: clamp(a.z + Math.sin(an) * d, -1800, 1800) }; }
  longe(a, dt) {
    const j = this.j, b = a.b; if (a.st === 'caido') return; const li = this.lider(a); if (!b.meta || dst(a, b.meta) < 12) { b.meta = li ? { x: li.x + (R() - .5) * 8, z: li.z + (R() - .5) * 8 } : this.metaLonge(a); b.para = li ? 0 : R() < .5 ? 10 + R() * 40 : 0; } else if (li && dst(b.meta, li) > 40) b.meta = null; if (b.para > 0) { b.para -= dt; a.vx = a.vz = 0; const z = j.z; if (z && Math.hypot(a.x - z.nx, a.z - z.nz) > z.nr) b.para = 0; return; } if (!b.meta) return;
    const h = a.cav !== null ? j.cavalos[a.cav] : null, v = h ? 11 : 4.6, dx = b.meta.x - a.x, dz = b.meta.z - a.z, d = Math.hypot(dx, dz) || 1, q = Math.min(d, v * dt); a.x += dx / d * q; a.z += dz / d * q; a.y = j.W.height(a.x, a.z); a.yaw = Math.atan2(-dx, -dz); if (h) { h.x = a.x; h.z = a.z; h.y = a.y; h.yaw = a.yaw; h.vel = v; } else if (d > 160 && !j.semCav) { const m = j.cavalos.find(c => c.dono === a.id && c.r === null && c.st !== 'morto' && c.st !== 'sumiu'); if (m) { m.x = a.x; m.z = a.z; m.y = a.y; j.ped_monta({ i: a.id, h: m.id }); } }
  }
  lider(a) { if (this.j.tamEq < 2) return null; for (const b of this.j.atores) if (b.time === a.time && b.st === 'vivo') return b === a ? null : b; return null; }
  // ---------- perto: completo ----------
  ve(a, q, d) { const j = this.j, z = Math.abs(angN(Math.atan2(-(q.x - a.x), -(q.z - a.z)) - a.yaw)); if (d > 14 && z > 1.35 && a.b.alvo !== q) return false; return j.W.los(a, j.olho(a), q, j.olho(q) - (q.st === 'caido' ? 0 : .35)); }
  pensar(a) {
    const j = this.j, b = a.b, z = j.z; let m = null, md = 1e9;  for (const q of j.atores) { if (q.time === a.time || !j.vivo(q)) continue; const d = dst(a, q); let p = d + (q.st === 'caido' ? 60 : 0) - (q === b.alvo ? 15 : 0) + (q.cr > .5 && d > 30 ? 20 : 0); const alc = b.manso && q.bot ? 22 : 95; if (d > alc && q !== b.alvo || p > md || d > 170 || (b.manso && q.bot && d > 40)) continue; if (!this.ve(a, q, d)) continue; md = p; m = q; }
    if (m) { if (m !== b.alvo) { b.alvo = m; b.reag = .35 + R() * .6 + dst(a, m) * .006; } b.visto = 0; b.ux = m.x; b.uz = m.z; } else if (b.alvo) { b.visto += .3; if (b.visto > 5 || !j.vivo(b.alvo)) { b.alvo = null; } }
    if (b.alvo) { if (a.cav !== null && dst(a, b.alvo) < 75) j.ped_desce({ i: a.id }); return; }
    // companheiro caído
    const cai = j.aliados(a).find(q => q.st === 'caido' && dst(a, q) < 70); if (cai) { b.meta = { x: cai.x, z: cai.z, rev: cai.id }; b.fila = []; return; } if (b.meta?.rev !== undefined) b.meta = null;
    if (z && Math.hypot(a.x - z.nx, a.z - z.nz) > z.nr * .92 && (z.fechando || z.tempo < 50 || Math.hypot(a.x - z.x, a.z - z.z) > z.r - 30)) { if (!b.meta?.zona) { b.fila = []; const an = R() * TAU, d = Math.sqrt(R()) * z.nr * .7; b.meta = { x: z.nx + Math.cos(an) * d, z: z.nz + Math.sin(an) * d, zona: 1 }; } this.montar(a); return; }
    if (b.som?.t > 0 && !b.fila.length) { b.som.t -= .3; if (R() < .4) b.meta = { x: b.som.x, z: b.som.z }; }
    const li = this.lider(a); if (li && dst(a, li) > 26) { b.fila = []; b.meta = { x: li.x + (R() - .5) * 8, z: li.z + (R() - .5) * 8 }; this.montar(a); return; }
    if (b.fila.length || (b.meta && dst(a, b.meta) > 3 && !b.meta.zona)) return; if (a.cav !== null) j.ped_desce({ i: a.id });
    let c = null, cd = 110; for (const q of j.W.builds) { if (q.z > 3000 || b.casas.has(q)) continue; const d = Math.hypot(q.x - a.x, q.z - a.z); if (d < cd && (!z || Math.hypot(q.x - z.nx, q.z - z.nz) < z.nr + 60) && R() < .7) { cd = d; c = q; } }
    if (c) { b.casas.add(c); const L = [...j.loot.values()].filter(l => Math.abs(l.x - c.x) < 9 && Math.abs(l.z - c.z) < 9 && l.y - c.inn[1] < 1.6).slice(0, 2); b.fila = [{ x: c.out[0], z: c.out[2] }, { x: c.inn[0], z: c.inn[2] }, ...L.map(l => ({ x: l.x, z: l.z, id: l.id })), { x: c.inn[0], z: c.inn[2] }, { x: c.out[0], z: c.out[2], pausa: 2 }]; b.meta = b.fila.shift(); } else { b.meta = this.metaLonge(a); this.montar(a); }
  }
  montar(a) { const j = this.j, b = a.b; if (a.cav !== null || j.semCav || !b.meta || dst(a, b.meta) < 110) return; const m = j.cavalos.find(c => c.dono === a.id && c.r === null && !['morto', 'sumiu'].includes(c.st)) || j.cavalos.find(c => c.r === null && c.dono === null && !['morto', 'sumiu'].includes(c.st) && dst(c, a) < 25); if (!m) return; if (dst(m, a) < 4) j.ped_monta({ i: a.id, h: m.id }); else if (m.st !== 'vem' && m.dono === a.id) j.ped_chama({ i: a.id }); }
  pleno(a, dt) {
    const j = this.j, b = a.b, W = WEAPONS[a.arma]; b.pensa -= dt; if (b.pensa <= 0) { b.pensa = .3; if (a.st === 'vivo') this.pensar(a); }
    if (a.st === 'caido') { a.vx = damp(a.vx, 0, 5, dt); a.vz = damp(a.vz, 0, 5, dt); j.mover(a, dt); return; }
    let sx = 0, sz = 0, vel = 0; const q = b.alvo && j.vivo(b.alvo) ? b.alvo : null; if (b.para > 0) b.para -= dt;
    if (a.act?.k === 'bandage' || a.act?.k === 'revive') { if (a.act.k === 'revive' && a.act.t > 7.85) { j.ped_reviveu({ i: a.id, a: b.meta?.rev ?? 0 }); a.act = null; b.meta = null; } else if (a.act.k === 'bandage' && a.act.t > 3.9) { j.ped_cura({ i: a.id }); a.act = null; } }
    else if (q) {
      const d = dst(a, q), vis = b.visto === 0; b.reag -= dt; b.ladoT -= dt; if (b.ladoT <= 0) { b.ladoT = .8 + R() * 1.6; b.lado = R() < .5 ? -1 : 1; b.agacha = R() < .25 && d > 18; if (R() < .25) b.lado = 0; } const alvoYaw = Math.atan2(-((vis ? q.x : b.ux) - a.x), -((vis ? q.z : b.uz) - a.z)); a.yaw = dampAng(a.yaw, alvoYaw, 9, dt); const dy = j.olho(q) - .4 - j.olho(a); a.pitch = damp(a.pitch, Math.atan2(dy, d), 9, dt); a.aim = 1; const id = a.arma.startsWith('win') ? 55 : a.arma.startsWith('rifle') ? 32 : 18, f = frente(a.yaw), rx = -f[2], rz = f[0]; const av = !vis ? 1 : d > id * 1.4 ? .9 : d < id * .5 ? -.6 : 0; sx = f[0] * av + rx * b.lado * .8; sz = f[2] * av + rz * b.lado * .8; vel = vis ? 2.6 : 3.8; a.cr = damp(a.cr, b.agacha && vis ? 1 : 0, 8, dt); if (a.cr > .5) vel = 1.3;
      if (!vis && a.hp < 45 && b.band > 0) { b.band--; j.acao(a, 'bandage'); }
      b.tiro -= dt; if (vis && b.reag <= 0 && b.tiro <= 0 && !a.act) { if (b.pente <= 0) { j.acao(a, 'reload', W.reload); j.audio.tocar(W.long ? 'recarga_long' : 'recarga_rev', { x: a.x, y: a.y + 1, z: a.z }); b.pente = W.mag; b.tiro = W.reload; } else this.atira(a, q, d, W); }
    } else {
      a.aim = 0; a.cr = damp(a.cr, 0, 8, dt); a.pitch = damp(a.pitch, 0, 4, dt); const m = b.meta; if (m && !(b.para > 0)) { const dx = m.x - a.x, dz = m.z - a.z, d = Math.hypot(dx, dz); if (m.rev !== undefined && d < 1.7) { j.acao(a, 'revive'); } else if (d < (m.id !== undefined ? .9 : a.cav !== null ? 6 : .8)) { if (m.id !== undefined) { const l = j.loot.get(m.id); if (l && (l.it.t !== 'arma' || a.arma === 'revolver' || WEAPONS[l.it.id].rare)) { j.ped_pega({ id: m.id, i: a.id }); } b.para = .8 + R(); } if (m.pausa) b.para = R() * m.pausa; if (m.zona) b.para = 3 + R() * 9; b.meta = b.fila.shift() || null; b.preso = 0; } else { sx = dx / d; sz = dz / d; vel = b.fila.length ? 3.1 : m.zona || d > 40 ? 5.1 : 3.4; } }
    }
    const h = a.cav !== null ? j.cavalos[a.cav] : null; if (h) { if (h.r === a.id) { if (b.meta && !(b.para > 0) && !q) j.andarCavalo(h, b.meta.x, b.meta.z, 12.5 * h.mult, dt); else { h.vel = damp(h.vel, 0, 2, dt); } a.x = h.x; a.y = h.y; a.z = h.z; if (!q) a.yaw = h.yaw; if (h.pr > .3) b.preso += dt; } return; }
    if (vel) { const l = Math.hypot(sx, sz) || 1; sx /= l; sz /= l; if (b.desv > 0) { b.desv -= dt; const c = Math.cos(b.ang), s = Math.sin(b.ang); [sx, sz] = [sx * c - sz * s, sx * s + sz * c]; } if (!q) a.yaw = dampAng(a.yaw, Math.atan2(-sx, -sz), 7, dt); } else vel = 0; a.corre = vel > 4.5; a.vx = damp(a.vx, sx * vel, 9, dt); a.vz = damp(a.vz, sz * vel, 9, dt); const ox = a.x, oz = a.z; j.mover(a, dt); a.stam = 1;
    if (vel > 1 && Math.hypot(a.x - ox, a.z - oz) < vel * dt * .3) { b.preso += dt; if (b.preso > .4 && !(b.desv > 0)) { b.desv = .5 + R() * .8; b.ang = (R() < .5 ? -1 : 1) * (.9 + R() * .9); b.n = (b.n || 0) + 1; if (b.n > 6) { b.n = 0; b.preso = 0; b.fila = []; b.meta = q ? b.meta : this.metaLonge(a); } if (R() < .3 && a.chao) a.vy = 5.4, a.chao = false; } } else if (b.preso > 0) b.preso -= dt * .3; else b.n = 0;
  }
  atira(a, q, d, W) {
    const j = this.j, b = a.b, humano = !q.bot, mov = Math.hypot(q.vx, q.vz), oy = j.olho(a), alto = R() < .1 + a.hab * .1 ? -.02 : -.45 - R() * .3, ty = q.st === 'caido' ? j.base(q) + .3 : j.olho(q) + alto; const s = (.013 + (1 - a.hab) * .017) * (humano ? 1.25 : 1) * (1 + mov * .13) * (a.cav !== null ? 1.8 : 1) * (W.type === 'winchester' ? .7 : 1) * (d < 12 ? 1.5 : 1) * (b.primeiro !== q ? 1.8 : 1) * (b.manso && !humano ? 3.2 : 1), g = () => (R() + R() + R() - 1.5) * 1.15; b.primeiro = q; const yaw = Math.atan2(-(q.x - a.x), -(q.z - a.z)) + g() * s, p = Math.atan2(ty - oy, d) + g() * s, f = frente(yaw, p);
    b.pente--; b.tiro = W.rate * (W.auto ? 1.1 : 1.25) + (R() < .3 ? .3 + R() * .5 : R() * .15); j.atirar(a, a.x, oy, a.z, f[0], f[1], f[2]); if (W.long) j.acao(a, 'cycle', Math.min(.7, W.rate * .85));
  }
  // ---------- ritmo ----------
  // ninguém passa a partida inteira sem ver gente: de tempos em tempos os mais próximos rumam para perto do jogador
  encontro() { const j = this.j; if ((this.en = (this.en || 0) + 1) % 45 || j.t < 40) return; for (const h of j.atores) { if (h.bot || h.st !== 'vivo') continue; const L = this.L.filter(a => a.st === 'vivo' && a.time !== h.time && !this.lider(a)).map(a => [dst(a, h), a]).sort((a, b) => a[0] - b[0]); if (!L.length || L[0][0] < 200) continue; const [d, a] = L[0]; if (d > 1100 || (j.z && Math.hypot(h.x - j.z.x, h.z - j.z.z) > j.z.r)) continue; const an = R() * TAU; a.b.meta = { x: clamp(h.x + Math.cos(an) * 70, -1850, 1850), z: clamp(h.z + Math.sin(an) * 70, -1850, 1850) }; a.b.para = 0; } }
  diretor() {
    const j = this.j; if (!j.explorar) this.encontro(); if (!j.z || j.cfg.bots !== 'completar' || (this.dn = (this.dn || 0) + 1) % 2) return; const N = j.atores.length, alvo = 1 + (N - 1) * Math.max(0, 1 - j.t / j.T) ** .95, v = j.vivos; for (const a of this.L) a.b.manso = v < alvo - 1; if (v <= alvo + 1.5 || v <= 6) return;
    const L = this.L.filter(a => j.vivo(a) && a.b.d > 260 && !j.aliados(a).some(b => !b.bot)); if (L.length < 2) return; const m = L[R() * L.length | 0], o = L.filter(a => a.time !== m.time && a.st === 'vivo'); if (!o.length) return; o.sort((a, b) => dst(a, m) - dst(b, m)); const k = o[R() * Math.min(4, o.length) | 0]; m.por = k.id; m.cont = 0; j.matar(m, k, k.arma);
  }
}
