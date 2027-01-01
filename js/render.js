// Luz e materiais: sombra suave, contraluz quente, tom de fim de tarde.
import { THREE, MAT, TEMPO, TEX, CUBO, REFLEXO, LAMPS, QL, SOL, SOLC, nevoa } from './geo.js';
import { GI, giU } from './gi.js';
// parede virada para o outro lado já não recebe sol: nem procura a sombra ali (são umas 25 leituras de textura por ponto)
{ const k = 'lights_fragment_begin', c = THREE.ShaderChunk; c[k] = c[k].replace(/\( directLight\.visible && receiveShadow \) \? getShadow\( directionalShadowMap/, '( directLight.visible && receiveShadow && dot( geometryNormal, directLight.direction ) > 0. ) ? getShadow( directionalShadowMap'); }
// sombra do sol: a placa compara e mistura sozinha (4 leituras no lugar de 25, com a mesma maciez) e só onde o sol bate
{ const c = THREE.ShaderChunk, k = 'shadowmap_pars_fragment'; let s = c[k].replace('uniform sampler2D directionalShadowMap[', 'uniform highp sampler2DShadow directionalShadowMap[').replace('float getShadow( sampler2D shadowMap', 'float getShadow( highp sampler2DShadow shadowMap');
  const i = s.indexOf('#if defined( SHADOWMAP_TYPE_PCF )'), j = s.indexOf('#endif', s.indexOf('#else', s.indexOf('SHADOWMAP_TYPE_VSM )', i))); s = s.slice(0, i) + `vec2 px = 1. / shadowMapSize, uv = shadowCoord.xy * shadowMapSize + .5, f = fract( uv ), b = floor( uv ) - .5, wa = 2. - f, wb = 1. + f, pa = ( b - 1. + 1. / wa ) * px, pb = ( b + 1. + f / wb ) * px;
      shadow = ( textureLod( shadowMap, vec3( pa, shadowCoord.z ), 0. ) * wa.x * wa.y + textureLod( shadowMap, vec3( pb.x, pa.y, shadowCoord.z ), 0. ) * wb.x * wa.y + textureLod( shadowMap, vec3( pa.x, pb.y, shadowCoord.z ), 0. ) * wa.x * wb.y + textureLod( shadowMap, vec3( pb, shadowCoord.z ), 0. ) * wb.x * wb.y ) / 9.;
    ` + s.slice(j + 6); c[k] = s; }
function sombraPlaca(r) { // o mapa de sombra nasce com textura de profundidade comparável; é ela que os materiais leem
  const m = r.shadowMap, o = m.render; m.render = function (L, S, C) { for (const l of L) { const w = l.shadow; if (!w || w.map) continue; const d = new THREE.DepthTexture(w.mapSize.x, w.mapSize.y, THREE.UnsignedIntType); d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter; const t = new THREE.WebGLRenderTarget(w.mapSize.x, w.mapSize.y, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, generateMipmaps: false, depthTexture: d }); r.initRenderTarget(t); Object.defineProperty(t, 'texture', { get: () => d }); w.map = t; w.camera.updateProjectionMatrix(); } return o.call(m, L, S, C); };
}
export const rimU = { value: new THREE.Color(0xffc890) }, sunU = { value: new THREE.Vector3(0, 1, 0) };
export function rim(m, k = .35) { m.onBeforeCompile = s => { s.uniforms.rimC = rimU; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 rimC;').replace('#include <opaque_fragment>', `{ vec3 vN=normalize(vNormal); float f=1.-clamp(dot(vN,normalize(vViewPosition)),0.,1.); f=f*f*f; outgoingLight+=rimC*f*${k.toFixed(2)}*(.35+.65*clamp(vN.y*.5+.5,0.,1.))*diffuseColor.rgb*2.2; }\n#include <opaque_fragment>`); }; return m; }
// superfície por vértice, no alfa da cor: 1 metal, 3 madeira, 4 couro, 5 pano, 6 pele, 8 cabelo e crina, 9 pelo de cavalo, 10 feltro, 11 pena, 0 e 7 liso. A textura fica presa à peça (espaço do modelo) e o metal reflete céu, chão e sol da cena.
// foto: peça com textura própria (assets/corpo.img): cor e relevo vêm da camada vU.z; a cor do vértice vira tinta
export const PMG = { a: { value: null }, b: { value: null } }, PMF = { a: { value: null }, b: { value: null } };
const neutra = { value: null }, SUPF = `
  bool foto=vU.z>.5; vec3 fB=vec3(.5), oX=dFdx(vOP), oY=dFdy(vOP);
  if(foto){ vec3 uC=vec3(vU.xy,floor(vU.z-.5)); diffuseColor.rgb*=texture(ga,uC).rgb*2.; fB=texture(gb,uC).rgb; }
  int sk=0;
  #ifdef USE_COLOR_ALPHA
  sk=int((1.-vColor.a)*12.75+.5);
  #endif
  vec3 oN=normalize(vON), oB=vec3(0.); float oL=.5; bool fio=sk==8||sk==9||sk==11, tex3=(!foto||sk==9)&&sk>0&&sk!=6&&sk!=7;
  if(tex3){ vec3 w=pow(abs(oN),vec3(4.)); w/=w.x+w.y+w.z; float cam=sk==1?10.:sk==3||fio?4.:sk==4?8.:9.; vec2 e=sk==1?vec2(3.2):sk==3?vec2(1.35,6.5):sk==4?vec2(5.2):sk==8?vec2(1.7,13.):sk==9?vec2(5.,17.):sk==11?vec2(3.,16.):sk==10?vec2(9.):vec2(9.5);
    bool vi=sk==3||fio; vec3 a=textureGrad(tex,vec3((fio?vOP.yz:vOP.zy)*e,cam),(fio?oX.yz:oX.zy)*e,(fio?oY.yz:oY.zy)*e).rgb, b=textureGrad(tex,vec3(vOP.zx*e+.37,cam),oX.zx*e,oY.zx*e).rgb, c=textureGrad(tex,vec3((vi?vOP.yx:vOP.xy)*e+.71,cam),(vi?oX.yx:oX.xy)*e,(vi?oY.yx:oY.xy)*e).rgb; oL=a.b*w.x+b.b*w.y+c.b*w.z; vec2 p=a.rg*2.-1., q=b.rg*2.-1., r=c.rg*2.-1.;
    oB=(fio?vec3(0.,p.x,-p.y):vec3(0.,-p.y,p.x))*w.x+vec3(-q.y,0.,q.x)*w.y+(sk==3||fio?vec3(-r.y,r.x,0.):vec3(r.x,-r.y,0.))*w.z; float v=(oL-.5)*(sk==3?1.1:sk==1?.35:sk==4?1.05:sk==8?1.5:sk==9?.34:sk==10?.42:.9); diffuseColor.rgb*=exp2(v*2.1); }
  float RGH=sk==1?.27+(.5-oL)*.34:sk==3?.40+(oL-.5)*.3:sk==4?.52-(oL-.5)*.5:sk==5?.93:sk==6?.47:sk==8?.46:sk==9?.55:sk==10?.96:sk==11?.6:sk==7?.16:.55;
  if(foto) RGH=fB.b;
  else if(sk==1){ float m=max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b)); diffuseColor.rgb*=mix(2.3,1.05,smoothstep(.05,.55,m)); diffuseColor.rgb=min(diffuseColor.rgb+.012,vec3(1.)); }`;
// luz do lugar: a mesma grade e o mesmo reflexo das construções (js/geo.js). mundo leva o espaço da câmera para o mundo nas mãos
export const MUNDO = { value: new THREE.Matrix4() };
const LUZC = `
  #if NUM_HEMI_LIGHTS > 0
  { mat3 m3=mat3(mundo); vec3 wn=normalize(vWN), nW=normalize(m3*(vec4(normal,0.)*viewMatrix).xyz), cP=(mundo*vec4(cameraPosition,1.)).xyz, L=vec3(0.); float fora=1.; LUZ_GI
    vec3 V=normalize(cP-vWP), R=reflect(-V,nW); float nv=clamp(dot(nW,V),0.,1.), r=material.roughness; vec3 ceu=hemisphereLights[0].skyColor, ch=hemisphereLights[0].groundColor, f=brdfA(material.specularColor,r,nv)*(sk==8?.35:sk==9?.55:1.);
    vec3 am=ambiente(R,r,ceu,ch,solC*3.,solD), giE=irradiance/max(vec3(.02),mix(ch,ceu,.5+.5*nW.y)), sE=clamp(giE,vec3(.04),vec3(1.5)); am*=1.-.35*smoothstep(.02,-.25,R.y);
    reflectedLight.indirectSpecular+=(noComodo(vWP)?comodo(vWP,R,r)*f:am*f*sE*(sk==1?1.15:mix(1.,.6,r)*.7));
    float bo=1.-nv, nl=dot(nW,solD); vec3 so=solV;
    if(sk==6){ float b0=smoothstep(-.4,.1,nl)*(1.-smoothstep(.1,.65,nl)); reflectedLight.indirectDiffuse+=diffuseColor.rgb*(so*vec3(.040,.010,.005)*b0+irradiance*vec3(.07,.030,.02)*bo*bo); }
    else if(sk==5||sk==10||sk==4) reflectedLight.indirectDiffuse+=diffuseColor.rgb*irradiance*bo*bo*bo*(sk==10?.55:sk==4?.12:.38);
    else if(fio){ vec3 T=normalize(vOM*vec3(0.,1.,.25)); T=normalize(T-normal*dot(T,normal)); vec3 H=normalize(geometryViewDir+directionalLights[0].direction); float t1=dot(T,H), an=sqrt(max(0.,1.-t1*t1)); reflectedLight.directSpecular+=so*max(0.,dot(normal,directionalLights[0].direction)*.8+.2)*(pow(an,sk==9?28.:70.)*(sk==8?.055:.028)+pow(an,9.)*.006)*(.25+1.3*oL)*(diffuseColor.rgb*2.+.10); reflectedLight.indirectDiffuse+=diffuseColor.rgb*irradiance*bo*bo*bo*.35; }
    reflectedLight.directSpecular=min(reflectedLight.directSpecular,vec3(7.)); }
  #endif`;
const LUZ0 = 'vec3 solV=vec3(0.); if(fio){ material.specularColor=vec3(sk==8?.010:.020); material.specularF90=.35; }\n' + THREE.ShaderChunk.lights_fragment_begin.replace(/(NUM_DIR_LIGHTS[\s\S]*?RE_Direct\([^;]*;)/, '$1\n#if UNROLLED_LOOP_INDEX == 0\n solV=directLight.color;\n#endif\n');
const COM_GI = `irradiance=gi(irradiance,vWP,wn,nW,fora);
    #ifdef LN
    for(int i=0;i<LN;i++){ vec3 d=lamps[i].xyz-vWP; float q=max(0.,1.-dot(d,d)/(lamps[i].w*lamps[i].w+.001)); L+=q*q*(.45+.55*max(dot(nW,normalize(d)),0.)); } reflectedLight.indirectDiffuse+=L*vec3(1.,.60,.26)*.8*fora*diffuseColor.rgb;
    #endif`;
// crina e cauda: cada ponto do fio sabe a que distância está da raiz e vira na direção do vento, tremulando mais na ponta
const FIO = `
  #ifdef USE_SKINNING
  { float fl=fract(aU.z)/.45; if(fl>.001&&aU.z>1.){ vec3 W=transpose(mat3(modelMatrix))*getBoneMatrix(23.)[3].xyz; float fo=length(W), ra=position.z>.55?1.:0.; mat3 sM=mat3(boneMatX*skinWeight.x+boneMatY*skinWeight.y+boneMatZ*skinWeight.z+boneMatW*skinWeight.w); vec3 d0=normalize(sM*(ra>.5?vec3(0.,-1.,.16):vec3(sign(position.x)*.34,-1.,.05)));
    float fa=floor(aU.x*5.)*2.1+position.z*6.+position.y*4., kq=mix(13.,6.5,ra), o1=sin(tv*(5.+fo*.55)-fl*kq+fa), o2=sin(tv*(8.3+fo*.8)-fl*kq*1.7+fa*1.7), o3=sin(tv*(3.1+fo*.4)-fl*2.+fa*.7), cu=.42+.58*min(1.,fl/.28), am=min(1.,.10+fo*.075); W.y+=fo*(ra>.5?.22-fl*.30:.30)*(1.+.25*sin(tv*6.1+position.z*4.)); vec3 t=normalize(d0*(6.-.8*ra)+W*(.58+.13*o3*am)+vec3(sign(position.x+.001)*.5*(1.-ra),0.,0.)*fo*.25);
    transformed+=fl*(t-d0)*cu*smoothstep(0.,.05,fl)+vec3(o1*.10+o2*.040,o2*.045+o1*.055,o1*.02)*fl*am; } }
  #endif`;
export function fios(s) { s.uniforms.tv = TEMPO; s.vertexShader = s.vertexShader.replace('#include <skinning_vertex>', '#include <skinning_vertex>' + FIO); if (!/uniform float tv/.test(s.vertexShader)) s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float tv;'); }
export function pele(s, R, frag = '') {
  if (!neutra.value) { const t = neutra.value = new THREE.DataArrayTexture(new Uint8Array(64).fill(128), 1, 1, 16); t.needsUpdate = true; } const foto = R?.semTex, PG = foto ? PMF : PMG; for (const k of 'ab') PG[k].value ||= neutra.value; Object.assign(s.uniforms, { ga: PG.a, gb: PG.b, tex: foto ? neutra : TEX, mundo: foto ? { value: new THREE.Matrix4() } : MUNDO }); nevoa(s); if (foto) { s.uniforms.solC = solU.c; s.uniforms.solD = solU.d; } if (!foto) { Object.assign(s.uniforms, CUBO, { lamps: LAMPS }); giU(s); }
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aU; uniform mat4 mundo; varying vec3 vU, vOP, vON, vWP, vWN; varying mat3 vOM;').replace('#include <begin_vertex>', `#include <begin_vertex>
      vU=aU; vOP=position; vON=normal; { mat3 o=mat3(1.);
      #ifdef USE_SKINNING
        o=mat3(skinMatrix);
      #endif
      #ifdef USE_INSTANCING
        o=mat3(instanceMatrix)*o;
      #endif
      vOM=normalMatrix*o; vWN=mat3(mundo)*mat3(modelMatrix)*o*normal; }`).replace('#include <project_vertex>', `#include <project_vertex>
      { vec4 p=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        p=instanceMatrix*p;
      #endif
      vWP=(mundo*modelMatrix*p).xyz; }`);
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\n${foto ? '' : '#define LN ' + QL.lamps}\nuniform highp sampler2DArray tex, ga, gb; uniform mat4 mundo; uniform vec4 lamps[6]; varying vec3 vU, vOP, vON, vWP, vWN; varying mat3 vOM; ${foto ? REFLEXO.replace('uniform samplerCube cubo;', '').replace(/bool noComodo[^\n]*/, 'bool noComodo(vec3 p){ return false; }').replace(/vec3 comodo[^\n]*/, 'vec3 comodo(vec3 p,vec3 R,float r){ return vec3(0.); }') : REFLEXO + GI}`).replace('#include <color_fragment>', '#include <color_fragment>\n' + SUPF + frag)
    .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n if(foto){ vec3 q0=dFdx(-vViewPosition), q1=dFdy(-vViewPosition); vec2 s0=dFdx(vU.xy), s1=dFdy(vU.xy); vec3 a=cross(q1,normal), b=cross(normal,q0), T=a*s0.x+b*s1.x, B=a*s0.y+b*s1.y; float d=max(dot(T,T),dot(B,B)); vec2 n=fB.rg*2.-1.; normal=normalize(normal+(T*n.x-B*n.y)*(d==0.?0.:inversesqrt(d))); }\n if(tex3) normal=normalize(normal+vOM*oB*(sk==1?.05:sk==3?.4:sk==8?.7:sk==9?.16:sk==10?.22:sk==4?.42:.6));')
    .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=clamp(RGH,.06,1.);').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=sk==1?1.:0.;').replace('#include <lights_fragment_begin>', LUZ0).replace('#include <lights_fragment_end>', LUZC.replace('LUZ_GI', foto ? '' : COM_GI) + '\n#include <lights_fragment_end>');
}
export const solU = { c: { value: new THREE.Color(1, .85, .65) }, d: { value: new THREE.Vector3(.5, .6, .6).normalize() } };
// um material por tipo de desenho (peça solta, com ossos, em cópias, e os dois da primeira pessoa): assim nenhum troca de programa no meio do quadro
const novo = () => { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .6, metalness: 0 }); m.onBeforeCompile = (s, R) => pele(s, R); m.customProgramCacheKey = () => 'pele' + QL.lamps; return m; };
export const CHARMAT = novo(), CHAROSSO = novo(), CHARCOPIA = novo(), MAOMAT = novo(), MAOOSSO = novo(), SOMBRAOSSO = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), SOMBRACOPIA = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
// cavalo: mecha de crina recortada pela textura, com a borda suavizada pelas amostras da tela
const FIOS = `
  if(foto&&sk==8){ float c=fB.b, w=max(fwidth(c),.10); RGH=.42; oL=.35+c*.4; diffuseColor.a=clamp((c-.34)/w+.5,0.,1.); if(diffuseColor.a<.02) discard; } else diffuseColor.a=1.;`, CABELO = '#include <normal_fragment_begin>\n if(foto&&sk==8){ normal=normalize(vNormal/max(length(vNormal),1e-3)*.75+(viewMatrix*vec4(0.,1.,0.,0.)).xyz*.65); nonPerturbedNormal=normal; }';
