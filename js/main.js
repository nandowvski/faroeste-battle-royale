// Ponto de partida: carrega o mundo, cuida da tela, do menu, da partida e do laço de quadros.
import { THREE, QL, texturas, SOL, SOLC, TEMPO } from './geo.js';
import { Pos } from './pos.js';
import { World, TOWNS, ARENA } from './world.js';
import { lights, setup, CHARMAT, CHARCOPIA, MAOMAT, MAOOSSO, SOMBRACOPIA, MUNDO, PMF, PMG, sunU } from './render.js'; import { ArmaViva } from './armas.js';
import { loadAssets } from './assets.js';
import { MODEL_FILES, itemGeo, jaqGeo, weaponGeo, hatGeo } from './models.js';
import { Rig, HorseRig } from './anim.js';
import { FX, FUMO } from './fx.js';
import { Papel, PW, PH, medalha } from './mapa.js';
import { Maquete } from './maquete.js';
import { Diag } from './diag.js';
import { audio } from './audio.js';
import { settings, onSettings, saveSettings } from './settings.js';
import { initMenu, nomeTecla } from './menu.js';
import { initHud } from './hud.js';
import { account, semente as sementeDe } from './account.js';
import { CHARS, WEAPONS, AMMO, JACKETS, HATS, REVOLVERS, pele } from './data.js';
import { Jogo } from './jogo.js'; import { Aquece } from './aquece.js'; import { abreTudo } from './assets.js';
import { Jogador } from './jogador.js';
import { Rede } from './rede.js'; import { Nitidez } from './nitidez.js'; import { Tutorial, carregaVozes } from './tutorial.js';
import { clamp, damp, lerp, smooth } from './util.js';
import { Luzes } from './gi.js';
import { Vidros } from './vidro.js';
import { Areia } from './areia.js';
import { Balas } from './balas.js';
import { Moveis, carregaCamadas, carregaMoveis } from './moveis.js';
import { Espelho } from './espelho.js';
import { teclado } from './piano.js';

const TESTE = new URLSearchParams(location.search).get('teste'), $ = id => document.getElementById(id), cv = $('jogo'), G = settings.graficos;
let R; try { const at = { alpha: false, antialias: G.qualidade === 'baixo', powerPreference: 'high-performance', stencil: false }, gl = cv.getContext('webgl2', at); R = new THREE.WebGLRenderer({ canvas: cv, context: gl || undefined, ...at }); } catch { $('ui').innerHTML = '<p style="padding:3rem;color:#f3dcb0;font:600 1.2rem sans-serif">Este navegador não abriu o WebGL 2. Ative a aceleração de hardware nas configurações do navegador e recarregue a página.</p>'; throw new Error('sem WebGL'); }
setup(R); R.autoClear = false; R.info.autoReset = false;
const S = new THREE.Scene(), F = new THREE.Scene(), cam = new THREE.PerspectiveCamera(60, 1, .08, 3800), camF = new THREE.PerspectiveCamera(58, 1, .02, 8); S.fog = new THREE.Fog(0xc4b4be, 300, 3200);
const L = lights(S, 2048, 60), LF = { hemi: new THREE.HemisphereLight(0xd4def0, 0xc89a70, 1.7), sun: new THREE.DirectionalLight(0xffd9a4, 2.6) }; F.add(LF.hemi, LF.sun, LF.sun.target); LF.sun.target.position.set(.02, -.2, -.45); LF.sun.shadow.mapSize.set(1024, 1024); Object.assign(LF.sun.shadow.camera, { left: -.75, right: .75, top: .75, bottom: -.75, near: .3, far: 3.4 }); LF.sun.shadow.bias = -.0012; LF.sun.shadow.normalBias = .0016; LF.sun.shadow.radius = 2.4;
const W = new World(S), fx = new FX(S), balas = new Balas(S, W), hud = initHud(settings), fr = new THREE.Frustum(), frM = new THREE.Frustum(), M4 = new THREE.Matrix4(), Q = new THREE.Quaternion();
const gi = new Luzes(W), moveis = new Moveis(S); let expo = 1, solMao = 1, espelho = null, papel, pronto = false, jogo = null, jg = null, tut = null, rede = null, pausado = false, menuG = null, chuva = 0; const nit = new Nitidez(); let troca = false;

// ---------- luz do dia, pôr do sol do menu e chuva tóxica ----------
const C = h => new THREE.Color(h), LUZ = {
  dia: { top: C(0x2f78c4), mid: C(0x79b4e0), low: C(0xe8cfb4), fog: C(0xb9b3c4), sol: C(0xffddb0), si: 3.7, hi: 1.95, hc: C(0xc6d6ee), dir: new THREE.Vector3(-70, 66, 75).normalize(), n: 200, f: 4300, nuv: C(0x8d9ab4) },
  tarde: { top: C(0x5b86b8), mid: C(0xf2b878), low: C(0xffc98a), fog: C(0xe8b384), sol: C(0xffb066), si: 4.1, hi: 1.45, hc: C(0xe8cfc0), dir: new THREE.Vector3(-62, 34, 58).normalize(), n: 120, f: 2300, nuv: C(0xb07a5c) },
  chuva: { top: C(0x101f16), mid: C(0x1f3d28), low: C(0x3f6a3c), fog: C(0x3a6338), sol: C(0xb8e88a), si: .9, hi: 1.25, hc: C(0x8fcf7a), dir: new THREE.Vector3(-70, 105, 75).normalize(), n: 12, f: 420, nuv: C(0x0c1c10) },
}, sd = new THREE.Vector3();
function luz(a, b = null, k = 0) { const m = (x, y) => b ? lerp(x, y, k) : x, c = (alvo, n) => { alvo.copy(a[n]); if (b) alvo.lerp(b[n], k); }; c(W.skyU.top.value, 'top'); c(W.skyU.mid.value, 'mid'); c(W.skyU.low.value, 'low'); c(S.fog.color, 'fog'); c(L.sun.color, 'sol'); c(L.hemi.color, 'hc'); c(W.skyU.nuv.value, 'nuv'); W.skyU.fecha.value = b === LUZ.chuva ? k : 0; L.sun.intensity = m(a.si, b?.si); L.hemi.intensity = m(a.hi, b?.hi); sd.copy(a.dir); sunU.value.copy(a.dir); SOL.value.copy(a.dir); SOLC.value.copy(L.sun.color).multiplyScalar(m(1, b === LUZ.chuva ? .35 : 1)); S.fog.near = m(a.n, b?.n); S.fog.far = m(a.f, b?.f) * clamp(G.distancia, .5, 1.3); LF.sun.color.copy(L.sun.color); LF.hemi.color.copy(L.hemi.color); LF.sun.intensity = L.sun.intensity * .8; LF.hemi.intensity = L.hemi.intensity; }

