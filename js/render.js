// Luz e materiais: sombra suave, contraluz quente, tom de fim de tarde.
import { THREE, MAT } from './geo.js';
export const rimU = { value: new THREE.Color(0xffc890) }, sunU = { value: new THREE.Vector3(0, 1, 0) };
export function rim(m, k = .35) { m.onBeforeCompile = s => { s.uniforms.rimC = rimU; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 rimC;').replace('#include <opaque_fragment>', `{ vec3 vN=normalize(vNormal); float f=1.-clamp(dot(vN,normalize(vViewPosition)),0.,1.); f=f*f*f; outgoingLight+=rimC*f*${k.toFixed(2)}*(.35+.65*clamp(vN.y*.5+.5,0.,1.))*diffuseColor.rgb*2.2; }\n#include <opaque_fragment>`); }; return m; }
export const CHARMAT = rim(new THREE.MeshLambertMaterial({ vertexColors: true }), .5);
export function lights(scene, size = 2048, range = 60) {
  const hemi = new THREE.HemisphereLight(0xd4def0, 0xc89a70, 1.75), sun = new THREE.DirectionalLight(0xffd9a4, 3.3), fill = new THREE.DirectionalLight(0x9db8e8, .35); fill.position.set(60, 40, -80); scene.add(hemi, sun, sun.target, fill); sun.castShadow = true; sun.shadow.mapSize.set(size, size); Object.assign(sun.shadow.camera, { left: -range, right: range, top: range, bottom: -range, near: 1, far: 420 }); sun.shadow.normalBias = range / size * 1.6; sun.shadow.bias = -.0003; sun.shadow.radius = 3; return { hemi, sun, fill };
}
export function setup(r) { r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = .92; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; }
