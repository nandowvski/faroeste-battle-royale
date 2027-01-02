// Conta, perfil, loja, amigos, presença e convites. Sem conta, o perfil fica só neste navegador.
import { SUPABASE_URL, SUPABASE_KEY } from './config.js';
import { HATS, JACKETS, REVOLVERS, GEAR, PACKS, CHARS, BETA, PREMIO_NIVEL, MOEDAS_ABATE, moedasDaVaga, levelOf, comEfeito, ofertaAtual, VERSION, BUILD } from './data.js';

const client = globalThis.supabase?.createClient(SUPABASE_URL, SUPABASE_KEY) ?? null;
const ler = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const gravar = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch {} };
// quem entra ganha 2.000 moedas, mais 1.000 enquanto durar a beta (o banco dá o mesmo a quem cria conta)
const NOVO = () => ({ nick: 'Forasteiro', login: '', xp: 0, moedas: 3000, bonus: 1, personagem: 'cowboy', chapeu: null, revolver: 'cano_longo', coldre: false, bandoleira: false, equip: {}, itens: [...BETA] });
const ouvintes = { muda: new Set(), convite: new Set() };
const online = new Map(); let canalPresenca = null, canalConvites = null, meuStatus = 'No menu', ultimoPremio = 0;
const emitir = tipo => ouvintes.muda.forEach(f => f(account, tipo));
const falha = m => { throw new Error(m); };

// 'hat:cowboy@123' é o Chapéu de Cowboy com os efeitos da oferta 123 da loja
export const partes = id => { const [t, q] = id.split(':'), [k, o] = q.split('@'), b = k.split('-')[0]; return { t, q, k, o, vaga: t === 'gear' ? b : t, tipo: t === 'gear' ? b : ['rev', 'win', 'esc'].includes(t) ? 'arma' : t }; };
// os efeitos do pacote beta são sorteados uma vez para cada jogador
const sorteio = () => { const s = String(account.profile.id || account.profile.sorte || 0); let h = 7; for (const c of s) h = Math.imul(h, 31) + c.charCodeAt(0) >>> 0; return h % 1e6; };
export const semente = id => { const { o } = partes(id); return o ? 'L' + o : BETA.includes(id) ? 'L' + sorteio() : null; };
const LOJA = { hat: HATS, jaq: JACKETS, rev: REVOLVERS, gear: GEAR, pack: PACKS };
export const catalogo = id => { const { t, k, tipo } = partes(id), it = LOJA[t]?.[k]; return it ? t === 'pack' ? it : comEfeito(it, tipo, semente(id)) : null; };
const vestido = p => { if (!p.equip || !Object.keys(p.equip).length) p.equip = { ...(p.chapeu && { hat: p.chapeu }), ...(p.revolver && p.revolver !== 'cano_longo' && { rev: p.revolver }), ...(p.coldre && { coldre: 'coldre' }), ...(p.bandoleira && { bandoleira: 'bandoleira' }) }; return p; };

async function rpc(nome, args) {
  const { data, error } = await client.rpc(nome, args);
  if (error) falha(error.code === 'P0001' ? error.message : 'Não foi possível falar com o servidor.');
  return data;
}
async function funcao(corpo) {
  if (!client) falha('Servidor indisponível.');
  const { data, error } = await client.functions.invoke('conta', { body: corpo });
  if (error) falha('Não foi possível falar com o servidor.');
  if (data.erro) falha(data.erro);
  return data;
}
function desligar() {
  if (canalPresenca) client.removeChannel(canalPresenca);
  if (canalConvites) client.removeChannel(canalConvites);
  canalPresenca = canalConvites = null; online.clear();
}
function ligar(id) {
  desligar();
  canalPresenca = client.channel('online', { config: { presence: { key: id } } });
  canalPresenca.on('presence', { event: 'sync' }, () => {
    online.clear();
    for (const [k, v] of Object.entries(canalPresenca.presenceState())) online.set(k, v.at(-1)?.s ?? 'No menu');
    emitir('presenca');
  }).subscribe(st => { if (st === 'SUBSCRIBED') canalPresenca?.track({ s: meuStatus }); });
  canalConvites = client.channel('convites:' + id).on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'convites', filter: `para=eq.${id}` },
    p => ouvintes.convite.forEach(f => f({ de: p.new.de, nick: p.new.nick, codigo: p.new.codigo }))).subscribe();
}
async function carregar(user) {
  const { data } = await client.from('perfis').select('*').eq('id', user.id).maybeSingle();
  if (!data) { await client.auth.signOut(); return false; }
  account.user = user; account.profile = vestido(data); account.convidado = false; ligar(user.id); emitir('conta'); return true;
}
async function usarSessao(sessao) {
  if (!sessao) falha('Conta criada. Entre com seu login e senha.');
  const { data, error } = await client.auth.setSession(sessao);
  if (error || !await carregar(data.user)) falha('Não foi possível entrar.');
  gravar('faroeste.semconta', null);
}
const guardar = () => { gravar('faroeste.convidado', account.profile); emitir('perfil'); };
const aplicar = p => { account.profile = vestido(p); emitir('perfil'); return p; };