// ---------- qualidade ----------
let sombraQ = '', areia = null;
const pos = new Pos(R);
function qualidade() {
  const q = G.qualidade; R.setPixelRatio(Math.min(devicePixelRatio || 1, 2) * G.escala * nit.k); R.setSize(innerWidth, innerHeight, false); cam.aspect = camF.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); camF.updateProjectionMatrix();
  W.view0 = W.view = (q === 'alto' ? 1300 : q === 'medio' ? 950 : 700) * G.distancia; W.grassR = q === 'alto' ? 64 : q === 'medio' ? 40 : 30; if (W.relva) W.relva.p.x = 1e9; pos.ajusta(q === 'alto' ? 2 : q === 'medio' ? 1 : 0); areia?.qualidade(q); LF.sun.castShadow = q !== 'baixo';
  const s = G.sombras; if (s !== sombraQ) { sombraQ = s; L.sun.castShadow = s !== 'off'; const n = s === 'alta' ? 2048 : 1024, r = s === 'alta' ? 55 : 42; L.sun.shadow.mapSize.set(n, n); L.sun.shadow.map?.dispose(); L.sun.shadow.map = null; Object.assign(L.sun.shadow.camera, { left: -r, right: r, top: r, bottom: -r }); L.sun.shadow.camera.updateProjectionMatrix(); L.sun.shadow.normalBias = r / n * 1.6; L.r = r; L.n = n; }
}
addEventListener('resize', qualidade); onSettings(() => { qualidade(); if (!G.telaCheia) sairCheia(); audio.volumes(settings.audio); });
let sq = 0, sT = -1; const ex = new THREE.Vector3(), ey = new THREE.Vector3(), alvoS = new THREE.Vector3();
function sombra() { // o centro anda em passos de um texel para a sombra não tremer; atualiza em quadros alternados e no máximo 120 vezes por segundo
  R.shadowMap.autoUpdate = false; if (++sq % 2 || tempo - sT < .0075) return; sT = tempo; R.shadowMap.needsUpdate = true; const d = L.r * .55; cam.getWorldDirection(alvoS); alvoS.y = 0; alvoS.normalize().multiplyScalar(d).add(cam.position); const t = 2 * L.r / L.n; ex.set(0, 1, 0).cross(sd).normalize(); ey.copy(sd).cross(ex); const a = alvoS.dot(ex), b = alvoS.dot(ey); alvoS.addScaledVector(ex, Math.round(a / t) * t - a).addScaledVector(ey, Math.round(b / t) * t - b); L.sun.target.position.copy(alvoS); L.sun.position.copy(alvoS).addScaledVector(sd, 190);
}

// ---------- cena do menu ----------
function cenaMenu() {
  const t = TOWNS[0], g = menuG = { L: [], g: new THREE.Group() }; S.add(g.g); const y = (x, z) => W.ground({ x: t.x + x, y: t.y + 2, z: t.z + z }), por = (r, x, z, ry, p) => { r.group.position.set(t.x + x, y(x, z), t.z + z); r.group.rotation.y = ry; g.g.add(r.group); for (let i = 0; i < 40; i++) r.update(.03, p); g.L.push([r, p]); return r; }, D = { speed: 0, weapon: null };
  const p = account.profile; g.eu = [p.personagem, p.chapeu].join(); por(new Rig(p.personagem, p.chapeu || CHARS[p.personagem].hat), -58.3, .9, 2.55, D); por(new HorseRig('baio'), -56.2, 2.3, 2.2, { speed: 0 }); por(new Rig(p.personagem === 'cowgirl' ? 'xerife' : 'cowgirl', p.personagem === 'cowgirl' ? 'vaqueiro' : 'cowboy'), -52, -4.6, 2.2, D); por(new HorseRig('pampa'), -46, 6.6, 1.2, { speed: 0, graze: 1 }); por(new HorseRig('preto'), -36, -7, 2.6, { speed: 0 });
}
function fecharMenu() { if (menuG) { S.remove(menuG.g); menuG = null; } }
// tela inicial: a mesma areia da partida, em rajadas, com nuvens rente ao chão e mato seco rolando pela rua
const ARMENU = { forca: t => .46 + .20 * Math.sin(t * .23) + .12 * Math.sin(t * .61 + 1) + .30 * Math.max(0, Math.sin(t * .11 + .4)) ** 6, furacao: () => null, visao: () => 1050 }; let matoT = .5;
function efeitosMenu(dt, t, c) {
  areia.update(dt, ARMENU, t, cam, false, 0, S); if ((matoT -= dt) < 0) { matoT = 2.2 + Math.random() * 3.6; const z = c.z - 9 + Math.random() * 15, x = c.x - 66 + Math.random() * 14, v = 3.2 + Math.random() * 2.6; if (!W.blocked(x, z)) fx.weed(x, W.ground({ x, y: c.y + 2, z }), z, .938 * v, .2 * v, .24 + Math.random() * .22); }
}
function quadroMenu(dt, t) { if (!menuG) cenaMenu(); else if (menuG.eu !== [account.profile.personagem, account.profile.chapeu].join()) { fecharMenu(); cenaMenu(); } const c = TOWNS[0]; cam.fov = 42; cam.updateProjectionMatrix(); cam.position.set(c.x - 64.5 + Math.sin(t * .11) * .35, c.y + 1.85 + Math.sin(t * .17) * .08, c.z + 1.1 + Math.sin(t * .09) * .4); cam.lookAt(c.x - 40, c.y + 2.5, c.z - 2.2); cam.updateMatrixWorld(); luz(LUZ.tarde); for (const [r, p] of menuG.L) r.update(dt, p); audio.ouvinte(cam.position.x, cam.position.y, cam.position.z, cam.rotation.y); if (areia && pronto && dt) efeitosMenu(Math.min(dt, .05), t, c); audio.ambiente({ vento: .35, galope: 0, interior: false, noite: 0, chuva: 0, dentro: false }); fx.zone(null, cam.position, false, dt); }

