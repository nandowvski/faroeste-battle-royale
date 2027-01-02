// O dia passa durante a partida: fim de tarde no começo, pôr do sol, crepúsculo e noite de lua. À noite as ruas, as janelas e os lampiões iluminam de verdade.
import { THREE, LAMPS } from './geo.js'; import { CLARAO } from './gi.js'; import { clamp, lerp, smooth } from './util.js'; import { SIZE, HALF } from './world.js';
const C = h => new THREE.Color(h), D = (x, y, z) => new THREE.Vector3(x, y, z).normalize(), CORES = ['top', 'mid', 'low', 'fog', 'sol', 'hc', 'nuv'], NUM = ['si', 'hi', 'n', 'f', 'sk'];
// u: fração da partida. sk: força do brilho do astro no céu
const HORAS = [
  { u: 0, top: C(0x4b7db4), mid: C(0xe6b886), low: C(0xffcf98), fog: C(0xdcb08c), sol: C(0xffb972), si: 4.0, hi: 1.5, hc: C(0xdccfcb), n: 120, f: 3000, nuv: C(0xa47a66), sk: 1 },
  { u: .26, top: C(0x3a557f), mid: C(0xe08a5e), low: C(0xffa45a), fog: C(0xcf8a62), sol: C(0xff9448), si: 3.3, hi: 1.15, hc: C(0xdab0a0), n: 120, f: 2600, nuv: C(0x8c5a58), sk: 1 },
  { u: .37, top: C(0x1f2c50), mid: C(0x9c5568), low: C(0xe8774a), fog: C(0x7d566a), sol: C(0xff6a38), si: 1.0, hi: .80, hc: C(0xa08cac), n: 90, f: 2000, nuv: C(0x4c3a58), sk: .5 },
  { u: .43, top: C(0x101a38), mid: C(0x3c3a5e), low: C(0x8a5260), fog: C(0x3a3650), sol: C(0xff6a38), si: 0, hi: .62, hc: C(0x7480b0), n: 80, f: 1600, nuv: C(0x26263e), sk: .05 },
  { u: .54, top: C(0x050a1a), mid: C(0x0d1832), low: C(0x1c2844), fog: C(0x0f1728), sol: C(0xa9bfff), si: 1.45, hi: .46, hc: C(0x7c98dc), n: 60, f: 1300, nuv: C(0x10182a), sk: .16 },
]; HORAS.push({ ...HORAS.at(-1), u: 1 });
const LUA = D(38, 46, -44);
// quanto é noite: 0 de dia, 1 com a lua
export const noiteEm = u => smooth(.30, .52, u);
export class Ceu { // a luz deste momento, no mesmo formato das luzes do main.js
  constructor() { this.A = { dir: D(-62, 34, 58) }; for (const k of CORES) this.A[k] = C(0); this.em(0); }
  em(u) {
    const A = this.A; let i = 0; while (i < HORAS.length - 2 && u > HORAS[i + 1].u) i++; const a = HORAS[i], b = HORAS[i + 1], k = clamp((u - a.u) / (b.u - a.u), 0, 1); for (const c of CORES) A[c].copy(a[c]).lerp(b[c], k); for (const n of NUM) A[n] = lerp(a[n], b[n], k); A.noite = noiteEm(u);
    // o sol desce em passinhos: a sombra não fica tremendo a cada quadro
    if (u < .43) { const q = Math.round(u * 300) / 300, e = lerp(24, 2.2, clamp(q / .41, 0, 1)) * Math.PI / 180, g = -.82 + q * .5; A.dir.set(Math.sin(g) * Math.cos(e), Math.sin(e), Math.cos(g) * Math.cos(e)); } else A.dir.copy(LUA); return A;
  }
}
const MAX = 420, N = 1024;
export class Lampioes {
  constructor(W, S) {
    this.W = W; const M = this.M = new Float32Array(N * N), E = SIZE / N, B = W.builds, dentro = l => B.some(b => { const o = b.k & 1, a = (o ? b.d : b.w) / 2 + .1, c = (o ? b.w : b.d) / 2 + .1; return Math.abs(l[0] - b.x) < a && Math.abs(l[2] - b.z) < c; }), pinta = (x, z, r, f) => { const i0 = Math.floor((x - r + HALF) / E), i1 = Math.ceil((x + r + HALF) / E), j0 = Math.floor((z - r + HALF) / E), j1 = Math.ceil((z + r + HALF) / E); for (let j = Math.max(0, j0); j <= Math.min(N - 1, j1); j++) for (let i = Math.max(0, i0); i <= Math.min(N - 1, i1); i++) { const d = ((i + .5) * E - HALF - x) ** 2 + ((j + .5) * E - HALF - z) ** 2, q = Math.max(0, 1 - d / (r * r)); M[j * N + i] += q * q * (.4 + .6 / (1 + d * .03)) * f; } };
    this.rua = (W.lampL || []).filter(l => l[2] < 3000 && !dentro(l)); for (const l of this.rua) pinta(l[0], l[2], 24, .95); for (const b of B) if (b.z < 3000 && b.out) pinta((b.out[0] + b.x) / 2, (b.out[2] + b.z) / 2, 17, .42);
    const d = new Uint8Array(N * N); for (let i = 0; i < d.length; i++) d[i] = Math.min(255, Math.sqrt(Math.min(1.6, M[i]) / 1.6) * 255); const t = new THREE.DataTexture(d, N, N, THREE.RedFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; t.needsUpdate = true; CLARAO.luzM.value = t;
    // o brilho de cada chama, que aparece de longe
    const g = new THREE.BufferGeometry(); g.setAttribute('position', this.p = new THREE.BufferAttribute(new Float32Array(MAX * 3), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('a', this.a = new THREE.BufferAttribute(new Float32Array(MAX), 1).setUsage(THREE.DynamicDrawUsage)); this.U = { k: { value: 0 }, h: { value: 800 }, t: { value: 0 } };
    this.pts = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: this.U, vertexShader: 'attribute float a; uniform float h,t; varying float v; void main(){ vec4 m=modelViewMatrix*vec4(position,1.); float d=max(.6,-m.z); m.z+=min(.25,d*.2); gl_Position=projectionMatrix*m; float s=h*projectionMatrix[1][1]*.5*.62/d; gl_PointSize=clamp(s,3.2,150.); v=a*(.90+.10*sin(t*9.+position.x*7.)*sin(t*13.7+position.z*5.))*mix(1.,.42,smoothstep(60.,900.,d))*min(1.,s/3.2*6.)*smoothstep(.5,2.2,d); }', fragmentShader: 'uniform float k; varying float v; void main(){ vec2 q=gl_PointCoord*2.-1.; float r=dot(q,q); if(r>1.) discard; float n=exp(-r*26.)*5.+exp(-r*4.5)*.42*(1.-r); gl_FragColor=vec4(vec3(1.,.56,.20)*n*v*k,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' })); this.pts.frustumCulled = false; this.pts.renderOrder = 6; this.pts.visible = false; S.add(this.pts); this.L = [];
  }
  claro(x, z) { const i = (x + HALF) / SIZE * N | 0, j = (z + HALF) / SIZE * N | 0; return this.M[j * N + i] || 0; }
  // jogo: partida; n: quanto é noite
  update(jogo, n, cam, altura, t) {
    CLARAO.nt.value = n; this.U.k.value = .25 + .75 * n; this.U.h.value = altura; this.U.t.value = t; const P = this.p.array, A = this.a.array, c = cam.position, L = this.L; let q = 0; L.length = 0; const bota = (x, y, z, f) => { if (q < MAX) { P[q * 3] = x; P[q * 3 + 1] = y; P[q * 3 + 2] = z; A[q++] = f; } };
    if (jogo && c.z < 3000) { for (const a of jogo.atores) { if (!jogo.vivo(a)) continue; const h = a.cav !== null ? jogo.cavalos[a.cav] : null; a.aceso = a.lamp || !!h?.lamp; if (!a.lamp || a.st === 'caido') continue; const s = Math.sin(a.yaw), k = Math.cos(a.yaw), x = a.x - k * .25, z = a.z + s * .25, y = jogo.base(a) + (h ? 1.0 : .88); if (a !== jogo.eu || !jogo.primeira) bota(x, y, z, 1); L.push([Math.hypot(x - c.x, y - c.y, z - c.z), a === jogo.eu ? a.x : x, y + .5, a === jogo.eu ? a.z : z, 50]); }
      for (const h of jogo.cavalos) { if (!h.lamp || h.st === 'sumiu' || h.st === 'morto') continue; const s = Math.sin(h.yaw), k = Math.cos(h.yaw), x = h.x - s * .50 + k * .36, z = h.z - k * .50 - s * .36, y = h.y + 1.25; bota(x, y, z, 1); if (h.r === null || !jogo.atores[h.r].lamp) L.push([Math.hypot(x - c.x, y - c.y, z - c.z), x, y + .4, z, 38]); } }
    if (jogo?.vend && n > .08) { let k = 0; jogo.vend.luzes((x, y, z) => { bota(x, y, z, 1.1); if (k++ % 2 === 0) L.push([Math.hypot(x - c.x, y - c.y, z - c.z), x, y, z, 26]); }); }
    if (n > .03) for (const l of this.rua) { const d = Math.hypot(l[0] - c.x, l[2] - c.z); if (d < 1500) bota(l[0], l[1] - .1, l[2], 1.15 * n); }
    L.sort((a, b) => a[0] - b[0]); const V = LAMPS.value; for (let i = 0; i < V.length; i++) { const l = L[i]; l && l[0] < 190 ? V[i].set(l[1], l[2], l[3], l[4]) : V[i].set(0, -999, 0, 0); } this.pts.visible = q > 0; this.pts.geometry.setDrawRange(0, q); this.p.needsUpdate = this.a.needsUpdate = true;
  }
}
