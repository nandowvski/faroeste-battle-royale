// Luz que entra pela porta e pela janela, bate no chão e se espalha: cada construção perto ganha uma grade de luz calculada em segundo plano.
import * as THREE from '../vendor/three.module.min.js';
const N = 6, SX = 32, SY = 16, SZ = 32, A = new Uint8Array(SX * SY * SZ * N * 4), B = new Uint8Array(SX * SY * SZ * N * 4);
const tex = d => { const t = new THREE.Data3DTexture(d, SX, SY, SZ * N); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 4; t.needsUpdate = true; return t; };
const U = { giA: { value: tex(A) }, giB: { value: tex(B) }, giM: { value: Array.from({ length: N }, () => new THREE.Vector4()) }, giS: { value: Array.from({ length: N }, () => new THREE.Vector3(1, 1, 1)) }, giN: { value: Array.from({ length: N }, () => new THREE.Vector3(1, 1, 1)) } };
// nt: quanto é noite; luzM: a luz dos lampiões de rua e das casas no chão do mapa inteiro
const vazio = new THREE.DataTexture(new Uint8Array([0]), 1, 1, THREE.RedFormat); vazio.needsUpdate = true; export const CLARAO = { nt: { value: 0 }, luzM: { value: vazio } };
export const RUAS = 'uniform float nt; uniform sampler2D luzM; float ruas(vec3 p,float ny){ float v=texture2D(luzM,p.xz/3200.+.5).r; return v*v*1.6*(.25+.55*nt)*(.62+.38*ny); } float lampada(vec4 l,vec3 p,vec3 n){ vec3 d=l.xyz-p; float a=dot(d,d), q=max(0.,1.-a/(l.w*l.w+.001)); return q*q*(.30+.70/(1.+a*.022))*(.45+.55*max(dot(n,normalize(d)),0.))*(.25+.75*nt); }\n';
export const giU = s => Object.assign(s.uniforms, U, CLARAO);
export const GI = RUAS + `uniform highp sampler3D giA, giB; uniform vec4 giM[${N}]; uniform vec3 giS[${N}], giN[${N}];
  vec3 gi(vec3 irr,vec3 p,vec3 g,vec3 n,inout float fora){ vec3 q=p+g*.12; for(int i=0;i<${N};i++){ if(giM[i].w<.5) continue; vec3 u=(q-giM[i].xyz)/giS[i]; if(min(u.x,min(u.y,u.z))<0.||max(u.x,max(u.y,u.z))>1.) continue;
    vec3 d=giN[i], t=clamp((q+g*.25-giM[i].xyz)/giS[i]*d,vec3(.5),d-.5); t.z+=float(i)*${SZ}.; t/=vec3(${SX}.,${SY}.,${SZ * N}.); vec3 a=textureLod(giA,t,0.).rgb, v=textureLod(giB,t,0.).rgb*2.-1.; fora=0.; return a*a*4.*max(.10,1.+2.*dot(v,n)); } return irr; }`;
