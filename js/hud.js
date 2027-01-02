// HUD da partida. O DOM só muda quando o valor muda; minimapa no máximo a 30 Hz.
import { ic, item, ITENS } from './icons.js';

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
  const chuva = el('h-chuva', raiz), sangue = el('h-sangue', raiz), bino = el('h-bino', raiz, '<svg viewBox="-160 -90 320 180" preserveAspectRatio="xMidYMid slice"><path fill-rule="evenodd" d="M-400-300H400V300H-400ZM0-54.800A74 74 0 1 0 0 54.800A74 74 0 1 0 0-54.800Z"/><path class="b" d="M0-54.800A74 74 0 1 0 0 54.800A74 74 0 1 0 0-54.800Z"/></svg><b></b>'), camNomes = el('', raiz), rotulos = Array.from({ length: 14 }, () => { const e = el('h-nome', camNomes, '<span></span><small></small>'); e.hidden = e._h = true; return e; });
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
  const cav = el('h-cavalo', canto, ic('cavalo') + '<div class="barras"><div class="h-barra"><i></i></div><div class="h-barra fol"><i></i><i class="agua"></i></div></div><span></span>');
  const vida = el('h-linha', canto, '<div class="h-hex">✚</div><div class="h-barra vida"><i class="sombra"></i><i></i></div><span></span>');
  const folego = el('h-linha folego', canto, `<div class="h-hex peq">${ic('bota')}</div><div class="h-barra"><i></i><i class="agua"></i></div>`);
  const slotsEl = el('h-slots', canto);
  const municao = el('h-municao', canto, '<b></b><span></span><em></em>');
  const slots = [];
  const buffs = el('h-bonus', canto);
  const acao = el('h-acao', base, `<div class="h-anel"><svg viewBox="0 0 40 40"><circle cx="20" cy="20" r="17"/><circle cx="20" cy="20" r="17" pathLength="100"/></svg>${ic('gota')}</div><b></b><div class="h-barra"><i></i></div><span></span>`);
  const anelArco = acao.querySelectorAll('circle')[1];
  const visto = el('h-visto', base, '');
  const dica = el('h-dica', base, '<kbd></kbd><span></span>');
  const fora = el('h-fora', base, '<b>⚠ FORA DA ZONA SEGURA</b><span></span>');
  const duelo = el('h-duelo', base), telando = el('h-pill h-telando', base), aviso = el('h-aviso', base, '<b></b><span></span>');
  const missao = el('h-missao', base, '<svg viewBox="0 0 40 48"><path d="M20 2C8 2 2 11 3 21c1 11 11 24 17 25 6-1 16-14 17-25C38 11 32 2 20 2Z"/><path class="o" d="M7 20c5-1 10 3 11 10-6 1-11-3-11-10Zm26 0c-5-1-10 3-11 10 6 1 11-3 11-10Z"/></svg><div><small>ALIENÍGENAS</small><b></b></div><i></i>'), choque = el('h-choque', base, ic('raio') + '<b></b><span>-1 de vida a cada 2 s</span>'), veu = el('h-veu', document.body); veu.hidden = true; let veuK = '', tela = null;
  const ficha = el('h-ficha', raiz), premio = el('h-premio', base, `<div>${ic('presente')}</div><b></b><span></span>`); let premioT = 0; ficha.hidden = ficha._h = true; const placar = el('h-placar', raiz); placar.hidden = placar._h = true;
  const nomeAlvo = el('h-alvo', raiz); nomeAlvo.hidden = nomeAlvo._h = true;
  const mira = canvas('h-mira', raiz, 120, 120), rx = mira.getContext('2d');
  const marca = el('h-acerto', raiz, '<i></i><i></i><i></i><i></i>');
  const danos = Array.from({ length: 4 }, () => el('h-dano', raiz)); let iDano = 0;
  const nums = Array.from({ length: 10 }, () => el('h-num', raiz)); let iNum = 0;
  

  let mapaAberto = false, ultMini = 0, ultYaw = 9, ultP = '', chaveMira = '', assinatura = {}, avisoT = 0;
  const animar = (e, frames, ms) => { e.getAnimations().forEach(a => a.cancel()); e.animate(frames, { duration: ms, easing: 'ease-out', fill: 'forwards' }); };
  const mudou = (nome, v) => assinatura[nome] === v ? false : (assinatura[nome] = v, true);

  function bussola(yaw, pings = [], eu) {
    const rumo = ((-yaw * 180 / Math.PI) % 360 + 360) % 360, W = 840, k = W / 140;
    bx.clearRect(0, 0, W, 68); bx.textAlign = 'center'; bx.shadowColor = '#0009'; bx.shadowBlur = 4;
    for (let g = Math.ceil((rumo - 70) / 7.5) * 7.5; g <= rumo + 70; g += 7.5) {
      const x = W / 2 + (g - rumo) * k, n = ((g % 360) + 360) % 360, a = 1 - Math.abs(g - rumo) / 75;
      bx.globalAlpha = Math.max(0, Math.min(1, a * 1.5)); bx.fillStyle = '#fff';
      if (n % 45 === 0) { bx.font = `700 ${n % 90 ? 20 : 27}px BSC, sans-serif`; bx.fillText(PONTOS[n / 45], x, 30); }
      else bx.fillRect(x - 1, 14, 2, n % 15 ? 9 : 16);
    }
    bx.globalAlpha = .55; bx.fillRect(0, 42, W, 2); bx.globalAlpha = 1;
    for (const p of pings) { // marcações: losango na direção certa, com a distância
      let g = Math.atan2(p.x - eu.x, -(p.z - eu.z)) * 180 / Math.PI - rumo; g = ((g + 540) % 360) - 180; const fora = Math.abs(g) > 66, x = W / 2 + Math.max(-66, Math.min(66, g)) * k, c = p.meu ? '#ffd24a' : '#6fe06f'; bx.fillStyle = c; bx.beginPath(); if (fora) { const s = Math.sign(g); bx.moveTo(x + s * 11, 44); bx.lineTo(x - s * 5, 33); bx.lineTo(x - s * 5, 55); } else { bx.moveTo(x, 28); bx.lineTo(x + 9, 40); bx.lineTo(x, 52); bx.lineTo(x - 9, 40); } bx.closePath(); bx.lineWidth = 3; bx.strokeStyle = '#1b120a'; bx.stroke(); bx.fill(); bx.font = '700 19px BSC, sans-serif'; bx.fillText(Math.round(Math.hypot(p.x - eu.x, p.z - eu.z)) + ' m', Math.max(34, Math.min(W - 34, x)), 67); }
    bx.beginPath(); bx.moveTo(W / 2 - 10, 0); bx.lineTo(W / 2 + 10, 0); bx.lineTo(W / 2, 14); bx.fill();
  }

  function seta(x, X, Y, yaw, t) {
    x.save(); x.translate(X, Y); x.rotate(-yaw); x.beginPath(); x.moveTo(0, -t); x.lineTo(t * .75, t * .7); x.lineTo(0, t * .3); x.lineTo(-t * .75, t * .7); x.closePath();
    x.lineWidth = t * .3; x.strokeStyle = '#8c241c'; x.stroke(); x.fillStyle = '#fff'; x.fill(); x.restore();
  }
  const CORES = { cavalo: '#8fe0ff', amigo: '#6fe06f', ping: '#ffd24a', cidade: '#fff', gelo: '#9fdcff' };

  function minimapa(s) {
    const W = 340, C = W / 2, alcance = 230 / Math.min(3, Math.max(.5, settings.hud.zoom || 1)), k = C / alcance, mapa = s.mapCanvas;
    mx.save(); mx.clearRect(0, 0, W, W); mx.beginPath(); mx.arc(C, C, C - 5, 0, 7); mx.clip();
    mx.fillStyle = '#8a6a44'; mx.fillRect(0, 0, W, W);
    if (mapa) { const E = s.mapSize * k; mx.drawImage(mapa, C - (s.x + s.mapSize / 2) * k, C - (s.z + s.mapSize / 2) * k, E, E); }
    const X = v => C + (v - s.x) * k, Z = v => C + (v - s.z) * k, zn = s.zona;
    if (zn) {
      mx.fillStyle = 'rgba(58,150,40,.38)'; mx.beginPath(); mx.rect(0, 0, W, W); mx.moveTo(X(zn.x) + zn.r * k, Z(zn.z)); mx.arc(X(zn.x), Z(zn.z), zn.r * k, 0, Math.PI * 2, true); mx.fill('evenodd');
      mx.lineWidth = 3; mx.strokeStyle = '#7ff04a'; mx.beginPath(); mx.arc(X(zn.x), Z(zn.z), zn.r * k, 0, 7); mx.stroke();
      if (zn.nr) { mx.strokeStyle = '#fff'; mx.lineWidth = 2; mx.beginPath(); mx.arc(X(zn.nx), Z(zn.nz), zn.nr * k, 0, 7); mx.stroke(); }
    }
    for (const m of s.marcas || []) {
      if (m.tipo === 'cidade') continue;
      let px = X(m.x) - C, py = Z(m.z) - C; const d = Math.hypot(px, py), lim = C - 16; if (d > lim) { px *= lim / d; py *= lim / d; }
      mx.fillStyle = m.cor || CORES[m.tipo]; mx.strokeStyle = '#000a'; mx.lineWidth = 3; mx.beginPath();
      if (m.tipo === 'coelho') { if (d > lim) continue; mx.arc(C + px, C + py, 4, 0, 7); } else if (m.tipo === 'cavalo') mx.rect(C + px - 6, C + py - 6, 12, 12); else if (m.tipo === 'carroca') { mx.moveTo(C + px, C + py - 10); mx.lineTo(C + px + 10, C + py); mx.lineTo(C + px, C + py + 10); mx.lineTo(C + px - 10, C + py); mx.closePath(); } else mx.arc(C + px, C + py, 7, 0, 7);
      mx.stroke(); mx.fill();
    }
    seta(mx, C, C, s.yaw, 15); mx.restore();
    mx.lineWidth = 6; mx.strokeStyle = 'rgba(60,40,25,.75)'; mx.beginPath(); mx.arc(C, C, C - 4, 0, 7); mx.stroke();
    mx.fillStyle = '#fff'; mx.font = '700 22px BSC, sans-serif'; mx.textAlign = 'center'; mx.shadowColor = '#000'; mx.shadowBlur = 4; mx.fillText('N', C, 26); mx.shadowBlur = 0;
  }

  function espaco(i) {
    const e = el('h-slot', slotsEl, '<div></div><b></b><span></span><em class="h-agua"><i></i></em>');
    e.arte = e.children[0]; e.q = e.children[1]; e.tecla = e.children[2]; e.tecla.textContent = i + 1; return e;
  }
  for (let i = 0; i < 7; i++) slots.push(espaco(i));
  const nomeArma = sl => [sl.icone, sl.id, sl.tipo].find(v => typeof v === 'string' && ITENS[v.replace(/_rar.$/, '')])?.replace(/_rar.$/, '');
  function arte(e, sl) {
    const i = sl?.icone, chave = !sl ? '' : typeof i === 'object' && i ? sl.id : String(i) + sl.id + sl.tipo;
    if (e._a === chave) return; e._a = chave; e.arte.textContent = '';
    if (!sl) return;
    if (i instanceof HTMLCanvasElement) { const c = canvas('', e.arte, i.width, i.height); c.getContext('2d').drawImage(i, 0, 0); }
    else if (typeof i === 'string' && /^data:|\//.test(i)) el('', e.arte, '', 'img').src = i;
    else e.arte.innerHTML = item(nomeArma(sl));
  }

  // cursor próprio do inventário: o mouse continua preso ao jogo
  const cursor = el('h-cursor', raiz, '<svg viewBox="0 0 24 24"><path d="M4 2l15 11-7 1-3 7z" fill="#fff3dc" stroke="#1a100a" stroke-width="1.600"/></svg><u></u>'); let cx = 0, cy = 0, pega = null, aberta = false;
  const loja = el('h-loja', raiz); loja.hidden = loja._h = true; let lojaK = ''; const lojaF = el('h-lojafim', raiz); lojaF.hidden = lojaF._h = true; lojaF.innerHTML = '<b></b><span>O vendedor vai embora.<br>Termine sua compra!</span>';
  // mouse da loja: devolve o item embaixo da seta e o que foi pedido. null = nada embaixo
  const seta2 = el('h-cursor solto', raiz, '<svg viewBox="0 0 24 24"><path d="M4 2l15 11-7 1-3 7z" fill="#fff3dc" stroke="#1a100a" stroke-width="1.600"/></svg>'); let lx = -1, ly = 0;
  function lojaMouse(dx, dy, roda) {
    const P = loja.getBoundingClientRect(); if (lx < 0) { lx = P.left + P.width * .5; ly = P.top + P.height * .35; } lx = Math.max(4, Math.min(innerWidth - 8, lx + dx)); ly = Math.max(4, Math.min(innerHeight - 8, ly + dy)); seta2.style.transform = `translate(${lx}px,${ly}px)`; seta2.classList.add('on'); const li = loja.querySelector('.li'); if (!li) return null; if (roda) li.scrollTop += roda * li.clientHeight * .28;
    const em = e => { const r = e.getBoundingClientRect(); return lx >= r.left && lx <= r.right && ly >= r.top && ly <= r.bottom; }, x = loja.querySelector('.x'), sx = em(x); x.classList.toggle('on', sx); if (sx) return 'x'; if (!em(li)) return null; const i = [...li.children].findIndex(em); return i < 0 ? null : i;
  }
  function pintaLoja(s) { const L = s.loja; ver(loja, L); ver(lojaF, L?.fim); if (L?.fim) { const b = lojaF.firstChild, t = L.fim + ' s'; if (b.textContent !== t) b.textContent = t; lojaF.classList.toggle('ja', L.fim <= 10); } loja.classList.toggle('indo', !!L?.fim); if (!L) { lojaK = ''; if (lx >= 0) { lx = -1; seta2.classList.remove('on'); } return; } const k = L.itens.map(q => q.k + (q.foi ? 1 : 0) + (q.hoje || '')).join() + L.bife + L.tecla; if (k !== lojaK) { lojaK = k; const rolo = loja.querySelector('.li')?.scrollTop || 0; loja.innerHTML = `<header><h2>VENDEDOR AMBULANTE</h2><span class="bf">${item('bife')}<b>${L.bife}</b></span><button class="x">✕</button></header><div class="li">${L.itens.map(q => `<div class="${q.foi ? 'foi' : q.preco > L.bife ? 'caro' : ''}"><u></u><span><b style="color:${q.cor}">${q.nome}${q.sel ? `<em>${q.sel}</em>` : ''}</b><small>${q.txt}</small>${q.hoje ? `<small class="dev">${q.um ? '' : q.hoje + ' agora · '}botão direito: devolver por ${q.preco}</small>` : ''}</span><i>${q.foi ? q.hoje ? 'comprado' : 'vendido' : `${q.preco}${item('bife')}`}</i></div>`).join('')}</div><p></p><footer><kbd>CLIQUE</kbd> comprar <kbd>DIREITO</kbd> devolver <kbd>RODA</kbd> rolar <kbd>${L.tecla}</kbd> fechar</footer>`; [...loja.querySelectorAll('.li>div')].forEach((e, i) => { const q = L.itens[i], u = e.firstChild, f = q.foto && settings.fotoItem?.(q.foto); if (f) { const c = canvas('', u, f.width, f.height); c.getContext('2d').drawImage(f, 0, 0); } else u.innerHTML = item(q.ic || 'bife'); }); loja.querySelector('.li').scrollTop = rolo; } const D = loja.querySelectorAll('.li>div'); D.forEach((e, i) => e.classList.toggle('on', i === L.sel)); txt(loja.querySelector('p'), L.aviso); }
  // botão direito num item: Usar, Largar e a barrinha de quantidade
  const menuI = el('h-menui', raiz, '<button data-m="usar">Usar</button><button data-m="largar">Largar</button><div data-m="barra"><i><u></u></i><b></b></div>'); let mi = null; const fechaMenu = () => { mi = null; menuI.classList.remove('on'); }; menuI.style.zIndex = 8;
  function passoMenu(bt, seg) {
    const [bU, bL, bB] = menuI.children; let q = null; for (const e of menuI.children) { const r = e.getBoundingClientRect(), on = !e.hidden && cx >= r.left && cx <= r.right && cy >= r.top && cy <= r.bottom; e.classList.toggle('on', on); if (on) q = e.dataset.m; }
    if (bt[0] && q === 'barra') mi.puxa = true; if (!seg[0]) mi.puxa = false; if (mi.puxa) { const r = bB.firstChild.getBoundingClientRect(); mi.n = Math.max(1, Math.min(mi.max, Math.round(1 + (cx - r.left) / r.width * (mi.max - 1)))); } bB.style.setProperty('--f', mi.max > 1 ? (mi.n - 1) / (mi.max - 1) : 1); txt(bL, mi.max > 1 ? `Largar ${mi.n}` : 'Largar'); txt(bB.lastChild, `${mi.n} de ${mi.max}`);
    if (bt[1]) { fechaMenu(); return null; } if (bt[0] && q !== 'barra') { const { de, n } = mi; fechaMenu(); if (q === 'usar') return { usar: de }; if (q === 'largar') return { larga: de, n }; } return null;
  }
  function abreMenu(de, e) { const max = +(e.dataset.n || 1), usa = de.startsWith('slot:'); mi = { de, max, n: max, puxa: false }; menuI.children[0].hidden = !usa; menuI.children[2].hidden = max < 2; menuI.classList.add('on'); const w = menuI.offsetWidth, h = menuI.offsetHeight; menuI.style.transform = `translate(${Math.min(innerWidth - w - 8, cx + 4)}px,${Math.min(innerHeight - h - 8, cy + 4)}px)`; mostraEfeitos(null); }
  const divide = el('h-divide', raiz, '<b></b><i><u></u></i><span>Mexa o mouse para escolher · clique: largar · direito: cancelar</span>'); let barra = null; const fechaBarra = () => { barra = null; divide.classList.remove('on'); }; divide.style.zIndex = 8;
  function arrasta(dx, dy, bt, seg, ctrl) {
    if (ficha._h) return null; if (!aberta) { aberta = true; cx = innerWidth / 2; cy = innerHeight * .7; } cx = Math.max(4, Math.min(innerWidth - 8, cx + dx)); cy = Math.max(4, Math.min(innerHeight - 8, cy + dy)); cursor.style.transform = `translate(${cx}px,${cy}px)`;
    if (barra) { // Ctrl + direito: o mouse escolhe quanto largar
      const r = divide.children[1].getBoundingClientRect(); barra.f = Math.max(0, Math.min(1, barra.f + dx / r.width)); const n = Math.max(1, Math.round(1 + barra.f * (barra.max - 1))); divide.style.setProperty('--f', barra.max > 1 ? (n - 1) / (barra.max - 1) : 1); txt(divide.children[0], `Largar ${n} de ${barra.max}`); if (bt[1]) fechaBarra(); else if (bt[0]) { const de = barra.de; fechaBarra(); return { larga: de, n }; } return null; }
    if (mi) return passoMenu(bt, seg); const clique = bt[0] || bt[1]; let q = null; for (const e of ficha.querySelectorAll('[data-pega]')) { const r = e.getBoundingClientRect(), on = cx > r.left && cx < r.right && cy > r.top && cy < r.bottom; if (on) q = e.dataset.pega; e.classList.toggle('alvo', on); e.classList.toggle('pego', pega?.i === e.dataset.pega); }
    mostraEfeitos(pega || !q ? null : q); const fr = ficha.firstElementChild.getBoundingClientRect(), fora = cx < fr.left || cx > fr.right || cy < fr.top || cy > fr.bottom; ficha.classList.toggle('largando', !!pega && fora);
    if (clique && q !== null && !pega) { pega = { i: q, d: bt[1] ? 1 : 0, x: cx, y: cy }; const u = cursor.lastChild; u.textContent = ''; const o = ficha.querySelector(`[data-pega="${q}"]`), c = o.querySelector('canvas'), v = o.querySelector('svg'); if (c) { const n = canvas('', u, c.width, c.height); n.getContext('2d').drawImage(c, 0, 0); } else if (v) u.append(v.cloneNode(true)); }
    if (pega && !seg[pega.d]) { const de = pega.i, d = pega.d, s = 'slot:', parado = Math.hypot(cx - pega.x, cy - pega.y) < 14; pega = null; cursor.lastChild.textContent = ''; ficha.classList.remove('largando'); if (d && parado && !fora) { const e = ficha.querySelector(`[data-pega="${de}"]`); if (e && !e.classList.contains('vazia')) abreMenu(de, e); return null; } if (fora) { const e = ficha.querySelector(`[data-pega="${de}"]`), max = +(e?.dataset.n || 1); if (d && ctrl && max > 1) { barra = { de, max, f: .5 }; divide.classList.add('on'); return null; } return { larga: de, n: d ? Math.max(1, Math.floor(max / 2)) : max }; } if (q && q !== de && de.startsWith(s) && q.startsWith(s)) return { troca: [+de.slice(5), +q.slice(5)] }; } return null;
  }
  // passar o mouse num item do inventário mostra os efeitos dele
  function mostraEfeitos(q) {
    const e = ficha.querySelector('.efs'); if (!e) return; const [t, n] = (q || '').split(':'), f = fichaD, it = t === 'arma' ? f.armas[n] : t === 'gear' ? f.gear[n] : t === 'slot' && f.slots[n]?.arma != null ? f.armas[f.slots[n].arma] : null;
    if (e._q !== q) { e._q = q; e.classList.toggle('on', !!it); if (it) { e.style.setProperty('--c', it.cor); e.innerHTML = `<b>${it.nome}</b><em>${it.rar}</em>${it.ef.length ? it.ef.map(([i, n, x]) => `<p>${ic(i)}<span>${n}<small>${x}</small></span></p>`).join('') : '<p>Sem efeitos</p>'}`; } }
    if (it) { const w = e.offsetWidth, h = e.offsetHeight; e.style.transform = `translate(${cx + 26 + w > innerWidth ? cx - w - 12 : cx + 26}px,${Math.max(8, Math.min(innerHeight - h - 8, cy - h / 2))}px)`; }
  }
  let fichaD = null;
  function abrirFicha(f) {
    fichaD = f;
    const ft = q => `<i class="ft" data-f="${q}"></i>`, F = [f.foto, ...f.armas.map(a => a.foto), ...f.gear.map(g => g.foto)], ob = v => String(v).replace(/[<&]/g, c => c === '<' ? '&lt;' : '&amp;');
    ficha.innerHTML = `<div class="fi"><header><h2>INVENTÁRIO</h2><span><kbd>${f.tecla}</kbd> fechar</span></header><section class="p">${ft(0)}<b>${ob(f.nome)}</b><em>${f.hp} de vida  ·  ${f.abates} abate${f.abates === 1 ? '' : 's'}</em></section>
      <section class="a"><h3>ARMAS</h3>${f.armas.map((a, i) => a.vazio ? `<div class="arma vazia"><span>${a.vazio}: vazio</span></div>` : `<div class="arma" data-pega="arma:${i}">${ft(1 + i)}<div><b style="color:${a.cor}">${a.nome}<em>${a.rar}</em></b><small>Munição ${a.mun}</small>${a.bonus ? `<small class="ef">${a.bonus}</small>` : ''}</div><dl><dt>Dano</dt><dd>${a.dano}</dd><dt>Cabeça</dt><dd>${a.cabeca}</dd><dt>Tiros/s</dt><dd>${a.cad}</dd></dl></div>`).join('')}
      <h3>MUNIÇÃO</h3><div class="mu">${f.mun.map(m => `<div class="${m.n ? '' : 'vazia'}" ${m.n ? `data-pega="mun:${m.id}" data-n="${m.n}"` : ''}>${ft(F.push(m.foto) - 1)}<span><b>${m.n}<small> / ${m.max}</small></b><small>${m.nome}</small></span></div>`).join('')}</div>
      <h3>EQUIPAMENTO</h3><div class="eq">${f.gear.map((g, i) => `<div class="${g.txt ? '' : 'vazia'}" ${g.txt ? `data-pega="gear:${i}"` : ''}>${g.foto ? ft(4 + i) : ic(g.ic)}<b style="color:${g.cor || 'inherit'}">${g.txt ? g.nome : g.tipo}</b>${g.rar ? `<em style="color:${g.cor}">${g.rar}</em>` : ''}<small>${g.txt ? (g.ef || []).map(([i, n]) => `<span>${ic(i)}${n.split(' ')[0]}</span>`).join('') : 'vazio'}</small></div>`).join('')}</div></section>
      <section class="t"><h3>EFEITOS ATIVOS</h3>${f.tot.map(([i, n, v, x]) => `<p class="${v ? 'on' : ''}">${ic(i)}<span>${n}<small>${x}</small></span><b>+${v}%</b></p>`).join('')}</section>
      <section class="s"><h3>BARRA DE ITENS<small>Arraste para trocar de lugar ou para fora e largue no chão  ·  botão direito: usar ou largar</small></h3><div>${f.slots.map((s, i) => `<div data-pega="slot:${i}" data-n="${s.n || 1}" class="${s.q ? '' : 'vazia'}"><kbd>${s.tecla}</kbd><u>${s.foto ? ft(F.push(s.foto) - 1) : s.id ? item(s.id) : ''}</u><b>${s.nome}</b><small>${s.txt}</small></div>`).join('')}</div></section></div>`; el('efs', ficha); ficha.append(cursor);
    for (const e of ficha.querySelectorAll('.ft')) { const c = F[+e.dataset.f]; if (c) { const q = canvas('', e, c.width, c.height); q.getContext('2d').drawImage(c, 0, 0); } }
  }

  function abrirPlacar(p) {
    const ob = v => String(v).replace(/[<&]/g, c => c === '<' ? '&lt;' : '&amp;'), num = (n, t) => `<div><b>${n}</b><span>${t}</span></div>`, V = p.L.filter(b => b.v), M = p.L.filter(b => !b.v);
    const linha = b => `<p class="${b.eu ? 'eu' : ''} ${b.g ? 'g' : ''}"><u>${b.v ? '' : b.p ? b.p + 'º' : '-'}</u><b>${b.g ? '<i>★</i>' : ''}${ob(b.nome)}</b>${b.eu ? '<small>você</small>' : b.vendo ? '<small>assistindo</small>' : b.st === 'caido' ? '<small>caído</small>' : b.st === 'sumiu' ? '<small>sumiu</small>' : b.st === 'duelo' ? '<small>no duelo</small>' : ''}<em>${b.abates || ''}</em></p>`;
    placar.innerHTML = `<header><h2>PLACAR</h2><span>${p.grupo ? `<i>★</i> ${p.grupo}   ·   ` : ''}<kbd>${p.tecla}</kbd> fechar</span></header><div class="nu">${num(p.vivos, `de ${p.total} ainda vivos`)}${num(p.abates, p.abates === 1 ? 'abate seu' : 'abates seus')}${num(p.assist, p.assist === 1 ? 'assistência' : 'assistências')}${num(p.dano, 'de dano causado')}${p.posicao ? num(p.posicao + 'º', 'lugar') : ''}</div>
      <div class="co"><section class="vi"><h3>VIVOS  ·  ${V.length}</h3><div>${V.map(linha).join('')}</div></section><section class="mo"><h3>MORTOS  ·  ${M.length}</h3><div>${M.map(linha).join('')}</div></section></div>`;
  }

  function update(s, dt = .016) {
    if (premioT > 0 && (premioT -= dt) <= 0) premio.classList.remove('on');
    const H = settings.hud, agora = performance.now();
    est(base, '--e', String(H.escala));
    ver(mini, H.minimapa); ver(bus, H.bussola); ver(buffs, H.buffs); ver(fps, H.fps && s.fps != null);
    if (H.minimapa && !mapaAberto && agora - ultMini >= 33) { ultMini = agora; minimapa(s); }
    const pgs = H.bussola ? (s.marcas || []).filter(m => m.tipo === 'ping') : [], pk = pgs.map(p => `${Math.round(Math.hypot(p.x - s.x, p.z - s.z))},${Math.round(p.x)}`).join(); if (H.bussola && (Math.abs(s.yaw - ultYaw) > .004 || pk !== ultP)) { ultYaw = s.yaw; ultP = pk; bussola(s.yaw, pgs, s); }
    ver(cam, s.cam); if (s.cam) txt(cam, s.cam);
    txt(vivos, String(s.vivos ?? 0)); txt(abates, String(s.abates ?? 0));
    if (H.fps && s.fps != null) txt(fps, Math.round(s.fps) + ' FPS');

    const p = Math.max(0, Math.min(1, s.hp / (s.maxHp || 100))) * 100;
    for (const i of vida.children[1].children) est(i, 'width', p.toFixed(1) + '%');
    est(vida.children[1], '--c', p > 50 ? '#4fc33c' : p > 25 ? '#e0a82a' : '#d8442c'); txt(vida.lastChild, String(Math.ceil(s.hp)));
    est(folego.children[1].firstChild, 'width', Math.round(Math.max(0, Math.min(1, s.stam > 1 ? s.stam / 100 : s.stam)) * 100) + '%');
    est(folego.children[1].lastChild, 'width', Math.round((s.agua || 0) * 100) + '%');
    ver(cav, s.montado);
    if (s.montado) { { const [v, f] = cav.children[1].children, m = s.montado; est(v.firstChild, 'width', Math.round(Math.max(0, Math.min(100, m.hp))) + '%'); ver(f, m.fol !== null); if (m.fol !== null) { est(f.firstChild, 'width', Math.round(m.fol * 100) + '%'); est(f.lastChild, 'width', Math.round(m.extra * 100) + '%'); f.classList.toggle('baixo', m.fol < .25); } } txt(cav.lastChild, s.montado.txt || ''); }

    let ativo = null;
    for (let i = 0; i < 7; i++) {
      const sl = s.slots?.[i], e = slots[i]; ver(e, s.slots?.length); arte(e, sl); const ag = e.lastChild; ver(ag, sl?.cheio !== undefined); if (sl?.cheio !== undefined) { est(ag.firstChild, 'width', Math.round(sl.cheio * 100) + '%'); est(ag.firstChild, 'background', sl.cheio < .34 ? '#e0683a' : '#58b9d6'); }
      const q = sl?.qtd ?? sl?.municao; txt(e.q, sl && q != null ? String(q) : '');
      if (e._on !== !!sl?.ativo) e.classList.toggle('on', e._on = !!sl?.ativo);
      if (sl?.ativo) ativo = sl;
    }
    ver(municao, ativo);
    if (ativo) { txt(municao.children[0], ativo.municao != null ? String(ativo.municao) : ''); txt(municao.children[1], ativo.reserva != null ? '/ ' + ativo.reserva : ''); txt(municao.children[2], ativo.nome || ''); }

    const bf = (s.bonus || []).join('|'); if (mudou('buffs', bf)) buffs.innerHTML = (s.bonus || []).map(([i, v, n]) => `<div title="${n}">${ic(i)}</div>`).join('');

    const z = s.zona; ver(zona, z && z.tempo != null);
    if (z && z.tempo != null) { txt(zona, (z.fechando ? 'Chuva fechando ' : 'Chuva avança em ') + tempo(z.tempo)); if (zona._f !== !!z.fechando) zona.classList.toggle('alerta', zona._f = !!z.fechando); }

    const eq = (s.equipe || []).map(m => `${m.nome}|${Math.round(m.hp)}|${m.estado || ''}`).join();
    if (mudou('equipe', eq)) { equipe.textContent = ''; for (const m of s.equipe || []) { const e = el('h-membro', equipe, '<span></span><div class="h-barra"><i></i></div>'); e.firstChild.textContent = m.nome + (m.estado ? ' · ' + m.estado : ''); e.querySelector('i').style.width = Math.max(0, Math.min(100, m.hp)) + '%'; } }

    const a = s.acao; ver(acao, a);
    if (a) {
      const n = a.nome || '';
      if (mudou('acao', n)) { acao.querySelector('.ic').outerHTML = ic(/cur|band/i.test(n) ? 'mais' : /recarr/i.test(n) ? 'revolver' : /levant/i.test(n) ? 'maos' : /bife/i.test(n) ? 'bife' : 'gota'); acao.children[1].textContent = n; }
      est(anelArco, 'stroke-dasharray', `${Math.round(a.p * 100)} 100`);
      est(acao.children[2].firstChild, 'width', Math.round(a.p * 100) + '%'); txt(acao.children[3], a.seg != null ? a.seg.toFixed(1) + 's' : '');
    }
    { const v = s.item, f = v ? v.nome + v.rar + v.linhas.join() : ''; if (mudou('visto', f)) { visto.style.setProperty('--c', v?.cor || '#fff'); visto.innerHTML = v ? `<b>${v.nome}</b>${v.rar ? `<i>${v.rar}</i>` : ''}${v.linhas.map(l => `<span>${l}</span>`).join('')}` : ''; } ver(visto, !!v); }
    const d = s.dica; ver(dica, d && H.dicas); dica.classList.toggle('mapa', s.cam === 'MAPA ABERTO');
    if (d && H.dicas) { ver(dica.firstChild, d.tecla); txt(dica.firstChild, d.tecla || ''); txt(dica.lastChild, d.txt); }
    ver(choque, s.choque); if (s.choque) { txt(choque.querySelector('b'), ({ fogo: 'QUEIMANDO ', azul: 'ELETRIZADO ', gelo: 'CONGELADO ', agua: 'AFOGANDO ' }[s.choK] || 'AMALDIÇOADO ') + s.choque + ' s'); if (choque.dataset.k !== s.choK) { choque.dataset.k = s.choK; choque.querySelector('span').textContent = s.choK === 'gelo' ? '10% mais lento' : s.choK === 'agua' ? 'Tudo 20% mais lento, -1 de vida a cada 2 s' : '-1 de vida a cada 2 s'; } } ver(missao, s.missao); if (s.missao && missao.dataset.l !== String(!!s.missao.lobo)) { missao.dataset.l = !!s.missao.lobo; missao.querySelector('small').textContent = s.missao.lobo ? 'LOBOS' : 'ALIENÍGENAS'; } if (s.missao && mudou('missao', s.missao.n)) { missao.querySelector('b').textContent = `${s.missao.n} / ${s.missao.de}`; missao.querySelector('i').style.width = s.missao.n / s.missao.de * 100 + '%'; if (s.missao.n) animar(missao, [{ transform: 'translateX(-50%) scale(1.14)' }, { transform: 'translateX(-50%) scale(1)' }], 220); }
    { // véu: escurece na abdução, clareia na volta; a vista embaça quando a agulha pega
      const br = Math.min(1, s.branco || 0), a = Math.max(s.preto || 0, br), t = Math.round((s.turvo || 0) * 20) / 20, su = s.susto || 0, ch = s.chT || 0, k = ch.toFixed(1) + a.toFixed(2) + br.toFixed(2) + t + su.toFixed(1); if (k !== veuK) { veuK = k; const claro = br > .01 && !(s.preto > .5); veu.hidden = a < .01 && !t && su < .05 && ch < .05; veu.style.background = claro ? `rgba(200,255,214,${a})` : `rgba(0,0,0,${a})`; veu.style.boxShadow = t ? `inset 0 0 ${18 * Math.min(1, t)}rem ${8 * Math.min(1, t)}rem rgba(0,6,3,.9)` : ch > .05 ? `inset 0 0 10rem 1.5rem rgba(${{ fogo: '255,110,20', azul: '70,150,255', gelo: '150,220,255', agua: '40,150,190' }[s.choK] || '50,235,110'},${(ch * .55 * (.6 + Math.random() * .4)).toFixed(2)})` : su > .05 ? `inset 0 0 9rem 1.5rem rgba(150,10,0,${(su * .45).toFixed(2)})` : ''; (tela ||= document.querySelector('#jogo')).style.filter = t ? `blur(${(t * 9).toFixed(1)}px) saturate(${(1 - Math.min(1, t) * .5).toFixed(2)})` : ''; } }
    ver(duelo, s.duelo); if (s.duelo) { txt(duelo, s.duelo.texto); if (mudou('duelo', s.duelo.texto)) { duelo.classList.toggle('n', !!s.duelo.n); if (s.duelo.n) animar(duelo, [{ transform: 'translateX(-50%) scale(1.7)', opacity: 0 }, { transform: 'translateX(-50%) scale(1)', opacity: 1 }], 260); } }
    ver(telando, s.telando); if (s.telando) txt(telando, 'Assistindo ' + s.telando);
    if (avisoT > 0 && (avisoT -= dt) <= 0) aviso.classList.remove('on');

    ver(bino, s.bino); if (s.bino) txt(bino.lastChild, s.bino + '×');
    const m = s.mira || { visivel: false, abre: 0 }; ver(mira, m.visivel && !mapaAberto); ver(nomeAlvo, m.alvo); if (m.alvo) txt(nomeAlvo, m.alvo);
    if (m.visivel) {
      const cfg = m.alvo ? { ...settings.mira, cor: '#ff2f22', opacidade: 1 } : settings.mira, ab = Math.round(Math.max(0, Math.min(1, m.abre)) * 40) / 40, k = `${ab}|${cfg.estilo}|${cfg.cor}|${cfg.tamanho}|${cfg.abertura}|${cfg.espessura}|${cfg.ponto}|${cfg.contorno}|${cfg.opacidade}`;
      if (k !== chaveMira) { chaveMira = k; rx.clearRect(0, 0, 120, 120); desenharMira(rx, 60, 60, cfg, ab); }
    }
    ver(placar, s.placar); if (s.placar) { const k = JSON.stringify(s.placar); if (mudou('placar', k)) abrirPlacar(s.placar); }
    ver(ficha, s.ficha); if (!s.ficha && barra) fechaBarra(); if (!s.ficha && mi) fechaMenu(); pintaLoja(s); if (s.ficha) { const f = s.ficha, k = JSON.stringify(f, (q, v) => q === 'foto' ? undefined : v); if (mudou('ficha', k)) abrirFicha(f); } else { assinatura.ficha = ''; aberta = false; pega = null; cursor.lastChild.textContent = ''; }
    ver(fora, s.fora); if (s.fora) txt(fora.lastChild, `Dano da chuva: -${s.fora}/s`);
    if (chuva._on !== !!s.fora) chuva.classList.toggle('on', chuva._on = !!s.fora);
    est(sangue, 'opacity', p >= 35 || s.hp <= 0 ? '0' : p > 15 ? (.12 + (35 - p) / 20 * .3).toFixed(2) : (.86 + .14 * Math.sin(agora / 170)).toFixed(2));
    for (let i = 0; i < rotulos.length; i++) { const q = s.nomes?.[i], e = rotulos[i]; ver(e, q); if (q) { txt(e.firstChild, q.t); txt(e.lastChild, q.sub || ''); est(e, 'color', q.cor || '#fff'); est(e, 'transform', `translate(${q.x | 0}px,${q.y | 0}px) translate(-50%,-100%)`); est(e, 'opacity', String(q.a ?? 1)); } }
  }

  // mostra tudo por um instante, quase transparente, enquanto o mapa da abertura cobre a tela: o navegador só prepara a pintura de cada peça no primeiro uso
  function ensaio() { setTimeout(() => { // espera o primeiro quadro, que esconde o que não está em uso
    if (raiz.hidden) return; const L = [cav, acao, visto, dica, fora, duelo, telando, zona, nomeAlvo, mira, municao].map(e => [e, e.hidden]), D = [...danos, marca, ...nums, sangue, chuva, aviso, premio], T = [[duelo, 'DUELO'], [telando, 'Assistindo'], [zona, '0:00'], [nomeAlvo, 'Nome']].filter(([e]) => !e.textContent); raiz.classList.add('ensaio'); for (const [e] of L) e.hidden = false; for (const [e, t] of T) e.textContent = t;
    const C = ['', ' cabeca', ' cura', ' chuva']; nums.forEach((n, i) => { n.textContent = '-' + 1234567890 * (i + 1) % 1e4; n.className = 'h-num' + C[i % 4]; n.style.left = n.style.top = '50%'; }); premio.children[0].innerHTML = '<span class="moeda">★</span>'; for (const e of D) e.style.opacity = 1; const F = Object.keys(ITENS).map((n, i) => { const e = el('h-kill' + (i % 2 ? ' meu' : ''), feed, '<b>Nome</b><i></i><b>Nome</b>'); e.children[1].innerHTML = item(n); return e; });
    setTimeout(() => { raiz.classList.remove('ensaio'); for (const [e, h] of L) e.hidden = e._h ?? h; for (const [e] of T) e.textContent = e._t ?? ''; for (const e of D) e.style.opacity = e === sangue ? e._opacity ?? '' : ''; for (const n of nums) n.textContent = ''; for (const e of F) e.remove(); }, 700);
  }, 150); }

  return {
    arrasta, ensaio,
    show(b) { raiz.hidden = !b; if (!b) { this.mapa(false); veu.hidden = true; veuK = ''; if (tela) tela.style.filter = ''; ultYaw = 9; for (const e of rotulos) ver(e, false); feed.textContent = ''; aviso.classList.remove('on'); premio.classList.remove('on'); ver(ficha, false); assinatura.ficha = ''; } document.body.classList.toggle('emjogo', !!b); },
    update,
    killfeed(quem, vitima, arma, meu) {
      const e = el('h-kill' + (meu ? ' meu' : ''), feed, '<b></b><i></i><b></b>'); e.children[0].textContent = quem || ''; e.children[2].textContent = vitima;
      const n = String(arma || '').replace(/_rar.$/, ''); e.children[1].innerHTML = ITENS[n] ? item(n) : ic('caveira');
      while (feed.children.length > 5) feed.firstChild.remove(); setTimeout(() => e.remove(), 5500);
    },
    lojaMouse, aviso(titulo, sub = '', segundos = 3) { aviso.children[0].textContent = titulo; aviso.children[1].textContent = sub; aviso.classList.add('on'); avisoT = segundos; },
    // moedas ganhas no abate
    premio(texto) { premio.children[0].innerHTML = '<span class="moeda">★</span>'; premio.children[1].textContent = 'ABATE'; premio.children[2].textContent = texto; premio.className = 'h-premio on'; premioT = 2.2; },
    // anguloRel em radianos: 0 = de frente, positivo = pela direita
    dano(ang) { if (!settings.hud.dano) return; const e = danos[iDano++ % 4]; animar(e, [{ opacity: 1, transform: `rotate(${ang}rad)` }, { opacity: 0, transform: `rotate(${ang}rad)` }], 1100); },
    acerto(cabeca, valor, x, y, matou) {
      marca.className = 'h-acerto' + (matou ? ' matou' : cabeca ? ' cabeca' : ''); animar(marca, [{ opacity: 1, transform: 'scale(1.4)' }, { opacity: 1, transform: 'scale(1)', offset: .4 }, { opacity: 0, transform: 'scale(1)' }], 380);
      if (!valor || x == null) return;
      const n = nums[iNum++ % nums.length]; n.textContent = (valor > 0 ? '' : '+') + Math.round(Math.abs(valor)); n.className = 'h-num' + (valor < 0 ? ' cura' : cabeca ? ' cabeca' : ''); n.style.left = x + 'px'; n.style.top = y + 'px';
      animar(n, [{ opacity: 1, transform: 'translate(-50%,-50%)' }, { opacity: 0, transform: 'translate(-50%,-220%)' }], 800);
    },
    // dano da chuva: número verde flutuando perto do personagem
    chuva(v) { const n = nums[iNum++ % nums.length]; n.textContent = '-' + v; n.className = 'h-num chuva'; n.style.left = innerWidth / 2 + (Math.random() - .5) * 160 + 'px'; n.style.top = innerHeight * .55 + 'px'; animar(n, [{ opacity: 1, transform: 'translate(-50%,-50%)' }, { opacity: 0, transform: 'translate(-50%,-260%)' }], 1000); },
    mapa(b) { mapaAberto = !!b; mini.style.visibility = b ? 'hidden' : ''; },
  };
}
