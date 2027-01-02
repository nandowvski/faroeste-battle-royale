// Árvores: choupos na beira do rio e troncos secos no deserto. Galhos que se dividem de verdade, casca com sulcos, folhas recortadas e vento.
// Cada modelo é feito uma vez e repetido em cópias; de longe a copa usa menos folhas, só que maiores.
import { THREE, TEMPO, nevoa, LAMPS, QL } from './geo.js'; import { CLARAO, RUAS } from './gi.js';
import { rng, clamp, lerp, smooth } from './util.js';
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2, CIMA = V(0, 1, 0);

// ---------- pinturas ----------
function textura(c, repete, fundo) { // o transparente guarda a cor da folha: sem isso a borda sai escura de longe
  const n = c.width, d = c.getContext('2d').getImageData(0, 0, n, c.height).data, D = new Uint8Array(d.buffer.slice(0)); if (fundo) for (let i = 0; i < D.length; i += 4) { const a = D[i + 3] / 255; if (a < .02) { D[i] = fundo[0]; D[i + 1] = fundo[1]; D[i + 2] = fundo[2]; } }
  const t = new THREE.DataTexture(D, n, c.height, THREE.RGBAFormat); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; if (repete) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true; return t;
}
function folhas() { // quatro ramos diferentes numa folha só, cada um com o talo e as folhas em forma de coração do choupo
  const N = 1024, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d', { willReadFrequently: true }), r = rng(91), H = N / 2;
  const folha = (px, py, a, s, k) => { x.save(); x.translate(px, py); x.rotate(a); const v = 62 + k * 74, g = x.createLinearGradient(-s * .5, 0, s * .5, 0); g.addColorStop(0, `rgb(${v * .86 + 8 | 0},${v * 1.16 + 16 | 0},${v * .40 | 0})`); g.addColorStop(.49, `rgb(${v * 1.02 + 14 | 0},${v * 1.32 + 22 | 0},${v * .46 | 0})`); g.addColorStop(.51, `rgb(${v * .78 + 6 | 0},${v * 1.04 + 12 | 0},${v * .34 | 0})`); g.addColorStop(1, `rgb(${v * .94 + 12 | 0},${v * 1.22 + 18 | 0},${v * .42 | 0})`);
    x.strokeStyle = '#6f7a35'; x.lineWidth = s * .05; x.beginPath(); x.moveTo(0, s * .34); x.lineTo(0, 0); x.stroke(); x.fillStyle = g; x.beginPath(); x.moveTo(0, 0); x.bezierCurveTo(s * .30, s * .10, s * .60, -s * .12, s * .46, -s * .40); x.bezierCurveTo(s * .34, -s * .68, s * .12, -s * .84, 0, -s * 1.08); x.bezierCurveTo(-s * .12, -s * .84, -s * .34, -s * .68, -s * .46, -s * .40); x.bezierCurveTo(-s * .60, -s * .12, -s * .30, s * .10, 0, 0); x.fill();
    x.strokeStyle = 'rgba(214,224,138,.55)'; x.lineWidth = s * .028; x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -s * .96); for (const q of [-1, 1]) for (const h of [.22, .44, .64]) { x.moveTo(0, -s * h); x.lineTo(q * s * (.40 - h * .32), -s * (h + .17)); } x.stroke(); x.restore(); };
  for (let q = 0; q < 4; q++) { const ox = (q & 1) * H, oy = (q >> 1) * H; x.save(); x.beginPath(); x.rect(ox + 4, oy + 4, H - 8, H - 8); x.clip(); x.translate(ox + H / 2, oy + H - 14); const L = [];
    const ramo = (px, py, a, l, n, w) => { let X = px, Y = py, A = a; x.strokeStyle = '#5d4a30'; for (let i = 0; i < n; i++) { const nx = X + Math.sin(A) * l / n, ny = Y - Math.cos(A) * l / n; x.lineWidth = w * (1 - i / n * .7); x.beginPath(); x.moveTo(X, Y); x.lineTo(nx, ny); x.stroke(); X = nx; Y = ny; for (const s of [-1, 1]) L.push([X, Y, A + s * r.range(.5, 1.35), r.range(40, 62), r()]); A += r.range(-.22, .22); } L.push([X, Y, A, 60, r()]); return [X, Y]; };
    ramo(0, 0, r.range(-.1, .1), 400, 8, 9); for (const s of [-1, 1]) { ramo(s * 4, -70 - r() * 30, s * r.range(.75, .95), 235, 5, 6); ramo(s * 2, -190 - r() * 30, s * r.range(.6, .8), 215, 5, 5); }
    for (let i = L.length - 1; i > 0; i--) { const j = r() * (i + 1) | 0; [L[i], L[j]] = [L[j], L[i]]; } L.forEach(([a, b, c2, s, k], i) => folha(a, b, c2, s * 1.12, k * .55 + i / L.length * .5)); x.restore(); }
  return textura(c, false, [92, 116, 44]);
}
function casca(seca) { // sulcos compridos que se juntam e se separam, placas claras entre eles
  const W = 256, Hh = 512, c = document.createElement('canvas'); c.width = W; c.height = Hh; const x = c.getContext('2d', { willReadFrequently: true }), r = rng(seca ? 17 : 5); x.fillStyle = seca ? '#a39482' : '#8d7a63'; x.fillRect(0, 0, W, Hh);
  const em = f => { for (const a of [-W, 0, W]) for (const b of [-Hh, 0, Hh]) { x.save(); x.translate(a, b); f(); x.restore(); } };
  for (let i = 0; i < 260; i++) { const X = r() * W, Y = r() * Hh, w = r.range(3, 12), h = r.range(30, 120), k = r(); em(() => { x.fillStyle = seca ? `rgba(${170 + k * 50 | 0},${156 + k * 46 | 0},${138 + k * 40 | 0},.35)` : `rgba(${140 + k * 56 | 0},${120 + k * 50 | 0},${96 + k * 42 | 0},.38)`; x.beginPath(); x.ellipse(X, Y, w, h, r() * .1 - .05, 0, TAU); x.fill(); }); }
  const R = Array.from({ length: seca ? 52 : 84 }, () => [r() * W, r() * Hh, r.range(60, 230), r.range(1.5, seca ? 4 : 7), r() * 9, r.range(4, 13)]);
  for (const [X, Y, l, w, f, am] of R) em(() => { for (const [dw, cor] of [[w + 7, 'rgba(84,68,52,.16)'], [w + 3, 'rgba(70,54,41,.26)'], [w * .8, 'rgba(56,43,33,.40)'], [w * .35, 'rgba(36,27,21,.45)']]) { x.strokeStyle = cor; x.lineWidth = dw; x.lineCap = 'round'; x.beginPath(); for (let i = 0; i <= 14; i++) { const u = i / 14, a = X + Math.sin(u * 5 + f) * am + Math.sin(u * 13 + f * 2) * 2.5, b = Y + u * l; i ? x.lineTo(a, b) : x.moveTo(a, b); } x.stroke(); } });
  for (let i = 0; i < 150; i++) { const X = r() * W, Y = r() * Hh, l = r.range(5, 18), q = r.range(-3, 3); em(() => { x.strokeStyle = 'rgba(58,44,34,.30)'; x.lineWidth = r.range(.8, 2); x.beginPath(); x.moveTo(X, Y); x.lineTo(X + l, Y + q); x.stroke(); }); }
  const D = x.getImageData(0, 0, W, Hh); for (let i = 0; i < D.data.length; i += 4) { const k = (r() - .5) * 26; for (let j = 0; j < 3; j++) D.data[i + j] += k; } x.putImageData(D, 0, 0); return textura(c, true);
}