// gente: cabelo e barba recortados como a crina; a barra do casaco e as pontas da faixa balançam com o vento
CHAROSSO.alphaToCoverage = true; CHAROSSO.customProgramCacheKey = () => 'gente' + QL.lamps;
CHAROSSO.onBeforeCompile = (s, R) => { pele(s, R, FIOS.replace('RGH=.42', 'RGH=.66')); pano(s); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', CABELO); };
const pano = s => { s.uniforms.tv = TEMPO; s.vertexShader = s.vertexShader.replace('#include <skinning_vertex>', `#include <skinning_vertex>
  { float fl=fract(aU.z)/.45; if(fl>.001){ float k=fl*fl, q=position.x*9.+position.z*7.; transformed+=normalize(vec3(transformed.x,0.,transformed.z)+1e-4)*k*.028*sin(tv*2.9+q-fl*4.)+vec3(.022*sin(tv*1.7+position.z*5.),0.,.030*sin(tv*2.3+position.x*4.))*k; } }`); if (!/uniform float tv/.test(s.vertexShader)) s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float tv;'); };
export const CAVALO = novo(), SOMBRACAVALO = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); CAVALO.side = THREE.DoubleSide; CAVALO.shadowSide = THREE.BackSide; CAVALO.alphaToCoverage = true; CAVALO.customProgramCacheKey = () => 'cavalo' + QL.lamps;
CAVALO.onBeforeCompile = (s, R) => { pele(s, R, FIOS); fios(s); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', CABELO); };
SOMBRACAVALO.onBeforeCompile = (s, R) => { s.uniforms.gb = R?.semTex ? PMF.b : PMG.b; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aU; varying vec3 vU;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvU=aU;'); fios(s); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform highp sampler2DArray gb; varying vec3 vU;').replace('#include <map_fragment>', '#include <map_fragment>\nif(fract(vU.z)>.002&&vU.z>1.&&texture(gb,vec3(vU.xy,floor(vU.z-.5))).b<.4) discard;'); };
export function lights(scene, size = 2048, range = 60) {
  const hemi = new THREE.HemisphereLight(0xd4def0, 0xc89a70, 1.75), sun = new THREE.DirectionalLight(0xffd9a4, 3.3), fill = new THREE.DirectionalLight(0x9db8e8, .35); fill.position.set(60, 40, -80); scene.add(hemi, sun, sun.target, fill); sun.castShadow = true; sun.shadow.mapSize.set(size, size); Object.assign(sun.shadow.camera, { left: -range, right: range, top: range, bottom: -range, near: 1, far: 420 }); sun.shadow.normalBias = range / size * 1.6; sun.shadow.bias = -.0003; sun.shadow.radius = 3; return { hemi, sun, fill };
}
export function setup(r) { r.debug.checkShaderErrors = /[?&]teste/.test(location.search); /* conferir cada programa faz o processador esperar a placa */ r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = .92; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; sombraPlaca(r); }
