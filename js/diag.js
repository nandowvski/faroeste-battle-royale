// F8: mostra quanto o processador e a placa de vídeo gastam em cada parte do quadro, para achar o que pesa em cada PC. Desligado não custa nada.
import { THREE } from './geo.js';
import { damp } from './util.js';
export class Diag {
  constructor(R, S) { this.R = R; this.S = S; this.on = false; this.q = []; this.m = {}; this.T = []; this.c = 0; this.l = 0; this.t = 0; this.pior = 0; this.trava = []; this.nt = 0; this.ma = 8; this.ng = 0; this.np = 0; }
  // guarda as travadas da partida mesmo com o painel fechado: quanto durou, onde o tempo foi e se algo novo subiu para a placa
  vigia(e, c, l, t) { const i = this.R.info, g = i.memory.geometries, p = i.programs?.length || 0, ng = g - this.ng, np = p - this.np; this.ng = g; this.np = p; if (t === null) { this.pula = 3; return; } if (this.pula > 0) { this.pula--; return; } if (!(t > 1)) { this.trava = []; this.nt = 0; return; } if (e > Math.max(12, this.ma * 3) && e < 2000) { this.nt++; this.trava.push({ t, e, c, l, ng, np }); this.trava.sort((a, b) => b.e - a.e).splice(5); } this.ma += (Math.min(e, 50) - this.ma) * .01; }
  liga() {
    this.on = !this.on; const gl = this.gl = this.R.getContext(); if (!this.el) {
      this.ext = gl.getExtension('EXT_disjoint_timer_query_webgl2'); const i = gl.getExtension('WEBGL_debug_renderer_info'); this.placa = String(i ? gl.getParameter(i.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)).replace(/^ANGLE \(([^,]*), (.*?)( Direct3D.*| \(0x.*|, .*)?\)$/, '$2');
      const e = this.el = document.createElement('pre'); e.style.cssText = 'position:fixed;left:50%;top:84px;transform:translateX(-50%);z-index:60;margin:0;padding:10px 16px;background:rgba(18,11,6,.84);color:#ffe2a0;font:600 14px/1.45 ui-monospace,Consolas,monospace;border:1px solid rgba(255,210,120,.35);border-radius:6px;pointer-events:none;white-space:pre'; document.body.append(e);
      // separa a sombra do resto: este desenho vazio é o primeiro da cena, logo depois do mapa de sombra
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3)); this.marco = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); this.marco.renderOrder = -99; this.marco.frustumCulled = false; this.marco.onBeforeRender = () => this.parte('cena'); this.S.add(this.marco);
    } this.marco.visible = this.on; this.el.hidden = !this.on; this.T = []; this.m = {}; this.pior = 0; if (!this.on) this.fim();
  }
  parte(n) { if (!this.on || !this.ext) return; this.fim(); const q = this.gl.createQuery(); this.gl.beginQuery(this.ext.TIME_ELAPSED_EXT, q); this.q.push([n, q]); this.aberta = true; }
  fim() { if (this.aberta) { this.gl.endQuery(this.ext.TIME_ELAPSED_EXT); this.aberta = false; } }
  // e: tempo entre quadros; c: tempo do processador; l: parte dele gasta com as regras do jogo
  quadro(e, c, l, folga, tp) {
    this.vigia(e, c, l, tp); if (!this.on) return; const gl = this.gl, k = Math.min(.1, e / 1000); this.T.push(e); if (this.T.length > 1200) this.T.shift(); this.c = damp(this.c, c, 3, k); this.l = damp(this.l, l, 3, k);
    while (this.q.length && gl.getQueryParameter(this.q[0][1], gl.QUERY_RESULT_AVAILABLE)) { const [n, q] = this.q.shift(), v = gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6; gl.deleteQuery(q); if (!gl.getParameter(this.ext.GPU_DISJOINT_EXT)) this.m[n] = damp(this.m[n] ?? v, v, 3, k); }
    if ((this.t += k) < .4) return; this.t = 0; const o = [...this.T].sort((a, b) => a - b), md = o.reduce((a, b) => a + b, 0) / o.length, i = this.R.info.render, b = this.R.getDrawingBufferSize(new THREE.Vector2()), f = v => (v ?? 0).toFixed(2).padStart(5), g = Object.values(this.m).reduce((a, b) => a + b, 0);
    this.el.textContent = `${this.placa}  ${b.x}x${b.y}\nFPS médio ${(1000 / md).toFixed(0)}   piores 1% ${(1000 / o[o.length * .99 | 0]).toFixed(0)}   pior ${(1000 / o[o.length - 1]).toFixed(0)}\nProcessador ${f(this.c)} ms  (jogo ${f(this.l)}, desenho ${f(this.c - this.l)})  folga ${folga.toFixed(1)}\nPlaca de vídeo ${this.ext ? f(g) + ' ms' : 'não informa'}\n${Object.entries(this.m).map(([n, v]) => `  ${n.padEnd(11)}${f(v)}`).join('\n')}\n${i.calls} desenhos, ${(i.triangles / 1000).toFixed(0)} mil triângulos\nTravadas na partida: ${this.nt}${this.trava.map(v => `\n  ${(v.t / 60 | 0)}:${String(v.t % 60 | 0).padStart(2, '0')}  ${v.e.toFixed(0)} ms  (jogo ${v.l.toFixed(0)}, desenho ${(v.c - v.l).toFixed(0)}, placa e navegador ${Math.max(0, v.e - v.c).toFixed(0)})${v.ng > 0 ? '  ' + v.ng + ' peças novas' : ''}${v.np > 0 ? '  ' + v.np + ' programas novos' : ''}`).join('')}`;
  }
}
