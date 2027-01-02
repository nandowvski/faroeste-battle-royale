// Mãos e armas em primeira pessoa: dedos de verdade, recarga bala a bala, saque, mira, coice e itens.
// Tudo no espaço da câmera (x direita, y cima, -z frente). A mão esquerda é a direita espelhada.
import { THREE } from './geo.js'; import { MAOMAT, MAOOSSO } from './render.js'; import { Mola, clamp, damp, lerp, smooth } from './util.js'; import { SEG } from './data.js'; import { models } from './assets.js';
import { itemGeo, skinned } from './models.js'; import { DEDOS } from './dedos.js'; import { ArmaViva, PENTE, pico, recarga } from './armas.js'; import { dentada, enfaixa, gole } from './usa.js'; import { geoFaca, geoBino } from './faca.js'; import { geoCoelho } from './coelhos.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), Q = () => new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), qe = (x, y, z, q = Q()) => q.setFromEuler(E.set(x, y, z)), M4 = new THREE.Matrix4(), sen = Math.sin, cos = Math.cos;
const EIXO = V(...DEDOS[4].d).normalize().cross(V(...DEDOS[4].n).normalize()).negate().normalize(), X = V(1, 0, 0), Y = V(0, 1, 0), t1 = Q(), t2 = Q(), a1 = V(), a2 = V(), a3 = V(), a4 = V(), a5 = V(), EB = V();
// mão em cada peça: [punho, giro, dedos (indicador, médio, anelar, mínimo, polegar)]. Gerado por tools/pegadas.mjs
const PEGA = {
  faca: [[.029,-.006,.081], [0,.16,0], [[1.02,1.42,.95,.02],[1.06,1.46,.98,0],[1.10,1.48,.98,-.02],[1.14,1.48,.95,-.05],[.10,.86,.30,.45,.60]]],
  rev: [[0.071,0.011,0.069], [-0.399,0.385,0.005], [[.02,1.10,.40,-.10],[1.12,.74,.72,.0],[.96,.86,.72,-.02],[.74,1.0,.72,-.02],[-0.267,-0.269,-0.388,0.086,-0.106]]],
  revE: [[0.09,-0.042,0.013], [-0.312,1.182,-0.001], [[1.27,0.304,0.466,-0.011],[0.882,0.724,0.571,0.003],[0.703,0.776,0.598,0.104],[1.233,1.7,1.05,-0.125],[0.9,0.551,-0.9,-0.1,-0.136]]],
  winchester: [[0.046,0.017,0.094], [-0.42,0.309,-0.373], [[-0.1,0.383,0.877,0.13],[-0.03,1.73,1.08,0],[-0.1,1.669,1.041,-0.062],[-0.1,1.367,1.05,-0.128],[0.537,0.411,0.711,1.011,1.093]]],
  escopeta: [[0.051,0.058,0.127], [-0.571,0.346,-0.385], [[-0.1,1.148,0.03,-0.113],[-0.1,0.097,1.05,0.108],[1.5,0.876,0.343,0.022],[1.5,0.916,0.06,-0.065],[0.471,0.261,0.721,0.826,0.628]]],
  fuste: [[0.072,0.013,-0.195], [-0.076,0.921,-1.318], [[0.203,1.107,0.768,-0.003],[1.041,1.134,0.03,-0.034],[1.5,0.597,0.269,0.128],[1.5,0.657,0.03,-0.02],[0.8,0.029,0.221,1.1,1.2]]],
  fusteEsc: [[0.074,0.003,-0.162], [0.008,0.892,-1.375], [[-0.058,0.981,0.66,-0.083],[0.694,0.934,0.199,0.004],[1.183,0.318,0.236,-0.022],[1.45,0.145,0.142,-0.02],[0.781,-0.162,-0.004,1.1,1.186]]],
  cantil: [[0.151,-0.073,0.067], [0.095,0.485,-0.263], [[0.311,0.265,0.217,0.012],[0.304,0.322,0.222,0.007],[0.485,0.062,0.042,-0.032],[0.599,0.054,0.03,-0.001],[0.313,-0.532,-0.105,0.545,0.142]]],
  bandagem: [[0.082,-0.012,0.065], [0.006,0.211,-0.078], [[0.922,0.05,0.343,-0.003],[0.809,0.37,0.214,-0.081],[0.72,0.239,0.337,-0.018],[0.875,0.688,0.433,-0.005],[0.871,1.293,0.097,1.1,1.2]]],
  dinamite: [[0.087,-0.028,0.056], [-0.037,0.3,-0.045], [[0.958,0.194,0.03,-0.029],[0.84,0.366,0.03,-0.005],[0.576,0.523,0.045,0.005],[0.384,0.44,0.278,-0.001],[0.865,1.173,-0.398,1.09,1.2]]],
  bife: [[0.118,-0.021,0.078], [0.092,0.429,-1.504], [[0.565,1.435,0.963,0.097],[-0.01,0.104,0.071,-0.016],[0.04,0.05,0.03,-0.002],[0.143,0.051,0.03,0.08],[-0.184,0.222,0.28,0.707,0.935]]],
};

