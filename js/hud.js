// HUD da partida. O DOM só muda quando o valor muda; minimapa no máximo a 30 Hz.
import { ic, item, ITENS } from './icons.js';
import { TOWNS, RANCHES } from './world.js';

export function desenharMira(x, cx, cy, m, abre = 0) {
  const t = m.espessura, g = m.abertura + abre * 14, L = m.tamanho;
  x.save(); x.globalAlpha = m.opacidade; x.translate(cx, cy);
  const forma = (cor, extra) => {
    x.fillStyle = x.strokeStyle = cor;
    const r = (a, b, w, h) => x.fillRect(a - extra, b - extra, w + extra * 2, h + extra * 2);
    const bola = raio => { x.beginPath(); x.arc(0, 0, raio, 0, 7); x.fill(); };
    if (m.estilo === 'cruz' || m.estilo === 'cruz_t') { r(-g - L, -t / 2, L, t); r(g, -t / 2, L, t); r(-t / 2, g, t, L); if (m.estilo === 'cruz') r(-t / 2, -g - L, t, L); }
    if (m.estilo === 'circulo') { x.lineWidth = t + extra * 2; x.beginPath(); x.arc(0, 0, g + L * .7, 0, 7); x.stroke(); }
    if (m.estilo === 'ponto') bola(t * .9 + abre * 3 + extra);
    else if (m.ponto) bola(t * .65 + extra);
  };
  if (m.contorno) forma('rgba(0,0,0,.75)', 1);
  forma(m.cor, 0); x.restore();
}

const el = (cls, pai, html = '', tag = 'div') => { const e = document.createElement(tag); e.className = cls; e.innerHTML = html; pai?.append(e); return e; };
const txt = (e, v) => { if (e._t !== v) e.textContent = e._t = v; };
const est = (e, p, v) => { const k = '_' + p; if (e[k] !== v) { e[k] = v; e.style.setProperty(p, v); } };
const ver = (e, v) => { v = !v; if (e._h !== v) e.hidden = e._h = v; };
const tempo = s => `${Math.floor(Math.max(s, 0) / 60)}:${String(Math.ceil(Math.max(s, 0)) % 60).padStart(2, '0')}`;
const PONTOS = ['N', 'NE', 'L', 'SE', 'S', 'SO', 'O', 'NO'];