// ---------- fotos dos itens da loja e dos personagens ----------
const fotos = new Map(); let P = null;
// recorta as sobras transparentes e enche o quadrinho com o item
function enquadra(c, x, giro) {
  const W = c.width, H = c.height, d = x.getImageData(0, 0, W, H).data; let x0 = W, x1 = 0, y0 = H, y1 = 0; for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (d[(j * W + i) * 4 + 3] > 20) { x0 = Math.min(x0, i); x1 = Math.max(x1, i); y0 = Math.min(y0, j); y1 = Math.max(y1, j); }
  if (x1 <= x0) return; const w = x1 - x0 + 1, h = y1 - y0 + 1, o = document.createElement('canvas'); o.width = w; o.height = h; o.getContext('2d').drawImage(c, x0, y0, w, h, 0, 0, w, h); const a = Math.abs(giro), k = Math.min(W * .94 / (w * Math.cos(a) + h * Math.sin(a)), H * .94 / (w * Math.sin(a) + h * Math.cos(a)));
  x.clearRect(0, 0, W, H); x.save(); x.translate(W / 2, H / 2); x.rotate(giro); x.scale(k, k); x.drawImage(o, -w / 2, -h / 2); x.restore();
}
function estudio() {
  if (!P) { const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.semTex = true; setup(r); r.shadowMap.enabled = false; const s = new THREE.Scene(), l = new THREE.DirectionalLight(0xffe2b8, 3.4), l2 = new THREE.DirectionalLight(0x9db8e8, 1); l.position.set(-2, 3, 3); l2.position.set(3, 1, -2); s.add(l, l2, new THREE.HemisphereLight(0xfff0dc, 0x9a6a44, 1.9)); P = { r, s, c: new THREE.PerspectiveCamera(24, 1, .05, 40) }; } return P.r;
}
function foto(id) {
  id = id.replace(/@.*/, ''); if (fotos.has(id)) return fotos.get(id); estudio();
  const [t, k] = id.split(':'), g = new THREE.Group(), m = (geo, x = 0, y = 0, s = 1, rx = 0, ry = Math.PI / 2, rz = 0) => { const q = new THREE.Mesh(geo, CHARMAT); geo.computeBoundingBox(); const b = geo.boundingBox.getCenter(new THREE.Vector3()), o = new THREE.Group(); q.position.copy(b).negate(); o.add(q); o.rotation.set(rx, ry, rz); o.scale.setScalar(s); o.position.set(x, y, 0); g.add(o); }; let w = 300, h = 190, d = 1.35;
  if (t === 'w' || t === 'i') { const [, , sk] = id.split(':'), lg = t === 'w' && !k.startsWith('rev'); const jq = k.startsWith('jaqueta_'); m(jq ? jaqGeo(k.slice(8)) : t === 'w' ? weaponGeo(k, sk) : itemGeo(k.replace(/-\d$/, '')), 0, 0, 1, jq ? .08 : t === 'i' ? .2 : 0, jq ? Math.PI + .3 : t === 'i' ? .5 : Math.PI / 2, lg ? .62 : t === 'w' ? .55 : jq ? 0 : .2); w = h = 220; d = jq ? 3.4 : lg ? 2.3 : t === 'w' ? .95 : .72; }
  else if (t === 'char') { w = 220; h = 300; const r = new Rig(k, CHARS[k].hat); for (let i = 0; i < 30; i++) r.update(.03, { speed: 0, weapon: null }); r.group.position.y = -.98; r.group.rotation.y = Math.PI + .35; g.add(r.group); d = 5.1; }
  else if (t === 'jaq') { m(jaqGeo(k), 0, 0, 1, .08, Math.PI + .3); w = 300; h = 190; d = 3.5; } else if (t === 'gear' && /^(esporas|kit|cantilm)/.test(k)) { m(itemGeo(k.startsWith('kit') ? 'bandagem' : k.startsWith('c') ? 'cantil' : 'esporas'), 0, 0, 1, .4, .6); d = .7; }
  else if (t === 'hat') { m(hatGeo(k), 0, 0, 1, .32, .7); d = 1.35; } else if (t === 'rev') { m(weaponGeo('revolver', k), 0, 0, 1, 0, Math.PI / 2, -.12); d = 1.15; } else if (t === 'gear') { m(itemGeo(k.replace(/-\d$/, '')), 0, 0, 1, .5, .5); d = k === 'coldre' ? 1.5 : 1.7; } else if (k === 'beta') { m(weaponGeo('revolver', 'dourado'), -.3, .2, 1.15, 0, Math.PI / 2, -.12); m(hatGeo('pistoleiro'), .28, .24, .9, .32, .7); m(jaqGeo('couro'), 0, -.2, .42, .08, Math.PI + .3); d = 2.2; } else if (k === 'barao') { m(weaponGeo('revolver', 'dourado'), -.32, -.18, 1.15, 0, Math.PI / 2, -.12); m(hatGeo('barao'), -.3, .16, .9, .32, .7); m(jaqGeo('guarda_po'), .3, 0, .68, .08, Math.PI + .3); d = 2.2; } else if (k === 'fronteira') { m(hatGeo('pistoleiro'), -.24, .16, 1, .32, .7); m(jaqGeo('couro'), .28, 0, .66, .08, Math.PI + .3); m(itemGeo('esporas'), -.24, -.2, .75, .5, .5); d = 2; } else { m(hatGeo('cowboy'), -.18, .12, .9, .32, .7); m(itemGeo('coldre'), .24, .05, .8, .4, .5); m(itemGeo('bandoleira'), .02, -.16, .6, .5, .5); d = 2; }
  P.s.add(g); P.r.setSize(w * 1.5, h * 1.5, false); P.c.aspect = w / h; P.c.position.set(0, 0, d); P.c.lookAt(0, 0, 0); P.c.updateProjectionMatrix(); P.r.render(P.s, P.c); P.s.remove(g); const c = document.createElement('canvas'); c.width = w * 1.5; c.height = h * 1.5; { const x = c.getContext('2d'); x.drawImage(P.r.domElement, 0, 0); if (t === 'w' || t === 'i' || t === 'gear' || t === 'jaq' || t === 'rev') enquadra(c, x, t === 'w' ? (k.startsWith('rev') ? -.3 : -.62) : 0); } fotos.set(id, c); return c;
}
// as fotos que aparecem durante a partida (armas e itens na tela e no inventário) são tiradas com calma no menu: tirar uma no meio da briga trava o jogo
const fotosDe = L => [...new Set(L.flatMap(a => Object.keys(WEAPONS).map(w => `w:${w}:${pele(a, WEAPONS[w].type)}`)))].concat(Object.keys(AMMO).map(k => 'i:municao_' + k), ['dinamite', 'cantil', 'bandagem', 'esporas'].map(k => 'i:' + k), Object.keys(JACKETS).map(k => 'i:jaqueta_' + k), Object.keys(HATS).map(k => 'hat:' + k), ['gear:bandoleira', 'gear:coldre'], Object.keys(CHARS).map(k => 'char:' + k));
function album() { const L = fotosDe([cara(), ...Object.keys(REVOLVERS).map(skin => ({ skin, win: 'padrao', esc: 'padrao' }))]), vai = () => { if (jogo) return void setTimeout(vai, 3000); let id; while ((id = L.pop()) && fotos.has(id)); if (!id) return; try { foto(id); } catch (e) { console.warn('foto', id, e); } setTimeout(vai, 50); }; setTimeout(vai, 600); }
const esperaFoto = []; const prever = (id, c) => { if (!pronto) return esperaFoto.push([id, c]); const f = foto(id); c.getContext('2d').clearRect(0, 0, c.width, c.height); c.getContext('2d').drawImage(f, 0, 0, c.width, c.height); };

