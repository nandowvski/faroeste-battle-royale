// Os lobos brancos da caverna de gelo. Corpo esculpido em tools/lobo.py; aqui ficam o pelo (cascas finas umas por cima das outras), os ossos e os movimentos.
import { THREE } from './geo.js'; import { NOVO } from './data.js'; import { RUIDO } from './et.js'; import { clamp, damp, lerp, smooth } from './util.js';
// luz da caverna: claridade fria que cai do buraco do teto, azul que vem do gelo em volta e o clarão da arma
export const GU = { c: { value: new THREE.Vector3(0, 0, 7000) }, t: { value: 0 }, tiro: { value: new THREE.Vector4() } };
export const LUZG = `uniform vec3 c; uniform float t; uniform vec4 tiro;
  vec3 luzG(vec3 P,vec3 N,vec3 V,vec3 cor,float rug,float esp,float ao){ vec3 q=P-c, L=vec3(0.,9.5,0.)-q; float d=length(L); L/=d; float nl=max(dot(N,L),0.), at=70./(14.+d*d); vec3 H=normalize(L+V); float po=exp2(mix(9.,3.,rug)), fr=pow(1.-max(dot(N,V),0.),5.), r=length(q.xz); vec3 luz=vec3(.92,1.02,1.15)*at, o=cor*luz*nl, s=luz*pow(max(dot(N,H),0.),po)*esp*(po*.05+.3)*nl; vec3 D=normalize(vec3(q.x,1.5,q.z)+1e-3); o+=cor*vec3(.16,.42,.75)*(max(dot(N,D)*.6+.4,0.))*smoothstep(2.,14.,r)*.34; vec3 ceu=vec3(.050,.105,.185), chao=vec3(.050,.105,.160); o+=cor*mix(chao,ceu,N.y*.5+.5)*1.35; s+=mix(chao,ceu,.5+.5*reflect(-V,N).y)*(esp*.5+fr*.9)*(1.-rug*.7); if(tiro.w>0.){ vec3 T=tiro.xyz-P; float e=length(T); o+=cor*vec3(1.,.62,.26)*tiro.w*max(dot(N,T/e)*.7+.3,0.)*9./(1.+e*e); } return (o+s)*ao; }`;
const CASCAS = 9, pele = (casca, clarao) => new THREE.ShaderMaterial({ side: casca ? THREE.FrontSide : THREE.DoubleSide, uniforms: { ...GU, h: { value: casca / CASCAS }, clarao }, vertexShader: `#include <common>
#include <skinning_pars_vertex>
attribute vec4 ca; uniform float h; varying vec3 O,P,N; varying vec4 k;
void main(){ vec3 pe=normal;
#include <skinbase_vertex>
#include <begin_vertex>
transformed+=(normal*.050+vec3(0.,-.018,.030)*h)*h*ca.g;
#include <beginnormal_vertex>
#include <skinnormal_vertex>
#include <skinning_vertex>
O=position; k=ca; vec4 w=modelMatrix*vec4(transformed,1.); P=w.xyz; N=normalize(mat3(modelMatrix)*objectNormal); gl_Position=projectionMatrix*viewMatrix*w; }`, fragmentShader: LUZG + RUIDO + `uniform float h,clarao; varying vec3 O,P,N; varying vec4 k; void main(){ vec3 V=normalize(cameraPosition-P), n=normalize(N); vec3 o;
  if(k.b>.25){ if(h>0.) discard; if(k.b>.75){ float f=max(dot(n,V),0.); o=mix(vec3(.01,.05,.10),vec3(.22,.75,1.15),smoothstep(.45,.85,f))*(1.-smoothstep(.86,.93,f)*.97)+vec3(1.4)*smoothstep(.985,.995,dot(n,normalize(V+vec3(0.,.7,0.)))); } else o=luzG(P,n,V,vec3(.80,.78,.66),.3,.6,.9); }
  else { float pc=n3(O*vec3(210.,210.,120.)), co=.18+.82*pow(h,.8); if(h>0.&&(k.g<.05||pc<.30+h*.42)) discard; float m=n3(O*7.), g=n3(O*vec3(60.,60.,24.)), cz=smoothstep(.66,.88,O.y)*smoothstep(-.60,-.30,O.z)*.45+smoothstep(.985,1.09,O.y)*.35+smoothstep(.55,.9,O.z)*.25; vec3 cor=mix(vec3(1.25,1.20,1.12),vec3(.52,.51,.52),clamp(cz*(.55+m*.8),0.,1.)); cor*=.80+.32*g; if(O.z<-.888&&O.y>.915) cor=vec3(.025); float bo=smoothstep(.012,.0,abs(O.y-.9075))*smoothstep(-.70,-.74,O.z); cor=mix(cor,vec3(.05,.03,.035),bo*.9); float ol=smoothstep(.030,.014,length(vec3(abs(O.x)-.043,O.y-.975,O.z+.747))); cor=mix(cor,vec3(.03),ol); o=luzG(P,n,V,cor*mix(.52,1.12,co),.85,.10,k.r*mix(.62,1.,co)); o+=cor*vec3(.30,.45,.62)*pow(1.-max(dot(n,V),0.),2.5)*.55*co; }
  o=mix(o,o*1.6+vec3(.20,.06,.03),clarao*.6); gl_FragColor=vec4(o,1.);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}` });
