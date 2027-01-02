// Os ETs da nave: cinzentos-esverdeados, cabeçudos, de olho preto. Corpo esculpido em tools/et.py; aqui ficam a pele, os ossos e os movimentos.
import { THREE } from './geo.js'; import { NOVO } from './data.js'; import { clamp, damp, dampAng, lerp, smooth } from './util.js';
// ---------- luz da nave: tudo lá dentro (sala, cama, ETs) usa a mesma conta, barata e sem sombra de mapa ----------
// c: meio da sala; al: alarme (0 a 1); tiro: clarão da arma (posição e força)
export const NU = { c: { value: new THREE.Vector3(0, 0, 7000) }, t: { value: 0 }, al: { value: 0 }, tiro: { value: new THREE.Vector4(0, 0, 0, 0) }, liga: { value: 1 } };
export const LUZN = `uniform vec3 c; uniform float t, al, liga; uniform vec4 tiro;
  vec3 porta6(vec3 q,float k,out float d){ k*=1.0471976; vec3 p=vec3(sin(k)*15.2,1.9,-cos(k)*15.2)-q; d=length(p); return p/d; }
  vec3 luzN(vec3 P,vec3 N,vec3 V,vec3 cor,float rug,float esp,float ao){
    vec3 q=P-c, L=vec3(0.,6.6,0.)-q; float d=length(L); L/=d; float con=smoothstep(.30,.80,L.y), nl=max(dot(N,L),0.), at=34./(6.+d*d); vec3 H=normalize(L+V); float po=exp2(mix(9.,3.,rug)), fr=pow(1.-max(dot(N,V),0.),5.);
    vec3 luz=vec3(.86,1.,.94)*at*(.25+.75*con)*liga, o=cor*luz*nl, s=luz*pow(max(dot(N,H),0.),po)*esp*(po*.05+.3)*nl;
    float ka=atan(q.x,-q.z)/1.0471976, k0=floor(ka), kf=smoothstep(.1,.9,ka-k0); for(int i=0;i<2;i++){ float dp; vec3 D=porta6(q,k0+float(i),dp); vec3 v=mix(vec3(.12,1.,.34),vec3(1.,.10,.05),al)*(13./(2.5+dp*dp))*(i==0?1.-kf:kf); o+=cor*v*max(dot(N,D)*.75+.25,0.); H=normalize(D+V); s+=v*pow(max(dot(N,H),0.),po*.6)*esp*(po*.04+.25); }
    float bo=clamp(length(q.xz)/15.,0.,1.); vec3 chao=mix(vec3(.030,.075,.062),vec3(.05,.24,.11),bo*bo)*(1.-.25*al), ceu=vec3(.075,.13,.125)*liga+vec3(.015,.03,.035); ceu=mix(ceu,ceu*vec3(1.7,.55,.5),al*.5); o+=cor*mix(chao,ceu,N.y*.5+.5)*1.25; s+=mix(chao,ceu,.5+.5*reflect(-V,N).y)*(esp*.6+fr*.9)*(1.-rug*.7);
    if(tiro.w>0.){ vec3 T=tiro.xyz-P; float e=length(T); o+=cor*vec3(1.,.62,.26)*tiro.w*max(dot(N,T/e)*.7+.3,0.)*9./(1.+e*e); }
    return (o+s)*ao; }`;
