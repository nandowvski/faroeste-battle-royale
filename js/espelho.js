// Reflexo do cômodo: ao entrar numa construção, a cena é fotografada uma vez em seis direções e vira o reflexo do chão, do verniz, do vidro e dos espelhos.
import { THREE, CUBO } from './geo.js';
export class Espelho {
  constructor(R, S, W, gi, lado = 256) { Object.assign(this, { R, S, W, gi, b: null, y: 0, f: -1, espera: 0 }); this.rt = [0, 1].map(() => new THREE.WebGLCubeRenderTarget(lado, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter })); this.i = 0; this.cc = new THREE.CubeCamera(.08, 900, this.rt[0]); this.cc.coordinateSystem = R.coordinateSystem; this.cc.updateCoordinateSystem(); }
  // chamado a cada quadro; g = ponto da grade de luz onde a câmera está
  update(p, g, dt, pronto = true) {
    const b = g?.build || null; if (!b) { CUBO.cuA.value.w = 0; this.b = null; this.f = -1; return; } if (!pronto) return;
    const novo = b !== this.b || p.y > this.t + .3 || p.y < this.y0 - .5; if (novo && this.f < 0) { if ((this.espera += dt) < .12) return; this.espera = 0; this.comeca(b, p); } if (this.f >= 0 && (this.pausa = (this.pausa || 0) - dt) <= 0) { this.pausa = .02; this.face(); }
  }
  // as seis fotos de uma vez, na tela de carregar
  ensaio() { this.cc.updateMatrixWorld(true); this.P = new THREE.Vector3(); this.lo = [0, 0, 0]; this.hi = [1, 1, 1]; for (this.f = 0; this.f >= 0;) this.face(); CUBO.cuA.value.w = 0; this.b = null; }
  comeca(b, p) {
    const o = b.k & 1, a = (o ? b.d : b.w) / 2 - .14, c = (o ? b.w : b.d) / 2 - .14, W = this.W, alto = Math.min(9, W.ray(p.x, p.y, p.z, 0, 1, 0, 12, false)), baixo = Math.min(3, W.ray(p.x, p.y, p.z, 0, -1, 0, 6, false)); this.y0 = p.y - baixo; this.t = p.y + alto;
    const e = [[b.x, b.z], [p.x, p.z]].find(([x, z]) => { let ok = true; W.near(x, z, 2, q => { if (!q.cyl && x > q.x0 - .3 && x < q.x1 + .3 && z > q.z0 - .3 && z < q.z1 + .3 && this.y0 + 1.6 > q.y0 && this.y0 + 1.6 < q.y1) ok = false; }); return ok; }) || [p.x, p.z];
    this.b = b; this.P = new THREE.Vector3(e[0], this.y0 + 1.65, e[1]); this.lo = [b.x - a, this.y0, b.z - c]; this.hi = [b.x + a, this.t, b.z + c]; this.cc.position.copy(this.P); this.cc.updateMatrixWorld(true); this.f = 0; this.i ^= 1;
  }
  face() {
    const { R, S } = this, T = this.rt[this.i], w = CUBO.cuA.value.w; CUBO.cuA.value.w = 0; const s = R.shadowMap.needsUpdate, t = R.getRenderTarget(); R.shadowMap.needsUpdate = false; T.texture.generateMipmaps = this.f === 5; R.setRenderTarget(T, this.f); R.clear(); R.render(S, this.cc.children[this.f]); R.setRenderTarget(t); R.shadowMap.needsUpdate = s; CUBO.cuA.value.w = w;
    if (++this.f > 5) { this.f = -1; CUBO.cubo.value = T.texture; CUBO.cuA.value.set(...this.lo, 1); CUBO.cuB.value.set(...this.hi); CUBO.cuP.value.copy(this.P); }
  }
}