// ---------- base do mapa de papel: a mesma maquete da abertura, vista de cima ----------
function fotoMapa() { const m = new Maquete(W, true), c = m.retratar(R, 2, 1536); m.soltar(); R.shadowMap.needsUpdate = true; return c; }

// ---------- mapa que abre a partida ----------
const ab = document.createElement('div'); ab.id = 'abertura'; ab.hidden = true; const rt = document.createElement('div'); rt.id = 'retomar'; rt.hidden = true; rt.textContent = 'CLIQUE PARA JOGAR'; document.body.append(ab, rt);
ab.innerHTML = `<canvas></canvas><div class="marca-ab"><i>★</i><b>FAROESTE</b><span>BATTLE ROYALE</span><em>MAPA DA REGIÃO</em></div><div class="t"><b></b><span></span></div><div class="leg"><h4>LEGENDA</h4>${[['cidade', 'Cidade'], ['igreja', 'Igreja'], ['saloon', 'Saloon'], ['estande', 'Estande de Tiro'], ['igrejona', 'Igreja Abandonada'], ['usina', 'Usina de Luz'], ['poco', 'Poço'], ['estrada', 'Estrada'], ['rio', 'Rio'], ['montanha', 'Montanhas'], ['mato', 'Vegetação']].map(([i, n]) => `<p>${medalha(i)}${n}</p>`).join('')}</div><div class="c"><small>COMEÇA EM</small><b></b></div>`;
let maq = null, saiT = 0;
function fechaAbertura() { if (maq) { maq.soltar(); maq = null; ab.classList.add('sai'); document.body.classList.remove('abrindo'); saiT = performance.now(); } else if (performance.now() - saiT > 600) ab.hidden = true; }
function abertura() {
  const t = jogo.t, c = ab.firstChild, eq = jogo.explorar ? 1 : jogo.tamEq;
  if (ab.hidden || !maq) { ab.hidden = false; document.body.classList.add('abrindo'); ab.classList.remove('sai'); if (!maq) { maq = new Maquete(W); maq.fila = (function* () { const j = jogo; yield* j.aquecer(); if (tut) yield* tut.aquecer(); for (const id of fotosDe(j.atores)) if (!fotos.has(id)) yield () => foto(id); })(); } const d = Math.min(devicePixelRatio || 1, 2); c.width = innerWidth * d; c.height = innerHeight * d; ab.querySelector('.t b').textContent = tut ? 'TREINO DO TRINITY' : eq > 1 ? 'SUA EQUIPE COMEÇA AQUI' : 'VOCÊ COMEÇA AQUI'; ab.querySelector('.t span').textContent = tut ? 'Terra Seca: um treino rápido com o Trinity e o Pé de Pano.' : eq > 1 ? [jogo.eu, ...jogo.aliados(jogo.eu)].map(a => a.nome).join('  ·  ') : 'O lugar é sorteado. Ninguém vê onde os outros estão.'; }
  const u = smooth(-6.6, -.7, t); maq.mover(u, t, jogo.eu, innerWidth / innerHeight); papel.abertura(c, t, jogo.eu, u, maq);
  const n = Math.ceil(-t), e = ab.querySelector('.c b'); if (e._n !== n) { e._n = n; e.textContent = n; if (n <= 3) audio.tocar('contagem'); }
}

