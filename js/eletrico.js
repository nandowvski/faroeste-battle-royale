// Raios de quem montou no Cavalo Fantasma (verdes) ou no Cavalo Elétrico (azuis): faíscas dentro da fumaça do tiro, um raio que corre com a bala e o choque em quem foi atingido. Um desenho só para todos os raios.
import { THREE } from './geo.js';
const M = 640, R = (a, b) => a + Math.random() * (b - a);
export class Eletrico {
  constructor(S) {
    this.S = S; this.L = []; const g = new THREE.BufferGeometry(); this.A = new Float32Array(M * 12); this.B = new Float32Array(M * 12); this.K = new Float32Array(M * 16); const I = []; for (let i = 0; i < M; i++) { const o = i * 4; I.push(o, o + 1, o + 2, o, o + 2, o + 3); } const at = (n, a, k) => g.setAttribute(n, new THREE.BufferAttribute(a, k).setUsage(THREE.DynamicDrawUsage)); at('position', this.A, 3); at('b', this.B, 3); at('k', this.K, 4); g.setIndex(I);
    this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, vertexShader: 'attribute vec3 b; attribute vec4 k; varying vec2 u; void main(){ vec4 A=viewMatrix*vec4(position,1.), B=viewMatrix*vec4(b,1.); vec3 d=normalize(B.xyz-A.xyz+1e-5), s=normalize(cross(d,normalize(A.xyz))); vec3 p=mix(A.xyz,B.xyz,k.y); p+=s*k.x*max(k.z,-p.z*.0045)*3.2; u=vec2(k.x,k.w); gl_Position=projectionMatrix*vec4(p,1.); }', fragmentShader: `varying vec2 u; void main(){ float az=step(1.5,u.y), al=u.y-2.*az, x=abs(u.x), c=smoothstep(.34,.10,x), h=pow(1.-x,2.2); gl_FragColor=vec4(mix(vec3(3.4,8.,3.8)*c+vec3(.08,2.2,.50)*h,vec3(4.,6.,9.)*c+vec3(.12,.55,2.7)*h,az)*al,c*al*.7);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` })); this.m.frustumCulled = false; this.m.visible = false; this.m.renderOrder = 8; S.add(this.m);
  }
  // raio curto entre dois pontos; f: quanto entorta
  arco(a, b, o = {}) { if (this.L.length < 110) this.L.push({ a, b, t: -(o.at || 0), l: o.l || .2, w: o.w || .006, f: o.f ?? .22, n: o.n || 6, tr: 0, az: o.az || 0 }); }
  tiro(p, f, alvo, fx, az = 0) { // p: boca da arma
    const P = [p.x, p.y, p.z], em = (k, r) => P.map((v, i) => v + f[i] * k + R(-r, r)); for (let i = 0; i < 7; i++) { const k = R(.02, .7); this.arco(em(k, .04 + k * .16), em(k + R(.05, .35), .10 + k * .30), { l: R(.10, .20), at: i * .035, w: .0035, f: .30, n: 5, az }); }
    this.L.push({ corre: 1, a: P, f: [...f], d: Math.min(alvo, 160), t: 0, l: Math.min(.55, alvo / 210 + .10), w: .007, n: 12, tr: 0, az }); for (let i = 0; i < 3; i++) fx.put(P[0] + f[0] * (.1 + i * .22), P[1] + f[1] * (.1 + i * .22), P[2] + f[2] * (.1 + i * .22), { s: .085 + i * .035, c: az ? [.9, 1.9, 5] : [.6, 4.2, 1.1], a: .8, l: .05 + i * .05, at: i * .03, k: 3 });
    for (let i = 0; i < 9; i++) fx.put(...em(.2, .05), { vx: f[0] * R(1, 6) + R(-1.5, 1.5), vy: f[1] * 4 + R(-.5, 2), vz: f[2] * R(1, 6) + R(-1.5, 1.5), s: R(.004, .009), g: 0, gr: 6, dr: 1, c: az ? [1.4, 2.6, 6] : [1.1, 5.2, 1.8], a: 1, l: R(.15, .4), k: 4 });
  }
  bate(x, y, z, az = 0) { for (let i = 0; i < 4; i++) this.arco([x, y, z], [x + R(-.5, .5), y + R(-.3, .5), z + R(-.5, .5)], { l: R(.12, .28), at: i * .03, f: .3, n: 5, az }); }
  corpo(x, y, z, h, az = 0) { for (let i = 0; i < 2; i++) { const a = R(0, 6.28), c = a + R(.6, 1.9), u = R(.15, h), v = u + R(-.4, .4); this.arco([x + Math.cos(a) * .30, y + u, z + Math.sin(a) * .30], [x + Math.cos(c) * .34, y + v, z + Math.sin(c) * .34], { l: R(.08, .18), f: .34, n: 6, w: .004, az }); } }
  update(dt) {
    let n = 0; this.L = this.L.filter(q => (q.t += dt) < q.l); const poe = (a, b, w, al) => { if (n >= M) return; for (let q = 0; q < 4; q++) { const o = (n * 4 + q) * 3, k = (n * 4 + q) * 4; for (let i = 0; i < 3; i++) { this.A[o + i] = a[i]; this.B[o + i] = b[i]; } this.K[k] = q === 0 || q === 3 ? -1 : 1; this.K[k + 1] = q > 1 ? 1 : 0; this.K[k + 2] = w; this.K[k + 3] = al; } n++; };
    for (const q of this.L) { if (q.t < 0) continue; let a = q.a, b = q.b, f = q.f; if (q.corre) { const h = Math.min(q.d, .6 + q.t * 210), c = Math.max(0, h - 11); if (c >= q.d - .1) continue; a = q.a.map((v, i) => v + q.f[i] * c); b = q.a.map((v, i) => v + q.f[i] * h); f = .035; } const D = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); if (!q.P || (q.tr -= dt) < 0) { q.tr = .035; q.P = Array.from({ length: q.n + 1 }, (_, i) => i && i < q.n ? [R(-1, 1), R(-1, 1), R(-1, 1)] : [0, 0, 0]); } const al = Math.min(1, (1 - q.t / q.l) * 2.2) * R(.7, 1); let p = a; for (let i = 1; i <= q.n; i++) { const u = i / q.n, e = q.P[i], s = a.map((v, k) => v + (b[k] - v) * u + e[k] * D * f); const z = q.az ? 2 : 0; poe(p, s, q.w, al + z); if (!q.corre && i === 2) poe(s, s.map((v, k) => v + e[(k + 1) % 3] * D * .3), q.w * .6, al * .6 + z); p = s; } }
    this.m.visible = n > 0; if (n) { this.m.geometry.setDrawRange(0, n * 6); for (const k of ['position', 'b', 'k']) { const A = this.m.geometry.attributes[k]; A.clearUpdateRanges(); A.addUpdateRange(0, n * 4 * A.itemSize); A.needsUpdate = true; } }
  }
  solta() { this.S.remove(this.m); this.m.geometry.dispose(); this.m.material.dispose(); }
}
