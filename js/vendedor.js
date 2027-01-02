// Vendedores ambulantes: dois mascates de preto em carroças fechadas, que andam devagar pelas estradas. Ninguém consegue machucar.
// O caminho sai da semente e do relógio da partida; só a parada (enquanto alguém compra) passa pela rede.
import { THREE } from './geo.js'; import { CHARMAT } from './render.js'; import { ROADS, TOWNS, RANCHES, HALF, riverDist } from './world.js'; import { naEstrada } from './luz.js';
import { placaMascate } from './cabare.js'; import { Rig, HorseRig } from './anim.js'; import { rng, clamp, damp, dampAng, smooth } from './util.js'; import { peca, poeLampiao } from './faca.js'; import { HATS, JACKETS, GEAR, WEAPONS, AMMO, comEfeito, armaItem, RARC, RAR, SIMB, textoBuff } from './data.js';
export const QTD = 8, MIN_VIVOS = 10, COBRE = 1, AVISO = 30, // COBRE: em quanto tempo a fumaça esconde a carroça. AVISO: segundos entre decidir ir embora e sumir: dá tempo de terminar a compra
  VEL = .95;
const PRETO = [.020, .018, .018], MAD = [.075, .034, .018], MAD2 = [.13, .058, .028], OURO = [.50, .33, .10], COURO = [.06, .032, .018];
const caixa = (g, x, y, z, w, h, d, c, s = 3) => { const X = w / 2, Y = h / 2, Z = d / 2, p = (a, b, e) => [x + a * X, y + b * Y, z + e * Z]; g.quad(p(-1, -1, 1), p(1, -1, 1), p(1, 1, 1), p(-1, 1, 1), c, s); g.quad(p(1, -1, -1), p(-1, -1, -1), p(-1, 1, -1), p(1, 1, -1), c, s); g.quad(p(1, -1, 1), p(1, -1, -1), p(1, 1, -1), p(1, 1, 1), c, s); g.quad(p(-1, -1, -1), p(-1, -1, 1), p(-1, 1, 1), p(-1, 1, -1), c, s); g.quad(p(-1, 1, 1), p(1, 1, 1), p(1, 1, -1), p(-1, 1, -1), c, s); g.quad(p(-1, -1, -1), p(1, -1, -1), p(1, -1, 1), p(-1, -1, 1), c, s); };
// tubo por pontos, com raio em cada um
const tubo = (g, P, R, c, s, n = 7) => { const V = v => new THREE.Vector3(...v), A = P.map((p, i) => { const t = V(P[Math.min(i + 1, P.length - 1)]).sub(V(P[Math.max(i - 1, 0)])).normalize(), u = new THREE.Vector3(.13, 1, .21).cross(t).normalize(), w = t.clone().cross(u); return Array.from({ length: n + 1 }, (_, k) => { const a = k / n * 6.2832, d = u.clone().multiplyScalar(Math.cos(a)).addScaledVector(w, Math.sin(a)); return [V(p).addScaledVector(d, R[i]).toArray(), d.toArray()]; }); }); for (let i = 0; i < A.length - 1; i++) for (let k = 0; k < n; k++) { const a = A[i][k], b = A[i][k + 1], d = A[i + 1][k + 1], e = A[i + 1][k]; g.quad(a[0], b[0], d[0], e[0], c, s, a[1], b[1], d[1], e[1]); } };
let CAR = null, ROD = null;
function geoCarroca() { // frente em -z. Baú preto com frisos dourados, teto curvo, banco do cocheiro, lados fechados só com a plaquinha
  if (CAR) return CAR; const g = peca(), W = 1.62, L = 2.5, y0 = .92, y1 = 2.34, X = W / 2, Z = L / 2; caixa(g, 0, y0, 0, W + .10, .12, L + .10, MAD2); caixa(g, 0, y0 - .14, 0, .16, .16, L + .9, MAD); for (const z of [-.82, .82]) caixa(g, 0, .60, z, W + .12, .09, .11, MAD);
  for (const s of [-1, 1]) { const n = Math.round(L / .208); for (let i = 0; i < n; i++) caixa(g, s * X, (y0 + y1) / 2, -Z + (i + .5) * L / n, .05, y1 - y0, L / n - .006, i % 2 ? PRETO : [.028, .022, .020]); for (const [y, h, d] of [[y0 + .12, .04, L], [y1 - .05, .05, L + .02]]) caixa(g, s * (X + .032), y, 0, .025, h, d, OURO, 1); }
  for (const s of [-1, 1]) for (let i = 0; i < 8; i++) caixa(g, -X + (i + .5) * W / 8, (y0 + y1) / 2, s * Z, W / 8 - .006, y1 - y0, .05, i % 2 ? PRETO : [.028, .022, .020]); for (const s of [-1, 1]) for (const z of [-1, 1]) caixa(g, s * (X + .01), (y0 + y1) / 2, z * (Z + .01), .07, y1 - y0, .07, OURO, 1); caixa(g, 0, 1.55, Z + .035, .62, 1.16, .03, MAD2); tubo(g, [[.22, 1.48, Z + .06], [.22, 1.60, Z + .06]], [.018, .018], OURO, 1, 7); caixa(g, 0, .70, Z + .22, .70, .04, .26, MAD2);
  { const n = 12, R = t => [Math.cos(t) * (X + .16), y1 + Math.sin(t) * .40]; for (let i = 0; i < n; i++) { const a = i / n * Math.PI, b = (i + 1) / n * Math.PI, [x0, h0] = R(a), [x1, h1] = R(b), e = Z + .20, na = [Math.cos(a) * .5, Math.sin(a), 0], nb = [Math.cos(b) * .5, Math.sin(b), 0]; g.quad([x0, h0, e], [x0, h0, -e], [x1, h1, -e], [x1, h1, e], PRETO, 4, na, na, nb, nb); g.quad([x1, h1 - .03, e], [x1, h1 - .03, -e], [x0, h0 - .03, -e], [x0, h0 - .03, e], MAD, 3); for (const s of [-1, 1]) { const q = [[x0, h0, s * e], [x1, h1, s * e], [0, y1, s * e]]; g.tri(...(s > 0 ? q : [q[0], q[2], q[1]]), MAD, 3); } } for (const s of [-1, 1]) tubo(g, Array.from({ length: 13 }, (_, i) => [...R(i / 12 * Math.PI), s * (Z + .20)]), Array(13).fill(.022), OURO, 1, 6); }
  // chaminé, banco e piso do cocheiro, varais
  g.torno([[2.60, .055, .055], [3.02, .055, .055], [3.03, .095, .095], [3.07, .095, .095], [3.16, .001, .001]], 10, [.05, .05, .055], 1, .42); caixa(g, 0, 1.24, -Z - .28, 1.30, .07, .46, COURO, 4); caixa(g, 0, 1.52, -Z - .06, 1.30, .50, .05, COURO, 4); caixa(g, 0, 1.02, -Z - .28, 1.20, .38, .36, MAD2); caixa(g, 0, .80, -Z - .62, 1.24, .05, .72, MAD2); caixa(g, 0, 1.00, -Z - .98, 1.24, .42, .04, MAD2);
  for (const s of [-1, 1]) { tubo(g, [[s * .46, .74, -Z - .60], [s * .44, .98, -Z - 1.3], [s * .43, 1.12, -Z - 2.2], [s * .40, 1.16, -Z - 3.1]], [.036, .034, .030, .024], MAD2, 3, 8); tubo(g, [[s * .15, 1.45, -Z - .52], [s * .22, 1.52, -Z - 1.6], [s * .20, 1.80, -Z - 2.8]], [.009, .009, .009], COURO, 4, 5); } for (const s of [-1, 1]) caixa(g, s * (X - .12), 2.05, Z + .24, .03, .03, .38, OURO, 1);
  return CAR = g.geo();
}
function geoRoda() { if (ROD) return ROD; const g = peca(), R = .56, n = 24, aro = (r0, r1, x, c, s) => { for (let i = 0; i < n; i++) { const a = i / n * 6.2832, b = (i + 1) / n * 6.2832, p = (t, r, u) => [u, Math.sin(t) * r, Math.cos(t) * r], na = [0, Math.sin(a), Math.cos(a)], nb = [0, Math.sin(b), Math.cos(b)]; g.quad(p(a, r1, x), p(b, r1, x), p(b, r1, -x), p(a, r1, -x), c, s, na, nb, nb, na); g.quad(p(b, r0, x), p(a, r0, x), p(a, r0, -x), p(b, r0, -x), c, s); g.quad(p(a, r0, x), p(b, r0, x), p(b, r1, x), p(a, r1, x), c, s); g.quad(p(b, r0, -x), p(a, r0, -x), p(a, r1, -x), p(b, r1, -x), c, s); } }; aro(R - .075, R - .012, .032, MAD2, 3); aro(R - .012, R, .034, [.10, .10, .11], 1); aro(.002, .085, .075, MAD, 3); aro(.002, .045, .095, OURO, 1); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.2832; tubo(g, [[0, Math.sin(a) * .07, Math.cos(a) * .07], [0, Math.sin(a) * (R - .06), Math.cos(a) * (R - .06)]], [.022, .016], MAD2, 3, 6); } return ROD = g.geo(); }

