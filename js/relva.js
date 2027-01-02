// Capim, moitas baixas e pedrinhas: ladrilhos de 8 m sorteados uma vez e guardados; o vento e o sumiço ao longe são da placa de vídeo.
import { G, THREE, MATI, TEMPO, nevoa, LAMPS, QL } from './geo.js'; import { CLARAO, RUAS } from './gi.js';
import { rng, noise, smooth } from './util.js';
const T = 8, FUNDO = [.36, .20, .065], PONTA = [.95, .62, .22];
function tufo(seed, n, seg, larg) { // folhas curvas, escuras no pé e douradas na ponta
  const r = rng(seed), P = [], C = [], I = []; for (let i = 0; i < n; i++) {
    const a = r() * 6.283, l = r.range(.42, .92), c = r.range(.25, 1.1), w = larg * r.range(.75, 1.25), X = Math.cos(a), Z = Math.sin(a), d = r() * .13, k = r.range(.78, 1.18), v = r() < .25 ? 1 : 0, b = P.length / 3;
    for (let s = 0; s <= seg; s++) { const u = s / seg, t = c * u * u * .8, e = w * (1 - u) ** .7, x = X * (d + l * u * Math.sin(t)), y = l * u * Math.cos(t * .8), z = Z * (d + l * u * Math.sin(t)); for (const q of s === seg ? [0] : [-1, 1]) { P.push(x - Z * e * q, y - .02, z + X * e * q); for (let m = 0; m < 3; m++) C.push((FUNDO[m] + (PONTA[m] - FUNDO[m]) * Math.min(1, u * 1.15)) * k * (v ? [.72, .86, .62][m] : 1)); } }
    for (let s = 0; s < seg; s++) { const o = b + s * 2; if (s === seg - 1) I.push(o, o + 1, o + 2); else I.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(P.map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(I); return g;
}
export class Relva {
  constructor(W) {
    this.W = W; this.R = 62; this.tiles = new Map(); this.U = { olho: { value: new THREE.Vector3() }, alc: { value: 62 } }; this.p = { x: 1e9, z: 1e9 }; this.falta = true;
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); mat.onBeforeCompile = s => {
      nevoa(s); Object.assign(s.uniforms, CLARAO, { lamps: LAMPS }); s.uniforms.t = TEMPO; s.uniforms.olho = this.U.olho; s.uniforms.alc = this.U.alc; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float t, alc; uniform vec3 olho; varying float vA;').replace('#include <begin_vertex>', `vec3 bp=instanceMatrix[3].xyz; float d=distance(bp.xz,olho.xz), sm=1.-smoothstep(alc*.72,alc,d); vec3 transformed=position*sm; float y=position.y; vA=y;
        float v=sin(t*1.7+bp.x*.21+bp.z*.13)*.5+sin(t*3.9+bp.x*.9-bp.z*.7)*.18+.35; vec2 e=vec2(.94,.34)*v*y*y*.30; e+=(bp.xz-olho.xz)/max(d,.3)*smoothstep(1.1,.35,d)*y*.7; mat3 gi=mat3(instanceMatrix); transformed.xz+=(vec3(e.x,0.,e.y)*gi).xz*sm/max(.2,dot(gi[1],gi[1]));
        float h=fract(sin(dot(floor(bp.xz*3.),vec2(12.98,78.23)))*4375.85), q=sin(bp.x*.05+1.)*sin(bp.z*.043)*.5+.5; vColor.rgb*=mix(vec3(.86,.80,.72),vec3(1.10,1.04,.92),h)*mix(vec3(1.),vec3(.80,.92,.70),q*.7);`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying float vA; uniform vec4 lamps[6];\n#define LN ${QL.lamps}\n${RUAS}`).replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal;').replace('#include <opaque_fragment>', `{ float b=pow(max(dot(normalize(-vViewPosition),(viewMatrix*vec4(solD,0.)).xyz),0.),3.); outgoingLight+=diffuseColor.rgb*solC*b*smoothstep(.05,.5,vA)*1.1; } { vec3 wP=cameraPosition-transpose(mat3(viewMatrix))*vViewPosition; float lp=ruas(wP,1.); for(int i=0;i<LN;i++) lp+=lampada(lamps[i],wP,vec3(0.,1.,0.)); outgoingLight+=diffuseColor.rgb*lp/(1.+lp*.55)*vec3(1.,.60,.26)*.45; } outgoingLight*=.62+.38*smoothstep(0.,.28,vA);\n#include <opaque_fragment>`);
    };
    const faz = (g, n, m) => { const q = new THREE.InstancedMesh(g, m, n); q.instanceMatrix.setUsage(THREE.DynamicDrawUsage); q.frustumCulled = false; q.count = 0; q.receiveShadow = true; q.castShadow = false; W.group.add(q); return q; };
    this.perto = faz(tufo(3, 16, 3, .016), 2600, mat); this.longe = faz(tufo(5, 7, 1, .034), 7000, mat);
    const r = rng(6), pg = new G(r); pg.jit = .12; for (let i = 0; i < 6; i++) { const a = i * 1.7, d = i * .17; pg.rock(Math.cos(a) * d, -.03, Math.sin(a) * d, r.range(.05, .14), r.range(.05, .1), r.range(.05, .12), r.pick([0xa86a45, 0xb98058, 0x8f5a40]), 6); } this.pedras = faz(pg.build(), 900, MATI);
  }
  ladrilho(i, j) {
    const W = this.W, r = rng(i * 7349 + j * 1931 + 77), A = [], B = [], C = [], x0 = i * T, z0 = j * T; const m = (L, x, z, s, sy, y) => { const a = r() * 6.283, c = Math.cos(a) * s, e = Math.sin(a) * s; L.push(c, 0, -e, 0, 0, sy, 0, 0, e, 0, c, 0, x, y, z, 1); };
    if (Math.abs(x0) < 2020 && Math.abs(z0) < 2020) { const meio = W.relvaInfo(x0 + T / 2, z0 + T / 2); if (meio) for (let k = 0; k < 120; k++) {
      const x = x0 + r() * T, z = z0 + r() * T, q = r(), v = W.verde(x, z); if (k < 4 && q > .55 && !W.blocked(x, z) && W.waterAt(x, z) < -1e8) m(C, x, z, r.range(.5, 1.5), r.range(.5, 1.4), W.height(x, z)); if (q > v * v * .92 + .035) continue; if (meio < 2 && W.semRelva(x, z) || W.blocked(x, z)) continue;
      const y = W.height(x, z), s = (.55 + q * .3 + v * .42) * r.range(.75, 1.3); m(A, x, z, s, s * r.range(.8, 1.25), y); if (k % 2) m(B, x, z, s * 1.35, s * r.range(.9, 1.2), y); } }
    return { A: new Float32Array(A), B: new Float32Array(B), C: new Float32Array(C) };
  }
  update(p, qualidade = 1) {
    this.U.olho.value.set(p.x, 0, p.z); this.U.alc.value = this.R; if (!this.R || p.z > 3000) { this.perto.count = this.longe.count = this.pedras.count = 0; this.p.x = 1e9; return; }
    if (Math.hypot(p.x - this.p.x, p.z - this.p.z) < 3 && !this.falta) return; this.p = { x: p.x, z: p.z }; this.falta = false; let na = 0, nb = 0, nc = 0, novo = 0; const n = Math.ceil(this.R / T), i0 = Math.floor(p.x / T), j0 = Math.floor(p.z / T), L = [], orc = this.cheio ? 5 : 400, P = this.perto.instanceMatrix, Q = this.longe.instanceMatrix, S = this.pedras.instanceMatrix;
    for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) { const d = Math.hypot((i0 + i + .5) * T - p.x, (j0 + j + .5) * T - p.z); if (d < this.R + T * .7) L.push([d, i0 + i, j0 + j]); } L.sort((a, b) => a[0] - b[0]);
    for (const [d, i, j] of L) { const k = i * 4096 + j; let t = this.tiles.get(k); if (!t) { if (novo >= orc) { this.falta = true; continue; } novo++; this.tiles.set(k, t = this.ladrilho(i, j)); } const perto = d < 19 * qualidade; const a = perto ? t.A : t.B; if (perto) { if (na * 16 + a.length <= P.array.length) { P.array.set(a, na * 16); na += a.length / 16; } } else if (nb * 16 + a.length <= Q.array.length) { Q.array.set(a, nb * 16); nb += a.length / 16; } if (d < 45 && nc * 16 + t.C.length <= S.array.length) { S.array.set(t.C, nc * 16); nc += t.C.length / 16; } }
    this.cheio = true; if (this.tiles.size > 1400) { for (const k of this.tiles.keys()) { if (this.tiles.size < 900) break; this.tiles.delete(k); } this.falta = true; }
    for (const [m, q, c] of [[this.perto, P, na], [this.longe, Q, nb], [this.pedras, S, nc]]) { m.count = c; q.clearUpdateRanges(); q.addUpdateRange(0, c * 16); q.needsUpdate = true; }
  }
  limpa() { this.tiles.clear(); this.falta = true; this.cheio = false; this.p.x = 1e9; }
}
