// Móveis e objetos realistas (assets/moveis.bin). Cada peça existe uma vez só na placa e é desenhada em cópias; a posição de todas as cópias do mundo
// fica numa textura, montada antes da partida. Andando, só muda a lista de quem aparece: nada é criado nem enviado no meio do jogo.
import { THREE, REFLEXO, LUZES, CUBO, LAMPS, QL, nevoa } from './geo.js';
import { GI, giU } from './gi.js';
import { NOVO } from './data.js';
export const PECA = new Map(), VIDRO = new Set(), PM = { a: { value: null }, b: { value: null }, c: { value: null }, tecla: { value: new Float32Array(89) }, lugar: { value: null }, quem: { value: null } };
const COPIA = `attribute float vaga; uniform highp sampler2D lugar; uniform highp usampler2D quem;
  mat4 copia(){ int v=int(vaga+.5), i=int(texelFetch(quem,ivec2(v&127,v>>7),0).r)*3; vec4 a=texelFetch(lugar,ivec2(i&127,i>>7),0), b=texelFetch(lugar,ivec2((i+1)&127,(i+1)>>7),0), c=texelFetch(lugar,ivec2((i+2)&127,(i+2)>>7),0); return mat4(a.x,b.x,c.x,0.,a.y,b.y,c.y,0.,a.z,b.z,c.z,0.,a.w,b.w,c.w,1.); }`;