let DADO = null, pede = null;
export const carregaLobo = () => pede ||= fetch('./assets/lobo.bin' + NOVO).then(r => r.ok ? r.arrayBuffer() : Promise.reject(r.status)).then(b => {
  const l = new DataView(b).getUint32(0, true), h = JSON.parse(new TextDecoder().decode(new Uint8Array(b, 4, l))), o = 4 + l, A = (T, i, n) => new T(b, o + h.o[i], n), p = A(Int16Array, 0, h.n * 3), P = new Float32Array(h.n * 3); for (let i = 0; i < P.length; i++) P[i] = p[i] / 32767 * 1.7; const g = new THREE.BufferGeometry(), B = (n, a, k, z) => g.setAttribute(n, new THREE.BufferAttribute(a, k, z));
  B('position', P, 3); B('normal', A(Int8Array, 1, h.n * 4), 4, true); B('ca', A(Uint8Array, 2, h.n * 4), 4, true); B('skinIndex', A(Uint8Array, 3, h.n * 4), 4); B('skinWeight', A(Uint8Array, 4, h.n * 4), 4, true); g.setIndex(new THREE.BufferAttribute(A(Uint16Array, 5, h.ni), 1)); return DADO = { g, ossos: h.ossos };
}).catch(e => { pede = null; console.warn('lobo', e); });
export const temLobo = () => !!DADO;
const E1 = new THREE.Euler(), S = Math.sin, C = Math.cos, gira = (b, x, y = 0, z = 0) => b.quaternion.setFromEuler(E1.set(x, y, z, 'YXZ'));
export class Lobo {
  constructor() {
    const D = DADO, B = D.ossos.map(([p, x, y, z]) => { const b = new THREE.Bone(), q = p >= 0 ? D.ossos[p] : [0, 0, 0, 0]; b.position.set(x - q[1], y - q[2], z - q[3]); return b; }); D.ossos.forEach(([p], i) => { if (p >= 0) B[p].add(B[i]); }); this.cl = { value: 0 }; this.g = new THREE.Group(); this.g.add(B[0]); B[0].updateMatrixWorld(true); const sk = this.sk = new THREE.Skeleton(B); this.M = []; for (let i = 0; i <= CASCAS; i++) { const m = new THREE.SkinnedMesh(D.g, pele(i, this.cl)); m.bind(sk, new THREE.Matrix4()); m.frustumCulled = false; m.renderOrder = i * .01; this.g.add(m); this.M.push(m); }
    this.B = B; this.p0 = B[0].position.clone(); this.g.visible = false; this.cab = new THREE.Vector3(); this.pei = new THREE.Vector3(); this.qua = new THREE.Vector3();
  }
  nasce(x, z, yaw, vel, esc) { Object.assign(this, { x, z, yaw, vel, esc, v: 0, f: Math.random() * 6, t: 0, hp: 2, st: 'sai', at: 0, fl: 0, foge: 0, lado: Math.random() < .5 ? 1 : -1, tom: Math.random() * 6, mt: 0 }); this.g.scale.setScalar(esc); this.g.visible = true; this.cl.value = 0; this.pose(0); }
  get vivo() { return this.g.visible && this.st !== 'morre'; }
  pose(dt) {
    const B = this.B, v = this.v, k = smooth(.25, 1.6, v), ga = smooth(2.6, 4.4, v), T = this.T = (this.T || 0) + dt; this.f += dt * (2.2 + v * 1.75); const f = this.f, at = this.at, q = this.tom, fl = this.fl = damp(this.fl, 0, 7, dt), M = this.st === 'morre' ? this.mt : 0, c = smooth(.02, .5, M), u = 1 - c; this.cl.value = fl;
    const ag = at > 0 ? smooth(0, .22, at) * (1 - smooth(.26, .40, at)) : 0, bo = at > 0 ? smooth(.24, .40, at) * (1 - smooth(.60, .95, at)) : 0, gp = S(f), gq = C(f);
    B[0].position.set(0, this.p0.y + (Math.abs(S(f * .5)) * .07 * ga - .03 * ga - ag * .14 + bo * .14 - .02) * u - c * .55 * 1, this.p0.z - bo * .22); gira(B[0], (gp * .16 * ga + bo * .14 - ag * .04) * u, 0, c * 1.42 * this.lado);
    gira(B[1], (-gp * .20 * ga) * u, S(f * .5) * .05 * k * (1 - ga) * u, 0); gira(B[2], (-gp * .14 * ga - ag * .14) * u - fl * .2, 0, 0); gira(B[3], (-.28 * (1 - ga) * (1 - bo) + gp * .10 * ga + .10 * bo - ag * .1 + S(T * 1.9 + q) * .03) * u - fl * .3 + c * .25, S(T * .9 + q) * .12 * (1 - k) * u, 0); gira(B[4], (.22 * (1 - ga) - gp * .07 * ga + bo * .16 + S(T * 2.3 + q) * .03) * u - c * .2, 0, bo * .2 * this.lado);
    gira(B[5], -(.10 + .05 * S(T * 9 + q) + bo * .62 * (1 - smooth(.40, .47, at)) + bo * .08) * u - c * .22); gira(B[6], (.30 * ga + .12 * S(T * 2 + q) - .25 * (1 - k)) * u - c * .2, S(T * 3.1 + q) * .16 * u, 0); gira(B[7], (.34 * ga + .05) * u, S(T * 3.1 + q - .8) * .22 * u, 0);
    for (let i = 0; i < 4; i++) { const tr = i < 2, b = 8 + i * 3, es = i % 2 ? 1 : 0, an = tr ? lerp(f * 1 + es * Math.PI, f + 2.5 + es * .55, ga) : lerp(f + (1 - es) * Math.PI, f - .15 + es * .55, ga), s = S(an), d = Math.max(0, C(an)), amp = lerp(.46, tr ? .88 : .80, ga) * k, sol = bo * (tr ? 1 : -.55), mo = c * (tr ? .35 : -.25) * (es ? 1 : .55); if (tr) { gira(B[b], (s * amp + sol * .95 - ag * .55) * u + mo, 0, 0); gira(B[b + 1], (-d * 1.25 * amp - bo * .25 + ag * .9) * u - mo * .8); gira(B[b + 2], (-d * .7 * amp + S(an - .6) * .3 * amp) * u - c * .3); } else { gira(B[b], (s * amp + .05 * k + sol * .75 + ag * .35) * u + mo, 0, 0); gira(B[b + 1], (-d * .95 * amp - ag * .6 + bo * .45) * u - mo * .6); gira(B[b + 2], (d * 1.0 * amp + ag * .5 - bo * .2) * u + c * .3); } }
    const g = this.g; g.position.set(this.x, 0, this.z); g.rotation.y = this.yaw; g.updateMatrixWorld(true); this.cab.set(0, .03, -.14).applyMatrix4(B[4].matrixWorld); this.pei.set(0, -.07, -.10).applyMatrix4(B[2].matrixWorld); this.qua.set(0, 0, 0).applyMatrix4(B[0].matrixWorld);
  }
  acerta(o, f, max) { let m = null; for (const [p, r, cab] of [[this.cab, .165, 1], [this.pei, .25, 0], [this.qua, .21, 0]]) { const x = o.x - p.x, y = o.y - p.y, z = o.z - p.z, R = r * this.esc, b = x * f[0] + y * f[1] + z * f[2], D = b * b - (x * x + y * y + z * z - R * R); if (D < 0) continue; const t = -b - Math.sqrt(D); if (t > 0 && t < max && (!m || t < m.d)) m = { d: t, cab }; } return m; }
  solta() { this.sk.dispose(); for (const m of this.M) m.material.dispose(); }
}
