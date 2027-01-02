// Menus: login, principal, jogar, amigos, loja, configurações, pausa, resultado, carregando.
import { account, catalogo } from './account.js';
import { settings, saveSettings, DEF, PRESETS } from './settings.js';
import { VERSION, BUILD, HATS, JACKETS, SIMB, ofertaAtual, faltaOferta, REVOLVERS, GEAR, PACKS, CHARS, RAR, RARC, MAXLV, PREMIO_NIVEL, MOEDAS_ABATE, levelOf } from './data.js';
import { ic } from './icons.js';
import { desenharMira } from './hud.js';

const esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const logo = (cls = '') => `<div class="logo ${cls}" aria-label="Faroeste Battle Royale"><svg viewBox="0 0 240 128">
<g fill="none" stroke="#c89a5c" stroke-width="1.5"><path d="M50 18h56M134 18h56M30 114h76M134 114h76"/></g>
<path fill="#e6c48e" d="M120 2l4.700 12.500 13.300.600-10.400 8.300 3.600 12.800L120 28.900l-11.200 7.300 3.600-12.800L102 15.100l13.300-.600z"/>
<path fill="#c89a5c" d="M120 107l2 5 5.500.300-4.300 3.400 1.500 5.300-4.700-3-4.700 3 1.500-5.300-4.300-3.400 5.500-.300z"/>
<text x="120" y="80" text-anchor="middle" class="l1" textLength="230" lengthAdjust="spacingAndGlyphs">FAROESTE</text>
<text x="120" y="102" text-anchor="middle" class="l2" textLength="188" lengthAdjust="spacing">BATTLE ROYALE</text></svg><span class="beta">BETA</span></div>`;
const pc = l => l.lv < MAXLV ? Math.min(99, Math.floor(l.xp / l.need * 100)) : 100; // quanto falta para upar
const moeda = '<i class="moeda">★</i>';
const filete = '<div class="filete"><span>★</span></div>';
// Teclado ABNT2: [código, largura em unidades]
const FILAS = [
  [['Escape', 1], ['Backquote', 1], ...[...'1234567890'].map(n => ['Digit' + n, 1]), ['Minus', 1], ['Equal', 1], ['Backspace', 1]],
  [['Tab', 1.5], ...[...'QWERTYUIOP'].map(l => ['Key' + l, 1]), ['BracketLeft', 1], ['BracketRight', 1], ['Enter', 1.5]],
  [['CapsLock', 1.8], ...[...'ASDFGHJKL'].map(l => ['Key' + l, 1]), ['Semicolon', 1], ['Quote', 1], ['Backslash', 1], ['', 1.2]],
  [['ShiftLeft', 1.3], ['IntlBackslash', 1], ...[...'ZXCVBNM'].map(l => ['Key' + l, 1]), ['Comma', 1], ['Period', 1], ['Slash', 1], ['IntlRo', 1], ['ShiftRight', 1.7]],
  [['ControlLeft', 1.5], ['', 1.1], ['AltLeft', 1.2], ['Space', 5.2], ['AltRight', 1.2], ['ControlRight', 1.3], ['ArrowLeft', .875], ['ArrowUp', .875], ['ArrowDown', .875], ['ArrowRight', .875]],
];
const CURTO = { frente: 'Frente', tras: 'Trás', esq: 'Esq.', dir: 'Dir.', correr: 'Correr', pular: 'Pular', agachar: 'Agachar', usar: 'Usar', recarregar: 'Recar.', cavalo: 'Cavalo', espora: 'Galope', empinar: 'Empinar', arma1: 'Espaço 1', arma2: 'Espaço 2', arma3: 'Espaço 3', dinamite: 'Dinam', cantil: 'Cantil', bandagem: 'Band.', bife: 'Bife', mapa: 'Mapa', inventario: 'Itens', largar: 'Largar', alimentar: 'Alim.', escovar: 'Escovar', faca: 'Faca', binoculo: 'Binóc.', lampiao: 'Lampião' };
const PROIBIDA = c => !c || c === 'Escape' || /^F\d|^Meta|^OS|^ContextMenu|^PrintScreen|^Audio|^Media|^Browser/.test(c);
const TEC = { frente: 'Andar para frente', tras: 'Andar para trás', esq: 'Andar para a esquerda', dir: 'Andar para a direita', correr: 'Correr', pular: 'Pular', agachar: 'Agachar', usar: 'Usar / pegar', recarregar: 'Recarregar', cavalo: 'Chamar / montar cavalo', espora: 'Apressar o cavalo', empinar: 'Empinar o cavalo', arma1: 'Espaço 1', arma2: 'Espaço 2', arma3: 'Espaço 3', dinamite: 'Espaço 4 (dinamite)', cantil: 'Espaço 5 (cantil)', bandagem: 'Espaço 6 (bandagem)', bife: 'Espaço 7 (bife)', mapa: 'Mapa', inventario: 'Inventário / placar', largar: 'Largar o item da mão', alimentar: 'Alimentar o cavalo (feno)', escovar: 'Escovar o cavalo', faca: 'Puxar / guardar a faca', binoculo: 'Binóculo', lampiao: 'Lampião: acender / apagar' };
export const nomeTecla = c => ({ Space: 'Espaço', ShiftLeft: 'Shift', ShiftRight: 'Shift dir.', ControlLeft: 'Ctrl', ControlRight: 'Ctrl dir.', AltLeft: 'Alt', AltRight: 'Alt Gr', Backspace: '←', Minus: '-', Equal: '=', BracketLeft: '´', BracketRight: '[', Backslash: ']', Semicolon: 'Ç', Quote: '~', Comma: ',', Period: '.', Slash: ';', IntlRo: '/', IntlBackslash: '\\', Escape: 'Esc', Tab: 'Tab', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', CapsLock: 'Caps', Enter: 'Enter', Backquote: "'", Mouse4: 'Mouse lateral 1', Mouse5: 'Mouse lateral 2' })[c] || c.replace(/^Key|^Digit/, '').replace('Numpad', 'Num ');

export function initMenu(hooks = {}) {
  const ui = document.getElementById('ui');
  const som = n => hooks.som?.(n);
  ui.innerHTML = '<div class="tela"></div><div class="camada modal" hidden></div><div class="camada carreg" hidden></div><div class="aviso-t"></div>';
  const [raiz, modalEl, carregEl, toastEl] = ui.children;
  const tempoLoja = () => { const m = Math.ceil(faltaOferta() / 6e4); return `${m / 60 | 0} h ${m % 60} min`; };
  let atual = null, anterior = 'menu', abaLoja = 'chapeus', abaCfg = 'conta', selItem = null, capturando = null, abriuEm = 0, sala = null, ultRes = null, toastT = 0, pedindo = false;
  let trocou = false; const fezTreino = () => { try { return !!localStorage.getItem('faroeste.treino'); } catch { return true; } };
  let listaAmigos = null, modoLogin = 'entrar', dentro = false;
  const op = { tipo: 'solo', modo: 'solo', jogadores: 40, bots: 'completar', dif: 'medio', ctrl: true }; let criando = false;
  const $ = s => raiz.querySelector(s), $$ = s => [...raiz.querySelectorAll(s)];

  // aba aberta há tempo continua no jogo antigo: avisa quando sai versão nova e troca os arquivos guardados
  let novaVersao = '';
  const verVersao = async () => { try { const v = (await (await fetch('versao.txt', { cache: 'no-store' })).text()).trim(); const m = /^(v\d+\.\d+) (\d+)$/.exec(v), nv = m && (m[1] !== VERSION ? m[1] : `${m[1]}.${m[2]}`); if (m && +m[2] > BUILD && nv !== novaVersao) { novaVersao = nv; if (atual === 'menu') render(true); } } catch { } };
  setTimeout(verVersao, 3000); setInterval(() => { if (atual) verVersao(); }, 120000);
  const renovar = async () => { const L = new Set([location.href.split(/[?#]/)[0], ...performance.getEntriesByType('resource').map(r => r.name).filter(u => u.startsWith(location.origin) && /\.(m?js|css|bin)$/.test(u))]); await Promise.allSettled([...L].map(u => fetch(u, { cache: 'reload' }))); location.reload(); };
  function toast(t) { toastEl.textContent = t; toastEl.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('on'), 3200); }
  async function tentar(f, ok) {
    if (pedindo) return false; pedindo = true; ui.classList.add('ocupado');
    try { await f(); if (ok) toast(ok); return true; }
    catch (e) { som('erro'); toast(e?.message || 'Algo deu errado.'); return false; }
    finally { pedindo = false; ui.classList.remove('ocupado'); }
  }
  function confirmar(titulo, texto, sim = 'Confirmar', nao = 'Cancelar') {
    return new Promise(res => {
      const antes = document.activeElement;
      modalEl.innerHTML = `<div class="caixa painel">${filete}<h2>${esc(titulo)}</h2><p>${esc(texto)}</p><div class="linha"><button class="bt" data-r="0">${esc(nao)}</button><button class="bt ouro" data-r="1">${esc(sim)}</button></div></div>`;
      modalEl.hidden = false;
      modalEl.fechar = r => { modalEl.hidden = true; modalEl.fechar = null; antes?.focus?.(); res(r); };
      modalEl.querySelectorAll('button').forEach(b => b.onclick = () => { som('clique'); modalEl.fechar?.(b.dataset.r === '1'); });
      modalEl.querySelector('[data-r="1"]').focus();
    });
  }

  // ---------- moldura ----------
  const versao = `PC <u>•</u> ${VERSION}`;
  const lado = nome => `<div class="canto">${logo()}${nome ? `<div class="secao">${nome}</div>` : ''}<div class="versao">${versao}</div></div>`;
  const dicas = (...l) => l.map(([k, t]) => `<span><kbd>${k}</kbd>${t}</span>`).join('');
  const painel = (cls, titulo, sub, extra, corpo, rodape) => `${lado(titulo)}<section class="painel grande ${cls}">
    <header><div><h1>${titulo}</h1><p>${sub}</p></div><div class="topo">${extra}<button class="bt voltar" data-a="voltar">${ic('voltar')}Voltar</button></div></header>
    <div class="corpo">${corpo}</div><footer><div class="dicas">${dicas(['ESC', 'Voltar'])}</div><div class="acoes">${rodape}</div></footer></section>`;

  // ---------- telas ----------
  const campo = (nome, rotulo, ico, tipo, dica, auto) => `<label class="campo"><span>${rotulo}</span><div class="caixa-in">${ic(ico)}<input name="${nome}" type="${tipo}" placeholder="${dica}" autocomplete="${auto}" spellcheck="false" maxlength="${tipo === 'password' ? 72 : 120}">${tipo === 'password' ? `<button type="button" class="olho" data-a="olho" aria-label="Mostrar senha">${ic('olho')}</button>` : ''}</div></label>`;
  function quadroTeclas() {
    const dono = {}; for (const k in TEC) (dono[settings.teclas[k]] ||= []).push(k); const c = capturando;
    return `<p class="nota guia">${c ? `<b>${TEC[c]}:</b> aperte a nova tecla ou um botão lateral do mouse, ou clique no desenho. ESC cancela.` : 'Clique numa ação ou numa tecla dourada para trocar. Aperte qualquer tecla para ver onde ela fica.'}</p>
    <div class="teclado ${c ? 'pedindo' : ''}"><div class="fileiras">${FILAS.map(f => `<div>${f.map(([k, w]) => { const d = dono[k] || []; return `<button style="flex:${w} 1 0" class="${d.length ? 'usada' : ''} ${c && d.includes(c) ? 'ouvindo' : ''}" ${k ? `data-a="noTeclado" data-v="${k}" title="${nomeTecla(k)}${d.length ? ': ' + d.map(x => TEC[x]).join(' e ') : ''}"` : ''} ${!k || k === 'Escape' ? 'disabled' : ''}><b>${k ? nomeTecla(k).replace(' dir.', '') : ''}</b>${d.length ? `<small>${CURTO[d[0]]}</small>` : ''}</button>`; }).join('')}</div>`).join('')}</div>
    <div class="rato"><svg viewBox="0 0 60 92"><path class="fundo" d="M30 2C13 2 4 13 4 30v30c0 18 10 30 26 30s26-12 26-30V30C56 13 47 2 30 2Z"/><path d="M4 36h52M30 2v34"/><rect x="26" y="12" width="8" height="15" rx="4"/></svg><p><b>Esquerdo</b> Atirar</p><p><b>Direito</b> Mirar</p><p><b>Roda</b> Trocar arma</p>${[['Mouse4', 'Lateral 1'], ['Mouse5', 'Lateral 2']].map(([k, n]) => { const d = dono[k] || []; return `<button class="lat ${d.length ? 'usada' : ''} ${c && d.includes(c) ? 'ouvindo' : ''}" data-a="noTeclado" data-v="${k}"><b>${n}</b> ${d.length ? CURTO[d[0]] : c ? 'usar este' : 'livre'}</button>`; }).join('')}</div></div>
    <div class="teclas">${Object.entries(TEC).map(([k, t]) => `<div class="${dono[settings.teclas[k]].length > 1 ? 'conflito' : ''}"><span>${t}</span><button class="${c === k ? 'ouvindo' : ''}" data-a="tecla" data-v="${k}">${c === k ? 'Aperte…' : nomeTecla(settings.teclas[k])}</button></div>`).join('')}</div>`; }
  const T = {
    login() {
      const m = modoLogin, titulo = { entrar: 'LOGIN', criar: 'CRIAR CONTA', esqueci: 'RECUPERAR', nova: 'NOVA SENHA' }[m];
      const sub = { entrar: 'Bem-vindo de volta, forasteiro.', criar: 'Chegue mais, forasteiro.', esqueci: 'Enviamos um link para o e-mail da conta.', nova: 'Escolha sua nova senha.' }[m];
      const campos = (m === 'entrar' || m === 'criar' ? campo('login', 'LOGIN', 'pessoa', 'text', m === 'criar' ? 'Escolha um login' : 'Digite seu login', 'username') : '')
        + (m === 'criar' ? campo('email', 'E-MAIL', 'email', 'email', 'Digite seu e-mail', 'email') : '')
        + (m === 'esqueci' ? campo('quem', 'LOGIN OU E-MAIL', 'pessoa', 'text', 'Seu login ou e-mail', 'username') : '')
        + (m !== 'esqueci' ? campo('senha', m === 'nova' ? 'NOVA SENHA' : 'SENHA', 'cadeado', 'password', m === 'entrar' ? 'Digite sua senha' : 'Pelo menos 6 caracteres', m === 'entrar' ? 'current-password' : 'new-password') : '');
      const bt = { entrar: 'ENTRAR', criar: 'CRIAR CONTA', esqueci: 'ENVIAR LINK', nova: 'SALVAR SENHA' }[m];
      return `${lado('PC')}<form class="painel login" novalidate>${filete}<h1>${titulo}</h1><p class="sub">${sub}</p>${campos}
        ${m === 'entrar' ? '<div class="esq"><button type="button" class="link" data-a="ml" data-v="esqueci">Esqueci a senha</button></div>' : ''}
        <p class="erro" role="alert"></p><button class="bt ouro enorme">${bt} ${ic('ir')}</button><div class="filete"><span>◇</span></div>
        ${m === 'entrar' ? '<p class="troca">Ainda não tem uma conta? <button type="button" class="link forte" data-a="ml" data-v="criar">Criar conta</button></p><p class="troca"><button type="button" class="link fraco" data-a="convidado">Jogar sem conta</button></p>'
          : '<p class="troca"><button type="button" class="link forte" data-a="ml" data-v="entrar">Voltar ao login</button></p>'}
        <div class="filete fraco"><span>◇</span></div><p class="versao">${versao}</p></form>
        <div class="dicas solta">${dicas(['ENTER', 'Confirmar'], ...(m === 'entrar' ? [] : [['ESC', 'Voltar']]))}</div><div class="assina">FAROESTE • BATTLE ROYALE</div>`;
    },
    menu() {
      const p = account.profile, l = levelOf(p.xp);
      const item = (a, i, t) => `<button class="m-item" data-a="${a}">${ic(i)}<span>${t}</span></button>`;
      return `${lado('')}${novaVersao ? `<div class="novidade">Saiu a versão ${novaVersao}<button class="bt ouro" data-a="renovar">Atualizar agora</button></div>` : ''}<nav class="principal">${item('jogar', 'jogar', 'JOGAR')}${item('tutorial', 'chapeu', 'TUTORIAL').replace('</button>', fezTreino() ? '</button>' : '<em class="novo-t">NOVO</em></button>')}${item('configuracoes', 'config', 'CONFIGURAÇÕES')}${item('amigos', 'amigos', 'AMIGOS')}${item('loja', 'loja', 'LOJA')}${item('sair', 'encolher', 'SAIR')}${item('deslogar', 'sair', account.convidado ? 'ENTRAR NA CONTA' : 'DESLOGAR')}</nav>
        <div class="perfil"><div class="avatar">${ic('chapeu')}</div><div><b>${esc(p.nick)}</b><span class="nv"><b>Nível ${l.lv}</b>${account.convidado ? '<em>sem conta</em>' : ''}${l.lv < MAXLV ? `<em>${pc(l)}% para o nível ${l.lv + 1}</em>` : '<em>nível máximo</em>'}</span><div class="xp" title="${l.xp} de ${l.need} XP"><i style="width:${pc(l)}%"></i></div></div><button class="engr" data-a="configuracoes" aria-label="Configurações">${ic('config')}</button></div>
        <div class="dicas solta">${dicas(['ENTER', 'Selecionar'], ['↑↓', 'Navegar'])}</div><div class="assina">FAROESTE • BATTLE ROYALE</div>`;
    },
    jogar() {
      const cartao = (v, i, t, d) => `<button class="cartao ${op.tipo === v ? 'sel' : ''}" data-a="tipo" data-v="${v}">${ic(i, 'grande')}<div><b>${t}</b><p>${d}</p></div>${ic('seta')}</button>`;
      const seg = (a, l, v) => `<div class="seg">${l.map(([k, t]) => `<button class="${k === v ? 'sel' : ''}" data-a="${a}" data-v="${k}">${t}</button>`).join('')}</div>`;
      const on = op.tipo !== 'solo', dono = !sala || sala.anfitriao, trava = sala && !sala.anfitriao, bots = [['completar', 'Completar com bots', 'Vagas livres viram bots.'], ...(op.tipo === 'contra' ? [['amigos', 'Só com amigos', 'Sem bots, só quem está na sala.']] : []), ...(op.tipo === 'contra' ? [] : [['explorar', 'Explorar o mapa', 'Passeio livre, sem combate nem prêmio.']])];
      const topo = !on ? '' : sala ? `<h3>CÓDIGO DA SALA</h3><div class="codigo">${ic('chave')}<b>${esc(sala.codigo)}</b><button class="bt" data-a="copiar">${ic('copiar')}Copiar</button></div>
        <h3>JOGADORES NA SALA (${sala.jogadores?.length || 0})</h3><ul class="na-sala">${(sala.jogadores || []).map(j => `<li>${ic('pessoa')}<span>${esc(j.nome)}</span><em>${[j.voce && 'você', j.anfitriao && 'anfitrião'].filter(Boolean).join(' · ')}</em></li>`).join('')}</ul>` : `<h3>SALA</h3><p class="nota">${criando ? 'Criando a sala…' : 'A sala não abriu. Tente de novo.'}</p>`;
      const am = (listaAmigos || []).filter(a => a.aceita).map(a => ({ ...a, s: account.online(a.id) })).sort((a, b) => !!b.s - !!a.s);
      const janela = on ? `<div class="col-a">${topo}<h3>CHAMAR AMIGOS</h3>${!account.user ? '<p class="nota">Entre com uma conta para convidar por aqui. Sem conta, mande o código da sala.</p>' : `<ul>${listaAmigos === null ? '<li class="info">Carregando…</li>' : am.map(a => `<li class="${a.s ? '' : 'off'}"><div><b>${esc(a.nick)}</b><span>${a.s ? esc(a.s) : 'Offline'}</span></div><button class="redondo" data-a="convidar" data-v="${a.id}" ${a.s && a.s !== 'Em partida' ? '' : 'disabled'} aria-label="Convidar ${esc(a.nick)}" title="Convidar">${ic('maisAmigo')}</button></li>`).join('') || '<li class="info">Você ainda não tem amigos aqui.</li>'}</ul>`}<button class="bt" data-a="amigos">Ver amigos</button></div>` : '';
      const corpo = `<div class="col-e">${cartao('solo', 'alvo', 'JOGAR SOLO', 'Você contra todos.')}${cartao('com', 'amigos', 'ONLINE COM AMIGOS', 'Todos no mesmo bando.')}${cartao('contra', 'caveira', 'ONLINE CONTRA AMIGOS', 'Cada um por si no mapa.')}
        <form class="entrar-sala"><input name="codigo" placeholder="FARO-XXXXX" maxlength="10" spellcheck="false" autocomplete="off" aria-label="Código da sala"><button class="bt ouro-b">Entrar com código</button></form></div>
        <div class="col-d ${trava ? 'trava' : ''} ${on ? 'compacta' : ''}">${op.tipo === 'com' ? `<h3>TAMANHO DO BANDO</h3>${seg('modo', [['dupla', 'Dupla'], ['trio', 'Trio'], ['esquadrao', 'Bando']], op.modo)}` : ''}
        <h3>JOGADORES</h3>${seg('jog', [[50, '50'], [40, '40'], [30, '30']], op.jogadores)}<h3>QUEM JOGA</h3>
        <div class="opcoes">${bots.map(([k, t, d]) => `<button class="opcao ${op.bots === k ? 'sel' : ''}" data-a="bots" data-v="${k}"><i></i><b>${t}</b><span>${d}</span></button>`).join('')}</div>${op.bots === 'completar' ? `<h3>DIFICULDADE DOS BOTS</h3>${seg('dif', [['facil', 'Fácil'], ['medio', 'Médio'], ['dificil', 'Difícil']], op.dif)}<h3>CONTROLAR UM BOT DEPOIS DE MORRER</h3>${seg('ctrl', [['1', 'Pode'], ['0', 'Não pode']], op.ctrl ? '1' : '0')}` : ''}</div>${janela}`;
      const rod = !on ? '<button class="bt" data-a="voltar">Cancelar</button><button class="bt ouro" data-a="agora">Jogar agora</button>' : sala ? `<button class="bt" data-a="sairSala">Sair da sala</button>${dono ? '<button class="bt ouro" data-a="iniciar">Começar partida</button>' : '<button class="bt ouro" disabled>Aguardando o anfitrião</button>'}`
        : `<button class="bt" data-a="voltar">Cancelar</button><button class="bt ouro" data-a="criar" ${criando ? 'disabled' : ''}>Criar sala</button>`;
      return painel('t-jogar' + (on ? ' larga' : ''), 'JOGAR', 'Escolha como quer entrar na batalha.', '', corpo, rod);
    },
    amigos() {
      const l = listaAmigos, amigos = l?.filter(a => a.aceita) || [], pedidos = l?.filter(a => !a.aceita && a.recebido) || [], enviados = l?.filter(a => !a.aceita && !a.recebido) || [];
      if (!account.user) return painel('t-amigos', 'AMIGOS', 'Veja quem está online e convide para a sala.', '', `<div class="vazio">${ic('amigos', 'grande')}<p>Para ter amigos e receber convites, entre com uma conta.</p><button class="bt ouro" data-a="paraLogin">Entrar ou criar conta</button></div>`, '<button class="bt" data-a="voltar">Fechar</button>');
      const linha = a => { const s = account.online(a.id); return `<li class="${s ? '' : 'off'}"><div class="avatar">${ic('chapeu')}<i></i></div><div class="quem"><b>${esc(a.nick)}</b><span><u></u>${s ? 'Online • ' + esc(s) : 'Offline'}</span></div><em>${ic('escudo')}Nv. ${a.nivel}</em><button class="bt ouro-b" data-a="convidar" data-v="${a.id}" ${s && s !== 'Em partida' ? '' : 'disabled'}>${s === 'Em partida' ? 'Em partida' : ic('maisAmigo') + 'Convidar'}</button><button class="x" data-a="remover" data-v="${a.id}" aria-label="Remover amigo" title="Remover">${ic('x')}</button></li>`; };
      const n = amigos.filter(a => account.online(a.id)).length;
      const corpo = `<div class="lista"><h3>AMIGOS</h3><ul>${l === null ? '<li class="info">Carregando…</li>' : amigos.map(linha).join('') || '<li class="info">Você ainda não tem amigos aqui. Adicione pelo nick.</li>'}</ul></div>
        <div class="lat"><h3>ADICIONAR AMIGO</h3><p class="nota">Digite o nick da pessoa para enviar um pedido. O seu é <b>${esc(account.profile.nick)}</b>.</p><form class="add"><input name="nick" placeholder="Nick do jogador" maxlength="16" spellcheck="false" autocomplete="off"><button class="bt ouro">${ic('maisAmigo')}Adicionar amigo</button></form>
        <h3>PEDIDOS</h3><ul class="pedidos">${pedidos.map(a => `<li><div class="avatar p">${ic('chapeu')}</div><b>${esc(a.nick)}<span>quer ser seu amigo</span></b><button class="redondo" data-a="aceitar" data-v="${a.id}" aria-label="Aceitar">${ic('ok')}</button><button class="redondo" data-a="recusar" data-v="${a.id}" aria-label="Recusar">${ic('x')}</button></li>`).join('')}${enviados.map(a => `<li><div class="avatar p">${ic('chapeu')}</div><b>${esc(a.nick)}<span>pedido enviado</span></b><button class="redondo" data-a="remover" data-v="${a.id}" aria-label="Cancelar pedido">${ic('x')}</button></li>`).join('') || (pedidos.length ? '' : '<li class="info">Nenhum pedido.</li>')}</ul></div>`;
      return painel('t-amigos', 'AMIGOS', 'Veja quem está online e convide para a sala.', `<div class="status"><h3>STATUS GERAL</h3><span><u></u>${n} online</span><small>${amigos.length} amigo${amigos.length === 1 ? '' : 's'}</small></div>`, corpo,
        `<button class="bt" data-a="voltar">Fechar</button><button class="bt" data-a="atualizar">Atualizar lista</button>`);
    },
    loja() {
      const p = account.profile, lv = levelOf(p.xp).lv;
      const of = '@' + ofertaAtual(), da = (T, t) => Object.keys(T).filter(k => T[k].price && T[k].rar < 3).sort((a, b) => T[a].rar - T[b].rar || T[a].price - T[b].price).map(k => t + ':' + k + of), inf = p.infinito;
      const T = (k, f) => Object.keys(GEAR).filter(i => i.split('-')[0] === k && GEAR[i].price).sort().map(i => 'gear:' + i + of);
      // cada grupo é uma fileira: do comum ao épico
      const grupos = { chapeus: [['', da(HATS, 'hat')]], jaquetas: [['', da(JACKETS, 'jaq')]], revolveres: [['', da(REVOLVERS, 'rev')]], acessorios: [['COLDRES', T('coldre')], ['BANDOLEIRAS', T('bandoleira')], ['ESPORAS', T('esporas')], ['KITS DE CURATIVOS', T('kit')], ['CANTIS', T('cantilm')]], pacotes: [['', ['pack:novato', 'pack:fronteira', 'pack:barao', 'pack:beta']]] }[abaLoja].map(([t, l]) => [t, l.filter(i => !account.tem(i))]).filter(g => g[1].length), venda = grupos.flatMap(g => g[1]);
      const tipos = { chapeus: ['hat'], jaquetas: ['jaq'], revolveres: ['rev'], acessorios: ['gear'], pacotes: ['pack'] }[abaLoja], seus = [...(abaLoja === 'revolveres' ? ['rev:cano_longo'] : []), ...p.itens.filter(i => tipos.includes(i.split(':')[0]) && !venda.includes(i) && catalogo(i)).sort()], ids = [...venda, ...seus];
      if (!ids.includes(selItem)) selItem = ids[0];
      const buff = (id, it) => it.txt || (id === 'rev:cano_longo' ? 'O revólver de todo forasteiro' : 'Só visual');
      const acao = id => { const it = catalogo(id); if (account.tem(id)) return id.startsWith('pack:') ? { t: id === 'pack:beta' ? 'Seu para sempre' : 'Comprado', off: 1 } : { t: account.equipado(id) ? (id === 'rev:cano_longo' ? 'Equipado' : 'Equipado ✓') : 'Equipar', a: 'equipar', off: id === 'rev:cano_longo' && account.equipado(id) }; if (it.beta) return { t: 'Só na beta', off: 1 }; if (lv < it.level && !inf) return { lock: it.level, off: 1 }; return { t: moeda + it.price.toLocaleString('pt-BR'), a: 'comprar', off: !inf && p.moedas < it.price }; };
      const card = id => { const it = catalogo(id), ac = acao(id); return `<div class="item ${id === selItem ? 'sel' : ''}" data-a="sel" data-v="${id}" tabindex="0" role="button">${account.equipado(id) ? '<span class="selo">EQUIPADO</span>' : id === 'pack:beta' ? '<span class="selo">GRÁTIS NA BETA</span>' : ''}<canvas data-p="${id}" width="300" height="190"></canvas><b>${it.name}</b><i style="color:${RARC[it.rar || 0]}">${SIMB[it.rar || 0]} ${RAR[it.rar || 0]}</i><small>${buff(id, it)}</small>
        ${ac.lock ? `<div class="trancado">${ic('cadeado')}Nv. ${ac.lock}<span>${moeda}${it.price.toLocaleString('pt-BR')}</span></div>` : `<button class="preco" data-a="${ac.a || 'nada'}" data-v="${id}" ${ac.off ? 'disabled' : ''}>${ac.t}</button>`}</div>`; };
      const nav = `<nav class="abas">${[['chapeus', 'chapeu', 'CHAPÉUS'], ['jaquetas', 'jaqueta', 'JAQUETAS'], ['revolveres', 'revolver', 'ARMAS'], ['acessorios', 'cinto', 'ACESSÓRIOS'], ['pacotes', 'presente', 'PACOTES']].map(([k, i, t]) => `<button class="${k === abaLoja ? 'sel' : ''}" data-a="abaLoja" data-v="${k}">${ic(i)}${t}</button>`).join('')}<div class="nota-caixa"><b>Efeitos novos em ${tempoLoja()}</b>A cada 12 horas os itens mudam de efeitos. O que você comprar fica com os que tem agora.${abaLoja === 'revolveres' ? ' Você já nasce com o revólver equipado.' : ''}</div></nav>`;
      const a = acao(selItem);
      return painel('t-loja', 'LOJA', 'Equipe-se para a fronteira.', `<div class="moedas">${moeda}${inf ? '∞' : p.moedas.toLocaleString('pt-BR')}</div><div class="nivel">Nv. ${lv}</div>`, `${nav}<div class="grade">${grupos.map(([t, L]) => (t ? `<h3>${t}</h3>` : '') + L.map(card).join('')).join('')}${seus.length ? `<h3>${ic('estrela')}SEUS ITENS</h3>${seus.map(card).join('')}` : ''}</div>`,
        `<button class="bt" data-a="voltar">Cancelar</button><button class="bt ouro" data-a="${a.a || 'nada'}" data-v="${selItem}" ${a.off || !a.a ? 'disabled' : ''}>${a.a === 'equipar' ? 'Equipar selecionado' : a.a ? 'Comprar selecionado' : a.lock ? `Requer nível ${a.lock}` : 'Comprar selecionado'}</button>`);
    },
    configuracoes() {
      const g = settings.graficos, p = account.profile;
      const barra = (k, t, min, max, passo, fmt = 'pct') => { const [a, b] = k.split('.'), v = settings[a][b]; return `<label class="op"><span>${t}</span><input type="range" data-k="${k}" data-f="${fmt}" min="${min}" max="${max}" step="${passo}" value="${v}"><output>${formato(v, fmt)}</output></label>`; };
      const marcar = (k, t) => { const [a, b] = k.split('.'); return `<label class="op"><span>${t}</span><input type="checkbox" data-k="${k}" ${settings[a][b] ? 'checked' : ''}><output></output></label>`; };
      const esc_ = (k, t, l) => { const [a, b] = k.split('.'); return `<div class="op"><span>${t}</span><div class="seg">${l.map(([v, n]) => `<button class="${settings[a][b] === v ? 'sel' : ''}" data-a="opc" data-k="${k}" data-v="${v}">${n}</button>`).join('')}</div></div>`; };
      const abas = {
        conta: () => `<div class="conta-topo"><div><h3>NICK</h3><form class="nick"><input name="nick" value="${esc(p.nick)}" maxlength="16" spellcheck="false" autocomplete="off"><button class="bt ouro-b">Trocar nick</button></form></div>
          <div><h3>CONTA</h3><p class="nota">${account.convidado ? 'Jogando sem conta: o progresso fica só neste navegador.' : 'Login: <b>' + esc(p.login) + '</b>'}</p><button class="bt" data-a="deslogar">${account.convidado ? 'Entrar ou criar conta' : 'Deslogar'}</button></div></div>
          <h3>PERSONAGEM</h3><div class="pers">${Object.entries(CHARS).map(([k, c]) => `<button class="${p.personagem === k ? 'sel' : ''}" data-a="pers" data-v="${k}"><canvas data-p="char:${k}" width="220" height="300"></canvas><b>${c.name}</b></button>`).join('')}</div>`,
        mira: () => `<div class="duas"><div>${esc_('mira.estilo', 'Estilo', [['cruz', 'Cruz'], ['cruz_t', 'Cruz T'], ['circulo', 'Círculo'], ['ponto', 'Ponto']])}${esc_('mira.movimento', 'Movimento', [['parada', 'Parada'], ['abre', 'Abre ao andar']])}
          <div class="op"><span>Cor</span><div class="cores">${['#ffffff', '#5dff5d', '#ffe14a', '#ff4a3a', '#4ad8ff', '#ff6ae0'].map(c => `<button class="${settings.mira.cor === c ? 'sel' : ''}" style="--c:${c}" data-a="opc" data-k="mira.cor" data-v="${c}" aria-label="Cor ${c}"></button>`).join('')}<input type="color" data-k="mira.cor" value="${settings.mira.cor}"></div></div>
          ${barra('mira.tamanho', 'Tamanho', 2, 24, 1, 'n')}${barra('mira.abertura', 'Abertura', 0, 20, 1, 'n')}${barra('mira.espessura', 'Espessura', 1, 6, 1, 'n')}${barra('mira.opacidade', 'Opacidade', .2, 1, .05)}${marcar('mira.ponto', 'Ponto no centro')}${marcar('mira.contorno', 'Contorno')}</div>
          <div class="previa"><canvas class="p-mira" width="260" height="260"></canvas><span>Prévia ao vivo</span></div></div>`,
        audio: () => barra('audio.geral', 'Volume geral', 0, 1, .05) + barra('audio.musica', 'Música', 0, 1, .05) + barra('audio.efeitos', 'Efeitos sonoros', 0, 1, .05) + barra('audio.tiros', 'Tiros', 0, 1, .05) + barra('audio.ambiente', 'Ambiente (vento e pássaros)', 0, 1, .05),
        teclas: quadroTeclas,
        hud: () => barra('hud.escala', 'Tamanho do HUD', .7, 1.4, .05) + marcar('hud.minimapa', 'Minimapa') + barra('hud.zoom', 'Zoom do minimapa', .5, 3, .1) + marcar('hud.bussola', 'Bússola') + marcar('hud.buffs', 'Bônus ativos') + marcar('hud.dano', 'Direção do dano') + marcar('hud.fps', 'Contador de FPS') + marcar('hud.dicas', 'Dicas de ação'),
        camera: () => `<h3>PRIMEIRA PESSOA</h3>${barra('camera.fov1', 'Campo de visão (FOV)', 60, 110, 1, 'graus')}${barra('camera.maos1', 'Distância das mãos e da arma', -10, 15, 1, 'cm')}`,
        graficos: () => `${esc_('graficos.qualidade', 'Qualidade', [['alto', 'Alto'], ['medio', 'Médio'], ['baixo', 'Baixo']])}${barra('graficos.escala', 'Resolução', .5, 1, .05)}${barra('graficos.distancia', 'Distância de visão', .5, 1.5, .1)}${esc_('graficos.sombras', 'Sombras', [['alta', 'Altas'], ['media', 'Médias'], ['off', 'Desligadas']])}
          ${barra('graficos.limiteFps', 'Limite de FPS', 0, 400, 1, 'fps')}${barra('graficos.sens', 'Sensibilidade do mouse', .2, 3, .05, 'x')}${barra('graficos.sensMira', 'Sensibilidade ao mirar', .2, 2, .05, 'x')}${barra('graficos.sensBino', 'Sensibilidade do binóculo', .2, 3, .05, 'x')}${marcar('graficos.direto', 'Baixa latência (mouse direto)')}${marcar('graficos.telaCheia', 'Tela cheia na partida')}${marcar('graficos.inverterY', 'Inverter eixo vertical')}`,
      };
      const lista = [['conta', 'pessoa', 'CONTA'], ['mira', 'alvo', 'MIRA'], ['audio', 'raio', 'ÁUDIO'], ['teclas', 'copiar', 'TECLAS'], ['hud', 'sala', 'HUD'], ['camera', 'olho', 'CÂMERA'], ['graficos', 'config', 'GRÁFICOS']].filter(a => !dentro || a[0] !== 'conta');
      if (dentro && abaCfg === 'conta') abaCfg = 'mira';
      return painel('t-cfg', 'CONFIGURAÇÕES', 'Deixe o jogo do seu jeito.', '', `<nav class="abas">${lista.map(([k, i, t]) => `<button class="${k === abaCfg ? 'sel' : ''}" data-a="abaCfg" data-v="${k}">${ic(i)}${t}</button>`).join('')}</nav><div class="conteudo">${abas[abaCfg]()}</div>`,
        `${['mira', 'audio', 'teclas', 'hud', 'camera', 'graficos'].includes(abaCfg) ? '<button class="bt" data-a="padrao">Restaurar padrão</button>' : ''}<button class="bt ouro" data-a="voltar">Pronto</button>`);
    },
    // as teclas aparecem antes do treino: quem quiser troca, quem não quiser pula
    tutorial() {
      return painel('t-cfg t-tut', 'TUTORIAL', 'Um treino de uns dois minutos com o cowboy Trinity e o cavalo Pé de Pano.', '', `<div class="conteudo"><div class="abre"><canvas data-p="char:cowboy" width="220" height="300"></canvas><div><b>Estas são as suas teclas.</b><p>Está bom assim? É só começar. Se quiser trocar alguma, clique nela: fica salvo para todas as partidas, e dá para mudar depois em Configurações.</p></div></div>${quadroTeclas()}</div>`,
        `<button class="bt" data-a="padraoTeclas">Restaurar padrão</button><button class="bt ouro" data-a="treinar">${trocou ? 'Salvar e começar' : 'Pular e começar o treino'}</button>`);
    },
    treinado() {
      const t = ultRes?.tempo || 0, T = settings.teclas, k = c => `<kbd>${nomeTecla(T[c])}</kbd>`; return `${lado('TUTORIAL')}<div class="painel resultado fim-t">${filete}<h1>TREINO COMPLETO</h1><p class="sub">Você terminou em ${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}. O Trinity aprovou.</p><ul><li>${k('espora')}Espora: cavalo mais rápido</li><li>${k('empinar')}Empina e relincha (parado)</li><li>${k('cavalo')}Assobia e chama o seu cavalo</li><li>${k('inventario')}Inventário</li><li>${k('largar')}Larga o item da mão</li><li>${k('alimentar')}Dá feno ao cavalo: +50 de vida</li><li>${k('escovar')}Escova o cavalo</li><li>${k('dinamite')}Dinamite: machuca até 15 m</li><li>${k('bandagem')}Bandagem: +30 de vida</li></ul><p class="nota">Dica: seja o último de pé e fique dentro da zona segura do mapa.</p><div class="linha"><button class="bt" data-a="abandonar">Menu principal</button><button class="bt" data-a="treinar">Treinar de novo</button><button class="bt ouro" data-a="jogar">JOGAR AGORA</button></div></div>`;
    },
    pausa: () => `<div class="painel pausa">${filete}<h1>PAUSA</h1><button class="m-item" data-a="retomar">${ic('jogar')}<span>VOLTAR AO JOGO</span></button><button class="m-item" data-a="configuracoes">${ic('config')}<span>CONFIGURAÇÕES</span></button><button class="m-item" data-a="abandonar">${ic('sair')}<span>SAIR DA PARTIDA</span></button><p class="versao">${versao}</p></div>`,
    resultado() {
      const r = ultRes || {}, l = levelOf(account.profile.xp);
      const n = (t, v) => `<div><span>${t}</span><b>${v}</b></div>`;
      return `${lado('RESULTADO')}<div class="painel resultado ${r.lista ? 'com' : ''}"><div class="re">${filete}<h1>${r.venceu ? 'VITÓRIA!' : 'FIM DE PARTIDA'}</h1><p class="sub">${r.venceu ? 'O último de pé na fronteira.' : `Você ficou em ${r.posicao ?? '-'}º lugar.`}</p>
        <div class="numeros">${n('POSIÇÃO', r.posicao != null ? r.posicao + 'º' : '-')}${n('ABATES', r.abates ?? 0)}${n('ASSISTÊNCIAS', r.assist ?? 0)}${n('MORTES', r.mortes ?? 0)}${n('DANO', Math.round(r.dano || 0))}${n('TEMPO', r.tempo != null ? `${Math.floor(r.tempo / 60)}:${String(Math.floor(r.tempo % 60)).padStart(2, '0')}` : '-')}</div>
        <div class="premio"><span>+${r.xp || 0} XP</span><span>${moeda}+${r.moedas || 0}</span></div>${r.comBot ? '<p class="nota">Você terminou com um bot: vale o XP, e as moedas são só dos abates com o seu personagem</p>' : r.moedas && r.abates ? `<p class="nota">${Math.min(r.abates, 25) * MOEDAS_ABATE} moedas são dos abates</p>` : ''}${r.nivelDepois > r.nivelAntes ? `<p class="nota">${(r.nivelDepois - r.nivelAntes) * PREMIO_NIVEL} moedas são do nível novo</p>` : ''}<div class="nivel-b"><b>Nv. ${r.nivelDepois ?? l.lv}${r.nivelDepois > r.nivelAntes ? ' · subiu de nível!' : ''}</b>${l.lv < MAXLV ? `<span>${pc(l)}% para o nível ${l.lv + 1}</span>` : ''}<div class="xp"><i style="width:${l.xp / l.need * 100}%"></i></div></div>
        <div class="linha"><button class="bt" data-a="abandonar">Menu principal</button><button class="bt ouro" data-a="denovo">Jogar de novo</button></div></div>${r.lista ? `<aside><h3>TODOS OS JOGADORES</h3><p class="cab"><span>Abates</span><span>Assist.</span><span>Mortes</span></p><div class="cl">${r.lista.map(b => `<p class="${b.eu ? 'eu' : ''}"><u>${b.p ? b.p + 'º' : 'vivo'}</u><b>${b.g ? '<i>★</i>' : ''}${esc(b.nome)}</b>${b.eu ? `<small>você · +${r.xp || 0} XP · +${r.moedas || 0} moedas</small>` : ''}<em>${b.abates}</em><em>${b.assist}</em><em>${b.mortes}</em></p>`).join('')}</div></aside>` : ''}</div>`;
    },
  };
  const formato = (v, f) => f === 'pct' ? Math.round(v * 100) + '%' : f === 'fps' ? (+v ? v + ' FPS' : 'Sem limite') : f === 'graus' ? v + '°' : f === 'cm' ? (v > 0 ? '+' : '') + v + ' cm' : f === 'm' ? (+v).toFixed(1).replace('.', ',') + ' m' : f === 'x' ? (+v).toFixed(2) + 'x' : String(v);

  // ---------- render ----------
  function render(manterFoco) {
    if (!atual) return;
    const f = document.activeElement, chave = manterFoco && raiz.contains(f) ? [f.dataset.a, f.dataset.v ?? '', f.dataset.k ?? '', f.name ?? ''] : null;
    const rol = $('.corpo .conteudo, .corpo .grade')?.scrollTop;
    const valores = manterFoco ? $$('input[name]').map(i => [i.name, i.value]) : [];
    raiz.innerHTML = T[atual](); raiz.dataset.tela = atual;
    for (const [n, v] of valores) { const i = $(`input[name="${n}"]`); if (i) i.value = v; }
    if (rol) $('.corpo .conteudo, .corpo .grade').scrollTop = rol;
    for (const c of $$('canvas[data-p]')) hooks.prever?.(c.dataset.p, c);
    const pm = $('.p-mira'); if (pm) previaMira(pm);
    let alvo = chave && $$('button,input,[tabindex]').find(e => (e.dataset.a || '') === (chave[0] || '') && (e.dataset.v ?? '') === chave[1] && (e.dataset.k ?? '') === chave[2] && (e.name ?? '') === chave[3] && !e.disabled);
    alvo ||= atual === 'login' ? $('input') : atual === 'menu' || atual === 'pausa' ? $('.m-item') : $('.bt.ouro:not([disabled])') || $('.voltar');
    alvo?.focus({ preventScroll: true });
  }
  let quadroMira = 0;
  function previaMira(c) {
    const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 260); g.addColorStop(0, '#7ea6cf'); g.addColorStop(.55, '#d9a873'); g.addColorStop(.56, '#c98f55'); g.addColorStop(1, '#8c5a34');
    x.fillStyle = g; x.fillRect(0, 0, 260, 260); desenharMira(x, 130, 130, settings.mira, settings.mira.movimento === 'abre' ? .5 - Math.cos(performance.now() / 500) * .5 : 0); cancelAnimationFrame(quadroMira); if (settings.mira.movimento === 'abre') quadroMira = requestAnimationFrame(() => { const p = $('.p-mira'); if (p) previaMira(p); });
  }

  function show(tela) {
    if (tela === 'tutorial') trocou = false; if (tela !== 'login' && tela !== 'resultado' && tela !== 'treinado' && tela !== 'pausa' && !dentro && !account.logado) tela = 'login';
    if (atual !== tela) { anterior = atual || 'menu'; abriuEm = performance.now(); }
    atual = tela; capturando = null;
    if (tela !== 'pausa' && tela !== 'configuracoes' && tela !== 'resultado') dentro = false;
    document.body.classList.add('menus'); document.body.classList.toggle('painel-aberto', !['menu', 'pausa'].includes(tela));
    account.status(sala ? 'Na sala' : dentro ? 'Em partida' : 'No menu');
    render(false); if (tela === 'amigos') carregarAmigos(); hooks.tela?.(tela);
  }
  function hide() { atual = null; dentro = false; raiz.innerHTML = ''; modalEl.fechar?.(false); document.body.classList.remove('menus', 'painel-aberto'); document.activeElement?.blur?.(); account.status('Em partida'); }
  const ir = t => { show(t); };
  function voltar() {
    if (atual === 'login') { if (modoLogin !== 'entrar') { modoLogin = 'entrar'; render(); } return; }
    if (atual === 'pausa') { if (performance.now() - abriuEm > 250) retomar(); return; }
    if (atual === 'configuracoes' && dentro) return ir('pausa');
    if (atual === 'menu') return;
    if (atual === 'resultado' || atual === 'treinado') return abandonar();
    ir(atual !== 'jogar' && anterior === 'jogar' ? 'jogar' : 'menu');
  }
  const retomar = () => { hide(); hooks.voltarAoJogo?.(); };
  const abandonar = () => { dentro = false; atual = null; hooks.sairDaPartida?.(); show('menu'); };

  async function carregarAmigos() {
    if (!account.user) return;
    try { listaAmigos = await account.amigos(); } catch (e) { listaAmigos = []; toast(e.message); }
    if (atual === 'amigos' || atual === 'jogar') render(true);
  }
  function mostraSala(e) { sala = e || null; if (sala && !sala.anfitriao) { const { tipo, modo, jogadores, bots, dif, ctrl } = sala.op || {}; if (tipo) Object.assign(op, { tipo, modo, jogadores, bots, dif, ctrl }); else if (op.tipo === 'solo') op.tipo = 'com'; } account.status(sala ? 'Na sala' : atual ? 'No menu' : 'Em partida'); if (atual === 'jogar') render(true); }
  function tipar(v) { op.tipo = v; if (v !== 'com') op.modo = 'solo'; else if (op.modo === 'solo') op.modo = 'esquadrao'; if (v !== 'contra' && op.bots === 'amigos' || v === 'contra' && op.bots === 'explorar') op.bots = 'completar'; }
  const muda = () => { if (sala?.anfitriao) hooks.opcoes?.({ ...op }); render(true); };
  async function criarSala() {
    if (sala) return sala.codigo;
    if (op.tipo === 'solo') tipar('com');
    const codigo = await hooks.criarSala?.({ ...op });
    if (!codigo) throw new Error('Não foi possível criar a sala.');
    if (!sala) mostraSala({ codigo, anfitriao: true, jogadores: [{ nome: account.profile.nick, voce: true, anfitriao: true }] });
    return codigo;
  }
  async function convidar(ids) {
    await tentar(async () => { const c = await criarSala(); for (const id of ids) await account.enviarConvite(id, c); }, ids.length > 1 ? 'Convites enviados.' : 'Convite enviado.');
  }
  async function entrarCodigo(codigo) {
    let c = String(codigo).trim().toUpperCase(); if (/^[A-Z0-9]{5}$/.test(c)) c = 'FARO-' + c;
    if (!/^FARO-[A-Z0-9]{5}$/.test(c)) { som('erro'); return toast('O código tem o formato FARO-XXXXX.'); }
    if (sala) { hooks.sairSala?.(); sala = null; } if (op.tipo === 'solo') tipar('com');
    await tentar(async () => { await hooks.entrarSala?.(c); if (!sala) mostraSala({ codigo: c, anfitriao: false, jogadores: [] }); });
  }
  async function sairConta() {
    if (!await confirmar(account.convidado ? 'Entrar na conta' : 'Deslogar', account.convidado ? 'Voltar para a tela de login? Seu progresso sem conta continua neste navegador.' : 'Deseja sair da sua conta?', account.convidado ? 'Continuar' : 'Deslogar')) return;
    if (sala) { hooks.sairSala?.(); sala = null; }
    await tentar(() => account.sair()); listaAmigos = null; modoLogin = 'entrar'; show('login');
  }

  const A = {
    voltar, jogar: () => ir('jogar'), tutorial: () => ir('tutorial'), treinar: () => hooks.tutorial?.(), padraoTeclas: () => { Object.assign(settings.teclas, DEF.teclas); saveSettings(); render(true); toast('Padrão restaurado.'); }, configuracoes: () => ir('configuracoes'), amigos: () => ir('amigos'), loja: () => ir('loja'), sair: () => { if (!hooks.sairCheia?.()) toast('O jogo já está fora da tela cheia.'); }, deslogar: sairConta, paraLogin: sairConta, retomar,
    abandonar: async () => { if (atual === 'pausa' && !await confirmar('Sair da partida', 'Você vai abandonar esta partida.', 'Sair')) return; abandonar(); },
    denovo: () => { if (op.tipo !== 'solo') { ir('jogar'); return A.tipo(op.tipo); } hide(); hooks.jogar?.({ ...op }); },
    ml: v => { modoLogin = v; render(); }, olho: (v, b) => { const i = b.parentElement.querySelector('input'); i.type = i.type === 'password' ? 'text' : 'password'; i.focus(); },
    convidado: () => { account.entrarConvidado(); show('menu'); },
    // escolher um modo online já abre a sala com o código
    tipo: async v => {
      if (sala && !sala.anfitriao) { if (!await confirmar('Sair da sala', 'Você vai sair da sala do anfitrião.', 'Sair')) return; hooks.sairSala?.(); sala = null; }
      tipar(v); if (v === 'solo') { if (sala) { hooks.sairSala?.(); sala = null; account.status('No menu'); } return render(true); }
      muda(); if (listaAmigos === null) carregarAmigos(); if (sala || criando) return;
      criando = true; render(true); await tentar(criarSala); criando = false; if (op.tipo === 'solo' && sala) { hooks.sairSala?.(); sala = null; } if (atual === 'jogar') render(true);
    },
    modo: v => { op.modo = v; muda(); }, jog: v => { op.jogadores = +v; muda(); }, bots: v => { op.bots = v; muda(); }, dif: v => { op.dif = v; muda(); }, ctrl: v => { op.ctrl = v === '1'; muda(); },
    agora: () => { const o = { ...op }; hide(); hooks.jogar?.(o); },
    criar: () => A.tipo(op.tipo),
    iniciar: () => hooks.iniciarSala?.({ ...op }), sairSala: () => { hooks.sairSala?.(); sala = null; tipar('solo'); account.status('No menu'); render(); },
    copiar: () => tentar(async () => { await navigator.clipboard.writeText(sala.codigo); }, 'Código copiado.'),
    atualizar: () => { listaAmigos = null; render(true); carregarAmigos(); },
    convidar: id => convidar([id]),
    aceitar: async id => { await tentar(() => account.responder(id, true), 'Agora vocês são amigos.'); carregarAmigos(); },
    recusar: async id => { await tentar(() => account.responder(id, false)); carregarAmigos(); },
    remover: async id => { const a = listaAmigos.find(a => a.id === id); if (!await confirmar(a.aceita ? 'Remover amigo' : 'Cancelar pedido', a.nick, a.aceita ? 'Remover' : 'Cancelar pedido', 'Voltar')) return; await tentar(() => account.remover(id)); carregarAmigos(); },
    renovar,
    abaLoja: v => { abaLoja = v; selItem = null; render(true); },
    sel: v => { if (selItem !== v) { selItem = v; render(true); } },
    comprar: async id => { const it = catalogo(id); selItem = id; if (!await confirmar('Comprar item', `${it.name} por ${it.price} moedas?`, 'Comprar')) return; if (await tentar(() => account.comprar(id), 'Comprado!')) som('compra'); render(true); },
    equipar: async id => { selItem = id; await tentar(() => account.equipar(id)); render(true); },
    abaCfg: v => { abaCfg = v; render(true); },
    opc: (v, b) => { aplicar(b.dataset.k, v); render(true); },
    pers: async v => { await tentar(() => account.personagem(v)); render(true); },
    padrao: () => { const g = abaCfg === 'teclas' ? 'teclas' : abaCfg; Object.assign(settings[g], DEF[g]); saveSettings(); render(true); toast('Padrão restaurado.'); },
    tecla: v => { capturando = v; render(true); },
    noTeclado: v => { if (capturando) return prender(v); const k = Object.keys(TEC).find(k => settings.teclas[k] === v); if (k) { capturando = k; render(true); } },
  };
  function aplicar(k, v) {
    const [a, b] = k.split('.'); settings[a][b] = typeof DEF[a][b] === 'number' ? +v : v;
    if (k === 'graficos.qualidade') Object.assign(settings.graficos, PRESETS[v]);
    saveSettings();
  }

  ui.addEventListener('click', e => {
    const b = e.target.closest('[data-a]'); if (!b || b.disabled) { if (capturando) { capturando = null; render(true); } return; } if (capturando && !['tecla', 'noTeclado'].includes(b.dataset.a)) capturando = null;
    som('clique'); A[b.dataset.a]?.(b.dataset.v, b);
  });
  ui.addEventListener('mouseover', e => {
    const b = e.target.closest('button'); if (!b || b.disabled || b.contains(e.relatedTarget)) return;
    som('hover'); if (b.classList.contains('m-item')) b.focus({ preventScroll: true });
  });
  ui.addEventListener('input', e => {
    const i = e.target; if (!i.dataset.k) return;
    aplicar(i.dataset.k, i.type === 'checkbox' ? i.checked : i.value);
    if (i.type === 'range') i.parentElement.querySelector('output').textContent = formato(i.value, i.dataset.f);
    const pm = $('.p-mira'); if (pm) previaMira(pm);
  });
  ui.addEventListener('submit', async e => {
    e.preventDefault(); const f = e.target, v = n => f.elements[n]?.value ?? '';
    som('clique');
    if (f.classList.contains('entrar-sala')) return entrarCodigo(v('codigo'));
    if (f.classList.contains('add')) { if (!v('nick').trim()) return; let r; if (await tentar(async () => { r = await account.pedirAmizade(v('nick')); })) { toast(r === 'aceito' ? 'Agora vocês são amigos.' : 'Pedido enviado.'); f.reset(); carregarAmigos(); } return; }
    if (f.classList.contains('nick')) { if (await tentar(() => account.trocarNick(v('nick')), 'Nick atualizado.')) render(true); return; }
    // login
    const erro = f.querySelector('.erro'), m = modoLogin, bt = f.querySelector('.enorme'); erro.textContent = '';
    if ((m === 'entrar' && (!v('login').trim() || !v('senha'))) || (m === 'esqueci' && !v('quem').trim())) { som('erro'); erro.textContent = 'Preencha os campos.'; return; }
    bt.disabled = true;
    try {
      if (m === 'entrar') { await account.entrar(v('login'), v('senha')); show('menu'); }
      else if (m === 'criar') { await account.criar(v('login'), v('email'), v('senha')); show('menu'); toast('Conta criada. Boa sorte, forasteiro!'); }
      else if (m === 'esqueci') { await account.esqueci(v('quem')); toast('Se a conta existir, o link foi enviado.'); modoLogin = 'entrar'; render(); }
      else { if (v('senha').length < 6) throw new Error('A senha precisa de pelo menos 6 caracteres.'); await account.novaSenha(v('senha')); toast('Senha trocada.'); modoLogin = 'entrar'; show('menu'); }
    } catch (x) { som('erro'); erro.textContent = x.message; bt.disabled = false; }
  });

  // Põe a tecla na ação escolhida; se ela já era de outra ação, as duas trocam de lugar.
  function prender(c) {
    const k = capturando, T = settings.teclas; if (PROIBIDA(c)) { som('erro'); return toast('Essa tecla não pode ser usada.'); }
    capturando = null; const outra = Object.keys(TEC).find(o => o !== k && T[o] === c), velha = T[k]; T[k] = c; if (outra) T[outra] = velha;
    saveSettings(); trocou = true; render(true); if (outra) toast(`"${TEC[outra]}" passou para ${nomeTecla(velha)}.`);
  }
  const noTecl = () => atual === 'tutorial' || atual === 'configuracoes' && abaCfg === 'teclas', acende = (e, on) => { if (noTecl()) $(`.teclado [data-v="${e.code}"]`)?.classList.toggle('apertada', on); };
  addEventListener('keyup', e => acende(e, false), true);
  addEventListener('keydown', e => {
    if (!carregEl.hidden) return;
    acende(e, true); if (!capturando && modalEl.hidden && noTecl() && !/^(Escape|Tab|Enter|Space|Arrow.*|F\d+)$/.test(e.code)) e.preventDefault();
    if (capturando) {
      e.preventDefault(); e.stopImmediatePropagation();
      if (e.code === 'Escape') { capturando = null; render(true); } else if (!e.repeat) prender(e.code); return;
    }
    if (!modalEl.hidden) { if (e.code === 'Escape') { e.preventDefault(); modalEl.fechar?.(false); } else if (/^Arrow/.test(e.code)) { e.preventDefault(); const b = [...modalEl.querySelectorAll('button')]; b[(b.indexOf(document.activeElement) + 1) % b.length].focus(); } return; }
    if (!atual) return;
    if (e.code === 'Escape') { e.preventDefault(); if (!e.repeat) voltar(); return; }
    const f = document.activeElement, campoF = f?.tagName === 'INPUT' ? f.type : null;
    if (f?.classList.contains('item') && (e.code === 'Enter' || e.code === 'Space')) { e.preventDefault(); (f.querySelector('.preco:not([disabled])'))?.click(); return; }
    const vert = e.code === 'ArrowDown' ? 1 : e.code === 'ArrowUp' ? -1 : 0, hor = e.code === 'ArrowRight' ? 1 : e.code === 'ArrowLeft' ? -1 : 0;
    if (!vert && !hor) return;
    if (hor && campoF && campoF !== 'checkbox') return;
    e.preventDefault();
    const l = $$('button,input,[tabindex]').filter(x => !x.disabled && x.offsetParent && !x.classList.contains('olho')); if (!l.length) return;
    const n = l[(l.indexOf(f) + (vert || hor) + l.length) % l.length]; n.focus(); som('hover');
    if (n.classList.contains('item')) A.sel(n.dataset.v);
  }, true);

  account.on((a, tipo) => {
    if (tipo === 'recuperar') { modoLogin = 'nova'; show('login'); }
    else if (tipo === 'presenca') { if (atual === 'amigos') render(true); }
    else if (atual === 'menu' || atual === 'loja' || atual === 'resultado') render(true);
  });
  account.onConvite(async c => {
    if (!atual || dentro || !modalEl.hidden) return toast(`${c.nick} convidou você: ${c.codigo}`);
    if (await confirmar('Convite de sala', `${c.nick} convidou você para a sala ${c.codigo}.`, 'Entrar', 'Recusar')) { if (sala) { hooks.sairSala?.(); sala = null; } ir('jogar'); entrarCodigo(c.codigo); }
  });
  account.ready.then(() => { if (account.recuperando) { modoLogin = 'nova'; show('login'); } else if (!atual || atual === 'login') show(account.logado ? 'menu' : 'login'); });

  return {
    show, hide, tela: () => atual, toast, sala: mostraSala,
    loading(texto, p = 0) {
      if (texto == null || p >= 1) { carregEl.hidden = true; return; }
      if (carregEl.hidden) { carregEl.innerHTML = `${logo('grande')}<p></p><div class="xp"><i></i></div>`; carregEl.hidden = false; }
      carregEl.querySelector('p').textContent = texto; carregEl.querySelector('i').style.width = Math.round(Math.max(0, p) * 100) + '%';
    },
    treinado(r) { ultRes = r; dentro = false; atual = null; try { localStorage.setItem('faroeste.treino', '1'); } catch { } show('treinado'); },
    resultado(r) { ultRes = r; dentro = false; atual = null; show('resultado'); },
    pausa(b) { if (b) { if (atual === 'pausa' || (dentro && atual === 'configuracoes')) return; dentro = true; show('pausa'); } else if (dentro) hide(); },
  };
}