// ---------- partida ----------
// o que está equipado na conta entra vestido na partida, com os mesmos efeitos
const cara = () => { const p = account.profile, e = p.equip || {}, b = v => (e[v] || '').split('@')[0], n = v => +(b(v).split('-')[1] || 0), pod = {}; for (const v in e) { const s = sementeDe((['hat', 'jaq', 'rev', 'win', 'esc'].includes(v) ? v : 'gear') + ':' + e[v]); if (s) pod[v] = s; } return { nome: p.nick, char: p.personagem, hat: b('hat'), skin: b('rev') || 'cano_longo', win: b('win') || 'padrao', esc: b('esc') || 'padrao', jaqueta: b('jaq'), gear: (e.bandoleira ? 'b' + n('bandoleira') : '') + (e.coldre ? 'c' + n('coldre') : ''), esp: e.esporas ? n('esporas') + 1 : 0, kit: e.kit ? n('kit') + 1 : 0, cantilm: e.cantilm ? n('cantilm') + 1 : 0, pod }; };
function comecar(cfg, rd = null) {
  encerrar(); fecharMenu(); jogo = new Jogo({ W, S, fx, audio, balas, nota: k => diag.nota(k) }, cfg, rd); W.vidros?.zera(); papel.ping = null; if (cfg.tutorial) tut = new Tutorial(jogo, { eu: jogo.eu, settings, audio, papel, nomeTecla, acabou: treinou }); jg = new Jogador(jogo, { cam, F, papel, hud, audio, fx, settings, W, foto, fim: terminar }); tut?.liga(jg); menu.hide(); hud.show(true); hud.ensaio(); audio.musica('jogo'); pausado = false; chuva = 0; jogo.cam = cam.position; fx.cam = cam; cam.position.set(jogo.eu.x, jogo.eu.y + 2, jogo.eu.z); travar(); enviar = 0; if (TESTE) globalThis.T = { jogo, jg, cam, R, S, F, W, settings, hud, tut };
}
function encerrar() { if (!jogo) return; registra(); tut?.destruir(); tut = null; jg.destruir(); jogo.destruir(); jogo = jg = null; hud.show(false); if (maq) fechaAbertura(); areia.some(); W.view = W.view0; ab.hidden = true; rt.hidden = true; fx.zone(null, cam.position, false, 1); }
const treinou = r => { encerrar(); soltar(); audio.musica('menu'); menu.treinado(r); };
async function terminar(r) {
  const rd = rede; encerrar(); soltar(); audio.musica('menu'); let p = { xp: 0, moedas: 0 }; menu.resultado({ ...r, ...p }); if (r.vale) try { p = await account.premiar({ colocacao: r.posicaoXp ?? r.posicao, abates: r.abates, modo: r.modo, jogadores: r.jogadores, segundos: r.tempo, comBot: r.comBot, proprios: r.proprios }); if (menu.tela() === 'resultado') menu.resultado({ ...r, ...p }); } catch (e) { menu.toast(e.message); }
  if (rd && !rd.morta) { if (rd.host) { rd.sair(); } else rd.sair(); rede = null; menu.sala(null); }
}
// Em tela cheia o Chrome e o Edge entregam Ctrl+W ao jogo; fora dela, fechariam a aba ao agachar andando.
const cheia = () => { if (!G.telaCheia || !document.documentElement.requestFullscreen) return; (document.fullscreenElement ? Promise.resolve() : document.documentElement.requestFullscreen({ navigationUI: 'hide' })).then(() => navigator.keyboard?.lock?.(['ControlLeft', 'ControlRight', 'AltLeft', 'Tab', 'Escape', 'Space', ...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map(c => c.length > 1 ? c : 'Key' + c).concat([...'0123456789'].map(n => 'Digit' + n)))).catch(() => { }); };
// F11 liga e desliga a tela cheia de verdade, e a escolha fica: sem isso o jogo voltava para a tela cheia sozinho no clique seguinte
// no fim de cada partida grava as travadas (versão, placa de vídeo e piores quadros; sem nome e sem conta), para dar para corrigir o que trava no PC de quem joga
const registra = () => { if (diag.seg < 12 || TESTE && TESTE !== 'registro') return; const r = diag.resumo(), b = R.getDrawingBufferSize(new THREE.Vector2()); account.travadas(diag.placa, { ...r, tela: `${b.x}x${b.y}`, q: G.qualidade, lim: G.limiteFps, nav: (navigator.userAgentData?.brands || []).map(v => v.brand + ' ' + v.version).filter(v => !/Not/.test(v)).join(', ').slice(0, 80) || navigator.userAgent.slice(-60), modo: jogo?.cfg.modo, gente: jogo?.atores.length, auto: +nit.k.toFixed(2) }); diag.zera(); }; addEventListener('pagehide', () => { if (jogo) registra(); });
let saindo = false; const querCheia = b => { if (G.telaCheia !== b) { G.telaCheia = b; saveSettings(); } }, sairCheia = () => { if (!document.fullscreenElement) return; saindo = true; navigator.keyboard?.unlock?.(); document.exitFullscreen().catch(() => { }).finally(() => { saindo = false; }); };
addEventListener('keydown', e => { if (e.code !== 'F11') return; const sol = e.repeat; if (document.fullscreenElement) { e.preventDefault(); if (sol) return; querCheia(false); sairCheia(); if (jogo && !menu.tela()) setTimeout(() => hud.aviso('TELA CHEIA DESLIGADA', innerHeight >= screen.height - 2 ? 'Aperte F11 mais uma vez para sair da tela cheia do navegador' : 'F11 liga de novo', 3), 250); } else if (innerHeight >= screen.height - 2) querCheia(false); /* tela cheia do próprio navegador: ele mesmo sai */ else if (jogo && document.documentElement.requestFullscreen) { e.preventDefault(); if (!sol) { querCheia(true); cheia(); } } }, true);
document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && !saindo && jogo) querCheia(false); }); // saiu por conta própria (segurando ESC, por exemplo): não força de volta
const prende = op => cv.requestPointerLock?.(op), travar = () => { if (TESTE) return; const falhou = () => { rt.hidden = false; }; if (G.direto === false) prende()?.catch?.(falhou); else prende({ unadjustedMovement: true })?.catch?.(e => e?.name === 'NotSupportedError' ? prende()?.catch?.(falhou) : falhou()); cheia(); }, soltar = () => document.pointerLockElement && document.exitPointerLock(), travado = () => TESTE || document.pointerLockElement === cv;
document.addEventListener('pointerlockchange', () => { if (!jogo) return; if (travado()) { rt.hidden = true; pausado = false; } else if (!jogo.acabou) { jg.k.clear(); jg.bt = [0, 0, 0]; if (!menu.tela()) { if (jg.fechar()) rt.hidden = false; else { pausado = !rede; menu.pausa(true); } } } }); document.addEventListener('pointerlockerror', () => { if (jogo && !menu.tela()) rt.hidden = false; }); rt.onclick = () => { rt.hidden = true; travar(); };
// o movimento do mouse entra assim que chega, sem esperar o próximo quadro do monitor; se o navegador não entrega esse evento direito, vale o mousemove comum
const bruto = { x: 0, y: 0, ok: 0, vale: false }, soma = e => { if (jg && travado() && Math.abs(e.movementX) < 400 && Math.abs(e.movementY) < 400) { jg.m[0] += e.movementX; jg.m[1] += e.movementY; } };
if ('onpointerrawupdate' in window) addEventListener('pointerrawupdate', e => { bruto.x += e.movementX; bruto.y += e.movementY; if (bruto.vale) soma(e); });
addEventListener('mousemove', e => { const d = Math.abs(bruto.x - e.movementX) + Math.abs(bruto.y - e.movementY), m = Math.abs(e.movementX) + Math.abs(e.movementY); bruto.x = bruto.y = 0; if (!bruto.vale) soma(e); if (m) { bruto.ok = d <= 1 + m * .25 ? Math.min(20, bruto.ok + 1) : bruto.ok - 4; if (bruto.ok >= 12) bruto.vale = true; else if (bruto.ok < 0) { bruto.vale = false; bruto.ok = 0; } } });
addEventListener('mousedown', e => { audio.init(); if (jg && travado() && !menu.tela()) { jg.bt[e.button] = 1; jg.clq[e.button] = 1; e.preventDefault(); } }); addEventListener('mouseup', e => { if (jg) jg.bt[e.button] = 0; }); addEventListener('contextmenu', e => jogo && e.preventDefault()); addEventListener('wheel', e => { if (e.ctrlKey || e.metaKey) e.preventDefault(); if (jg && travado()) jg.rodou = Math.sign(e.deltaY); }, { passive: false }); addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && ['Equal', 'Minus', 'Digit0', 'NumpadAdd', 'NumpadSubtract', 'Numpad0'].includes(e.code)) e.preventDefault(); }, true);
addEventListener('keydown', e => { audio.init(); if (!jg || menu.tela()) return; if (e.code === 'Escape') { if (e.repeat || jg.fechar()) return; pausado = !rede; menu.pausa(true); soltar(); return; } if (e.code === 'F8' && !e.repeat) { e.preventDefault(); diag.liga(); } if (/^F\d/.test(e.code)) return; e.preventDefault(); if (!e.repeat) { jg.k.add(e.code); jg.ap.add(e.code); } }); addEventListener('keyup', e => jg?.k.delete(e.code)); addEventListener('blur', () => jg?.k.clear()); addEventListener('beforeunload', e => { if (jogo && !TESTE) e.preventDefault(); });

// ---------- salas ----------
function novaRede() { rede?.sair(); rede = new Rede(cara, {
  sala: s => { if (!jogo) menu.sala(s); }, inicio: cfg => comecar({ ...cfg, eu: rede.id }, rede), msg: (m, de) => { if (!jogo) return; if (m.k === 'eu') { const a = jogo.atores.find(q => q.peer === de); if (a && a.id === m.i) jogo.aplicar(a, m.d); } else if (m.k === 'dx') jogo.duelistas(m, de); else if (m.k === 'st') jogo.ouvir(m.d); else jogo.receber(m, de); },
  saiu: id => { if (jogo) { const a = jogo.atores.find(q => q.peer === id); if (a) hud.aviso(`${a.nome} saiu`, '', 2); jogo.saiu(id); } }, caiu: t => { rede = null; if (jogo) { encerrar(); soltar(); menu.show('menu'); audio.musica('menu'); } menu.sala(null); menu.toast(t); } }); return rede; }
