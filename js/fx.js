// Efeitos: fumaça, poeira, faíscas, rastro das balas, chuva tóxica, parede da zona e fenos rolando.
import { THREE, G, MAT, DET } from './geo.js';
import { sunU } from './render.js';
import { clamp, rng, damp } from './util.js';
const V = new THREE.Vector3(), W2 = new THREE.Vector3();
// quatro novelos de fumaça: cada um é um cacho de esferas; guarda a inclinação (rg), a luz entre os gomos (b) e a densidade (a)
let novelo = null; function fumaca() {
  if (novelo) return novelo; const S = 512, H = S / 2, D = new Uint8Array(S * S * 4), r = rng(83), h = new Float32Array(H * H), q = new Float32Array(H * H);
  const T = new Float32Array(4096); for (let i = 0; i < 4096; i++) T[i] = r(); const vn = (x, y) => { const X = Math.floor(x), Y = Math.floor(y), u = x - X, v = y - Y, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v), g = (i, j) => T[((j & 63) << 6) + (i & 63)]; return (g(X, Y) * (1 - a) + g(X + 1, Y) * a) * (1 - b) + (g(X, Y + 1) * (1 - a) + g(X + 1, Y + 1) * a) * b; };
  for (let k = 0; k < 4; k++) {
    const E = [[0, 0, .5, 0]]; for (let i = 0; i < 34; i++) { const a = r() * 6.283, d = Math.sqrt(r()) * .56, R = .13 + r() * .17 * (1.2 - d); E.push([Math.cos(a) * d, Math.sin(a) * d, R, (.62 - d) * (.3 + r() * .6)]); }
    for (let j = 0; j < H; j++) for (let i = 0; i < H; i++) { let x = (i + .5) / H * 2 - 1, y = (j + .5) / H * 2 - 1; const n = vn(x * 5 + k * 9, y * 5) - .5, n2 = vn(x * 13 + k * 7, y * 13 + 5) - .5, n3 = vn(x * 29, y * 29 + k * 11) - .5; const X = x + n * .13 + n2 * .05, Y = y + n2 * .13 - n * .05; let m = 0; for (const e of E) { const a = X - e[0], b = Y - e[1], w = e[2] * e[2] - a * a - b * b; if (w > 0) { const v = Math.sqrt(w) + e[3]; if (v > m) m = v; } } h[j * H + i] = m + (m > 0 ? n2 * .05 + n3 * .035 : 0); q[j * H + i] = clamp(1 - Math.hypot(x, y) * 1.02, 0, 1); }
    for (let j = 0; j < H; j++) for (let i = 0; i < H; i++) { const at = (a, b) => h[clamp(b, 0, H - 1) * H + clamp(a, 0, H - 1)], gx = (at(i - 3, j) - at(i + 3, j)) * H / 12, gy = (at(i, j - 3) - at(i, j + 3)) * H / 12, l = Math.hypot(gx, gy, 1); let m = 0; for (const [a, b] of [[9, 0], [-9, 0], [0, 9], [0, -9], [7, 7], [-7, 7], [7, -7], [-7, -7]]) m += at(i + a, j + b); const v = at(i, j), o = ((j + (k >> 1) * H) * S + i + (k & 1) * H) * 4; D[o] = (gx / l * .5 + .5) * 255; D[o + 1] = (gy / l * .5 + .5) * 255; D[o + 2] = clamp(.62 + (v - m / 8) * 5, 0, 1) * 255; D[o + 3] = clamp(v * 1.9, 0, 1) * clamp(q[j * H + i] * 3.4, 0, 1) * 255; }
  }
  const t = new THREE.DataTexture(D, S, S, THREE.RGBAFormat); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return novelo = t;
}
export class FX {
  constructor(scene) {
    this.scene = scene; this.t = 0; this.wind = new THREE.Vector3(1.9, 0, .7);
    // ---- partículas (um desenho só) ----
    const N = this.N = 900, q = new THREE.InstancedBufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); q.setIndex([0, 1, 2, 0, 2, 3]);
    this.pA = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4).setUsage(THREE.DynamicDrawUsage); this.pB = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4).setUsage(THREE.DynamicDrawUsage); q.setAttribute('a', this.pA); q.setAttribute('b', this.pB); q.instanceCount = 0;
    this.pC = new THREE.InstancedBufferAttribute(new Float32Array(N * 2), 2).setUsage(THREE.DynamicDrawUsage); q.setAttribute('h', this.pC);
    // h.x: calor (vira fogo), negativo não recebe sol; h.y: idade, que vai desfiando a borda
    const pm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { at: { value: fumaca() }, sol: sunU, luz: this.luz = { value: new THREE.Color(1, .93, .82) } }, vertexShader: `attribute vec4 a,b; attribute vec2 h; uniform vec3 sol; varying vec2 u,w; varying vec4 c; varying vec3 L; varying vec2 g; varying float pe; void main(){ vec4 m=viewMatrix*vec4(a.xyz,1.); float s=floor(b.a)*.0246, k=cos(s+h.y*.5), l=sin(s+h.y*.5), nq=mod(floor(b.a),4.); u=position.xy; w=(position.xy*.496+.5+vec2(mod(nq,2.),floor(nq*.5)))*.5; c=vec4(b.rgb,fract(b.a)*1.02); g=h; vec3 V=(viewMatrix*vec4(sol,0.)).xyz; L=vec3(k*V.x+l*V.y,-l*V.x+k*V.y,V.z); pe=a.w>.45?smoothstep(.3,1.+a.w*.6,-m.z):1.; m.xy+=mat2(k,l,-l,k)*position.xy*a.w; gl_Position=projectionMatrix*m; }`, fragmentShader: `uniform sampler2D at; uniform vec3 luz; varying vec2 u,w; varying vec4 c; varying vec3 L; varying vec2 g; varying float pe; void main(){ if(g.x<0.){ float r=length(u); float al=c.a*smoothstep(1.,.2,r); if(al<.004) discard; gl_FragColor=vec4(c.rgb,al); } else {
      vec4 T=texture2D(at,w); float er=g.y*g.y*.62; float al=c.a*pe*smoothstep(er,er+.6,T.a); if(al<.004) discard; vec2 n=(T.rg*2.-1.)*.72; vec3 N=vec3(n,sqrt(max(.05,1.-dot(n,n)))); float d=clamp(dot(N,L)*.62+.42,0.,1.);
      vec3 k=c.rgb*(mix(vec3(.40,.43,.52),luz*1.32,d*d*(3.-2.*d)))*(.76+.32*T.b); float x=g.x*(.35+1.05*T.b)*(.55+.45*N.z); k=mix(k,vec3(3.1,.62,.05)*min(x,1.)+vec3(.6,1.5,.42)*smoothstep(.5,1.15,x),smoothstep(.07,.34,x)); gl_FragColor=vec4(k,al); }
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
    this.pm = new THREE.Mesh(q, pm); this.pm.frustumCulled = false; this.pm.renderOrder = 5; scene.add(this.pm); this.P = [];
    // ---- rastros ----
    const tq = new THREE.InstancedBufferGeometry(); tq.setAttribute('position', q.attributes.position); tq.setIndex([0, 1, 2, 0, 2, 3]); const M = this.M = 260; this.V = []; this.Z = [];
    this.tA = new THREE.InstancedBufferAttribute(new Float32Array(M * 4), 4).setUsage(THREE.DynamicDrawUsage); this.tB = new THREE.InstancedBufferAttribute(new Float32Array(M * 4), 4).setUsage(THREE.DynamicDrawUsage); tq.setAttribute('a', this.tA); tq.setAttribute('b', this.tB); tq.instanceCount = 0;
    const tm = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, vertexShader: `attribute vec4 a,b; varying vec2 u; varying float al,k; void main(){ u=position.xy; k=b.w; al=abs(a.w); vec3 A=(viewMatrix*vec4(a.xyz,1.)).xyz,B=(viewMatrix*vec4(b.xyz,1.)).xyz; if(A.z>-.1){A=mix(B,A,clamp((-.1-B.z)/(A.z-B.z),0.,1.));} if(B.z>-.1){B=mix(A,B,clamp((-.1-A.z)/(B.z-A.z),0.,1.));} vec3 p=mix(A,B,u.y*.5+.5); vec2 d=normalize(B.xy/-B.z-A.xy/-A.z+1e-5); float w=k>0.?max(.035,-p.z*.0042):max(.03,-p.z*.0032); p.xy+=vec2(-d.y,d.x)*u.x*w; gl_Position=projectionMatrix*vec4(p,1.); }`, fragmentShader: `varying vec2 u; varying float al,k; void main(){ float e=1.-abs(u.x); if(k>0.) gl_FragColor=vec4(mix(vec3(1.,.72,.25),vec3(1.,.97,.8),e),al*e*smoothstep(-1.,.4,u.y)); else if(k<-1.5) gl_FragColor=vec4(1.,.97,.9,al*e*(1.-u.y*u.y)); else gl_FragColor=vec4(.93,.89,.82,al*e*.75); }` });
    this.tm = new THREE.Mesh(tq, tm); this.tm.frustumCulled = false; this.tm.renderOrder = 6; scene.add(this.tm); this.T = [];
    this.flash = new THREE.PointLight(0xffb04a, 0, 14, 1.6); scene.add(this.flash);
    this.rain(scene); this.wall(scene); this.weeds(scene);
  }
  put(x, y, z, o = {}) { if (this.P.length >= this.N) this.P.shift(); this.P.push({ x, y, z, vx: o.vx || 0, vy: o.vy || 0, vz: o.vz || 0, s: o.s || .2, g: o.g ?? .6, gr: o.gr || 0, dr: o.dr ?? 2, c: o.c || [.9, .8, .66], a: o.a ?? .5, l: o.l || .8, t: 0, c2: o.c2, fl: o.fl || 0, q: o.q || 0, qk: o.qk || 1, id: (Math.random() * 255 | 0) }); }
  puff(x, y, z, n, c, sp = 1, s = .16, a = .5, l = .9) { for (let i = 0; i < n; i++) this.put(x, y, z, { vx: (Math.random() - .5) * sp * 2, vy: Math.random() * sp * 1.4, vz: (Math.random() - .5) * sp * 2, s: s * (.6 + Math.random() * .8), g: s * 2.4, c, a, l: l * (.6 + Math.random() * .7) }); }
  dust(x, y, z, k = 1) { this.put(x + (Math.random() - .5) * .3, y + .08, z + (Math.random() - .5) * .3, { vx: (Math.random() - .5) * .7, vy: .35 + Math.random() * .4, vz: (Math.random() - .5) * .7, s: .12 * k, g: .55 * k, c: [.83, .62, .4], a: .3, l: .9 }); }
  // galope: cada batida levanta um novelo de poeira que fica para trás e um pouco de terra
  galope(x, y, z, dx, dz, v) {
    const k = clamp(v / 14, .25, 1.15), n = 1 + Math.round(k * 3), R = (a, b) => a + Math.random() * (b - a);
    for (let i = 0; i < n; i++) { const l = R(-.45, .45), t = R(-.2, 1.5); this.put(x - dx * t - dz * l, y + .12, z - dz * t + dx * l, { vx: dx * v * .14 + R(-.8, .8), vy: R(.5, 1.5) * k, vz: dz * v * .14 + R(-.8, .8), s: R(.2, .36) * (.6 + k * .5), g: R(.8, 1.5) * k, dr: 1.7, c: [.92, .72, .48], a: .3 + .3 * k, l: R(1, 1.9) * (.5 + k * .5) }); }
    if (k > .6) for (let i = 0; i < 3; i++) this.put(x - dx * .8, y + .1, z - dz * .8, { vx: -dx * R(0, 3) + R(-1.2, 1.2), vy: R(1.5, 4), vz: -dz * R(0, 3) + R(-1.2, 1.2), s: R(.025, .06), g: 0, gr: 11, dr: .3, c: [.5, .32, .18], a: 1, l: .6 });
  }
  impact(x, y, z, kind) {
    if (kind === 'carne') { this.puff(x, y, z, 5, [.45, .07, .05], 1.1, .05, .75, .35); return; }
    const c = kind === 'madeira' ? [.55, .37, .22] : [.8, .6, .39]; this.puff(x, y, z, 7, c, 1.5, .1, .6, .7); for (let i = 0; i < 5; i++) this.put(x, y, z, { vx: (Math.random() - .5) * 5, vy: Math.random() * 4, vz: (Math.random() - .5) * 5, s: .022, g: 0, gr: 9, dr: .4, c: kind === 'madeira' ? [.42, .27, .15] : [.6, .42, .26], a: 1, l: .5 });
  }
  muzzle(x, y, z, dx, dy, dz, big = 1) { this.flash.distance = 14;
    for (let i = 0; i < 4; i++) { const k = .1 + i * .13; this.put(x + dx * k, y + dy * k, z + dz * k, { s: (.1 - i * .018) * big, g: .6, c: [3.2, 1.9, .55], a: .95, l: .05, fl: 1 }); }
    for (let i = 0; i < 6; i++) this.put(x + dx * .1, y + dy * .1, z + dz * .1, { vx: dx * (2 + Math.random() * 4) + (Math.random() - .5), vy: dy * 3 + .4 + Math.random() * .5, vz: dz * (2 + Math.random() * 4) + (Math.random() - .5), s: .05 * big, g: .5 * big, dr: 5, c: [.86, .83, .78], a: .34, l: .9 + Math.random() * .6 });
    this.flash.position.set(x + dx * .3, y + dy * .3, z + dz * .3); this.flash.intensity = 26 * big; this.fl = .05;
  }
  tracer(ax, ay, az, bx, by, bz, trail = true) { const d = Math.hypot(bx - ax, by - ay, bz - az); if (d < 1) return; if (this.T.length > 48) this.T.shift(); this.T.push({ a: [ax, ay, az], b: [bx, by, bz], d, t: 0, trail }); }
  // vento da corrida: riscos finos que passam ao lado de quem está rápido
  vento(p, dx, dz, v, forca, dt) { this.vt = (this.vt || 0) + dt * (10 + v * 2.4) * forca; while (this.vt > 1) { this.vt -= 1; if (this.V.length > 55) continue; const s = Math.random() < .5 ? -1 : 1, l = s * (1 + Math.random() * 2.6), k = 1 + Math.random() * 8; this.V.push({ x: p.x + dx * k - dz * l, y: p.y + .25 + Math.random() * 2.7, z: p.z + dz * k + dx * l, dx, dz, v: v * .55, c: 1.1 + v * (.1 + Math.random() * .16), t: 0, l: .34 + Math.random() * .22, a: (.2 + Math.random() * .3) * Math.min(1, .35 + forca * .65) }); } }
  explosion(x, y, z) { // clarão, bola de fogo que esfria em fumaça, coluna em cogumelo, anel de poeira, brasas riscando e terra voando
    const R = (a, b) => a + Math.random() * (b - a), roda = (v) => { const q = Math.random() * 6.283; return [Math.cos(q) * v, Math.sin(q) * v]; };
    for (let i = 0; i < 3; i++) this.put(x, y + 1.4, z, { s: 3.5, g: 6, c: [3.2, 2.3, 1.1], a: .9, l: .1 + i * .04, fl: 1 });
    for (let i = 0; i < 30; i++) { const [a, b] = roda(R(1, 11)), cinza = R(.1, .2); this.put(x + a * .12, y + R(.6, 1.8), z + b * .12, { vx: a, vy: R(1, 11), vz: b, s: R(1, 1.7), g: R(1.8, 3), dr: 3.2, c: [cinza, cinza * .86, cinza * .76], q: R(1.1, 1.5), qk: R(1.5, 2.8), a: .97, l: R(1.1, 2.1) }); }
    for (let i = 0; i < 52; i++) { const h = i / 52, topo = h > .55, [a, b] = roda(R(.4, topo ? 5.2 : 1.7)), c = topo ? R(.3, .44) : R(.17, .28); this.put(x + a * .3, y + .7 + h * 2.4, z + b * .3, { vx: a, vy: 2.6 + h * 10.5, vz: b, s: R(1.1, 1.8), g: R(2.3, topo ? 4.4 : 3.2), dr: 1.1, c: [c, c * .93, c * .86], q: R(.75, 1.15) * (topo ? 1 : .8), qk: R(1.1, 2.1), a: .93, l: R(3, 6.4) }); }
    for (let i = 0; i < 46; i++) { const q = i / 46 * 6.283, v = R(14, 27); this.put(x + Math.cos(q), y + .5, z + Math.sin(q), { vx: Math.cos(q) * v, vy: R(.4, 2.2), vz: Math.sin(q) * v, s: R(.8, 1.3), g: R(1.6, 2.7), dr: 2.3, c: [.86, .6, .35], a: .62, l: R(1.6, 3.4) }); }
    for (let i = 0; i < 56; i++) { const [a, b] = roda(R(4, 21)); this.Z.push({ x, y: y + .9, z, vx: a, vy: R(5, 21), vz: b, t: 0, l: R(.7, 1.9) }); }
    for (let i = 0; i < 30; i++) { const [a, b] = roda(R(3, 13)); this.put(x, y + .4, z, { vx: a, vy: R(6, 16), vz: b, s: R(.1, .26), g: 0, gr: 15, dr: .25, c: [.36, .23, .14], a: 1, l: R(1.2, 2.2) }); }
    this.flash.position.set(x, y + 2.5, z); this.flash.distance = 60; this.flash.intensity = 1500; this.fl = .5; this.marca(x, y, z);
  }
  marca(x, y, z) { // chão queimado
    if (!this.queima) { const c = document.createElement('canvas'); c.width = c.height = 128; const k = c.getContext('2d'); for (let i = 0; i < 90; i++) { const a = Math.random() * 6.283, d = Math.random() ** .7 * 44, r = 8 + Math.random() * 14, g = k.createRadialGradient(64 + Math.cos(a) * d, 64 + Math.sin(a) * d, 0, 64 + Math.cos(a) * d, 64 + Math.sin(a) * d, r); g.addColorStop(0, `rgba(28,18,12,${.42 * (1 - d / 60)})`); g.addColorStop(1, 'rgba(28,18,12,0)'); k.fillStyle = g; k.fillRect(0, 0, 128, 128); } const t = new THREE.CanvasTexture(c), g = new THREE.CircleGeometry(4.6, 24).rotateX(-Math.PI / 2); this.queima = Array.from({ length: 6 }, () => { const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); m.visible = false; m.renderOrder = 1; m.userData.t = 0; this.scene.add(m); return m; }); }
    const m = this.queima.reduce((a, b) => a.userData.t < b.userData.t ? a : b); m.position.set(x, y + .06, z); m.rotation.y = Math.random() * 6; m.userData.t = 40; m.visible = true;
  }
  // ---- chuva: riscos ao redor da câmera, só fora do círculo seguro ----
  rain(scene) {
    const n = 2600, r = rng(5), P = [], K = []; for (let i = 0; i < n; i++) { const x = r() * 60, y = r() * 26, z = r() * 60, s = r(); for (const k of [-1, 1, 0]) { P.push(x, y, z); K.push(k, s); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('k', new THREE.Float32BufferAttribute(K, 2)); this.rU = { t: { value: 0 }, cam: { value: new THREE.Vector3() }, zone: { value: new THREE.Vector4(0, 0, 9e9, 0) }, op: { value: 0 } };
    this.rm = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: this.rU, vertexShader: `attribute vec2 k; uniform float t; uniform vec3 cam; uniform vec4 zone; varying float a; varying float e; void main(){ vec3 p=position; p.y=mod(p.y-t*(17.+k.y*7.),26.); p.x+=p.y*.12; p.xz=mod(p.xz-cam.xz,60.)-30.+cam.xz; p.y+=cam.y-9.; float d=distance(p.xz,zone.xy); a=smoothstep(-1.5,1.5,d-zone.z)*smoothstep(30.,20.,distance(p.xz,cam.xz)); vec3 v=normalize(p-cam), s=normalize(cross(v,vec3(.12,1.,0.))); float dst=distance(p,cam); p+=s*k.x*(.007+dst*.0011); e=k.x==0.?0.:1.; if(k.x==0.) p+=vec3(-.12,-1.,0.)*(.55+k.y*.55); if(a<.02) p=vec3(0.,-9999.,0.); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`, fragmentShader: `uniform float op; varying float a,e; void main(){ gl_FragColor=vec4(mix(vec3(.5,1.,.35),vec3(.75,1.,.6),e),a*op*(.18+.5*e)); }` }));
    this.rm.frustumCulled = false; this.rm.renderOrder = 7; this.rm.visible = false; scene.add(this.rm);
  }
  // ---- parede da zona: cortina verde com nuvens e raios na borda ----
  wall(scene) {
    const g = new THREE.CylinderGeometry(1, 1, 1, 160, 1, true); g.translate(0, .5, 0); this.wU = { t: { value: 0 }, r: { value: 1000 }, det: DET, inside: { value: 0 }, cam: { value: new THREE.Vector3() }, h: { value: 330 } };
    this.wm = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: this.wU, vertexShader: `varying vec3 w; varying float an; void main(){ vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; an=atan(position.z,position.x); gl_Position=projectionMatrix*viewMatrix*p; }`, fragmentShader: `varying vec3 w; varying float an; uniform float t,r,inside,h; uniform vec3 cam; uniform sampler2D det; void main(){ float arc=an*r; vec2 u=vec2(arc,w.y); float n=texture2D(det,u*vec2(.0021,.0034)+vec2(t*.004,0.)).g, m=texture2D(det,u*vec2(.0072,.0105)-vec2(t*.011,t*.004)).g; float rn=texture2D(det,vec2(arc*.11+w.y*.012,w.y*.006+t*.9)).b; float rel=w.y-cam.y; float dist=distance(w,cam);
      vec3 c=mix(vec3(.035,.16,.085),vec3(.22,.46,.16),smoothstep(.32,.72,n*.6+m*.4)); c+=vec3(.14,.3,.1)*smoothstep(.68,.86,rn)*.55; float low=smoothstep(70.,0.,w.y-cam.y+20.); c=mix(c,vec3(.3,.62,.22),low*.45);
      float a=mix(.80,.94,smoothstep(.35,.65,n)); float topo=h+(n-.5)*60.+sin(arc*.006)*12., ed=w.y-topo; a*=smoothstep(4.,-14.,ed); float bri=exp(-abs(ed+8.)*.05)+smoothstep(-110.,0.,ed)*.22; c+=vec3(.42,1.15,.2)*bri; a=max(a,min(1.,bri*1.1)*smoothstep(8.,-6.,ed)); a*=mix(1.,.28,inside); float near=smoothstep(26.,2.,dist); a*=1.-near*.62;
      float z=texture2D(det,vec2(w.y*.012+t*.03,floor(t*7.)*.137)).g; float bolt=smoothstep(.02,.0,abs(fract(arc/220.+ (z-.5)*.22)-.5)*1.); c+=vec3(.5,1.,.4)*bolt*.35; float gl=smoothstep(9.,0.,dist); c+=vec3(.25,.7,.2)*gl*.5;
      gl_FragColor=vec4(c,a); #include <colorspace_fragment>\n}`.replace('a); #include', 'a);\n#include') }));
    this.wm.frustumCulled = false; this.wm.renderOrder = 4; this.wm.visible = false; scene.add(this.wm);
  }
  zone(z, cam, inside, dt) { // z: {x,z,r} ou null
    this.in = damp(this.in || 0, inside ? 1 : 0, 3, dt); if (!z || z.r > 2650) { this.wm.visible = this.rm.visible = false; return; }
    const d = Math.abs(Math.hypot(cam.x - z.x, cam.z - z.z) - z.r); this.wm.visible = z.r > 1; this.wm.position.set(z.x, -120, z.z); this.wm.scale.set(z.r, 760, z.r); this.wU.t.value = this.t; this.wU.r.value = z.r; this.wU.inside.value = this.in; this.wU.cam.value.copy(cam);
    this.rm.visible = inside || d < 34; if (this.rm.visible) { this.rU.t.value = this.t; this.rU.cam.value.copy(cam); this.rU.zone.value.set(z.x, z.z, z.r, 0); this.rU.op.value = 1; }
  }
  // ---- fenos ----
  weeds(scene) {
    const r = rng(21), g = new G(r); g.jit = .2; const pt = () => { const a = r() * 6.28, c = r() * 2 - 1, s = Math.sqrt(1 - c * c), R = .62 + r() * .38; return [Math.cos(a) * s * R, c * R, Math.sin(a) * s * R]; };
    for (let i = 0; i < 210; i++) { const a = pt(), l = .35 + r() * .5, t = pt(), b = [a[0] + (t[0] - a[0]) * l, a[1] + (t[1] - a[1]) * l, a[2] + (t[2] - a[2]) * l], m = [(a[0] + b[0]) / 2 * 1.18, (a[1] + b[1]) / 2 * 1.18, (a[2] + b[2]) / 2 * 1.18], w = .014 + r() * .012, c = r.pick([0xb98d55, 0xa87a45, 0xcaa166, 0x8f6a3c]); for (const [p, q] of [[a, m], [m, b]]) for (const o of [[w, w, 0], [0, w, w]]) { g.quad([p[0] - o[0], p[1] - o[1], p[2] - o[2]], [q[0] - o[0], q[1] - o[1], q[2] - o[2]], [q[0] + o[0], q[1] + o[1], q[2] + o[2]], [p[0] + o[0], p[1] + o[1], p[2] + o[2]], c); g.quad([p[0] + o[0], p[1] + o[1], p[2] + o[2]], [q[0] + o[0], q[1] + o[1], q[2] + o[2]], [q[0] - o[0], q[1] - o[1], q[2] - o[2]], [p[0] - o[0], p[1] - o[1], p[2] - o[2]], c); } }
    this.wd = new THREE.InstancedMesh(g.build(), MAT, 9); this.wd.castShadow = true; this.wd.frustumCulled = false; this.wd.count = 0; scene.add(this.wd); this.W = [];
  }
  weed(x, y, z, vx, vz, s = .5) { this.W.push({ x, y: y + s, z, vx, vz, vy: 0, s, q: new THREE.Quaternion(), life: 60, fix: 1 }); }
  update(dt, cam, world, audio) {
    this.t += dt; const P = this.P, A = this.pA.array, B = this.pB.array, HC = this.pC.array; let n = 0;
    for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; p.t += dt; if (p.t >= p.l) { P.splice(i, 1); continue; } }
    if (P.length > 1) { for (const p of P) p.d = (p.x - cam.x) ** 2 + (p.y - cam.y) ** 2 + (p.z - cam.z) ** 2; P.sort((a, b) => b.d - a.d); }
    for (const p of P) { const k = Math.exp(-p.dr * dt); p.vx *= k; p.vz *= k; p.vy = p.vy * k - p.gr * dt; p.x += (p.vx + (p.gr || p.fl ? 0 : this.wind.x * .25)) * dt; p.y += p.vy * dt; p.z += (p.vz + (p.gr || p.fl ? 0 : this.wind.z * .25)) * dt; const u = p.t / p.l, o = n++ * 4; A[o] = p.x; A[o + 1] = p.y; A[o + 2] = p.z; A[o + 3] = p.s + p.g * Math.sqrt(u) * (p.fl ? u : 1); const cc = p.c2 ? Math.min(1, Math.max(0, u - .1) * 2.8) : 0; for (let i = 0; i < 3; i++) B[o + i] = p.c2 ? p.c[i] + (p.c2[i] - p.c[i]) * cc : p.c[i]; B[o + 3] = p.id + Math.min(.97, p.a * (p.fl ? 1 - u : Math.min(1, (1 - u) * 1.7) * Math.min(1, u * 12 + .25)) / 1.02); const e = o >> 1; HC[e] = p.fl ? -1 : p.q * Math.exp(-p.t * p.qk); HC[e + 1] = p.fl ? 0 : u; }
    this.pm.geometry.instanceCount = n; this.pm.visible = n > 0; if (n) { this.pA.clearUpdateRanges(); this.pA.addUpdateRange(0, n * 4); this.pB.clearUpdateRanges(); this.pB.addUpdateRange(0, n * 4); this.pC.clearUpdateRanges(); this.pC.addUpdateRange(0, n * 2); this.pA.needsUpdate = this.pB.needsUpdate = this.pC.needsUpdate = true; }
    n = 0; const TA = this.tA.array, TB = this.tB.array; this.T = this.T.filter(t => (t.t += dt) < .7);
    for (const t of this.T) { const h = 1.5 + t.t * 260, L = 14, a = clamp((h - L) / t.d, 0, 1), b = clamp(h / t.d, 0, 1), at = u => t.a.map((v, i) => v + (t.b[i] - v) * u); if (a < 1) { const p = at(a), q = at(b), o = n++ * 4; TA.set([...p, 1], o); TB.set([...q, 1], o); } if (t.trail) { const q = at(b), o = n++ * 4; TA.set([...t.a, .9 * (1 - t.t / .7)], o); TB.set([...q, -1], o); } }
    this.V = this.V.filter(w => (w.t += dt) < w.l); for (const w of this.V) { if (n >= this.M) break; w.x -= w.dx * w.v * dt; w.z -= w.dz * w.v * dt; const o = n++ * 4; TA.set([w.x, w.y, w.z, w.a * Math.sin(w.t / w.l * Math.PI)], o); TB.set([w.x - w.dx * w.c, w.y, w.z - w.dz * w.c, -2], o); }
    this.Z = this.Z.filter(w => (w.t += dt) < w.l); for (const w of this.Z) { if (n >= this.M) break; w.vy -= 13 * dt; const f = Math.exp(-.7 * dt); w.vx *= f; w.vz *= f; w.x += w.vx * dt; w.y += w.vy * dt; w.z += w.vz * dt; const o = n++ * 4, h = .035; TA.set([w.x - w.vx * h, w.y - w.vy * h, w.z - w.vz * h, (1 - w.t / w.l) * 1], o); TB.set([w.x, w.y, w.z, .5], o); }
    this.tm.geometry.instanceCount = n; this.tm.visible = n > 0; if (n) { this.tA.needsUpdate = this.tB.needsUpdate = true; }
    if (this.fl > 0) { this.fl -= dt; if (this.fl <= 0) this.flash.intensity = 0; else if (this.flash.distance > 20) this.flash.intensity = 1500 * (this.fl / .5) ** 2; }
    if (this.queima) for (const m of this.queima) if (m.visible) { m.userData.t -= dt; m.material.opacity = Math.min(.8, m.userData.t / 8); if (m.userData.t <= 0) m.visible = false; }
    // fenos: nascem contra o vento e rolam pulando
    const gust = 1 + .6 * Math.sin(this.t * .4) + .3 * Math.sin(this.t * 1.3); this.gust = gust; if (world && cam.z < 3000 && this.W.length < 6 && Math.random() < dt * .35) { const a = Math.random() * 6.28, d = 25 + Math.random() * 40, x = cam.x - this.wind.x * 14 + Math.cos(a) * d, z = cam.z - this.wind.z * 14 + Math.sin(a) * d; if (!world.blocked(x, z) && world.waterAt(x, z) < -1e8) this.W.push({ x, y: world.height(x, z) + .5, z, vx: 0, vz: 0, vy: 0, s: .38 + Math.random() * .28, q: new THREE.Quaternion(), life: 50 }); }
    n = 0; const m = this.m4 ||= new THREE.Matrix4(), qd = this.qd ||= new THREE.Quaternion(); this.W = this.W.filter(w => { w.life -= dt; return w.life > 0 && Math.hypot(w.x - cam.x, w.z - cam.z) < 130; });
    this.W.forEach((w, i) => { if (!w.fix) { w.vx = damp(w.vx, this.wind.x * gust * 1.5, .8, dt); w.vz = damp(w.vz, this.wind.z * gust * 1.5, .8, dt); } w.vy -= 9 * dt; const ox = w.x, oz = w.z; w.x += w.vx * dt; w.z += w.vz * dt; w.y += w.vy * dt; const g = (w.z > 3000 ? 0 : world ? world.height(w.x, w.z) : 0) + w.s * .92, sp = Math.hypot(w.vx, w.vz); if (w.y < g) { w.y = g; w.vy = sp > 1 && Math.random() < .5 ? .8 + Math.random() * sp * .5 : 0; } const pv = { x: w.x, y: w.y - w.s, z: w.z }; if (world && world.collide(pv, w.s * .8, w.s * 1.6, .15)) { w.x = pv.x; w.z = pv.z; w.vx *= .6; w.vz *= .6; if (Math.hypot(w.x - ox, w.z - oz) < .005) w.life -= dt * 6; }
      if (sp > .05) { V.set(w.vz, 0, -w.vx).normalize(); qd.setFromAxisAngle(V, sp * dt / w.s); w.q.premultiply(qd); } if (i < 9) { m.compose(V.set(w.x, w.y, w.z), w.q, W2.setScalar(w.s * Math.min(1, w.life))); this.wd.setMatrixAt(n++, m); } audio?.feno('f' + i, w.x, w.y, w.z, sp); });
    this.wd.count = n; if (n) this.wd.instanceMatrix.needsUpdate = true;
  }
  clear() { this.queima?.forEach(m => m.visible = false); this.P.length = this.T.length = this.W.length = this.Z.length = 0; }
}