// Texturas vão direto para a placa, uma por vez, sem passar pela memória do jogo; ate a última chegar, os móveis esperam.
export async function pilha(R, baixa, n, lado, aniso, srgb, cada) {
  const t = new THREE.DataArrayTexture(null, lado, lado, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = false; t.anisotropy = aniso; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.mipmaps = []; t.needsUpdate = true;
  const gl = R.getContext(), nv = Math.log2(lado) + 1 | 0, T = gl.createTexture(), P = R.properties.get(t); let ini = false;
  const liga = () => { R.state.activeTexture(gl.TEXTURE0); R.state.bindTexture(gl.TEXTURE_2D_ARRAY, T); };
  liga(); gl.texStorage3D(gl.TEXTURE_2D_ARRAY, nv, srgb ? gl.SRGB8_ALPHA8 : gl.RGBA8, lado, lado, n); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.REPEAT], [gl.TEXTURE_WRAP_T, gl.REPEAT], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR]]) gl.texParameteri(gl.TEXTURE_2D_ARRAY, k, v);
  const af = gl.getExtension('EXT_texture_filter_anisotropic'); if (af && aniso > 1) gl.texParameterf(gl.TEXTURE_2D_ARRAY, af.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(aniso, gl.getParameter(af.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));
  P.__webglTexture = T; P.__webglInit = true; P.__version = t.version; void ini;
  let i = 0; const um = async () => { while (i < n) { const k = i++, b = await createImageBitmap(await baixa(k), { colorSpaceConversion: 'none', premultiplyAlpha: 'none', resizeWidth: lado, resizeHeight: lado, resizeQuality: 'high' }); liga(); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4); gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE); gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, k, lado, lado, 1, gl.RGBA, gl.UNSIGNED_BYTE, b); b.close(); cada?.(); } };
  await Promise.all([um(), um(), um(), um()]); liga(); gl.generateMipmap(gl.TEXTURE_2D_ARRAY); R.state.unbindTexture(); return t;
}
export async function carregaMoveis(R, dir, lado, aniso, cada) {
  const [b, g] = await Promise.all(['moveis.bin', 'moveis.img'].map(async f => { const r = await fetch(dir + f + NOVO); if (!r.ok) throw new Error(f); return r.arrayBuffer(); })), l = new DataView(b).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, l))), o0 = 4 + l, al = n => (n + 3) & ~3, N = h.camadas; (h.vidro || []).forEach(i => VIDRO.add(i));
  let j = 0; for (const k of 'abc') { const w = j++; PM[k].value = await pilha(R, async i => { const [o, n] = h.tex[i * 3 + w]; return new Blob([new Uint8Array(g, o, n)], { type: 'image/webp' }); }, N, k === 'c' ? lado >> 1 : lado, aniso, k === 'a', cada); }
  for (const q of h.objetos) { let o = o0 + q.o; const n = q.n; q.p = new Uint16Array(b, o, n * 3); o += al(n * 6); q.uv = new Uint16Array(b, o, n * 2); o += al(n * 4); q.nr = new Int8Array(b, o, n * 3); o += al(n * 3); q.cm = new Uint8Array(b, o, n * 2); o += al(n * 2); q.ix = new (n < 65536 ? Uint16Array : Uint32Array)(b, o, q.i); PECA.set(q.nome, q); }
}
// texturas em camadas num arquivo só, duas por camada. corpo.img: mão, armas, cavalos e personagens (cor em a, relevo + brilho em b); fumaca.img: fumaça e explosão
const PACOTE = {}; export async function carregaCamadas(R, url, lado, aniso, alvo, srgb, cada) {
  const g = await (PACOTE[url] ||= fetch(url + NOVO).then(r => { if (!r.ok) throw new Error(url); return r.arrayBuffer(); })), l = new DataView(g).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(g, 4, l)));
  let j = 0; for (const k of 'ab') { const w = j++; alvo[k].value = await pilha(R, async i => { const [o, n] = h.tex[i * 2 + w]; return new Blob([new Uint8Array(g, 4 + l + o, n)], { type: 'image/webp' }); }, h.camadas, lado, aniso, srgb && !w, cada); }
}
export function material(op = {}) {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, ...op }); m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { pa: PM.a, pb: PM.b, pc: PM.c, tecla: PM.tecla, lugar: PM.lugar, quem: PM.quem, lamps: LAMPS, ...CUBO }); nevoa(s); giU(s);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aU, aC; varying vec2 vU; varying float vC; varying vec3 vWP, vWN; uniform float tecla[89]; ' + COPIA).replace('#include <beginnormal_vertex>', 'mat4 cp=copia(); vec3 objectNormal=normalize(mat3(cp)*(normal/vec3(dot(cp[0],cp[0]),dot(cp[1],cp[1]),dot(cp[2],cp[2]))));').replace('#include <begin_vertex>', 'vec3 transformed=(cp*vec4(position,1.)).xyz;\n vU=aU; vC=aC.x; int kt=int(aC.y+.5); if(kt>0&&kt<89) transformed.y-=tecla[kt]*.0085; vWP=transformed; vWN=objectNormal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${QL.leve ? '#define LEVE\n' : ''}#define LN ${QL.lamps}\nuniform highp sampler2DArray pa, pb, pc; uniform vec4 lamps[6]; varying vec2 vU; varying float vC; varying vec3 vWP, vWN; ${REFLEXO} ${GI}`)
      .replace('#include <color_fragment>', 'vec3 uC=vec3(vU,floor(vC+.5)); diffuseColor.rgb=texture(pa,uC).rgb; vec3 bT=texture(pb,uC).rgb, cT=texture(pc,uC).rgb; diffuseColor.rgb*=mix(.55,1.,bT.b);')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(cT.r,.05,1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=cT.g;')
      .replace('#include <normal_fragment_maps>', '{ vec3 q0=dFdx(-vViewPosition), q1=dFdy(-vViewPosition); vec2 s0=dFdx(vU), s1=dFdy(vU); vec3 a=cross(q1,normal), b=cross(normal,q0), T=a*s0.x+b*s1.x, B=a*s0.y+b*s1.y; float d=max(dot(T,T),dot(B,B)); vec2 n=bT.rg*2.-1.; normal=normalize(normal+(T*n.x-B*n.y)*(d==0.?0.:inversesqrt(d))); }')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=diffuseColor.rgb*cT.b*3.2;')
      .replace('#include <lights_fragment_end>', LUZES + '\n#include <lights_fragment_end>');
    if (op.transparent) s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', '{ float fv=1.-abs(dot(normalize(vViewPosition),normal)); float cl=dot(diffuseColor.rgb,vec3(.33)); diffuseColor.a=clamp(mix(.16,.62,smoothstep(.5,.0,cl))+pow(fv,3.)*.6+dot(outgoingLight,vec3(.18)),0.,.97); }\n#include <opaque_fragment>');
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight=vec3(outgoingLight.r>=0.?min(outgoingLight.r,24.):0.,outgoingLight.g>=0.?min(outgoingLight.g,24.):0.,outgoingLight.b>=0.?min(outgoingLight.b,24.):0.);\n#include <opaque_fragment>');
  }; m.customProgramCacheKey = () => 'movel' + QL.lamps + !!op.transparent; return m;
}
const Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), S = new THREE.Vector3(), LADO = 128;
// material da sombra: a mesma conta de lugar
const sombra = () => { const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }); m.onBeforeCompile = s => { Object.assign(s.uniforms, { lugar: PM.lugar, quem: PM.quem }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + COPIA).replace('#include <begin_vertex>', 'vec3 transformed=(copia()*vec4(position,1.)).xyz;'); }; m.customProgramCacheKey = () => 'movelsombra'; return m; };
export const monta = (x, y, z, ry = 0, e = 1, rx = 0, rz = 0) => new THREE.Matrix4().compose(V.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz, 'YXZ')), typeof e === 'number' ? S.setScalar(e) : S.set(...e));
const esc = (e, i) => Math.hypot(e[i * 4], e[i * 4 + 1], e[i * 4 + 2]);
// a malha de uma peça, com o vidro dela no fim
function malhaPeca(g) {
  const s = [0, 1, 2].map(i => (g.hi[i] - g.lo[i]) / 65535), us = (g.u1[0] - g.u0[0]) / 65535, vs = (g.u1[1] - g.u0[1]) / 65535, p = new Float32Array(g.n * 3), nr = new Int8Array(g.n * 4), uv = new Float32Array(g.n * 2), cm = new Uint8Array(g.n * 4), ix = new (g.n < 65536 ? Uint16Array : Uint32Array)(g.i); let k = 0, kv = g.i;
  for (let i = 0; i < g.n; i++) { for (let j = 0; j < 3; j++) { p[i * 3 + j] = g.p[i * 3 + j] * s[j] + g.lo[j]; nr[i * 4 + j] = g.nr[i * 3 + j]; } if (!g.nr[i * 3] && !g.nr[i * 3 + 1] && !g.nr[i * 3 + 2]) nr[i * 4 + 1] = 127; uv[i * 2] = g.uv[i * 2] * us + g.u0[0]; uv[i * 2 + 1] = g.uv[i * 2 + 1] * vs + g.u0[1]; cm[i * 4] = g.cm[i * 2]; cm[i * 4 + 1] = g.cm[i * 2 + 1]; }
  for (let i = 0; i < g.i; i += 3) { const v = VIDRO.has(g.cm[g.ix[i] * 2]); if (v) kv -= 3; for (let j = 0; j < 3; j++) ix[v ? kv + j : k++] = g.ix[i + j]; }
  const G = new THREE.InstancedBufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(p, 3)); G.setAttribute('normal', new THREE.BufferAttribute(nr, 4, true)); G.setAttribute('aU', new THREE.BufferAttribute(uv, 2)); G.setAttribute('aC', new THREE.BufferAttribute(cm, 4)); G.setIndex(new THREE.BufferAttribute(ix, 1)); if (k) G.addGroup(0, k, 0); if (kv < g.i) G.addGroup(kv, g.i - kv, 1); return G;
}
// versão simples de uma peça, para quem joga na média ou na baixa: pontos vizinhos da mesma parte da textura viram um só. De longe a forma é a mesma
function simples(g) {
  const m = Math.max(...[0, 1, 2].map(i => g.hi[i] - g.lo[i])), c = [0, 1, 2].map(i => Math.max(1, Math.round((g.hi[i] - g.lo[i]) / m * 15))), K = new Map(), R = new Uint32Array(g.n), ix = [], q = (v, n) => Math.round(v / 65535 * n);
  for (let i = 0; i < g.n; i++) { const a = [0, 1, 2].map(j => q(g.p[i * 3 + j], c[j])).join() + '|' + g.cm[i * 2] + '|' + (q(g.uv[i * 2], 9) * 10 + q(g.uv[i * 2 + 1], 9)) + '|' + [0, 1, 2].map(j => Math.round(g.nr[i * 3 + j] / 90)).join(), v = K.get(a); if (v === undefined) { K.set(a, i); R[i] = i; } else R[i] = v; }
  for (let i = 0; i < g.i; i += 3) { const a = R[g.ix[i]], b = R[g.ix[i + 1]], d = R[g.ix[i + 2]]; if (a !== b && b !== d && a !== d) ix.push(a, b, d); } return ix.length < g.i * .75 ? { ...g, ix: new (g.n < 65536 ? Uint16Array : Uint32Array)(ix), i: ix.length } : null;
}
// até onde cada tamanho de peça aparece: o que ocuparia menos de ~12 pontos da tela não é desenhado. Nada que esconda uma pessoa some
const DEGRAU = [12, 18, 26, 40, 60], FAIXA = d => { let i = 0; while (i < 5 && d >= DEGRAU[i] * QL.perto) i++; return i + 1; };
export class Moveis {
  constructor(scene) { this.S = scene; this.G = []; this.mat = [material(), material({ transparent: true, depthWrite: false })]; this.g = new THREE.Group(); this.g.name = 'moveis'; this.g.matrixAutoUpdate = false; this.T = []; scene.add(this.g); }
  // G: grupos {x, y, z, r, alc, L: [{n: nome, m: Matrix4}]}; alc = até onde aparece. Chamado uma vez, com as peças já carregadas
  prepara(G = this.G) {
    this.G = G; const D = new Map(); let n = 0; for (const g of G) { g.q = []; for (const q of g.L) { const P = PECA.get(q.n); if (!P) continue; let t = D.get(q.n); if (!t) D.set(q.n, t = { P, n: 0, maior: 0, i0: n }); const e = q.m.elements; t.maior = Math.max(t.maior, ...[0, 1, 2].map(i => (P.hi[i] - P.lo[i]) * esc(e, i))); t.n++; g.q.push([t, n++, Math.max(...[0, 1, 2].map(i => (P.hi[i] - P.lo[i]) * esc(e, i)))]); } g.q.sort((a, b) => b[2] - a[2]); g.c = g.alc <= 30 ? 50 : 70; }
    const H = Math.max(1, Math.ceil(n * 3 / LADO)), L = new Float32Array(LADO * H * 4); let i = 0; for (const g of G) for (const q of g.L) if (PECA.has(q.n)) { const e = q.m.elements, o = i++ * 12; for (let l = 0; l < 3; l++) for (let c = 0; c < 4; c++) L[o + l * 4 + c] = e[c * 4 + l]; }
    const tx = PM.lugar.value = new THREE.DataTexture(L, LADO, H, THREE.RGBAFormat, THREE.FloatType); tx.needsUpdate = true; this.Q = new Uint16Array(LADO * Math.max(1, Math.ceil(n * (QL.perto < 1 ? 2 : 1) / LADO))); const tq = PM.quem.value = new THREE.DataTexture(this.Q, LADO, this.Q.length / LADO, THREE.RedIntegerFormat, THREE.UnsignedShortType); tq.internalFormat = 'R16UI'; tq.unpackAlignment = 2; tq.needsUpdate = true;
    const so = sombra(); let v = 0; const cria = (nome, t, P) => { const g = malhaPeca(P), a = new Float32Array(t.n); for (let j = 0; j < t.n; j++) a[j] = v + j; g.setAttribute('vaga', new THREE.InstancedBufferAttribute(a, 1)); g.instanceCount = 0; const m = new THREE.Mesh(g, this.mat); m.frustumCulled = false; m.matrixAutoUpdate = false; m.receiveShadow = true; m.castShadow = t.maior > .42 && !nome.startsWith('quadro') && nome !== 'tapete' && nome !== 'piano_teclas'; m.customDepthMaterial = so; m.visible = false; m.name = nome; t.m = m; t.v = v; t.k = 0; v += t.n; this.T.push(t); this.g.add(m); };
    for (const [nome, t] of D) { cria(nome, t, t.P); const P = QL.perto < 1 && t.P.i > 900 && simples(t.P); if (P) cria(nome, t.s = { n: t.n, i0: t.i0, maior: t.maior }, P); }
    for (const g of G) g.L = null; this.ve = new Uint8Array(G.length); this.pr = true;
  }
  // tudo que está bem perto já aparece? (desde que as peças carregaram, sempre)
  pronto() { return this.pr; }
  // fr: o que a câmera enxerga. Perto entra sempre, porque a sombra e o reflexo também usam
  update(p, fr) {
    if (!this.pr) return; const { G, ve } = this; let mudou = false; for (let i = 0; i < G.length; i++) { const g = G[i], d = Math.hypot(p.x - g.x, p.z - g.z) - g.r; let v = d < g.alc ? FAIXA(d) : 0; if (v && d > 16 && fr) { const s = this.s ||= new THREE.Sphere(); s.center.set(g.x, g.y, g.z); s.radius = g.r + 6; if (!fr.intersectsSphere(s)) v = 0; } if (v !== ve[i]) { ve[i] = v; mudou = true; } }
    if (!mudou) return; for (const t of this.T) t.k = 0; for (let i = 0; i < G.length; i++) if (ve[i]) { const q = G[i].q; const v = ve[i], min = v > 1 ? DEGRAU[v - 2] / G[i].c : 0; for (let j = 0; j < q.length && q[j][2] >= min; j++) { const t = v > 1 && q[j][0].s || q[j][0]; this.Q[t.v + t.k++] = q[j][1]; } } for (const t of this.T) { t.m.visible = t.k > 0; t.m.geometry.instanceCount = t.k; } PM.quem.value.needsUpdate = true;
  }
  // todas as peças na lista, para a placa receber tudo na tela de carregar
  todas() { for (const t of this.T) { this.Q[t.v] = t.i0; t.m.visible = true; t.m.geometry.instanceCount = 1; } if (this.pr) { this.ve.fill(2); PM.quem.value.needsUpdate = true; } }
}