export function initHud(settings) {
  const raiz = document.getElementById('hud'); raiz.hidden = true;
  const base = el('h-base', raiz);
  const canvas = (cls, pai, w, h) => { const c = el(cls, pai, '', 'canvas'); c.width = w; c.height = h; return c; };

  const mini = canvas('h-mini', base, 340, 340), mx = mini.getContext('2d');
  const cam = el('h-pill h-cam', base);
  const zona = el('h-zona', base);
  const equipe = el('h-equipe', base);
  const bus = canvas('h-bussola', base, 840, 68), bx = bus.getContext('2d');
  const topo = el('h-topo', base);
  const vivos = el('h-cont', topo, ic('pessoa') + '<b></b>').lastChild;
  const abates = el('h-cont', topo, ic('caveira') + '<b></b>').lastChild;
  const fps = el('h-fps', base), feed = el('h-feed', base);
  const canto = el('h-canto', base);
  const cav = el('h-cavalo', canto, ic('cavalo') + '<div class="h-barra"><i></i></div><span></span>');
  const vida = el('h-linha', canto, '<div class="h-hex">✚</div><div class="h-barra vida"><i class="sombra"></i><i></i></div><span></span>');
  const folego = el('h-linha folego', canto, `<div class="h-hex peq">${ic('bota')}</div><div class="h-barra"><i></i></div>`);
  const slotsEl = el('h-slots', canto);
  const municao = el('h-municao', canto, '<b></b><span></span><em></em>');
  const slots = [];
  const buffs = el('h-buffs', base);
  const acao = el('h-acao', base, `<div class="h-anel"><svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="17"/><circle cx="20" cy="20" r="17" pathLength="100"/></svg>${ic('gota')}</div><b></b><div class="h-barra"><i></i></div><span></span>`);
  const anelArco = acao.querySelectorAll('circle')[1];
  const dica = el('h-dica', base, '<kbd></kbd><span></span>');
  const duelo = el('h-duelo', base), telando = el('h-pill h-telando', base), aviso = el('h-aviso', base, '<b></b><span></span>');
  const mira = canvas('h-mira', raiz, 120, 120), rx = mira.getContext('2d');
  const marca = el('h-acerto', raiz, '<i></i><i></i><i></i><i></i>');
  const danos = Array.from({ length: 4 }, () => el('h-dano', raiz)); let iDano = 0;
  const nums = Array.from({ length: 10 }, () => el('h-num', raiz)); let iNum = 0;
  const grande = el('h-mapa', raiz); grande.hidden = true;

  let mapaAberto = false, ultMini = 0, ultYaw = 9, chaveMira = '', assinatura = {}, avisoT = 0, ultimo = null, fundoMapa = null;
  const animar = (e, frames, ms) => { e.getAnimations().forEach(a => a.cancel()); e.animate(frames, { duration: ms, easing: 'ease-out', fill: 'forwards' }); };
  const mudou = (nome, v) => assinatura[nome] === v ? false : (assinatura[nome] = v, true);

  function bussola(yaw) {
    const rumo = ((-yaw * 180 / Math.PI) % 360 + 360) % 360, W = 840, k = W / 140;
    bx.clearRect(0, 0, W, 68); bx.textAlign = 'center'; bx.shadowColor = '#0009'; bx.shadowBlur = 4;
    for (let g = Math.ceil((rumo - 70) / 7.5) * 7.5; g <= rumo + 70; g += 7.5) {
      const x = W / 2 + (g - rumo) * k, n = ((g % 360) + 360) % 360, a = 1 - Math.abs(g - rumo) / 75;
      bx.globalAlpha = Math.max(0, Math.min(1, a * 1.5)); bx.fillStyle = '#fff';
      if (n % 45 === 0) { bx.font = `700 ${n % 90 ? 20 : 27}px BSC, sans-serif`; bx.fillText(PONTOS[n / 45], x, 30); }
      else bx.fillRect(x - 1, 14, 2, n % 15 ? 9 : 16);
    }
    bx.globalAlpha = .55; bx.fillRect(0, 42, W, 2); bx.globalAlpha = 1;
    bx.beginPath(); bx.moveTo(W / 2 - 10, 0); bx.lineTo(W / 2 + 10, 0); bx.lineTo(W / 2, 14); bx.fill();
  }

  function seta(x, X, Y, yaw, t) {
    x.save(); x.translate(X, Y); x.rotate(-yaw); x.beginPath(); x.moveTo(0, -t); x.lineTo(t * .75, t * .7); x.lineTo(0, t * .3); x.lineTo(-t * .75, t * .7); x.closePath();
    x.lineWidth = t * .3; x.strokeStyle = '#8c241c'; x.stroke(); x.fillStyle = '#fff'; x.fill(); x.restore();
  }
  const CORES = { cavalo: '#8fe0ff', amigo: '#6fe06f', ping: '#ffd24a', cidade: '#fff' };

  function minimapa(s) {
    const W = 340, C = W / 2, alcance = 230, k = C / alcance, mapa = s.mapCanvas;
    mx.save(); mx.clearRect(0, 0, W, W); mx.beginPath(); mx.arc(C, C, C - 5, 0, 7); mx.clip();
    mx.fillStyle = '#8a6a44'; mx.fillRect(0, 0, W, W);
    if (mapa) { const E = s.mapSize * k; mx.drawImage(mapa, C - (s.x + s.mapSize / 2) * k, C - (s.z + s.mapSize / 2) * k, E, E); }
    const X = v => C + (v - s.x) * k, Z = v => C + (v - s.z) * k, zn = s.zona;
    if (zn) {
      mx.fillStyle = 'rgba(170,40,30,.28)'; mx.beginPath(); mx.rect(0, 0, W, W); mx.moveTo(X(zn.x) + zn.r * k, Z(zn.z)); mx.arc(X(zn.x), Z(zn.z), zn.r * k, 0, Math.PI * 2, true); mx.fill('evenodd');
      mx.lineWidth = 3; mx.strokeStyle = '#e0503c'; mx.beginPath(); mx.arc(X(zn.x), Z(zn.z), zn.r * k, 0, 7); mx.stroke();
      if (zn.nr) { mx.strokeStyle = '#fff'; mx.lineWidth = 2; mx.beginPath(); mx.arc(X(zn.nx), Z(zn.nz), zn.nr * k, 0, 7); mx.stroke(); }
    }
    for (const m of s.marcas || []) {
      if (m.tipo === 'cidade') continue;
      let px = X(m.x) - C, py = Z(m.z) - C; const d = Math.hypot(px, py), lim = C - 16; if (d > lim) { px *= lim / d; py *= lim / d; }
      mx.fillStyle = m.cor || CORES[m.tipo]; mx.strokeStyle = '#000a'; mx.lineWidth = 3; mx.beginPath();
      if (m.tipo === 'cavalo') mx.rect(C + px - 6, C + py - 6, 12, 12); else mx.arc(C + px, C + py, 7, 0, 7);
      mx.stroke(); mx.fill();
    }
    seta(mx, C, C, s.yaw, 15); mx.restore();
    mx.lineWidth = 6; mx.strokeStyle = 'rgba(60,40,25,.75)'; mx.beginPath(); mx.arc(C, C, C - 4, 0, 7); mx.stroke();
    mx.fillStyle = '#fff'; mx.font = '700 22px BSC, sans-serif'; mx.textAlign = 'center'; mx.shadowColor = '#000'; mx.shadowBlur = 4; mx.fillText('N', C, 26); mx.shadowBlur = 0;
  }

  // ---- mapa grande ----
  let telaMapa, gx, camada;
  function montarMapa() {
    const leg = [['casa', 'Cidade'], ['igreja', 'Igreja'], ['saloon', 'Saloon'], ['alvo', 'Estande de Tiro'], ['estrada', 'Estrada'], ['rio', 'Rio'], ['montanha', 'Montanhas'], ['cacto', 'Vegetação']];
    grande.innerHTML = `<div class="m-logo"><b>FAROESTE</b><i>BATTLE ROYALE</i><span>MAPA DA REGIÃO</span></div>
    <div class="m-info"><p>${ic('espadas')}<span>TAMANHO DO MAPA<br><b class="m-tam"></b></span></p><p>${ic('pessoa')}<span>VIVOS<br><b class="m-vivos"></b></span></p><p>${ic('casa')}<span>LOCAIS<br><b>${TOWNS.length} CIDADES</b></span></p></div>
    <div class="m-quadro"><canvas width="900" height="900"></canvas><div class="m-nomes"></div></div>
    <div class="m-rosa"><svg viewBox="-60 -60 120 120"><circle r="34" fill="none" stroke="currentColor"/><path d="M0-42L8-8 42 0 8 8 0 42-8 8-42 0-8-8z" fill="currentColor"/><path d="M0-42V0H8zM42 0H0v8zM0 42V0h-8zM-42 0H0v-8z" fill="#3a2a1a"/><g text-anchor="middle" fill="currentColor" font-size="14"><text y="-46">N</text><text y="57">S</text><text x="52" y="5">L</text><text x="-52" y="5">O</text></g></svg></div>
    <div class="m-legenda"><h4>LEGENDA</h4>${leg.map(([i, n]) => `<p>${ic(i)}${n}</p>`).join('')}<small>REGIÃO ÁRIDA DO OESTE</small></div>
    <div class="m-escala"><i></i><span>1 KM</span></div>`;
    telaMapa = grande.querySelector('canvas'); gx = telaMapa.getContext('2d'); camada = grande.querySelector('.m-nomes');
  }
  function nomes(tam) {
    const pos = (x, z) => `left:${(x / tam + .5) * 100}%;top:${(z / tam + .5) * 100}%`;
    const marcos = RANCHES.filter(r => r.kind !== 'rancho').map(r => `<div class="m-marco" style="${pos(r.x, r.z)}"><i>${ic(r.kind === 'estande' ? 'alvo' : r.kind)}</i><span>${r.name}</span></div>`);
    camada.innerHTML = TOWNS.map(t => `<div class="m-cidade" style="${pos(t.x, t.z)}">${t.name}</div>`).join('') + marcos.join('');
    grande.querySelector('.m-escala i').style.width = 1000 / tam * 100 + '%';
    grande.querySelector('.m-tam').textContent = `${tam / 1000} x ${tam / 1000} KM`;
  }
  function desenharMapa(s) {
    const W = telaMapa.width, k = W / s.mapSize, X = v => (v + s.mapSize / 2) * k;
    if (fundoMapa !== s.mapCanvas) { fundoMapa = s.mapCanvas; nomes(s.mapSize); }
    txt(grande.querySelector('.m-vivos'), String(s.vivos ?? '-'));
    gx.clearRect(0, 0, W, W); if (s.mapCanvas) gx.drawImage(s.mapCanvas, 0, 0, W, W);
    const zn = s.zona;
    if (zn) {
      gx.fillStyle = 'rgba(160,30,20,.3)'; gx.beginPath(); gx.rect(0, 0, W, W); gx.moveTo(X(zn.x) + zn.r * k, X(zn.z)); gx.arc(X(zn.x), X(zn.z), zn.r * k, 0, Math.PI * 2, true); gx.fill('evenodd');
      gx.lineWidth = 3; gx.strokeStyle = '#e0503c'; gx.beginPath(); gx.arc(X(zn.x), X(zn.z), zn.r * k, 0, 7); gx.stroke();
      if (zn.nr) { gx.strokeStyle = '#fff'; gx.lineWidth = 2; gx.setLineDash([9, 7]); gx.beginPath(); gx.arc(X(zn.nx), X(zn.nz), zn.nr * k, 0, 7); gx.stroke(); gx.setLineDash([]); }
    }
    for (const m of s.marcas || []) { if (m.tipo === 'cidade') continue; gx.fillStyle = m.cor || CORES[m.tipo]; gx.strokeStyle = '#000'; gx.lineWidth = 2; gx.beginPath(); gx.arc(X(m.x), X(m.z), 7, 0, 7); gx.fill(); gx.stroke(); }
    seta(gx, X(s.x), X(s.z), s.yaw, 16);
  }

  function espaco(i) {
    const e = el('h-slot', slotsEl, '<div></div><b></b><span></span>');
    e.arte = e.children[0]; e.q = e.children[1]; e.tecla = e.children[2]; e.tecla.textContent = i + 1; return e;
  }
  for (let i = 0; i < 6; i++) slots.push(espaco(i));
  const nomeArma = sl => [sl.icone, sl.id, sl.tipo].find(v => typeof v === 'string' && ITENS[v.replace(/_rar.$/, '')])?.replace(/_rar.$/, '');
  function arte(e, sl) {
    const i = sl?.icone, chave = !sl ? '' : typeof i === 'object' && i ? sl.id : String(i) + sl.id + sl.tipo;
    if (e._a === chave) return; e._a = chave; e.arte.textContent = '';
    if (!sl) return;
    if (i instanceof HTMLCanvasElement) { const c = canvas('', e.arte, i.width, i.height); c.getContext('2d').drawImage(i, 0, 0); }
    else if (typeof i === 'string' && /^data:|\//.test(i)) el('', e.arte, '', 'img').src = i;
    else e.arte.innerHTML = item(nomeArma(sl));
  }

  function update(s, dt = .016) {
    ultimo = s; const H = settings.hud, agora = performance.now();
    est(base, '--e', String(H.escala));
    ver(mini, H.minimapa); ver(bus, H.bussola); ver(buffs, H.buffs); ver(fps, H.fps && s.fps != null);
    if (H.minimapa && agora - ultMini >= 33) { ultMini = agora; minimapa(s); }
    if (H.bussola && Math.abs(s.yaw - ultYaw) > .004) { ultYaw = s.yaw; bussola(s.yaw); }
    ver(cam, s.cam); if (s.cam) txt(cam, s.cam);
    txt(vivos, String(s.vivos ?? 0)); txt(abates, String(s.abates ?? 0));
    if (H.fps && s.fps != null) txt(fps, Math.round(s.fps) + ' FPS');

    const p = Math.max(0, Math.min(1, s.hp / (s.maxHp || 100))) * 100;
    for (const i of vida.children[1].children) est(i, 'width', p.toFixed(1) + '%');
    est(vida.children[1], '--c', p > 50 ? '#4fc33c' : p > 25 ? '#e0a82a' : '#d8442c'); txt(vida.lastChild, String(Math.ceil(s.hp)));
    est(folego.children[1].firstChild, 'width', Math.round(Math.max(0, Math.min(1, s.stam > 1 ? s.stam / 100 : s.stam)) * 100) + '%');
    ver(cav, s.montado);
    if (s.montado) { est(cav.children[1].firstChild, 'width', Math.round(Math.max(0, Math.min(100, s.montado.hp))) + '%'); const e = s.montado.espora; txt(cav.lastChild, !e ? '' : typeof e === 'number' ? `Esporas ${Math.ceil(e)}s` : 'Esporas [C]'); }

    let ativo = null;
    for (let i = 0; i < 6; i++) {
      const sl = s.slots?.[i], e = slots[i]; arte(e, sl);
      const q = sl?.qtd ?? sl?.municao; txt(e.q, sl && q != null ? String(q) : '');
      if (e._on !== !!sl?.ativo) e.classList.toggle('on', e._on = !!sl?.ativo);
      if (sl?.ativo) ativo = sl;
    }
    ver(municao, ativo);
    if (ativo) { txt(municao.children[0], ativo.municao != null ? String(ativo.municao) : ''); txt(municao.children[1], ativo.reserva != null ? '/ ' + ativo.reserva : ''); txt(municao.children[2], ativo.nome || ''); }

    const bf = (s.buffs || []).map(b => b.icone + b.nome + b.txt).join('|');
    if (mudou('buffs', bf)) { buffs.textContent = ''; for (const b of s.buffs || []) { const e = el('h-buff', buffs, ic(b.icone) || ''); if (!e.firstChild?.childElementCount) e.innerHTML = ic('estrela'); const t = el('', e); el('', t, '', 'b').textContent = b.nome; el('', t, '', 'span').textContent = b.txt || ''; } }

    const z = s.zona; ver(zona, z && z.tempo != null);
    if (z && z.tempo != null) { txt(zona, (z.fechando ? 'Zona fechando ' : 'Zona fecha em ') + tempo(z.tempo)); if (zona._f !== !!z.fechando) zona.classList.toggle('alerta', zona._f = !!z.fechando); }

    const eq = (s.equipe || []).map(m => `${m.nome}|${Math.round(m.hp)}|${m.estado || ''}`).join();
    if (mudou('equipe', eq)) { equipe.textContent = ''; for (const m of s.equipe || []) { const e = el('h-membro', equipe, '<span></span><div class="h-barra"><i></i></div>'); e.firstChild.textContent = m.nome + (m.estado ? ' · ' + m.estado : ''); e.querySelector('i').style.width = Math.max(0, Math.min(100, m.hp)) + '%'; } }

    const a = s.acao; ver(acao, a);
    if (a) {
      const n = a.nome || '';
      if (mudou('acao', n)) { acao.querySelector('.ic').outerHTML = ic(/cur|band/i.test(n) ? 'mais' : /recarr/i.test(n) ? 'revolver' : 'gota'); acao.children[1].textContent = n; }
      est(anelArco, 'stroke-dasharray', `${Math.round(a.p * 100)} 100`);
      est(acao.children[2].firstChild, 'width', Math.round(a.p * 100) + '%'); txt(acao.children[3], a.seg != null ? a.seg.toFixed(1) + 's' : '');
    }
    const d = s.dica; ver(dica, d && H.dicas);
    if (d && H.dicas) { ver(dica.firstChild, d.tecla); txt(dica.firstChild, d.tecla || ''); txt(dica.lastChild, d.txt); }
    ver(duelo, s.duelo); if (s.duelo) txt(duelo, s.duelo.texto);
    ver(telando, s.telando); if (s.telando) txt(telando, 'Assistindo ' + s.telando);
    if (avisoT > 0 && (avisoT -= dt) <= 0) aviso.classList.remove('on');

    const m = s.mira || { visivel: false, abre: 0 }; ver(mira, m.visivel && !mapaAberto);
    if (m.visivel) {
      const cfg = settings.mira, ab = Math.round(Math.max(0, Math.min(1, m.abre)) * 40) / 40, k = `${ab}|${cfg.estilo}|${cfg.cor}|${cfg.tamanho}|${cfg.abertura}|${cfg.espessura}|${cfg.ponto}|${cfg.contorno}|${cfg.opacidade}`;
      if (k !== chaveMira) { chaveMira = k; rx.clearRect(0, 0, 120, 120); desenharMira(rx, 60, 60, cfg, ab); }
    }
    if (mapaAberto) desenharMapa(s);
  }

  return {
    show(b) { raiz.hidden = !b; if (!b) { this.mapa(false); ultYaw = 9; } document.body.classList.toggle('emjogo', !!b); },
    update,
    killfeed(quem, vitima, arma, meu) {
      const e = el('h-kill' + (meu ? ' meu' : ''), feed, '<b></b><i></i><b></b>'); e.children[0].textContent = quem || ''; e.children[2].textContent = vitima;
      const n = String(arma || '').replace(/_rar.$/, ''); e.children[1].innerHTML = ITENS[n] ? item(n) : ic('caveira');
      while (feed.children.length > 5) feed.firstChild.remove(); setTimeout(() => e.remove(), 5500);
    },
    aviso(titulo, sub = '', segundos = 3) { aviso.children[0].textContent = titulo; aviso.children[1].textContent = sub; aviso.classList.add('on'); avisoT = segundos; },
    // anguloRel em radianos: 0 = de frente, positivo = pela direita
    dano(ang) { if (!settings.hud.dano) return; const e = danos[iDano++ % 4]; animar(e, [{ opacity: 1, transform: `rotate(${ang}rad)` }, { opacity: 0, transform: `rotate(${ang}rad)` }], 1100); },
    acerto(cabeca, valor, x, y, matou) {
      marca.className = 'h-acerto' + (matou ? ' matou' : cabeca ? ' cabeca' : ''); animar(marca, [{ opacity: 1, transform: 'scale(1.4)' }, { opacity: 1, transform: 'scale(1)', offset: .4 }, { opacity: 0, transform: 'scale(1)' }], 380);
      if (!valor || x == null) return;
      const n = nums[iNum++ % nums.length]; n.textContent = (valor > 0 ? '' : '+') + Math.round(Math.abs(valor)); n.className = 'h-num' + (valor < 0 ? ' cura' : cabeca ? ' cabeca' : ''); n.style.left = x + 'px'; n.style.top = y + 'px';
      animar(n, [{ opacity: 1, transform: 'translate(-50%,-50%)' }, { opacity: 0, transform: 'translate(-50%,-220%)' }], 800);
    },
    mapa(b) {
      mapaAberto = !!b; if (b && !telaMapa) montarMapa();
      grande.hidden = !b; base.hidden = !!b; if (b && ultimo) desenharMapa(ultimo);
    },
  };
}
