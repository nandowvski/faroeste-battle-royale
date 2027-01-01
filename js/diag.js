// F8: mostra quanto o processador e a placa de vídeo gastam em cada parte do quadro, para achar o que pesa em cada PC. Desligado não custa nada.
import { THREE } from './geo.js';
import { damp } from './util.js';
const NOME = { fogo: 'tiro', din: 'dinamite', dano: 'dano', cai: 'caiu', morre: 'morte', abate: 'abate', nasce: 'item no chão', monta: 'montou', desce: 'desmontou', cavdano: 'cavalo ferido', cavmorre: 'cavalo morto', look: 'trocou roupa', some: 'item pego', ave: 'pássaro', time: 'equipe saiu', assume: 'assumiu bot' };
export class Diag {
  constructor(R, S) { this.R = R; this.S = S; this.on = false; this.nq = 0; this.q = []; this.gl = R.getContext(); this.ext = this.gl.getExtension('EXT_disjoint_timer_query_webgl2'); this.m = {}; this.T = []; this.c = 0; this.l = 0; this.t = 0; this.pior = 0; this.ma = 8; this.ng = this.np = this.gp = 0; this.ev = []; this.zera(); this.maior = ''; this.maiorD = 0; this.nome(); try { new PerformanceObserver(l => { for (const e of l.getEntries()) { const s = [...e.scripts || []].sort((a, b) => b.duration - a.duration)[0]; this.lo.push({ t: e.startTime, d: e.duration, s: `${Math.round(e.duration)} ms${e.styleAndLayoutStart ? ', tela ' + Math.round(e.startTime + e.duration - e.styleAndLayoutStart) : ''}${s ? ', ' + (s.sourceFunctionName || s.invoker || '').slice(0, 30) + ' ' + Math.round(s.duration) : ''}` }); if (this.lo.length > 60) this.lo.shift(); } }).observe({ type: 'long-animation-frame' }); } catch { } }
  nome() { const gl = this.R.getContext(), i = gl.getExtension('WEBGL_debug_renderer_info'); this.placa = String(i ? gl.getParameter(i.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)).replace(/^ANGLE \(([^,]*), (.*?)( Direct3D.*| \(0x.*|, .*)?\)$/, '$2'); }
  // guarda as travadas da partida mesmo com o painel fechado: quanto durou, onde o tempo foi, o que acontecia no jogo e se algo novo subiu para a placa
  vigia(e, c, l, t) {
    const i = this.R.info, g = i.memory.geometries, p = i.programs?.length || 0, ng = g - this.ng, np = p - this.np, a = this.ant || { c: 0, l: 0 }, gp = this.gp; this.ng = g; this.np = p; this.gp = 0; this.ant = { c, l, n: this.maior, d: this.maiorD }; if (t === null) { this.pula = 3; return; } if (this.pula > 0) { this.pula--; return; } // o intervalo "e" começou no quadro anterior, então é o tempo dele que conta
    if (!(t > 1)) { if (this.seg) this.zera(); return; } this.seg = t; this.qd++; this.H[e < 8 ? 0 : e < 16 ? 1 : e < 33 ? 2 : e < 66 ? 3 : 4]++; this.F[e < 2.5 ? 0 : e < 3.4 ? 1 : e < 4.2 ? 2 : e < 5.1 ? 3 : e < 6.7 ? 4 : e < 8 ? 5 : e < 12 ? 6 : 7]++;
    if (e > Math.max(12, this.ma * 3) && e < 3000) { const h = performance.now(); this.nt++; this.trava.push({ h, t, e, c: a.c, l: a.l, ng, np, gp, o: a.c > e * .5 ? a.n : '', ev: [...new Set(this.ev.filter(v => v[0] > h - e - 60).map(v => v[1]))].slice(-6) }); this.trava.sort((a, b) => b.e - a.e).splice(12); } this.ma += (Math.min(e, 50) - this.ma) * .01;
  }
  zera() { this.seg = this.nt = this.qd = 0; this.trava = []; this.H = [0, 0, 0, 0, 0]; this.F = [0, 0, 0, 0, 0, 0, 0, 0]; this.pl = {}; this.npl = 0; this.lo = []; }
  nota(k) { this.ev.push([performance.now(), NOME[k] || k]); if (this.ev.length > 40) this.ev.shift(); }
  // o que o navegador contou sobre a tarefa longa que bateu com esta travada
  longa(v) { const q = this.lo.find(o => o.t < v.h && o.t + o.d > v.h - v.e); return q ? q.s : ''; }
  resumo() { return { seg: this.seg | 0, qd: this.qd, n: this.nt, h: this.H, f: this.F, pl: this.npl ? Object.fromEntries(Object.entries(this.pl).map(([k, v]) => [k, +(v / this.npl).toFixed(2)])) : undefined, med: +this.ma.toFixed(2), lista: this.trava.map(v => ({ t: +v.t.toFixed(1), e: Math.round(v.e), jogo: Math.round(v.l), des: Math.round(v.c - v.l), placa: Math.round(v.gp), o: v.o || undefined, pecas: v.ng || undefined, prog: v.np || undefined, ev: v.ev.length ? v.ev : undefined, nav: this.longa(v) || undefined })) }; }
  liga() {
    this.on = !this.on; if (!this.el) {
      const e = this.el = document.createElement('pre'); e.style.cssText = 'position:fixed;left:50%;top:84px;transform:translateX(-50%);z-index:60;margin:0;padding:10px 16px;background:rgba(18,11,6,.84);color:#ffe2a0;font:600 14px/1.45 ui-monospace,Consolas,monospace;border:1px solid rgba(255,210,120,.35);border-radius:6px;pointer-events:none;white-space:pre'; document.body.append(e);
      // separa a sombra do resto: este desenho vazio é o primeiro da cena, logo depois do mapa de sombra
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3)); this.marco = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false })); this.marco.renderOrder = -99; this.marco.frustumCulled = false; this.marco.onBeforeRender = () => this.parte('cena'); this.S.add(this.marco);
    } this.marco.visible = this.on; this.el.hidden = !this.on; this.T = []; this.m = {}; this.pior = 0; if (!this.on) this.fecha();
  }
  // cada parte do quadro: a mais demorada fica anotada sempre; o tempo da placa só é medido com o painel aberto
  comeco() { this.am = !this.on && this.seg > 2 && ++this.nq % 400 === 0; this.maior = ''; this.maiorD = 0; this.pn = 'jogo'; this.ph = performance.now(); }
  troca(n) { const h = performance.now(), d = h - this.ph; if (this.pn && d > this.maiorD) { this.maiorD = d; this.maior = this.pn; } this.pn = n; this.ph = h; }
  parte(n) { this.troca(n); if (!this.on && !this.am || !this.ext) return; this.fecha(); const q = this.gl.createQuery(); this.gl.beginQuery(this.ext.TIME_ELAPSED_EXT, q); this.q.push([n, q]); this.aberta = true; }
  // um quadro a cada 400 diz quanto a placa gasta em cada parte; só lê o resultado quando já está pronto
  colhe() { const gl = this.gl, Q = this.q; if (!gl.getQueryParameter(Q[Q.length - 1][1], gl.QUERY_RESULT_AVAILABLE)) return; const ok = !gl.getParameter(this.ext.GPU_DISJOINT_EXT); for (const [n, q] of Q.splice(0)) { const v = gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6; gl.deleteQuery(q); if (ok) this.pl[n] = (this.pl[n] || 0) + v; } if (ok) this.npl++; }
  fecha() { if (this.aberta) { this.gl.endQuery(this.ext.TIME_ELAPSED_EXT); this.aberta = false; } }
  fim() { this.troca(''); this.fecha(); }
  // e: tempo entre quadros; c: tempo do processador; l: parte dele gasta com as regras do jogo
  quadro(e, c, l, folga, tp) {
    this.vigia(e, c, l, tp); if (!this.on) { if (this.q.length) this.colhe(); return; } const gl = this.gl, k = Math.min(.1, e / 1000); this.T.push(e); if (this.T.length > 1200) this.T.shift(); this.c = damp(this.c, c, 3, k); this.l = damp(this.l, l, 3, k);
    while (this.q.length && gl.getQueryParameter(this.q[0][1], gl.QUERY_RESULT_AVAILABLE)) { const [n, q] = this.q.shift(), v = gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6; gl.deleteQuery(q); if (!gl.getParameter(this.ext.GPU_DISJOINT_EXT)) this.m[n] = damp(this.m[n] ?? v, v, 3, k); }
    if ((this.t += k) < .4) return; this.t = 0; const o = [...this.T].sort((a, b) => a - b), md = o.reduce((a, b) => a + b, 0) / o.length, i = this.R.info.render, b = this.R.getDrawingBufferSize(new THREE.Vector2()), f = v => (v ?? 0).toFixed(2).padStart(5), g = Object.values(this.m).reduce((a, b) => a + b, 0);
    this.el.textContent = `${this.placa}  ${b.x}x${b.y}\nFPS médio ${(1000 / md).toFixed(0)}   piores 1% ${(1000 / o[o.length * .99 | 0]).toFixed(0)}   pior ${(1000 / o[o.length - 1]).toFixed(0)}\nProcessador ${f(this.c)} ms  (jogo ${f(this.l)}, desenho ${f(this.c - this.l)})  folga ${folga.toFixed(1)}\nPlaca de vídeo ${this.ext ? f(g) + ' ms' : 'não informa'}\n${Object.entries(this.m).map(([n, v]) => `  ${n.padEnd(11)}${f(v)}`).join('\n')}\n${i.calls} desenhos, ${(i.triangles / 1000).toFixed(0)} mil triângulos\nTravadas na partida: ${this.nt}${this.trava.slice(0, 5).map(v => `\n  ${(v.t / 60 | 0)}:${String(v.t % 60 | 0).padStart(2, '0')}  ${v.e.toFixed(0)} ms  (jogo ${v.l.toFixed(0)}, desenho ${(v.c - v.l).toFixed(0)}, placa ${v.gp.toFixed(0)})${v.ev.length ? '  ' + v.ev.join(', ') : ''}${v.ng > 0 ? '  ' + v.ng + ' peças novas' : ''}${v.np > 0 ? '  ' + v.np + ' programas novos' : ''}`).join('')}`;
  }
}