export const account = {
  client, user: null, profile: NOVO(), convidado: false, recuperando: false, ready: null,
  get logado() { return !!this.user || this.convidado; },
  on(cb) { ouvintes.muda.add(cb); return () => ouvintes.muda.delete(cb); },

  async entrar(login, senha) { await usarSessao((await funcao({ acao: 'entrar', login, senha })).sessao); },
  async criar(login, email, senha) { await usarSessao((await funcao({ acao: 'criar', login, email, senha })).sessao); },
  async esqueci(quem) {
    if (!client) falha('Servidor indisponível.');
    const volta = location.origin + location.pathname;
    if (quem.includes('@')) await client.auth.resetPasswordForEmail(quem.trim(), { redirectTo: volta });
    else await funcao({ acao: 'esqueci', login: quem, volta });
  },
  async novaSenha(senha) {
    const { error } = await client.auth.updateUser({ password: senha });
    if (error) falha('Não foi possível trocar a senha.');
    this.recuperando = false;
  },
  entrarConvidado() {
    this.user = null; this.convidado = true; { const g = ler('faroeste.convidado'), p = this.profile = { ...NOVO(), ...g }; if (g && !g.bonus) p.moedas = (g.moedas || 0) + 3000; p.sorte ||= Math.random() * 1e6 | 0; p.bonus = 1; p.itens = [...new Set([...p.itens, ...BETA])]; vestido(p); }
    guardar(); gravar('faroeste.semconta', 1); emitir('conta');
  },
  async sair() {
    desligar(); gravar('faroeste.semconta', null);
    if (this.user) await client.auth.signOut({ scope: 'local' });
    this.user = null; this.convidado = false; this.profile = NOVO(); emitir('conta');
  },

  async trocarNick(n) {
    n = String(n).trim();
    if (!/^[A-Za-zÀ-ÿ0-9_ .-]{3,16}$/.test(n)) falha('Use de 3 a 16 letras, números, espaço, _ . ou -');
    if (this.user) return aplicar(await rpc('trocar_nick', { p_nick: n }));
    this.profile.nick = n; guardar();
  },
  tem(id) { return id === 'rev:cano_longo' || this.profile.itens.includes(id); },
  equipado(id) {
    const { q, vaga } = partes(id), e = this.profile.equip || {};
    return id === 'rev:cano_longo' ? !e.rev : e[vaga] === q;
  },
  async comprar(id) {
    if (this.user) return aplicar(await rpc('comprar', { p_id: id }));
    const it = catalogo(id), p = this.profile;
    if (!it?.price) falha('Item inexistente.');
    if (partes(id).o && +partes(id).o !== ofertaAtual()) falha('A loja mudou. Veja os itens novos.');
    if (this.tem(id)) falha('Você já tem este item.');
    if (levelOf(p.xp).lv < it.level) falha(`Nível ${it.level} necessário.`);
    if (p.moedas < it.price) falha('Moedas insuficientes.');
    p.moedas -= it.price; p.itens = [...new Set([...p.itens, id, ...(it.items || []).map(i => i + '@' + ofertaAtual())])]; guardar();
  },
  async equipar(id) {
    if (this.user) return aplicar(await rpc('equipar', { p_id: id }));
    const { t, q, vaga } = partes(id), p = this.profile, e = p.equip;
    if (!this.tem(id) || t === 'pack') falha('Você não tem este item.');
    if (id === 'rev:cano_longo' || e[vaga] === q) delete e[vaga]; else e[vaga] = q;
    const b = v => e[v]?.split('@')[0]; p.chapeu = b('hat') || null; p.revolver = b('rev') || 'cano_longo'; p.coldre = !!e.coldre; p.bandoleira = !!e.bandoleira;
    guardar();
  },
  async personagem(id) {
    if (!CHARS[id]) falha('Personagem inexistente.');
    if (this.user) return aplicar(await rpc('escolher_personagem', { p_personagem: id }));
    this.profile.personagem = id; guardar();
  },
  // Prêmio de fim de partida. Com conta, o servidor calcula e limita; sem conta, a mesma conta roda aqui.
  async premiar({ colocacao, abates, modo, jogadores, segundos, comBot, proprios }) {
    if (this.user) {
      const q = { p_colocacao: colocacao | 0, p_abates: abates | 0, p_modo: modo, p_jogadores: jogadores | 0, p_segundos: segundos | 0 };
      // o servidor pode ainda estar com a função anterior, que só sabe se a pessoa usou um bot
      const r = !comBot ? await rpc('premiar', q) : await rpc('premiar', { ...q, p_proprios: proprios | 0 }).catch(() => rpc('premiar', { ...q, p_bot: true }));
      aplicar(r.perfil); return r;
    }
    const p = this.profile, antes = levelOf(p.xp).lv, agora = Date.now();
    let xp = 0, moedas = 0;
    if (jogadores >= 30 && segundos >= 30 && agora - ultimoPremio >= 90000) {
      const a = Math.min(Math.max(abates | 0, 0), 25), c = colocacao;
      xp = Math.min(30 + a * 25 + Math.min(segundos / 10 | 0, 90) + (c === 1 ? 200 : c <= 3 ? 120 : c <= 10 ? 60 : 0), 500);
      ultimoPremio = agora; p.xp += xp; moedas = (comBot ? Math.min(a, proprios | 0) * MOEDAS_ABATE : moedasDaVaga(c, Math.ceil(jogadores / ({ solo: 1, dupla: 2, trio: 3, esquadrao: 4 }[modo] || 1))) + a * MOEDAS_ABATE) + (levelOf(p.xp).lv - antes) * PREMIO_NIVEL; p.moedas += moedas; guardar();
    }
    return { xp, moedas, nivelAntes: antes, nivelDepois: levelOf(p.xp).lv };
  },

  async amigos() {
    if (!this.user) return [];
    return (await rpc('amigos')).map(a => ({ ...a, nivel: levelOf(a.xp).lv, online: online.has(a.id), status: online.get(a.id) ?? 'Offline' }));
  },
  travadas(placa, dados) { fetch(SUPABASE_URL + '/rest/v1/rpc/registrar_travadas', { method: 'POST', keepalive: true, headers: { apikey: SUPABASE_KEY, 'Content-Type': 'application/json' }, body: JSON.stringify({ p_versao: VERSION + '.' + BUILD, p_placa: placa, p_dados: dados }) }).catch(() => { }); },
  pedirAmizade(nick) { if (!this.user) falha('Entre na sua conta.'); return rpc('pedir_amizade', { p_nick: nick }); },
  responder(id, aceita) { return rpc('responder_amizade', { p_id: id, p_aceita: !!aceita }); },
  remover(id) { return rpc('remover_amigo', { p_id: id }); },
  online: id => online.get(id) ?? null,
  status(s) { if (s === meuStatus) return; meuStatus = s; canalPresenca?.track({ s }); },
  enviarConvite(id, codigo) { if (!this.user) falha('Entre na sua conta.'); return rpc('convidar', { p_id: id, p_codigo: codigo }); },
  onConvite(cb) { ouvintes.convite.add(cb); return () => ouvintes.convite.delete(cb); },
};

client?.auth.onAuthStateChange(ev => {
  if (ev === 'PASSWORD_RECOVERY') { account.recuperando = true; setTimeout(() => emitir('recuperar')); }
  if (ev === 'SIGNED_OUT' && account.user) setTimeout(() => { desligar(); account.user = null; account.profile = NOVO(); emitir('conta'); });
});
account.ready = (async () => {
  try {
    const s = client && (await client.auth.getSession()).data.session;
    if (s && await carregar(s.user)) return;
  } catch {}
  if (ler('faroeste.semconta')) account.entrarConvidado();
})();
