// Mapa de papel: base em estilo pergaminho (desenhada uma vez) e camada viva com zona, aliados e cavalos.
import { THREE } from './geo.js';
import { TOWNS, RANCHES, SIZE, HALF } from './world.js';
import { rng, clamp, lerp } from './util.js';
const TIPO = { igreja: 'Igreja', saloon: 'Saloon', estande: 'Estande de Tiro', igrejona: 'Igreja Abandonada', usina: 'Usina de Luz', poco: '' };
// símbolos cheios, em 24 x 24 (regra par-ímpar)
const SIMB = {
  cidade: 'M1 21v-8l4-4 3 3v9zM3.500 14v3h2v-3zM8.800 21V8.500L13.300 4l4.500 4.500V21h-3v-5h-3v5zM12 9.500v3h2.600v-3zM18.800 21v-9.500L20 10.300l3 3V21z',
  igreja: 'M11 1h2v2h2v2h-2v2.300l4 4V14l4 2.600V22h-7v-3.500a2 2 0 00-4 0V22H3v-5.400L7 14v-2.700l4-4V5H9V3h2zM12 10.500a1.500 1.500 0 100 3 1.500 1.500 0 000-3z',
  saloon: 'M4 2h16v5h3v2.500h-2V22h-4.500v-7h-4v7h-1v-7h-4v7H3V9.500H1V7h3zM6.500 3.800v2h11v-2zM5.500 11v2.500h3V11zM15.500 11v2.500h3V11z',
  estande: 'M12 1a11 11 0 100 22 11 11 0 000-22zM12 4a8 8 0 110 16 8 8 0 010-16zM12 7a5 5 0 100 10 5 5 0 000-10zM12 10a2 2 0 110 4 2 2 0 010-4z',
  igrejona: 'M6.200 1h1.600v1.700H9.500v1.500H7.800v1.300l2.700 3v3.300L15.500 8l6.500 4.500V22h-4.500v-3.500a1.800 1.800 0 00-3.600 0V22H2.500V8.500l3.700-3V4.200H4.500V2.700h1.700zM6.500 10a1.100 1.100 0 00-1.100 1.100V13.500h2.200v-2.400A1.100 1.100 0 006.500 10zM15.600 11.300a1.500 1.500 0 100 3 1.500 1.500 0 000-3z',
  usina: 'M14.500 1L4 13.500h6L7.500 23 20 9.500h-6.700L17 1z',
  poco: 'M12 2l10 6v2.500h-3V14h2v3h-1l-1 5H5l-1-5H3v-3h2v-3.500H2V8zM7.500 10.500V14h3.300v-3.500zM13.200 10.500V14h3.300v-3.500z',
  rio: 'M1 6c3-3 6 2 10 0s7 1 12-2v4c-5 3-8 0-12 2s-7-3-10 0zM1 14c3-3 6 2 10 0s7 1 12-2v4c-5 3-8 0-12 2s-7-3-10 0z',
  estrada: 'M9 2h2L6 22H1zM13 2h2l8 20h-5zM11.300 3h1.400v4h-1.400zM11 10h2v5h-2zM10.700 18h2.600v4h-2.600z',
  mato: 'M12 1l5 7h-3l5 6h-3.500l4.500 5h-6.500v4h-3v-4H4l4.500-5H5l5-6H7z',
  montanha: 'M1 21L9 5l3.500 6L16 7l7 14zM9 9.500L6.500 15l2-1 1.500 1.500 1-1.500z',
  cavalo: 'M7.500 22c-.5-5 3.500-7 4-10.500-1.500 1-3 1.800-4.700 2.200L5 15.500 2.700 14l.8-3L8 6.500 8.300 2l2.700 2.500C17 5 21 10 21 16c0 2.200-.3 4.200-.8 6zM9.800 7.600a.9.9 0 100 1.800.9.9 0 000-1.800z',
  caveira: 'M12 2C6.500 2 3.500 5.500 3.500 10c0 3 1.500 4.500 3 5.500V20h3v-2h1.500v2h2v-2h1.500v2h3v-4.500c1.500-1 3-2.500 3-5.500 0-4.500-3-8-8.500-8zM8.300 9a2 2 0 110 4 2 2 0 010-4zM15.700 9a2 2 0 110 4 2 2 0 010-4z',
  carroca: 'M3 4.500C7 2.500 17 2.500 21 4.500V14h-1.300a4 4 0 00-6.900 0h-1.600a4 4 0 00-6.900 0H3zM7.700 14a3 3 0 110 6 3 3 0 010-6zM16.300 14a3 3 0 110 6 3 3 0 010-6zM7.700 16a1 1 0 100 2 1 1 0 000-2zM16.300 16a1 1 0 100 2 1 1 0 000-2zM6 7v3.500h12V7z',
  coelho: 'M8.200 1.500c1.700 0 2.600 3.300 2.800 6.300.6-.1 1.400-.1 2 0 .2-3 1.100-6.300 2.800-6.300 2 0 1.600 4.700.3 7.700 1.700 1.200 2.700 3 2.700 5.100 0 4-3 7.200-6.800 7.200s-6.800-3.200-6.800-7.200c0-2.100 1-3.900 2.700-5.100-1.300-3-1.700-7.700.3-7.700zM9.300 12.600a1.100 1.100 0 100 2.200 1.100 1.100 0 000-2.200zM14.700 12.600a1.100 1.100 0 100 2.200 1.100 1.100 0 000-2.200zM12 16.200l-1.400 1.100 1.400 1.300 1.400-1.300z',
  gelo: 'M11 1h2v3.300l2.300-1.500 1 1.700L13 6.700v3.600l3.100-1.800.2-3.900 2 .1-.2 2.700 2.900-1.600 1 1.700-2.900 1.700 2.400 1.300-1 1.700-3.400-2L14 12l3.100 1.900 3.400-2 1 1.700-2.400 1.300 2.900 1.700-1 1.700-2.900-1.600.2 2.700-2 .1-.2-3.900L13 13.700v3.600l3.300 2.200-1 1.700L13 19.700V23h-2v-3.300l-2.300 1.500-1-1.700 3.300-2.200v-3.600l-3.100 1.800-.2 3.900-2-.1.2-2.700L3 18.300l-1-1.700 2.900-1.700-2.400-1.300 1-1.700 3.400 2L10 12l-3.100-1.900-3.400 2-1-1.700 2.400-1.300L2 7.400l1-1.700 2.900 1.600-.2-2.700 2-.1.2 3.900 3.100 1.900V6.700L7.700 4.500l1-1.700L11 4.300z',
  estrela: 'M12 1.500l3 7 7.500.6-5.700 5 1.700 7.400L12 17.600l-6.500 3.900 1.700-7.400-5.700-5 7.500-.6z',
}, CAM = {};
export const medalha = n => `<svg viewBox="0 0 24 24"><path fill-rule="evenodd" fill="currentColor" d="${SIMB[n]}"/></svg>`;
function selo(x, X, Y, r, n, fundo = '#2a1c12', aro = '#e0ab5e', cor = '#ffe9c2') { // medalhão com o símbolo do lugar
  x.save(); x.translate(X, Y); x.shadowColor = 'rgba(20,8,0,.6)'; x.shadowBlur = r * .5; x.shadowOffsetY = r * .16; x.fillStyle = aro; x.beginPath(); x.arc(0, 0, r, 0, 7); x.fill(); x.shadowColor = 'transparent'; const g = x.createRadialGradient(-r * .3, -r * .4, r * .1, 0, 0, r); g.addColorStop(0, 'rgba(255,220,170,.35)'); g.addColorStop(1, 'rgba(0,0,0,.25)'); x.fillStyle = fundo; x.beginPath(); x.arc(0, 0, r * .86, 0, 7); x.fill(); x.fillStyle = g; x.fill();
  const k = r * 1.14 / 24; x.scale(k, k); x.translate(-12, -12); x.fillStyle = cor; x.fill(CAM[n] ||= new Path2D(SIMB[n]), 'evenodd'); x.restore();
}
function placa(x, X, Y, t, f) { // nome claro em plaquinha escura com fio dourado
  x.font = `700 ${f}px BSC, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; const w = x.measureText(t).width + f * 1.3, h = f * 1.65; x.save(); x.shadowColor = 'rgba(10,4,0,.6)'; x.shadowBlur = f * .6; x.shadowOffsetY = f * .2; x.fillStyle = 'rgba(28,19,13,.94)'; x.beginPath(); x.roundRect(X - w / 2, Y - h / 2, w, h, f * .32); x.fill(); x.restore(); x.strokeStyle = 'rgba(224,171,94,.75)'; x.lineWidth = Math.max(1, f * .07); x.stroke(); x.fillStyle = '#f6e2bb'; x.fillText(t, X, Y + f * .06);
}
export const PW = 1240, PH = 1000, MX = 130, MY = 40, MS = 920; // folha e quadro do mapa
const E = 1.6, FW = .74, FH = FW * PH / PW, AW = 2048, AH = 1024, canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const textura = (c, mip = true) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.NoColorSpace; t.anisotropy = 4; t.generateMipmaps = mip; t.premultiplyAlpha = true; if (!mip) t.minFilter = THREE.LinearFilter; return t; };
const dobra = u => .09 * Math.abs(u - .5) + .012 * Math.sin(u * 9);
// O mapa inteiro é montado pela placa de vídeo: a foto e o papel sobem uma vez só, a zona é calculada no próprio desenho e cada símbolo é um adesivo. Nada é redesenhado ao mexer o mouse.
const FIM = 'gl_FragColor=vec4(pow(max(c.rgb,0.),vec3(2.2))*vec3(.923,.871,.791),c.a);\n#include <colorspace_fragment>\n';
class Adesivos {
  constructor(tex, max) {
    this.max = max; this.n = 0; this.P = new Float32Array(max * 30); this.U = new Float32Array(max * 20); this.C = new Float32Array(max * 30); const I = []; for (let q = 0; q < max; q++) for (let i = 0; i < 4; i++) { const a = q * 10 + i * 2; I.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
    const g = this.g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(this.P, 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('uv', new THREE.BufferAttribute(this.U, 2).setUsage(THREE.DynamicDrawUsage)); g.setAttribute('px', new THREE.BufferAttribute(this.C, 3).setUsage(THREE.DynamicDrawUsage)); g.setIndex(I);
    this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: { t: { value: tex } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, vertexShader: 'attribute vec3 px; varying vec3 vP; varying vec2 vU; void main(){ vP=px; vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `uniform sampler2D t; varying vec3 vP; varying vec2 vU; void main(){ if(vP.z>.5&&(vP.x<${MX}.||vP.x>${MX + MS}.||vP.y<${MY}.||vP.y>${MY + MS}.)) discard; vec4 c=texture2D(t,vU); if(c.a<.004) discard; c.rgb/=c.a; ${FIM} }` })); this.m.frustumCulled = false;
  }
  // (x, y) centro na folha; w, h tamanho; u0..v1 recorte; corta: só dentro do quadro; g: giro
  poe(x, y, w, h, u0, v0, u1, v1, corta = 1, g = 0) {
    if (this.n >= this.max || (corta && (x + w < MX || x - w > MX + MS || y + h < MY || y - h > MY + MS))) return; const c = Math.cos(g), s = Math.sin(g), o = this.n++ * 10;
    for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) { const a = (i / 4 - .5) * w, b = (j - .5) * h, X = x + a * c - b * s, Y = y + a * s + b * c, k = o + i * 2 + j, u = X / PW; this.P[k * 3] = (u - .5) * FW; this.P[k * 3 + 1] = (.5 - Y / PH) * FH; this.P[k * 3 + 2] = dobra(u) + .0009 + this.n * 4e-6; this.U[k * 2] = u0 + (u1 - u0) * i / 4; this.U[k * 2 + 1] = 1 - (v0 + (v1 - v0) * j); this.C[k * 3] = X; this.C[k * 3 + 1] = Y; this.C[k * 3 + 2] = corta; }
  }
  fim() { this.g.setDrawRange(0, this.n * 24); for (const k of ['position', 'uv', 'px']) { const a = this.g.attributes[k]; a.clearUpdateRanges(); a.addUpdateRange(0, this.n * 10 * a.itemSize); a.needsUpdate = true; } this.n = 0; }
}
export class Papel {
  // base: fotografia da maquete vista de cima, sem nomes
  constructor(W, base) {
    this.W = W; this.zoom = 1; this.cx = 0; this.cz = 0; this.cur = { x: PW / 2, y: PH / 2 }; this.ping = null;
    this.tb = textura(base); this.tf = textura(this.folha()); this.at = canvas(AW, AH); this.ax = this.at.getContext('2d'); this.ta = textura(this.at); this.cel = new Map(); this.px = this.py = this.ph = 0;
    this.lc = canvas(292, 760); this.lx = this.lc.getContext('2d'); this.tl = textura(this.lc, false); this.dc = canvas(640, 256); this.dx = this.dc.getContext('2d'); this.td = textura(this.dc, false);
    this.A = new Adesivos(this.ta, 320); this.B = new Adesivos(this.tl, 1); this.D = new Adesivos(this.td, 1); this.K = new Adesivos(this.ta, 1); this.quilo();
    for (const n of ['cidade', ...Object.keys(TIPO)]) this.selo(n); for (const p of TOWNS) this.placa(p.name.toUpperCase(), 18); for (const n in TIPO) if (TIPO[n]) this.placa(TIPO[n], 15); this.icone('cavalo', '#8fe0ff'); this.icone('cavalo', '#ffd24a'); this.icone('amigo', '#59d24a'); this.icone('carroca', '#ffb52e'); this.icone('coelho', '#e8c9a0'); this.icone('gelo', '#9fdcff'); this.pino('#ffd24a'); this.xis(); this.seta(); this.mira();
  }
  texturas() { return [this.tb, this.tf, this.ta, this.tl, this.td]; }
  // guarda um desenho no álbum de adesivos; desenha uma vez só. w, h em pixels da folha
  celula(k, w, h, fn) {
    let c = this.cel.get(k); if (c) return c; const W = Math.ceil(w * E) + 4, H = Math.ceil(h * E) + 4; if (this.px + W > AW) { this.px = 0; this.py += this.ph; this.ph = 0; } if (this.py + H > AH) { this.cel.clear(); this.ax.clearRect(0, 0, AW, AH); this.px = this.py = this.ph = 0; }
    const x = this.ax; x.save(); x.translate(this.px + W / 2, this.py + H / 2); x.scale(E, E); x.beginPath(); x.rect(-w / 2 - 1, -h / 2 - 1, w + 2, h + 2); x.clip(); fn(x); x.restore(); c = { w: W / E, h: H / E, u0: this.px / AW, v0: this.py / AH, u1: (this.px + W) / AW, v1: (this.py + H) / AH }; this.px += W; this.ph = Math.max(this.ph, H); this.cel.set(k, c); this.ta.needsUpdate = true; return c;
  }
  selo(n) { return this.celula('s' + n, 60, 62, x => selo(x, 0, 0, 20, n)); }
  icone(t, cor) { return this.celula('i' + t + cor, 54, 56, x => selo(x, 0, 0, t === 'coelho' ? 13 : 17, t === 'amigo' ? 'estrela' : t, { cavalo: '#23323c', carroca: '#3c1a14', coelho: '#3a2a1a', gelo: '#123246' }[t] || '#1f3a18', cor, '#fff')); }
  placa(t, f) { this.ax.font = `700 ${f}px BSC, sans-serif`; return this.celula('p' + f + t, this.ax.measureText(t).width + f * 3.2, f * 3.6, x => placa(x, 0, 0, t, f)); }
  pino(cor) { return this.celula('g' + cor, 36, 50, x => { x.translate(0, 21); x.fillStyle = cor; x.strokeStyle = '#1b120a'; x.lineWidth = 3.5; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(-7, -13, -13, -20); x.arc(0, -27, 14, Math.PI * .85, Math.PI * 2.15); x.quadraticCurveTo(7, -13, 0, 0); x.stroke(); x.fill(); x.fillStyle = '#1b120a'; x.beginPath(); x.arc(0, -27, 5, 0, 7); x.fill(); }); }
  nome(t) { this.ax.font = '700 22px BSC, sans-serif'; return this.celula('n' + t, this.ax.measureText(t).width + 12, 34, x => { x.font = '700 22px BSC, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.lineWidth = 5; x.strokeStyle = '#1b120a'; x.strokeText(t, 0, 8); x.fillStyle = '#fff'; x.fillText(t, 0, 8); }); }
  seta() { return this.celula('seta', 44, 52, x => { x.fillStyle = '#fff'; x.strokeStyle = '#1b120a'; x.lineWidth = 5; x.beginPath(); x.moveTo(0, -22); x.lineTo(15, 16); x.lineTo(0, 8); x.lineTo(-15, 16); x.closePath(); x.stroke(); x.fill(); }); }
  xis() { return this.celula('xis', 74, 74, x => { x.lineCap = 'round'; for (const [c, w] of [['#fff1d0', 17], ['#c3220f', 10]]) { x.strokeStyle = c; x.lineWidth = w; x.beginPath(); x.moveTo(-22, -22); x.lineTo(22, 22); x.moveTo(22, -22); x.lineTo(-22, 22); x.stroke(); } }); } // alvo do tutorial
  quilo() { return this.celula('500', 90, 26, x => { x.fillStyle = '#4a2a12'; x.font = '600 18px BSC, sans-serif'; x.textAlign = 'left'; x.fillText('500 m', -40, 6); }); }
  mira() { return this.celula('mira', 44, 44, x => { x.strokeStyle = '#7a1c10'; x.lineWidth = 3; x.beginPath(); x.arc(0, 0, 11, 0, 7); x.moveTo(-19, 0); x.lineTo(-6, 0); x.moveTo(6, 0); x.lineTo(19, 0); x.moveTo(0, -19); x.lineTo(0, -6); x.moveTo(0, 6); x.lineTo(0, 19); x.stroke(); }); }
  cola(A, c, X, Y, q = 1, corta = 1, g = 0) { A.poe(X, Y, c.w * q, c.h * q, c.u0, c.v0, c.u1, c.v1, corta, g); }
  folha() {
    const f = canvas(PW, PH), q = f.getContext('2d'), r = rng(9), g = q.createLinearGradient(0, 0, PW, 0); g.addColorStop(0, '#c79a5e'); g.addColorStop(.25, '#dfb981'); g.addColorStop(.495, '#d8ae74'); g.addColorStop(.5, '#a97f49'); g.addColorStop(.51, '#e2bd86'); g.addColorStop(1, '#c8995c'); q.fillStyle = g; q.beginPath(); q.moveTo(8, 10); for (let i = 1; i <= 40; i++) q.lineTo(8 + (PW - 16) * i / 40, 8 + r() * 7); for (let i = 1; i <= 34; i++) q.lineTo(PW - 6 - r() * 8, 10 + (PH - 20) * i / 34); for (let i = 1; i <= 40; i++) q.lineTo(PW - 8 - (PW - 16) * i / 40, PH - 6 - r() * 8); for (let i = 1; i <= 34; i++) q.lineTo(6 + r() * 7, PH - 10 - (PH - 20) * i / 34); q.fill(); for (let i = 0; i < 500; i++) { q.fillStyle = `rgba(90,52,20,${r() * .07})`; q.beginPath(); q.arc(r() * PW, r() * PH, r() * 22, 0, 7); q.fill(); }
    q.strokeStyle = '#6b431f'; q.lineWidth = 1.5; q.strokeRect(MX - 8, MY - 8, MS + 16, MS + 16); this.rosa(q, 65, 104, 40, '#5a3717', '#8a5a2c'); q.fillStyle = '#4a2a12'; q.font = '600 18px BSC, sans-serif'; q.textAlign = 'right'; q.fillText('segure o esquerdo: mover  ·  direito: marcar  ·  roda: zoom', MX + MS, MY + MS + 28); return f;
  }
  // letreiros da abertura, por cima da maquete em 3D
  abertura(c, t, eu, u, M) {
    const x = c.getContext('2d'), w = c.width, H = c.height, f = H / 900, p2 = (o, alto) => M.tela(o.x, o.z, alto, w, H); x.clearRect(0, 0, w, H);
    let g = x.createRadialGradient(w / 2, H * .52, H * .5, w / 2, H * .52, w * .66); g.addColorStop(0, 'rgba(20,8,3,0)'); g.addColorStop(1, 'rgba(16,7,3,.82)'); x.fillStyle = g; x.fillRect(0, 0, w, H); g = x.createLinearGradient(0, 0, 0, H * .2); g.addColorStop(0, 'rgba(16,7,3,.62)'); g.addColorStop(1, 'rgba(16,7,3,0)'); x.fillStyle = g; x.fillRect(0, 0, w, H * .2);
    const q = f * lerp(1, 1.3, u), L = [...RANCHES.filter(p => p.kind in TIPO).map(p => [p, p2(p, { igrejona: 195, usina: 120, poco: 62 }[p.kind] || 95), 0]), ...TOWNS.map(p => [p, p2(p, 85), 1])].filter(l => l[1].ok).sort((a, b) => b[1].d - a[1].d); for (const [p, s, cid] of L) { x.globalAlpha = clamp((s.y - 60 * f) / (60 * f), 0, 1); if (cid) { selo(x, s.x, s.y - 34 * q, 18 * q, 'cidade'); placa(x, s.x, s.y - 3 * q, p.name.toUpperCase(), 16 * q); } else if (!TIPO[p.kind]) selo(x, s.x, s.y - 4 * q, 12 * q, p.kind); else { selo(x, s.x, s.y - 30 * q, 16 * q, p.kind); placa(x, s.x, s.y - 3 * q, TIPO[p.kind], 13 * q); } } x.globalAlpha = 1;
    const { x: A, y: B } = p2(eu, 4), pu = ((t * .8 % 1) + 1) % 1; for (const o of [0, .5]) { const v = (pu + o) % 1; x.strokeStyle = `rgba(255,222,130,${(1 - v) * .95})`; x.lineWidth = 3.5 * f; x.beginPath(); x.ellipse(A, B, (12 + v * 66) * f, (12 + v * 66) * f * .7, 0, 0, 7); x.stroke(); }
    const j = Math.abs(Math.sin(t * 2.6)) * 9 * f, R = 25 * f, P = B - 50 * f - j; x.fillStyle = 'rgba(0,0,0,.4)'; x.beginPath(); x.ellipse(A, B, 12 * f, 5 * f, 0, 0, 7); x.fill(); x.save(); x.shadowColor = 'rgba(0,0,0,.6)'; x.shadowBlur = 12 * f; x.fillStyle = '#c8321f'; x.strokeStyle = '#ffe9c2'; x.lineWidth = 3.5 * f; x.beginPath(); x.moveTo(A, B - j); x.quadraticCurveTo(A - R * .5, P + R * 1.05, A - R * .92, P + R * .4); x.arc(A, P, R, Math.PI * .87, Math.PI * 2.13); x.quadraticCurveTo(A + R * .5, P + R * 1.05, A, B - j); x.fill(); x.shadowColor = 'transparent'; x.stroke(); x.translate(A, P); x.scale(R * 1.25 / 24, R * 1.25 / 24); x.translate(-12, -12); x.fillStyle = '#ffe9c2'; x.fill(CAM.estrela ||= new Path2D(SIMB.estrela)); x.restore();
    this.rosa(x, w - 78 * f, 88 * f, 46 * f, '#f0d29c', '#b98544'); if (t > -.4) { x.fillStyle = `rgba(16,8,4,${clamp((t + .4) / .35, 0, 1)})`; x.fillRect(0, 0, w, H); }
  }
  rosa(x, X, Y, r, claro, escuro) { x.save(); x.translate(X, Y); x.strokeStyle = claro; x.lineWidth = r * .035; x.beginPath(); x.arc(0, 0, r * .62, 0, 7); x.stroke(); for (let i = 0; i < 8; i++) { const L = i & 1 ? r * .62 : r, a = i * Math.PI / 4; x.save(); x.rotate(a); for (const s of [-1, 1]) { x.fillStyle = s < 0 ? claro : escuro; x.beginPath(); x.moveTo(0, -L); x.lineTo(s * r * .15, -r * .17); x.lineTo(0, 0); x.fill(); } x.restore(); } x.fillStyle = claro; x.font = `${r * .42}px Bevan, serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; for (const [l, u, v] of [['N', 0, -1.28], ['S', 0, 1.3], ['L', 1.28, 0], ['O', -1.3, 0]]) x.fillText(l, u * r, v * r); x.restore(); x.textBaseline = 'alphabetic'; }
  mover(dx, dy) { this.cur.x = clamp(this.cur.x + dx, MX, MX + MS); this.cur.y = clamp(this.cur.y + dy, MY, MY + MS); this.t = 9; }
  arrastar(dx, dy) { const e = SIZE / this.zoom / MS; this.cx -= dx * e; this.cz -= dy * e; this.lim(); this.mover(dx, dy); }
  roda(d) { const a = this.mundo(); this.zoom = clamp(this.zoom * (d < 0 ? 1.25 : .8), 1, 5); const w = SIZE / this.zoom, u = (this.cur.x - MX) / MS - .5, v = (this.cur.y - MY) / MS - .5; this.cx = a.x - u * w; this.cz = a.z - v * w; if (this.zoom === 1) this.cx = this.cz = 0; this.lim(); this.t = 9; }
  lim() { const w = SIZE / this.zoom, m = HALF - w / 2 + w * .22; this.cx = clamp(this.cx, -m, m); this.cz = clamp(this.cz, -m, m); }
  mundo() { const w = SIZE / this.zoom; return { x: this.cx + ((this.cur.x - MX) / MS - .5) * w, z: this.cz + ((this.cur.y - MY) / MS - .5) * w }; }
  // coluna da direita: relógio da zona, legenda, vivos e escala; só redesenha quando um número muda
  lateral(s) {
    const z = s.zona, t = z ? Math.max(0, z.tempo | 0) : -1, k = [t, z?.fechando, s.vivos, this.zoom, s.passeio].join(); if (k === this.lk) return; this.lk = k; const x = this.lx, L = 91; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, 292, 760); x.scale(E, E); x.translate(0, -70); x.fillStyle = '#4a2a12'; x.textBaseline = 'alphabetic'; x.textAlign = 'center';
    if (z) { x.font = '20px Bevan, serif'; x.fillText('ZONA', L, 90); x.fillText('SEGURA', L, 114); x.font = '700 34px BSC, sans-serif'; x.fillText(`${t / 60 | 0}:${String(t % 60).padStart(2, '0')}`, L, 152); x.font = '600 18px BSC, sans-serif'; x.fillText(z.fechando ? 'chuva fechando' : 'até fechar', L, 176); }
    ['Selvagem', 'Seu cavalo', 'Aliado', 'Marcação', 'Cavalo de Gelo', ...(s.passeio ? ['Vendedor', 'Coelho'] : [])].forEach((n, i) => { x.textAlign = 'left'; x.font = '700 17px BSC, sans-serif'; x.fillText(n, 60, 256 + i * 48); }); if (!s.passeio) { x.textAlign = 'center'; x.fillText('VIVOS', L, 502); x.font = '700 34px BSC, sans-serif'; x.fillText(String(s.vivos ?? ''), L, 536); } this.tl.needsUpdate = true;
  }
  // s: estado do HUD. Roda em todo quadro com o mapa aberto e só muda números e posições
  atualizar(s, dt, cursor = true) {
    const w = SIZE / this.zoom, k = MS / w, X = v => MX + (v - this.cx) * k + MS / 2, Y = v => MY + (v - this.cz) * k + MS / 2, z = s.zona, tele = s.tele, A = this.A, U = this.mf.uniforms, marcas = tele || s.marcas || [];
    U.jan.value.set((this.cx - w / 2 + HALF) / SIZE, (this.cz - w / 2 + HALF) / SIZE, 1 / this.zoom); U.zona.value.set(z ? X(z.x) : 0, z ? Y(z.z) : 0, z && z.r < 2600 ? z.r * k : 0); U.prox.value.set(z ? X(z.nx) : 0, z ? Y(z.nz) : 0, z?.nr ? z.nr * k : 0); U.esc.value = 500 * k;
    const q = 1 + (this.zoom - 1) * .12; for (const p of this.lug ||= [...RANCHES.filter(p => p.kind in TIPO), ...TOWNS].sort((a, b) => a.z - b.z)) { const a = X(p.x), c = Y(p.z), cid = !p.kind; if (a < MX - 80 || a > MX + MS + 80 || c < MY - 40 || c > MY + MS + 90) continue; const o = Math.max((cid ? p.k ? 88 : 50 : { igrejona: 56, usina: 50, poco: 14 }[p.kind] || 26) * k, (cid ? 24 : 18) * q); if (!cid && !TIPO[p.kind]) { this.cola(A, this.selo(p.kind), a, c - o - 13 * q, 13 / 20 * q); continue; } this.cola(A, this.selo(cid ? 'cidade' : p.kind), a, c - o - 29 * q, (cid ? 19 : 16) / 20 * q); this.cola(A, this.placa(cid ? p.name.toUpperCase() : TIPO[p.kind], cid ? 18 : 15), a, c - o, q); }
    const ic = (a, c, cor, t, nome, corta = 1) => { if (t === 'xis') { this.cola(A, this.xis(), a, c, 1 + Math.sin(performance.now() / 170) * .12, corta); return; } if (t === 'ping') { this.cola(A, this.pino(cor), a, c - 21, 1, corta); } else this.cola(A, this.icone(t, cor), a, c, 1, corta); if (nome) { const n = this.nome(nome); this.cola(A, n, a + 15 + n.w / 2, c); } };
    for (const m of marcas) if (m.tipo !== 'cidade') ic(X(m.x), Y(m.z), m.cor || { cavalo: '#8fe0ff', amigo: '#59d24a', ping: '#ffd24a', carroca: '#ffb52e', coelho: '#e8c9a0', gelo: '#9fdcff' }[m.tipo], m.tipo, m.tipo === 'cavalo' || m.tipo === 'coelho' ? '' : m.nome);
    if (tele && !tele.length) this.cola(A, this.celula('nenhum', 560, 60, x => { x.font = '34px Bevan, serif'; x.textAlign = 'center'; x.lineWidth = 9; x.strokeStyle = 'rgba(240,214,164,.94)'; const t = 'NENHUM PARCEIRO VIVO'; x.strokeText(t, 0, 12); x.fillStyle = '#7a2416'; x.fillText(t, 0, 12); }), MX + MS / 2, MY + 50);
    if (!tele) this.cola(A, this.seta(), X(s.x), Y(s.z), 1, 1, -s.yaw);
    [['cavalo', '#8fe0ff'], ['cavalo', '#ffd24a'], ['amigo', '#59d24a'], ['ping', '#ffd24a'], ['gelo', '#9fdcff'], ...(s.passeio ? [['carroca', '#ffb52e'], ['coelho', '#e8c9a0']] : [])].forEach(([t, c], i) => ic(PW - 146, 250 + i * 48 + (t === 'ping' ? 14 : 0), c, t, '', 0)); this.cola(A, this.quilo(), MX + 60 + Math.min(420, 500 * k), MY + MS + 22, 1, 0); A.fim();
    this.lateral(s); this.B.poe(PW - 182 + 146 / E, 70 + 380 / E, 292 / E, 760 / E, 0, 0, 1, 1, 0); this.B.fim();
    this.D.m.visible = this.K.m.visible = cursor; if (!cursor) return true; const { x: u, y: v } = this.cur; let m = null, md = 26; for (const c of marcas) if (c.info) { const d = Math.hypot(X(c.x) - u, Y(c.z) - v); if (d < md) { md = d; m = c; } } this.D.m.visible = !!m;
    if (m) { const l = [m.nome, ...m.info], ch = l.join('|'), x = this.dx; if (ch !== this.dk) { this.dk = ch; x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, 640, 256); x.scale(E, E); x.font = '700 21px BSC, sans-serif'; const lw = this.dw = Math.max(...l.map(t => x.measureText(t).width)) + 28, lh = this.dh = l.length * 26 + 16; x.fillStyle = 'rgba(28,19,13,.95)'; x.strokeStyle = '#e0ab5e'; x.lineWidth = 2; x.beginPath(); x.roundRect(2, 2, lw - 4, lh - 4, 8); x.fill(); x.stroke(); x.textAlign = 'left'; l.forEach((t, i) => { x.fillStyle = i ? '#a6e88f' : '#ffe2a0'; x.fillText(t, 14, 30 + i * 26); }); this.td.needsUpdate = true; } const bx = Math.min(X(m.x) + 24, MX + MS - this.dw - 6), by = clamp(Y(m.z) - this.dh / 2, MY + 6, MY + MS - this.dh - 6); this.D.poe(bx + 320 / E, by + 128 / E, 640 / E, 256 / E, 0, 0, 1, 1, 0); this.D.fim(); }
    this.cola(this.K, this.mira(), u, v); this.K.fim(); return true;
  }
  // um adesivo de cada tipo na folha, só para a placa montar os desenhos do mapa antes da partida
  ensaio() { const m = this.malha(); for (const a of [this.A, this.B, this.D, this.K]) { a.poe(PW / 2, PH / 2, 20, 20, 0, 0, .1, .1, 0); a.fim(); a.m.visible = true; } return m; }
  malha() { // folha dobrada no meio, segurada pelas mãos
    const n = 24, P = [], U = [], I = []; for (let i = 0; i <= n; i++) { const u = i / n, X = (u - .5) * FW, Z = dobra(u); P.push(X, FH / 2, Z, X, -FH / 2, Z); U.push(u, 1, u, 0); if (i) { const a = (i - 1) * 2; I.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
    this.mf ||= new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, toneMapped: false, uniforms: { folha: { value: this.tf }, base: { value: this.tb }, jan: { value: new THREE.Vector3(0, 0, 1) }, zona: { value: new THREE.Vector3() }, prox: { value: new THREE.Vector3() }, esc: { value: 0 } }, vertexShader: 'varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `uniform sampler2D folha, base; uniform vec3 jan, zona, prox; uniform float esc; varying vec2 vU;
      void main(){ vec4 c=texture2D(folha,vU); if(c.a<.4) discard; c.rgb/=c.a; vec2 p=vec2(vU.x*${PW}.,(1.-vU.y)*${PH}.), q=(p-vec2(${MX}.,${MY}.))/${MS}., b=abs(q-.5); float px=length(vec2(dFdx(p.x),dFdy(p.x)))*.75+.35; vec2 m=jan.xy+q*jan.z; vec3 f=texture2D(base,vec2(m.x,1.-m.y)).rgb;
        if(max(b.x,b.y)<.5){ c.rgb=m.x<0.||m.y<0.||m.x>1.||m.y>1.?c.rgb:f; c.a=1.;
          float d=(p.x-${PW / 2 - 60}.)/120.; if(d>0.&&d<1.) c.rgb=d<.49?mix(c.rgb,vec3(.235,.118,.031),.3*d/.49):mix(c.rgb,vec3(1.,.94,.8),.25*(1.-smoothstep(.52,1.,d))*smoothstep(.49,.52,d));
          c.rgb=mix(c.rgb,vec3(.235,.094,.024),.62*clamp((length(q-.5)-.46)/.28,0.,1.));
          if(zona.z>0.){ vec2 e=p-zona.xy; float l=length(e); c.rgb=mix(c.rgb,vec3(.25,.5,.133),.27*smoothstep(zona.z-px,zona.z+px,l)); float an=atan(e.y,e.x)*zona.z, tr=mod(an,41.), dash=smoothstep(0.,px*2.,tr)*(1.-smoothstep(26.-px*2.,26.,tr)); c.rgb=mix(c.rgb,vec3(.765,.165,.118),dash*(1.-smoothstep(3.5-px,3.5+px,abs(l-zona.z)))); }
          if(prox.z>0.) c.rgb=mix(c.rgb,vec3(1.),1.-smoothstep(2.-px,2.+px,abs(length(p-prox.xy)-prox.z))); }
        float bd=max(b.x,b.y)*${MS}.-${MS / 2}.; c.rgb=mix(c.rgb,vec3(.42,.263,.122),1.-smoothstep(2.-px,2.+px,abs(bd)));
        if(p.y>${MY + MS + 20}.&&p.y<${MY + MS + 24}.&&p.x>${MX + 12}.&&p.x<${MX + 12}.+min(esc,420.)) c.rgb=vec3(.29,.165,.07); ${FIM} }` });
    const m = new THREE.Mesh(g, this.mf); m.position.set(0, -.045, -.52); m.rotation.x = -.2; m.frustumCulled = false; for (const [i, a] of [this.B, this.A, this.D, this.K].entries()) { a.m.renderOrder = 3 + i; m.add(a.m); } return m;
  }
}