// ---------- modelos ----------
// um galho: tubo curvo que afina; devolve a ponta e a direção dela
function tubo(M, p, d, l, r0, r1, lados, voltas, r, torto, sobe, pe = 0) {
  const P = [], T = d.clone().normalize(), c = p.clone(), e = V(); P.push([c.clone(), T.clone(), r0]); const b = V(r() - .5, r() - .5, r() - .5); for (let i = 1; i <= voltas; i++) { const u = i / voltas; b.add(e.set(r() - .5, r() - .5, r() - .5).multiplyScalar(.9)).multiplyScalar(.75); T.addScaledVector(b, torto).addScaledVector(CIMA, sobe / voltas).normalize(); c.addScaledVector(T, l / voltas); P.push([c.clone(), T.clone(), lerp(r0, r1, u)]); }
  const X = V(), Y = V(), o = M.P.length / 3, rep = Math.max(1, Math.round(r0 * TAU / .55)); X.set(1, 0, 0); let h = r() * 3; P.forEach(([q, t, ra], i) => { X.addScaledVector(t, -X.dot(t)); if (X.lengthSq() < .01) X.set(0, 0, 1).addScaledVector(t, -t.z); X.normalize(); Y.crossVectors(t, X); if (i) h += q.distanceTo(P[i - 1][0]) / 1.15; for (let s = 0; s <= lados; s++) { const a = s / lados * TAU, raiz = pe && i < 2 ? 1 + pe * (i ? .22 : 1) * (.45 + .55 * Math.max(0, Math.sin(a * 5 + 1))) : 1, n = e.copy(X).multiplyScalar(Math.cos(a)).addScaledVector(Y, Math.sin(a)); M.P.push(q.x + n.x * ra * raiz, q.y + n.y * ra * raiz, q.z + n.z * ra * raiz); M.N.push(n.x, n.y + (pe && !i ? .5 : 0), n.z); M.U.push(s / lados * rep, h); const k = pe ? .62 + .38 * smooth(0, .5, i / voltas) : .92; M.C.push(k, k, k); } });
  for (let i = 0; i < voltas; i++) for (let s = 0; s < lados; s++) { const a = o + i * (lados + 1) + s, b2 = a + lados + 1; M.I.push(a, a + 1, b2, a + 1, b2 + 1, b2); } return [c, T];
}
const malha = () => ({ P: [], N: [], U: [], C: [], I: [] });
function geo(M) { const g = new THREE.BufferGeometry(); for (const [k, q, n] of [['position', M.P, 3], ['normal', M.N, 3], ['uv', M.U, 2], ['color', M.C, 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(q, n)); if (M.F) g.setAttribute('bal', new THREE.Float32BufferAttribute(M.F, 1)); g.setIndex(M.I); return g; }
function desvia(d, ab, gi) { const a = V(Math.abs(d.y) < .9 ? 0 : 1, Math.abs(d.y) < .9 ? 1 : 0, 0), x = V().crossVectors(d, a).normalize(), y = V().crossVectors(d, x); return d.clone().multiplyScalar(Math.cos(ab)).addScaledVector(x, Math.sin(ab) * Math.cos(gi)).addScaledVector(y, Math.sin(ab) * Math.sin(gi)).normalize(); }
// seca: sem folhas, mais torta. Medidas em metros
function modelo(semente, seca) {
  const r = rng(semente), A = malha(), L = malha(), Z = [], alt = seca ? r.range(1.3, 1.9) : r.range(2.0, 2.7), r0 = seca ? .17 : .27; const [t, d] = tubo(A, V(0, -.25, 0), V(r.range(-.16, .16), 1, r.range(-.16, .16)), alt + .25, r0, r0 * .70, 10, 5, r, seca ? .17 : .09, .1, seca ? .9 : .75);
  const n1 = seca ? 3 : 4, g0 = r() * TAU; for (let i = 0; i < n1; i++) { const meio = !seca && !i, d1 = desvia(d, meio ? r.range(.10, .22) : r.range(.62, .95), g0 + i * TAU / (n1 - (seca ? 0 : 1)) + r.range(-.3, .3)), l1 = seca ? r.range(.9, 1.5) : meio ? r.range(1.7, 2.1) : r.range(1.5, 2.1), ra = r0 * (meio ? .60 : .46), [p1, e1] = tubo(A, t.clone().addScaledVector(d, -.06), d1, l1, ra, ra * .55, 7, 4, r, seca ? .22 : .13, seca ? .15 : .45);
    const n2 = seca ? 2 : 3; for (let j = 0; j < n2; j++) { const d2 = desvia(e1, r.range(.45, .85), j / n2 * TAU + r() * 1.2), l2 = l1 * r.range(.52, .72), [p2, e2] = tubo(A, p1, d2, l2, ra * .52, ra * .24, 5, 3, r, seca ? .26 : .15, .25); if (!seca) Z.push([p1.clone().lerp(p2, .55), e2.clone(), .85]);
      for (let k = 0; k < (seca ? 2 : 3); k++) { const d3 = desvia(e2, r.range(.4, .95), k / 3 * TAU + r() * 1.5), [p3, e3] = tubo(A, p2, d3, l2 * r.range(.5, .75), ra * .23, ra * .06, 4, 2, r, .2, .15); if (!seca) Z.push([p3, e3, 1], [p2.clone().lerp(p3, .5), e3.clone(), .9]); } } }
  // de longe: só o tronco e os galhos mestres
  const x = (i, k) => A.P[A.I[i] * 3 + k], larg = t => Math.hypot(x(t, 0) - x(t + 1, 0), x(t, 1) - x(t + 1, 1), x(t, 2) - x(t + 1, 2)), m = { perto: geo(A) }, I = []; for (let t = 0; t < A.I.length; t += 3) if (larg(t - t % 6) > (seca ? .028 : .05)) I.push(A.I[t], A.I[t + 1], A.I[t + 2]); m.longe = geo({ ...A, I });
  if (seca) return m;
  const c = V(), mi = V(1e9, 1e9, 1e9), ma = V(-1e9, -1e9, -1e9); for (const z of Z) { mi.min(z[0]); ma.max(z[0]); } c.addVectors(mi, ma).multiplyScalar(.5); c.y = lerp(mi.y, ma.y, .38); const ra = V().subVectors(ma, mi).multiplyScalar(.5).addScalar(.55);
  // placas de folhas em volta de cada ponta, viradas para fora; por dentro e por baixo a copa é mais escura
  const placas = (M, passo, tam) => { M.F = []; const q = rng(semente + 7), n = V(), u = V(), w = V(), f = V(), s = V(); let id = 0; for (const [p, dz, k] of Z) for (let i = 0; i < 5; i++) { const a = q() * TAU, b = q.range(-.5, 1), h = q.range(.10, .42), ce = V(p.x + Math.cos(a) * h, p.y + b * .28, p.z + Math.sin(a) * h), l = q.range(.86, 1.24) * k * tam, qa = q() * 4 | 0, gi = q.range(-1, 1), to = q.range(-.9, .9), v = q.range(.86, 1.14); if (id++ % passo) continue;
      f.subVectors(ce, c).divide(ra); const dist = clamp(f.length(), 0, 1.2); f.normalize(); n.copy(f).add(s.set(gi, to * .5 + .25, q.range(-1, 1)).multiplyScalar(.85)).normalize(); u.copy(dz).addScaledVector(f, .6); u.y -= .15; u.addScaledVector(n, -u.dot(n)).normalize(); w.crossVectors(u, n); const o = M.P.length / 3, sombra = (.40 + .60 * smooth(.25, 1, dist)) * (.74 + .26 * smooth(-.7, .5, f.y)) * v;
      for (const [x, y] of [[-.5, -.12], [.5, -.12], [.5, .88], [-.5, .88]]) { const px = ce.x + (w.x * x + u.x * y) * l, py = ce.y + (w.y * x + u.y * y) * l, pz = ce.z + (w.z * x + u.z * y) * l; M.P.push(px, py, pz); s.set(px, py, pz).sub(c).divide(ra).normalize(); s.lerp(n, .25).normalize(); M.N.push(s.x, s.y + .12, s.z); M.U.push((qa & 1) * .5 + (x + .5) * .5, (qa >> 1) * .5 + (1 - (y + .12)) * .5); M.C.push(sombra, sombra, sombra); M.F.push((y + .12) * .6 + .4 + q.range(0, .001)); }
      M.I.push(o, o + 1, o + 2, o, o + 2, o + 3); } return geo(M); };
  m.folhas = placas(L, 1, 1); m.folhasL = placas(malha(), 4, 1.85); return m;
}

// ---------- materiais ----------
const VENTO = `vec3 bp=instanceMatrix[3].xyz; float fa=bp.x*.13+bp.z*.17; float am=max(0.,position.y-1.2)*.012; vec2 ba=vec2(.94,.34)*(sin(tv*.9+fa)*.6+sin(tv*2.1+fa*2.)*.25+.5)*am;`;
function mats() {
  const comum = (m, folha) => { m.onBeforeCompile = s => { if (!m.isMeshDepthMaterial) nevoa(s); s.uniforms.tv = TEMPO; s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nuniform float tv; ${folha ? 'attribute float bal;' : ''}`).replace('#include <begin_vertex>', `#include <begin_vertex>\n { ${VENTO} mat3 gi=mat3(instanceMatrix); vec3 e=vec3(ba.x,0.,ba.y); ${folha ? 'e+=vec3(sin(tv*3.7+position.x*3.+position.y*2.+fa),sin(tv*4.9+position.z*3.1+fa)*.7,sin(tv*4.3+position.y*2.7+position.x))*.030*bal;' : ''} transformed+=(e*gi)/max(.2,dot(gi[1],gi[1])); }`);
    if (!folha) return; const AL = '#include <map_fragment>\n { vec2 tx=vUvX*1024.; float mp=max(0.,.5*log2(max(dot(dFdx(tx),dFdx(tx)),dot(dFdy(tx),dFdy(tx))))); diffuseColor.a=min(1.,diffuseColor.a*(1.+mp*.28)); }'; s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', AL.replaceAll('vUvX', 'vMapUv'));
    if (m.isMeshDepthMaterial) return; // luz que atravessa a folha quando o sol está atrás dela
    Object.assign(s.uniforms, CLARAO, { lamps: LAMPS }); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform vec4 lamps[6];\n#define LN ${QL.lamps}\n${RUAS}`).replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal;').replace('#include <opaque_fragment>', `{ vec3 V=normalize(-vViewPosition), S=(viewMatrix*vec4(solD,0.)).xyz; float b=pow(max(-dot(V,S),0.),4.), w=max(0.,-dot(normal,S)); outgoingLight+=diffuseColor.rgb*solC*vec3(1.05,1.15,.45)*(b*.75+w*.16)*vColor.g; } { vec3 wP=cameraPosition-transpose(mat3(viewMatrix))*vViewPosition; float lp=ruas(wP,1.); for(int i=0;i<LN;i++) lp+=lampada(lamps[i],wP,vec3(0.,1.,0.)); outgoingLight+=diffuseColor.rgb*lp/(1.+lp*.55)*vec3(1.,.60,.26)*.45; }\n#include <opaque_fragment>`); }; m.customProgramCacheKey = () => 'arvore' + folha + m.type; return m; };
  const f = folhas(), T = { map: f, alphaTest: .42, side: THREE.DoubleSide }, tr = k => { const t = casca(k); return comum(new THREE.MeshStandardMaterial({ map: t, bumpMap: t, bumpScale: 2.2, vertexColors: true, roughness: .95, metalness: 0 }), 0); };
  return { casca: tr(false), seca: tr(true), folha: comum(new THREE.MeshLambertMaterial({ ...T, vertexColors: true, alphaToCoverage: true }), 1), sFolha: comum(new THREE.MeshDepthMaterial({ ...T, depthPacking: THREE.RGBADepthPacking }), 1), sTronco: comum(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), 0) };
}

export class Arvores {
  // L: [x, y, z, tamanho, seca]
  constructor(L, grupo) {
    const r = rng(44), M = mats(); this.p = { x: 1e9, z: 1e9 }; this.g = grupo; this.K = [11, 23, 37, 58].map(s => [s, false]).concat([71, 83, 97].map(s => [s, true])).map(([s, seca]) => ({ seca, m: modelo(s, seca), L: [] })); const V4 = this.K.filter(k => !k.seca), S3 = this.K.filter(k => k.seca), m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    for (const [x, y, z, s, seca] of L) { const a = seca ? S3 : V4, k = a[r() * a.length | 0]; q.setFromEuler(e.set(r.range(-.05, .05), r() * TAU, r.range(-.05, .05))); m4.compose(V(x, y, z), q, V(s, s * r.range(.92, 1.12), s)); k.L.push({ x, z, m: m4.toArray(), c: seca ? [r.range(.85, 1.1), r.range(.85, 1.05), r.range(.82, 1)] : (t => [lerp(1.02, 1.42, t), lerp(.90, 1.0, t), lerp(.95, .66, t)])(r() ** 1.6) }); }
    const faz = (geom, mat, n, sombra, sm) => { const o = new THREE.InstancedMesh(geom, mat, Math.max(1, n)); o.instanceMatrix.setUsage(THREE.DynamicDrawUsage); o.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, n) * 3).fill(1), 3); o.frustumCulled = false; o.count = 0; o.castShadow = sombra; if (sm) o.customDepthMaterial = sm; o.receiveShadow = true; o.name = 'arvore'; grupo.add(o); return o; };
    for (const k of this.K) { const n = k.L.length, t = k.seca ? M.seca : M.casca; k.P = [faz(k.m.perto, t, n, true, M.sTronco)]; k.D = [faz(k.m.longe, t, n, false)]; if (!k.seca) { k.P.push(faz(k.m.folhas, M.folha, n, true, M.sFolha)); k.D.push(faz(k.m.folhasL, M.folha, n, false)); } }
  }
  // perto: modelo inteiro com sombra; longe: modelo leve; muito longe some na poeira
  update(p, alcance) {
    if (Math.hypot(p.x - this.p.x, p.z - this.p.z) < 4 && alcance === this.al) return; this.p = { x: p.x, z: p.z }; this.al = alcance;
    for (const k of this.K) { let a = 0, b = 0; for (const t of k.L) { const d = Math.hypot(t.x - p.x, t.z - p.z); if (d > alcance) continue; const perto = d < 75, i = perto ? a++ : b++; for (const o of perto ? k.P : k.D) { o.instanceMatrix.array.set(t.m, i * 16); o.instanceColor.array.set(o.material.alphaTest ? t.c : k.seca ? t.c : [1, 1, 1], i * 3); } } for (const [L, n] of [[k.P, a], [k.D, b]]) for (const o of L) { o.count = n; o.instanceMatrix.needsUpdate = o.instanceColor.needsUpdate = true; } }
  }
}
