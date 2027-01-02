// Vidro das janelas: um desenho só para todas. Reflete o céu e o sol por fora, o cômodo por dentro, e estilhaça com tiro, dinamite ou alguém atravessando.
import { CLARAO } from './gi.js';
import { THREE, SOL, SOLC, DET, CUBO, REFLEXO } from './geo.js';
const N = 3200, V = new THREE.Vector3();
const ac = (i, n) => { const v = Math.sin(i * 127.1 + n * 311.7) * 43758.5453; return v - Math.floor(v); };
const BARULHO = `float hh(float n){ return fract(sin(n)*43758.5453); }`;
const LUZ = `uniform float nt; uniform vec3 solD,solC,cT,cM,cL,fogColor; uniform float fogNear,fogFar; varying vec3 vP;
  vec3 ceu(vec3 r){ return mix(mix(cL,cM,smoothstep(0.,.16,r.y)),cT,smoothstep(.1,.65,r.y)); }
  vec3 nevoa(vec3 c){ float d=distance(vP,cameraPosition), f=smoothstep(fogNear,fogFar,d); f*=f*.35+.65; float s=pow(max(dot(normalize(vP-cameraPosition),solD),0.),6.); return mix(c,mix(fogColor,solC,s*.55),f); }`;
const FIM = `\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n`;
export class Vidros {
  constructor(cena, L, U) {
    this.L = L; this.n = L.length; this.C = new Map(); this.k = 0; this.t = 0; const n = this.n, quad = () => new THREE.Float32BufferAttribute([-.5, -.5, 0, .5, -.5, 0, .5, .5, 0, -.5, .5, 0], 3);
    L.forEach((q, i) => { q.i = i; const k = this.chave(q.x, q.z); (this.C.get(k) || this.C.set(k, []).get(k)).push(q); });
    this.fog = cena.fog; const un = this.U = { solD: SOL, solC: SOLC, cT: U.top, cM: U.mid, cL: U.low, det: DET, fogColor: { value: new THREE.Color() }, fogNear: { value: 1 }, fogFar: { value: 1e4 }, t: { value: 0 }, nt: CLARAO.nt, ...CUBO };
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', quad()); g.setIndex([0, 1, 2, 0, 2, 3]); const P = new Float32Array(n * 4), Q = new Float32Array(n * 4), H = new Float32Array(n * 2);
    L.forEach((q, i) => { P.set([q.x, q.y, q.z, q.e], i * 4); Q.set([q.w, q.h, 0, ac(i, 3) * 97], i * 4); }); g.setAttribute('iP', new THREE.InstancedBufferAttribute(P, 4)); this.Q = new THREE.InstancedBufferAttribute(Q, 4); this.H = new THREE.InstancedBufferAttribute(H, 2); g.setAttribute('iQ', this.Q); g.setAttribute('iH', this.H); g.instanceCount = n;
    const K = new Float32Array(n * 2); L.forEach((q, i) => K.set([q.tp || 0, q.arco || 0], i * 2)); g.setAttribute('iK', new THREE.InstancedBufferAttribute(K, 2));
    this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: un, vertexShader: `attribute vec4 iP,iQ; attribute vec2 iH,iK; varying vec3 vP,vN; varying vec4 vQ; varying vec2 vU,vH,vK; void main(){ vK=iK; vec3 T=iP.w<.5?vec3(1.,0.,0.):vec3(0.,0.,1.); vN=iP.w<.5?vec3(0.,0.,1.):vec3(1.,0.,0.); vU=position.xy*iQ.xy; vQ=iQ; vH=iH; vP=iP.xyz+T*vU.x+vec3(0.,vU.y,0.); gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`,
      fragmentShader: `${BARULHO} ${REFLEXO} ${LUZ} uniform sampler2D det; varying vec3 vN; varying vec4 vQ; varying vec2 vU,vH,vK;
      vec3 tinta(float h){ return h<.2?vec3(.62,.05,.04):h<.38?vec3(.05,.16,.58):h<.55?vec3(.92,.52,.07):h<.70?vec3(.06,.40,.16):h<.82?vec3(.34,.07,.42):h<.93?vec3(.10,.42,.62):vec3(.95,.86,.62); }
      float dente(float s,float k){ float c=s/.085, i=floor(c), f=c-i, a=hh(i*17.3+k), b=hh(i*17.3+17.3+k); a=a*a*a*.30+.012; b=b*b*b*.30+.012; return mix(a,b,f); }
      void main(){
        vec3 V=normalize(cameraPosition-vP), n=normalize(vN); if(dot(n,V)<0.) n=-n; vec2 q=vU;
        float onda=texture2D(det,q*.21+vQ.w).g-.5, onda2=texture2D(det,q*.13+vQ.w*1.7).g-.5; vec3 T=cross(vec3(0.,1.,0.),n); vec3 nn=normalize(n+T*onda*.05+vec3(0.,onda2*.05,0.));
        float borda=0.;
        if(vK.y>0.&&q.y>vQ.y*.5-vK.y+vK.y*sqrt(max(0.,1.-pow(q.x/vQ.x*2.,2.)))) discard;
        vec2 np=vK.x<.5?vec2(2.):vK.x<1.5?vec2(2.,floor(vQ.y/.9+.5)):vec2(3.,floor(vQ.y/.7+.5)), cq=(q/vQ.xy+.5)*np, ic=floor(cq), lc=(cq-ic-.5)*vQ.xy/np, M=vQ.xy/np*.5;
        if(vQ.z>.5){ vec2 p=M-abs(lc)-.012; float d,s,kk=vQ.w+ic.x*31.+ic.y*57.; if(p.x<p.y){ d=p.x; s=lc.y+(lc.x<0.?9.:3.); } else { d=p.y; s=lc.x+(lc.y<0.?5.:14.); }
          float pt=dente(s,kk)*(lc.y<0.&&p.y<=p.x?1.5:1.)*smoothstep(.0,.05,max(p.x,p.y)*2.+.02); if(d>pt) discard; borda=smoothstep(.016,.0,pt-d)*(.3+.7*hh(floor(s/.085)*3.1+kk));
          vec2 r=q-vH; float an=atan(r.y,r.x)*13./6.283+hh(vQ.w)*5., fa=abs(fract(an+onda*.35)-.5)*length(r)*.48; borda=max(borda,smoothstep(.004,.0005,fa)*.28*hh(floor(an+.5)+kk)); nn=normalize(nn+T*(hh(floor(an)+vQ.w)-.5)*.14); }
        vec3 R=reflect(-V,nn); float nv=clamp(dot(nn,V),0.,1.), fr=.085+.915*pow(1.-nv,4.);
        bool dentro=cuA.w>.5&&all(greaterThan(cameraPosition,cuA.xyz-.1))&&all(lessThan(cameraPosition,cuB+.1)); vec3 re=dentro?comodo(clamp(vP,cuA.xyz+.05,cuB-.05),R,.05):mix(cL*.45,ceu(R),smoothstep(-.05,.05,R.y));
        float s=max(dot(R,solD),0.); if(!dentro) re+=solC*(pow(s,900.)*26.+pow(s,60.)*.5);
        vec2 b=M-abs(lc); float canto=exp(-min(b.x,b.y)*14.), po=texture2D(det,q*.34+vQ.w*.7).b, risco=texture2D(det,vec2(q.x*.9+vQ.w,q.y*.05)).r;
        float pó=clamp(.045+canto*.34*po+max(0.,risco-.55)*.35+max(0.,po-.6)*.22,0.,.6); float contra=pow(max(dot(-V,solD),0.),5.); vec3 cp=vec3(.62,.52,.38)*(cM*.55+solC*(.18+contra*1.5));
        if(vK.x>1.5) pó=clamp(pó*1.5+.34+.3*onda+.25*step(.8,hh(ic.x*7.+ic.y*13.+vQ.w)),0.,.93);
        vec3 c=re*fr*1.15+cp*pó; float a=clamp(fr+pó,0.,.96); 
        if(vK.x>.5&&vK.x<1.5){ // vitral: losangos com faixa em volta e medalhão, presos com chumbo
          vec2 z=q; float fx=min(vQ.x*.5-abs(z.x),z.y+vQ.y*.5), topo=vQ.y*.5-vK.y+vK.y*sqrt(max(0.,1.-pow(z.x/vQ.x*2.,2.)))-z.y; fx=min(fx,topo); float id,li; vec2 w0=vec2(z.x+z.y,z.x-z.y)*2.1, wi=floor(w0), wf=abs(fract(w0)-.5); float me=length(z-vec2(0.,vQ.y*.12));
          if(fx<.16){ float s2=(abs(z.x)>vQ.x*.5-.16?z.y:z.x)*4.5; id=hh(floor(s2)*5.3+vQ.w)*.45+.1; li=min(abs(fx-.16),(.5-abs(fract(s2)-.5))/4.5); } else if(me<.46){ float an=atan(z.x,z.y-vQ.y*.12)/6.2832*8.; id=me<.17?.95:hh(mod(floor(an),2.)*3.7+2.)*.3+(me<.34?0.:.42); li=min(min(abs(me-.17),abs(me-.34)),me<.17?1.:(.5-abs(fract(an)-.5))*me*.78); li=min(li,abs(me-.46)); } else { id=hh(wi.x*12.9+wi.y*4.7+floor(vQ.w)); li=(.5-max(wf.x,wf.y))*.33; li=min(li,min(abs(me-.46),abs(fx-.16))); }
          vec3 t=tinta(id)*(.55+.9*texture2D(det,z*1.9+id*7.).r)*(1.+onda*.7); float sol=pow(max(dot(-V,solD),0.),3.); vec3 tr=t*(ceu(vec3(-V.x,abs(V.y)*.6+.12,-V.z))*1.5+solC*(.42+2.2*sol)); if(!dentro) tr=t*(cM*.28+solC*.1);
          float ch=smoothstep(.017,.010,li); c=mix(tr+re*fr*.7,vec3(.030,.028,.026)*(cM+solC),ch); a=.97; }
        c=mix(c,(cM*.8+solC*.6)*.9,borda*.75); a=max(a,borda*.85);
        if(!dentro&&nt>.01){ float cla=(.55+.45*texture2D(det,vec2(vQ.w*.37,.2)).g)*(1.-borda)*(vK.x>.5&&vK.x<1.5?.35:1.); c=mix(c,vec3(1.35,.66,.22)*cla*(.75+.5*(q.y/vQ.y+.5)),nt*.80); a=max(a,nt*.86); }
        gl_FragColor=vec4(nevoa(c/max(a,.001)),a);
        ${FIM} }`.replaceAll('pó', 'suj') })); this.m.frustumCulled = false; this.m.renderOrder = 2; this.m.name = 'vidros'; cena.add(this.m);
    // cacos: cada um é um triângulo que voa, bate no chão e fica deitado brilhando
    const c = new THREE.InstancedBufferGeometry(); c.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 2, 0, 0], 3)); for (const [k, s] of [['cA', 4], ['cB', 4], ['cC', 4]]) c.setAttribute(k, this[k] = new THREE.InstancedBufferAttribute(new Float32Array(N * s), s).setUsage(THREE.DynamicDrawUsage)); c.instanceCount = 0;
    this.c = new THREE.Mesh(c, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: un, vertexShader: `${BARULHO} attribute vec4 cA,cB,cC; uniform float t; varying vec3 vP,vN; varying float vA; varying vec3 bc;
      mat3 gira(vec3 e,float a){ float s=sin(a),c=cos(a); return mat3(e.x*e.x*(1.-c)+c,e.y*e.x*(1.-c)+e.z*s,e.z*e.x*(1.-c)-e.y*s, e.x*e.y*(1.-c)-e.z*s,e.y*e.y*(1.-c)+c,e.z*e.y*(1.-c)+e.x*s, e.x*e.z*(1.-c)+e.y*s,e.y*e.z*(1.-c)-e.x*s,e.z*e.z*(1.-c)+c); }
      void main(){ float id=cC.x, i=position.x, tt=t-cA.w, tf=(cB.y+sqrt(max(0.,cB.y*cB.y+19.6*max(0.,cA.y-cB.w))))/9.8, u=min(tt,tf); float an=i*2.094+hh(id*3.1+i)*1.3, r=cC.y*(.45+hh(id*7.7+i*2.)*.9); vec3 q=vec3(cos(an)*r,sin(an)*r,0.);
        vec3 e=normalize(vec3(hh(id)-.5,hh(id+1.7)-.5,hh(id+4.1)-.5)+.001); float gi=u*(4.+hh(id+9.)*14.); mat3 G=gira(e,gi); vec3 no=G*vec3(0.,0.,1.); q=G*q; float dt=clamp((tt-tf)*9.,0.,1.); if(dt>0.){ vec3 d=vec3(cos(an+id)*r,.004+hh(id+i)*.006,sin(an+id)*r); q=mix(q,d,dt); no=normalize(mix(no,normalize(vec3(hh(id+2.)-.5,3.,hh(id+3.)-.5)),dt)); }
        vP=cA.xyz+vec3(cB.x*u,cB.y*u-4.9*u*u,cB.z*u)*vec3(1.,1.,1.)+q; vN=no; vA=tt<0.?0.:clamp((cC.z-tt)*.5,0.,1.); bc=vec3(i==0.?1.:0.,i==1.?1.:0.,i==2.?1.:0.); gl_Position=vA<=0.?vec4(2.,2.,2.,1.):projectionMatrix*viewMatrix*vec4(vP,1.); }`,
      fragmentShader: `${LUZ} varying vec3 vN; varying float vA; varying vec3 bc; void main(){ vec3 V=normalize(cameraPosition-vP), n=normalize(vN); if(dot(n,V)<0.) n=-n; vec3 R=reflect(-V,n); float fr=.10+.9*pow(1.-clamp(dot(n,V),0.,1.),4.), s=max(dot(R,solD),0.), e=1.-smoothstep(.02,.09,min(bc.x,min(bc.y,bc.z))); vec3 c=ceu(R)*(fr+.10)+solC*pow(s,120.)*9.+(cM*.30+solC*.18)*e; float a=clamp(fr*.8+.12+e*.65+pow(s,120.),0.,.95); gl_FragColor=vec4(nevoa(c/max(a,.05)),a*vA); ${FIM} }` })); this.c.frustumCulled = false; this.c.renderOrder = 3; cena.add(this.c);
  }
  chave(x, z) { return Math.floor(x / 8) * 4096 + Math.floor(z / 8); }
  zera() { for (const q of this.L) { q.q = 0; this.Q.array[q.i * 4 + 2] = 0; } this.Q.needsUpdate = true; this.k = 0; this.c.geometry.instanceCount = 0; this.cA.array.fill(-1e6); }
  ensaio() { this.c.geometry.instanceCount = 3; }
  // por onde o segmento atravessa vidro inteiro: [{q, u, v}]
  corta(x0, y0, z0, x1, y1, z1, L = this.L) {
    const R = []; for (const q of L) { if (q.q) continue; const e = q.e, a = e ? x0 - q.x : z0 - q.z, b = e ? x1 - q.x : z1 - q.z; if (a > 0 === b > 0) continue; const f = a / (a - b), u = e ? z0 + (z1 - z0) * f - q.z : x0 + (x1 - x0) * f - q.x, v = y0 + (y1 - y0) * f - q.y; if (Math.abs(u) < q.w / 2 && Math.abs(v) < q.h / 2) R.push({ q, u, v }); } return R;
  }
  perto(x, z, r) { const R = [], a = Math.ceil(r / 8); for (let i = -a; i <= a; i++) for (let j = -a; j <= a; j++) { const c = this.C.get(this.chave(x + i * 8, z + j * 8)); if (c) R.push(...c); } return R; }
  // d: para onde os cacos voam (direção com força)
  quebra(q, u, v, d, W, cam, audio, atraso = 0) {
    if (q.q) return false; q.q = 1; const o = q.i; this.Q.array[o * 4 + 2] = 1; this.Q.needsUpdate = true; this.H.array[o * 2] = u; this.H.array[o * 2 + 1] = v; this.H.needsUpdate = true; const D = cam ? Math.hypot(q.x - cam.x, q.y - cam.y, q.z - cam.z) : 0;
    if (D < 130) { const n = Math.round((D < 40 ? 62 : 26) * Math.min(3.2, q.w * q.h + .3)), nx = q.e ? 1 : 0, nz = q.e ? 0 : 1, lado = d[0] * nx + d[2] * nz >= 0 ? 1 : -1, ch = s => { const x = q.x + nx * s * .8, z = q.z + nz * s * .8; return W.ground ? W.ground({ x, y: q.y, z }, .1, .3) : W.height(x, z); }, f1 = ch(lado), f0 = ch(-lado), R = (a, b) => a + Math.random() * (b - a);
      for (let i = 0; i < n; i++) { const k = this.k++ % N, pu = R(-.5, .5) * q.w, pv = R(-.5, .5) * q.h, r = Math.hypot(pu - u, pv - v), fo = 1 / (.35 + r * 1.6), volta = Math.random() < .16, s = volta ? -.5 : 1, vx = d[0] * fo * s * R(.35, 1), vy = d[1] * fo * R(.2, .8) + (pv - v) * fo * 1.2 + R(-.4, 1), vz = d[2] * fo * s * R(.35, 1), t = (pu - u) * fo * 1.3;
        this.cA.array.set([q.x + (q.e ? 0 : pu), q.y + pv, q.z + (q.e ? pu : 0), this.t + atraso + r * .035], k * 4); this.cB.array.set([vx + (q.e ? R(-.3, .3) : t), vy, vz + (q.e ? t : R(-.3, .3)), (volta ? f0 : f1) + .012], k * 4); this.cC.array.set([Math.random() * 91, R(.018, .075) * (Math.random() < .2 ? 1.6 : 1), R(22, 34), 0], k * 4); }
      this.c.geometry.instanceCount = Math.min(N, this.k); this.cA.needsUpdate = this.cB.needsUpdate = this.cC.needsUpdate = true; }
    if (D < 90 && audio) audio.tocar('vidro', { x: q.x, y: q.y, z: q.z, atraso }); return true;
  }
  tiro(x, y, z, fx, fy, fz, W, cam, audio) { V.set(fx - x, fy - y, fz - z).normalize(); const k = .3; for (const c of this.corta(x, y, z, fx + V.x * k, fy + V.y * k, fz + V.z * k)) { V.set(fx - x, fy - y, fz - z).normalize().multiplyScalar(3.4); this.quebra(c.q, c.u, c.v, [V.x, V.y, V.z], W, cam, audio); } }
  explode(x, y, z, r, W, cam, audio) { let n = 0; for (const q of this.perto(x, z, r).map(q => [Math.hypot(q.x - x, q.y - y, q.z - z), q]).filter(a => a[0] <= r && !a[1].q).sort((a, b) => a[0] - b[0])) { const [d, w] = q, f = 9 * (1 - d / r) + 2.5, e = Math.max(1, d); this.quebra(w, 0, 0, [(w.x - x) / e * f, (w.y - y) / e * f * .5 + .8, (w.z - z) / e * f], W, cam, n++ < 7 ? audio : null, d / 300); } }
  // alguém pulou ou foi empurrado pela janela
  passa(a, W, cam, audio) { const y = a.y + 1, x = a.vdx, z = a.vdz; a.vdx = a.x; a.vdz = a.z; if (x === undefined || (x === a.x && z === a.z) || Math.hypot(a.x - x, a.z - z) > 3) return; const L = this.C.get(this.chave(a.x, a.z)); if (L) for (const c of this.corta(x, y, z, a.x, y, a.z, L)) this.quebra(c.q, c.u, c.v, [(a.x - x) * 25, .4, (a.z - z) * 25], W, cam, audio); }
  update(dt) { this.t += dt; this.U.t.value = this.t; const f = this.fog; if (f) { this.U.fogColor.value.copy(f.color); this.U.fogNear.value = f.near; this.U.fogFar.value = f.far; } }
}