// gestos soltos
const G = {
  solta: [[.35, .45, .25, .06], [.4, .5, .3, 0], [.45, .55, .3, -.03], [.5, .55, .3, -.08], [.1, .25, 0, .25, .2]],
  redea: [[1.25, 1.35, .75, .02], [1.3, 1.4, .8, 0], [1.32, 1.4, .8, -.02], [1.3, 1.35, .8, -.05], [-.08, -.21, -.14, .26, .76]],
  punho: [[1.25, 1.55, .9, 0], [1.3, 1.6, .95, 0], [1.3, 1.6, .95, 0], [1.3, 1.55, .9, 0], [.0, .95, .35, .5, .7]],
  ninho: [[.7, .95, .6, .02], [.28, .5, .35, .02], [.32, .55, .35, 0], [.42, .6, .4, -.05], [-.156, -.007, 0, .244, .362]],
  pinca: [[.7, .95, .6, 0], [.95, 1.15, .7, 0], [1.2, 1.4, .8, 0], [1.3, 1.45, .8, 0], [-.156, -.007, 0, .244, .362]],
  aberta: [[.1, .15, .1, .1], [.08, .15, .1, 0], [.1, .16, .1, -.05], [.12, .2, .12, -.12], [.1, -.1, 0, .1, .1]],
  gira: [[.55, .85, .5, .05], [.25, .5, .3, 0], [.3, .55, .35, -.05], [.35, .6, .35, -.1], [.25, -.1, 0, .2, .15]],
  tapa: [[.16, .20, .12, .05], [.14, .18, .10, .01], [.16, .20, .12, -.03], [.20, .24, .14, -.09], [.10, .06, 0, .15, .12]],
  escova: [[.55, .75, .35, .10], [.50, .75, .35, .02], [.55, .78, .35, -.05], [.62, .80, .35, -.13], [.35, .30, .1, .35, .3]],
  empurra: [[.25, .35, .2, .05], [.3, .4, .25, 0], [.35, .45, .25, 0], [.4, .5, .3, -.05], [.1, .1, 0, .15, .1]],
  folha: [[.35, .5, .3, .05], [.35, .5, .3, 0], [.35, .5, .3, -.03], [.4, .5, .3, -.08], [-.35, .75, .1, .1, .1]],
};
const cores = new Map(), cor = (m, g) => { const k = m + '|' + g; if (cores.has(k)) return cores.get(k); const L = []; for (const q of models.get(m) || []) if (q.g === g) for (let i = 0; i < q.n; i += 3) L.push([q.c[i * 4], q.c[i * 4 + 1], q.c[i * 4 + 2]]); L.sort((a, b) => a[0] + a[1] + a[2] - b[0] - b[1] - b[2]); const c = L.length ? L[L.length * .7 | 0].map(v => v / 65535) : null; cores.set(k, c); return c; };
const geos = new Map();
// punhado de feno: talos finos soltos para todo lado
let FEN = null; export function geoFeno() {
  if (FEN) return FEN; let sd = 7; const r = () => (sd = sd * 16807 % 2147483647) / 2147483647, P = [], N = [], C = [], U = [], a = V(), b = V(), l = V(); for (let i = 0; i < 190; i++) { const g = (r() - .5) * 1.5, h = (r() - .5) * 1.3, L = .045 + r() * .06; a.set((r() - .5) * .045, (r() - .2) * .040, (r() - .5) * .05); b.set(sen(g) * cos(h), sen(h) + .08, -cos(g) * cos(h)).multiplyScalar(r() < .5 ? L : -L).add(a); l.set(r() - .5, r() - .5, r() - .5).cross(b.clone().sub(a)).normalize().multiplyScalar(.0026); const k = .7 + r() * .6, c = [.72 * k, .50 * k, .13 * k, 1]; for (const s of [1, -1]) { const q = [a.clone().sub(l), a.clone().add(l), b]; if (s < 0) q.reverse(); for (const p of q) { P.push(p.x, p.y, p.z); N.push(0, .8, .6); C.push(...c); U.push(0, 0, 0); } } }
  FEN = new THREE.BufferGeometry(); for (const [k, v, n] of [['position', P, 3], ['normal', N, 3], ['color', C, 4], ['aU', U, 3]]) FEN.setAttribute(k, new THREE.Float32BufferAttribute(v, n)); return FEN;
}
// escova de cavalo: corpo de madeira, tira de couro para a mão e cerdas
let ESC = null; export function geoEscova() {
  if (ESC) return ESC; const P = [], N = [], C = [], U = []; const caixa = (x, y, z, w, h, d, c, sup) => { const g = new THREE.BoxGeometry(w, h, d).toNonIndexed(), p = g.attributes.position, n = g.attributes.normal; for (let i = 0; i < p.count; i++) { P.push(p.getX(i) + x, p.getY(i) + y, p.getZ(i) + z); N.push(n.getX(i), n.getY(i), n.getZ(i)); C.push(...c, 1 - sup / 12.75); U.push(0, 0, 0); } };
  for (const [w, d] of [[.074, .150], [.060, .168]]) caixa(0, .010, 0, w, .020, d, [.34, .17, .07], 3); for (let i = 0; i < 6; i++) for (let j = 0; j < 13; j++) caixa((i - 2.5) * .0112, -.010, (j - 6) * .0112, .0085, .024, .0085, [.16 + (i + j) % 3 * .03, .11, .06], 0); for (let i = -4; i <= 4; i++) caixa(i * .0095, .040 - i * i * .0011, -.005, .0115, .004, .034, [.20, .09, .035], 4);
  ESC = new THREE.BufferGeometry(); for (const [k, v, n] of [['position', P, 3], ['normal', N, 3], ['color', C, 4], ['aU', U, 3]]) ESC.setAttribute(k, new THREE.Float32BufferAttribute(v, n)); return ESC;
}
// cor da pele de cada personagem (linear), a mesma do rosto
export const PELE = { cowboy: [.50, .30, .205], xerife: [.46, .262, .168], foradalei: [.42, .235, .15], cowgirl: [.56, .35, .255], jaqueta: [.50, .295, .20] };
// braços do personagem: pele, luva, manga e jaqueta com as cores do modelo dele
function braco(ch, jq) {
  const k = ch + '|' + jq; if (geos.has(k)) return geos.get(k); const pele = PELE[ch] || PELE.cowboy, luva = cor(ch, 'luvas'), curta = !jq && cor(ch, 'dobra'), manga = cor(jq ? 'jq_' + jq : ch, 'manga') || [.3, .2, .15], pu = !jq && cor(ch, 'punho') || manga.map(v => v * .72), L = [], esc = manga.map(v => Math.min(1, v * 1.1));
  for (const g of models.get('mao1p')) { const n = g.g, c = n === 'mao' ? !luva && pele : n === 'luva' || n === 'canoluva' ? luva : n === 'manga' ? !curta && esc : n === 'punho' ? !curta && pu : n === 'botao' ? !curta && [.7, .6, .42] : n === 'curta' ? curta && esc : n === 'dobra' ? curta : null; if (c) L.push([g, c, jq && jq !== 'guarda_po' && !['mao', 'canoluva', 'luva'].includes(n) && n !== 'botao' ? 175 * 257 : 0]); }
  // a pele que a manga cobre não entra: com o punho dobrado ela furava o pano
  const zp = models.get('mao1p').filter(g => L.some(l => l[0] === g) && (g.g === 'punho' || g.g === 'dobra')).reduce((m, g) => { for (let i = 0; i < g.n; i++) m = Math.min(m, g.p[i * 3 + 2] / g.e); return m; }, 9) + .03;
  for (const l of L) { const g = l[0], I = []; for (let i = 0; i < g.n; i += 3) if (g.g !== 'mao' && g.g !== 'luva' || Math.min(g.p[i * 3 + 2], g.p[i * 3 + 5], g.p[i * 3 + 8]) / g.e < zp) I.push(i, i + 1, i + 2); l[3] = I; }
  const n = L.reduce((s, l) => s + l[3].length, 0), P = new Float32Array(n * 6), N = new Int8Array(n * 8), C = new Uint16Array(n * 8), U = new Float32Array(n * 6), SI = new Uint8Array(n * 8), SW = new Uint8Array(n * 8); let o = 0;
  for (const s of [1, -1]) for (const [g, c, al, I] of L) { for (let i = 0; i < I.length; i++) { const j = I[s > 0 ? i : i - i % 3 + 2 - i % 3], q = o + i; for (let a = 0; a < 3; a++) { const f = a ? 1 : s; P[q * 3 + a] = g.p[j * 3 + a] / g.e * f; N[q * 4 + a] = g.nr[j * 4 + a] * f; C[q * 4 + a] = Math.min(65535, g.c[j * 4 + a] * c[a]); } C[q * 4 + 3] = al || g.c[j * 4 + 3]; if (g.u) { U[q * 3] = g.u[j * 2] / 65535; U[q * 3 + 1] = g.u[j * 2 + 1] / 65535; U[q * 3 + 2] = g.l; } for (let a = 0; a < 4; a++) { SW[q * 4 + a] = g.sw ? g.sw[j * 4 + a] : a ? 0 : 255; SI[q * 4 + a] = (g.si ? g.si[j * 4 + a] : 0) + (s > 0 ? 1 : 18); } } o += I.length; }
  const B = new THREE.BufferGeometry(), A = (a, b, c, d) => B.setAttribute(a, new THREE.BufferAttribute(b, c, d)); A('position', P, 3); A('normal', N, 4, true); A('color', C, 4, true); A('aU', U, 3); A('skinIndex', SI, 4); A('skinWeight', SW, 4, true); geos.set(k, B); return B;
}
// ossos: 0 raiz; de cada lado: antebraço, mão e 5 dedos de 3 juntas
const OSSOS = [[-1, 0, 0, 0]]; for (const s of [1, -1]) { const b = OSSOS.length; OSSOS.push([0, 0, 0, 0], [0, 0, 0, 0]); for (const d of DEDOS) { const u = V(...d.d).normalize(); OSSOS.push([b + 1, d.o[0] * s, d.o[1], d.o[2]]); for (let j = 0; j < 2; j++) OSSOS.push([OSSOS.length - 1, u.x * d.l[j] * s, u.y * d.l[j], u.z * d.l[j]]); } }
const espQ = (q, s) => s > 0 ? q : q.set(q.x, -q.y, -q.z, q.w);
const PG = {}; for (const k in PEGA) { const [p, e, d] = PEGA[k]; PG[k] = { p: V(...p), q: qe(...e), d }; }
// ponta da pinça (entre polegar e indicador) no espaço da mão
const ponta = (d, i) => { const D = DEDOS[i], u = V(...D.d).normalize(), a = d[i], q = i < 4 ? Q().setFromAxisAngle(X, a[3] || 0).multiply(t1.setFromAxisAngle(Y, a[0])) : qe(a[0], a[1], a[2]), p = V(...D.o); for (let k = 0; k < 3; k++) { if (k) q.multiply(t1.setFromAxisAngle(i < 4 ? Y : EIXO, i < 4 ? a[k] : a[2 + k])); p.addScaledVector(a1.copy(u).applyQuaternion(q), D.l[k] - (k === 2 ? .004 : 0)); } return p; };
const PINCA = ponta(G.pinca, 0).add(ponta(G.pinca, 4)).multiplyScalar(.5);

