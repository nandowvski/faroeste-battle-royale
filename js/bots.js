// Bots: perto dos jogadores pensam e lutam de verdade; longe, só caminham para a zona. O diretor cuida do ritmo da partida.
import { alca, queda, voo } from './balas.js';
import { WEAPONS, poeGear } from './data.js';
import { TOWNS, HALF } from './world.js';
import { frente, angN, raridade, GALOPE } from './jogo.js';
import { coberto, livreProximo } from './rota.js';
import { Caminhos, abrigado, linhaPe, linhaLarga } from './caminho.js';
import { clamp, damp, dampAng, TAU } from './util.js';
const DESCE = 8, MONTA = 16; // metros: desce do cavalo com o inimigo a menos de 8, monta de novo quando ele passa de 16
const R = Math.random, dst = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export class Bots {
  constructor(j) { this.j = j; this.cam = new Caminhos(j.W); this.L = j.atores.filter(a => a.bot); for (const a of this.L) { a.b = { pensa: R() * .4, meta: null, alvo: null, visto: 0, reag: 0, lado: 1, ladoT: 0, tiro: 0, pente: WEAPONS.revolver.mag, preso: 0, fila: [], casas: new Set(), band: 1 + (R() * 2 | 0), errou: 0 }; } this.acumD = 0; }
  perto(a) { let m = 1e9; for (const h of this.j.atores) if (!h.bot) { const c = h === this.j.eu && this.j.cam.z < 3000 ? this.j.cam : this.j.atores[h.olha] || h; m = Math.min(m, Math.hypot(c.x - a.x, c.z - a.z)); } return m; }
  update(dt) {
    this.fr = (this.fr || 0) + 1; let n = 0; for (const a of this.L) { if (!this.j.vivo(a)) continue; const b = a.b; b.dt = (b.dt || 0) + dt; if ((this.fr + a.id) % 20 === 0 || b.d === undefined) { const o = b.d; b.d = this.perto(a); if (o > 230 && b.d <= 230) this.assentar(a); } if (b.d < 230) { this.pleno(a, b.dt); b.dt = 0; n++; } else if ((this.fr + a.id) % 12 === 0) { this.longe(a, b.dt); b.dt = 0; } }
    this.ativos = n; this.cam.update(Math.min(1.2, .08 + dt * 60)); // em FPS alto, menos por quadro: por segundo dá no mesmo
  }
  assentar(a) { const W = this.j.W, h = a.cav !== null ? this.j.cavalos[a.cav] : null, p = h || a; for (let k = 0; k < 20 && W.blocked(p.x, p.z); k++) { p.x += (R() - .5) * 9; p.z += (R() - .5) * 9; } p.y = W.height(p.x, p.z); a.x = p.x; a.z = p.z; a.y = p.y; a.chao = true; a.b.fila = []; a.b.meta = null; a.b.monta = a.b.giro = a.b.v = null; this.solta(a.b); }
  // ---------- eventos ----------
  ouviu(q, onde = q) { for (const a of this.L) if (this.j.vivo(a) && a.time !== q.time && !a.b.alvo && a.b.d < 260) { const d = dst(a, onde); if (d < 130 && R() < .5) { a.b.som = { x: onde.x + (R() - .5) * d * .25, z: onde.z + (R() - .5) * d * .25, t: 6 }; } } }
  apanhou(a, by) { if (by.time === a.time) return; const b = a.b; b.ladoT = 0; if (!b.alvo || R() < .6) { if (b.alvo !== by) b.reag = (.25 + R() * .4) * this.j.dif.reag; b.alvo = by; b.pertoT = 0; const d = dst(a, by), e = d * .12; b.ux = by.x + (R() - .5) * e; b.uy = by.y; b.uz = by.z + (R() - .5) * e; b.visto = .3; b.pensa = Math.min(b.pensa, .05); } }
  ganhou(a, it) { const b = a.b; if (it.t === 'arma') { a.arma = it.id; a.ws = it.s ?? null; b.pente = WEAPONS[it.id].mag; } else if (it.t === 'bandagem') b.band += it.n || 1; else if (it.t === 'jaqueta') this.j.avisar('look', { a: a.id, o: { jaqueta: it.id, pod: { jaq: it.s ?? null } } }); else if (it.t === 'chapeu') this.j.avisar('look', { a: a.id, o: { hat: it.id, pod: { hat: it.s ?? null } } }); else if (it.t === 'coldre' || it.t === 'bandoleira') this.j.avisar('look', { a: a.id, o: { gear: poeGear(a.gear, it.t[0], it.r), pod: { [it.t]: it.s ?? null } } }); }
  // ---------- longe: abstrato ----------
  metaLonge(a) { const j = this.j, z = j.z, b = a.b; const fora = z && Math.hypot(a.x - z.nx, a.z - z.nz) > z.nr * .85; if (fora) { const an = R() * TAU, d = Math.sqrt(R()) * z.nr * .75; return { x: z.nx + Math.cos(an) * d, z: z.nz + Math.sin(an) * d }; } if (R() < .5) { const c = TOWNS.filter(t => !z || Math.hypot(t.x - z.nx, t.z - z.nz) < z.nr); if (c.length) { const t = c[R() * c.length | 0]; return { x: t.x + (R() - .5) * 60, z: t.z + (R() - .5) * 60 }; } } const an = R() * TAU, d = 100 + R() * 250; return { x: clamp(a.x + Math.cos(an) * d, 150 - HALF, HALF - 150), z: clamp(a.z + Math.sin(an) * d, 150 - HALF, HALF - 150) }; }
  longe(a, dt) {
    const j = this.j, b = a.b; if (a.st === 'caido') return; const li = this.lider(a); if (!b.meta || dst(a, b.meta) < 12) { b.meta = li ? { x: li.x + (R() - .5) * 8, z: li.z + (R() - .5) * 8 } : this.metaLonge(a); b.para = li ? 0 : R() < .5 ? 10 + R() * 40 : 0; } else if (li && dst(b.meta, li) > 40) b.meta = null; if (b.para > 0) { b.para -= dt; a.vx = a.vz = 0; const z = j.z; if (z && Math.hypot(a.x - z.nx, a.z - z.nz) > z.nr) b.para = 0; return; } if (!b.meta) return;
    const h = a.cav !== null ? j.cavalos[a.cav] : null, v = h ? 11 : 4.6, dx = b.meta.x - a.x, dz = b.meta.z - a.z, d = Math.hypot(dx, dz) || 1, q = Math.min(d, v * dt); a.x += dx / d * q; a.z += dz / d * q; a.y = j.W.height(a.x, a.z); a.yaw = Math.atan2(-dx, -dz); if (h) { h.x = a.x; h.z = a.z; h.y = a.y; h.yaw = a.yaw; h.vel = v; } else if (d > 160 && !j.semCav) { const m = j.cavalos.find(c => c.dono === a.id && c.r === null && c.st !== 'morto' && c.st !== 'sumiu'); if (m) { m.x = a.x; m.z = a.z; m.y = a.y; j.ped_monta({ i: a.id, h: m.id }); } }
  }
  lider(a) { if (this.j.tamEq < 2) return null; for (const b of this.j.atores) if (b.time === a.time && b.st === 'vivo') return b === a ? null : b; return null; }
  // ---------- perto: completo ----------
  ve(a, q, d) { const j = this.j, z = Math.abs(angN(Math.atan2(-(q.x - a.x), -(q.z - a.z)) - a.yaw)); if (d > 14 && z > 1.35 && a.b.alvo !== q) return false; return j.W.los(a, j.olho(a), q, j.olho(q) - (q.st === 'caido' ? 0 : .35)); }
  longa(a) { return !!WEAPONS[a.arma].long; }
  // o quanto um item interessa a este bot (0: deixa onde está)
  util(a, it) {
    const w = it.t === 'arma' && WEAPONS[it.id], at = WEAPONS[a.arma]; if (w) return w.long && !at.long ? 6 : w.rare && !at.rare && (w.long || !at.long) ? 5 : 0; if (it.t === 'bandagem') return a.b.band < 4 ? 4 - a.b.band * .6 : 0;
    if (it.t === 'jaqueta') return raridade(it) > (a.jaqueta ? raridade({ t: 'jaqueta', id: a.jaqueta }) : -1) ? 2.5 : 0; if (it.t === 'chapeu') return raridade(it) > raridade({ t: 'chapeu', id: a.hat }) ? 1.5 : 0; return (it.t === 'coldre' || it.t === 'bandoleira') && !a.gear.includes(it.t[0]) ? 1.5 : 0;
  }
  // cavalo que este bot pode usar agora: o dele ou um sem dono bem perto
  cavaloDe(a, r = 1e9) { const j = this.j; if (j.semCav) return null; const ok = c => c.r === null && !['morto', 'sumiu'].includes(c.st) && dst(c, a) < r; return j.cavalos.find(c => c.dono === a.id && ok(c)) || j.cavalos.find(c => c.dono === null && ok(c) && dst(c, a) < 25) || null; }
  irA(a, m) { const b = a.b; b.fila = []; b.meta = m; b.para = 0; }
  // ponto livre e, se der, dentro da chuva que ainda vem
  livre(p) { return livreProximo(this.j.W, p.x, p.z) || p; }
  pensar(a) {
    const j = this.j, b = a.b, z = j.z, W = j.W, lim = Math.min(170, j.visao(a)), acha = Math.min(this.longa(a) ? 125 : 95, lim); let m = null, md = 1e9; b.dentro = abrigado(W, a.x, a.z, .3);
    for (const q of j.atores) { if (q.time === a.time || !j.vivo(q)) continue; const d = dst(a, q), p = d + (q.st === 'caido' ? 60 : 0) - (q === b.alvo ? 15 : 0) + (q.cr > .5 && d > 30 ? 20 : 0) - (q.b?.alvo === a ? 12 : 0); if (j.noite > .3 && !q.aceso && q !== b.alvo && d > 130 - 92 * j.noite && !(j.claro?.claro(q.x, q.z) > .25) && !(q.tiroT > 0)) continue; /* de noite, quem apaga o lampião some no escuro */ if (d > (b.manso && q.bot ? 22 : acha) && q !== b.alvo || p > md || d > lim || (b.manso && q.bot && d > 40)) continue; if (!this.ve(a, q, d)) continue; md = p; m = q; }
    if (m) { if (m !== b.alvo) { b.alvo = m; b.pertoT = 0; b.reag = (.35 + R() * .6 + dst(a, m) * .006) * j.dif.reag; } b.visto = 0; b.ux = m.x; b.uy = m.y; b.uz = m.z; }
    else if (b.alvo) { b.visto += .3; if (b.visto > (b.dentro ? 6 : 8) || !j.vivo(b.alvo)) { if (j.vivo(b.alvo) && a.hp > 45 && R() < .5) this.irA(a, { x: b.ux, y: b.uy, z: b.uz, busca: 1 }); b.alvo = null; b.cob = null; } }
    // companheiro caído: vem antes de tudo se não há inimigo à vista
    const cai = j.aliados(a).find(q => q.st === 'caido' && !j.espera(q) && dst(a, q) < 80); if (cai && (!b.alvo || b.visto > 1.5)) { if (b.meta?.rev !== cai.id) this.irA(a, { x: cai.x, y: cai.y, z: cai.z, rev: cai.id }); else { b.meta.x = cai.x; b.meta.z = cai.z; } b.alvo = null; return; } if (b.meta?.rev !== undefined) { b.meta = null; if (a.act?.k === 'revive') a.act = null; }
    if (b.alvo) return;
    // chuva: sai a tempo de chegar, contando a distância
    const f = z && Math.hypot(a.x - z.nx, a.z - z.nz) - z.nr * .92; if (f > 0 && (z.fechando || z.tempo < 20 + f / (a.cav !== null || this.cavaloDe(a, 60) ? 8 : 4) || Math.hypot(a.x - z.x, a.z - z.z) > z.r - 30)) { if (!b.meta?.zona || Math.hypot(b.meta.x - z.nx, b.meta.z - z.nz) > z.nr) { const an = R() * TAU, d = Math.sqrt(R()) * z.nr * .7; this.irA(a, { ...this.livre({ x: z.nx + Math.cos(an) * d, z: z.nz + Math.sin(an) * d }), zona: 1 }); } this.montar(a, 45); return; }
    if (a.hp < 72 && b.band > 0 && !a.act) { b.band--; j.acao(a, 'bandage'); return; }
    if (b.pente < WEAPONS[a.arma].mag && !a.act) return this.recarrega(a);
    if (b.som?.t > 0) { b.som.t -= .3; if (!b.meta?.id && !b.meta?.som && a.hp > 50 && R() < .3) { this.irA(a, { ...this.livre(b.som), som: 1 }); b.som = null; } else if (R() < .3) b.olha = Math.atan2(-(b.som.x - a.x), -(b.som.z - a.z)); }
    const li = this.lider(a); if (li && dst(a, li) > 26) { if (!b.meta?.li || dst(b.meta, li) > 14) this.irA(a, { ...this.livre({ x: li.x + (R() - .5) * 8, z: li.z + (R() - .5) * 8 }), li: 1 }); this.montar(a, 45); return; }
    // coisa boa no chão ali perto (de quem morreu, na frente das casas)
    if ((b.olhou = (b.olhou || 0) + 1) % 6 === 0 && !b.meta?.id && !b.dentro) { const l = this.achado(a, 24); if (l) { if (b.meta) b.fila.unshift(b.meta); b.meta = l; b.para = 0; return; } }
    if (b.meta) { if (!b.meta.casa) this.montar(a, 60); return; } if (b.fila.length || b.para > 0) return;
    this.rumo(a);
  }
  achado(a, r) { const j = this.j, b = a.b; let m = null, k = 0; for (const l of j.loot.values()) { const d = Math.hypot(l.x - a.x, l.z - a.z); if (d > r || Math.abs(l.y - a.y) > 2 || b.larga?.has(l.id)) continue; const u = this.util(a, l.it) / (6 + d); if (u > k && (a.cav === null || l.it.t !== 'chapeu')) { k = u; m = l; } } return m && { x: m.x, y: m.y, z: m.z, id: m.id }; }
  // próximo passo de quem está tranquilo: revistar uma casa enquanto precisa de equipamento, senão patrulhar
  rumo(a) {
    const j = this.j, b = a.b, z = j.z, precisa = !this.longa(a) || b.band < 2; let c = null, cd = this.longa(a) ? 130 : 450; if (precisa || R() < .25) for (const q of j.W.builds) { if (q.z > 3000 || b.casas.has(q)) continue; const d = Math.hypot(q.x - a.x, q.z - a.z); if (d < cd && (!z || Math.hypot(q.x - z.nx, q.z - z.nz) < z.nr + 60) && R() < .75) { cd = d; c = q; } }
    if (!c) { this.irA(a, { ...this.livre(this.metaLonge(a)), patrulha: 1 }); return this.montar(a, 60); }
    b.casas.add(c); const od = c.k & 1, w = (od ? c.d : c.w) / 2 + .5, d = (od ? c.w : c.d) / 2 + .5, L = [...j.loot.values()].filter(l => Math.abs(l.x - c.x) < w && Math.abs(l.z - c.z) < d).map(l => [this.util(a, l.it) - Math.max(0, l.y - c.inn[1] - 1.6) * .3, l]).filter(l => l[0] > 0).sort((p, q) => q[0] - p[0]).slice(0, 3);
    if (!L.length && R() < .6) return; const fora = { x: c.out[0], y: c.out[1], z: c.out[2] }; b.fila = [...(L.length ? L.map(([, l]) => ({ x: l.x, y: l.y, z: l.z, id: l.id, casa: c })) : [{ x: c.inn[0], y: c.inn[1], z: c.inn[2], casa: c }]), { ...fora, casa: c, pausa: 2 }]; b.meta = { ...fora, casa: c, porta: 1 }; b.para = 0; if (cd > 60) this.montar(a, 60);
  }
  // vai a cavalo quando a viagem compensa
  montar(a, min) { const b = a.b; if (a.cav !== null || b.monta || !b.meta || b.dentro || this.j.t < (b.semMonta || 0)) return; const h = this.cavaloDe(a), d = dst(a, b.meta); if (!h || d < min || d < dst(h, a) * 1.3) return; this.buscar(a, h); }
  buscar(a, h) { const j = this.j, b = a.b, d = dst(h, a); if (d > 28) { if (h.dono !== a.id || j.t < (b.chamou || 0)) return; b.chamou = j.t + 14; j.acao(a, 'whistle'); j.audio.tocar('assobio', { x: a.x, y: a.y + 1.6, z: a.z }); j.ped_chama({ i: a.id }); } b.monta = h; b.montaT = 0; }
  recarrega(a) { const j = this.j, b = a.b, W = WEAPONS[a.arma], t = W.reload * (1 - j.buff(a, 'reload')); j.acao(a, 'reload', t); j.audio.tocar('recarga_' + W.type, { x: a.x, y: a.y + 1, z: a.z }); b.pente = W.mag; b.tiro = t; }

  // ---------- caminho ----------
  solta(b) { if (b.r?.q) b.r.q.cancelada = true; b.r = null; }
  // direção para chegar em m: em linha reta se der, senão pela rota calculada. Devolve [dx, dz, distância até o fim, curva] ou null enquanto calcula
  segue(a, m, cav) {
    const b = a.b, W = this.j.W, p = cav || a, d = dst(p, m); let r = b.r; if (r && (r.cav !== !!cav || Math.hypot(r.x - m.x, r.z - m.z) > Math.max(1.5, d * .15))) { this.solta(b); r = null; }
    if (!r) { const longe = d > 34, sair = !cav && longe && b.dentro, o = { x: p.x, y: p.y, z: p.z }, alvo = { x: m.x, y: m.y, z: m.z }; r = b.r = { x: m.x, z: m.z, cav: !!cav, i: 0, sair, fino: !cav && (!longe || sair), pts: null, q: null }; if (cav ? d < 70 && linhaLarga(W, o, alvo, 1.2) : !longe && linhaPe(W, o, alvo)) { r.pts = [alvo]; r.chega = true; } else { let t = alvo; if (!r.fino && d > 230) { const k = 180 / d; t = this.livre({ x: p.x + (m.x - p.x) * k, z: p.z + (m.z - p.z) * k }); r.sair = true; } r.q = this.cam.pede(o, t, r.fino, sair); } } // viagem longa: um trecho de cada vez
    // sem caminho nenhum: está cercado; sai para o ponto livre mais perto e calcula de novo
    if (r.q?.feita) { r.pts = r.q.pts; r.chega = r.q.chegou; r.q = null; if (!r.pts.length) { const o = !r.fino && livreProximo(W, p.x, p.z, 1.3); if (o && dst(o, p) > 1) { r.pts = [o]; r.sair = r.aperto = true; } else if (d > 2) r.pts = [{ x: m.x, y: m.y, z: m.z }]; else r.fim = true; } } if (!r.pts) { if (r.fino || r.reta === false) return null; const k = Math.min(1, 14 / d), u = { x: p.x + (m.x - p.x) * k, z: p.z + (m.z - p.z) * k }; if ((r.nr = (r.nr || 0) + 1) % 10 === 1) r.reta = linhaLarga(W, p, u, 1.2); return r.reta ? [(m.x - p.x) / d, (m.z - p.z) / d, d, 99] : null; } // enquanto calcula, já vai andando se a frente está livre
    const perto = r.aperto ? .9 : cav ? 4.5 : r.fino ? .3 : 1.6; while (r.i < r.pts.length - 1 && dst(p, r.pts[r.i]) < perto) r.i++; const u = r.pts[r.i]; if (!u) return [0, 0, 0, 0]; const e = dst(p, u);
    if (r.i === r.pts.length - 1 && e < perto) { if (r.sair || !r.fino && !cav && d > 2) { this.solta(b); return null; } r.fim = true; } // acabou este trecho: calcula o próximo
    const v = r.pts[r.i + 1], g = v ? Math.abs(angN(Math.atan2(v.x - u.x, v.z - u.z) - Math.atan2(u.x - p.x, u.z - p.z))) : 0; return [(u.x - p.x) / (e || 1), (u.z - p.z) / (e || 1), r.fim ? 0 : r.i < r.pts.length - 1 ? e + dst(u, m) : e, g > .6 ? e : 99];
  }
  // quem devia andar e não sai do lugar: refaz a rota, dá um passo de lado, troca de destino e, sem ninguém olhando, sai de vez
  vigia(a, p, vel, dt) {
    const b = a.b, v = b.v ||= { x: p.x, z: p.z, t: 0, n: 0 }; if (vel < .5) { v.x = p.x; v.z = p.z; v.t = 0; return; } v.t += dt; if (v.t < 1) return; const anda = Math.hypot(p.x - v.x, p.z - v.z) > Math.min(vel, 6) * v.t * .22; v.x = p.x; v.z = p.z; v.t = 0; if (anda) { v.n = Math.max(0, v.n - .5); return; }
    v.n++; this.solta(b); b.lado = -b.lado || 1; if (v.n > 1) { b.desv = .45; b.ang = (R() < .5 ? -1 : 1) * (1 + R() * .9); if (a.cav === null && a.chao && R() < .4) { a.vy = 5.4; a.chao = false; } } if (v.n > 3) this.desiste(a);
    if (v.n > 6 && !this.olhado(a)) { const o = livreProximo(this.j.W, p.x, p.z); if (o) { p.x = a.x = o.x; p.z = a.z = o.z; p.y = a.y = this.j.W.height(o.x, o.z); } v.n = 0; }
  }
  olhado(a) { const j = this.j; return j.atores.some(h => { if (h.bot) return false; const c = h === j.eu ? j.cam : h, d = dst(c, a); return d < 25 || d < 150 && j.W.los(c, h === j.eu ? c.y : j.olho(h), a, a.y + 1.3); }); }
  desiste(a) { const b = a.b; if (b.meta?.id !== undefined) (b.larga ||= new Set()).add(b.meta.id); if (b.meta?.casa) b.fila = b.fila.filter(m => m.casa !== b.meta.casa); b.monta = null; b.cob = null; b.meta = b.fila.shift() || null; this.solta(b); }
  // um canto por perto que esconde do inimigo
  abrigo(a, q) { const j = this.j, W = j.W, an = R() * TAU, o = j.olho(q); let m = null, md = 1e9; for (let i = 0; i < 12; i++) { const r = 3 + (i % 3) * 4, t = an + i * 2.4, x = a.x + Math.cos(t) * r, z = a.z + Math.sin(t) * r, y = W.ground({ x, y: a.y + .3, z }), d = r + (dst({ x, z }, q) < dst(a, q) - 2 ? 8 : 0); if (d > md || Math.abs(y - a.y) > 1.2 || !W.livreEm(x, y, z, .4) || W.los({ x, z }, y + 1.5, q, o)) continue; md = d; m = { x, y, z }; } return m; }

  pleno(a, dt) {
    const j = this.j, b = a.b; b.pensa -= dt; if (b.pensa <= 0) { b.pensa = .3; if (a.st === 'vivo') this.pensar(a); }
    if (a.st === 'caido') { b.monta = null; this.solta(b); const m = j.aliados(a).filter(q => q.st === 'vivo').sort((x, y) => dst(a, x) - dst(a, y))[0], d = m ? dst(a, m) : 0, v = m && d > 1.8 && d < 60 ? .7 : 0; a.vx = damp(a.vx, v ? (m.x - a.x) / d * v : 0, 5, dt); a.vz = damp(a.vz, v ? (m.z - a.z) / d * v : 0, 5, dt); j.mover(a, dt); return; }
    const q = b.alvo && j.vivo(b.alvo) ? b.alvo : null, h = a.cav !== null ? j.cavalos[a.cav] : null; if (b.para > 0) b.para -= dt; if (b.tiro > 0) b.tiro -= dt; a.stam = 1;
    if (a.act?.k === 'revive' && a.act.t > 7.85) { j.ped_reviveu({ i: a.id, a: b.meta?.rev ?? 0 }); a.act = null; b.meta = null; } else if (a.act?.k === 'bandage' && a.act.t > a.act.d - .15) { j.ped_cura({ i: a.id }); a.act = null; }
    if (q) this.aponta(a, q, dt); else { a.aim = 0; a.pitch = damp(a.pitch, 0, 4, dt); }
    if (h) { a.cr = 0; if (h.r === a.id) this.montado(a, h, q, dt); a.x = h.x; a.y = h.y; a.z = h.z; return; }
    this.aPe(a, q, dt);
  }
  aponta(a, q, dt) {
    const j = this.j, b = a.b, W = WEAPONS[a.arma], d = dst(a, q), vis = b.visto === 0; b.reag -= dt; const x = vis ? q.x : b.ux, z = vis ? q.z : b.uz; a.yaw = dampAng(a.yaw, Math.atan2(-(x - a.x), -(z - a.z)), 9, dt); a.pitch = damp(a.pitch, Math.atan2(vis ? j.olho(q) - .4 - j.olho(a) : 0, d), 9, dt); a.aim = 1;
    if (vis && b.reag <= 0 && !(b.tiro > 0) && !a.act && !(W.chumbos && d > 32) && Math.abs(angN(Math.atan2(-(q.x - a.x), -(q.z - a.z)) - a.yaw)) < .3) { if (b.pente <= 0) this.recarrega(a); else this.atira(a, q, d, W); }
    else if (!vis && b.visto > 1.2 && b.pente < W.mag * .5 && !a.act) this.recarrega(a);
    if (!a.act && b.band > 0 && (a.hp < 45 && !vis || a.hp < 60 && b.visto > 2 || a.hp < 35 && d > 55)) { b.band--; j.acao(a, 'bandage'); }
  }
  // a cavalo: luta rodeando o inimigo e só desce se ele chegar muito perto
  montado(a, h, q, dt) {
    const j = this.j, b = a.b, W = WEAPONS[a.arma], z = j.z, G = GALOPE * h.mult; let m = null, vel = 0; b.monta = null;
    if (q) {
      const d = dst(a, q), vis = b.visto === 0; b.pertoT = vis && d < DESCE ? (b.pertoT || 0) + dt : 0; if (b.pertoT > .4) { b.pertoT = 0; b.v = null; this.solta(b); return j.ped_desce({ i: a.id }); }
      b.ladoT -= dt; if (!b.giro || b.ladoT <= 0 || dst(a, b.giro) < 5) { // próximo ponto da volta em torno dele
        if (b.ladoT <= 0) { b.ladoT = 5 + R() * 6; if (R() < .4) b.lado = -b.lado; } b.lado ||= 1; const foge = a.hp < 40 && (b.band > 0 || d < 40), id = foge ? 90 : W.chumbos ? 17 : W.type === 'winchester' ? 50 : 26, fora = z && Math.hypot(a.x - z.x, a.z - z.z) > z.r - 12, qx = vis ? q.x : b.ux, qz = vis ? q.z : b.uz, t0 = Math.atan2(a.z - qz, a.x - qx), D = Math.hypot(a.x - qx, a.z - qz); b.giro = null; b.foge = foge;
        if (fora) b.giro = this.livre({ x: a.x + (z.nx - a.x) * Math.min(1, 40 / (dst(a, { x: z.nx, z: z.nz }) || 1)), z: a.z + (z.nz - a.z) * Math.min(1, 40 / (dst(a, { x: z.nx, z: z.nz }) || 1)) });
        else for (let k = 0; k < 6 && !b.giro; k++) { const l = k < 3 ? b.lado : -b.lado, r = clamp(id * (k % 3 === 1 ? 1.35 : k % 3 === 2 ? .8 : 1), D - 22, D + 22), t = t0 + l * clamp(16 / r, .2, .8), p = { x: clamp(qx + Math.cos(t) * r, 60 - HALF, HALF - 60), z: clamp(qz + Math.sin(t) * r, 60 - HALF, HALF - 60) }; if (coberto(j.W, p.x, p.z, 1.3) || z && Math.hypot(p.x - z.x, p.z - z.z) > z.r - 6 || !linhaLarga(j.W, h, p, 1.1)) continue; b.giro = p; if (k > 2) b.lado = l; }
        if (!b.giro) b.ladoT = Math.min(b.ladoT, 1.2);
      } m = b.giro; vel = b.foge || z && Math.hypot(a.x - z.x, a.z - z.z) > z.r - 12 ? G * .9 : vis ? G * .45 : G * .6;
    } else {
      b.giro = null; m = b.para > 0 || a.act?.k === 'bandage' ? null : b.meta; a.yaw = dampAng(a.yaw, h.yaw, 8, dt);
      if (m) { const d = dst(h, m), e = m.id !== undefined && j.loot.get(m.id); if (m.id !== undefined && !e) { b.meta = b.fila.shift() || null; return; } const desce = m.rev !== undefined || m.casa || e && e.it.t !== 'bandagem'; if (desce ? d < (m.casa ? 9 : 5) || b.r?.fim : false) { if (h.vel > 3) vel = 0, m = null; else { this.solta(b); b.semMonta = j.t + 3; return j.ped_desce({ i: a.id }); } } else if (d < (e ? 2.4 : 6) || b.r?.fim) { if (e && d < 2.6) j.ped_pega({ id: m.id, i: a.id }); this.chegou(a, m); m = null; } else vel = Math.min(G * .9, Math.max(4, d * .8)); }
    }
    const c = m && vel ? this.segue(a, m, h) : null; if (c && !b.r?.fim) { if (b.desv > 0) { b.desv -= dt; h.desv = Math.max(h.desv || 0, .1); h.lado = Math.sign(b.ang); } if (c[3] < 99) vel = Math.min(vel, 4.5 + c[3] * .7); j.andarCavalo(h, h.x + c[0] * 10, h.z + c[1] * 10, vel, dt); this.vigia(a, h, vel, dt); } else { if (q && b.r?.fim) b.giro = null; j.andarCavalo(h, h.x + frente(h.yaw)[0] * 10, h.z + frente(h.yaw)[2] * 10, 0, dt); this.vigia(a, h, 0, dt); }
  }
  chegou(a, m) { const b = a.b; if (m.pausa) b.para = R() * m.pausa; else if (m.zona) b.para = 3 + R() * 9; else if (m.som || m.busca) b.para = 1 + R() * 3; else if (m.patrulha) b.para = R() < .5 ? 0 : 2 + R() * 6; this.solta(b); b.meta = b.fila.shift() || null; }
  aPe(a, q, dt) {
    const j = this.j, b = a.b, W = WEAPONS[a.arma], z = j.z; let sx = 0, sz = 0, vel = 0, alvo = null; const parado = a.act?.k === 'bandage' || a.act?.k === 'revive';
    if (b.monta) { const h = b.monta; b.montaT += dt; if (h.r !== null || j.semCav || ['morto', 'sumiu'].includes(h.st) || b.montaT > 20 || q && dst(a, q) < DESCE + 3 && b.visto === 0) { b.monta = null; b.semMonta = j.t + 4; this.solta(b); } else if (dst(h, a) < 3.4 && Math.abs(h.y - a.y) < 2) { b.monta = null; this.solta(b); b.giro = null; a.act = null; a.cr = 0; return j.ped_monta({ i: a.id, h: h.id }); } }
    if (q) {
      const d = dst(a, q), vis = b.visto === 0, fora = z && Math.hypot(a.x - z.x, a.z - z.z) > z.r - 4; b.ladoT -= dt; if (b.ladoT <= 0) { b.ladoT = .8 + R() * 1.6; b.lado = R() < .5 ? -1 : 1; b.agacha = R() < .25 && d > 18; if (R() < .25) b.lado = 0; b.cob = vis && (a.hp < 45 && b.band > 0 || a.act?.k === 'reload' && d < 45) ? this.abrigo(a, q) : null; }
      // o inimigo se afastou: volta para o cavalo e segue atirando de cima dele
      if (!b.monta && d > MONTA && !b.dentro && j.t > (b.semMonta || 0)) { const h = this.cavaloDe(a); if (h && dst(h, a) < Math.max(28, d * .8)) this.buscar(a, h); else if (h && d > 30) this.buscar(a, h); }
      const m = fora ? { x: z.nx, z: z.nz } : b.monta && dst(b.monta, a) < 45 ? b.monta : b.cob || (!vis ? { x: b.ux, y: b.uy, z: b.uz } : null); a.cr = damp(a.cr, b.agacha && vis && !m ? 1 : 0, 8, dt);
      if (m && !(m === b.cob && dst(a, m) < .7) && !(!vis && a.act)) { alvo = m; vel = fora || b.monta || b.cob ? 4.8 : 3.8; } else if (!m) { const id = W.type === 'winchester' ? 55 : W.chumbos ? 9 : 18, f = frente(a.yaw), rx = -f[2], rz = f[0], av = d > id * 1.4 ? .9 : d < id * .5 ? -.6 : 0; sx = f[0] * av + rx * b.lado * .8; sz = f[2] * av + rz * b.lado * .8; vel = sx || sz ? a.cr > .5 ? 1.3 : 2.6 : 0; }
    } else {
      a.cr = damp(a.cr, 0, 8, dt); const m = b.monta || b.meta; if (m && !(b.para > 0)) {
        const d = dst(a, m), l = m.id !== undefined && m !== b.monta && j.loot.get(m.id); if (m === b.monta) { alvo = dst(m, a) < 45 ? m : null; vel = 4.4; if (m.st === 'vem' && dst(m, a) < 14) vel = 0; }
        else if (m.id !== undefined && !l) this.chegou(a, m); else if (m.rev !== undefined && d < 1.7) { if (!a.act) j.acao(a, 'revive'); }
        else if (l && d < 1.8 && Math.abs(l.y - a.y) < 1.7 && (d < .7 || b.r?.fim || j.W.los(a, j.olho(a), l, l.y + .25))) { if (this.util(a, l.it) > 0) { j.acao(a, 'pickup'); j.ped_pega({ id: m.id, i: a.id }); } b.para = .6 + R() * .7; this.solta(b); b.meta = b.fila.shift() || null; }
        else if (b.r?.fim && (l || m.rev !== undefined) && d > 1.8) this.desiste(a); else if (!l && m.rev === undefined && (d < (m.casa ? .8 : 1.6) || b.r?.fim)) this.chegou(a, m); else { alvo = m; vel = m.casa && !m.porta ? 3.1 : m.zona || m.rev !== undefined || d > 40 ? 5.1 : 3.4; }
      }
    }
    if (parado || a.act?.k === 'pickup') { alvo = null; vel = 0; } if (alvo && vel) { const c = this.segue(a, alvo, null); if (c && !b.r?.fim) { sx = c[0]; sz = c[1]; if (c[2] < .8 && b.r?.fino) vel = Math.min(vel, 2.2); } else { vel = 0; if (b.r?.fim && q) { if (alvo === b.monta) b.monta = null; this.solta(b); b.visto = Math.max(b.visto, b.visto ? 5 : 0); } } }
    if (vel) { const l = Math.hypot(sx, sz) || 1; sx /= l; sz /= l; if (b.desv > 0) { b.desv -= dt; const c = Math.cos(b.ang), s = Math.sin(b.ang); [sx, sz] = [sx * c - sz * s, sx * s + sz * c]; } if (!q) a.yaw = dampAng(a.yaw, Math.atan2(-sx, -sz), 7, dt); }
    else if (!q && b.olha !== undefined) { a.yaw = dampAng(a.yaw, b.olha, 3, dt); if (R() < dt * .5) b.olha = undefined; } else if (!q && !parado && R() < dt * .35) b.olha = a.yaw + (R() - .5) * 3; // parado, vigia em volta
    a.corre = vel > 4.5; const v = vel * (1 + j.buff(a, 'vel')); a.vx = damp(a.vx, sx * v, 9, dt); a.vz = damp(a.vz, sz * v, 9, dt); j.mover(a, dt); this.vigia(a, a, vel, dt);
  }
  atira(a, q, d, W) {
    const j = this.j, b = a.b, humano = !q.bot, mov = Math.hypot(q.vx, q.vz), oy = j.olho(a), alto = R() < .1 + a.hab * .1 ? -.02 : -.45 - R() * .3, ty = q.st === 'caido' ? j.base(q) + .3 : j.olho(q) + alto; const s = (.013 + (1 - a.hab) * .017) * (humano ? 1.25 : 1) * (1 + mov * .13) * (a.cav !== null ? 1.8 : 1) * (W.type === 'winchester' ? .7 : 1) * (d < 12 ? 1.5 : 1) * (b.primeiro !== q ? 1.8 : 1) * (b.manso && !humano ? 3.2 : 1) * (humano ? j.dif.mira : 1), g = () => (R() + R() + R() - 1.5) * 1.15; b.primeiro = q; const kt = W.type, tv = voo(kt, d), h = q.cav !== null ? j.cavalos[q.cav] : null, fh = h && frente(h.yaw), le = (.5 + a.hab * .5) * tv, X = q.x + (h ? fh[0] * h.vel : q.vx || 0) * le - a.x, Z = q.z + (h ? fh[2] * h.vel : q.vz || 0) * le - a.z, yaw = Math.atan2(-X, -Z) + g() * s, p = Math.atan2(ty - oy + queda(kt, d), d) - alca(kt) + g() * s, f = frente(yaw, p);
    b.pente--; b.tiro = W.rate * (1 - j.buff(a, 'rate')) * (W.auto ? 1.1 : 1.25) * (humano ? j.dif.cad : 1) + (R() < .3 ? .3 + R() * .5 : R() * .15); j.atirar(a, a.x, oy, a.z, f[0], f[1], f[2]); if (W.long && !W.chumbos) j.acao(a, 'cycle', Math.min(.7, W.rate * .85));
  }
  // ---------- ritmo ----------
  // ninguém passa a partida inteira sem ver gente: de tempos em tempos os mais próximos rumam para perto do jogador
  encontro() { const j = this.j; if ((this.en = (this.en || 0) + 1) % 45 || j.t < 40) return; for (const h of j.atores) { if (h.bot || h.st !== 'vivo') continue; const L = this.L.filter(a => a.st === 'vivo' && a.time !== h.time && !this.lider(a)).map(a => [dst(a, h), a]).sort((a, b) => a[0] - b[0]); if (!L.length || L[0][0] < 200) continue; const [d, a] = L[0]; if (d > 1100 || (j.z && Math.hypot(h.x - j.z.x, h.z - j.z.z) > j.z.r)) continue; const an = R() * TAU; a.b.meta = { x: clamp(h.x + Math.cos(an) * 70, 120 - HALF, HALF - 120), z: clamp(h.z + Math.sin(an) * 70, 120 - HALF, HALF - 120) }; a.b.para = 0; } }
  diretor() {
    const j = this.j; if (!j.explorar) this.encontro(); if (!j.z || j.cfg.bots !== 'completar' || (this.dn = (this.dn || 0) + 1) % 2) return; const N = j.atores.length, alvo = 1 + (N - 1) * Math.max(0, 1 - j.t / j.T) ** .95, v = j.vivos; for (const a of this.L) a.b.manso = v < alvo - 1; if (v <= alvo + 1.5 || v <= 6) return;
    const L = this.L.filter(a => j.vivo(a) && a.b.d > 260 && !j.aliados(a).some(b => !b.bot)); if (L.length < 2) return; const m = L[R() * L.length | 0], o = L.filter(a => a.time !== m.time && a.st === 'vivo'); if (!o.length) return; o.sort((a, b) => dst(a, m) - dst(b, m)); const k = o[R() * Math.min(4, o.length) | 0]; m.por = k.id; m.cont = 0; j.matar(m, k, k.arma);
  }
}
