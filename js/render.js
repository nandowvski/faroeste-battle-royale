// Luz e materiais: sombra suave, contraluz quente, tom de fim de tarde.
import { THREE, MAT, TEX } from './geo.js';
// parede virada para o outro lado já não recebe sol: nem procura a sombra ali (são umas 25 leituras de textura por ponto)
{ const k = 'lights_fragment_begin', c = THREE.ShaderChunk; c[k] = c[k].replace(/\( directLight\.visible && receiveShadow \) \? getShadow\( directionalShadowMap/, '( directLight.visible && receiveShadow && dot( geometryNormal, directLight.direction ) > 0. ) ? getShadow( directionalShadowMap'); }
export const rimU = { value: new THREE.Color(0xffc890) }, sunU = { value: new THREE.Vector3(0, 1, 0) };
export function rim(m, k = .35) { m.onBeforeCompile = s => { s.uniforms.rimC = rimU; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 rimC;').replace('#include <opaque_fragment>', `{ vec3 vN=normalize(vNormal); float f=1.-clamp(dot(vN,normalize(vViewPosition)),0.,1.); f=f*f*f; outgoingLight+=rimC*f*${k.toFixed(2)}*(.35+.65*clamp(vN.y*.5+.5,0.,1.))*diffuseColor.rgb*2.2; }\n#include <opaque_fragment>`); }; return m; }
// superfície por vértice, no alfa da cor: 1 metal, 3 madeira, 4 couro, 5 pano, 6 pele, 8 cabelo e crina, 9 pelo de cavalo, 10 feltro, 11 pena, 0 e 7 liso. A textura fica presa à peça (espaço do modelo) e o metal reflete céu, chão e sol da cena.
const neutra = { value: null }, SUPF = `
  int sk=0;
  #ifdef USE_COLOR_ALPHA
  sk=int((1.-vColor.a)*12.75+.5);
  #endif
  vec3 oN=normalize(vON), oB=vec3(0.); float oL=.5; bool fio=sk==8||sk==9||sk==11, tex3=sk>0&&sk!=6&&sk!=7;
  if(tex3){ vec3 w=pow(abs(oN),vec3(4.)); w/=w.x+w.y+w.z; float cam=sk==1?10.:sk==3||fio?4.:sk==4?8.:9.; vec2 e=sk==1?vec2(3.2):sk==3?vec2(1.35,6.5):sk==4?vec2(5.2):sk==8?vec2(1.7,13.):sk==9?vec2(5.,17.):sk==11?vec2(3.,16.):sk==10?vec2(9.):vec2(5.5);
    vec3 a=texture(tex,vec3((fio?vOP.yz:vOP.zy)*e,cam)).rgb, b=texture(tex,vec3(vOP.zx*e+.37,cam)).rgb, c=texture(tex,vec3((sk==3||fio?vOP.yx:vOP.xy)*e+.71,cam)).rgb; oL=a.b*w.x+b.b*w.y+c.b*w.z; vec2 p=a.rg*2.-1., q=b.rg*2.-1., r=c.rg*2.-1.;
    oB=(fio?vec3(0.,p.x,-p.y):vec3(0.,-p.y,p.x))*w.x+vec3(-q.y,0.,q.x)*w.y+(sk==3||fio?vec3(-r.y,r.x,0.):vec3(r.x,-r.y,0.))*w.z; float v=(oL-.5)*(sk==3?1.1:sk==1?.55:sk==4?1.05:sk==8?1.5:sk==9?.34:sk==10?.42:.9); diffuseColor.rgb*=exp2(v*2.1); }`;
function superficie(m) {
  const base = m.onBeforeCompile; m.onBeforeCompile = (s, R) => {
    base(s, R); if (!neutra.value) { const t = neutra.value = new THREE.DataArrayTexture(new Uint8Array(48).fill(128), 1, 1, 12); t.needsUpdate = true; } s.uniforms.tex = R?.semTex ? neutra : TEX;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOP, vON; varying mat3 vOM;').replace('#include <begin_vertex>', `#include <begin_vertex>
      vOP=position; vON=normal; { mat3 o=mat3(1.);
      #ifdef USE_SKINNING
        o=mat3(skinMatrix);
      #endif
      #ifdef USE_INSTANCING
        o=mat3(instanceMatrix)*o;
      #endif
      vOM=normalMatrix*o; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform highp sampler2DArray tex; varying vec3 vOP, vON; varying mat3 vOM;').replace('#include <color_fragment>', '#include <color_fragment>\n' + SUPF)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n if(tex3) normal=normalize(normal+vOM*oB*(sk==1?.09:sk==3?.55:sk==8?.7:sk==9?.16:sk==10?.22:sk==4?.42:.6));')
      .replace('vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;', `vec3 outgoingLight = reflectedLight.directDiffuse + reflectedLight.indirectDiffuse + totalEmissiveRadiance;
      #if NUM_HEMI_LIGHTS > 0 && NUM_DIR_LIGHTS > 0
      if(sk>0&&sk!=7){ vec3 V=normalize(vViewPosition), Rf=reflect(-V,normal), H=normalize(V+directionalLights[0].direction); float h=dot(Rf,hemisphereLights[0].direction), fr=pow(1.-min(abs(dot(normal,V)),1.),4.), nh=max(dot(normal,H),0.); vec3 sol=directionalLights[0].color, ceu=hemisphereLights[0].skyColor, ch=hemisphereLights[0].groundColor;
        if(sk==1){ vec3 env=mix(ch*.05,ceu*.36,smoothstep(-.12,.35,h))+(ceu*.18+sol*.10)*exp(-h*h*22.); vec3 tinta=mix(diffuseColor.rgb/(.62+.55*max(diffuseColor.r,max(diffuseColor.g,diffuseColor.b)))+.03,vec3(.9),fr*.6); outgoingLight=outgoingLight*.22+tinta*(env*(.95-.5*oL)*.8+sol*(pow(nh,70.)*.75+pow(nh,14.)*.09)); }
        else { vec3 Lz=directionalLights[0].direction; float br=sk==3?.16:sk==4?.075:sk==6?.05:.0, ndl=dot(normal,Lz), borda=1.-min(abs(dot(normal,V)),1.);
          outgoingLight+=sol*(pow(nh,sk==3?42.:sk==4?12.:16.)*br*(sk==4?.55+oL*.6:.4+oL))+ceu*fr*br*.8*diffuseColor.rgb;
          if(sk==6){ float b0=smoothstep(-.45,.1,ndl)*(1.-smoothstep(.1,.6,ndl)); outgoingLight+=diffuseColor.rgb*sol*vec3(.085,.026,.014)*b0+ceu*diffuseColor.rgb*vec3(.10,.07,.06)*borda*borda; }
          else if(sk==5||sk==10) outgoingLight+=diffuseColor.rgb*(ceu*.10+sol*.035)*borda*borda*borda*(sk==10?1.6:1.);
          else if(fio){ vec3 T=normalize(vOM*vec3(0.,1.,.25)); T=normalize(T-normal*dot(T,normal)); float t1=dot(T,H), an=sqrt(max(0.,1.-t1*t1)); outgoingLight+=(sol*(.25+.75*smoothstep(-.1,.4,ndl)))*(pow(an,sk==9?26.:60.)*(sk==8?.10:.055)*(.25+1.3*oL))*(diffuseColor.rgb*2.+.12)*smoothstep(-.1,.3,ndl)+ceu*diffuseColor.rgb*borda*borda*borda*.16; } } }
      #endif`);
  }; m.customProgramCacheKey = () => 'superficie'; return m;
}
// um material por tipo de desenho (peça solta, com ossos, em cópias, e os dois da primeira pessoa): assim nenhum troca de programa no meio do quadro
const novo = () => superficie(rim(new THREE.MeshLambertMaterial({ vertexColors: true }), .5));
export const CHARMAT = novo(), CHAROSSO = novo(), CHARCOPIA = novo(), MAOMAT = novo(), MAOOSSO = novo(), SOMBRAOSSO = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), SOMBRACOPIA = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
export function lights(scene, size = 2048, range = 60) {
  const hemi = new THREE.HemisphereLight(0xd4def0, 0xc89a70, 1.75), sun = new THREE.DirectionalLight(0xffd9a4, 3.3), fill = new THREE.DirectionalLight(0x9db8e8, .35); fill.position.set(60, 40, -80); scene.add(hemi, sun, sun.target, fill); sun.castShadow = true; sun.shadow.mapSize.set(size, size); Object.assign(sun.shadow.camera, { left: -range, right: range, top: range, bottom: -range, near: 1, far: 420 }); sun.shadow.normalBias = range / size * 1.6; sun.shadow.bias = -.0003; sun.shadow.radius = 3; return { hemi, sun, fill };
}
export function setup(r) { r.debug.checkShaderErrors = /[?&]teste/.test(location.search); /* conferir cada programa faz o processador esperar a placa */ r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = .92; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; }