export class Luzes {
  constructor(W) { this.W = W; this.F = new Map(); this.slot = Array(N).fill(null); this.n = 0; this.v = 0; this.sg = []; this.ocupado = null; try { this.w = new Worker(new URL('./gi-calculo.js', import.meta.url), { type: 'module' }); this.w.onmessage = e => { const b = this.ocupado; this.ocupado = null; if (b) { b.gi = e.data; b.giv = b.giq; this.n = 0; } }; this.w.onerror = () => { this.w = null; }; } catch { this.w = null; } }
  // luz: cores do momento (sol, céu, chão) e a direção do sol
  ajusta(luz) { this.luz = luz; this.v++; }
  pede(b) {
    const o = b.k & 1, a = (o ? b.d : b.w) / 2 - .13, c = (o ? b.w : b.d) / 2 - .13, m = [b.x - a, b.y - .06, b.z - c], s = [2 * a, b.h - .3 + .1, 2 * c], n = [Math.min(SX, Math.max(4, Math.round(s[0] / .6))), Math.min(SY, Math.max(4, Math.round(s[1] / .55))), Math.min(SZ, Math.max(4, Math.round(s[2] / .6)))], C = [], R = Math.hypot(a, c) + 4;
    this.W.near(b.x, b.z, R, q => { if (q.leve) return; if (q.cyl) C.push(q.x - q.r * .8, q.y0, q.z - q.r * .8, q.x + q.r * .8, q.y1, q.z + q.r * .8); else C.push(q.x0, q.y0, q.z0, q.x1, q.y1, q.z1); });
    const L = []; for (const l of this.W.lampL || []) if (l[0] > m[0] - .2 && l[0] < m[0] + s[0] + .2 && l[1] > m[1] && l[1] < m[1] + s[1] + .3 && l[2] > m[2] - .2 && l[2] < m[2] + s[2] + .2) L.push(...l.slice(0, 4));
    this.ocupado = b; b.giq = this.v; this.w.postMessage({ m, s, n, C: new Float32Array(C), L, chao: this.W.height(b.x, b.z), luz: this.luz });
  }
  dist(b, p) { const o = b.k & 1, a = (o ? b.d : b.w) / 2, c = (o ? b.w : b.d) / 2; return Math.hypot(Math.max(0, Math.abs(p.x - b.x) - a), Math.max(0, Math.abs(p.z - b.z) - c)); }
  update(p) {
    if (!this.w || this.n-- > 0 || !this.luz) return; this.n = 12; const L = []; for (const b of this.W.builds) { if (!b.h) continue; const d = this.dist(b, p); if (d < 90) L.push([d, b]); } L.sort((x, y) => x[0] - y[0]);
    if (!this.ocupado) { const q = L.find(([, b]) => !b.gi) || L.find(([, b]) => b.giv !== this.v); if (q) this.pede(q[1]); }
    const quer = L.filter(([d, b]) => b.gi && d < 70).slice(0, N).map(q => q[1]); let mudou = false;
    for (let i = 0; i < N; i++) if (this.slot[i] && (!quer.includes(this.slot[i]) || this.sg[i] !== this.slot[i].gi)) { this.slot[i] = null; U.giM.value[i].w = 0; }
    for (const b of quer) { if (this.slot.includes(b)) continue; const i = this.slot.indexOf(null); if (i < 0) break; this.slot[i] = b; this.sg[i] = b.gi; const g = b.gi, [nx, ny, nz] = g.n; for (let z = 0; z < nz; z++) for (let y = 0; y < ny; y++) { const o = (z * ny + y) * nx * 4, d = (((i * SZ + z) * SY + y) * SX) * 4; A.set(g.a.subarray(o, o + nx * 4), d); B.set(g.b.subarray(o, o + nx * 4), d); } U.giM.value[i].set(...g.m, 1); U.giS.value[i].set(...g.s); U.giN.value[i].set(...g.n); mudou = true; }
    if (mudou) { U.giA.value.needsUpdate = true; U.giB.value.needsUpdate = true; }
  }
  // luz num ponto, para as mãos e para a exposição; null do lado de fora
  em(p) { for (const b of this.slot) { if (!b) continue; const g = b.gi, u = [0, 1, 2].map(i => (([p.x, p.y, p.z][i] - g.m[i]) / g.s[i])); if (u.some(v => v < 0 || v > 1)) continue; const [nx, ny, nz] = g.n, q = u.map((v, i) => Math.min(g.n[i] - 1, v * g.n[i] | 0)), o = ((q[2] * ny + q[1]) * nx + q[0]) * 4, f = i => (g.a[o + i] / 255) ** 2 * 4; return { r: f(0), g: f(1), b: f(2), x: g.b[o] / 127.5 - 1, y: g.b[o + 1] / 127.5 - 1, z: g.b[o + 2] / 127.5 - 1, build: b }; } return null; }
}