// ---------- pele ----------
const ruido = `float h3(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); } float n3(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }`;
export const RUIDO = ruido;
const pele = (some, clarao, tom) => new THREE.ShaderMaterial({
  uniforms: { ...NU, some, clarao, tom }, vertexShader: `#include <common>\n#include <skinning_pars_vertex>\nattribute vec4 ca; varying vec3 O,P,N,W; varying vec4 k;
    void main(){
 #include <skinbase_vertex>\n #include <begin_vertex>\n #include <beginnormal_vertex>\n #include <skinnormal_vertex>\n #include <skinning_vertex>\n O=position; k=ca; W=normal; vec4 w=modelMatrix*vec4(transformed,1.); P=w.xyz; N=normalize(mat3(modelMatrix)*objectNormal); gl_Position=projectionMatrix*viewMatrix*w; }`.replace(/\\n/g, '\n'),
  fragmentShader: LUZN + ruido + `uniform float some,clarao,tom; varying vec3 O,P,N,W; varying vec4 k;
    void main(){ vec3 V=normalize(cameraPosition-P), n=normalize(N); float nv=max(dot(n,V),0.), q=0.; vec3 cor; float ao=k.r, rug=.44, esp=.42;
      if(some>0.){ float r=n3(O*26.)*.65+n3(O*70.)*.35, e=r-some*1.15+.08+(O.y-.8)*.12*some; if(e<0.) discard; q=smoothstep(.10,0.,e)*step(.01,some); }
      if(k.b>.5){ vec3 R=reflect(-V,n); cor=vec3(.003,.005,.005); rug=.12; esp=.30; vec3 o=luzN(P,n,V,cor,rug,esp,1.)*.55; float j=smoothstep(.90,.97,R.y); o+=vec3(.75,1.,.90)*j*liga*.9+vec3(.02,.10,.05)*pow(1.-nv,3.)*.9; o+=vec3(.5,3.2,.9)*q*3.+clarao*vec3(.4,.1,.05); gl_FragColor=vec4(o,1.); }
      else { float a=n3(O*9.), b=n3(O*34.+7.), f=n3(O*150.), ve=abs(n3(O*vec3(13.,8.,13.)+3.)-.5), veia=smoothstep(.055,.0,ve)*smoothstep(1.2,1.5,O.y)*.55+smoothstep(.03,.0,ve)*.25; cor=mix(vec3(.30,.345,.300),vec3(.47,.485,.430),a*.75+b*.25); cor=mix(cor,vec3(.245,.305,.235),smoothstep(.45,.85,b)*.5); cor=mix(cor,vec3(.17,.235,.215),veia); cor*=.86+.28*f; cor*=mix(.58,1.12,k.g); cor=mix(cor,cor*vec3(1.18,1.05,.86),tom); cor=mix(cor,vec3(.30,.25,.24),smoothstep(.012,.0,length(vec2(O.y-1.392,O.x*.15)))*step(O.z,-.07)*.6);
        vec3 g=vec3(dFdx(f),dFdy(f),0.)*.0; n=normalize(n+((n3(O*90.)-.5)*.16+(f-.5)*.14)*normalize(cross(n,vec3(.3,1.,.2)))+g);
        vec3 o=luzN(P,n,V,cor,rug,esp,ao); o+=cor*vec3(.35,.60,.30)*pow(1.-nv,3.)*.55*ao+vec3(.10,.55,.22)*pow(1.-nv,4.)*.35*ao; o+=vec3(.5,3.2,.9)*q*3.; o=mix(o,o*1.5+vec3(.18,.10,.04),clarao*.6); gl_FragColor=vec4(o,1.); }
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }` });
// ---------- carga ----------
let DADO = null, pede = null;
export const carregaET = () => pede ||= fetch('./assets/et.bin' + NOVO).then(r => r.ok ? r.arrayBuffer() : Promise.reject(r.status)).then(b => {
  const l = new DataView(b).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, l))), o = 4 + l, A = (T, i, n) => new T(b, o + h.o[i], n), p = A(Int16Array, 0, h.n * 3), P = new Float32Array(h.n * 3); for (let i = 0; i < P.length; i++) P[i] = p[i] / 32767 * 1.7; const g = new THREE.BufferGeometry(), B = (n, a, k, z) => g.setAttribute(n, new THREE.BufferAttribute(a, k, z));
  B('position', P, 3); B('normal', A(Int8Array, 1, h.n * 4), 4, true); B('ca', A(Uint8Array, 2, h.n * 4), 4, true); B('skinIndex', A(Uint8Array, 3, h.n * 4), 4); B('skinWeight', A(Uint8Array, 4, h.n * 4), 4, true); g.setIndex(new THREE.BufferAttribute(A(Uint16Array, 5, h.ni), 1)); g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, .8, 0), 1.6); return DADO = { g, ossos: h.ossos };
}).catch(e => { pede = null; console.warn('et', e); });
export const temET = () => !!DADO;
// ---------- seringa: vidro com líquido verde aceso, agulha e êmbolo ----------
let SER = null; export function geoSeringa() {
  if (SER) return SER; const P = [], N = [], K = [], I = [], anel = (L, n, k) => { const b = P.length / 3; L.forEach(([z, r], i) => { const a = L[Math.max(0, i - 1)], c = L[Math.min(L.length - 1, i + 1)], dz = c[0] - a[0], dr = c[1] - a[1], l = Math.hypot(dz, dr) || 1; for (let j = 0; j <= n; j++) { const t = j / n * 6.2832; P.push(Math.cos(t) * r, Math.sin(t) * r, z); N.push(Math.cos(t) * -dz / l, Math.sin(t) * -dz / l, dr / l); K.push(...k); } }); for (let i = 0; i < L.length - 1; i++) for (let j = 0; j < n; j++) { const a = b + i * (n + 1) + j, c = a + n + 1; I.push(a, c, a + 1, a + 1, c, c + 1); } };
  // frente em -z. k: 0 metal, 1 líquido, 2 vidro
  anel([[-.245, .0002], [-.240, .0011], [-.135, .0017], [-.133, .0045], [-.118, .0055], [-.112, .0125], [-.104, .0160]], 10, [0]); anel([[-.103, .0135], [-.03, .0135]], 14, [1]); anel([[-.104, .0162], [.045, .0162], [.047, .0200], [.052, .0200], [.053, .0162]], 16, [2]); anel([[-.030, .0135], [-.024, .0135], [-.022, .0040], [.085, .0040], [.086, .0150], [.092, .0150], [.093, .0001]], 12, [0]); anel([[.046, .0165], [.0465, .034], [.0505, .034], [.051, .0165]], 14, [0]);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('k', new THREE.Float32BufferAttribute(K, 1)); g.setIndex(I); return SER = g;
}
export const MATSER = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: NU, vertexShader: 'attribute float k; varying float K; varying vec3 P,N,O; void main(){ K=k; O=position; vec4 w=modelMatrix*vec4(position,1.); P=w.xyz; N=mat3(modelMatrix)*normal; gl_Position=projectionMatrix*viewMatrix*w; }', fragmentShader: LUZN + `varying float K; varying vec3 P,N,O; void main(){ vec3 n=normalize(N), V=normalize(cameraPosition-P); n*=sign(dot(n,V)+1e-4); float f=pow(1.-max(dot(n,V),0.),2.); vec3 o; if(K<.5) o=luzN(P,n,V,vec3(.34,.37,.38),.16,1.3,1.)+f*vec3(.15,.25,.2); else if(K<1.5){ float b=.75+.25*sin(O.z*120.+t*7.); o=vec3(.20,2.3,.45)*b*(1.-f*.5); } else { if(O.z<-.028&&f<.62) discard; o=luzN(P,n,V,vec3(.02),.05,1.2,1.)+vec3(.30,.55,.42)*f; if(f<.18&&O.z>-.028) discard; } gl_FragColor=vec4(o,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` });
// ---------- um ET ----------
const E1 = new THREE.Euler(), S = Math.sin, C = Math.cos; const gira = (b, x, y = 0, z = 0) => b.quaternion.setFromEuler(E1.set(x, y, z, 'YXZ'));
export class ET {
  constructor() {
    const D = DADO, B = D.ossos.map(([p, x, y, z]) => { const b = new THREE.Bone(), q = p >= 0 ? D.ossos[p] : [0, 0, 0, 0]; b.position.set(x - q[1], y - q[2], z - q[3]); return b; }); D.ossos.forEach(([p], i) => { if (p >= 0) B[p].add(B[i]); });
    this.some = { value: 0 }; this.cl = { value: 0 }; this.tom = { value: Math.random() }; const m = this.m = new THREE.SkinnedMesh(D.g, pele(this.some, this.cl, this.tom)); m.add(B[0]); B[0].updateMatrixWorld(true); m.bind(new THREE.Skeleton(B), new THREE.Matrix4()); m.frustumCulled = false; this.B = B; this.p0 = B[0].position.clone(); this.g = new THREE.Group(); this.g.add(m); this.g.visible = false; this.g.rotation.order = 'YXZ';
    const s = this.s = new THREE.Mesh(geoSeringa(), MATSER); s.position.set(-.030, -.075, -.012); s.rotation.set(-1.25, .12, .1); s.frustumCulled = false; B[10].add(s); this.cab = new THREE.Vector3(); this.pei = new THREE.Vector3(); this.qua = new THREE.Vector3(); this.pon = new THREE.Vector3();
  }
  nasce(x, z, yaw, vel, esc) { Object.assign(this, { x, z, yaw, vel, esc, v: 0, f: Math.random() * 6, t: 0, hp: 2, st: 'sai', at: 0, fl: 0, lado: Math.random() < .5 ? 1 : -1, tom2: Math.random() * 6, mt: 0, cabMorto: false }); this.g.scale.setScalar(esc); this.g.visible = true; this.some.value = 0; this.cl.value = 0; this.s.visible = true; this.tom.value = Math.random(); this.pose(0); }
  get vivo() { return this.g.visible && this.st !== 'morre'; }
  // pose: correndo curvado, com a seringa erguida; bote; susto do tiro; queda
  pose(dt) {
    const B = this.B, v = this.v, k = smooth(.3, 2.6, v), T = (this.T = (this.T || 0) + dt); this.f += dt * (1.4 + v * 2.55); const f = this.f, s1 = S(f), c1 = C(f), at = this.at, fl = this.fl = damp(this.fl, 0, 7, dt), M = this.st === 'morre' ? this.mt : 0, cai = smooth(.04, .75, M), q = this.tom2; this.cl.value = fl;
    const er = at > 0 ? smooth(0, .36, at) : 0, bo = at > 0 ? smooth(.36, .46, at) * (1 - smooth(.66, .95, at)) : 0, vivo = 1 - cai;
    B[0].position.set(this.p0.x + s1 * .018 * k, this.p0.y - .055 * k - .03 * bo + Math.abs(c1) * .045 * k - cai * .66, this.p0.z); gira(B[0], (-.20 * k - .16 * bo + .05 * S(T * 1.7 + q) * (1 - k)) * vivo + cai * (this.cabMorto ? 1.42 : 1.30), s1 * .16 * k, c1 * .05 * k + cai * .25 * this.lado);
    gira(B[1], -.10 * k - .14 * bo + fl * .5 - cai * .15, -s1 * .14 * k, 0); gira(B[2], -.14 * k - .22 * bo + fl * .5 - cai * .22, -s1 * .20 * k + bo * .5 - er * .28, S(T * 1.3 + q) * .03);
    gira(B[3], .22 * k + .14 * bo - fl * .5 + cai * .5, 0, S(T * 2.1 + q) * .05); gira(B[4], .24 * k + .20 * bo - fl * .8 + S(T * 2.7 + q) * .05 * (1 - k) + cai * (.2 + S(M * 9) * .1 * (1 - cai)), S(T * 1.1 + q * 2) * .12 * (1 - k * .6), (S(f * .5 + q) * .09 + .05) * this.lado * vivo + cai * .5 * this.lado);
    // esquerdo balança aberto, dedos à frente; direito ergue a seringa e espeta
    gira(B[5], (.55 * c1 * k - .15 - .7 * er) * vivo + cai * .5, 0, -.10 + .28 * k + cai * 1.1); gira(B[6], (-.75 * k - .25 - .5 * er) * vivo - cai * .4, 0, 0); gira(B[7], -.25, 0, .1);
    const ar = lerp(-1.05 - .16 * s1 * k, -2.35, er), pu = lerp(ar, -1.30, bo); gira(B[8], pu * vivo - cai * 1.2, lerp(.1, -.25, bo), (.14 - .25 * k + .35 * er - .42 * bo) * vivo - cai * 1.0); gira(B[9], lerp(lerp(-1.35, -1.15, er), -.10, bo) * vivo - cai * .3, 0, 0); gira(B[10], lerp(lerp(.45, .75, er), -.10, bo), 0, 0);
    for (const [b, d] of [[11, 1], [14, -1]]) { const a = f + (d > 0 ? 0 : Math.PI), sn = S(a), cs = C(a), ab = Math.max(0, cs); gira(B[b], (-sn * .82 * k + .22 * k + .10 * bo) * vivo + cai * (d > 0 ? -.55 : -.2), 0, d * .03 + cai * d * .22); gira(B[b + 1], (ab * 1.25 * k + .16) * vivo + cai * (d > 0 ? 1.1 : .45), 0, 0); gira(B[b + 2], (sn * .32 * k - .16 - ab * .35 * k) * vivo + cai * .5, 0, 0); }
    if (k < .3 && !cai) { const r = (1 - k / .3) * .0; gira(B[11], -.10 - r, 0, .05); gira(B[12], .18); gira(B[13], -.08); gira(B[14], .06, 0, -.05); gira(B[15], .10); gira(B[16], -.12); }
    const g = this.g; g.position.set(this.x, 0, this.z); g.rotation.y = this.yaw; g.updateMatrixWorld(true); this.cab.set(0, .145, .0).applyMatrix4(B[4].matrixWorld); this.pei.set(0, .04, 0).applyMatrix4(B[2].matrixWorld); this.qua.set(0, -.02, 0).applyMatrix4(B[0].matrixWorld); this.pon.set(0, 0, -.24).applyMatrix4(this.s.matrixWorld);
  }
  // tiro: devolve {d, cab} se a reta passa por ele
  acerta(o, f, max) { let m = null; for (const [p, r, cab] of [[this.cab, .165, 1], [this.pei, .20, 0], [this.qua, .17, 0], [null, .15, 0]]) { const x = o.x - (p ? p.x : this.x), y = o.y - (p ? p.y : .45 * this.esc), z = o.z - (p ? p.z : this.z), R = r * this.esc, b = x * f[0] + y * f[1] + z * f[2], D = b * b - (x * x + y * y + z * z - R * R); if (D < 0) continue; const t = -b - Math.sqrt(D); if (t > 0 && t < max && (!m || t < m.d)) m = { d: t, cab }; } return m; }
  solta() { this.m.skeleton.dispose(); this.m.material.dispose(); }
}
export { dampAng, clamp };
