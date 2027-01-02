// Regras da partida. O anfitrião decide dano, loot, cavalos, bots e vencedor; cada jogador simula o próprio boneco.
// pedir(): intenção (vai ao anfitrião). avisar(): fato consumado (vai a todos). Sozinho, tudo roda aqui mesmo.
import { Clima } from './areia.js';
import { THREE, QL } from './geo.js';
import { ARENA, HALF, SIZE, TOWNS } from './world.js';
import { rotaAosPoucos, coberto, livreProximo } from './rota.js';
import { WEAPONS, AMMO, HATS, JACKETS, GEAR, BOTNAMES, CHARS, DIFS, RAR, doGear, comEfeito, pele, peleItem, armaRar, armaItem } from './data.js';
import { Rig, HorseRig, meiaPassada } from './anim.js';
import { itemGeo, weaponGeo, weaponName, weaponViva, hatGeo, muzzle, skinned, PECAS, COATS } from './models.js';
import { CHARMAT } from './render.js'; import { alca, sobe } from './balas.js';
import { Zona, duracao } from './zona.js'; import { noiteEm } from './noite.js'; import { poeLampiao } from './faca.js';
import { Bots } from './bots.js'; import { Monta } from './monta.js';
import { Aves } from './aves.js'; import { Vendedores } from './vendedor.js'; import { Coelhos } from './coelhos.js'; import { Dorminhoco } from './dorminhoco.js'; import { Nave } from './nave.js'; import { FogoCavalo } from './fogo.js'; import { Eletrico } from './eletrico.js';
import { clamp, damp, dampAng, lerp, rng, TAU } from './util.js';

const V = new THREE.Vector3(), V2 = new THREE.Vector3(), SOM = { rev: 'tiro_rev', winchester: 'tiro_winchester', escopeta: 'tiro_escopeta' };
export const GALOPE = 12; // m/s do cavalo a galope, sem bônus
const REDEA = new THREE.Vector3(-.07, 1.75, -.33), EU = new THREE.Euler(), QU = new THREE.Quaternion(), EY = new THREE.Vector3(0, 1, 0);
// inclinação do cavalo e de quem monta. te: empinada; e: cavalo inteiro (ladeira, salto e empinada); l: tronco da pessoa, que compensa a ladeira e vai para trás com a empinada
export const tombo = h => { const te = (h.emp || 0) * .72, e = (h.inc || 0) + (h.gir || 0) + te; return { te, e, l: (e - te) * .3 + te * .7 }; };
 export const RIDE_Y = .62, TIME = { solo: 1, dupla: 2, trio: 3, esquadrao: 4 };
export const CHOQUE = 20; const RAIO_DIN = 15; // metros alcançados pela explosão da dinamite
export const FACADA = 24; // pouco dano: cinco facadas para derrubar
export const ACT = { reload: 0, cycle: 0, draw: 0, pickup: .5, whistle: .9, drink: 2.4, bandage: 4, throw: 1.05, revive: 8, mapa: 1e9, bate: .85, come: 2.2, empina: 2.2, segura: 1e9, segcantil: 1e9, segband: 1e9, segbife: 1e9, escova: 2.4, feno: 2, faca: 1e9, facada: .52, bino: 1e9, curaam: 3, carneia: 3.8, entrega: 1 }, ACTS = Object.keys(ACT);
export const ARMAS = Object.keys(WEAPONS);
export const frente = (yaw, p = 0) => [-Math.sin(yaw) * Math.cos(p), Math.sin(p), -Math.cos(yaw) * Math.cos(p)];
const G_ = (t, r) => GEAR[t + (r ? '-' + r : '')];
const DADOS = { jaqueta: it => comEfeito(JACKETS[it.id], 'jaq', it.s), chapeu: it => comEfeito(HATS[it.id], 'hat', it.s), bandoleira: it => comEfeito(G_('bandoleira', it.r), 'bandoleira', it.s), coldre: it => comEfeito(G_('coldre', it.r), 'coldre', it.s), ...Object.fromEntries(['esporas', 'kit', 'cantilm'].map(t => [t, it => comEfeito(G_(t, it.r), t, it.s)])) };
export const raridade = it => it.t === 'arma' ? armaRar(it) : DADOS[it.t]?.(it)?.rar ?? -1;
export const nomeItem = it => it.t === 'arma' ? WEAPONS[it.id].name : it.t === 'mun' ? `${AMMO[it.id].name} (${it.n})` : DADOS[it.t] ? `${DADOS[it.t](it).name}${raridade(it) > 0 ? ` (${RAR[raridade(it)]})` : ''}` : ({ bandagem: 'Bandagem', cantil: 'Cantil', bife: 'Bife', dinamite: 'Dinamite' })[it.t] + (it.n > 1 ? ` (${it.n})` : '');
// o que o item dá a mais, em poucas palavras
const pc = v => `+${Math.round(v * 100)}%`;
export const bonusItem = it => { if (it.t === 'arma') { const w = WEAPONS[it.id]; return it.s == null && !w.rare ? '' : armaItem(it).txt; } return DADOS[it.t] ? DADOS[it.t](it).txt : { bandagem: '+30 de vida', bife: '+50 de vida', cantil: 'Enche a barra azul de fôlego', dinamite: 'Dano em área' }[it.t] || ''; };
export const linhasItem = it => { const w = it.t === 'arma' && WEAPONS[it.id], L = w ? [`Dano ${w.dmg}${w.chumbos ? ' × ' + w.chumbos : ''}  ·  cabeça ${w.matador ? 150 : Math.min(w.tetoCabeca || 999, Math.round(w.dmg * (w.chumbos || 1) * w.head))}`] : []; L.push(...bonusItem(it).split(' · ').filter(Boolean)); return L; };
export const bonusCavalo = h => [h.mult > 1 ? `${pc(h.mult - 1)} de velocidade` : '', h.max > 200 ? `${pc(h.max / 200 - 1)} de vida (${h.max})` : '', h.inf ? 'fôlego sem fim' : h.est ? `${pc(h.est)} de fôlego` : ''].filter(Boolean);
export const geoItem = it => it.t === 'arma' ? weaponGeo(it.id, it.skin) : it.t === 'mun' ? itemGeo('municao_' + it.id) : it.t === 'jaqueta' ? itemGeo('jaqueta_' + it.id.split('-')[0]) : it.t === 'chapeu' ? hatGeo(it.id) : itemGeo({ kit: 'bandagem', cantilm: 'cantil' }[it.t] || it.t);

