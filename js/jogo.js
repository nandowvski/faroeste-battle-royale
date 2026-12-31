// Regras da partida. O anfitrião decide dano, loot, cavalos, bots e vencedor; cada jogador simula o próprio boneco.
// pedir(): intenção (vai ao anfitrião). avisar(): fato consumado (vai a todos). Sozinho, tudo roda aqui mesmo.
import { THREE } from './geo.js';
import { ARENA, HALF, TOWNS } from './world.js';
import { WEAPONS, AMMO, HATS, JACKETS, GEAR, BOTNAMES, CHARS } from './data.js';
import { Rig, HorseRig } from './anim.js';
import { itemGeo, weaponGeo, hatGeo, muzzle, COATS } from './models.js';
import { CHARMAT } from './render.js';
import { Zona, duracao } from './zona.js';
import { Bots } from './bots.js';
import { clamp, damp, dampAng, rng, TAU } from './util.js';

const V = new THREE.Vector3(), V2 = new THREE.Vector3(), SOM = { rev: 'tiro_rev', rifle: 'tiro_rifle', winchester: 'tiro_winchester' };
export const RIDE_Y = .62, TIME = { solo: 1, dupla: 2, trio: 3, esquadrao: 4 };
export const ACT = { reload: 0, cycle: 0, draw: 0, pickup: .5, whistle: .9, drink: 2.4, bandage: 4, throw: 1.05, revive: 8, mapa: 1e9 }, ACTS = Object.keys(ACT);
export const ARMAS = Object.keys(WEAPONS);
export const frente = (yaw, p = 0) => [-Math.sin(yaw) * Math.cos(p), Math.sin(p), -Math.cos(yaw) * Math.cos(p)];
export const nomeItem = it => it.t === 'arma' ? WEAPONS[it.id].name : it.t === 'mun' ? `${AMMO[it.id].name} (${it.n})` : it.t === 'jaqueta' ? JACKETS[it.id].name : it.t === 'chapeu' ? HATS[it.id].name : ({ bandagem: 'Bandagem', cantil: 'Cantil', dinamite: 'Dinamite', esporas: 'Esporas', bandoleira: 'Bandoleira de Couro', coldre: 'Coldre de Couro' })[it.t] + (it.n > 1 ? ` (${it.n})` : '');
const geoItem = it => it.t === 'arma' ? weaponGeo(it.id, it.skin) : it.t === 'mun' ? itemGeo('municao_' + it.id) : it.t === 'jaqueta' ? itemGeo('jaqueta_' + it.id) : it.t === 'chapeu' ? hatGeo(it.id) : itemGeo(it.t);
export const raro = it => it.t === 'arma' && WEAPONS[it.id].rare;

