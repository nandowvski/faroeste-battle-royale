// Acabamento da imagem: sombra de contato, brilho do sol, raios de luz e tom de cinema. Só passes de tela cheia.
import { THREE } from './geo.js';
const VS = 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }';
const passo = (fs, un, extra = {}) => new THREE.ShaderMaterial({ uniforms: Object.fromEntries(Object.entries(un).map(([k, v]) => [k, { value: v }])), vertexShader: VS, fragmentShader: 'varying vec2 u;\n' + fs, depthTest: false, depthWrite: false, toneMapped: false, ...extra });
export class Pos {
  constructor(R) {
    this.R = R; this.nivel = 0; this.cena = new THREE.Scene(); this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.q.frustumCulled = false; this.cena.add(this.q); this.v = new THREE.Vector3(); this.tam = new THREE.Vector2(); const V2 = () => new THREE.Vector2();
    this.mAO = passo(`uniform highp sampler2D dp; uniform vec2 px; uniform vec4 pj; float lz(float d){ return pj.z/(d*2.-1.+pj.w); } vec3 ps(vec2 p,float d){ float z=lz(d); return vec3((p*2.-1.)*pj.xy*z,-z); }
      void main(){ float d=texture2D(dp,u).x; if(d<.02||d>.9999){ gl_FragColor=vec4(1.); return; } vec3 P=ps(u,d); float z=-P.z; if(z>90.){ gl_FragColor=vec4(1.); return; }
        vec2 ex=vec2(px.x,0.), ey=vec2(0.,px.y); vec3 a=ps(u+ex,texture2D(dp,u+ex).x)-P, b=P-ps(u-ex,texture2D(dp,u-ex).x), c=ps(u+ey,texture2D(dp,u+ey).x)-P, e=P-ps(u-ey,texture2D(dp,u-ey).x); vec3 N=normalize(cross(abs(a.z)<abs(b.z)?a:b,abs(c.z)<abs(e.z)?c:e));
        float n=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.283, R=.55+z*.022, o=0.; vec2 r=R/(z*pj.xy)*.5; for(int i=0;i<10;i++){ float k=(float(i)+.5)/10., t=n+float(i)*2.3999; vec2 q=u+vec2(cos(t),sin(t))*r*sqrt(k); float s=texture2D(dp,q).x; if(s<.02) continue; vec3 v=ps(q,s)-P; float l=dot(v,v); float q2=sqrt(l)+.0001; o+=max(0.,dot(v,N)/q2-.16-z*.004)*smoothstep(R*1.5,R*.3,q2); }
        gl_FragColor=vec4(vec3(clamp(1.-o*.21,0.,1.)),1.); }`, { dp: null, px: V2(), pj: new THREE.Vector4() });
    this.mCorta = passo(`uniform sampler2D a,s; uniform vec2 px; uniform float lim,fs; vec3 f(vec2 p){ vec3 c=texture2D(a,p).rgb; if(fs>0.){ vec4 k=texture2D(s,p); c=c*(1.-k.a)+k.rgb; } c=min(c,vec3(24.)); return c/(1.+max(c.r,max(c.g,c.b))*.12); } void main(){ vec3 c=(f(u+px*vec2(-1.,-1.))+f(u+px*vec2(1.,-1.))+f(u+px*vec2(-1.,1.))+f(u+px))*.25; float l=max(c.r,max(c.g,c.b)); gl_FragColor=vec4(c*smoothstep(lim,lim*2.2,l),1.); }`, { a: null, s: null, fs: 0, px: V2(), lim: .9 });
    this.mDesce = passo(`uniform sampler2D a; uniform vec2 px; void main(){ gl_FragColor=vec4((texture2D(a,u).rgb*4.+texture2D(a,u+px).rgb+texture2D(a,u-px).rgb+texture2D(a,u+vec2(px.x,-px.y)).rgb+texture2D(a,u+vec2(-px.x,px.y)).rgb)/8.,1.); }`, { a: null, px: V2() });
    this.mSobe = passo(`uniform sampler2D a; uniform vec2 px; void main(){ gl_FragColor=vec4((texture2D(a,u+vec2(px.x*2.,0.)).rgb+texture2D(a,u-vec2(px.x*2.,0.)).rgb+texture2D(a,u+vec2(0.,px.y*2.)).rgb+texture2D(a,u-vec2(0.,px.y*2.)).rgb+2.*(texture2D(a,u+px).rgb+texture2D(a,u-px).rgb+texture2D(a,u+vec2(px.x,-px.y)).rgb+texture2D(a,u+vec2(-px.x,px.y)).rgb))/12.,1.); }`, { a: null, px: V2() }, { blending: THREE.AdditiveBlending, transparent: true });
    this.mRaio = passo(`uniform sampler2D a; uniform vec2 sol; uniform float k; void main(){ vec2 d=(sol-u)*k; vec3 c=vec3(0.); float w=1.,t=0.; for(int i=0;i<10;i++){ c+=texture2D(a,u+d*float(i)).rgb*w; t+=w; w*=.93; } gl_FragColor=vec4(c/t,1.); }`, { a: null, sol: V2(), k: .1 });
    this.mFim = passo(`uniform sampler2D a,ao,b,g,s; uniform vec2 px; uniform float fb,fg,fa,fs,expo,verde; uniform vec3 cs;
      vec3 aces(vec3 v){ const mat3 A=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777), B=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602); v=A*v; v=(v*(v+.0245786)-.000090537)/(v*(.983729*v+.4329510)+.238081); return clamp(B*v,0.,1.); }
      void main(){ vec3 c=texture2D(a,u).rgb; if(fa>0.){ float o=(texture2D(ao,u+px*vec2(-1.,-1.)).x+texture2D(ao,u+px*vec2(1.,-1.)).x+texture2D(ao,u+px*vec2(-1.,1.)).x+texture2D(ao,u+px).x)*.25; c*=mix(vec3(1.),mix(vec3(.30,.20,.17),vec3(1.),o),fa); }
        if(fs>0.){ vec4 k=texture2D(s,u); c=c*(1.-k.a)+k.rgb; }
        c+=texture2D(b,u).rgb*fb; if(fg>0.) c+=texture2D(g,u).rgb*cs*fg; c=aces(c*expo/.6); c=pow(c,vec3(1./2.2));
        float l=dot(c,vec3(.299,.587,.114)); c=mix(vec3(l),c,.98-verde*.05); c=mix(c,c*c*(3.-2.*c),.10); c+=vec3(.012,.006,.016)*(1.-l)*(1.-l)+vec3(.014,.005,-.010)*l; vec2 q=u-.5; c*=1.-dot(q,q)*.42; c+=(fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5)/255.; gl_FragColor=vec4(c,1.); }`, { a: null, ao: null, b: null, g: null, s: null, px: V2(), fb: .5, fg: 0, fa: 0, fs: 0, expo: 1, verde: 0, cs: new THREE.Color() });
  }
  // nivel: 0 desenha direto, 1 brilho, 2 completo
  ajusta(nivel) {
    const t = this.R.getDrawingBufferSize(this.tam), chave = nivel + ':' + t.x + 'x' + t.y; if (chave === this.chave) return; this.chave = chave; this.nivel = nivel; for (const r of this.rts || []) { r.depthTexture?.dispose(); r.dispose(); } this.rts = []; if (!nivel) return;
    const H = { type: THREE.HalfFloatType, depthBuffer: false }, f = (d, o = H) => { const r = new THREE.WebGLRenderTarget(Math.max(1, t.x / d | 0), Math.max(1, t.y / d | 0), o); this.rts.push(r); return r; };
    this.rt = f(1, { type: THREE.HalfFloatType, samples: nivel > 1 ? 4 : 2, depthBuffer: true }); this.rt.depthTexture = new THREE.DepthTexture(this.rt.width, this.rt.height, THREE.UnsignedIntType); this.fum = f(2); if (nivel > 1) { this.ao = f(2, { depthBuffer: false }); this.g1 = f(4); this.g2 = f(4); } this.b = [2, 4, 8, 16, 32].map(d => f(d));
  }
  roda(m, alvo) { this.q.material = m; this.R.setRenderTarget(alvo); this.R.render(this.cena, this.cam); }
  comeca() { this.temFum = false; this.R.setRenderTarget(this.nivel ? this.rt : null); }
  // desenha uma parte da cena sem juntar as amostras ainda: junta uma vez só, no desenho seguinte
  parte(cena, cam) {
    const r = this.rt, n = this.nivel && r.samples; if (!cena.userData.marco) { // primeiro desenho da cena, depois do mapa de sombra dela: daqui em diante não junta
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3)); const m = cena.userData.marco = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); m.renderOrder = -99; m.frustumCulled = false; m.onBeforeRender = () => { if (this.nivel) this.rt.samples = 0; }; cena.add(m);
    } this.R.render(cena, cam); if (n) r.samples = n;
  }
  // a fumaça é macia: sai numa tela de metade do tamanho e sem amostras extras, e custa até 16 vezes menos quando enche a visão
  fumaca(fx, cam) {
    if (!fx.pm.visible) return; const R = this.R, m = fx.pU, U = m.uniforms; m.depthTest = !this.nivel; U.px.value.z = 0; if (!this.nivel) return R.render(fx.nevoeiro, cam); const e = cam.projectionMatrix.elements; U.dp.value = this.rt.depthTexture; U.px.value.set(1 / this.fum.width, 1 / this.fum.height, 1); U.pj.value.set(e[14], e[10]);
    R.setRenderTarget(this.fum); R.setClearAlpha(0); R.clear(true, false, false); R.setClearAlpha(1); R.render(fx.nevoeiro, cam); this.temFum = true;
  }
  // sol: direção do sol; k: força do brilho (0 embaixo da chuva)
  fim(cam, sol, cor, chuva = 0) {
    if (!this.nivel) return; const R = this.R, ac = R.autoClear, U = m => m.uniforms, tm = R.toneMapping; R.autoClear = false; R.toneMapping = THREE.NoToneMapping; const F = U(this.mFim), [w, h] = [this.rt.width, this.rt.height]; F.a.value = this.rt.texture; F.expo.value = R.toneMappingExposure; F.verde.value = chuva;
    if (this.nivel > 1) { const a = U(this.mAO), e = cam.projectionMatrix.elements; a.dp.value = this.rt.depthTexture; a.px.value.set(1 / w, 1 / h); a.pj.value.set(1 / e[0], 1 / e[5], -e[14], e[10] * 1); a.pj.value.z = e[14]; a.pj.value.w = e[10]; this.roda(this.mAO, this.ao); F.ao.value = this.ao.texture; F.px.value.set(1 / w, 1 / h); }
    F.fa.value = this.nivel > 1 ? 1 : 0; const B = this.b, C = U(this.mCorta); F.s.value = C.s.value = this.fum.texture; F.fs.value = C.fs.value = this.temFum ? 1 : 0; C.a.value = this.rt.texture; U(this.mCorta).px.value.set(1 / w, 1 / h); this.roda(this.mCorta, B[0]);
    for (let i = 1; i < B.length; i++) { U(this.mDesce).a.value = B[i - 1].texture; U(this.mDesce).px.value.set(1 / B[i - 1].width, 1 / B[i - 1].height); this.roda(this.mDesce, B[i]); }
    F.fg.value = 0; if (this.nivel > 1) { const v = this.v.copy(sol).transformDirection(cam.matrixWorldInverse); if (v.z < -.05) { const s = v.applyMatrix4(cam.projectionMatrix), d = Math.max(Math.abs(s.x), Math.abs(s.y)), f = Math.max(0, 1 - Math.max(0, d - .7) / .9) * (1 - chuva); if (f > .01) { const g = U(this.mRaio); g.sol.value.set(s.x * .5 + .5, s.y * .5 + .5); g.a.value = B[0].texture; g.k.value = .085; this.roda(this.mRaio, this.g1); g.a.value = this.g1.texture; g.k.value = .0105; this.roda(this.mRaio, this.g2); F.g.value = this.g2.texture; F.fg.value = f * .55; F.cs.value.copy(cor); } } }
    for (let i = B.length - 1; i > 0; i--) { U(this.mSobe).a.value = B[i].texture; U(this.mSobe).px.value.set(.5 / B[i].width, .5 / B[i].height); this.roda(this.mSobe, B[i - 1]); } F.b.value = B[0].texture; F.fb.value = .11; this.roda(this.mFim, null); R.autoClear = ac; R.toneMapping = tm;
  }
}
