// Faz a placa de vídeo receber tudo antes de precisar: desenha cada coisa uma vez num quadrinho escondido. Sem isso, a primeira vez que uma casa,
// um interior ou uma pessoa aparece trava o jogo enquanto os dados sobem para a placa.
import { THREE } from './geo.js';
export class Aquece {
  constructor(R, S, cam, pos) { Object.assign(this, { R, S, cam, pos }); this.v = new THREE.Vector4(); }
  // só: peças de cima da cena que entram no desenho (as luzes ficam sempre, senão os programas mudariam)
  desenha(so) {
    const { R, S, cam, pos } = this, am = pos.nivel ? pos.rt.samples : 0, sai = []; for (const c of S.children) if (c.visible && !c.isLight && !so.includes(c)) { c.visible = false; sai.push(c); }
    if (pos.nivel && (!this.rt || this.rt.samples !== am)) { this.rt?.dispose(); this.rt = new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType, samples: am }); }
    const al = R.getRenderTarget(), au = R.autoClear; R.autoClear = false; if (pos.nivel) R.setRenderTarget(this.rt); else { R.setRenderTarget(null); R.getViewport(this.v); R.setViewport(0, 0, 8, 8); }
    R.shadowMap.needsUpdate = (this.n = (this.n || 0) + 1) % 24 === 1; R.render(S, cam); R.shadowMap.needsUpdate = true; // a sombra usa os mesmos dados: basta passar por ela de vez em quando
    if (!pos.nivel) R.setViewport(this.v); R.setRenderTarget(al); R.autoClear = au; for (const c of sai) c.visible = true;
  }
  // o mundo inteiro, em lotes, na tela de carregar
  async mundo(g, aviso, lote = 2.5e5) {
    const T = [], L = [], ja = new Set(); g.traverse(o => { T.push([o, o.visible, o.frustumCulled]); const q = o.geometry; if (q && !(o.isInstancedMesh && !o.count)) { o.visible = false; const k = q.id + ':' + o.material.id; if (!ja.has(k) || o.isInstancedMesh) { ja.add(k); L.push(o); } } else o.visible = true; }); let i = 0;
    while (i < L.length) { const B = []; let n = 0; while (i < L.length && n < lote) { const o = L[i++]; n += (o.geometry.index || o.geometry.attributes.position).count / 3 * (o.count || 1); o.visible = true; o.frustumCulled = false; B.push(o); } this.desenha([g]); for (const o of B) o.visible = false; aviso?.(i / L.length); await new Promise(r => setTimeout(r)); }
    for (const [o, v, f] of T) { o.visible = v; o.frustumCulled = f; }
  }
  // peças soltas
  pecas(L) { const g = this.g ||= new THREE.Group(); g.add(...L); for (const o of L) o.frustumCulled = false; this.S.add(g); this.desenha([g]); this.S.remove(g); g.clear(); }
}
