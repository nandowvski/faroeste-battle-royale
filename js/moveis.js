// Móveis e objetos realistas (assets/moveis.bin): cada construção perto junta os seus numa malha só; longe, somem.
import { THREE, REFLEXO, LUZES, CUBO, LAMPS, QL, nevoa } from './geo.js';
import { GI, giU } from './gi.js';
export const PECA = new Map(), VIDRO = new Set(), PM = { a: { value: null }, b: { value: null }, c: { value: null }, tecla: { value: new Float32Array(89) } };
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
  const [b, g] = await Promise.all(['moveis.bin', 'moveis.img'].map(async f => { const r = await fetch(dir + f); if (!r.ok) throw new Error(f); return r.arrayBuffer(); })), l = new DataView(b).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, l))), o0 = 4 + l, al = n => (n + 3) & ~3, N = h.camadas; (h.vidro || []).forEach(i => VIDRO.add(i));
  let j = 0; for (const k of 'abc') { const w = j++; PM[k].value = await pilha(R, async i => { const [o, n] = h.tex[i * 3 + w]; return new Blob([new Uint8Array(g, o, n)], { type: 'image/webp' }); }, N, k === 'c' ? lado >> 1 : lado, aniso, k === 'a', cada); }
  for (const q of h.objetos) { let o = o0 + q.o; const n = q.n; q.p = new Uint16Array(b, o, n * 3); o += al(n * 6); q.uv = new Uint16Array(b, o, n * 2); o += al(n * 4); q.nr = new Int8Array(b, o, n * 3); o += al(n * 3); q.cm = new Uint8Array(b, o, n * 2); o += al(n * 2); q.ix = new (n < 65536 ? Uint16Array : Uint32Array)(b, o, q.i); PECA.set(q.nome, q); }
}
// texturas próprias de mão, armas, cavalos e personagens (assets/corpo.img): uma camada por peça, cor em a e relevo + brilho em b
let corpo; export async function carregaCorpo(R, dir, lado, aniso, alvo, cada) {
  corpo ||= fetch(dir + 'corpo.img').then(r => { if (!r.ok) throw new Error('corpo.img'); return r.arrayBuffer(); }); const g = await corpo, l = new DataView(g).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(g, 4, l)));
  let j = 0; for (const k of 'ab') { const w = j++; alvo[k].value = await pilha(R, async i => { const [o, n] = h.tex[i * 2 + w]; return new Blob([new Uint8Array(g, 4 + l + o, n)], { type: 'image/webp' }); }, h.camadas, lado, aniso, !w, cada); }
}
export function material(op = {}) {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0, ...op }); m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { pa: PM.a, pb: PM.b, pc: PM.c, tecla: PM.tecla, lamps: LAMPS, ...CUBO }); nevoa(s); giU(s);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aU, aC; varying vec2 vU; varying float vC; varying vec3 vWP, vWN; uniform float tecla[89];').replace('#include <begin_vertex>', '#include <begin_vertex>\n vU=aU; vC=aC.x; int kt=int(aC.y+.5); if(kt>0&&kt<89) transformed.y-=tecla[kt]*.0085; vWP=(modelMatrix*vec4(transformed,1.)).xyz; vWN=mat3(modelMatrix)*normal;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n#define LN ${QL.lamps}\nuniform highp sampler2DArray pa, pb, pc; uniform vec4 lamps[6]; varying vec2 vU; varying float vC; varying vec3 vWP, vWN; ${REFLEXO} ${GI}`)
      .replace('#include <color_fragment>', 'vec3 uC=vec3(vU,floor(vC+.5)); diffuseColor.rgb=texture(pa,uC).rgb; vec3 bT=texture(pb,uC).rgb, cT=texture(pc,uC).rgb; diffuseColor.rgb*=mix(.55,1.,bT.b);')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(cT.r,.05,1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=cT.g;')
      .replace('#include <normal_fragment_maps>', '{ vec3 q0=dFdx(-vViewPosition), q1=dFdy(-vViewPosition); vec2 s0=dFdx(vU), s1=dFdy(vU); vec3 a=cross(q1,normal), b=cross(normal,q0), T=a*s0.x+b*s1.x, B=a*s0.y+b*s1.y; float d=max(dot(T,T),dot(B,B)); vec2 n=bT.rg*2.-1.; normal=normalize(normal+(T*n.x-B*n.y)*(d==0.?0.:inversesqrt(d))); }')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=diffuseColor.rgb*cT.b*3.2;')
      .replace('#include <lights_fragment_end>', LUZES + '\n#include <lights_fragment_end>');
    if (op.transparent) s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', '{ float fv=1.-abs(dot(normalize(vViewPosition),normal)); float cl=dot(diffuseColor.rgb,vec3(.33)); diffuseColor.a=clamp(mix(.16,.62,smoothstep(.5,.0,cl))+pow(fv,3.)*.6+dot(outgoingLight,vec3(.18)),0.,.97); }\n#include <opaque_fragment>');
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight=vec3(outgoingLight.r>=0.?min(outgoingLight.r,24.):0.,outgoingLight.g>=0.?min(outgoingLight.g,24.):0.,outgoingLight.b>=0.?min(outgoingLight.b,24.):0.);\n#include <opaque_fragment>');
  }; m.customProgramCacheKey = () => 'movel' + QL.lamps + !!op.transparent; return m;
}
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), S = new THREE.Vector3();
// L: [{n: nome, m: Matrix4}] -> uma geometria, relativa ao centro c
export function junta(L, c = [0, 0, 0]) {
  let n = 0, ni = 0; const P = L.filter(q => PECA.has(q.n)); for (const q of P) { const g = PECA.get(q.n); n += g.n; ni += g.i; } const p = new Float32Array(n * 3), nr = new Int8Array(n * 4), uv = new Float32Array(n * 2), cm = new Uint8Array(n * 4), ix = new Uint32Array(ni); let o = 0, k = 0, kv = ni;
  for (const q of P) { const g = PECA.get(q.n), e = q.m.elements, s = [0, 1, 2].map(i => (g.hi[i] - g.lo[i]) / 65535), us = (g.u1[0] - g.u0[0]) / 65535, vs = (g.u1[1] - g.u0[1]) / 65535, K = [0, 4, 8].map(i => 1 / (e[i] ** 2 + e[i + 1] ** 2 + e[i + 2] ** 2));
    for (let i = 0; i < g.n; i++) { const a = g.p[i * 3] * s[0] + g.lo[0], b = g.p[i * 3 + 1] * s[1] + g.lo[1], d = g.p[i * 3 + 2] * s[2] + g.lo[2], j = o + i, x = g.nr[i * 3] * K[0], y = g.nr[i * 3 + 1] * K[1], w = g.nr[i * 3 + 2] * K[2], N0 = e[0] * x + e[4] * y + e[8] * w, N1 = e[1] * x + e[5] * y + e[9] * w, N2 = e[2] * x + e[6] * y + e[10] * w, tz = Math.hypot(N0, N1, N2), z = 127 / (tz || 1); p[j * 3] = e[0] * a + e[4] * b + e[8] * d + e[12] - c[0]; p[j * 3 + 1] = e[1] * a + e[5] * b + e[9] * d + e[13] - c[1]; p[j * 3 + 2] = e[2] * a + e[6] * b + e[10] * d + e[14] - c[2]; nr[j * 4] = N0 * z; nr[j * 4 + 1] = tz ? N1 * z : 127; nr[j * 4 + 2] = N2 * z; uv[j * 2] = g.uv[i * 2] * us + g.u0[0]; uv[j * 2 + 1] = g.uv[i * 2 + 1] * vs + g.u0[1]; cm[j * 4] = g.cm[i * 2]; cm[j * 4 + 1] = g.cm[i * 2 + 1]; }
    for (let i = 0; i < g.i; i += 3) { const a = g.ix[i]; if (VIDRO.has(g.cm[a * 2])) { kv -= 3; ix[kv] = a + o; ix[kv + 1] = g.ix[i + 1] + o; ix[kv + 2] = g.ix[i + 2] + o; } else { ix[k++] = a + o; ix[k++] = g.ix[i + 1] + o; ix[k++] = g.ix[i + 2] + o; } } o += g.n; }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(p, 3)); G.setAttribute('normal', new THREE.BufferAttribute(nr, 4, true)); G.setAttribute('aU', new THREE.BufferAttribute(uv, 2)); G.setAttribute('aC', new THREE.BufferAttribute(cm, 4)); G.setIndex(new THREE.BufferAttribute(ix, 1)); G.computeBoundingSphere(); if (k) G.addGroup(0, k, 0); if (kv < ni) G.addGroup(kv, ni - kv, 1); return G;
}
export const monta = (x, y, z, ry = 0, e = 1, rx = 0, rz = 0) => new THREE.Matrix4().compose(V.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz, 'YXZ')), typeof e === 'number' ? S.setScalar(e) : S.set(...e));
export class Moveis {
  constructor(scene) { this.S = scene; this.G = []; this.mat = [material(), material({ transparent: true, depthWrite: false })]; }
  // grupo: {x, y, z, r, L, alc}; alc = até onde aparece
  poe(g) { this.G.push(g); }
  malha(g, L, sombra) { if (!L.length) return; const m = new THREE.Mesh(junta(L, [g.x, g.y, g.z]), this.mat); m.position.set(g.x, g.y, g.z); m.updateMatrixWorld(); m.matrixAutoUpdate = false; m.castShadow = sombra; m.receiveShadow = true; g.mesh.add(m); m.matrixWorldNeedsUpdate = true; }
  // tudo que está bem perto já virou malha?
  pronto(p) { return PECA.size && this.G.every(g => g.mesh || Math.hypot(p.x - g.x, p.z - g.z) - g.r > 6); }
  update(p) {
    if (!PECA.size) return; let fez = false; for (const g of this.G) { const d = Math.hypot(p.x - g.x, p.z - g.z) - g.r, ve = d < g.alc; if (ve && !g.mesh && !fez) { fez = true; g.mesh = new THREE.Group(); const gr = q => { const p = PECA.get(q.n), e = q.m.elements; return p && Math.max(...[0, 1, 2].map(i => (p.hi[i] - p.lo[i]) * Math.hypot(e[i * 4], e[i * 4 + 1], e[i * 4 + 2]))) > .42 && !q.n.startsWith('quadro') && q.n !== 'tapete' && q.n !== 'piano_teclas'; }; this.malha(g, g.L.filter(gr), true); this.malha(g, g.L.filter(q => !gr(q)), false); this.S.add(g.mesh); g.mesh.updateMatrixWorld(true); } if (g.mesh) { g.mesh.visible = ve; if (d > g.alc + 60) { this.S.remove(g.mesh); g.mesh.children.forEach(m => m.geometry.dispose()); g.mesh = null; } } }
  }
}