const semente = () => TESTE && +new URLSearchParams(location.search).get('seed') || (Math.random() * 2 ** 31 | 0);
const menu = initMenu({
  prever, som: n => { audio.init(); audio.tocar(n); }, tela: t => { if (t === 'login' || t === 'menu') account.ready; if (t === 'tutorial') carregaVozes(audio); },
  tutorial: () => { if (!pronto) return menu.show('menu'); carregaVozes(audio); comecar({ tipo: 'solo', modo: 'tutorial', jogadores: 2, bots: 'explorar', dif: 'facil', ctrl: false, cam: 'fp', seed: 2718, eu: 'eu', tutorial: true, humanos: [{ peer: 'eu', ...cara() }, { peer: 'trinity', nome: 'Trinity', char: 'cowboy', hat: 'vaqueiro', skin: 'cano_longo', win: 'padrao', esc: 'padrao', jaqueta: '', gear: '' }] }); },
  jogar: op => { if (!pronto) return menu.show('menu'); comecar({ tipo: 'solo', modo: op.modo, jogadores: op.jogadores, bots: op.bots, dif: op.dif, ctrl: op.ctrl, cam: 'fp', seed: semente(), eu: 'eu', humanos: [{ peer: 'eu', ...cara() }] }); },
  criarSala: async op => { const r = novaRede(); r.op = op; try { return await r.criar(); } catch (e) { rede = null; throw e; } }, entrarSala: async c => { const r = novaRede(); try { await r.entrar(c); } catch (e) { rede = null; throw e; } }, sairSala: () => { rede?.sair(); rede = null; }, iniciarSala: op => iniciar(op), opcoes: op => { if (rede?.host) { rede.op = op; rede.lista(); } },
  sairCheia: () => { const b = !!document.fullscreenElement; sairCheia(); return b; }, voltarAoJogo: () => { pausado = false; if (document.pointerLockElement !== cv) travar(); }, sairDaPartida: () => { encerrar(); rede?.sair(); rede = null; menu.sala(null); audio.musica('menu'); },
});
function iniciar(op) { if (!rede?.host || !pronto) return; if (op.bots === 'amigos' && rede.pares.size < 1) return menu.toast('Falta pelo menos um amigo na sala.'); const cfg = { tipo: op.tipo, modo: op.modo, jogadores: op.jogadores, bots: op.bots, dif: op.dif, ctrl: op.ctrl, cam: 'fp', seed: semente(), humanos: [{ peer: rede.id, ...cara() }, ...[...rede.pares].map(([id, p]) => ({ peer: id, ...p.p }))] }; rede.comecar(cfg); comecar({ ...cfg, eu: rede.id }, rede); }