export class Jogo {
  // cfg: {modo, jogadores, bots:'completar'|'amigos'|'explorar', seed, humanos:[{peer,nome,char,hat,skin,rifle,gear}], eu: peer}
  constructor(amb, cfg, rede = null) {
    Object.assign(this, { W: amb.W, S: amb.S, fx: amb.fx, audio: amb.audio, cfg, rede }); this.host = !rede || rede.host; this.r = rng(cfg.seed); this.t = -8; this.T = duracao(cfg.jogadores); this.atores = []; this.cavalos = []; this.loot = new Map(); this.din = []; this.fim = null; this.ouv = {}; this.tamEq = TIME[cfg.modo] || 1; this.explorar = cfg.bots === 'explorar'; this.lid = 0; this.som3 = 0; this.malhas = [];
    this.zona = this.explorar ? null : new Zona(this.W, cfg.seed, this.T); this.z = this.zona?.em(0) || null; this.montar(); this.bots = this.host ? new Bots(this) : null; this.eu = this.atores.find(a => a.peer === cfg.eu);
  }
  // ---------- preparação (igual para todos, pela semente) ----------
  montar() {
    const { cfg, r, W } = this, H = cfg.humanos, tam = this.explorar ? 99 : cfg.bots === 'amigos' ? Math.min(this.tamEq, Math.ceil(H.length / 2)) : this.tamEq, total = cfg.bots === 'completar' ? cfg.jogadores : H.length, nT = this.explorar ? 1 : Math.ceil(total / tam);
    this.nTimes = nT; const pts = [], min = 2500 / Math.sqrt(nT) * .62; for (let k = 0, m = min; pts.length < nT; k++) { if (k % 60 === 59) m *= .85; const x = r.range(-1750, 1750), z = r.range(-1750, 1750); if (!W.clear(x, z, 6) || W.blocked(x, z) || pts.some(p => Math.hypot(p.x - x, p.z - z) < m)) continue; pts.push({ x, z }); } this.pts = pts;
    // humanos primeiro, juntos; a ordem dos lugares já é sorteada
    const nomes = [...BOTNAMES].sort(() => r() - .5), chs = Object.keys(CHARS); let id = 0;
    for (let i = 0; i < total; i++) {
      const h = H[i], time = Math.min(nT - 1, Math.floor(i / tam)), c = pts[time], a = i % tam * 2.4 + 1, x = c.x + Math.cos(a) * 2.6, z = c.z + Math.sin(a) * 2.6, ch = h?.char || r.pick(chs);
      this.novo({ id: id++, peer: h?.peer || null, bot: !h, nome: h?.nome || nomes[i % nomes.length], time, x, z, yaw: r() * TAU, char: ch, hat: h ? h.hat || '' : CHARS[ch].hat, skin: h?.skin || 'cano_longo', rifle: h?.rifle || 'padrao', gear: h?.gear || '', hab: r() });
    }
    // cavalo de cada um + selvagens (alguns 10% mais rápidos e mais resistentes)
    const co = Object.keys(COATS); let hid = 0; const cav = (x, z, dono) => { const f = r() < (dono === null ? .35 : .12); this.cavalos.push({ id: hid++, x, z, y: W.height(x, z), yaw: r() * TAU, vel: 0, coat: r.pick(co), max: f ? 200 + r.int(1, 2) * 10 : 200, hp: 0, mult: f ? 1.1 : 1, dono, r: null, g: null, st: 'livre', t: r() * 9, sel: dono === null }); this.cavalos.at(-1).hp = this.cavalos.at(-1).max; };
    for (const a of this.atores) cav(a.x + Math.cos(a.id) * 3.5, a.z + Math.sin(a.id) * 3.5, a.id);
    for (let i = 0; i < 26;) { const x = r.range(-1700, 1700), z = r.range(-1700, 1700); if (!W.clear(x, z, 4) || W.blocked(x, z)) continue; cav(x, z, null); i++; }
    // loot: pouco e dentro das casas
    for (const s of W.loot) { if (r() > (s.rare ? .9 : .72)) continue; const it = this.sortear(r, s.rare); this.por(it, s.x, s.y, s.z, r() * TAU); if (it.t === 'arma' && !s.rare) this.por({ t: 'mun', id: WEAPONS[it.id].ammo, n: AMMO[WEAPONS[it.id].ammo].n }, s.x + .35, s.y, s.z + .12, r() * TAU); }
  }
  sortear(r, rare) { if (rare) return { t: 'arma', id: r.pick(['revolver_raro', 'rifle_raro', 'winchester_rara']) }; const q = r(); return q < .15 ? { t: 'arma', id: 'rifle' } : q < .28 ? { t: 'arma', id: 'winchester' } : q < .40 ? { t: 'mun', id: 'rev', n: 18 } : q < .49 ? { t: 'mun', id: 'rifle', n: 30 } : q < .57 ? { t: 'mun', id: 'win', n: 10 } : q < .72 ? { t: 'bandagem', n: r.int(1, 2) } : q < .80 ? { t: 'dinamite', n: r() < .25 ? 2 : 1 } : q < .85 ? { t: 'cantil' } : q < .92 ? { t: 'jaqueta', id: r.pick(Object.keys(JACKETS)) } : q < .95 ? { t: 'esporas' } : q < .975 ? { t: 'bandoleira' } : { t: 'coldre' }; }
  por(it, x, y, z, ry = 0) { const id = this.lid++; this.loot.set(id, { id, it, x, y, z, ry }); return id; }
  novo(o) { const a = { y: this.W.height(o.x, o.z), vx: 0, vy: 0, vz: 0, pitch: 0, hp: 100, stam: 1, st: 'vivo', chao: true, cr: 0, corre: 0, aim: 0, ads: 0, arma: 'revolver', jaqueta: '', esp: 0, act: null, kick: 0, spin: 1, cav: null, gar: 0, abates: 0, dano: 0, usou: 0, vist: 0, passo: 0, ...o }; this.atores.push(a); return a; }
  // ---------- mensagens ----------
  pedir(k, d) { if (this.host) this.julgar(k, d); else this.rede.paraHost({ k, d }); }
  avisar(k, d, exceto) { this['ev_' + k]?.(d); if (this.rede && this.host) this.rede.paraTodos({ k, d }, exceto); this.ouv[k]?.(d); }
  receber(m, peer) { if (this.host) { const d = m.d; if (m.k === 'fogo') { if (this.atores[d.i]?.peer !== peer) return; this.ev_fogo(d); this.bots.ouviu(this.atores[d.i]); this.assustar(this.atores[d.i]); return this.rede.paraTodos(m, peer); } if (d.i !== undefined && this.atores[d.i]?.peer !== peer) return; this.julgar(m.k, d); } else { this['ev_' + m.k]?.(m.d); this.ouv[m.k]?.(m.d); } }
  julgar(k, d) { this['ped_' + k]?.(d); }
  // ---------- quem está em pé ----------
  vivo(a) { return a.st === 'vivo' || a.st === 'caido'; }
  get vivos() { let n = 0; for (const a of this.atores) if (this.vivo(a) || a.st === 'duelo') n++; return n; }
  aliados(a) { return this.atores.filter(b => b !== a && b.time === a.time); }
  buff(a, k) { return (HATS[a.hat]?.buff[k] || 0) + (JACKETS[a.jaqueta]?.buff[k] || 0) + (a.gear.includes('b') ? GEAR.bandoleira.buff[k] || 0 : 0) + (a.gear.includes('c') ? GEAR.coldre.buff[k] || 0 : 0); }
  local(a) { return a === this.eu || (a.bot && this.host); }
  base(a) { return a.cav !== null ? a.y + RIDE_Y : a.y; }
  olho(a) { return this.base(a) + (a.st === 'caido' ? .45 : 1.62 - a.cr * .42); }
  // ---------- tiro ----------
  raio(a, ox, oy, oz, dx, dy, dz, max) {
    let d = this.W.ray(ox, oy, oz, dx, dy, dz, max), alvo = null, cabeca = false, cavalo = null; const esf = (x, y, z, r) => { const fx = ox - x, fy = oy - y, fz = oz - z, b = fx * dx + fy * dy + fz * dz, c = fx * fx + fy * fy + fz * fz - r * r, q = b * b - c; if (q < 0) return -1; const t = -b - Math.sqrt(q); return t > 0 ? t : -1; };
    for (const b of this.atores) {
      if (b === a || !this.vivo(b) || b.time === a.time) continue; const px = b.x - ox, pz = b.z - oz, pr = px * dx + pz * dz; if (pr < -2 || pr > d + 2) continue; const lx = px - pr * dx, lz = pz - pr * dz; if (lx * lx + lz * lz > 9 + pr * pr * dy * dy) continue;
      const y = this.base(b); if (b.st === 'caido') { const t = esf(b.x, y + .3, b.z, .45); if (t > 0 && t < d) { d = t; alvo = b; cabeca = false; cavalo = null; } continue; }
      const cr = b.cr * .4, f = frente(b.yaw), h = esf(b.x + f[0] * (.04 + b.cr * .1), y + 1.68 - cr, b.z + f[2] * (.04 + b.cr * .1), .165); if (h > 0 && h < d) { d = h; alvo = b; cabeca = true; cavalo = null; }
      for (const [k, r] of [[1.32, .25], [1.02, .25], [.72, .22], [.4, .2], [.15, .18]]) { if (b.cav !== null && k < .7) break; const t = esf(b.x, y + k * (1 - b.cr * .25), b.z, r); if (t > 0 && t < d) { d = t; alvo = b; cabeca = false; cavalo = null; } }
    }
    for (const h of this.cavalos) { if (h.st === 'morto' || h.st === 'sumiu' || h.r === a.id || h.g === a.id) continue; const px = h.x - ox, pz = h.z - oz, pr = px * dx + pz * dz; if (pr < -3 || pr > d + 3) continue; const f = frente(h.yaw); for (const [k, y, r] of [[.5, 1.25, .42], [0, 1.25, .45], [-.5, 1.25, .44], [1.05, 1.85, .26], [.4, .5, .22], [-.55, .5, .22]]) { const t = esf(h.x + f[0] * k, h.y + y, h.z + f[2] * k, r); if (t > 0 && t < d) { d = t; alvo = null; cavalo = h; cabeca = false; } } }
    return { d, alvo, cabeca, cavalo, fim: [ox + dx * d, oy + dy * d, oz + dz * d], pegou: d < max - .01 };
  }
  boca(a) { const w = WEAPONS[a.arma]; if (a.rig?.group.visible && a.rig.held.visible) { a.rig.group.updateMatrixWorld(true); const m = muzzle[w.type]; return V.set(...m).applyMatrix4(a.rig.held.matrixWorld); } const f = frente(a.yaw, a.pitch); return V.set(a.x + f[0] * .7, this.olho(a) - .12, a.z + f[2] * .7); }
  atirar(a, ox, oy, oz, dx, dy, dz, boca) {
    const w = WEAPONS[a.arma], q = this.raio(a, ox, oy, oz, dx, dy, dz, w.range), kind = q.alvo || q.cavalo ? 'carne' : !q.pegou ? '' : (q.fim[1] > this.W.height(q.fim[0], q.fim[2]) + .12 || q.fim[2] > 3000 ? 'madeira' : 'areia'); const d = { i: a.id, f: q.fim.map(v => Math.round(v * 100) / 100), k: kind };
    this.ev_fogo(d, boca); if (this.rede) this.host ? this.rede.paraTodos({ k: 'fogo', d }) : this.rede.paraHost({ k: 'fogo', d }); if (this.host) { this.bots.ouviu(a); this.assustar(a); }
    if (q.alvo || q.cavalo) { let v = w.dmg * (1 + (w.bonus || 0) + this.buff(a, 'dmg')) * (1 - .45 * clamp((q.d - w.fall) / (w.range - w.fall), 0, 1)); if (q.cabeca) v *= w.head * (w.crit && Math.random() < w.crit ? 1.5 : 1); v = Math.round(v); this.pedir('hit', q.alvo ? { i: a.id, a: q.alvo.id, v, c: q.cabeca ? 1 : 0, w: a.arma } : { i: a.id, h: q.cavalo.id, v, w: a.arma }); return { ...q, v }; } return q;
  }
  ev_fogo(d, boca) {
    const a = this.atores[d.i]; if (!a) return; const w = WEAPONS[a.arma], b = boca || this.boca(a), x = b.x, y = b.y, z = b.z, D = V2.set(d.f[0] - x, d.f[1] - y, d.f[2] - z), L = D.length() || 1; D.divideScalar(L); a.kick = 1; a.spin = w.type === 'rev' ? 0 : 1; a.tiroT = 1.6; if (a.rig) a.rig.flinch = Math.max(a.rig.flinch, 0);
    const eu = a === this.camA, cd = Math.hypot(x - this.cam.x, z - this.cam.z); if (cd < 700) { this.fx.muzzle(x, y, z, D.x, D.y, D.z, w.long ? 1.15 : .9); this.fx.tracer(x, y, z, ...d.f); }
    this.audio.tocar(SOM[w.type], eu ? {} : { x, y, z }); if (d.k && cd < 260) { this.fx.impact(...d.f, d.k); this.audio.tocar(d.k === 'carne' ? 'carne' : d.k === 'madeira' ? 'madeira' : 'ricochete', { x: d.f[0], y: d.f[1], z: d.f[2] }); }
    if (!eu && this.camA) { const px = this.cam.x - x, pz = this.cam.z - z, py = this.cam.y - y, u = clamp(px * D.x + py * D.y + pz * D.z, 0, L), e = Math.hypot(px - D.x * u, py - D.y * u, pz - D.z * u); if (e < 2.2 && u > 6) this.audio.tocar('ricochete', { x: x + D.x * u, y: y + D.y * u, z: z + D.z * u, vol: .7, tom: 1.5 }); }
  }
  // ---------- dano (anfitrião) ----------
  ped_hit(d) { const by = this.atores[d.i]; if (d.v > 400) return; if (d.h !== undefined) return this.ferirCavalo(this.cavalos[d.h], d.v, by); this.ferir(this.atores[d.a], d.v, by, d.c, d.w); }
  ferir(a, v, by, cab, w) {
    if (!a || !this.vivo(a) || this.fim || this.t < 0) return; v = Math.max(1, Math.round(v * (1 - (w === 'chuva' ? 0 : this.buff(a, 'def'))))); a.hp -= v; if (by && by !== a) by.dano += Math.min(v, v + a.hp); if (a.bot && by) this.bots.apanhou(a, by); const mata = a.hp <= 0;
    this.avisar('dano', { a: a.id, v, b: by?.id ?? null, c: cab ? 1 : 0, w, h: Math.max(0, a.hp), m: mata ? 1 : 0 }); if (!mata) return;
    if (a.st === 'vivo') { a.por = by?.id ?? null; const pe = this.aliados(a).some(b => b.st === 'vivo'); if (pe) { a.hp = 100; if (by && by !== a) by.abates++; a.cont = 1; return this.avisar('cai', { a: a.id, b: by?.id ?? null, w }); } }
    this.matar(a, by, w);
  }
  matar(a, by, w) {
    if (!this.vivo(a)) return; const k = a.st === 'caido' && a.por != null ? this.atores[a.por] : by; if (k && k !== a && !a.cont) k.abates++; a.cont = 0; const it = this.sobras(a), dl = this.podeDuelo(a); if (a.cav !== null) this.ped_desce({ i: a.id });
    this.avisar('morre', { a: a.id, b: (by ?? k)?.id ?? null, w, d: dl ? 1 : 0, ab: k ? [k.id, k.abates] : null }); for (const i of it) this.ped_solta({ it: i, x: a.x + (Math.random() - .5) * 1.4, z: a.z + (Math.random() - .5) * 1.4, y: a.y });
    if (dl && a.bot) a.volta = this.t + 18 + Math.random() * 16; for (const b of this.aliados(a)) if (b.st === 'caido' && !this.aliados(b).some(c => c.st === 'vivo')) this.matar(b, b.por != null ? this.atores[b.por] : null, w); this.conferir();
  }
  sobras(a) { const o = []; if (a.arma !== 'revolver' && a.bot) o.push({ t: 'arma', id: a.arma }, { t: 'mun', id: WEAPONS[a.arma].ammo, n: AMMO[WEAPONS[a.arma].ammo].n }); if (a.bot) { o.push(Math.random() < .5 ? { t: 'bandagem', n: 1 } : { t: 'mun', id: 'rev', n: 12 }); } return o; }
  podeDuelo(a) { if (a.usou || this.explorar || this.cfg.bots === 'amigos' && this.vivos <= 2 || !this.z || this.z.i >= 5 || this.vivos <= 6 && this.cfg.bots === 'completar') return false; a.usou = 1; return a.bot ? Math.random() < .3 : true; }
  ped_duelo(d) { const a = this.atores[d.i]; if (a.st !== 'duelo') return; if (d.ok && !this.fim) { const m = this.aliados(a).find(b => b.st === 'vivo'), p = this.lugar(m || null); this.avisar('volta', { a: a.id, x: p.x, z: p.z }); } else { this.avisar('eliminado', { a: a.id }); this.conferir(); } }
  lugar(perto) { const z = this.z, t = Math.min(1500, z.nr * .8 || 20); for (let k = 0; k < 200; k++) { const an = Math.random() * TAU, d = perto ? 6 + Math.random() * 14 : Math.sqrt(Math.random()) * t, x = (perto ? perto.x : z.nx) + Math.cos(an) * d, q = (perto ? perto.z : z.nz) + Math.sin(an) * d; if (Math.abs(x) > 1900 || Math.abs(q) > 1900 || this.W.blocked(x, q) || this.W.waterAt(x, q) > -1e8) continue; if (perto || this.W.clear(x, q, 0) || k > 120) if (perto || !this.atores.some(b => this.vivo(b) && Math.hypot(b.x - x, b.z - q) < (k < 80 ? 90 : 20))) return { x, z: q }; } return perto || { x: z.nx, z: z.nz }; }
  conferir() {
    if (this.fim || this.t < 1) return; const em = new Set(); for (const a of this.atores) if (this.vivo(a) || a.st === 'duelo') em.add(a.time);
    for (let i = 0; i < this.nTimes; i++) if (!em.has(i) && !this.col?.[i]) { (this.col ||= {})[i] = em.size + 1; this.avisar('time', { i, p: em.size + 1 }); }
    if (!this.explorar && em.size <= 1) { const v = em.size ? [...em][0] : this.ultimo; this.fim = { time: v }; this.avisar('fim', { time: v, t: this.t }); } else this.ultimo = [...em][0];
  }
  // ---------- fatos ----------
  ev_dano(d) { const a = this.atores[d.a]; a.hp = d.h; if (a.rig) a.rig.flinch = 1; a.apanhou = this.t; }
  ev_cai(d) { const a = this.atores[d.a]; a.st = 'caido'; a.hp = 100; a.act = null; if (a.cav !== null) this.soltarDoCavalo(a); this.audio.tocar('cair', this.pos(a)); this.feed(d); }
  ev_morre(d) { const a = this.atores[d.a]; a.st = d.d ? 'duelo' : 'morto'; a.hp = 0; a.act = null; a.mt = 0; a.corpo = { x: a.x, y: a.y, z: a.z, t: 0 }; if (d.ab && !this.host) this.atores[d.ab[0]].abates = d.ab[1]; this.audio.tocar('morte', this.pos(a)); this.feed(d); }
  ev_eliminado(d) { this.atores[d.a].st = 'morto'; }
  ev_volta(d) { const a = this.atores[d.a]; Object.assign(a, { st: 'vivo', hp: 100, x: d.x, z: d.z, y: this.W.height(d.x, d.z), vx: 0, vy: 0, vz: 0, arma: 'revolver', jaqueta: '', act: null, corpo: null, cav: null, alvo: null }); a.rig?.look(a.hat, '', a.gear); if (this.camA && a !== this.eu) this.ouv.feed?.('', `${a.nome} voltou do duelo`, '', a.time === this.eu.time); }
  ev_levanta(d) { const a = this.atores[d.a]; a.st = 'vivo'; a.hp = 30; a.act = null; }
  ev_cura(d) { const a = this.atores[d.a]; a.hp = d.h; }
  ev_some(d) { this.loot.delete(d.id); }
  ev_nasce(d) { this.loot.set(d.id, d); this.lid = Math.max(this.lid, d.id + 1); }
  ev_look(d) { const a = this.atores[d.a]; Object.assign(a, d.o); a.rig?.look(a.hat, a.jaqueta, a.gear); }
  ev_fim(d) { this.fim = d; }
  ev_time(d) { (this.col ||= {})[d.i] = d.p; }
  feed(d) { this.ouv.feed?.(d.b != null ? this.atores[d.b].nome : '', this.atores[d.a].nome, d.w === 'chuva' ? '' : WEAPONS[d.w]?.type === 'rev' ? 'revolver' : WEAPONS[d.w]?.type || d.w, [d.a, d.b].includes(this.eu.id)); }
  pos(a) { return a === this.camA ? {} : { x: a.x, y: a.y + 1, z: a.z }; }
  // ---------- pedidos ----------
  ped_pega(d) { const l = this.loot.get(d.id), a = this.atores[d.i]; if (!l || !a) return; this.avisar('some', { id: d.id }); if (a.bot) this.bots.ganhou(a, l.it); else this.avisar('da', { a: a.id, it: l.it }); }
  ped_solta(d) { this.avisar('nasce', { id: this.lid++, it: d.it, x: d.x, y: (d.y ?? this.W.height(d.x, d.z)) + .02, z: d.z, ry: Math.random() * TAU }); }
  ped_cura(d) { const a = this.atores[d.i]; if (a.st === 'vivo') this.avisar('cura', { a: a.id, h: Math.min(100, Math.round(a.hp + 50 * (1 + this.buff(a, 'heal')))) }); }
  ped_reviveu(d) { const b = this.atores[d.a], a = this.atores[d.i]; if (b.st === 'caido' && a.st === 'vivo' && Math.hypot(a.x - b.x, a.z - b.z) < 4) this.avisar('levanta', { a: b.id }); }
  ped_look(d) { this.avisar('look', { a: d.i, o: d.o }); }
  ped_olha(d) { this.atores[d.i].olha = d.a; }
  ped_ping(d) { this.avisar('ping', d); }
  ev_ping(d) { this.atores[d.i].ping = d.p; }
  ped_din(d) { this.avisar('din', d); }
  ev_din(d) { const m = new THREE.Mesh(itemGeo('dinamite'), CHARMAT); m.castShadow = true; this.S.add(m); const s = this.audio.tocar('pavio', { x: d.o[0], y: d.o[1], z: d.o[2] }); this.din.push({ ...d, x: d.o[0], y: d.o[1], z: d.o[2], v: [...d.v], t: 2.6, m, s }); }
  dinamites(dt) {
    for (const d of this.din) { d.t -= dt; d.v[1] -= 13 * dt; const L = Math.hypot(...d.v), q = L * dt; if (L > .3) { const h = this.W.ray(d.x, d.y, d.z, d.v[0] / L, d.v[1] / L, d.v[2] / L, q + .08, false); if (h < q + .08) { d.v[0] *= -.25; d.v[2] *= -.25; d.v[1] *= -.2; } else { d.x += d.v[0] * dt; d.y += d.v[1] * dt; d.z += d.v[2] * dt; } } const g = this.W.height(d.x, d.z) + .05; if (d.y < g) { d.y = g; d.v[1] = Math.abs(d.v[1]) * .3; d.v[0] *= .6; d.v[2] *= .6; } d.m.position.set(d.x, d.y, d.z); d.m.rotation.x += L * dt; d.s?.mover(d.x, d.y, d.z); if (Math.random() < dt * 40) this.fx.put(d.x, d.y + .14, d.z, { vy: 1, s: .03, g: .1, c: [3, 1.8, .5], a: .9, l: .15, fl: 1 });
      if (d.t <= 0) { this.S.remove(d.m); d.s?.parar(); this.fx.explosion(d.x, d.y, d.z); this.audio.tocar('explosao', { x: d.x, y: d.y, z: d.z }); this.ouv.tremor?.(d); if (this.host) this.explodir(d); } }
    if (this.din.length) this.din = this.din.filter(d => d.t > 0);
  }
  explodir(d) { const by = this.atores[d.i], f = (x, y, z) => { const q = Math.hypot(x - d.x, y - d.y, z - d.z); if (q > 7.5) return 0; return this.W.los({ x: d.x, z: d.z }, d.y + .5, { x, z }, y) ? 125 * (1 - (q / 7.5) ** 1.4) : 0; }; for (const a of this.atores) if (this.vivo(a) && (a.time !== by.time || a === by)) { const v = f(a.x, this.base(a) + 1, a.z); if (v > 1) this.ferir(a, v, by, 0, 'dinamite'); } for (const h of this.cavalos) if (h.st !== 'morto' && h.st !== 'sumiu') { const v = f(h.x, h.y + 1.2, h.z); if (v > 1) this.ferirCavalo(h, v, by); } this.bots.ouviu(by, d); this.assustar({ ...by, x: d.x, z: d.z }); }
  // ---------- cavalos ----------
  ped_monta(d) { const a = this.atores[d.i], h = this.cavalos[d.h]; if (!h || a.st !== 'vivo' || a.cav !== null || ['morto', 'sumiu'].includes(h.st)) return; if (h.r === null) this.avisar('monta', { i: a.id, h: h.id, g: 0 }); else if (h.g === null && this.atores[h.r].time === a.time) this.avisar('monta', { i: a.id, h: h.id, g: 1 }); }
  ev_monta(d) { const a = this.atores[d.i], h = this.cavalos[d.h]; if (d.g) h.g = a.id; else { h.r = a.id; h.st = 'montado'; if (h.dono === null || a.id === h.dono) { for (const o of this.cavalos) if (o.dono === a.id && o !== h) o.dono = null; h.dono = a.id; h.sel = false; } } a.cav = h.id; a.gar = d.g; a.vx = a.vz = a.vy = 0; if (!d.g) a.yaw = this.local(a) && !a.bot ? a.yaw : h.yaw; this.audio.tocar('hover', this.pos(a)); }
  ped_desce(d) { const a = this.atores[d.i]; if (a.cav === null) return; this.avisar('desce', { i: a.id }); }
  ev_desce(d) { this.soltarDoCavalo(this.atores[d.i]); }
  soltarDoCavalo(a) { const h = this.cavalos[a.cav]; if (!h) return; a.cav = null; if (h.g === a.id) h.g = null; if (h.r === a.id) { h.r = null; h.alvo2 = null; if (h.st === 'montado') { h.st = 'livre'; h.t = 0; } if (h.g !== null) { const b = this.atores[h.g]; h.g = null; b.cav = null; b.gar = 0; } } const f = frente(h.yaw + Math.PI / 2); a.x = h.x + f[0] * 1.1; a.z = h.z + f[2] * 1.1; this.W.collide(a, .32, 1.7); a.y = this.W.ground({ x: a.x, y: h.y + .6, z: a.z }); a.vy = 0; a.gar = 0; }
  ped_chama(d) { const a = this.atores[d.i], m = this.cavalos.find(h => h.dono === a.id && !['morto', 'sumiu'].includes(h.st) && h.r === null); if (!m) return; const q = Math.hypot(m.x - a.x, m.z - a.z); if (q > 190) { const an = Math.random() * TAU; for (let k = 0; k < 12; k++) { const x = a.x + Math.cos(an + k) * 120, z = a.z + Math.sin(an + k) * 120; if (Math.abs(x) < 1950 && Math.abs(z) < 1950 && !this.W.blocked(x, z)) { m.x = x; m.z = z; m.y = this.W.height(x, z); break; } } } m.st = 'vem'; m.alvo = a.id; m.t = 0; m.tr = 0; }
  assustar(a) { for (const h of this.cavalos) if (h.r === null && (h.st === 'livre' || h.st === 'vem')) { const d = Math.hypot(h.x - a.x, h.z - a.z); if (d < 48) { const an = Math.atan2(h.z - a.z, h.x - a.x) + (Math.random() - .5) * 1.2, L = 120 + Math.random() * 60; h.st = 'fuga'; h.fx = clamp(h.x + Math.cos(an) * L, -1900, 1900); h.fz = clamp(h.z + Math.sin(an) * L, -1900, 1900); h.t = 0; if (Math.random() < .5) this.audio.tocar('relincho', { x: h.x, y: h.y + 1.6, z: h.z }); } } }
  ferirCavalo(h, v, by) { if (!h || h.st === 'morto' || h.st === 'sumiu') return; h.hp -= v; this.avisar('cavdano', { h: h.id, v, b: by?.id ?? null, p: Math.max(0, h.hp) }); if (h.hp <= 0) this.avisar('cavmorre', { h: h.id }); else if (h.r === null && by) this.assustar(by); }
  ev_cavdano(d) { const h = this.cavalos[d.h]; h.hp = d.p; this.audio.tocar('relincho', { x: h.x, y: h.y + 1.6, z: h.z }); }
  ev_cavmorre(d) { const h = this.cavalos[d.h]; h.st = 'morto'; h.mt = 0; for (const i of [h.g, h.r]) if (i !== null) { const a = this.atores[i]; this.soltarDoCavalo(a); } h.vel = 0; }
  ev_semcavalos() { for (const h of this.cavalos) { if (h.st === 'sumiu') continue; for (const i of [h.g, h.r]) if (i !== null) this.soltarDoCavalo(this.atores[i]); if (h.rig) { this.fx.puff(h.x, h.y + 1, h.z, 16, [.83, .64, .42], 2, .4, .5, 1.4); this.S.remove(h.rig.group); h.rig = null; } h.st = 'sumiu'; } this.semCav = true; this.ouv.aviso?.('OS CAVALOS SUMIRAM', 'A reta final é a pé', 4); }
  andarCavalo(h, tx, tz, vel, dt) {
    const dx = tx - h.x, dz = tz - h.z, d = Math.hypot(dx, dz); let q = Math.atan2(-dx, -dz); if (h.desv > 0) { h.desv -= dt; q += h.lado * 1.25; } h.yaw = dampAng(h.yaw, q, 3.4, dt); h.vel = damp(h.vel, vel, 2.2, dt); const f = frente(h.yaw), ox = h.x, oz = h.z; h.x += f[0] * h.vel * dt; h.z += f[2] * h.vel * dt; this.W.collide(h, .75, 2.1, .5); h.y = damp(h.y, this.W.height(h.x, h.z), 14, dt); if (h.vel > 2 && Math.hypot(h.x - ox, h.z - oz) < h.vel * dt * .35) { h.pr = (h.pr || 0) + dt; if (h.pr > .35) { h.pr = 0; h.desv = .9; h.lado = Math.random() < .5 ? -1 : 1; } } return d;
  }
  cavaloLivre(h, dt) {
    h.t += dt; const pl = () => { h.vel = damp(h.vel, 0, 3, dt); if (h.vel > .1) { const f = frente(h.yaw); h.x += f[0] * h.vel * dt; h.z += f[2] * h.vel * dt; this.W.collide(h, .75, 2.1); } h.y = damp(h.y, this.W.height(h.x, h.z), 10, dt); };
    if (h.st === 'fuga') { if (this.andarCavalo(h, h.fx, h.fz, 13.5, dt) < 6 || h.t > 16) h.st = 'livre'; }
    else if (h.st === 'vem') { const a = this.atores[h.alvo]; if (!a || !this.vivo(a) || a.cav !== null) { h.st = 'livre'; return; } const d = Math.hypot(a.x - h.x, a.z - h.z); if (d < 3.4) { h.st = 'livre'; h.t = 0; } else { this.andarCavalo(h, a.x, a.z, d < 14 ? Math.max(3, d * .8) : 14, dt); if (h.t > 22) { const p = frente(a.yaw); h.x = a.x - p[0] * 6; h.z = a.z - p[2] * 6; h.t = 0; } } }
    else if (h.sel && this.camPerto(h) < 220) { if (h.t > 14) { h.t = Math.random() * 6; const a = Math.random() * TAU; h.px = h.x + Math.cos(a) * 14; h.pz = h.z + Math.sin(a) * 14; } if (h.px !== undefined && Math.hypot(h.px - h.x, h.pz - h.z) > 2 && h.t < 9) this.andarCavalo(h, h.px, h.pz, 1.7, dt); else pl(); } else pl();
  }
  camPerto(p) { let m = 1e9; for (const a of this.atores) if (!a.bot) { const c = a === this.eu && this.cam ? this.cam : a, d = Math.hypot(c.x - p.x, c.z - p.z); if (d < m) m = d; } return m; }
  // ---------- movimento a pé ----------
  mover(a, dt) {
    const L = Math.hypot(a.vx, a.vz) * dt, n = Math.max(1, Math.ceil(L / .2)), h = a.st === 'caido' ? .7 : a.cr > .5 ? 1.25 : 1.75, W = this.W; for (let i = 0; i < n; i++) { const ox = a.x, oz = a.z, t0 = W.height(ox, oz); a.x = clamp(a.x + a.vx * dt / n, -HALF + 25, HALF - 25); a.z = a.z > 3000 ? a.z + a.vz * dt / n : clamp(a.z + a.vz * dt / n, -HALF + 25, HALF - 25); const t1 = W.height(a.x, a.z), s = Math.hypot(a.x - ox, a.z - oz); if (a.chao && t1 - t0 > s * 1.5 && a.y < t1 + .1) { a.x = ox; a.z = oz; } W.collide(a, .32, h, .5); }
    const g = W.ground(a, .22, .5); if (a.chao && a.vy <= 0 && a.y - g < .45) { a.y = g > a.y ? damp(a.y, g, 22, dt) : Math.max(g, a.y - 9 * dt); a.vy = 0; if (g > a.y + .3) a.y = g - .3; } else { a.vy -= 17 * dt; a.y += a.vy * dt; if (a.vy > 0) { const c = W.ceiling(a, h); if (a.y + h > c) { a.y = c - h; a.vy = 0; } } if (a.y <= g) { a.queda = -a.vy; a.y = g; a.vy = 0; a.chao = true; } else a.chao = false; }
    a.piso = g > W.height(a.x, a.z) + .08 || a.z > 3000 ? 'passo_madeira' : 'passo_areia';
  }
  // ---------- quadro ----------
  update(dt, cam, frustum) {
    this.cam = cam; const novo = this.t < 0 && this.t + dt >= 0; this.t += dt; if (novo) this.ouv.comeca?.(); if (this.zona) this.z = this.zona.em(Math.max(0, this.t)); this.dinamites(dt);
    if (this.host && this.t > 0) {
      this.bots.update(dt); this.seg = (this.seg || 0) + dt; if (this.seg >= 1) { this.seg -= 1; this.umSegundo(); }
      for (const h of this.cavalos) if (h.r === null && h.st !== 'morto' && h.st !== 'sumiu') { if (h.sel && h.st === 'livre' && this.camPerto(h) > 260) continue; this.cavaloLivre(h, dt); }
    }
    for (const a of this.atores) this.quadroAtor(a, dt, frustum); for (const h of this.cavalos) this.quadroCavalo(h, dt, frustum); this.quadroLoot(dt);
  }
  umSegundo() {
    const z = this.z; if (this.fim) return; for (const a of this.atores) { if (a.st === 'caido') { a.hp -= 100 / 60; if (a.hp <= 0) this.matar(a, a.por != null ? this.atores[a.por] : null, 'sangrou'); } if (z && this.vivo(a) && Math.hypot(a.x - z.x, a.z - z.z) > z.r) { a.st === 'caido' ? (a.hp -= z.dano, a.hp <= 0 && this.matar(a, null, 'chuva')) : this.ferir(a, z.dano, null, 0, 'chuva'); } if (a.st === 'duelo' && a.bot && this.t > a.volta) this.ped_duelo({ i: a.id, ok: Math.random() < .5 }); if (a.st === 'duelo' && !a.bot && (a.dt = (a.dt || 0) + 1) > 100) this.ped_duelo({ i: a.id, ok: 0 }); }
    if (z && !this.semCav && this.vivos <= 5 && z.r <= 320) this.avisar('semcavalos', {}); this.bots.diretor(); this.conferir();
  }
  quadroAtor(a, dt, fr) {
    if (a !== this.eu && !(a.bot && this.host) && a.alvo) { const q = a.alvo, k = 14; if (Math.hypot(q.x - a.x, q.z - a.z) > 12) { a.x = q.x; a.y = q.y; a.z = q.z; } const ox = a.x, oz = a.z; a.x = damp(a.x, q.x, k, dt); a.y = damp(a.y, q.y, k, dt); a.z = damp(a.z, q.z, k, dt); a.yaw = dampAng(a.yaw, q.yaw, k, dt); a.pitch = damp(a.pitch, q.pitch, k, dt); if (dt > 0) { a.vx = damp(a.vx, (a.x - ox) / dt, 12, dt); a.vz = damp(a.vz, (a.z - oz) / dt, 12, dt); } }
    if (a.act && a !== this.eu) { a.act.t += dt; if (a.act.t >= a.act.d && a.act.k !== 'mapa') a.act = null; } a.kick = damp(a.kick, 0, 13, dt); if (a.spin < 1) a.spin = Math.min(1, a.spin + dt / .36); a.tiroT = Math.max(0, (a.tiroT || 0) - dt);
    const m = a.corpo, p = m || a; if (m) { m.t += dt; if (m.t > 14 && a.rig) { this.S.remove(a.rig.group); a.rig = null; } } const d = Math.hypot(p.x - this.cam.x, p.z - this.cam.z), on = (this.vivo(a) || (m && m.t < 14)) && d < 270 && !(a === this.eu && this.primeira);
    if (!on) { if (a.rig) a.rig.group.visible = false; return; }
    if (!a.rig) { if (this.criou) return; this.criou = 1; a.rig = new Rig(a.char, a.hat, { jacket: a.jaqueta, gear: a.gear }); this.S.add(a.rig.group); }
    const R = a.rig, h = a.cav !== null ? this.cavalos[a.cav] : null; R.setLod(d > 38 ? 1 : 0); const vis = d < 25 || !fr || fr.intersectsSphere(this.esf.set(V.set(p.x, p.y + 1.2, p.z), 1.6)); R.group.visible = vis; if (h) { const f = frente(h.yaw), k = a.gar ? -.52 : 0; R.group.position.set(h.x + f[0] * k, h.y + RIDE_Y + (h.rig ? Math.sin(h.rig.ph + .6) * Math.min(.07, h.vel * .006) : 0), h.z + f[2] * k); } else R.group.position.set(p.x, p.y, p.z); R.group.rotation.y = a.yaw;
    a.acum = (a.acum || 0) + dt; if (!vis || (d > 60 && a.acum < .033) || (d > 130 && a.acum < .066)) return; const w = WEAPONS[a.arma], sp = Math.hypot(a.vx, a.vz), c = Math.cos(a.yaw), s = Math.sin(a.yaw), vf = sp > .1 ? (a.vx * s + a.vz * c) / sp : -1, vr = sp > .1 ? (a.vx * c - a.vz * s) / sp : 0;
    R.update(Math.min(a.acum, .1), { speed: h ? 0 : sp, mz: vf, mx: vr, crouch: a.cr > .5, pitch: a.pitch, aim: a.aim || a.tiroT > 0, ads: a.ads, run: a.corre && sp > 4, air: !a.chao && !h, ride: !!h, hy: h ? angN(h.yaw - a.yaw) : 0, down: a.st === 'caido', dead: !!m, weapon: a.arma, type: w.type === 'rev' ? 'rev' : 'long', wt: w.type, skin: this.skin(a), act: a.act, kick: a.kick, spin: a.spin }); a.acum = 0;
    if (!m && !h && a.chao && sp > .8 && a.st === 'vivo') { a.passo += sp * dt; if (a.passo > (a.corre ? 2.1 : 1.45)) { a.passo = 0; if (d < 60) { this.audio.tocar(a.piso || 'passo_areia', a === this.camA ? { vol: a.cr > .5 ? .25 : .6 } : { x: a.x, y: a.y, z: a.z, vol: a.cr > .5 ? .3 : a.corre ? 1.25 : 1 }); if (a.piso !== 'passo_madeira' && a.corre) this.fx.dust(a.x, a.y, a.z, .8); } } }
  }
  skin(a) { const t = WEAPONS[a.arma].type; return t === 'rev' ? a.skin : t === 'rifle' ? a.rifle : ''; }
  quadroCavalo(h, dt, fr) {
    if (h.st === 'sumiu') return; const rd = h.r !== null ? this.atores[h.r] : null; if (!this.host && h.alvo2 && !(rd === this.eu)) { const q = h.alvo2; if (Math.hypot(q.x - h.x, q.z - h.z) > 25) { h.x = q.x; h.z = q.z; } h.x = damp(h.x, q.x, 12, dt); h.y = damp(h.y, q.y, 12, dt); h.z = damp(h.z, q.z, 12, dt); h.yaw = dampAng(h.yaw, q.yaw, 10, dt); h.vel = damp(h.vel, q.v, 8, dt); } else if (this.host && rd && !this.local(rd) && h.alvo2) { const q = h.alvo2; h.x = damp(h.x, q.x, 12, dt); h.y = damp(h.y, q.y, 12, dt); h.z = damp(h.z, q.z, 12, dt); h.yaw = dampAng(h.yaw, q.yaw, 10, dt); h.vel = q.v; }
    for (const i of [h.r, h.g]) if (i !== null && this.atores[i] !== undefined) { const a = this.atores[i]; a.x = h.x; a.y = h.y; a.z = h.z; const f = frente(h.yaw); a.vx = f[0] * h.vel; a.vz = f[2] * h.vel; }
    if (h.st === 'morto') { h.mt = (h.mt || 0) + dt; if (h.mt > 30) { if (h.rig) this.S.remove(h.rig.group); h.st = 'sumiu'; return; } } const d = Math.hypot(h.x - this.cam.x, h.z - this.cam.z); if (d > 330) { if (h.rig) h.rig.group.visible = false; return; } if (!h.rig) { if (this.criou) return; this.criou = 1; h.rig = new HorseRig(h.coat); this.S.add(h.rig.group); } const R = h.rig, vis = d < 25 || !fr || fr.intersectsSphere(this.esf.set(V.set(h.x, h.y + 1.2, h.z), 2)); R.group.visible = vis; R.group.position.set(h.x, h.y, h.z); const f = frente(h.yaw), inc = clamp((this.W.height(h.x + f[0], h.z + f[2]) - this.W.height(h.x - f[0], h.z - f[2])) / 2, -.6, .6); h.inc = damp(h.inc || 0, Math.atan(inc), 6, dt); R.group.rotation.set(h.inc, h.yaw, 0, 'YXZ'); R.setLod(d > 45 ? 1 : 0);
    h.acum = (h.acum || 0) + dt; if (vis && (d < 60 || h.acum > .033)) { h.giro = damp(h.giro || 0, clamp(angN(h.yaw - (h.yo ?? h.yaw)) / Math.max(h.acum, .001) * .5, -1, 1), 5, h.acum); h.yo = h.yaw; R.update(Math.min(h.acum, .1), { speed: h.vel, dead: h.st === 'morto', graze: h.r === null && h.st === 'livre' && h.t % 13 > 5, turn: h.giro }); h.acum = 0; }
    if (h.vel > 1 && d < 110 && h.st !== 'morto') { h.passo = (h.passo || 0) + h.vel * dt; const e = h.vel > 8 ? 1.75 : 1.1; if (h.passo > e) { h.passo = 0; this.audio.tocar('casco', { x: h.x, y: h.y, z: h.z, vol: h.vel > 8 ? 1.1 : .7 }); if (h.vel > 6) { this.fx.dust(h.x - f[0], h.y, h.z - f[2], 1.7); this.fx.dust(h.x, h.y, h.z, 1.4); } } }
  }
  quadroLoot() {
    this.criou = 0; if ((this.lf = (this.lf || 0) + 1) % 8 !== 1) return; const c = this.cam, L = []; for (const l of this.loot.values()) { const d = Math.hypot(l.x - c.x, l.z - c.z); if (d < 48) L.push([d, l]); } L.sort((a, b) => a[0] - b[0]); this.perto = L; for (let i = 0; i < Math.max(L.length, this.malhas.length); i++) { let m = this.malhas[i]; if (i >= L.length || i >= 40) { if (m) m.visible = false; continue; } if (!m) { m = new THREE.Mesh(itemGeo('cantil'), CHARMAT); m.castShadow = true; m.receiveShadow = true; this.S.add(m); this.malhas.push(m); } const l = L[i][1]; if (m.l !== l.id) { m.l = l.id; m.geometry = geoItem(l.it); const deita = l.it.t === 'arma'; m.rotation.set(0, l.ry, deita ? Math.PI / 2 : 0, 'YXZ'); m.position.set(l.x, l.y + (deita ? .03 : l.it.t === 'jaqueta' ? 0 : .01) + (['cantil', 'dinamite'].includes(l.it.t) ? .1 : 0), l.z); } m.visible = true; }
  }
  esf = new THREE.Sphere();
  acao(a, k, d, x) { a.act = { k, t: 0, d: d || ACT[k], ...x }; return a.act; }
  // ---------- rede: retratos ----------
  meu() { const a = this.eu, h = a.cav !== null && !a.gar ? this.cavalos[a.cav] : null, q = v => Math.round(v * 100) / 100; return [q(a.x), q(a.y), q(a.z), q(a.yaw), q(a.pitch), this.flags(a), ARMAS.indexOf(a.arma), a.act ? ACTS.indexOf(a.act.k) : -1, a.act ? q(a.act.d) : 0, ...(h ? [q(h.yaw), q(h.vel)] : [])]; }
  flags(a) { return (a.cr > .5 ? 1 : 0) | (a.corre ? 2 : 0) | (a.aim ? 4 : 0) | (a.ads ? 8 : 0) | (a.chao ? 0 : 16); }
  aplicar(a, s) { if (a.st === 'morto' || a.st === 'duelo') return; const [x, y, z, yaw, pitch, f, w, ac, ad, hy, hv] = s; a.alvo = { x, y, z, yaw, pitch }; a.cr = f & 1 ? 1 : 0; a.corre = f & 2; a.aim = f & 4; a.ads = f & 8; a.chao = !(f & 16); if (ARMAS[w]) a.arma = ARMAS[w]; const k = ACTS[ac]; if (!k) a.act = null; else if (a.act?.k !== k) this.acao(a, k, ad); if (hy !== undefined && a.cav !== null && !a.gar) this.cavalos[a.cav].alvo2 = { x, y, z, yaw: hy, v: hv }; }
  retrato(para) { // do anfitrião para um cliente: só o que está perto dele
    const q = v => Math.round(v * 100) / 100, c = para, o = this.atores[para.olha] || para, A = [], H = []; for (const a of this.atores) { if (a === c || !this.vivo(a)) continue; if (a.time !== c.time && Math.hypot(a.x - o.x, a.z - o.z) > 420) continue; A.push([a.id, q(a.hp), q(a.x), q(a.y), q(a.z), q(a.yaw), q(a.pitch), this.flags(a), ARMAS.indexOf(a.arma), a.act ? ACTS.indexOf(a.act.k) : -1, a.act ? q(a.act.d) : 0]); } for (const h of this.cavalos) if (!['morto', 'sumiu'].includes(h.st) && h.r !== c.id && (h.dono === c.id || Math.hypot(h.x - o.x, h.z - o.z) < 420)) H.push([h.id, q(h.x), q(h.y), q(h.z), q(h.yaw), q(h.vel)]); return { t: q(this.t), h: q(c.hp), v: this.vivos, A, H };
  }
  ouvir(s) { if (Math.abs(this.t - s.t) > .4) this.t = s.t; this.vivosRede = s.v; if (this.vivo(this.eu)) this.eu.hp = s.h; for (const [id, hp, ...r] of s.A) { const a = this.atores[id]; a.hp = hp; a.vist = this.t; this.aplicar(a, r); } for (const [id, x, y, z, yaw, v] of s.H) this.cavalos[id].alvo2 = { x, y, z, yaw, v }; }
  saiu(peer) { const a = this.atores.find(q => q.peer === peer); if (!a || a.st === 'morto') return; a.usou = 1; if (this.vivo(a)) this.matar(a, null, 'saiu'); else { this.avisar('eliminado', { a: a.id }); this.conferir(); } }
  destruir() { for (const a of this.atores) if (a.rig) this.S.remove(a.rig.group); for (const h of this.cavalos) if (h.rig) this.S.remove(h.rig.group); for (const m of this.malhas) this.S.remove(m); for (const d of this.din) { this.S.remove(d.m); d.s?.parar(); } this.fx.clear(); }
}
export const angN = a => { a %= TAU; return a > Math.PI ? a - TAU : a < -Math.PI ? a + TAU : a; };