const BOCA = [[16, 50, 45, 41, 33, 29, 22, 35, 28, 37, 26, 40, 41, 26, 43, 42, 30, 46, 42, 49, 59, 53, 61, 52, 49, 48, 44, 40, 40, 20, 21, 17, 5, 2], [17, 58, 52, 37, 33, 33, 42, 52, 33, 43, 35, 47, 47, 41, 47, 38, 40, 44, 38, 37, 43, 33, 42, 37, 38, 35, 38, 33, 27, 21, 18, 24, 8, 11, 7]];
export class Jogo {
  // cfg: {modo, jogadores, bots:'completar'|'amigos'|'explorar', seed, humanos:[{peer,nome,char,hat,skin,gear}], eu: peer}
  constructor(amb, cfg, rede = null) {
    Object.assign(this, { W: amb.W, S: amb.S, fx: amb.fx, audio: amb.audio, balas: amb.balas, nota: amb.nota || (() => { }), cfg, rede }); this.grupos = []; this.voando = new Map(); this.host = !rede || rede.host; this.r = rng(cfg.seed); this.t = -8; this.T = duracao(cfg.jogadores); this.atores = []; this.cavalos = []; this.loot = new Map(); this.din = []; this.fim = null; this.ouv = {}; this.dif = DIFS[cfg.dif] || DIFS.medio; this.tamEq = TIME[cfg.modo] || 1; this.explorar = cfg.bots === 'explorar'; this.lid = 0; this.som3 = 0; this.malhas = [];
    this.zona = this.explorar ? null : new Zona(this.W, cfg.seed, this.T); this.z = this.zona?.em(0) || null; this.clima = new Clima(cfg.seed, this.T, this.zona); this.montar(); this.bots = this.host ? new Bots(this) : null; this.eu = this.atores.find(a => a.peer === cfg.eu); this.aves = new Aves(this); if (!cfg.tutorial) { this.vend = new Vendedores(this); this.coelhos = new Coelhos(this); this.dorme = new Dorminhoco(this); this.nave = new Nave(this); } this.raios = new Eletrico(this.S);
  }
  // ---------- preparação (igual para todos, pela semente) ----------
  montar() {
    const { cfg, r, W } = this, H = cfg.humanos, tam = this.tamEq = this.explorar ? 99 : cfg.tipo === 'com' ? Math.max(this.tamEq, H.length) : cfg.bots === 'amigos' ? Math.min(this.tamEq, Math.ceil(H.length / 2)) : this.tamEq, total = cfg.bots === 'completar' ? cfg.jogadores : H.length, nT = this.explorar ? 1 : Math.ceil(total / tam);
    this.nTimes = nT; const pts = [], min = SIZE * .625 / Math.sqrt(nT) * .62; for (let k = 0, m = min; pts.length < nT; k++) { if (k % 60 === 59) m *= .85; const x = r.range(200 - HALF, HALF - 200), z = r.range(200 - HALF, HALF - 200); if (!W.clear(x, z, 6) || W.blocked(x, z) || pts.some(p => Math.hypot(p.x - x, p.z - z) < m)) continue; pts.push({ x, z }); } this.pts = pts;
    // humanos primeiro, juntos; a ordem dos lugares já é sorteada
    const nomes = [...BOTNAMES].sort(() => r() - .5), chs = Object.keys(CHARS); let id = 0;
    for (let i = 0; i < total; i++) {
      const h = H[i], time = Math.min(nT - 1, Math.floor(i / tam)), c = pts[time], a = i % tam * 2.4 + 1, x = c.x + Math.cos(a) * 2.6, z = c.z + Math.sin(a) * 2.6, ch = h?.char || r.pick(chs);
      this.novo({ id: id++, peer: h?.peer || null, bot: !h, nome: h?.nome || nomes[i % nomes.length], time, x, z, yaw: r() * TAU, char: ch, hat: h ? h.hat || '' : CHARS[ch].hat, skin: h?.skin || 'cano_longo', win: h?.win || 'padrao', esc: h?.esc || 'padrao', gear: h?.gear || '', jaqueta: h?.jaqueta || '', esp: h?.esp || 0, kit: h?.kit || 0, cantilm: h?.cantilm || 0, pod: { ...h?.pod }, ws: null, hab: r() });
    }
    // cavalo de cada um + selvagens; cada cavalo tem um efeito próprio: velocidade, fôlego (até 20%) ou vida (até 220)
    const co = Object.keys(COATS); let hid = 0; const cav = (x, z, dono) => { const k = r.int(0, 2), f = r.int(1, dono === null ? 4 : 2) * .05; this.cavalos.push({ id: hid++, x, z, y: W.height(x, z), yaw: r() * TAU, vel: 0, coat: r.pick(co), max: k === 2 ? 200 + Math.min(20, Math.round(f * 200)) : 200, hp: 0, mult: k === 0 ? 1 + f : 1, est: k === 1 ? f : 0, dono, r: null, g: null, st: 'livre', t: r() * 9, sel: dono === null }); this.cavalos.at(-1).hp = this.cavalos.at(-1).max; };
    for (const a of this.atores) cav(a.x + Math.cos(a.id) * 3.5, a.z + Math.sin(a.id) * 3.5, a.id);
    for (let i = 0; i < 26;) { const x = r.range(240 - HALF, HALF - 240), z = r.range(240 - HALF, HALF - 240); if (!W.clear(x, z, 4) || W.blocked(x, z)) continue; cav(x, z, null); i++; }
    // loot: pouco e dentro das casas
    const posto = new Map(), arma = (it, s) => { posto.set(s, it); this.por(it, s.x, s.y, s.z, r() * TAU); if (it.t === 'arma' && !s.rare) this.por({ t: 'mun', id: WEAPONS[it.id].ammo, n: AMMO[WEAPONS[it.id].ammo].n }, s.x + .35, s.y, s.z + .12, r() * TAU); }, longa = it => it?.t === 'arma' && WEAPONS[it.id].type === 'winchester';
    const casa = new Map(); for (const b of W.builds) for (const s of b.loot || []) casa.set(s, b); const itens = new Map(); for (const s of W.loot) if (r() <= (s.rare ? .9 : .88)) itens.set(s, this.sortear(r, s.rare));
    // toda casa tem pelo menos uma Winchester, e a munição de lá serve em alguma arma de lá
    for (const b of W.builds) { const L = b.loot || []; if (!L.length || b.z > 3000) continue; if (!L.some(s => longa(itens.get(s)))) { const C = L.filter(s => !s.rare), s = r.pick(C.filter(s => !itens.has(s)).length ? C.filter(s => !itens.has(s)) : C.length ? C : L); itens.set(s, { t: 'arma', id: 'winchester', s: r.int(1, 1e9) }); } }
    for (const s of W.loot) { const it = itens.get(s); if (!it) continue; if (it.t === 'mun' && it.id !== 'rev') { const am = (casa.get(s)?.loot || []).map(q => itens.get(q)).filter(q => q?.t === 'arma').map(q => WEAPONS[q.id].ammo); if (!am.includes(it.id)) { const id = am.find(q => q !== 'rev') || 'rev'; it.id = id; it.n = AMMO[id].n; } } arma(it, s); }
    // equipamentos e mantimentos extras: logo depois da porta e na frente das casas, à vista de quem passa
    for (const b of W.builds) { if (b.z > 3000) continue; const dx = b.out[0] - b.inn[0], dz = b.out[2] - b.inn[2], l = Math.hypot(dx, dz) || 1, ux = dx / l, uz = dz / l; const bota = (p, ao, lado, it) => { const x = p[0] + ux * ao - uz * lado, z = p[2] + uz * ao + ux * lado, y = W.ground({ x, y: p[1] + .3, z }); if (Math.abs(y - p[1]) > .8 || !W.livreEm(x, y, z)) return; this.por(it, x, y, z, r() * TAU); };
      const s1 = r() < .5 ? 1 : -1, i1 = this.vestir(r), i2 = this.mantimento(r), a = r(), c = r(); if (a < .7) bota(b.inn, -.5, s1 * 1.3, i1); if (c < .5) bota(b.out, .3, -s1 * 1.5, r() < .5 ? this.vestir(r) : i2); if (r() < .5) bota(b.inn, -.4, -s1 * 1.2, { t: 'dinamite', n: 1 }); }
  }
  vestir(r) { const q = r(), s = r(), n = s < .56 ? 0 : s < .84 ? 1 : 2, k = r.int(1, 1e9), de = T => r.pick(Object.keys(T).filter(i => T[i].rar === n && !T[i].beta)); return q < .32 ? { t: 'chapeu', id: de(HATS), s: k } : q < .62 ? { t: 'jaqueta', id: de(JACKETS), s: k } : q < .7 ? { t: 'esporas', r: n, s: k } : q < .76 ? { t: 'kit', r: n, s: k } : q < .82 ? { t: 'cantilm', r: n, s: k } : q < .89 ? { t: 'bandoleira', r: n, s: k } : { t: 'coldre', r: n, s: k }; }
  mantimento(r) { const q = r(); return q < .45 ? { t: 'bandagem', n: r.int(1, 2) } : q < .8 ? { t: 'dinamite', n: 1 } : { t: 'mun', id: 'rev', n: AMMO.rev.n }; }
  sortear(r, rare) { if (rare) return { t: 'arma', id: r.pick(['revolver_raro', 'winchester_rara', 'escopeta_rara']), s: r.int(1, 1e9) }; const q = r(); return q < .15 ? { t: 'arma', id: 'winchester', s: r.int(1, 1e9) } : q < .29 ? { t: 'arma', id: 'escopeta', s: r.int(1, 1e9) } : q < .42 ? { t: 'mun', id: 'rev', n: AMMO.rev.n } : q < .57 ? { t: 'mun', id: 'win', n: AMMO.win.n } : q < .72 ? { t: 'bandagem', n: r.int(1, 2) } : q < .86 ? { t: 'dinamite', n: r() < .35 ? 2 : 1 } : q < .9 ? { t: 'cantil' } : this.vestir(r); }
  por(it, x, y, z, ry = 0) { const id = this.lid++; this.loot.set(id, { id, it, x, y, z, ry }); return id; }
  novo(o) { const a = { y: this.W.height(o.x, o.z), vx: 0, vy: 0, vz: 0, pitch: 0, hp: 100, stam: 1, st: 'vivo', chao: true, cr: 0, corre: 0, aim: 0, ads: 0, arma: 'revolver', jaqueta: '', esp: 0, act: null, kick: 0, spin: 1, cav: null, gar: 0, abates: 0, aves: 0, lev: 0, levT: -1e9, dano: 0, usou: 0, gente: !!o.peer, saiuT: -1, vist: 0, passo: 0, ...o }; this.atores.push(a); return a; }
  // ---------- mensagens ----------
  pedir(k, d) { if (this.host) this.julgar(k, d); else this.rede.paraHost({ k, d }); }
  avisar(k, d, exceto) { this.nota(k); this['ev_' + k]?.(d); if (this.rede && this.host) this.rede.paraTodos({ k, d }, exceto); this.ouv[k]?.(d); }
  receber(m, peer) { if (this.host) { const d = m.d; if (m.k === 'fogo' || m.k === 'bate') { if (this.atores[d.i]?.peer !== peer) return; this['ev_' + m.k](d); if (m.k === 'fogo') { this.bots.ouviu(this.atores[d.i]); this.assustar(this.atores[d.i]); } return this.rede.paraTodos(m, peer); } if (d.i !== undefined && this.atores[d.i]?.peer !== peer) return; this.julgar(m.k, d); } else { this.nota(m.k); this['ev_' + m.k]?.(m.d); this.ouv[m.k]?.(m.d); } }
  julgar(k, d) { this['ped_' + k]?.(d); }
  // ---------- quem está em pé ----------
  vivo(a) { return a.st === 'vivo' || a.st === 'caido'; }
  get vivos() { let n = 0; for (const a of this.atores) if (this.vivo(a) || a.st === 'duelo') n++; return n; }
  aliados(a) { return this.atores.filter(b => b !== a && b.time === a.time); }
  // efeitos do que está vestido e da arma na mão: até 25% por tipo; no duelo não vale nada
  pecas(a) { const w = WEAPONS[a.arma]; const q = a.pod; return [comEfeito(HATS[a.hat], 'hat', q.hat), comEfeito(JACKETS[a.jaqueta], 'jaq', q.jaq), comEfeito(doGear(a.gear, 'b'), 'bandoleira', q.bandoleira), comEfeito(doGear(a.gear, 'c'), 'coldre', q.coldre), a.esp ? comEfeito(G_('esporas', a.esp - 1), 'esporas', q.esporas) : null, !w.rare && peleItem(a, w.type) || armaItem({ id: a.arma, s: a.ws }), ...['kit', 'cantilm'].map(t => a[t] ? comEfeito(G_(t, a[t] - 1), t, q[t]) : null)]; }
  buff(a, k) { if (a.st === 'duelo') return 0; let v = 0, m = .25; for (const p of this.pecas(a)) { const q = p?.buff?.[k] || 0; v += q; if (q > m) m = q; } return Math.min(m, v); } // no máximo 25%; um item lendário sozinho passa disso
  // abate: conta e avisa a pessoa; as moedas entram no fim da partida
  abateu(a) { a.abates++; if (!this.fim) this.avisar('abate', { a: a.id, ab: a.abates }); }
  ev_abate(d) { this.atores[d.a].abates = d.ab; }
  // cada pessoa levanta no máximo 2 vezes, com 2 minutos entre uma e outra
  espera(a) { return Math.max(0, a.levT + 120 - this.t); }
  local(a) { return a === this.eu || (a.bot && this.host); }
  base(a) { return a.cav !== null ? a.y + RIDE_Y : a.y; }
  olho(a) { return this.base(a) + (a.st === 'caido' ? .45 : 1.62 - a.cr * .42); }
  // até quantos metros se enxerga uma pessoa a partir de a; os bots não veem além disto
  visao(a) { return this.clima.visao(Math.max(0, this.t), a.x, a.z) * .62; }
  // ---------- tiro ----------
  raio(a, ox, oy, oz, dx, dy, dz, max) {
    let d = this.W.ray(ox, oy, oz, dx, dy, dz, max), alvo = null, cabeca = false, cavalo = null, parte = 0; const esf = (x, y, z, r) => { const fx = ox - x, fy = oy - y, fz = oz - z, b = fx * dx + fy * dy + fz * dz, c = fx * fx + fy * fy + fz * fz - r * r, q = b * b - c; if (q < 0) return -1; const t = -b - Math.sqrt(q); return t > 0 ? t : -1; };
    for (const b of this.atores) {
      if (b === a || !this.vivo(b) || b.time === a.time) continue; const px = b.x - ox, pz = b.z - oz, pr = px * dx + pz * dz; if (pr < -2 || pr > d + 2) continue; const lx = px - pr * dx, lz = pz - pr * dz; if (lx * lx + lz * lz > 9 + pr * pr * dy * dy) continue;
      const y = this.base(b); if (b.st === 'caido') { const f = frente(b.yaw); for (const [k, r] of [[0, .42], [.45, .34], [-.5, .36]]) { const t = esf(b.x + f[0] * k, y + .3, b.z + f[2] * k, r); if (t > 0 && t < d) { d = t; alvo = b; cabeca = false; cavalo = null; } } continue; }
      const cr = b.cr * .4, f = frente(b.yaw), cu = b.cav === null ? 0 : clamp((this.cavalos[b.cav].vel - 7.6) / 2, 0, 1) * (b.gar ? 0 : 1), fc = .04 + b.cr * .1 + cu * .24, h = esf(b.x + f[0] * fc, y + 1.7 - cr - cu * .02, b.z + f[2] * fc, .205); if (h > 0 && h < d) { d = h; alvo = b; cabeca = true; cavalo = null; parte = 3; }
      for (const [k, r] of [[1.3, .31], [1.02, .31], [.72, .29], [.4, .28], [.15, .25]]) { if (b.cav !== null && k < .7) break; const dc = cu * Math.max(0, k - .75) * .3, t = esf(b.x + f[0] * dc, y + k * (1 - b.cr * .25), b.z + f[2] * dc, k < .8 ? r + b.cr * .09 : r); if (t > 0 && t < d) { d = t; alvo = b; cabeca = false; cavalo = null; parte = k > 1.2 ? 2 : k > .8 ? 0 : 1; } }
    }
    for (const h of this.cavalos) { if (h.st === 'morto' || h.st === 'sumiu' || h.r === a.id || h.g === a.id) continue; const px = h.x - ox, pz = h.z - oz, pr = px * dx + pz * dz; if (pr < -3 || pr > d + 3) continue; const f = frente(h.yaw); for (const [k, y, r] of [[.5, 1.25, .42], [0, 1.25, .45], [-.5, 1.25, .44], [1.05, 1.85, .26], [.4, .5, .22], [-.55, .5, .22]]) { const t = esf(h.x + f[0] * k, h.y + y, h.z + f[2] * k, r); if (t > 0 && t < d) { d = t; alvo = null; cavalo = h; cabeca = false; } } }
    if (this.vend) { const t = this.vend.raio(ox, oy, oz, dx, dy, dz, d); if (t < d) { d = t; alvo = cavalo = null; cabeca = false; } }
    return { d, alvo, cabeca, cavalo, parte, fim: [ox + dx * d, oy + dy * d, oz + dz * d], pegou: d < max - .01 };
  }
  boca(a) { const w = WEAPONS[a.arma]; if (a.rig?.group.visible && a.rig.held.visible) { a.rig.group.updateMatrixWorld(true); const m = muzzle[w.type]; return V.set(...m).applyMatrix4(a.rig.held.matrixWorld); } const f = frente(a.yaw, a.pitch); return V.set(a.x + f[0] * .7, this.olho(a) - .12, a.z + f[2] * .7); }
  // cada tiro vira bala no ar: quem atirou decide o acerto quando ela chega, e os outros veem a mesma bala no mesmo caminho
  atirar(a, ox, oy, oz, dx, dy, dz, boca) {
    const w = WEAPONS[a.arma], f = sobe([dx, dy, dz], alca(w.type)), q3 = v => Math.round(v * 1000) / 1000, q4 = v => Math.round(v * 1e5) / 1e5, d = { i: a.id, n: this.nb = ((this.nb || 0) + 1) % 1e5, w: a.arma, o: [ox, oy, oz].map(q3), f: w.chumbos ? this.leque(w, f).flat().map(q4) : f.map(q4) };
    this.ev_fogo(d, boca, true); this.conta('fogo', d); if (this.host) { this.bots.ouviu(a); this.assustar(a); }
  }
  conta(k, d) { if (this.rede) this.host ? this.rede.paraTodos({ k, d }) : this.rede.paraHost({ k, d }); }
  leque(w, [dx, dy, dz]) { const h = Math.hypot(dx, dz) || 1, rx = -dz / h, rz = dx / h, ux = -dx * dy / h, uy = h, uz = -dz * dy / h, L = []; for (let i = 0; i < w.chumbos; i++) { const g = i ? w.cone * (i % 2 ? .45 : 1) * (.8 + Math.random() * .4) : 0, an = i * 2.4 + Math.random() * .5, c = Math.cos(an) * g, s = Math.sin(an) * g, X = dx + rx * c + ux * s, Y = dy + uy * s, Z = dz + rz * c + uz * s, l = Math.hypot(X, Y, Z); L.push([X / l, Y / l, Z / l]); } return L; }
  acertou(a, w, arma, q, dist) {
    let v = w.dmg * (1 + this.buff(a, 'dmg')) * (1 - .45 * clamp((dist - w.fall) / (w.range - w.fall), 0, 1)); if (q.cabeca) v *= w.head; { const c = Math.random() < this.critico(a); if (c) v *= 1.5; if (c || q.cabeca) v *= 1 + this.buff(a, 'critd'); } if (a.bot) v *= this.dif.dano; if (q.cabeca) { if (w.matador) v = Math.max(v, 150); else if (w.tetoCabeca) v = Math.min(v, w.tetoCabeca); } v = Math.round(v); this.pedir('hit', q.alvo ? { i: a.id, a: q.alvo.id, v, c: q.cabeca ? 1 : 0, w: arma, p: q.parte } : { i: a.id, h: q.cavalo.id, v, w: arma });
  }
  // escopeta: junta os chumbos que chegam no mesmo instante e soma o dano por alvo
  junta(g) {
    const { a, w, arma } = g; g.ate = 0; if (g.m.length) this.conta('bate', { i: a.id, n: g.n, m: g.m.splice(0) });
    for (const [t, o] of g.T) { const v = Math.max(1, Math.round(o.v * (Math.random() < this.critico(a) ? 1.5 * (1 + this.buff(a, 'critd')) : 1) * (a.bot ? this.dif.dano : 1))); this.pedir('hit', o.q.alvo ? { i: a.id, a: t.id, v, c: o.c >= 4 ? 1 : 0, w: arma } : { i: a.id, h: t.id, v, w: arma }); } g.T.clear();
  }
  // crítico: arma rara + pássaros abatidos, vale em qualquer acerto (x1,5)
  critico(a) { const b = this.buff(a, 'crit'); return Math.min(Math.max(.25, b), a.aves * .01 + b); } // no máximo 25%
  ave(a, q, ox, oy, oz, dx, dy, dz) { if (a !== this.eu) return; const b = this.aves.acerta(ox, oy, oz, dx, dy, dz, q.d); if (!b) return; q.fim = b.fim; q.d = b.d; q.alvo = q.cavalo = null; q.pegou = true; q.ave = b.ch; }
  ped_ave(d) { if (this.aves.viva(d.n) && this.vivo(this.atores[d.i])) this.avisar('ave', { a: d.i, n: d.n, t: this.t }); }
  ev_ave(d) { const a = this.atores[d.a], o = this.aves.caiu(d.n, d.t); a.aves = Math.min(5, a.aves + 1); this.fx.puff(o.x, o.y, o.z, 9, [.42, .32, .25], 1.6, .07, .9, .9); this.audio.tocar('carne', { x: o.x, y: o.y, z: o.z }); this.audio.tocar('amb_gaviao', { x: o.x, y: o.y, z: o.z, vol: .8 }); }
  tipo(q) { return q.alvo || q.cavalo || q.ave ? 'carne' : !q.pegou ? '' : q.fim[1] > this.W.height(q.fim[0], q.fim[2]) + .12 || q.fim[2] > 3000 ? 'madeira' : 'areia'; }
  ev_fogo(d, boca, dona = false) {
    const a = this.atores[d.i]; if (!a) return; const w = WEAPONS[d.w || a.arma], b0 = boca || this.boca(a), b = { x: b0.x, y: b0.y, z: b0.z }, o = { x: d.o[0], y: d.o[1], z: d.o[2] }, f0 = d.f, eu = a === this.camA, cd = Math.hypot(b.x - this.cam.x, b.z - this.cam.z); a.kick = 1; a.spin = w.type === 'rev' ? 0 : 1; a.tiroT = 1.6; if (a.rig) a.rig.flinch = Math.max(a.rig.flinch, 0);
    if (cd < 700) this.fx.muzzle(b.x, b.y, b.z, f0[0], f0[1], f0[2], w.long ? 1.15 : .9, eu ? Math.min(.42, Math.max(.16, w.rate * (1 - this.buff(a, 'rate')) * .55)) : 0); this.audio.tocar(SOM[w.type], eu ? {} : b); if (a.raio && cd < 400) { this.raios.tiro(b, f0, this.W.ray(b.x, b.y, b.z, f0[0], f0[1], f0[2], 160), this.fx); this.audio.tocar('tiro_eletrico', eu ? {} : b); }
    const n = f0.length / 3, g = dona && w.chumbos ? { a, w, arma: d.w, n: d.n, m: [], T: new Map(), resta: n, ate: 0 } : null, vd = this.W.vidros; if (g) this.grupos.push(g); if (Math.hypot(b.x - o.x, b.y - o.y, b.z - o.z) > 3) { o.x = b.x; o.y = b.y; o.z = b.z; }
    for (let i = 0; i < n; i++) {
      const f = [f0[i * 3], f0[i * 3 + 1], f0[i * 3 + 2]], q3 = v => Math.round(v * 100) / 100, id = d.i + ':' + d.n + ':' + i, bala = this.balas.nova({ o, f, k: w.type, boca: b, max: w.range * (w.chumbos ? 1 : 1.25), leve: w.chumbos ? .6 : 1,
        colide: (p, D, l) => { let q; if (dona) { q = this.raio(a, p.x, p.y, p.z, D[0], D[1], D[2], l); this.ave(a, q, p.x, p.y, p.z, D[0], D[1], D[2]); if (!q.pegou) q = null; } else { const r = this.W.ray(p.x, p.y, p.z, D[0], D[1], D[2], l); q = r < l - .01 ? { d: r } : null; } const m = q ? q.d : l; if (vd) vd.tiro(p.x, p.y, p.z, p.x + D[0] * m, p.y + D[1] * m, p.z + D[2] * m, this.W, this.cam, this.audio); return q; },
        fim: (q, b) => {
          if (!dona) return void (q || this.voando.delete(id)); if (g) g.resta--; if (!q) return; if (q.ave) this.pedir('ave', { i: a.id, n: q.ave }); const r = [...q.fim.map(q3), this.tipo(q), i]; this.ev_bate({ i: a.id, n: d.n, m: [r] }); if (!g) { this.conta('bate', { i: a.id, n: d.n, m: [r] }); if (q.alvo || q.cavalo) this.acertou(a, w, d.w, q, b.d); return; }
          g.m.push(r); g.ate ||= this.t + .03; const t = q.alvo || q.cavalo; if (!t) return; const o = g.T.get(t) || { q, v: 0, c: 0 }; o.v += w.dmg * (1 + this.buff(a, 'dmg')) * (1 - w.perde * clamp((b.d - w.fall) / 22, 0, 1)) * (q.cabeca ? w.head : 1); o.c += q.cabeca ? 1 : 0; g.T.set(t, o);
        } }); bala.minha = eu; if (!dona) this.voando.set(id, bala);
    }
  }
  // a bala chegou: marca, lasca e som no lugar certo
  ev_bate(d) { let som = ''; for (const [x, y, z, k, i] of d.m) { const id = d.i + ':' + d.n + ':' + i, b = this.voando.get(id); if (b) { this.balas.tira(b); this.voando.delete(id); } if (!k || Math.hypot(x - this.cam.x, z - this.cam.z) > 260) continue; this.fx.impact(x, y, z, k, b?.v); if (this.atores[d.i]?.raio) this.raios.bate(x, y, z); if (som !== k) { som = k; this.audio.tocar(k === 'carne' ? 'carne' : k === 'madeira' ? 'madeira' : 'ricochete', { x, y, z }); } } }
  tiros(dt) { this.balas.update(dt, this.cam, (x, y, z, e) => { if (!(e > 4)) this.ouv.zuniu?.(); this.audio.tocar('zunido', { x, y, z, vol: clamp(1.25 - e * .35, .3, 1) }); }); for (const g of this.grupos) if (g.ate && this.t > g.ate || !g.resta && (g.m.length || g.T.size)) this.junta(g); if (this.grupos.length) this.grupos = this.grupos.filter(g => g.resta || g.m.length || g.T.size); }
  // ---------- dano (anfitrião) ----------
  ped_hit(d) { const by = this.atores[d.i]; if (d.v > 400) return; if (d.h !== undefined) return this.ferirCavalo(this.cavalos[d.h], d.v, by); this.ferir(this.atores[d.a], d.v, by, d.c, d.w, d.p); }
  ferir(a, v, by, cab, w, parte) {
    if (!a || !this.vivo(a) || this.fim || this.t < 0) return; v = Math.max(1, Math.round(v * (1 - this.buff(a, w === 'chuva' ? 'tox' : 'def')))); a.hp -= v; if (by && by !== a) (a.feriu ||= new Set()).add(by.id); if (by && by !== a) by.dano += Math.min(v, v + a.hp); if (a.bot && by && w !== 'choque') this.bots.apanhou(a, by); if (by?.raio && by !== a && WEAPONS[w] && a.hp > 0) { /* tiro elétrico: 1 de dano a cada 2 s por 20 s. Outro tiro só recomeça a contagem, nunca soma */ const novo = !(a.cho?.ate > this.t); a.cho = { ate: this.t + CHOQUE, by: by.id, n: novo ? 0 : a.cho.n }; this.avisar('choque', { a: a.id, t: this.t }); } const mata = a.hp <= 0;
    this.avisar('dano', { a: a.id, v, b: by?.id ?? null, c: cab ? 1 : 0, w, h: Math.max(0, a.hp), m: mata ? 1 : 0 }); if (!mata) return;
    if (a.st === 'vivo') { a.por = by?.id ?? null; const pe = a.lev < 2 && this.espera(a) < 22 && this.aliados(a).some(b => b.st === 'vivo'); if (pe) { a.hp = 100; if (by && by !== a) this.abateu(by); a.cont = 1; return this.avisar('cai', { a: a.id, b: by?.id ?? null, w, z: parte ?? (w === 'queda' || w === 'dinamite' ? 1 : 0) }); } }
    this.matar(a, by, w);
  }
  matar(a, by, w) {
    if (!this.vivo(a)) return; const k = a.st === 'caido' && a.por != null ? this.atores[a.por] : by; if (k && k !== a && !a.cont) this.abateu(k); a.cont = 0; const it = this.sobras(a), dl = this.podeDuelo(a); if (a.cav !== null) this.ped_desce({ i: a.id });
    this.avisar('morre', { a: a.id, b: (by ?? k)?.id ?? null, w, d: dl ? 1 : 0, ab: k ? [k.id, k.abates] : null, as: [...a.feriu || []].filter(i => i !== k?.id && this.atores[i].time !== a.time) }); a.feriu = null; for (const i of it) this.ped_solta({ it: i, x: a.x + (Math.random() - .5) * 1.4, z: a.z + (Math.random() - .5) * 1.4, y: a.y });
    if (dl && a.peer && this.cfg.tipo === 'contra') this.parear(a); if (dl && a.bot) a.volta = this.t + 18 + Math.random() * 16; for (const b of this.aliados(a)) if (b.st === 'caido' && !this.aliados(b).some(c => c.st === 'vivo')) this.matar(b, b.por != null ? this.atores[b.por] : null, w); this.conferir();
  }
  sobras(a) { const o = []; if (a.arma !== 'revolver' && a.bot) o.push({ t: 'arma', id: a.arma, s: a.ws ?? undefined }, { t: 'mun', id: WEAPONS[a.arma].ammo, n: AMMO[WEAPONS[a.arma].ammo].n }); if (a.bot) { o.push(Math.random() < .5 ? { t: 'bandagem', n: 1 } : { t: 'mun', id: 'rev', n: 30 }); } return o; }
  podeDuelo(a) { if (a.usou || this.explorar || !this.z || (this.cfg.bots === 'amigos' ? this.vivos <= 2 : this.vivos < 10) || new Set(this.atores.filter(b => b !== a && b.time !== a.time && this.vivo(b)).map(b => b.time)).size < 2) return false; a.usou = 1; return a.bot ? Math.random() < .3 : true; }
  // contra amigos: quem morre pouco depois de um amigo que ainda não sacou duela com ele, e não com o pistoleiro
  parear(a) { const c = this.atores.find(b => b !== a && b.peer && b.st === 'duelo' && b.par == null && this.t - b.saiuT < 9.5); if (!c) return; for (const [q, o] of [[a, c], [c, a]]) { q.par = o.id; q.dhp = 100; q.dt = 0; q.ganhou = undefined; } this.avisar('par', { a: c.id, b: a.id }); }
  ped_dtiro(d) { const a = this.atores[d.i], b = this.atores[a.par]; if (!b || a.st !== 'duelo' || a.ganhou !== undefined) return; const v = d.h ? d.h > 1 ? 100 : 34 : 0; b.dhp -= v; if (b.dhp <= 0) { a.ganhou = 1; b.ganhou = 0; } this.avisar('dtiro', { i: a.id, a: b.id, f: d.f, q: d.q, v, c: d.h > 1 ? 1 : 0, p: b.dhp }); }
  decidir(a) { const b = this.atores[a.par]; if (!b || a.ganhou !== undefined) return; a.ganhou = 1; b.ganhou = 0; this.avisar('dtiro', { i: a.id, a: b.id, f: null, v: 0, c: 0, p: 0 }); }
  // posição de quem está no duelo entre amigos: passa pelo anfitrião e chega só ao adversário
  duelistas(m, de) { if (!this.host) { if (de === this.rede.id) this.rede.paraHost(m, true); else this.ouv.dx?.(m.d); return; } const a = this.atores.find(q => q.peer === de), b = this.atores[a?.par]; if (!b) return; if (b === this.eu) this.ouv.dx?.(m.d); else if (b.peer) this.rede.para(b.peer, m, true); }
  ped_duelo(d) { const a = this.atores[d.i]; if (a.st !== 'duelo') return; if (a.par != null) { d.ok = a.ganhou === 1; const b = this.atores[a.par]; if (a.ganhou === undefined) this.decidir(b); a.par = null; } if (d.ok && !this.fim) { const A = this.aliados(a), m = A.find(b => b.st === 'vivo' && !b.bot) || A.find(b => b.st === 'vivo') || A.find(b => b.st === 'caido'), p = this.lugar(m || null); this.avisar('volta', { a: a.id, x: p.x, z: p.z, p: m?.id }); } else { this.avisar('eliminado', { a: a.id }); this.conferir(); } }
  lugar(perto) { const z = this.z, t = Math.min(HALF * .75, z.nr * .8 || 20); for (let k = 0; k < 200; k++) { const an = Math.random() * TAU, d = perto ? 4 + Math.random() * (6 + k * .1) : Math.sqrt(Math.random()) * t, x = (perto ? perto.x : z.nx) + Math.cos(an) * d, q = (perto ? perto.z : z.nz) + Math.sin(an) * d; if (Math.abs(x) > HALF - 80 || Math.abs(q) > HALF - 80 || this.W.blocked(x, q) || this.W.waterAt(x, q) > -1e8) continue; if (perto || this.W.clear(x, q, 0) || k > 120) if (perto || !this.atores.some(b => this.vivo(b) && Math.hypot(b.x - x, b.z - q) < (k < 80 ? 90 : 20))) return { x, z: q }; } return perto || { x: z.nx, z: z.nz }; }
  conferir() {
    if (this.fim || this.t < 1) return; const em = new Set(); for (const a of this.atores) if (this.vivo(a) || a.st === 'duelo') em.add(a.time);
    for (let i = 0; i < this.nTimes; i++) if (!em.has(i) && !this.col?.[i]) { (this.col ||= {})[i] = em.size + 1; this.avisar('time', { i, p: em.size + 1 }); }
    if (!this.explorar && em.size <= 1) { const v = em.size ? [...em][0] : this.ultimo; const hum = this.ultimaPessoa(v); this.fim = { time: v, hum }; this.avisar('fim', { time: v, hum, t: this.t }); } else this.ultimo = [...em][0];
  }
  // quem vence usando um bot não fica com a vitória: ela vai para a última pessoa que ficou viva com o próprio personagem
  ultimaPessoa(time) { const T = this.atores.filter(a => a.time === time); if (T.some(a => a.gente) || !T.some(a => a.dono && this.vivo(a))) return null; const u = this.atores.filter(a => a.gente).sort((a, b) => b.saiuT - a.saiuT)[0]; return u && !u.bot ? u.id : null; }
  // ---------- fatos ----------
  ev_choque(d) { this.atores[d.a].choque = d.t + CHOQUE; }
  // choque em quem está levando, a cada segundo (anfitrião)
  choques() { for (const a of this.atores) { const c = a.cho; if (!c) continue; if (a.st !== 'vivo' || this.t > c.ate + .5) { a.cho = null; continue; } if (++c.n % 2 === 0) this.ferir(a, 1, this.atores[c.by], 0, 'choque'); } }
  ev_dano(d) { const a = this.atores[d.a]; if (d.w === 'faca') this.audio.tocar('carne', this.pos(a)); a.hp = d.h; if (a.rig) a.rig.flinch = 1; a.apanhou = this.t; }
  ev_cai(d) { const a = this.atores[d.a]; a.mon = null; a.st = 'caido'; a.dor = d.z || 0; a.hp = 100; a.act = null; if (a.cav !== null) this.soltarDoCavalo(a); this.audio.tocar('cair', this.pos(a)); this.feed(d); }
  ev_morre(d) { const a = this.atores[d.a]; a.mortes = (a.mortes || 0) + 1; for (const i of d.as || []) this.atores[i].assist = (this.atores[i].assist || 0) + 1; a.st = d.d ? 'duelo' : 'morto'; a.saiuT = this.t; a.hp = 0; a.act = null; a.mt = 0; a.corpo = { x: a.x, y: a.y, z: a.z, t: 0 }; if (d.ab && !this.host) this.atores[d.ab[0]].abates = d.ab[1]; this.audio.tocar('morte', this.pos(a)); this.feed(d); }
  ev_eliminado(d) { const a = this.atores[d.a]; a.et = null; a.st = 'morto'; a.saiuT = this.t; }
  ev_volta(d) { const a = this.atores[d.a]; Object.assign(a, { st: 'vivo', hp: 100, x: d.x, z: d.z, y: this.W.height(d.x, d.z), vx: 0, vy: 0, vz: 0, arma: 'revolver', jaqueta: '', act: null, corpo: null, cav: null, alvo: null, choque: 0, cho: null }); a.rig?.look(a.hat, '', a.gear); if (this.camA && a !== this.eu) this.ouv.feed?.('', `${a.nome} voltou do duelo`, '', a.time === this.eu.time); }
  ev_levanta(d) { const a = this.atores[d.a]; a.st = 'vivo'; a.hp = 30; a.act = null; a.lev++; a.levT = this.t; }
  ev_cura(d) { const a = this.atores[d.a]; a.hp = d.h; }
  ev_some(d) { this.loot.delete(d.id); }
  ev_nasce(d) { this.loot.set(d.id, d); this.lid = Math.max(this.lid, d.id + 1); }
  ev_look(d) { const a = this.atores[d.a]; const { pod, ...o } = d.o; Object.assign(a, o); if (pod) Object.assign(a.pod, pod); a.rig?.look(a.hat, a.jaqueta, a.gear); }
  ev_fim(d) { this.fim = d; }
  // todos os jogadores com a colocação: a equipe inteira divide o mesmo lugar. Quem ainda está vivo fica sem número até o fim
  classifica(eu) { const V = b => this.vivo(b) || b.st === 'duelo', F = this.fim; return this.atores.map(b => { const v = V(b), p = F && F.time === b.time ? 1 : this.col?.[b.time] ?? null; return { nome: b.nome, v, p, abates: b.abates, assist: b.assist || 0, mortes: b.mortes || 0, eu: b === eu, g: !!eu && b.time === eu.time && this.nTimes < this.atores.length, t: b.saiuT, st: b.et ? 'sumiu' : b.st }; }).sort((a, b) => (a.p ?? 0) - (b.p ?? 0) || b.v - a.v || b.t - a.t); }
  ev_time(d) { (this.col ||= {})[d.i] = d.p; }
  feed(d) { this.ouv.feed?.(d.b != null ? this.atores[d.b].nome : '', this.atores[d.a].nome, d.w === 'chuva' ? '' : d.w === 'choque' ? 'raio' : WEAPONS[d.w]?.type === 'rev' ? 'revolver' : WEAPONS[d.w]?.type || d.w, [d.a, d.b].includes(this.eu.id)); }
  pos(a) { return a === this.camA ? {} : { x: a.x, y: a.y + 1, z: a.z }; }
  // ---------- pedidos ----------
  ped_pega(d) { const l = this.loot.get(d.id), a = this.atores[d.i]; if (!l || !a) return; this.avisar('some', { id: d.id }); if (a.bot) this.bots.ganhou(a, l.it); else this.avisar('da', { a: a.id, it: l.it }); }
  ped_solta(d) { this.avisar('nasce', { id: this.lid++, it: d.it, x: d.x, y: (d.y ?? this.W.height(d.x, d.z)) + .02, z: d.z, ry: Math.random() * TAU }); }
  ped_cura(d) { const a = this.atores[d.i]; if (a.st === 'vivo') this.avisar('cura', { a: a.id, h: Math.min(100, Math.round(a.hp + (d.b ? 50 * (1 + this.buff(a, 'heal')) : 30)) /* bandagem: sempre 30, como o Trinity ensina; o kit só a deixa mais rápida */) }); }
  ped_reviveu(d) { const b = this.atores[d.a], a = this.atores[d.i]; if (b.st === 'caido' && a.st === 'vivo' && !this.espera(b) && Math.hypot(a.x - b.x, a.z - b.z) < 4) this.avisar('levanta', { a: b.id }); }
  ped_look(d) { this.avisar('look', { a: d.i, o: d.o }); }
  // quem morreu de vez assume um bot vivo; o anfitrião confirma, para dois não pegarem o mesmo
  ped_assume(d) { const a = this.atores[d.i], b = this.atores[d.b]; if (!this.cfg.ctrl || this.fim || a.st !== 'morto' || a.bot || !b?.bot || b.st !== 'vivo') return; this.avisar('assume', { a: a.id, b: b.id, w: b.arma, s: b.ws, n: b.b?.band || 0 }); }
  ev_assume(d) { const a = this.atores[d.a], b = this.atores[d.b]; if (this.bots) this.bots.L = this.bots.L.filter(q => q !== b); b.dono = a.dono || a.nome; b.bot = false; b.peer = a.peer; b.nome = `${b.nome} (${b.dono})`; b.usou = 1; b.act = null; b.alvo = null; b.arma = d.w; b.ws = d.s; a.bot = true; a.peer = null; if (a === this.eu) this.eu = b; }
  ped_olha(d) { this.atores[d.i].olha = d.a; }
  ped_ping(d) { this.avisar('ping', d); }
  ev_ping(d) { this.atores[d.i].ping = d.p; }
  // facada: curta, na direção do olhar, com um pouco de folga para os lados. Vale em gente e em cavalo
  facada(a, o, f) {
    const al = a.cav !== null ? 3.1 : 2.35, lx = Math.cos(a.yaw), lz = -Math.sin(a.yaw); let m = null; for (const [u, v] of [[0, 0], [.16, 0], [-.16, 0], [0, -.2], [0, .14], [.3, -.1], [-.3, -.1]]) { const d = [f[0] + lx * u, f[1] + v, f[2] + lz * u], l = Math.hypot(...d), q = this.raio(a, o.x, o.y, o.z, d[0] / l, d[1] / l, d[2] / l, al); if (q.alvo || q.cavalo) { m = q; break; } if (!m && q.pegou) m = q; }
    if (!m) return null; if (m.alvo) this.pedir('hit', { i: a.id, a: m.alvo.id, v: FACADA, c: 0, w: 'faca', p: m.parte }); else if (m.cavalo) this.pedir('hit', { i: a.id, h: m.cavalo.id, v: FACADA, w: 'faca' }); return m;
  }
  // escovado, o cavalo corre um pouco mais (uma vez só, não soma) e fica 2 minutos sem cansar
  ped_escovou(d) { const h = this.cavalos[d.h]; if (h && !['morto', 'sumiu'].includes(h.st)) this.avisar('escovou', d); }
  ev_escovou(d) { const h = this.cavalos[d.h]; h.pelo = Math.max(h.pelo || 0, d.v); h.descansa = this.t + 120; this.relincha(h, .5, 1.05); }
  // bandagem num amigo
  ped_curaam(d) { const a = this.atores[d.i], b = this.atores[d.a]; if (b && a.st === 'vivo' && b.st === 'vivo' && a.time === b.time && b.hp < 100 && Math.hypot(a.x - b.x, a.z - b.z) < 5) this.avisar('cura', { a: b.id, h: Math.min(100, Math.round(b.hp + 30)), de: a.id }); }
  // alguém está comprando: a carroça espera
  ped_vpara(d) { this.avisar('vpara', { v: d.v, s: this.vend.V[d.v]?.s, d: this.vend.V[d.v]?.d }); }
  ev_vpara(d) { const v = this.vend?.V[d.v]; if (!v) return; v.para = this.t + 2; if (!this.host && d.s !== undefined) { v.s += (d.s - v.s) * .5; v.d = d.d; } }
  // segredo: água do cantil para o vendedor, uma vez para cada vendedor
  ped_vagua(d) { const v = this.vend?.V[d.v], a = this.atores[d.i]; if (!v || v.fora || v.vai || v.deu || v.agua || !a || Math.hypot(a.x - v.x, a.z - v.z) > 8) return; const c = Math.cos(v.yaw), s = Math.sin(v.yaw); this.avisar('vagua', { v: d.v, i: d.i, l: (a.x - v.x) * c - (a.z - v.z) * s < 0 ? -1 : 1, n: 1 + Math.floor(Math.random() * 1e9) }); }
  ev_vagua(d) { const v = this.vend?.V[d.v]; if (!v) return; v.deu = true; v.agua = { t0: this.t, i: d.i, l: d.l, n: d.n }; v.para = this.t + 14.5; if (v.sai) v.sai = Math.max(v.sai, this.t + 16); }
  // estoque: quem decide é o anfitrião, então dois jogadores nunca levam o mesmo item
  ped_vcompra(d) { const v = this.vend?.V[d.v], a = this.atores[d.i]; if (!v || !a) return; if (v.fora || v.vend?.has(d.k)) return this.avisar('vnega', d); this.avisar('vvende', d); }
  ev_vvende(d) { const v = this.vend?.V[d.v]; if (v) (v.vend ||= new Set()).add(d.k); }
  ped_vdevolve(d) { if (this.vend?.V[d.v]?.vend?.has(d.k)) this.avisar('vdevolve', d); }
  ev_vdevolve(d) { this.vend?.V[d.v]?.vend?.delete(d.k); }
  // fechou a loja com compra: quando todas as pessoas vivas do bando já compraram, ele some na fumaça
  ped_vcomprou(d) { const v = this.vend?.V[d.v], a = this.atores[d.i]; if (!v || v.fora || !a) return; (v.fez ||= new Set()).add(a.id); if (this.atores.every(b => b.time !== a.time || !b.gente || !this.vivo(b) || v.fez.has(b.id))) v.pend = this.t + 2.2; }
  ev_vsome(d) { const v = this.vend?.V[d.v]; if (v && !v.fora) v.vai = this.t + 1; }
  // alguém pegou o coelho: ele para, deitado na frente de quem está agachado
  ped_pegac(d) { if (this.coelhos?.viva(d.n) && !(this.coelhos.L[d.n].preso > this.t)) this.avisar('pegac', d); }
  ev_pegac(d) { const c = this.coelhos?.L[d.n], a = this.atores[d.i]; if (!c) return; const f = frente(d.y); c.preso = this.t + 4.4; c.some = this.t + 2.7; c.x = a.x + f[0] * .50; c.z = a.z + f[2] * .50; c.y = this.W.height(c.x, c.z) + .07; c.yaw = d.y + 1.45; c.inc = 0; c.meu = a === this.eu; }
  ped_coelho(d) { const a = this.atores[d.i]; if (this.vivo(a) && this.coelhos?.viva(d.n)) this.avisar('coelho', { a: d.i, n: d.n }); }
  ev_coelho(d) { const c = this.coelhos?.L[d.n]; if (!c) return; this.coelhos.mortos.add(d.n); this.fx.dust(c.x, c.y, c.z, .8); }
  ped_lamp(d) { const a = this.atores[d.i]; if (a && this.vivo(a)) this.avisar('lamp', d); }
  ev_lamp(d) { const a = this.atores[d.i]; a.lamp = !!d.v; if (d.h != null) this.cavalos[d.h].lamp = !!d.v; this.audio.tocar('clique', { ...this.pos(a), tom: d.v ? 1.1 : .85 }); }
  ped_din(d) { this.avisar('din', d); }
  ev_din(d) { const m = new THREE.Mesh(itemGeo('dinamite'), CHARMAT); m.castShadow = true; this.S.add(m); const s = this.audio.tocar('pavio', { x: d.o[0], y: d.o[1], z: d.o[2] }); this.din.push({ ...d, x: d.o[0], y: d.o[1], z: d.o[2], v: [...d.v], t: 2.6, m, s }); }
  dinamites(dt) {
    for (const d of this.din) { d.t -= dt; d.v[1] -= 13 * dt; const L = Math.hypot(...d.v), q = L * dt; if (L > .3) { const h = this.W.ray(d.x, d.y, d.z, d.v[0] / L, d.v[1] / L, d.v[2] / L, q + .08, false); if (h < q + .08) { d.v[0] *= -.25; d.v[2] *= -.25; d.v[1] *= -.2; } else { const X = d.x, Y = d.y, Z = d.z; d.x += d.v[0] * dt; d.y += d.v[1] * dt; d.z += d.v[2] * dt; if (this.W.vidros) for (const c of this.W.vidros.corta(X, Y, Z, d.x, d.y, d.z)) this.W.vidros.quebra(c.q, c.u, c.v, d.v.map(v => v * .4), this.W, this.cam, this.audio); } } const g = this.W.height(d.x, d.z) + .05; if (d.y < g) { d.y = g; d.v[1] = Math.abs(d.v[1]) * .3; d.v[0] *= .6; d.v[2] *= .6; } d.m.position.set(d.x, d.y, d.z); d.m.rotation.x += L * dt; d.s?.mover(d.x, d.y, d.z); if (Math.random() < dt * 40) this.fx.put(d.x, d.y + .14, d.z, { vy: 1, s: .03, g: .1, c: [3, 1.8, .5], a: .9, l: .15, fl: 1 });
      if (d.t <= 0) { this.S.remove(d.m); d.s?.parar(); this.fx.explosion(d.x, d.y, d.z); this.audio.tocar('explosao', { x: d.x, y: d.y, z: d.z }); this.W.vidros?.explode(d.x, d.y + .4, d.z, 20, this.W, this.cam, this.audio); this.ouv.tremor?.(d); if (this.host) this.explodir(d); } }
    if (this.din.length) this.din = this.din.filter(d => d.t > 0);
  }
  explodir(d) { const by = this.atores[d.i], f = (x, y, z) => { const q = Math.hypot(x - d.x, y - d.y, z - d.z); if (q > RAIO_DIN) return 0; return this.W.los({ x: d.x, z: d.z }, d.y + .5, { x, z }, y) ? 145 * (1 - (q / RAIO_DIN) ** 1.15) : 0; }; for (const a of this.atores) if (this.vivo(a) && (a.time !== by.time || a === by)) { const v = f(a.x, this.base(a) + 1, a.z); if (v > 1) this.ferir(a, v, by, 0, 'dinamite'); } for (const h of this.cavalos) if (h.st !== 'morto' && h.st !== 'sumiu') { const v = f(h.x, h.y + 1.2, h.z); if (v > 1) this.ferirCavalo(h, v, by); } this.bots.ouviu(by, d); this.assustar({ ...by, x: d.x, z: d.z }); }
  // ---------- nave (js/nave.js): enquanto está nela a pessoa fica em 'duelo', fora do alcance de todos, com a.et dizendo em que parte está ----------
  ev_nave(d) { this.nave?.chama(d); }
  ev_abduz(d) { this.nave?.abduz(d); }
  ped_etfim(d) { this.nave?.fim(d); }
  ev_etvolta(d) { this.nave?.volta(d); }
  // ---------- cavalos ----------
  ped_monta(d) { const a = this.atores[d.i], h = this.cavalos[d.h]; if (!h || a.st !== 'vivo' || a.cav !== null || ['morto', 'sumiu'].includes(h.st)) return; if (h.r === null) this.avisar('monta', { i: a.id, h: h.id, g: 0 }); else if (h.g === null && this.atores[h.r].time === a.time) this.avisar('monta', { i: a.id, h: h.id, g: 1 }); }
  ev_monta(d) { const a = this.atores[d.i], h = this.cavalos[d.h]; if (!d.g) { a.ultCav = h.id; if (h.fantasma) { this.herda(h); h.ultR = a.id; h.senhor ??= a.id; } } a.mon = d.g ? null : new Monta(true, h, a); if (a.act && a.act.k !== 'mapa') a.act = null; if (d.g) h.g = a.id; else { h.r = a.id; h.st = 'montado'; if (h.dono === null || a.id === h.dono) { for (const o of this.cavalos) if (o.dono === a.id && o !== h) o.dono = null; h.dono = a.id; h.sel = false; } } a.cav = h.id; if (h.fantasma) { a.lamp = false; a.raio = true; /* quem já montou no Cavalo Fantasma atira com eletricidade */ } a.gar = d.g; a.vx = a.vz = a.vy = 0; if (!d.g) a.yaw = this.local(a) && !a.bot ? a.yaw : h.yaw; this.audio.tocar('sela', this.pos(a)); }
  // o Cavalo Fantasma é o único que pode ser levantado depois de morto, e volta com a vida cheia
  ped_revcav(d) { const a = this.atores[d.i], h = this.cavalos[d.h]; if (h?.fantasma && h.st === 'morto' && a.st === 'vivo' && !this.semCav && Math.hypot(a.x - h.x, a.z - h.z) < 5) this.avisar('revcav', { h: h.id, i: a.id }); }
  ev_revcav(d) { const h = this.cavalos[d.h]; Object.assign(h, { st: 'livre', hp: h.max, mt: 0, vel: 0, t: 0, y: this.W.height(h.x, h.z), alvo2: null, rota: null, calc: null, r: null, g: null, ar: false }); this.raios.bate(h.x, h.y + 1, h.z); this.relincha(h, 1.3, .8); }
  ped_desce(d) { const a = this.atores[d.i]; if (a.cav === null) return; this.avisar('desce', { i: a.id }); }
  ev_desce(d) { const a = this.atores[d.i], h = this.cavalos[a.cav], m = h && !a.gar && a.st === 'vivo' ? new Monta(false, h, a) : null; this.soltarDoCavalo(a); if (m) { m.local(); m.lado = m.sl.x > 0 ? 1 : -1; a.mon = m; this.audio.tocar('sela', { ...this.pos(a), tom: .9 }); } }
  soltarDoCavalo(a) { const h = this.cavalos[a.cav]; if (!h) return; a.cav = null; if (h.g === a.id) h.g = null; if (h.r === a.id) { h.r = null; h.ar = false; h.vy = 0; h.alvo2 = null; if (h.st === 'montado') { h.st = 'livre'; h.t = 0; } if (h.g !== null) { const b = this.atores[h.g]; h.g = null; b.cav = null; b.gar = 0; } } const f = frente(h.yaw + Math.PI / 2); a.x = h.x + f[0] * 1.1; a.z = h.z + f[2] * 1.1; this.W.collide(a, .32, 1.7); a.y = this.W.ground({ x: a.x, y: h.y + .6, z: a.z }); a.vy = 0; a.gar = 0; }
  ped_chama(d) { const a = this.atores[d.i], m = this.cavaloDe(a); if (!m || a.st !== 'vivo' || a.cav !== null) return; if (m.fantasma && m.senhor === a.id) { const r = m.r; for (const i of [m.g, m.r]) if (i !== null) this.avisar('desce', { i }); this.avisar('chamou', { i: a.id, h: m.id, r }); } const q = Math.hypot(m.x - a.x, m.z - a.z); if (q > 190) { const an = Math.random() * TAU; for (let k = 0; k < 12; k++) { const x = a.x + Math.cos(an + k) * 120, z = a.z + Math.sin(an + k) * 120; if (Math.abs(x) < HALF - 40 && Math.abs(z) < HALF - 40 && !this.W.blocked(x, z)) { m.x = x; m.z = z; m.y = this.W.height(x, z); break; } } } if (coberto(this.W, m.x, m.z, .8)) { const p = livreProximo(this.W, m.x, m.z); if (p) { m.x = p.x; m.z = p.z; m.y = this.W.height(p.x, p.z); } } m.st = 'vem'; m.alvo = a.id; m.t = 0; m.tr = 0; m.rota = m.calc = null; }
  // o cavalo de um bot que está lutando ali perto aguenta os tiros e espera o dono montar de novo
  // o cavalo que atende a pessoa: o último que ela montou; se ele morreu ou está com outro, o dela
  // o Cavalo Fantasma obedece ao dono até ele morrer de vez, mesmo com outra pessoa montada. Depois disso o dono passa a ser quem montou por último
  fantasmaDe(a) { for (const h of this.cavalos) { if (!h.fantasma || h.et || ['morto', 'sumiu'].includes(h.st)) continue; this.herda(h); if (h.senhor === a.id) return h; } return null; }
  herda(h) { if (this.atores[h.senhor]?.st === 'morto') h.senhor = h.ultR != null && this.atores[h.ultR].st !== 'morto' ? h.ultR : null; }
  ev_chamou(d) { const h = this.cavalos[d.h]; for (const o of this.atores) if (o.id !== d.i && o.ultCav === h.id) o.ultCav = null; for (const o of this.cavalos) if (o.dono === d.i && o !== h) o.dono = null; h.dono = d.i; this.atores[d.i].ultCav = h.id; }
  cavaloDe(a) { const f = this.fantasmaDe(a); if (f) return f; const ok = h => h && !['morto', 'sumiu'].includes(h.st) && h.r === null, u = this.cavalos[a.ultCav]; return a.ultCav != null && ok(u) ? u : this.cavalos.find(h => h.dono === a.id && ok(h)) || null; }
  // acabou de chegar porque o dono chamou: fica do lado dele
  chamado(h) { const o = h.alvo != null && h.t < 20 && this.atores[h.alvo]; return !!o && this.vivo(o) && Math.hypot(o.x - h.x, o.z - h.z) < 14; }
  firme(h) { const o = h.dono !== null && this.atores[h.dono]; return o && o.bot && o.st === 'vivo' && o.b?.alvo && Math.hypot(o.x - h.x, o.z - h.z) < 45; }
  assustar(a) { for (const h of this.cavalos) if (h.r === null && !this.firme(h) && h.st === 'livre' && !this.chamado(h)) /* quem foi chamado vem de qualquer jeito, com tiro ou sem */ { const d = Math.hypot(h.x - a.x, h.z - a.z); if (d < 48) { const an = Math.atan2(h.z - a.z, h.x - a.x) + (Math.random() - .5) * 1.2, L = 120 + Math.random() * 60; h.st = 'fuga'; h.fx = clamp(h.x + Math.cos(an) * L, 80 - HALF, HALF - 80); h.fz = clamp(h.z + Math.sin(an) * L, 80 - HALF, HALF - 80); h.t = 0; if (Math.random() < .5) this.relincha(h); } } }
  ferirCavalo(h, v, by) { if (!h || h.et || h.st === 'morto' || h.st === 'sumiu') return; h.hp -= v; this.avisar('cavdano', { h: h.id, v, b: by?.id ?? null, p: Math.max(0, h.hp) }); if (h.hp <= 0) this.avisar('cavmorre', { h: h.id }); else if (h.r === null && by) this.assustar(by); }
  // feno para o cavalo: quem está a pé, do lado dele
  ped_alimenta(d) { const a = this.atores[d.i], h = this.cavalos[d.h]; if (!h || a.st !== 'vivo' || ['morto', 'sumiu'].includes(h.st) || h.hp >= h.max || Math.hypot(h.x - a.x, h.z - a.z) > 6) return; this.avisar('cavcura', { h: h.id, a: a.id, p: Math.min(h.max, Math.round(h.hp + 50)) }); }
  ev_cavcura(d) { const h = this.cavalos[d.h]; h.hp = d.p; h.t = 0; this.relincha(h, .5, 1.05); this.audio.tocar('comer', { x: h.x, y: h.y + 1.6, z: h.z }); }
  ev_cavdano(d) { const h = this.cavalos[d.h]; h.hp = d.p; if (!(h.relT < 1.2)) this.relincha(h, 1, 1.12); }
  // relincho: som e boca do cavalo andam juntos (abertura medida na própria gravação)
  relincha(h, vol = 1, tom = 1) { if (!h) return; h.relK = Math.random() * 2 | 0; h.relT = 0; h.relV = tom; this.audio.tocar('relincho', { x: h.x, y: h.y + 1.7, z: h.z, vol, tom, i: h.relK }); }
  ev_cavmorre(d) { const h = this.cavalos[d.h]; h.st = 'morto'; h.mt = 0; for (const i of [h.g, h.r]) if (i !== null) { const a = this.atores[i]; this.soltarDoCavalo(a); } h.vel = 0; }
  ev_semcavalos() { for (const h of this.cavalos) { if (h.st === 'sumiu') continue; for (const i of [h.g, h.r]) if (i !== null) this.soltarDoCavalo(this.atores[i]); if (h.rig) { this.fx.puff(h.x, h.y + 1, h.z, 16, [.83, .64, .42], 2, .4, .5, 1.4); this.S.remove(h.rig.group); h.rig = null; h.fogo?.solta(); h.fogo = null; } h.st = 'sumiu'; } this.semCav = true; this.ouv.aviso?.('OS CAVALOS SUMIRAM', 'A reta final é a pé', 4); }
  andarCavalo(h, tx, tz, vel, dt) {
    const dx = tx - h.x, dz = tz - h.z, d = Math.hypot(dx, dz); let q = Math.atan2(-dx, -dz); if (h.desv > 0) { h.desv -= dt; q += h.lado * 1.25; } h.yaw = dampAng(h.yaw, q, 3.4, dt); h.vel = damp(h.vel, vel, 2.2, dt); const f = frente(h.yaw), ox = h.x, oz = h.z; h.x += f[0] * h.vel * dt; h.z += f[2] * h.vel * dt; { // cavalo chamado pula as cercas em vez de dar a volta
      const pu = h.pula = h.st === 'vem'; if (pu && !h.ar) { let c0 = null; this.W.near(h.x + f[0] * 2.1, h.z + f[2] * 2.1, .5, c => { if (c.cerca && h.x + f[0] * 2.1 > c.x0 - .5 && h.x + f[0] * 2.1 < c.x1 + .5 && h.z + f[2] * 2.1 > c.z0 - .5 && h.z + f[2] * 2.1 < c.z1 + .5) c0 = c; }); if (c0) { h.ar = true; h.vy = 6.6; h.vel = Math.max(h.vel, 6.5); } }
      if (h.ar) h.vel = Math.max(h.vel, 6.5); }
    this.W.collide(h, .75, 2.1, .5); { const d0 = coberto(this.W, ox, oz, .3, h.pula), d1 = coberto(this.W, h.x, h.z, .3, h.pula); if (d1 && !d0) { h.x = ox; h.z = oz; } h.preso = d0 ? (h.preso || 0) + dt : 0; if (h.preso > 2) { const p = livreProximo(this.W, h.x, h.z); if (p) { h.x = p.x; h.z = p.z; h.rota = null; } h.preso = 0; } } { const gy = this.W.height(h.x, h.z); if (h.ar) { h.vy -= 15 * dt; h.y += h.vy * dt; if (h.y <= gy) { h.y = gy; h.ar = false; h.vy = 0; } } else h.y = damp(h.y, gy, 14, dt); } if (h.vel > 2 && Math.hypot(h.x - ox, h.z - oz) < h.vel * dt * .35) { h.pr = (h.pr || 0) + dt; if (h.pr > .35) { h.pr = 0; h.desv = .9; h.lado = Math.random() < .5 ? -1 : 1; } } return d;
  }
  cavaloLivre(h, dt) {
    h.t += dt; const pl = () => { h.vel = damp(h.vel, 0, 3, dt); if (h.vel > .1) { const f = frente(h.yaw); h.x += f[0] * h.vel * dt; h.z += f[2] * h.vel * dt; this.W.collide(h, .75, 2.1); } h.y = damp(h.y, this.W.height(h.x, h.z), 10, dt); };
    if (h.st === 'fuga') { if (this.andarCavalo(h, h.fx, h.fz, 13.5, dt) < 6 || h.t > 16) h.st = 'livre'; }
    else if (h.st === 'vem') { const a = this.atores[h.alvo]; if (!a || !this.vivo(a) || a.cav !== null) { h.st = 'livre'; return; } const d = Math.hypot(a.x - h.x, a.z - h.z); if (d < 3.4) { h.st = 'livre'; h.t = 0; } else {
      h.rt = (h.rt || 0) + dt; if (!h.calc && (!h.rota || h.rt > 1.2 && Math.hypot(h.ra.x - a.x, h.ra.z - a.z) > 7)) { h.calc = rotaAosPoucos(this.W, h.x, h.z, a.x, a.z, true); h.ra = { x: a.x, z: a.z }; }
      if (h.calc && this.orca > 0) { const t = performance.now(), ate = t + this.orca; let r; do r = h.calc.next(); while (!r.done && performance.now() < ate); this.orca -= performance.now() - t; if (r.done) { h.calc = null; h.rota = r.value; h.ri = 1; h.rt = 0; } } /* o caminho sai aos poucos, entre um quadro e outro; enquanto isso segue o antigo */ if (!h.rota) { pl(); return; }
      while (h.ri < h.rota.length - 1 && Math.hypot(h.rota[h.ri][0] - h.x, h.rota[h.ri][1] - h.z) < 3) h.ri++; const p = h.rota[h.ri], u = h.rota.at(-1), f = Math.hypot(u[0] - h.x, u[1] - h.z); if (!p || h.ri === h.rota.length - 1 && f < 2.2) { if (h.rt > 1 && Math.hypot(h.ra.x - a.x, h.ra.z - a.z) < 7) { h.st = 'livre'; h.t = 0; } else h.vel = damp(h.vel, 0, 4, dt); return; }
      const c = h.rota[h.ri + 1], cv = c ? Math.abs(angN(Math.atan2(c[0] - p[0], c[1] - p[1]) - Math.atan2(p[0] - h.x, p[1] - h.z))) : 0, dp = Math.hypot(p[0] - h.x, p[1] - h.z); this.andarCavalo(h, p[0], p[1], Math.min(14, Math.max(3.4, f * .8), cv > .5 ? 4.5 + dp * .7 : 99), dt);
      if (h.t > 26) { const q = livreProximo(this.W, a.x - frente(a.yaw)[0] * 6, a.z - frente(a.yaw)[2] * 6); if (q) { h.x = q.x; h.z = q.z; h.y = this.W.height(q.x, q.z); h.rota = h.calc = null; } h.t = 0; } } }
    else if (h.sel && this.camPerto(h) < 220) { if (h.t > 14) { h.t = Math.random() * 6; const a = Math.random() * TAU; h.px = h.x + Math.cos(a) * 14; h.pz = h.z + Math.sin(a) * 14; } if (h.px !== undefined && Math.hypot(h.px - h.x, h.pz - h.z) > 2 && h.t < 9) this.andarCavalo(h, h.px, h.pz, 1.7, dt); else pl(); } else pl();
  }
  camPerto(p) { let m = 1e9; for (const a of this.atores) if (!a.bot) { const c = a === this.eu && this.cam ? this.cam : a, d = Math.hypot(c.x - p.x, c.z - p.z); if (d < m) m = d; } return m; }
  // ---------- movimento a pé ----------
  mover(a, dt) {
    const L = Math.hypot(a.vx, a.vz) * dt, n = Math.max(1, Math.ceil(L / .2)), h = a.st === 'caido' ? .7 : a.cr > .5 ? 1.25 : 1.75, W = this.W; for (let i = 0; i < n; i++) { const ox = a.x, oz = a.z, t0 = W.height(ox, oz); a.x = clamp(a.x + a.vx * dt / n, -HALF + 25, HALF - 25); a.z = a.z > 3000 ? a.z + a.vz * dt / n : clamp(a.z + a.vz * dt / n, -HALF + 25, HALF - 25); const t1 = W.height(a.x, a.z), s = Math.hypot(a.x - ox, a.z - oz); if (a.chao && t1 - t0 > s * 1.5 && a.y < t1 + .1) { a.x = ox; a.z = oz; } W.collide(a, .32, h, .5); }
    const g = W.ground(a, .22, .5); if (a.chao && a.vy <= 0 && a.y - g < .45) { a.y = g > a.y ? damp(a.y, g, 22, dt) : Math.max(g, a.y - 9 * dt); a.vy = 0; if (g > a.y + .3) a.y = g - .3; } else { a.vy -= 17 * dt; a.y += a.vy * dt; if (a.vy > 0) { const c = W.ceiling(a, h); if (a.y + h > c) { a.y = c - h; a.vy = 0; } } if (a.vy > 0) { if (a.y < g) a.y = g; a.chao = false; } else if (a.y <= g) { a.queda = -a.vy; a.y = g; a.vy = 0; a.chao = true; } else a.chao = false; }
    a.piso = g > W.height(a.x, a.z) + .08 || a.z > 3000 ? 'passo_madeira' : 'passo_areia';
  }
  // ---------- quadro ----------
  update(dt, cam, frustum) {
    this.orca = Math.min(1, .08 + dt * 60); this.cam = cam; const novo = this.t < 0 && this.t + dt >= 0; this.t += dt; if (novo) this.ouv.comeca?.(); if (this.zona) this.z = this.zona.em(Math.max(0, this.t)); this.noite = this.treino ? 0 : noiteEm(clamp(this.t / this.T, 0, 1)); if (this.noite > .12 && !this.acendeu) { this.acendeu = true; /* escureceu: todos os lampiões acendem */ for (const a of this.atores) a.lamp = !this.cavalos[a.cav]?.fantasma; for (const h of this.cavalos) h.lamp = !h.fantasma; /* o Cavalo Fantasma não carrega lampião, e quem monta nele anda com o seu apagado */ this.ouv.anoitece?.(); } this.dinamites(dt); this.tiros(dt); if (this.W.vidros) for (const a of this.atores) if (a.st === 'vivo' && a.cav === null) this.W.vidros.passa(a, this.W, this.cam, this.audio);
    if (this.host && this.t > 0) {
      this.bots.update(dt); this.seg = (this.seg || 0) + dt; if (this.seg >= 1) { this.seg -= 1; this.umSegundo(); }
      for (const h of this.cavalos) if (h.r === null && h.st !== 'morto' && h.st !== 'sumiu') { if (h.sel && h.st === 'livre' && this.camPerto(h) > 260) continue; this.cavaloLivre(h, dt); }
    }
    // quem ficar 3 s embaixo do chão ou dentro de uma rocha volta para cima, com o cavalo junto
    if ((this.lt = (this.lt || 0) + dt) > .25) { const q = this.lt; this.lt = 0; for (const a of this.atores) if (this.local(a) && this.vivo(a) && !a.gar) { const o = a.cav !== null ? this.cavalos[a.cav] : a; a.lim = this.W.limbo(o) ? (a.lim || 0) + q : 0; if (a.lim > 2.7) { a.lim = 0; this.resgatar(o); if (o !== a) { a.x = o.x; a.y = o.y; a.z = o.z; } } } if (this.host) for (const h of this.cavalos) if (h.r === null && !['morto', 'sumiu'].includes(h.st)) { h.lim = this.W.limbo(h) ? (h.lim || 0) + q : 0; if (h.lim > 2.7) { h.lim = 0; this.resgatar(h); } } }
    if (this.fx.magos) { const o = this.fx.magos, L = this.fx.mexe ||= []; L.length = 0; for (const a of this.atores) { if (!this.vivo(a) || Math.abs(a.x - o.x) > 26 || Math.abs(a.z - o.z) > 26) continue; const h = a.cav !== null ? this.cavalos[a.cav] : null, f = h && frente(h.yaw), vx = h ? f[0] * h.vel : a.vx, vz = h ? f[2] * h.vel : a.vz, v = Math.hypot(vx, vz); if (v > .6) L.push({ x: a.x, z: a.z, vx, vz, v, r: h ? 1.9 : .9 }); } } // quem está abrindo caminho na fumaça
    this.nave?.update(dt, cam); this.raios.update(dt); for (const h of this.cavalos) this.quadroCavalo(h, dt, frustum); /* o cavalo primeiro: quem monta usa a posição dele neste mesmo quadro */ for (const a of this.atores) this.quadroAtor(a, dt, frustum); this.quadroLoot(dt); this.aves.update(dt); this.vend?.update(dt, cam); this.coelhos?.update(cam); this.dorme?.update(dt, cam);
  }
  umSegundo() {
    const z = this.z; if (this.fim) return; this.choques(); for (const a of this.atores) { if (a.st === 'caido') { a.hp -= 100 / 40; // 40 s caído
         if (a.hp <= 0) this.matar(a, a.por != null ? this.atores[a.por] : null, 'sangrou'); } if (z && this.vivo(a) && Math.hypot(a.x - z.x, a.z - z.z) > z.r) { a.st === 'caido' ? (a.hp -= z.dano * (1 - this.buff(a, 'tox')), a.hp <= 0 && this.matar(a, null, 'chuva')) : this.ferir(a, z.dano, null, 0, 'chuva'); } if (a.st === 'duelo' && a.bot && this.t > a.volta) this.ped_duelo({ i: a.id, ok: Math.random() < .5 }); if (a.st === 'duelo' && a.par != null && a.ganhou === undefined && a.dt > 85) { const b = this.atores[a.par]; this.decidir(a.dhp > b.dhp || a.dhp === b.dhp && Math.random() < .5 ? a : b); } if (a.st === 'duelo' && !a.bot && !a.et && (a.dt = (a.dt || 0) + 1) > 100) this.ped_duelo({ i: a.id, ok: 0 }); }
    if (z && !this.semCav && this.vivos <= 5 && z.r <= 320) this.avisar('semcavalos', {}); this.bots.diretor(); this.nave?.segundo(); this.conferir();
  }
  // passo: soa quando o pé toca o chão na animação; de quem não está na tela, no mesmo compasso
  pisa(a, R, dt) {
    const eu = a === this.camA, sp = Math.hypot(a.vx, a.vz); if (sp < .8) return; const g = a.passo > 8; let toca = g; a.passo = g ? 0 : a.passo + sp * dt;
    if (eu && a.bob !== undefined) { const k = Math.floor((a.bob - 2.356) / Math.PI); if (k !== a.bobK) { a.bobK = k; toca = true; } }
    else if ((R.pisou || 0) !== (a.pis || 0)) { a.pis = R.pisou; if (a.passo > .3) toca = true; } else if (a.passo > meiaPassada(sp, a.cr) * 1.12) toca = true;
    if (!toca) return; a.passo = 0; const s = 1 - this.buff(a, 'sil'); this.audio.tocar(a.piso || 'passo_areia', eu ? { vol: (a.cr > .5 ? .25 : a.corre ? .6 : .5) * s } : { x: a.x, y: a.y, z: a.z, vol: (a.cr > .5 ? .3 : a.corre ? 1.25 : 1) * s }); if (a.piso !== 'passo_madeira' && a.corre) this.fx.dust(a.x, a.y, a.z, 1.1);
  }
  veste(a) { a.rig = new Rig(a.char, a.hat, { jacket: a.jaqueta, gear: a.gear }); poeLampiao(a.rig.mesh.skeleton.bones[0], -.235, -.10, .03, CHARMAT); this.S.add(a.rig.group); }
  // o que a placa precisa receber antes de a partida começar: cada tarefa monta uma pessoa, um cavalo ou uma peça e diz o que desenhar
  *aquecer() {
    if (this.vend) yield* this.vend.aquecer(); if (this.dorme) yield* this.dorme.aquecer(); if (this.nave) yield* this.nave.aquecer(); this.raios.m.visible = true; yield [this.raios.m]; this.raios.m.visible = false;
    for (const a of this.atores) { if (!a.rig) this.veste(a); const g = a.rig.group; for (const l of [0, 1]) { a.rig.setLod(l); g.visible = true; yield [g]; g.visible = false; } }
    for (const h of this.cavalos) { if (!h.rig) { h.rig = new HorseRig(h.coat); if (!h.fantasma) poeLampiao(h.rig.mesh.skeleton.bones[0], .34, .06, -.46, CHARMAT, 1.15); this.S.add(h.rig.group); } const g = h.rig.group; for (const l of [0, 1]) { h.rig.setLod(l); g.visible = true; yield [g]; g.visible = false; } }
    const V = new Map(), W = new Map(), poe = (id, sk) => W.set(weaponName(id, sk), [id, sk]); for (const l of this.loot.values()) { V.set([l.it.t, l.it.id, l.it.skin].join(), l.it); if (l.it.t === 'arma') poe(l.it.id, l.it.skin); } for (const a of this.atores) for (const [k, s] of [['revolver', a.skin], ['winchester', a.win], ['escopeta', a.esc]]) poe(k, s);
    for (const it of V.values()) yield new THREE.Mesh(geoItem(it), CHARMAT); for (const [id, sk] of W.values()) { yield new THREE.Mesh(weaponGeo(id, sk, 0), CHARMAT); yield new THREE.Mesh(weaponGeo(id, sk, 1), CHARMAT); const v = skinned(weaponViva(id, sk), PECAS[WEAPONS[id].type]); yield v; v.skeleton.dispose(); }
  }
  quadroAtor(a, dt, fr) {
    if (a !== this.eu && !(a.bot && this.host) && a.alvo) { const q = a.alvo, k = 14; if (Math.hypot(q.x - a.x, q.z - a.z) > 12) { a.x = q.x; a.y = q.y; a.z = q.z; } const ox = a.x, oz = a.z; a.x = damp(a.x, q.x, k, dt); a.y = damp(a.y, q.y, k, dt); a.z = damp(a.z, q.z, k, dt); a.yaw = dampAng(a.yaw, q.yaw, k, dt); a.pitch = damp(a.pitch, q.pitch, k, dt); if (dt > 0) { a.vx = damp(a.vx, (a.x - ox) / dt, 12, dt); a.vz = damp(a.vz, (a.z - oz) / dt, 12, dt); } }
    if (a.mon) { const m = a.mon, pr = m.preso; if (!m.passo(dt) || a.st !== 'vivo' || m.sobe && a.cav !== m.h.id) { a.mon = null; if (!m.sobe && a.rig) a.rig.cai = .4; } if (pr && !m.preso && a.st === 'vivo' && !a.act) this.acao(a, 'draw', WEAPONS[a.arma]?.draw || .34); }
    if (a.act && a !== this.eu) { a.act.t += dt; if (a.act.t >= a.act.d && a.act.k !== 'mapa') a.act = null; } a.kick = damp(a.kick, 0, 13, dt); if (a.spin < 1) a.spin = Math.min(1, a.spin + dt / .36); a.tiroT = Math.max(0, (a.tiroT || 0) - dt);
    let eu1 = false; const m = a.corpo, p = m || a; if (m) { m.t += dt; if (m.t > 14 && a.rig) { this.S.remove(a.rig.group); a.rig.solta(); a.rig = null; } } const d = Math.hypot(p.x - this.cam.x, p.z - this.cam.z) / (this.lupa || 1), on = (this.vivo(a) || a.et?.ver || (m && m.t < 14)) && d < 270 && !(a === this.eu && this.primeira && !(eu1 = a.st === 'vivo' && !a.mon && a.pitch < -.42 && a.act?.k !== 'bino' && a.act?.k !== 'carneia' && this.cam.y < 900));
    if (!on) { if (a.rig) a.rig.group.visible = false; return; }
    if (!a.rig) { if (this.criou) return; this.criou = 1; this.veste(a); }
    if (a.choque > this.t && a.st === 'vivo' && d < 70 && !(a === this.eu && this.primeira) && Math.random() < dt * 9) this.raios.corpo(p.x, this.base(a), p.z, 1.7); const R = a.rig, h = a.cav !== null ? this.cavalos[a.cav] : null; R.setLod(d > 38 * QL.corpo ? 1 : 0); const vis = d < 25 || !fr || fr.intersectsSphere(this.esf.set(V.set(p.x, p.y + 1.2, p.z), 1.6)); R.group.visible = vis; if (h) { // preso à sela: a mesma posição e a mesma inclinação do cavalo, em ladeira, salto ou empinada
      const f = frente(h.yaw), { te, e } = tombo(h), c = Math.cos(e), s = Math.sin(e), k = a.gar ? .52 : 0, Y = RIDE_Y + (h.rig?.sobe || 0) - Math.sin(Math.min(1, h.pouso || 0) * Math.PI) * .1, t = .55 * (1 - Math.cos(te)) + Y * s + k * c; R.group.position.set(h.x - f[0] * t, h.y + .55 * Math.sin(te) + Y * c - k * s, h.z - f[2] * t); R.group.quaternion.setFromEuler(EU.set(e, h.yaw, 0, 'YXZ')).multiply(QU.setFromAxisAngle(EY, a.yaw - h.yaw));
    } else { R.group.position.set(p.x, R.alto(p.y), p.z); R.group.rotation.set(0, a.yaw, 0, 'YXZ'); }
    if (a === this.eu) { R.corpo1(eu1); if (eu1) { const f = frente(a.yaw), k = h ? .06 : -.02 + a.cr * .06; R.group.position.x -= f[0] * k; R.group.position.z -= f[2] * k; } }
    if (!m && !h && a.chao && a.st === 'vivo' && d < 60) this.pisa(a, R, dt); else if (!a.chao) a.passo = 9;
    a.acum = (a.acum || 0) + dt; if (!vis || (d > 60 && a.acum < .033) || (d > 130 && a.acum < .066)) return; const w = WEAPONS[a.arma], sp = Math.hypot(a.vx, a.vz), c = Math.cos(a.yaw), s = Math.sin(a.yaw), vf = sp > .1 ? (a.vx * s + a.vz * c) / sp : -1, vr = sp > .1 ? (a.vx * c - a.vz * s) / sp : 0;
    const per = d < 34 && !h && !m && a.chao && a.st === 'vivo'; if (per) { const W = this.W, q = .22, fx = -s, fz = -c; R.ladeira = damp(R.ladeira || 0, Math.abs(p.y - W.height(p.x, p.z)) < .05 ? Math.atan((W.height(p.x + fx * q, p.z + fz * q) - W.height(p.x - fx * q, p.z - fz * q)) / (2 * q)) : 0, 10, a.acum); }
    R.update(Math.min(a.acum, .1), { solo: per ? this.W : null, y: p.y, speed: h ? 0 : sp, mz: vf, mx: vr, crouch: a.cr > .5, pitch: eu1 ? 0 : a.pitch, aim: !eu1 && (a.aim || a.tiroT > 0), ads: a.ads, run: a.corre && sp > 4, air: !a.chao && !h, ride: !!h, cav: h?.rig, hy: h ? angN(h.yaw - a.yaw) : 0, tb: h ? tombo(h) : null, down: a.st === 'caido', dor: a.dor, dead: !!m, weapon: a.arma, type: w.type === 'rev' ? 'rev' : 'long', wt: w.type, skin: this.skin(a), act: a.act, mon: a.mon, kick: a.kick, spin: a.spin }); if (eu1) R.semMaos(); a.acum = 0;
  }
  skin(a) { return pele(a, WEAPONS[a.arma].type); }
  quadroCavalo(h, dt, fr) {
    if (h.st === 'sumiu') return; const rd = h.r !== null ? this.atores[h.r] : null; if (h.et) { } /* descendo na luz da nave: quem manda é js/nave.js */ else if (!this.host && h.alvo2 && !(rd === this.eu)) { const q = h.alvo2; if (Math.hypot(q.x - h.x, q.z - h.z) > 25) { h.x = q.x; h.z = q.z; } h.x = damp(h.x, q.x, 12, dt); h.y = damp(h.y, q.y, 12, dt); h.z = damp(h.z, q.z, 12, dt); h.yaw = dampAng(h.yaw, q.yaw, 10, dt); h.vel = damp(h.vel, q.v, 8, dt); } else if (this.host && rd && !this.local(rd) && h.alvo2) { const q = h.alvo2; h.x = damp(h.x, q.x, 12, dt); h.y = damp(h.y, q.y, 12, dt); h.z = damp(h.z, q.z, 12, dt); h.yaw = dampAng(h.yaw, q.yaw, 10, dt); h.vel = q.v; }
    for (const i of [h.r, h.g]) if (i !== null && this.atores[i] !== undefined) { const a = this.atores[i]; a.x = h.x; a.y = h.y; a.z = h.z; const f = frente(h.yaw); a.vx = f[0] * h.vel; a.vz = f[2] * h.vel; }
    if (h.st === 'morto') { h.mt = (h.mt || 0) + dt; if (h.mt > 30 && !h.fantasma) { h.fogo?.solta(); h.fogo = null; if (h.rig) this.S.remove(h.rig.group); h.st = 'sumiu'; return; } } const d = Math.hypot(h.x - this.cam.x, h.z - this.cam.z); if (d > 330) { if (h.rig) h.rig.group.visible = false; if (h.fogo) h.fogo.m.visible = false; return; } if (!h.rig) { if (this.criou) return; this.criou = 1; h.rig = new HorseRig(h.coat); if (!h.fantasma) poeLampiao(h.rig.mesh.skeleton.bones[0], .34, .06, -.46, CHARMAT, 1.15); this.S.add(h.rig.group); if (h.coat === 'fantasma') h.fogo = new FogoCavalo(h.rig, this.S); } const R = h.rig, vis = d < 25 || !fr || fr.intersectsSphere(this.esf.set(V.set(h.x, h.y + 1.2, h.z), 2)); R.group.visible = vis; R.group.position.set(h.x, h.y, h.z); const f = frente(h.yaw), inc = clamp((this.W.height(h.x + f[0], h.z + f[2]) - this.W.height(h.x - f[0], h.z - f[2])) / 2, -.6, .6); { const gy = this.W.height(h.x, h.z), ar = h.st !== 'morto' && (h.ar || h.y - gy > .4); if (dt > 0) { h.vyE = h.ar ? h.vy : damp(h.vyE || 0, (h.y - (h.yp ?? h.y)) / dt, 12, dt); h.yp = h.y; if (h.pouso > 0) h.pouso = Math.max(0, h.pouso - dt * 3.6); } if (h.noAr && !ar) { h.pouso = 1; for (let i = 0; i < 4; i++) this.fx.dust(h.x + (Math.random() - .5), h.y, h.z + (Math.random() - .5), 2.2); this.audio.tocar('casco', { x: h.x, y: h.y, z: h.z, vol: 1.6, tom: .8 }); } h.noAr = ar; h.gir = damp(h.gir || 0, ar ? clamp(h.vyE * .045, -.24, .26) : 0, 9, dt); }
    if (h.relT < 2.1) h.relT += dt * h.relV; const bo = h.relT < 2 && h.st !== 'morto' ? ((n, E) => { const i = h.relT / .05, k = i | 0; return clamp(lerp(E[k] || 0, E[k + 1] || 0, i - k) / 48, 0, 1.15) ** .6; })(0, BOCA[h.relK]) : 0;
    const ac = rd?.act?.k === 'empina' && !rd.gar ? rd.act : null, eu_ = ac ? clamp(ac.t / ac.d, 0, 1) : 0, sm = v => { v = clamp(v, 0, 1); return v * v * (3 - 2 * v); }; h.emp = ac ? sm(eu_ / .28) * sm((1 - eu_) / .3) : 0; const te = h.emp * .72;
    h.inc = damp(h.inc || 0, h.noAr ? 0 : Math.atan(inc), 6, dt); R.group.rotation.set(h.inc + h.gir + te, h.yaw, 0, 'YXZ'); if (te) R.group.position.set(h.x - f[0] * .55 * (1 - Math.cos(te)), h.y + .55 * Math.sin(te), h.z - f[2] * .55 * (1 - Math.cos(te))); R.setLod(d > 45 * QL.corpo ? 1 : 0);
    h.acum = (h.acum || 0) + dt; if (vis && (d < 60 || h.acum > .033)) { h.giro = damp(h.giro || 0, clamp(angN(h.yaw - (h.yo ?? h.yaw)) / Math.max(h.acum, .001) * .5, -1, 1), 5, h.acum); h.yo = h.yaw; R.update(Math.min(h.acum, .1), { speed: h.vel, dead: h.st === 'morto', redea: !rd || rd.gar || h.st !== 'montado' || h.bebe > .35 ? null : rd === this.eu && this.primeira ? this.redeaEu : rd.rig?.redea ? REDEA : null, bebe: h.bebe > 0, agua: h.bebe > 0 ? h.agy : undefined, nivel: h.agn || 0, graze: h.bebe > 0 || h.r === null && h.st === 'livre' && h.t % 13 > 5, turn: h.giro, ar: h.noAr, vy: h.vyE, emp: h.emp, pouso: h.pouso, boca: bo }); h.acum = 0; } if (h.fogo) { if (h.st === 'morto') h.fogo.k.value = Math.max(0, h.fogo.k.value - dt * .35); h.fogo.update(h, d, this.W, vis, this.primeira && h.id === this.camA?.cav); if (!h.noAr && h.vel > .3) for (const q of R.toques) { const p = V2.set(0, -.18, -.04).applyMatrix4(R.mesh.skeleton.bones[6 + q * 3].matrixWorld); this.nave.pegadas.poe(p.x, Math.max(p.y - .05, this.W.height(p.x, p.z)), p.z); } this.nave.estala(h, d, dt); }
    if (h.bebe > 0 ? h.pinga = 1.5 : (h.pinga = Math.max(0, (h.pinga || 0) - dt))) if (vis && d < 30) this.bebendo(h, R, dt); else h.agy = 0;
    const tq = R.toques; if (h.vel > .4 && d < 110 && h.st !== 'morto' && !h.noAr) { h.passo = (h.passo || 0) + h.vel * dt; let n = tq.length; const gal = h.vel > 8, tro = !gal && h.vel > 3.2; if (n) { h.tqT = this.t; if (tro && n > 1) n = 1; } else if (this.t - (h.tqT ?? -9) > .5 && h.passo > (gal ? 1.75 : 1.1)) n = 1;
      for (let i = 0; i < n; i++) { h.passo = 0; this.audio.tocar('casco', { x: h.x, y: h.y, z: h.z, vol: gal ? 1.02 : tro ? .8 : .55 }); } if (n && h.vel > 3) this.fx.galope(h.x, h.y, h.z, f[0], f[2], h.vel); } tq.length = 0;
  }
  // água que mexe no focinho de quem bebe e pinga quando a cabeça sobe
  bebendo(h, R, dt) {
    const B = R.mesh.skeleton.bones[17], p = V.set(0, -.10, -.05).applyMatrix4(B.matrixWorld), px = p.x, py = p.y, pz = p.z, ag = this.W.agua(px, pz), y = ag ?? this.W.height(px, pz); if (h.bebe > 0) { h.agy = y - py; h.agn = clamp(y - h.y, -.5, 1); } else h.agy = undefined;
    const cima = h.bebe <= 0 || R.alto > .25, perto = !cima && py - y < .12, C = [.74, .88, .95], r = () => Math.random() - .5; h.pin = (h.pin || 0) + dt * (cima ? 9 * Math.min(1, h.pinga) : perto ? R.gl > .5 ? 26 : 4 : 0);
    while (h.pin > 1) { h.pin--; cima ? this.fx.put(px + r() * .07, py, pz + r() * .07, { vy: -.2, s: .007 + Math.random() * .006, gr: 9, g: 0, dr: .1, c: C, a: .85, l: Math.min(.55, Math.sqrt(Math.max(.02, py - y) / 4.5)), k: 4 }) : this.fx.put(px + r() * .18, y + .01, pz + r() * .18, { vx: r() * .8, vy: .4 + Math.random() * .8, vz: r() * .8, s: .006 + Math.random() * .007, gr: 9, g: 0, dr: .2, c: C, a: .8, l: .25, k: 4 }); }
  }
  resgatar(o) { if (o.z > 3000) { o.y = 1; o.vy = 0; return; } const x = Number.isFinite(o.x) ? o.x : 0, z = Number.isFinite(o.z) ? o.z : 0, p = livreProximo(this.W, x, z) || { x: 0, z: 0 }; o.x = p.x; o.z = p.z; o.y = this.W.height(p.x, p.z) + .1; o.vy = 0; if (o.vel !== undefined) o.vel = 0; o.ar = false; this.audio.tocar('cair', o === this.eu ? {} : this.pos(o)); }
  quadroLoot() {
    this.criou = 0; if ((this.lf = (this.lf || 0) + 1) % 8 !== 1) return; const c = this.cam, L = []; for (const l of this.loot.values()) { const d = Math.hypot(l.x - c.x, l.z - c.z); if (d < 48) L.push([d, l]); } L.sort((a, b) => a[0] - b[0]); this.perto = L; for (let i = 0; i < Math.max(L.length, this.malhas.length); i++) { let m = this.malhas[i]; if (i >= L.length || i >= 40) { if (m) m.visible = false; continue; } if (!m) { m = new THREE.Mesh(itemGeo('cantil'), CHARMAT); m.castShadow = true; m.receiveShadow = true; this.S.add(m); this.malhas.push(m); } const l = L[i][1]; if (m.l !== l.id) { m.l = l.id; m.geometry = geoItem(l.it); const deita = l.it.t === 'arma'; m.rotation.set(0, l.ry, deita ? Math.PI / 2 : 0, 'YXZ'); m.position.set(l.x, l.y + (deita ? .03 : l.it.t === 'jaqueta' ? 0 : .01) + (['cantil', 'dinamite'].includes(l.it.t) ? .1 : 0), l.z); } m.visible = true; }
  }
  esf = new THREE.Sphere();
  acao(a, k, d, x) { a.act = { k, t: 0, d: d || ACT[k] * (k === 'bandage' ? 1 - this.buff(a, 'heal') : 1), ...x }; return a.act; }
  // ---------- rede: retratos ----------
  meu() { const a = this.eu, h = a.cav !== null && !a.gar ? this.cavalos[a.cav] : null, q = v => Math.round(v * 100) / 100; return [q(a.x), q(a.y), q(a.z), q(a.yaw), q(a.pitch), this.flags(a), ARMAS.indexOf(a.arma), a.act ? ACTS.indexOf(a.act.k) : -1, a.act ? q(a.act.d) : 0, ...(h ? [q(h.yaw), q(h.vel)] : [])]; }
  flags(a) { return (a.cr > .5 ? 1 : 0) | (a.corre ? 2 : 0) | (a.aim ? 4 : 0) | (a.ads ? 8 : 0) | (a.chao ? 0 : 16) | (a.cav !== null && !a.gar && this.cavalos[a.cav].bebe > 0 ? 32 : 0); }
  aplicar(a, s) { if (a.st === 'morto' || a.st === 'duelo') return; const [x, y, z, yaw, pitch, f, w, ac, ad, hy, hv] = s; a.alvo = { x, y, z, yaw, pitch }; a.cr = f & 1 ? 1 : 0; a.corre = f & 2; a.aim = f & 4; a.ads = f & 8; a.chao = !(f & 16); if (a.cav !== null && !a.gar && !this.local(a)) this.cavalos[a.cav].bebe = f & 32 ? 1 : 0; if (ARMAS[w]) a.arma = ARMAS[w]; const k = ACTS[ac]; if (!k) a.act = null; else if (a.act?.k !== k) { this.acao(a, k, ad); if (k === 'bate') this.audio.tocar('tapa', this.pos(a)); if (k === 'facada') this.audio.tocar('faca_golpe', this.pos(a)); if (k === 'empina') this.relincha(this.cavalos[a.cav], 1.6); } if (hy !== undefined && a.cav !== null && !a.gar) this.cavalos[a.cav].alvo2 = { x, y, z, yaw: hy, v: hv }; }
  retrato(para) { // do anfitrião para um cliente: só o que está perto dele
    const q = v => Math.round(v * 100) / 100, c = para, o = this.atores[para.olha] || para, A = [], H = []; for (const a of this.atores) { if (a === c || !this.vivo(a)) continue; if (a.time !== c.time && Math.hypot(a.x - o.x, a.z - o.z) > 420) continue; A.push([a.id, q(a.hp), q(a.x), q(a.y), q(a.z), q(a.yaw), q(a.pitch), this.flags(a), ARMAS.indexOf(a.arma), a.act ? ACTS.indexOf(a.act.k) : -1, a.act ? q(a.act.d) : 0]); } for (const h of this.cavalos) if (!['morto', 'sumiu'].includes(h.st) && !h.et && h.r !== c.id && (h.dono === c.id || Math.hypot(h.x - o.x, h.z - o.z) < 420)) H.push([h.id, q(h.x), q(h.y), q(h.z), q(h.yaw), q(h.vel)]); return { t: q(this.t), h: q(c.hp), v: this.vivos, A, H };
  }
  ouvir(s) { if (Math.abs(this.t - s.t) > .4) this.t = s.t; this.vivosRede = s.v; if (this.vivo(this.eu)) this.eu.hp = s.h; for (const [id, hp, ...r] of s.A) { const a = this.atores[id]; a.hp = hp; a.vist = this.t; this.aplicar(a, r); } for (const [id, x, y, z, yaw, v] of s.H) if (this.cavalos[id]) this.cavalos[id].alvo2 = { x, y, z, yaw, v }; }
  saiu(peer) { const a = this.atores.find(q => q.peer === peer); if (!a || a.st === 'morto') return; a.usou = 1; if (a.par != null) this.decidir(this.atores[a.par]); if (this.vivo(a)) this.matar(a, null, 'saiu'); else { a.par = null; this.avisar('eliminado', { a: a.id }); this.conferir(); } }
  destruir() { this.raios.solta(); this.balas.some(); this.aves.destruir(); this.vend?.destruir(); this.coelhos?.destruir(); this.dorme?.destruir(); for (const a of this.atores) if (a.rig) { this.S.remove(a.rig.group); a.rig.solta(); } this.nave?.destruir(); for (const h of this.cavalos) { h.fogo?.solta(); if (h.rig) this.S.remove(h.rig.group); } for (const m of this.malhas) this.S.remove(m); for (const d of this.din) { this.S.remove(d.m); d.s?.parar(); } this.fx.clear(); }
}
export const angN = a => { a %= TAU; return a > Math.PI ? a - TAU : a < -Math.PI ? a + TAU : a; };