// ---------- laço ----------
let ant = performance.now(), enviar = 0, fps = 60, tempo = 0, med = { n: 0, cpu: 0, max: 0 }, bordaT = 0, hudT = 0, dentroCasa = false;
// sem limite de FPS: o processador prepara um quadro enquanto a placa desenha o anterior. "folga" é quanto ele espera depois que a placa terminou
// (negativa: começa antes de ela terminar). Ela encolhe quando a placa fica parada e cresce devagar quando sobra fila, então o mouse é lido o mais tarde possível sem perder FPS
const diag = new Diag(R, S), aq = new Aquece(R, S, cam, pos); /* em que momento cada quadro caiu, para o registro dizer o que pesa */ diag.momento = () => { if (!jogo) return ''; if (tut) return 'treino_' + (tut.etapas?.[tut.n]?.id || 'fim'); const h = performance.now(), E = diag.ev; for (let i = E.length - 1; i >= 0 && h - E[i][0] < 1200; i--) if (E[i][1] === 'morte') return 'morte'; if (jg?.duelo) return 'duelo'; let n = 0; for (const a of jogo.atores) if (a !== jg.a && a.rig?.group.visible && Math.hypot(a.x - cam.position.x, a.z - cam.position.z) < 60) n++; return n > 3 ? 'briga' : n ? 'perto' : 'normal'; }; let regra = 0, mq = 16;
const canal = new MessageChannel(), gl2 = R.getContext(); let fila = [], folga = 0, acabou = 0, ritmo = 5, confere = 0;
const livre = () => jogo && jogo.t >= 0 && !pausado && !G.limiteFps && !document.hidden && !menu.tela() && (!TESTE || TESTE === 'livre'), agenda = () => { if (livre()) canal.port2.postMessage(0); else requestAnimationFrame(quadro); };
const pronta = q => gl2.getSyncParameter(q.s, gl2.SYNC_STATUS) === gl2.SIGNALED;
canal.port1.onmessage = () => {
  const t = performance.now(); while (fila.length && (pronta(fila[0]) || t - fila[0].t > 80)) { diag.gp = Math.max(diag.gp, t - fila[0].t); if (acabou) ritmo = damp(ritmo, clamp(t - acabou, .5, 60), 30, .01); acabou = t; gl2.deleteSync(fila.shift().s); }
  if (confere) { confere = 0; if (t - fila.at(-1)?.t < 1.5) folga = fila.length < 2 ? Math.max(-4, folga - .3) : Math.min(8, folga + .04); } // só o quadro que acabou de sair na fila: a placa estava parada esperando
  const n = fila.length, vai = n < 2 ? n === 0 || t >= acabou + folga : n < 3 && folga < 0 && t >= acabou + ritmo + folga; if (!vai || t - ant < 1) return void canal.port2.postMessage(0);
  quadro(t); if (livre()) { fila.push({ s: gl2.fenceSync(gl2.SYNC_GPU_COMMANDS_COMPLETE, 0), t: performance.now() }); gl2.flush(); confere = 1; } else { for (const q of fila) gl2.deleteSync(q.s); fila = []; }
};
if (TESTE) globalThis.LACO = () => ({ folga, ritmo, fila: fila.length });
function quadro(agora) {
  agenda(); if (!pronto) return; const lim = G.limiteFps, e = agora - ant; if (lim > 0 && e < 1000 / lim - .4) return; ant = lim > 0 ? agora - (e < 2000 / lim ? e % (1000 / lim) : 0) : agora; let dt = Math.min(e / 1000, .1); diag.comeco(); if (e > 0) { mq = damp(mq, Math.min(e, 250), 3, dt); fps = 1000 / mq; } const c0 = performance.now(); if (troca) { troca = false; qualidade(); } /* mudar o tamanho apaga a tela: só antes de desenhar, senão ela pisca preta */ passo(dt); const c = performance.now() - c0; med.n++; med.cpu += c; med.max = Math.max(med.max, c); diag.quadro(e, c, regra - c0, folga, pausado || document.hidden ? null : jogo?.t);
  if (jogo && !TESTE) { if (pausado || document.hidden || jogo.t < 1) nit.zera(); else if (nit.passo(dt, fps, c / Math.max(mq, 1), lim)) troca = true; }
}
// o olho se acostuma: dentro de casa a imagem clareia devagar, e as mãos recebem a luz do cômodo
const fazEspelho = () => G.qualidade === 'baixo' ? null : espelho ||= new Espelho(R, S, W, gi, G.qualidade === 'alto' ? 256 : 128);
let cl = 0; function claridade(dt) {
  if (!gi.luz) gi.ajusta({ sol: LUZ.dia.sol.toArray().map(v => v * LUZ.dia.si), ceu: LUZ.dia.hc.toArray().map(v => v * LUZ.dia.hi), terra: L.hemi.groundColor.toArray().map(v => v * LUZ.dia.hi), dir: LUZ.dia.dir.toArray() }); gi.update(cam.position); cam.updateMatrixWorld(); frM.setFromProjectionMatrix(M4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); moveis.update(cam.position, frM);
  const p = cam.position, g = gi.em(p), l = g ? g.r * .3 + g.g * .59 + g.b * .11 : 1.35; expo = damp(expo, g ? clamp(1.14 * Math.pow(1.35 / Math.max(l, .05), .46), 1.1, 2.7) : 1, g ? 1.6 : 2.6, dt); R.toneMappingExposure = .92 * expo; if (G.qualidade !== 'baixo') fazEspelho().update(p, g, dt, moveis.pronto());
  if ((cl += dt) > .1) { cl = 0; solMao = W.ray(p.x, p.y, p.z, sd.x, sd.y, sd.z, 60, false) > 59 ? 1 : 0; } const s = LF.k = damp(LF.k ?? 1, solMao, 8, dt); LF.sun.intensity *= s; if (g) { LF.hemi.color.setRGB(g.r, g.g, g.b).multiplyScalar(1.15 / Math.max(LF.hemi.intensity, .01)); LF.hemi.groundColor.setRGB(g.r * .5, g.g * .42, g.b * .36).multiplyScalar(1 / Math.max(LF.hemi.intensity, .01)); } else LF.hemi.groundColor.setHex(0xc89a70);
}
// música de cada lugar, e o piano do saloon tocando sozinho
let muT = 0; const muL = []; function musicas(dt) {
  if (!jogo || jogo.t < 0) { if (muL.length) { muL.length = 0; } audio.lugares(muL); return; } const p = cam.position, t = jogo.t;
  if ((muT += dt) > .1) { muT = 0; muL.length = 0; const D = {}; for (const b of W.builds) { if (!b.musica || !audio.temMusica.has(b.musica)) continue; const d = gi.dist(b, p); if (d < 44 && !(D[b.musica]?.d0 < d)) D[b.musica] = { nome: b.musica, x: b.mp[0], y: b.mp[1], z: b.mp[2], d: Math.hypot(p.x - b.mp[0], p.y - b.mp[1], p.z - b.mp[2]), d0: d, dentro: d < .3 && p.y < b.y + (b.h || 4), b }; } muL.push(...Object.values(D)); audio.lugares(muL, t); }
  for (const q of muL) if (q.b.piano && q.d < 16) teclado(q.nome, audio.em(q.nome) ?? t % 400, dt);
}
function passo(dt) {
  tempo += dt; TEMPO.value = tempo; R.info.reset(); if (jogo) {
    const d = pausado ? 0 : dt; if (d) { M4.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse); fr.setFromProjectionMatrix(M4); tut?.update(d); if (!jogo) return; jg.update(d); if (!jogo) return; jogo.update(d, cam.position, fr); } if (jogo.t < 0) abertura(); else if (!ab.hidden) fechaAbertura(); jg.camera(Math.max(d, 1e-4)); if ((hudT += d) >= .0045 || !d) { hud.update(jg.estado(fps), hudT); hudT = 0; } /* a tela de 200 Hz não mostra mais que isso */ if (jg.abreMapa) papel.atualizar(jg.s, d);
    if (rede && !rede.morta && (enviar += dt) > .05) { enviar = 0; if (jg.duelo?.par) jogo.duelistas({ k: 'dx', d: jogo.meu() }, rede.id); if (rede.host) { for (const a of jogo.atores) if (a.peer && a !== jogo.eu) rede.para(a.peer, { k: 'st', d: jogo.retrato(a) }, true); } else rede.paraHost({ k: 'eu', i: jogo.eu.id, d: jogo.meu() }, true); }
    const p = cam.position, z = jogo.z, longe = p.z > 3000, bd = z && !longe ? Math.hypot(p.x - z.x, p.z - z.z) - z.r : -1e9, in_ = bd > 0 && jogo.t > 0; chuva = damp(chuva, in_ ? 1 : 0, 1.6, d || 1e-4); if (chuva < .002) chuva = 0; luz(LUZ.dia, LUZ.chuva, chuva); fx.zone(longe || jogo.t < 0 ? null : z, p, in_, d, W, audio); const vt = areia.update(d, jogo.clima, jogo.t, cam, dentroCasa, chuva, S); W.view = longe ? W.view0 : Math.min(W.view0, Math.max(280, areia.vis * 1.04)); if (vt.perto > .3 && d) jg.tremor = Math.max(jg.tremor, (vt.perto - .3) * .5); if (fx.clarao) { L.hemi.intensity += fx.clarao * 2.6; } W.skyU.raio.value = fx.clarao;
    if ((bordaT += d) > .25) { bordaT = 0; const q = { x: p.x, y: p.y - 1, z: p.z }; const cs = areia.naCasa(p.x, p.z); dentroCasa = longe || W.ceiling(q, 1.2) < p.y + 6 || !!cs && p.y < cs[5]; } audio.ouvinte(p.x, p.y, p.z, cam.rotation.y); const v = jogo.eu.cav !== null ? jogo.cavalos[jogo.eu.cav].vel : 0; audio.ambiente({ vento: longe ? .1 : clamp(.18 + vt.f * .85 + chuva * .3, 0, 1), galope: clamp((v - 4) / 10, 0, 1), interior: dentroCasa, noite: 0, chuva: in_ ? 1 : clamp(1 + bd / 240, 0, 1), dentro: in_, cx: z?.x || 0, cz: z?.z || 0 }); if (in_ && jogo.vivo(jogo.eu) && Math.random() < d * 5) audio.tocar('pingo', { vol: .35 }); if (longe && chuva) chuva = 0; fx.update(d, p, W, audio);
  } else { quadroMenu(dt, tempo); fx.update(dt, cam.position, W, audio); chuva = 0; }
  musicas(dt); audio.tick(dt); W.update(cam.position); W.vidros?.update(dt); sombra(); claridade(dt); regra = performance.now(); if (!maq || !(jogo?.t < 0)) return cena(); // atrás do mapa da abertura a cena de verdade já vai sendo desenhada, e nada precisa carregar quando a partida começa
  if (++maq.n % 20 === 1 || maq.n < 4) { R.shadowMap.needsUpdate = true; cena(); } else if (maq.fila) esquenta(maq.fila, jogo.t > -2 ? 14 : 4); /* perto de começar, termina o que falta */ R.shadowMap.needsUpdate = false; R.setRenderTarget(null); R.clear(); R.render(maq.S, maq.cam);
}
// enquanto o mapa da abertura passa, a placa recebe as pessoas, os cavalos e as armas da partida, um pouco por quadro
function esquenta(fila, ms) { const t = performance.now(); do { const { value: v, done } = fila.next(); if (done) { maq.fila = null; return; } if (typeof v === 'function') v(); else if (Array.isArray(v)) aq.desenha(v); else aq.pecas([v]); } while (performance.now() - t < ms); }
function cena(tudo) {
  pos.comeca(); R.clear(); if ((jogo || tudo) && F.visible) { Q.copy(cam.quaternion).invert(); LF.sun.position.copy(sd).applyQuaternion(Q); LF.hemi.position.set(0, 1, 0).applyQuaternion(Q); MUNDO.value.copy(cam.matrixWorld); LF.sun.position.multiplyScalar(2).add(LF.sun.target.position); const so = R.shadowMap.needsUpdate; R.shadowMap.needsUpdate = LF.sun.castShadow; camF.fov = 58 + (settings.camera.fov1 - 75) * .25; camF.updateProjectionMatrix(); const gl = R.getContext(); gl.depthRange(0, .02); diag.parte('mãos'); pos.parte(F, camF); gl.depthRange(0, 1); MUNDO.value.identity(); R.shadowMap.needsUpdate = so; } diag.parte('sombra'); R.render(S, cam); diag.parte('fumaça'); pos.fumaca(fx, cam); diag.parte('acabamento'); pos.fim(cam, sd, L.sun.color, chuva); diag.fim();
}
(async () => {
  menu.loading('Selando os cavalos', .02); audio.volumes(settings.audio); audio.musica('menu'); const q = G.qualidade; QL.lamps = q === 'alto' ? 6 : 3; QL.perto = q === 'alto' ? 1 : q === 'medio' ? .8 : .55; QL.corpo = q === 'alto' ? 1 : q === 'medio' ? .65 : .32; QL.leve = q === 'baixo'; await document.fonts?.load?.('20px Bevan').catch(() => 0); document.fonts?.load?.('700 20px BSC').catch(() => 0); let n = 0; const mais = (k = 1) => menu.loading('Selando os cavalos', .02 + Math.min(1, (n += k) / (MODEL_FILES.length + 52)) * .28); await Promise.all([loadAssets(MODEL_FILES, './assets/', mais), texturas('./assets/tex/', q === 'alto' ? 1024 : 512, q === 'alto' ? 8 : 2, mais), carregaCamadas(R, './assets/corpo.img', q === 'alto' ? 1024 : 512, q === 'alto' ? 8 : 2, PMG, true, mais).then(() => carregaCamadas(estudio(), './assets/corpo.img', 512, 4, PMF, true)), carregaCamadas(R, './assets/fumaca.img', q === 'baixo' ? 512 : 1024, 1, FUMO, false), carregaMoveis(R, './assets/', q === 'alto' ? 512 : 256, q === 'alto' ? 8 : 2, () => mais(.1))]);
  for (const [t, p] of W.generate(q)) { menu.loading(t, .3 + p * .62); await new Promise(r => setTimeout(r)); } menu.loading('Desenhando o mapa', .94); await new Promise(r => setTimeout(r)); await document.fonts?.load('30px Bevan').catch(() => 0); papel = new Papel(W, fotoMapa()); papel.texturas().forEach(t => R.initTexture(t)); qualidade(); luz(LUZ.tarde); cenaMenu(); quadroMenu(.016, 0); W.update(cam.position); menu.loading('Abrindo o saloon', .97); await new Promise(r => setTimeout(r)); W.group.updateMatrixWorld(true); W.group.updateMatrixWorld = () => { }; /* o mundo não se mexe: não refaz mil posições por quadro */ fx.prepara();
  W.vidros = new Vidros(S, W.vidroL || [], W.skyU); areia = new Areia(S, W, fx, audio); areia.qualidade(G.qualidade); moveis.prepara(W.moveisL || []);
  // um de cada tipo de desenho que só aparece no meio da partida, para a placa já deixar tudo pronto aqui
  const am = new THREE.Group(), am2 = new THREE.Group(), gi = itemGeo('cantil'), cp = new THREE.InstancedMesh(gi, CHARCOPIA, 1); cp.castShadow = true; cp.customDepthMaterial = SOMBRACOPIA; cp.frustumCulled = false; am.add(new THREE.Mesh(gi, CHARMAT), cp); am2.add(new THREE.Mesh(gi, MAOMAT)); new ArmaViva(am2, false, MAOOSSO).troca('revolver', 'rev', ''); S.add(am); F.add(am2); for (const [c, k, alvo] of [[S, cam, pos.nivel ? pos.rt : null], [F, camF, pos.nivel ? pos.rt : null], [fx.nevoeiro, cam, pos.nivel ? pos.fum : null]]) { R.setRenderTarget(alvo); await R.compileAsync?.(c, k).catch(() => 0); } abreTudo(); moveis.todas(); if (TESTE !== '1') { await aq.mundo(W.group, p => menu.loading('Abrindo o saloon', .97 + p * .02)); await aq.mundo(moveis.g, p => menu.loading('Abrindo o saloon', .99 + p * .01)); } fx.wd.visible = true; if (pos.nivel > 1) { pos.roda(pos.mRaio, pos.g1); pos.roda(pos.mRaio, pos.g2); } { const folha = papel.ensaio(); am.traverse(o => { o.frustumCulled = false; }); am2.traverse(o => { o.frustumCulled = false; }); F.add(folha); fx.ensaio(cam.position, cam.getWorldDirection(new THREE.Vector3()), W); areia.ensaio(cam.position); W.vidros.ensaio(); for (let i = 0; i < 2; i++) { R.shadowMap.needsUpdate = true; cena(true); } fazEspelho()?.ensaio(); fx.limpa(); areia.some(); W.vidros.zera(); F.remove(folha); } R.shadowMap.needsUpdate = true; S.remove(am); F.remove(am2); R.setRenderTarget(null); pronto = true; if (TESTE !== '1') album(); for (const [i, c] of esperaFoto.splice(0)) if (c.isConnected) prever(i, c); ant = performance.now(); menu.loading(null);
  if (TESTE) { globalThis.J = { pos, foto, qualidade, fx, diag, moveis, get espelho() { return espelho; }, gi, S, F, L, comecar, encerrar, menu, account, audio, R, get med() { return med; }, zera() { med = { n: 0, cpu: 0, max: 0 }; }, passo, prontoo: 1 }; }
})().catch(e => { console.error(e); menu.loading('Não deu para carregar o jogo. Recarregue a página.', .5); });
requestAnimationFrame(quadro);