// ---------- o que ele vende ----------
// estoque limitado: cada item sai uma vez só por vendedor, para quem comprar primeiro (v.vend guarda o que já foi)
// preços em bifes: roupa 5, 8 ou 12; equipamento 2, 3 ou 5 (comum, raro, épico)
const ROUPA = [5, 8, 12], EQUIP = [2, 3, 5], raridade = r => { const q = r(); return q < .25 ? 0 : q < .62 ? 1 : 2; };
export function estoque(seed, v, fase) {
  const r = rng((seed ^ 0x3e71) + v * 977 + fase * 131), L = [], s = () => 'V' + r.int(1, 1e6), de = (T, k, pre = '') => r.pick(Object.keys(T).filter(i => T[i].rar === k && !T[i].beta && i.startsWith(pre)));
  L.push({ k: 'band', it: { t: 'bandagem', n: 1 }, nome: 'Bandagem', txt: '+30 de vida', preco: 1, foto: 'i:bandagem' }, { k: 'din', it: { t: 'dinamite', n: 1 }, nome: 'Dinamite', txt: 'Explode em área', preco: 3, foto: 'i:dinamite' });
  for (const m of ['rev', 'win', 'esc']) L.push({ k: 'mun' + m, it: { t: 'mun', id: m, n: AMMO[m].n }, nome: AMMO[m].name, txt: `+${AMMO[m].n} balas`, preco: 1, foto: 'i:municao_' + m });
  const poe = (it, b, tipo, preco, foto) => { const o = tipo === 'arma' ? armaItem(it) : comEfeito(b, tipo, it.s); L.push({ k: foto + it.s, it, nome: o.name, txt: textoBuff(o.buff), rar: o.rar, preco: preco[o.rar], foto, um: 1 }); };
  for (let i = 0; i < 2; i++) { const id = de(HATS, raridade(r)); poe({ t: 'chapeu', id, s: s() }, HATS[id], 'hat', ROUPA, 'hat:' + id); } for (let i = 0; i < 2; i++) { const id = de(JACKETS, raridade(r)); poe({ t: 'jaqueta', id, s: s() }, JACKETS[id], 'jaq', ROUPA, 'i:jaqueta_' + id); }
  const eq = ['esporas', 'coldre', 'bandoleira', 'kit', 'cantilm'].sort(() => r() - .5).slice(0, 2); for (const t of eq) { const k = raridade(r); poe({ t, r: k, s: s() }, GEAR[t + (k ? '-' + k : '')], t, EQUIP, t === 'kit' ? 'i:bandagem' : t === 'cantilm' ? 'i:cantil' : t === 'esporas' ? 'i:esporas' : 'gear:' + t); }
  { const id = r.pick(['revolver_raro', 'winchester_rara', 'escopeta_rara']); poe({ t: 'arma', id, s: s() }, null, 'arma', ROUPA, 'w:' + id); } L.push({ k: 'escova', escova: 1, nome: 'Escova Épica', txt: 'Uma escovada: +20% de velocidade no cavalo', rar: 2, preco: 10, ic: 'escova', um: 1 });
  L.push({ k: 'cavalo', cavalo: 1, nome: 'Cavalo Elétrico', txt: 'Não cansa, +20% de velocidade e dá tiro elétrico', rar: 2, preco: 20, ic: 'cavalo' });
  return L.map(q => ({ ...q, um: 1, cor: q.rar === undefined ? '#f4e6cb' : RARC[q.rar], sel: q.rar === undefined ? '' : `${SIMB[q.rar]} ${RAR[q.rar]}` }));
}