// mão presa a uma peça, para quem é visto de fora: devolve o punho e o giro do osso da mão
const VIRA = Q().setFromAxisAngle(X, Math.PI / 2); export const naPeca = (nome, P, R) => { const g = PG[nome]; return [g.p.clone().applyQuaternion(R).add(P), R.clone().multiply(g.q).multiply(VIRA)]; };
// cada faixa tem o próprio pedaço visível, mas os dados na placa são os mesmos
export const geoFaixa = () => { const o = itemGeo('enfaixe'), g = new THREE.BufferGeometry(); for (const k in o.attributes) g.setAttribute(k, o.attributes[k]); g.boundingBox = o.boundingBox; g.boundingSphere = o.boundingSphere; return g; };
// coice de cada arma: quanto o cano sobe (rad), quanto recua (m), quanto torce, e a pressa com que volta
const COICE = { rev: { sobe: .40, recua: .052, gira: .10, w: 19 }, winchester: { sobe: .15, recua: .058, gira: .05, w: 17 }, escopeta: { sobe: .27, recua: .085, gira: .07, w: 13.5 } };
export class Maos {
  constructor(char, hat, { jacket = '' } = {}) {
    this.group = new THREE.Group(); this.mesh = skinned(braco(char, jacket.split('-')[0]), OSSOS, MAOOSSO); this.mesh.castShadow = true; this.group.add(this.mesh); this.held = new THREE.Mesh(itemGeo('cantil'), MAOMAT); this.held.visible = false; this.held.frustumCulled = false; this.held.castShadow = this.held.receiveShadow = true; this.group.add(this.held); this.faixa = new THREE.Mesh(geoFaixa(), MAOMAT); this.faixa.visible = false; this.faixa.frustumCulled = false; this.faixa.castShadow = this.faixa.receiveShadow = true; this.group.add(this.faixa); this.arma = new ArmaViva(this.group, true, MAOOSSO);
    this.t = 0; this.ph = 0; this.b = { ads: 0, run: 0, down: 0 }; this.gp = V(.2, -.5, -.3); this.gq = Q(); this.H = [1, -1].map(s => ({ s, p: V(s * .3, -.6, -.2), q: Q(), ip: V(), iq: Q(), d: G.solta.map(a => [...a]), k: '', an: V(s * .36, -.44, .04) })); this.primeiro = true; this.kA = 0; this.rolo = 0;
  }
  // põe a mão: P e R no espaço da câmera; R já no lado certo; ped: gesto; an: de onde vem o cotovelo; k: troca de gesto (suaviza)
  mao(i, P, R, ped, an, k, dt, vel = 22) {
    const h = this.H[i], S = this.mesh.skeleton.bones, s = h.s, b = i ? 18 : 1; if (h.k !== k) { h.ip.copy(h.p).sub(P); h.iq.copy(R).invert().premultiply(h.q); if (!i && h.k === 'monta') { h.ip.set(0, 0, 0); h.iq.identity(); } h.k = k; } if (this.primeiro) { h.ip.set(0, 0, 0); h.iq.identity(); } const f = Math.exp(-13 * dt); h.ip.multiplyScalar(f); h.iq.slerp(t1.identity(), 1 - f); h.p.copy(P).add(h.ip); h.q.copy(h.iq).multiply(R);
    h.an.x = damp(h.an.x, an[0], 9, dt); h.an.y = damp(h.an.y, an[1], 9, dt); h.an.z = damp(h.an.z, an[2], 9, dt); const v = this.primeiro ? 1e3 : vel; for (let f = 0; f < 5; f++) for (let j = 0; j < h.d[f].length; j++) h.d[f][j] = damp(h.d[f][j], ped[f][j] ?? 0, v, dt);
    const m = S[b + 1]; m.position.copy(h.p); m.quaternion.copy(h.q); const z = a1.copy(h.an).sub(h.p).normalize(), x = a2.set(1, 0, 0).applyQuaternion(h.q), y = a3.crossVectors(z, x); if (y.lengthSq() < .05) y.set(0, 1, 0).applyQuaternion(h.q); y.normalize(); x.crossVectors(y, z); const w = a4.set(0, 0, 1).applyQuaternion(h.q), dobra = clamp(w.dot(z), -1, 1); S[b].quaternion.setFromRotationMatrix(M4.makeBasis(x, y, z)); S[b].position.copy(h.p).addScaledVector(w, .004 * (1 - dobra));
    for (let f = 0; f < 5; f++) { const a = h.d[f], q = S[b + 2 + f * 3].quaternion; if (f < 4) q.setFromAxisAngle(X, a[3]).multiply(t1.setFromAxisAngle(Y, a[0])); else qe(a[0], a[1], a[2], q); espQ(q, s); for (let j = 1; j < 3; j++) espQ(S[b + 2 + f * 3 + j].quaternion.setFromAxisAngle(f < 4 ? Y : EIXO, f < 4 ? a[j] : a[2 + j]), s); }
  }
  // mão presa a uma peça com transformação (P, R): devolve punho e giro
  em(nome, s, P, R, p, q) { const g = PG[nome]; p.copy(g.p); p.x *= s; p.applyQuaternion(R).add(P); espQ(q.copy(g.q), s).premultiply(R); return g.d; }
  // faixa no antebraço esquerdo: w de 0 a 1 é quanto já foi enrolado; a grossura segue a manga de cada personagem
  enrola(w, k) {
    const F = this.faixa, h = this.H[1]; if (k < .2 || w < .01) { F.visible = false; return; } const G = this.mesh.geometry, z = a1.copy(h.an).sub(h.p).normalize();
    if (!G.userData.rf) { const P = G.attributes.position, S = G.attributes.skinIndex; let m = .03; for (let i = 0; i < P.count; i++) if (S.getX(i) === 18 && P.getZ(i) > .07 && P.getZ(i) < .14) m = Math.max(m, Math.hypot(P.getX(i), P.getY(i))); G.userData.rf = m; }
    F.visible = true; F.position.copy(h.p).addScaledVector(z, .135); F.quaternion.setFromUnitVectors(Y, z); const r = G.userData.rf / .0495; F.scale.set(r, 1, r); const n = F.geometry.attributes.position.count / 3; F.geometry.setDrawRange(0, Math.round(n * w) * 3);
  }
  // escovando o cavalo: a direita passa a escova no pelo em braçadas compridas, a esquerda apoia no cavalo
  escovar(u, P, R, H, HR, L, LR, dt) {
    this.arma.some(); this.held.visible = true; if (this.itB !== 'escova') { this.held.geometry = geoEscova(); this.itB = 'escova'; } this.itA = ''; const io = pico(0, .10, .90, 1, u), f = (u * 4) % 1, vai = f < .68 ? smooth(0, .68, f) : 1 - smooth(.68, 1, f), solta = f < .68 ? 0 : sen((f - .68) / .32 * Math.PI);
    P.set(-.19 + vai * .44, -.02 - vai * .15 + solta * .05, -.62 + solta * .09); qe(Math.PI / 2 - .06, 0, -.30 + vai * .22, R); P.lerp(a5.set(.30, -.56, -.30), 1 - io); this.held.position.copy(P); this.held.quaternion.copy(R);
    HR.copy(R).multiply(qe(0, 0, Math.PI / 2, t2)).multiply(qe(.10, 0, 0, t1)); H.set(0, .052, .085).applyQuaternion(R).add(P); this.mao(0, H, HR, G.escova, [.42, -.42, .02], 'escova', dt, 26);
    qe(.25, .55, -.10, LR); L.set(-.27, -.17, -.52).lerp(a5.set(-.30, -.56, -.25), 1 - io); this.mao(1, L, LR, G.tapa, [-.38, -.48, .02], 'apoia', dt);
  }
  // carnear o coelho: ajoelha, segura o bicho com a esquerda, dá quatro cortes compridos, limpa a lâmina, ergue a carne e guarda no bolso
  carneia(u, act, P, R, H, HR, L, LR, dt, S1, S2) {
    this.arma.some(); const B = this.bicho ||= (() => { const m = new THREE.Mesh(geoCoelho(0), MAOMAT); m.frustumCulled = false; this.group.add(m); return m; })(), C = this.carne ||= (() => { const m = new THREE.Mesh(itemGeo('bife'), MAOMAT); m.frustumCulled = false; this.group.add(m); return m; })(); B.geometry = geoCoelho(act.cor || 0);
    const chega = smooth(.03, .17, u), corte = clamp((u - .24) / .40, 0, 1), vale = smooth(.20, .26, u) * smooth(.68, .63, u), q = corte * 4, f = q - Math.floor(Math.min(3.999, q)), puxa = smooth(.12, .72, f), volta = smooth(.74, 1, f), t = this.t, mexe = Math.sin(f * Math.PI) * vale, sobe = smooth(.69, .80, u), bolso = smooth(.83, .95, u), limpa = smooth(.64, .69, u) * smooth(.82, .74, u);
    // o bicho deitado de lado, que cede um pouco a cada corte
    const bx = -.005, by = -.190 - (1 - chega) * .42, bz = -.585; const sai = smooth(.665, .76, u); B.visible = u > .03 && u < .765; B.position.set(bx + mexe * .004 + sai * .10, by - mexe * .008 - sai * .34, bz + puxa * (1 - volta) * vale * .010); B.quaternion.copy(qe(.05, 1.42, 1.32 + mexe * .05, t1)); B.scale.setScalar(.80);
    // faca: desce perto do pescoço e corta puxando para o corpo, mudando de lugar a cada vez
    const passo = Math.min(3, Math.floor(q)), px = .075 - passo * .030; P.set(.30, -.50, -.28).lerp(a5.set(.20, -.10, -.46), chega); qe(-1.05, .35, .25, R); const w = vale, serra = sen(f * 12.566) * (1 - volta) * smooth(.05, .2, f); /* lâmina atravessada, fio para baixo: serra duas vezes enquanto desce */ a1.set(-.90, -.16 - mexe * .10, -.30 + passo * .05).normalize(); a2.set(0, .80, .60); a2.addScaledVector(a1, -a2.dot(a1)).normalize(); t2.setFromRotationMatrix(M4.makeBasis(a3.crossVectors(a1, a2), a1, a2)); const ty = -.088 - smooth(.05, .74, f) * .050 * (1 - volta); a5.set(px - .03, ty, -.555).addScaledVector(a1, -.155 + serra * .045); P.lerp(a5, w); R.slerp(t2, w);
    if (limpa > 0) { P.lerp(a5.set(.155 + sen(t * 13) * .012, -.175 + cos(t * 13) * .010, -.40), limpa); R.slerp(qe(-.55, .95, .75 + sen(t * 13) * .10, t2), limpa); } const guarda = smooth(.80, .92, u); P.lerp(a5.set(.34, -.56, -.20), guarda); R.slerp(qe(-2.6, .2, .1, t2), guarda);
    this.held.visible = guarda < .98; if (this.itB !== 'faca') { this.held.geometry = geoFaca(); this.itB = 'faca'; } this.itA = ''; this.held.scale.setScalar(1); this.held.position.copy(P); this.held.quaternion.copy(R); const d = this.em('faca', 1, P, R, H, HR); this.mao(0, H, HR, d, S1, 'faca', dt, 34);
    // esquerda: palma firme no lombo; depois junta os dedos na carne, ergue, confere e leva ao bolso
    L.set(-.34, -.56, -.26).lerp(a5.set(-.150, -.108 - mexe * .008, -.490), chega); qe(-.72, -.62, .78 + mexe * .05, LR); const pega = smooth(.66, .72, u); L.lerp(a5.set(-.075, -.155, -.44), pega); LR.slerp(qe(-.25, -.45, 1.25, t2), pega); L.lerp(a5.set(-.085, -.110 + sen(t * 2.1) * .003, -.40), sobe); LR.slerp(qe(.30, -.28, 1.42 + sen(u * 60) * .03, t2), sobe); L.lerp(a5.set(-.335, -.50, -.20), bolso); LR.slerp(qe(-1.1, -.15, 1.1, t2), bolso);
    C.visible = u > .69 && bolso < .97; if (C.visible) { const e = smooth(.69, .74, u); C.quaternion.copy(LR).multiply(qe(.2, 1.3, -1.35, t2)); C.position.set(-.012, -.030, -.100); C.position.x *= -1; C.position.applyQuaternion(LR).add(L); C.scale.setScalar(.35 + .55 * e); }
    this.mao(1, L, LR, pega > .5 ? G.pinca : G.empurra, S2, pega > .5 ? 'carne' : 'bicho', dt, 20);
  }
  toca(n) { this.som?.(n); }
  marca(u, L) { const a = this.uM ?? 0; for (const [t, n] of L) if (a < t && u >= t) this.toca(n); this.uM = u; }
  update(dt, p) {
    const s = this.b, k0 = this.primeiro ? 1e3 : 1; this.t += dt; const t = this.t, act = p.act, seg = SEG[act?.k], k = seg ? 'throw' : act?.k; let u = act ? clamp(act.t / act.d, 0, 1) : 0; s.ads = damp(s.ads, p.ads ? p.ads : 0, 15 * k0, dt); s.run = damp(s.run, p.run && !act ? 1 : 0, 8 * k0, dt); s.down = damp(s.down, p.down ? 1 : 0, 7 * k0, dt);
    const sp = p.speed || 0; this.ph += dt * (sp < .1 ? 0 : 4.2 + sp * 1.55); const ph = this.ph; this.A = damp(this.A || 0, clamp(sp / 5, 0, 1.2), 8, dt); const solto = 1 - s.ads * .88, bw = this.A * solto; this.sx = damp(this.sx || 0, clamp(p.swayX || 0, -.05, .05), 18, dt); this.sy = damp(this.sy || 0, clamp(p.swayY || 0, -.05, .05), 18, dt);
    // balanço do passo em oito, respiração e atraso do mouse, comuns a tudo o que está nas mãos
    const bx = sen(ph * .5) * .013 * bw + sen(t * .9) * .0016 * solto - this.sx * solto, by = -Math.abs(cos(ph * .5)) * .013 * bw + sen(t * 1.55) * .0024 * solto - this.sy * solto, kick = p.kick || 0, tiro = kick > this.kA + .25; this.kA = kick; const S1 = [.37, -.43, .06], S2 = [-.36, -.44, .04], P = V(), R = Q(), L = V(), LR = Q(), H = V(), HR = Q(), fora = (i, x = .26) => this.mao(i, H.set(i ? -x : x, -.62, -.12), HR.identity(), G.solta, i ? S2 : S1, 'fora', dt);
    this.faixa.visible = false; const fecha = () => { this.primeiro = false; }; this.naRedea = 0;
    // a cavalo, a mão esquerda livre segura as rédeas
    const esq = () => { const r = p.redea; if (!r) return fora(1); this.naRedea = 1; LR.copy(r.q).multiply(qe(.3, -.3, -.12, t2)); L.set(.022, .002, -.074).applyQuaternion(LR); L.subVectors(r.p, L); const e = a4.set(-.3, -.36, .5).applyQuaternion(r.q).add(r.p); this.mao(1, L, LR, G.redea, [e.x, e.y, e.z], 'redea', dt); }; if (k !== 'reload') this.uM = 0;
    if (s.down > .4) { // caído: uma mão no ferimento, a outra puxa o corpo
      this.arma.some(); this.held.visible = false; const m = sp > .15 ? 1 : 0, e = sen(t * 3.4), r = sen(t * 2.3) * .006; this.mao(0, H.set(.12, -.215 + r, -.38), qe(-.5, 1.05, -.9, HR), G.solta, [.4, -.4, .05], 'caido', dt); this.mao(1, m ? L.set(-.2, -.2 + Math.max(0, e) * .05, -.46 + e * .13) : L.set(-.05, -.235 + r, -.38), m ? qe(-.25, -.1, 1.3, LR) : qe(-.4, -1.05, .95, LR), m ? G.aberta : G.solta, S2, 'caido' + m, dt); return fecha();
    }
    if (p.monta) { // montando: uma mão no pito da sela, a outra na patilha; somem quando a sela passa para trás da vista
      this.arma.some(); this.held.visible = false; const M = p.monta; for (const i of [0, 1]) { const g = i ? -1 : 1, w = M.p[i], b = Math.min(smooth(-.10, -.24, w.z), smooth(.95, .72, w.length())) * M.k, e = H.set(g * .30, -.62, -.16); HR.copy(M.q).multiply(qe(i === M.perto ? -.15 : -.45, g * .35, g * 1.35, t2)); e.lerp(a4.set(g * -.03, 0, i === M.perto ? -.095 : -.05).applyQuaternion(HR).negate().add(w), b); this.mao(i, e, HR, i === M.perto ? G.punho : G.empurra, [e.x * .7 + g * .22, e.y - .42, e.z + .30], 'monta', dt); } return fecha();
    }
    const item = k === 'drink' ? 'cantil' : k === 'bandage' ? 'bandagem' : k === 'come' ? 'bife' : k === 'throw' && u < .52 ? seg || 'dinamite' : null;
    if (item) {
      this.arma.some(); this.held.visible = true; if (this.itA !== item) { this.held.geometry = itemGeo(item); this.itA = item; this.itB = item; } const io = smooth(0, .16, u) * smooth(1, .88, u), nome = PG[item] ? item : 'dinamite'; let le = null;
      if (seg) { if (item === 'dinamite') P.set(.2 + bx, -.25 + by, -.62); else P.set(.17 + bx, -.185 + by, -.5); qe(-.12, .35, -.1, R); const e = this.entra = Math.min(1, (this.entra || 0) + dt * 4); P.y -= (1 - e) ** 2 * .3; if (item === 'bife') qe(.5, .4, .1, R); if (item === 'cantil') P.set(.15 + bx, -.17 + by, -.58 - (1 - e) * .1); }
      else if (k === 'come') { const g = dentada(u), n = g.n ? 'bife_m' + g.n : 'bife'; if (this.itB !== n) { this.itB = n; this.held.geometry = itemGeo(n); }
        P.set(.075, -.195, -.41); qe(.62 + g.mastiga * .012, .32, .04, R); qe(.34, .10, .0, t2); H.set(.0, -.098, -.115).sub(L.set(0, .02, .084).applyQuaternion(t2)); P.lerp(H, g.b); R.slerp(t2, g.b); P.add(L.set(.02, -.03, -.03).multiplyScalar(g.p)); R.multiply(qe(-g.p * .22, 0, g.p * .10, t2)); P.y += g.mastiga * .0015; P.lerp(L.set(.30, -.55, -.33), 1 - g.io); }
      else if (k === 'drink') { const g = gole(u), n = g.aberto ? 'cantil_aberto' : 'cantil'; if (this.itB !== n) { this.itB = n; this.held.geometry = itemGeo(n); }
        P.set(.045, -.175, -.43); qe(.22, -.30, .05, R); const th = 1.24 + g.vira * .62 + g.g * .05; qe(th, .05, .03, t2); H.set(.004, -.118 - g.g * .004, -.112).sub(L.set(0, .10, 0).applyQuaternion(t2)); P.lerp(H, g.boca); R.slerp(t2, g.boca); P.lerp(L.set(.28, -.52, -.36), 1 - g.io); P.x += g.gira * (1 - g.boca) * .002;
        if (g.tampa > .01) le = () => { a1.set(0, .122, 0).applyQuaternion(R).add(P); const q = qe(-.55, -.25 - g.gira * .9, 1.15 - g.gira * .5, LR), pz = a3.copy(PINCA); pz.x *= -1; L.copy(a1).sub(pz.applyQuaternion(q)); L.y += smooth(.165, .2, u) * .03; L.x -= smooth(.165, .22, u) * .05; L.lerp(H.set(-.28, -.52, -.25), 1 - g.tampa); this.mao(1, L, LR, G.pinca, S2, 'tampa', dt); }; }
      else if (k === 'bandage') { // o rolo dá voltas no antebraço esquerdo, que fica atravessado na frente; a faixa aparece volta a volta
        const g = enfaixa(u), E = EB.set(-.34, -.33, -.24), W = L.set(.085, -.135, -.455).lerp(a4.set(-.18, -.52, -.25), 1 - g.braco); qe(.12, -1.15 - g.puxa * .06, .45, LR); W.x -= g.puxa * .006; const w3 = W.clone(), q3 = LR.clone(); le = () => { this.mao(1, w3, q3, G.punho, [E.x, E.y, E.z], 'enfaixa', dt); this.enrola(g.w, g.braco); };
        const ax = a1.copy(E).sub(w3).normalize(), c = a2.copy(w3).addScaledVector(ax, .065 + g.w * .115), s1 = a3.set(0, 1, 0).addScaledVector(ax, -ax.y).normalize(), s2 = a4.crossVectors(ax, s1), v = g.volta + .9, rr = .112 + g.puxa * .05; P.copy(c).addScaledVector(s1, cos(v) * rr).addScaledVector(s2, sen(v) * rr * .85 ); H.set(.86, -.42, .30).applyAxisAngle(a1, sen(v + .6) * .38); H.addScaledVector(a1, -H.dot(a1)).normalize(); R.setFromRotationMatrix(M4.makeBasis(H, a1.negate(), a5.crossVectors(H, a1))); P.lerp(L.set(.30, -.52, -.28), 1 - g.io); }
      else { const w = smooth(0, .3, u), r = smooth(.3, .5, u); P.set(.18, -.2, -.48).lerp(L.set(.24, .03, -.3), w).lerp(L.set(.12, .06, -.6), r); qe(-.1 + w * .7 - r * 1.5, .3, -.1, R); }
      this.held.position.copy(P); this.held.quaternion.copy(R); const d = this.em(nome, 1, P, R, H, HR); this.mao(0, H, HR, d, S1, 'item' + item, dt); if (le) le(); else esq(); return fecha();
    }
    if (this.carne) this.carne.visible = false; this.itA = ''; this.entra = 0; this.held.visible = false;
    if (k === 'escova') { this.escovar(u, P, R, H, HR, L, LR, dt); return fecha(); }
    if (k === 'feno' || k === 'curaam' || k === 'entrega') { // tira o feno do bolso e estende na boca do cavalo
      this.arma.some(); this.held.visible = true; const am = k === 'curaam', ca = k === 'entrega'; if (ca && u > .76) this.held.visible = false; if (this.itB !== k) { this.held.geometry = am ? itemGeo('bandagem') : ca ? itemGeo('cantil') : geoFeno(); this.itB = k; } this.itA = ''; const e = smooth(.08, .36, u), v = smooth(.86, 1, u), m = smooth(.42, .55, u) * sen(t * 15) * .006, c = am || ca ? 1 : 1 - smooth(.50, .86, u) * .85; P.set(.30, -.58, -.24).lerp(a5.set(.03 + bx, -.085 + by + m, -.60 - m), e * (1 - v)); if (am) { P.x += cos(u * 26) * .055 * e * (1 - v); P.y += sen(u * 26) * .05 * e * (1 - v); } qe(-.15, .12, .05, R); this.held.position.copy(P); this.held.quaternion.copy(R); this.held.scale.setScalar(Math.max(.05, c));
      HR.copy(R).multiply(qe(0, 0, -Math.PI / 2, t2)).multiply(qe(0, -.22, 0, t1)); H.set(-.005, -.020, .085).applyQuaternion(R).add(P); this.mao(0, H, HR, G.tapa, S1, 'feno', dt); fora(1); return fecha();
    } this.held.scale.setScalar(1);
    if (this.bicho) this.bicho.visible = false;
    if (k === 'carneia') { this.carneia(u, act, P, R, H, HR, L, LR, dt, S1, S2); return fecha(); }
    if (k === 'faca' || k === 'facada') { // empunhada como um martelo, com a lâmina para a frente; a facada recolhe e entra reta
      this.arma.some(); this.held.visible = true; if (this.itB !== 'faca') { this.held.geometry = geoFaca(); this.itB = 'faca'; } const e = this.entraF = Math.min(1, (this.entraF || 0) + dt * 5), q = k === 'facada', A = q ? pico(0, .24, .26, .40, u) : 0, B = q ? smooth(.24, .40, u) * (1 - smooth(.52, 1, u)) : 0;
      P.set(.175 + bx, -.185 + by, -.44).lerp(L.set(.235, -.17, -.33), A).lerp(L.set(.10, -.150, -.60), B); P.y -= (1 - e) ** 2 * .34; qe(-.82, .30, .16, R); R.slerp(qe(-1.05, .42, .30, t2), A); R.slerp(qe(-1.18, .46, -.10, t2), B); this.held.position.copy(P); this.held.quaternion.copy(R); const d = this.em('faca', 1, P, R, H, HR); this.mao(0, H, HR, d, S1, 'faca', dt, 30); esq(); return fecha();
    } this.entraF = 0;
    if (k === 'bino') { // sobe com as duas mãos até o olho
      this.arma.some(); this.held.visible = true; if (this.itB !== 'bino') { this.held.geometry = geoBino(); this.itB = 'bino'; } const e = smooth(0, .34, act.t); P.set(.02, -.40, -.34).lerp(L.set(0, -.012, -.155), e); qe(-Math.PI / 2 - .5 * (1 - e), 0, 0, R); this.held.position.copy(P); this.held.quaternion.copy(R);
      for (const i of [0, 1]) { const g = i ? -1 : 1; H.set(g * .078, -.052, .052).add(P); this.mao(i, H, qe(.45, g * .34, g * -.95, HR), G.ninho, i ? S2 : S1, 'bino', dt, 30); } return fecha();
    }
    if (k === 'throw') { this.arma.some(); const r = smooth(.6, 1, u); this.mao(0, H.set(.12, .02, -.52).lerp(L.set(.3, -.55, -.2), r), qe(-.5 - r * .4, .5, .2, HR), G.aberta, S1, 'solto', dt); esq(); return fecha(); }
    if (k === 'revive') { this.arma.some(); const e = Math.abs(sen(u * 40)) * .045, i = smooth(0, .05, u); this.mao(0, H.set(.055, -.14 - e - (1 - i) * .3, -.44), qe(-.75, .55, -.75, HR), G.empurra, S1, 'rev', dt); this.mao(1, L.set(-.05, -.165 - e - (1 - i) * .3, -.43), qe(-.75, -.6, .75, LR), G.empurra, S2, 'rev', dt); return fecha(); }
    if (k === 'mapa') { this.arma.some(); for (const i of [0, 1]) { const g = i ? -1 : 1; this.mao(i, H.set(g * .4, -.2, -.4), qe(.35, g * .35, g * -.35, HR), G.folha, [g * .5, -.6, -.1], 'mapa', dt); } return fecha(); }
    if (!p.weapon) { this.arma.some(); fora(0); esq(); return fecha(); }
    // ---- arma na mão ----
    const wt = p.wt, rv = wt === 'rev', esc = wt === 'escopeta', ar = this.arma, tr = ar.k; ar.troca(p.weapon, wt, p.skin); if (tr !== ar.k) this.tr = 0; const mag = PENTE[wt], rec = k === 'reload', tem = rec ? act.tem ?? 0 : mag, n = rec ? clamp(act.n ?? mag - tem, 1, rv ? 6 : esc ? 2 : 30) : 0, C = rec ? recarga(wt, u, n) : null, io = C ? C.io : 0;
    let lev = 0; if (k === 'cycle' && !rv && !esc) lev = pico(.2, .4, .46, .68, u); if (C?.al !== undefined) lev = C.al; const ads = s.ads * (1 - io);
    if (rv) P.set(.165, -.165, -.50); else if (esc) P.set(.165, -.18, -.50); else P.set(.165, -.18, -.50); qe(0, rv ? .05 : .035, 0, R); L.set(0, rv ? -.0748 : esc ? -.0775 : -.0842, rv ? -.48 : -.41); P.lerp(L, ads); R.slerp(t1.set(rv ? -.0025 : esc ? -.0008 : .0047, 0, 0, 1), ads); P.x += bx; P.y += by; R.multiply(qe(this.sy * 1.2 * solto, -this.sx * 1.3 * solto, -this.sx * 1.1 * solto + sen(ph * .5) * .02 * bw, t2));
    if (s.run > .01) { const r = s.run * (1 - ads); P.lerp(rv ? L.set(.19 + bx * 1.6, -.235 + by * 1.8, -.46) : L.set(.04 + bx * 1.6, -.2 + by * 1.8, -.40), r); R.slerp(rv ? qe(.75 + sen(ph) * .05, .2, .1, t2) : qe(.1 + sen(ph) * .03, .95, .22, t2), r); }
    // coice: sobe e recua na hora e volta macio
    { const c = COICE[wt] || COICE.rev, M = this.mol ||= { x: new Mola(18), y: new Mola(13, .5), z: new Mola(18, .7), g: new Mola(14, .5), d: new Mola(15, .5) }, r = Math.random; if (tiro) { const m = 1 - s.ads * .5, n = .88 + r() * .24, l = r() < .7 ? 1 : -1; M.x.w = M.z.w = c.w; M.x.bate(c.sobe * m * n); M.z.bate(c.recua * (1 - s.ads * .25) * n); M.y.bate(c.sobe * .07 * m); M.g.bate(c.gira * m * (l * .6 + r() * .6)); M.d.bate(c.gira * .35 * m * (r() * 2 - 1)); }
      const x = M.x.passo(dt); R.multiply(qe(x, M.d.passo(dt), M.g.passo(dt), t2)); P.add(L.set(M.d.x * .12, M.y.passo(dt) + x * .03, M.z.passo(dt))); }
    let giro = 0; if (rv) giro = k === 'draw' ? smooth(.22, .92, u) : (p.spin ?? 1) < 1 && !rec && (p.ads || 0) < .5 ? smooth(.0, 1, p.spin) : 0; // mirando, a arma não gira no dedo: taparia o alvo do próximo tiro
    if (k === 'draw') { const w = 1 - smooth(0, rv ? .5 : .85, u); P.addScaledVector(L.set(rv ? .05 : .02, -.3, rv ? .12 : .05), w); R.multiply(qe(rv ? -.9 * w : .7 * w, rv ? 0 : .5 * w, 0, t2)); }
    if (C) this.recarrega(C, wt, u, n, P, R);
    else { if (lev > 0) { P.add(L.set(-.01, -.012, .015).multiplyScalar(lev)); R.multiply(qe(lev * .1, lev * .04, lev * .16, t2)); } }
    if (!C && rv && !giro) { const a = pico(.1, .19, .24, .34, ar.tS); this.eng = a; R.multiply(qe(a * .05, 0, 0, t2)); } else this.eng = 0;
    // giro no dedo em volta do guarda-mato
    const AP = ar.m.position, AQ = ar.m.quaternion; AP.copy(P); AQ.copy(R); if (giro > 0 && giro < 1) { const pv = L.set(0, -.004, -.05); AQ.multiply(t2.setFromAxisAngle(X, giro * Math.PI * 2)); AP.add(a1.copy(pv).applyQuaternion(R)).sub(pv.applyQuaternion(AQ)); }
    this.held.position.copy(AP); this.held.quaternion.copy(AQ);
    ar.posa(dt, { R: C, u, n, tem, tiro, lev, saca: k === 'draw' ? u : 1 });
    // mão direita
    const dir = rv ? 'rev' : wt; let d = this.em(dir, 1, P, R, H, HR), kd = 'arma' + ar.k, an = S1;
    if (giro > 0 && giro < 1) { const g = pico(0, .15, .8, 1, giro); d = G.gira; H.add(L.set(.016, -.012, .012).multiplyScalar(g).applyQuaternion(R)); kd = 'gira'; }
    else if (lev > 0) { const pv = L.set(0, .006, -.122), q = t2.setFromAxisAngle(X, lev * .92); H.copy(PG.winchester.p).sub(pv).applyQuaternion(q).add(pv).applyQuaternion(R).add(P); HR.copy(R).multiply(q).multiply(PG.winchester.q); kd = 'arma' + ar.k; }
    if (this.eng > .01) { d = d.slice(); d[4] = d[4].map((v, i) => v + [.35, -.25, 0, -.1, -.1][i] * this.eng); }
    if (rv && !C && ar.tS < .09) { d = d.slice(); d[0] = [d[0][0] + .06, d[0][1] + .2, d[0][2] + .1, d[0][3] || 0]; }
    this.maoD = { d, kd, an }; if (C && wt === 'winchester') this.balaDir(C, u, P, R, H, HR, dt); else this.mao(0, H, HR, d, an, kd, dt, kd === 'gira' ? 30 : 22);
    // mão esquerda
    if (C && wt !== 'winchester') this.balaEsq(C, wt, u, n, tem, P, R, dt);
    else if (k === 'pickup') this.mao(1, L.set(-.08, -.36 + pico(0, .4, .5, 1, u) * .12, -.5), qe(-.5, -.3, .9, LR), G.solta, S2, 'pega', dt);
    else if (k === 'whistle') { const w = pico(0, .25, .75, 1, u); this.mao(1, L.set(-.17, -.5, -.3).lerp(H.set(-.075, -.215, -.27), w), qe(1.1, -.2, .5, LR), G.pinca, S2, 'assobio', dt); }
    else if (k === 'bate') { // dois tapinhas no pescoço: a palma encosta no pelo, presa ao cavalo
      const r = p.redea, e = pico(0, .2, .84, 1, u), g = Math.max(0, cos((u - .28) * Math.PI * 2 / .30)) ** .8 * smooth(.14, .28, u) * smooth(.80, .68, u); if (r) { LR.copy(r.q).multiply(qe(-.34, -.30, -.62, t2)); L.set(.005 - (1 - g) * .09, -.075 + (1 - g) * .085, -.14).applyQuaternion(r.q).add(r.p); const c = a4.set(-.34, -.40, .42).applyQuaternion(r.q).add(r.p); L.lerp(H.set(-.24, -.5, -.2), 1 - e); this.mao(1, L, LR, G.tapa, [c.x, c.y, c.z], 'bate', dt, 26); } else this.mao(1, L.set(-.24, -.5, -.2).lerp(H.set(-.1, -.3 - g * .07, -.56), e), qe(-.34, -.3, -.62, LR), G.tapa, S2, 'bate', dt);
    }
    else if (!rv) { const e = this.em(esc ? 'fusteEsc' : 'fuste', -1, P, R, L, LR); this.mao(1, L, LR, e, [-.34, -.46, .0], 'fuste' + ar.k, dt); }
    else esq(); fecha();
  }
  // onde a arma fica em cada fase da recarga
  recarrega(C, wt, u, n, P, R) {
    const L = a4, tr = C.on ? pico(.3, .5, .6, .8, C.f) : 0;
    if (wt === 'rev') {
      P.lerp(L.set(.075, -.16, -.50), C.io); R.slerp(qe(.05, .0, .10, t2), C.io); P.add(L.set(.01, .01, -.01).multiplyScalar(C.sobe)).add(L.set(.01, .022, .01).multiplyScalar(C.desce)); R.multiply(qe(C.sobe * .85 - C.desce * .38 + tr * .02, C.desce * .62, -C.sobe * .15 - C.desce * .12 + tr * .02, t2));
      const e = pico(.855, .885, .888, .905, u), g = pico(.895, .915, .925, .98, u); R.multiply(qe(e * .1, 0, e * .5 - g * .42, t2)); P.x += -e * .02 + g * .018; P.y -= g * .006;
      this.marca(u, [[.07, 'rev_abre'], [.175, 'rev_ejeta'], ...Array.from({ length: n }, (_, i) => [C.a + C.slot * (i + .52), 'rev_bala']), [.912, 'rev_fecha']]);
    } else if (wt === 'winchester') {
      P.lerp(L.set(.06, -.18, -.47), C.io); R.slerp(qe(.42, .12, 1.15, t2), C.io); P.y -= tr * .003; R.multiply(qe(tr * .012, 0, tr * .015, t2)); if (C.al > 0) R.multiply(qe(C.al * .1, 0, C.al * .1, t2));
      this.marca(u, [...Array.from({ length: n }, (_, i) => [C.a + C.slot * (i + .5), 'win_bala']), [.885, 'alavanca']]);
    } else {
      P.lerp(L.set(.075, -.18, -.45), C.io); R.slerp(qe(.02, .22, .18, t2), C.io); R.multiply(qe(C.ab * .22 + C.ej * (1 - smooth(.2, .3, u)) * .06 - C.fecha * .1, 0, tr * .015, t2)); P.y += C.fecha * .02 - tr * .004;
      this.marca(u, [[.09, 'esc_abre'], [.18, 'esc_ejeta'], ...Array.from({ length: n }, (_, i) => [C.a + C.slot * (i + .52), 'esc_bala']), [.89, 'esc_fecha']]);
    }
  }
  // revólver e escopeta: a esquerda abre, busca as balas no cinto e encaixa uma por uma
  balaEsq(C, wt, u, n, tem, P, R, dt) {
    const rv = wt === 'rev', ar = this.arma, M = ar.m, an = rv ? [-.33, -.46, -.06] : [-.32, -.44, .02], p = V(), q = Q(), alvo = V(), cinto = V(-.16, -.5, -.26); M.updateMatrixWorld(true);
    const pinca = rv ? qe(0, 0, .82).multiply(qe(.9, .35, .2)) : qe(0, 0, .5).multiply(qe(.55, .35, -.2)); espQ(pinca, -1); const naMao = (r, qg) => { q.copy(R).multiply(qg); a2.copy(PINCA); a2.x *= -1; p.copy(r).applyQuaternion(R).add(P).sub(a2.applyQuaternion(q)); };
    if (C.on || u >= C.a - .07 && u < C.b) { // pinça levando a bala
      const pri = u < C.a, i = pri ? 0 : C.i, f = pri ? 0 : C.f; let j; if (rv) { const e = clamp(6 - tem, 1, 6); j = 6 + ((((e - 1 - Math.min(i, e - 1)) - ar.giro) % 6) + 6) % 6; const jj = 6 + (((i - ar.giro) % 6) + 6) % 6; j = jj; } else j = 7 - Math.min(i, 1); if (!rv && n === 1) j = 7; const b = M.skeleton.bones[j]; b.updateWorldMatrix(true, false); const r = V(...(rv ? [0, 0, 0] : [0, 0, 0])).applyMatrix4(b.matrixWorld); M.worldToLocal(r);
      const ax = V(0, 0, 1); if (!rv) ax.applyQuaternion(M.skeleton.bones[1].quaternion); const rq = rv ? Q() : M.skeleton.bones[1].quaternion.clone(), L = rv ? .046 : .064, vem = pri ? 0 : smooth(0, .3, f), rec = smooth(.62, .82, f), fora = L * (1 - C.entra) * (pri ? 1 : 1) + .035 * (1 - vem) + rec * .05; const lado = (1 - vem) + rec; alvo.copy(r).addScaledVector(ax, fora).add(a1.set(-.022, -.012, 0).multiplyScalar(lado));
      const bala = f < .6; if (bala) { ar.solto(alvo, smooth(-.02, .12, pri ? 1 : i ? f : 1)); ar.m.skeleton.bones[rv ? 12 : 8].quaternion.copy(rq); } a3.copy(alvo).addScaledVector(ax, rv ? -.004 : -.008); if (!bala) a3.copy(r).addScaledVector(ax, .004 + rec * .05).add(a1.set(-.022, -.012, 0).multiplyScalar(rec)); naMao(a3, rq.clone().multiply(pinca)); const v = pri ? smooth(C.a - .07, C.a, u) : 1; if (v < 1) { a1.copy(p); p.lerpVectors(cinto, a1, v); if (bala) ar.m.skeleton.bones[rv ? 12 : 8].position.add(a2.copy(p).sub(a1).applyQuaternion(t1.copy(R).invert())); }
      this.mao(1, p, q, rv ? G.ninho : G.pinca, an, 'pinca', dt, 26);
    } else if (rv && u < C.a) { // abre o tambor, empurra a vareta e vai ao cinto
      const e = smooth(.24, .3, u), c = V(-.055, .025, -.085); naMao(c.add(a1.set(-.02, -.02, -.02)), espQ(qe(.1, .9, -.7), -1)); p.lerp(cinto, e); this.mao(1, p, q, G.empurra, an, 'abre', dt);
    } else if (rv) { p.set(-.3, -.6, -.2); this.mao(1, p, q.identity(), G.solta, an, 'fora', dt); }
    else { const b = M.skeleton.bones[1], pv = V(b.position.x, b.position.y, b.position.z), g = PG.fusteEsc, e = u < C.a ? smooth(.21, .32, u) : 0; p.copy(g.p); p.x *= -1; p.sub(pv).applyQuaternion(b.quaternion).add(pv).applyQuaternion(R).add(P); espQ(q.copy(g.q), -1).premultiply(b.quaternion).premultiply(R); p.lerp(cinto, e); this.mao(1, p, q, e > .3 ? G.pinca : g.d, [-.34, -.46, 0], u < C.a ? 'fuste' + ar.k : 'volta', dt); }
  }
  // winchester: a esquerda segura o fuste e a direita empurra as balas pela portinhola
  balaDir(C, u, P, R, H, HR, dt) {
    const ar = this.arma, { d, kd, an } = this.maoD; if (u < .05 || u >= C.b) { this.mao(0, H, HR, d, an, kd, dt); return; }
    const pri = u < C.a, f = pri ? 0 : C.f, r = V(.019, .031, -.046), q = Q(), p = V(), vem = smooth(0, .3, f), rec = smooth(.62, .85, f), gq = qe(0, .42, 0), ax = V(0, 0, 1).applyQuaternion(gq), alvo = r.clone().addScaledVector(ax, .046 * (1 - C.entra) + .03 * (1 - vem) + rec * .03).add(a1.set(.035, -.012, .02).multiplyScalar((1 - vem) + rec)), bala = f < .6 && u > C.a - .05;
    if (bala) { ar.solto(alvo, C.i ? smooth(.0, .14, f) : 1); ar.m.skeleton.bones[6].quaternion.copy(gq); } a3.copy(alvo).addScaledVector(ax, -.005); q.copy(R).multiply(gq).multiply(qe(.1, -.12, .15)); p.copy(a3).applyQuaternion(R).add(P).sub(a2.copy(PINCA).applyQuaternion(q)); const v = smooth(.05, C.a, u); if (pri) { a1.copy(p); p.lerp(a2.set(.2, -.45, -.28), sen(v * Math.PI) * .8); if (bala) ar.m.skeleton.bones[6].position.add(a2.copy(p).sub(a1).applyQuaternion(t1.copy(R).invert())); } this.mao(0, p, q, G.pinca, [.36, -.42, .05], 'bala', dt, 26);
  }
}