// tempos da cena do cantil, em segundos
const BEBE = { pega: 1, bebeu: 4, devolve: 4.9, fala: 4.1, solta: 9, fim: 9.6 };
// o presente de quem deu água: um item lendário sorteado, com 30% de um efeito só
export function presente(n) {
  const r = rng(n ^ 0x2f6b), s = 'Z' + r.int(1, 1e6), ep = T => r.pick(Object.keys(T).filter(i => T[i].rar === 2 && !T[i].beta)), t = r.pick(['chapeu', 'jaqueta', 'esporas', 'kit', 'cantilm', 'coldre', 'bandoleira', 'arma']);
  return t === 'chapeu' ? { t, id: ep(HATS), s } : t === 'jaqueta' ? { t, id: ep(JACKETS), s } : t === 'arma' ? { t, id: r.pick(['revolver_raro', 'winchester_rara', 'escopeta_rara']), s } : { t, r: 2, s };
}
export class Vendedores {
  constructor(j) {
    this.j = j; const W = j.W; this.T = (W.trechos ||= this.trechos(W)); this.total = j.atores.length; this.V = []; this.fase = -1; const r = rng(j.cfg.seed ^ 0x77d1); for (let i = 0; i < QTD; i++) this.V.push({ i, tr: -1, s: 0, d: r() < .5 ? 1 : -1, x: 0, y: 0, z: 0, yaw: 0, para: 0, fora: true, vel: 0 });
  }
  // pedaços de estrada sem cidade, sem rio e sem nada no caminho
  trechos(W) {
    const S = []; for (const [rua, l] of ROADS.entries()) { let P = []; /* ROADS são só as ruas principais, as largas do mapa */ const fecha = () => { if (P.length > 32) { P.rua = rua; S.push(P); } P = []; }; for (let i = 1; i < l.length; i++) { const a = l[i - 1], b = l[i], n = Math.max(1, Math.round(Math.hypot(b.x - a.x, b.z - a.z) / 4)); for (let k = 0; k < n; k++) { const [x, z] = naEstrada(a.x + (b.x - a.x) * k / n, a.z + (b.z - a.z) * k / n), ok = Math.max(Math.abs(x), Math.abs(z)) < HALF - 110 && riverDist(x, z) > 30 && !TOWNS.some(t => Math.hypot(t.x - x, t.z - z) < 125) && !RANCHES.some(t => Math.hypot(t.x - x, t.z - z) < (t.r || 30) + 14) && ![[0, 0], [2.2, 0], [-2.2, 0], [0, 2.2], [0, -2.2]].some(([u, v]) => W.blocked(x + u, z + v)) && Math.abs(W.height(x + 2, z) - W.height(x - 2, z)) + Math.abs(W.height(x, z + 2) - W.height(x, z - 2)) < 2.4; if (ok) P.push([x, z]); else fecha(); } } fecha(); }
    return S.map(P => { const rua = P.rua; for (let k = 0; k < 6; k++) P = P.map((p, i) => i && i < P.length - 1 ? [(P[i - 1][0] + p[0] * 2 + P[i + 1][0]) / 4, (P[i - 1][1] + p[1] * 2 + P[i + 1][1]) / 4] : p); const L = [0]; for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); return { P, L, n: L.at(-1), rua }; });
  }
  ponto(t, s) { const { P, L, n } = t; s = clamp(s, 0, n); let i = Math.min(P.length - 2, Math.max(0, s / n * P.length | 0)); while (i > 0 && L[i] > s) i--; while (i < P.length - 2 && L[i + 1] < s) i++; const k = (s - L[i]) / (L[i + 1] - L[i] || 1); return [P[i][0] + (P[i + 1][0] - P[i][0]) * k, P[i][1] + (P[i + 1][1] - P[i][1]) * k]; }
  // a bebida: ele recebe o cantil, bebe, devolve, agradece e só então joga o presente ao lado da carroça
  gesto(v) {
    const g = v.agua, t = g ? this.j.t - g.t0 : 99; if (!g || t > BEBE.fim) return null; const lado = [g.l * .80, 1.22, -.16]; if (t < BEBE.pega) return { k: 'entrega', t, d: BEBE.pega, lado, tem: t > BEBE.pega * .45, fica: 1 }; if (t < BEBE.bebeu) return { k: 'drink', t: t - BEBE.pega, d: BEBE.bebeu - BEBE.pega }; if (t < BEBE.devolve + .5) return { k: 'entrega', t: t - BEBE.bebeu, d: BEBE.devolve + .5 - BEBE.bebeu, lado, tem: t < BEBE.devolve }; if (t > BEBE.solta - .5) return { k: 'entrega', t: t - BEBE.solta + .5, d: 1, lado, tem: false }; return null;
  }
  bebida(v) {
    const g = v.agua, j = this.j; if (!g) return; const t = j.t - g.t0; if (t > BEBE.devolve && !g.dev) { g.dev = 1; j.ouv.cantilVolta?.(v, g); } if (t > BEBE.fala && !g.disse) { g.disse = 1; j.ouv.vendFala?.(v, 'agua'); }
    if (t > BEBE.solta && !g.soltou) { g.soltou = 1; j.ouv.vendFala?.(v, 'presente'); const c = Math.cos(v.yaw), s = Math.sin(v.yaw), a = g.l * 1.75, b = -1.1, x = v.x + c * a + s * b, z = v.z - s * a + c * b; j.fx.puff(x, v.y + .5, z, 12, [1.5, 1.15, .5], 1.1, .16, .6, 1); if (j.host) j.ped_solta({ it: presente(g.n), x, y: j.W.height(x, z), z }); j.audio.tocar('pegar', { x, y: v.y + 1, z }); } if (t > BEBE.fim) v.agua = null;
  }
  // some como mágico: a fumaça cresce, cobre tudo e, quando ela evapora, não tem mais carroça
  magia(v) { const j = this.j; if (v.fora || !v.g?.visible) return; v.nev = { x: v.x, y: v.y, z: v.z, ate: j.t + 15 }; j.fx.magia(v.x, v.y, v.z, v.yaw); j.audio.tocar('vend_magica', { x: v.x - Math.sin(v.yaw), y: v.y + 1.5, z: v.z - Math.cos(v.yaw) }); }
  esconde(v) { v.fora = true; v.sai = v.vai = 0; v.fum = false; v.agua = null; if (v.g) v.g.visible = v.cg.visible = false; }
  // neblina leve em volta de quem está vendendo; continua um pouco depois que ele vai embora
  neblina(dt, cam) { const t = this.j.t; let alvo = 0, n = null; for (const v of this.V) { if (!v.fora && v.para > t && !v.vai) v.nev = { x: v.x, y: v.y, z: v.z, ate: t + 5 }; const q = v.nev; if (!q || q.ate < t) continue; const a = smooth(60, 16, Math.hypot(q.x - cam.x, q.z - cam.z)) * clamp((q.ate - t) / 5, 0, 1); if (a > alvo) { alvo = a; n = q; } } this.neb = damp(this.neb || 0, alvo, .8, dt); if (this.neb < .004) this.neb = 0; if (n && this.neb > .04) this.j.fx.neblina(n, this.neb, dt, this.j.W); }
  // quantos segundos faltam para ele ir embora; 0 = vai ficar
  resta(v) { return v.sai ? Math.max(.01, v.sai - this.j.t) : 0; }
  // a cada fase da chuva, quem ia ficar de fora reaparece em outra estrada dentro do próximo círculo
  sorteia(fase) {
    const j = this.j, z = j.z, r = rng((j.cfg.seed ^ 0x19c3) + fase * 7919), dentro = (x, y) => !z || z.nr === undefined || Math.hypot(x - z.nx, y - z.nz) < Math.max(z.nr * .96, 20); for (const v of this.V) {
      if (v.acabou || v.vai || v.tr >= 0 && !v.fora && !v.sai) continue; v.sai = 0; v.fum = false; const C = this.T.map((t, i) => i).filter(i => !this.V.some(o => o !== v && !o.fora && o.tr === i) && this.T[i].P.some(p => dentro(...p))); if (!C.length) C.push(...this.T.map((t, i) => i).filter(i => this.T[i].n > 260 && this.T[i].P.some(p => dentro(...p)))); /* faltou estrada livre: dois dividem uma comprida */ v.fora = !C.length; if (v.fora) continue; const [tr, s] = this.longe(v, C, r, dentro); v.tr = tr; v.s = s; v.fl = fase; v.vend = null; v.fez?.clear(); v.foi?.clear(); v.pend = 0; [v.x, v.z] = this.ponto(this.T[tr], s); v.d = r() < .5 ? 1 : -1; v.novo = true; }
  }
  // dos pontos de estrada sorteados, fica o que está mais longe dos outros vendedores: eles se espalham pelo mapa
  longe(v, C, r, dentro) {
    let m = null, d = -1; for (let n = 0; n < 40; n++) { const i = r.pick(C), t = this.T[i], k = r.int(0, t.P.length - 1); if (!dentro(...t.P[k])) { if (m) continue; } const [x, z] = t.P[k]; let q = 900; for (const o of this.V) if (o !== v && !o.fora && o.tr >= 0) q = Math.min(q, Math.hypot(o.x - x, o.z - z)); if (!dentro(x, z)) q = -.5; else if (this.V.some(o => o !== v && !o.fora && o.tr >= 0 && this.T[o.tr].rua === t.rua)) q *= .25; /* cada um na sua rua, enquanto der */ if (q > d) { d = q; m = [i, t.L[k]]; } }
    return m;
  }
  // no modo de explorar o mapa ele aparece de novo em outra estrada, com mercadoria nova
  reaparece(v) { const j = this.j, r = rng((j.cfg.seed ^ 0x5a17) + v.i * 31 + (v.vez = (v.vez || 0) + 1) * 977), C = this.T.map((t, i) => i).filter(i => !this.V.some(o => o !== v && !o.fora && o.tr === i)); [v.tr, v.s] = this.longe(v, C.length ? C : this.T.map((t, i) => i), r, () => true); [v.x, v.z] = this.ponto(this.T[v.tr], v.s); v.d = r() < .5 ? 1 : -1; v.fora = v.acabou = v.deu = false; v.volta = 0; v.fez?.clear(); v.foi?.clear(); v.pend = 0; v.vend = null; v.novo = true; v.oi = 0; }
  get aberto() { const j = this.j; return j.explorar || this.total >= MIN_VIVOS && (j.host ? j.vivos : j.vivosRede ?? j.vivos) >= MIN_VIVOS; }
  perto(a, r) { let m = null, d = r; for (const v of this.V) { if (v.fora) continue; const q = Math.hypot(v.x - a.x, v.z - a.z); if (q < d && Math.abs(v.y - a.y) < 4) { d = q; m = v; } } return m; }
  // alguém está com a loja aberta agora? (cada tela avisa de segundo em segundo enquanto compra)
  nela(v) { const t = this.j.t; if (v.na) for (const [i, q] of v.na) if (q < t || !this.j.vivo(this.j.atores[i])) v.na.delete(i); return !!v.na?.size; }
  // tiroteio: outro bando chegou perto de quem está comprando e saiu tiro ali em volta. Tiro do próprio bando, sem inimigo por perto, não conta
  tiroteio(v) { const j = this.j, L = j.atores.filter(a => a.st === 'vivo' && Math.hypot(a.x - v.x, a.z - v.z) < 55), B = new Set([...v.foi].map(i => j.atores[i].time)); return L.some(a => B.has(a.time)) && L.some(a => !B.has(a.time)) && L.some(a => j.t - (a.atirou ?? -99) < 6); }
  // a carroça é sólida: empurra quem encosta
  empurra(o, r) { for (const v of this.V) { if (v.fora) continue; const s = Math.sin(v.yaw), c = Math.cos(v.yaw); for (const [k, R] of [[.55, 1.05], [-.55, 1.05], [-1.9, .75], [-3.3, .6], [-4.3, .6]]) { const x = v.x + s * k, z = v.z + c * k, dx = o.x - x, dz = o.z - z, d = Math.hypot(dx, dz), m = R + r; if (d < m && d > .001 && Math.abs(o.y - v.y) < 2.6) { o.x = x + dx / d * m; o.z = z + dz / d * m; } } } }
  raio(ox, oy, oz, dx, dy, dz, d) { for (const v of this.V) { if (v.fora) continue; const s = Math.sin(v.yaw), c = Math.cos(v.yaw); for (const [k, y, r] of [[.6, 1.6, .95], [-.6, 1.6, .95], [-1.6, 1.7, .5], [-3.4, 1.3, .48], [-4.1, 1.35, .42]]) { const x = ox - v.x - s * k, h = oy - v.y - y, z = oz - v.z - c * k, b = x * dx + h * dy + z * dz, q = b * b - (x * x + h * h + z * z - r * r); if (q < 0) continue; const t = -b - Math.sqrt(q); if (t > 0 && t < d) d = t; } } return d; }
  update(dt, cam) {
    const j = this.j; if (j.t < 0) return; const f = j.z ? j.z.i : 0; if (this.foi) return;
    if (!this.aberto) { // sobrou pouca gente: ninguém some de repente, cada um ainda fica AVISO segundos
      if (this.total < MIN_VIVOS) { this.foi = true; return; } this.sai ||= j.t + AVISO; for (const v of this.V) { if (!v.fora) v.sai = v.sai ? Math.min(v.sai, this.sai) : this.sai; if (!v.fora && j.t >= v.sai) this.esconde(v); } if (this.V.every(v => v.fora)) { this.neblina(dt, cam); if (!this.neb && !this.V.some(v => v.nev?.ate > j.t)) this.foi = true; return; }
    } else {
      if (this.sai) { this.sai = 0; for (const v of this.V) v.sai = 0; } // alguém foi reerguido: ele desiste de ir
      if (f !== this.fase) { const z = j.z, ini = this.fase < 0; this.fase = f; for (const v of this.V) if (!v.fora && z && z.nr !== undefined && Math.hypot(v.x - z.nx, v.z - z.nz) >= Math.max(z.nr * .96, 20)) v.sai ||= j.t + AVISO; this.muda = ini ? j.t : j.t + AVISO; }
      if (this.muda !== undefined && j.t >= this.muda) { this.muda = undefined; this.sorteia(f); }
    }
    this.neblina(dt, cam); for (const v of this.V) { if (v.fora) { if (v.g) v.g.visible = v.cg.visible = false; if (j.explorar && v.volta && j.t > v.volta) this.reaparece(v); continue; } this.bebida(v);
      if (j.host && !v.vai && !v.agua) { // some quando o último do bando que comprou fecha a loja; ou, com outro bando atirando ali perto, quando fecha o último que estava nela
        const na = this.nela(v); if (v.pend && j.t > v.pend && !na) { v.pend = 0; j.avisar('vsome', { v: v.i }); } else if (v.foi?.size && !na && this.tiroteio(v)) { if (j.t > (v.calma ||= j.t + 1.6)) { v.calma = 0; v.pend = 0; j.avisar('vsome', { v: v.i }); } } else v.calma = 0; }
      if (!v.fum && (v.sai && j.t > v.sai - COBRE || v.vai)) { v.fum = true; this.magia(v); } if (v.vai && j.t >= v.vai) { this.esconde(v); v.acabou = true; if (j.explorar) v.volta = j.t + 8; continue; }
      const t = this.T[v.tr], anda = j.t > v.para && !v.agua && !v.vai; v.vel = damp(v.vel, anda ? VEL : 0, 2.5, dt); v.s += v.vel * v.d * dt; if (v.s > t.n - 1) { v.s = t.n - 1; v.d = -1; } else if (v.s < 1) { v.s = 1; v.d = 1; }
      const [x, z] = this.ponto(t, v.s), [a, b] = this.ponto(t, v.s + v.d * 3.5), yaw = Math.hypot(a - x, b - z) > .3 ? Math.atan2(-(a - x), -(b - z)) : v.yaw; v.x = x; v.z = z; v.y = j.W.height(x, z); v.yaw = v.novo ? yaw : dampAng(v.yaw, yaw, .9, dt); v.novo = false; this.quadro(v, dt, cam); }
  }
  monta(v) {
    const S = this.j.S, g = v.g = new THREE.Group(), m = (q, x, y, z, e = g) => { const o = new THREE.Mesh(q, CHARMAT); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; e.add(o); return o; }; g.rotation.order = 'YXZ'; m(geoCarroca(), 0, 0, 0); { const p = placaMascate(.872, 1.62, 1.42); p.matrixAutoUpdate = true; g.add(p); } v.rodas = [[-.96, .56, .84], [.96, .56, .84], [-.96, .56, -.84], [.96, .56, -.84]].map(p => m(geoRoda(), ...p)); poeLampiao(g, .69, 1.98, 1.66, CHARMAT, 1.5); poeLampiao(g, -.69, 1.98, 1.66, CHARMAT, 1.5);
    v.cav = new HorseRig('preto'); v.cg = v.cav.group; S.add(v.cg); const R = v.rig = new Rig('vendedor', 'vendedor'); g.add(R.group); R.group.position.set(0, .43, -1.53); S.add(g);
  }
  quadro(v, dt, cam) {
    const d = Math.hypot(v.x - cam.x, v.z - cam.z) / (this.j.lupa || 1); if (d > 320) { if (v.g) v.g.visible = v.cg.visible = false; return; } if (!v.g) this.monta(v); v.g.visible = v.cg.visible = true; const W = this.j.W, s = -Math.sin(v.yaw), c = -Math.cos(v.yaw), h = k => W.height(v.x + s * k, v.z + c * k), lado = k => W.height(v.x - c * k, v.z + s * k); v.g.position.set(v.x, (h(.84) + h(-.84)) / 2, v.z); v.g.rotation.set(Math.atan2(h(.84) - h(-.84), 1.68), v.yaw, Math.atan2(lado(.9) - lado(-.9), 1.8) * .8 + Math.sin(v.s * 2.3) * .006 * Math.min(1, v.vel)); for (const r of v.rodas) r.rotation.x = -v.s * v.d / .56;
    const cx = v.x + s * 3.55, cz = v.z + c * 3.55; v.cg.position.set(cx, W.height(cx, cz), cz); v.cg.rotation.set(Math.atan2(h(4.1) - h(3.0), 1.1), v.yaw, 0, 'YXZ'); v.cav.setLod(d > 45 ? 1 : 0); v.rig.setLod(d > 38 ? 1 : 0); v.ac = (v.ac || 0) + dt; if (d > 90 && v.ac < .04) return; v.cav.update(Math.min(v.ac, .1), { speed: v.vel, turn: 0 }); v.rig.update(Math.min(v.ac, .1), { speed: 0, ride: true, senta: .395, act: this.gesto(v), weapon: null, type: 'rev', pitch: 0, hy: 0 }); v.ac = 0;
  }
  luzes(f) { for (const v of this.V) if (!v.fora && v.g?.visible) { const s = Math.sin(v.yaw), c = Math.cos(v.yaw); for (const k of [-.69, .69]) f(v.x + c * k + s * 1.66, v.y + 1.98, v.z - s * k + c * 1.66); } }
  *aquecer() { for (const v of this.V) { this.monta(v); v.g.visible = v.cg.visible = true; yield [v.g, v.cg]; v.g.visible = v.cg.visible = false; } }
  destruir() { for (const v of this.V) if (v.g) { this.j.S.remove(v.g, v.cg); v.rig.solta?.(); } }
}
