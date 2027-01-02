// Regras do jogo: armas, itens, chapéus, jaquetas, personagens e níveis. Buffs sempre pequenos.
export const VERSION = 'v0.600', BUILD = 13, /* sobe 1 a cada envio, junto com o número no versao.txt: é o que avisa a aba velha */ NOVO = '?' + VERSION; // NOVO vai no endereço dos modelos e texturas: versão nova nunca usa arquivo velho guardado no navegador
// Efeitos: cada item dá um só, de qualquer tipo. Comum vale 5%, raro 10% e épico 15%. O texto sai sozinho dos números.
const NOME = { draw: 'de saque', critd: 'de dano crítico', crit: 'de chance de crítico', vel: 'de movimento a pé', prec: 'de precisão de longe', reload: 'de recarga', rate: 'de velocidade de disparo', def: 'de defesa', heal: 'na cura', stam: 'de fôlego a pé', gal: 'de velocidade do cavalo', tox: 'contra a chuva tóxica', sil: 'de passo silencioso', mira: 'de mira estável', dmg: 'de dano' };
export const textoBuff = b => Object.entries(b).map(([k, v]) => `+${Math.round(v * 100)}% ${NOME[k]}`).join(' · ');
// ---------- efeitos sorteados ----------
// O sorteio sai sempre igual para a mesma semente: 'L123' é a oferta 123 da loja (troca a cada 12 h) e um número é um item da partida.
export const LOJA_H = 12, ofertaAtual = () => Math.floor(Date.now() / (LOJA_H * 3600e3)), faltaOferta = () => LOJA_H * 3600e3 - Date.now() % (LOJA_H * 3600e3);
// esporas, kit e cantil têm sempre o efeito da sua função; o resto sorteia entre todos
const PODE = ['draw', 'critd', 'crit', 'vel', 'prec', 'reload', 'rate', 'def', 'heal', 'stam', 'gal', 'tox', 'sil', 'mira'], FIXO = { esporas: 'gal', kit: 'heal', cantilm: 'stam' }, FORCA = [.05, .1, .15], FORCAV = [.1, .2, .25]; // o que o vendedor ambulante vende é mais forte: semente que começa com V. Com Z é lendário (30%): só o presente secreto dele
export const lendario = s => String(s ?? '')[0] === 'Z';
const cacheP = new Map();
export function efeitos(tipo, rar, s, nome = '') { // {efeito: valor}
  const chave = tipo + rar + nome + '|' + s; let b = cacheP.get(chave); if (b) return b; let h = 2166136261; for (const c of chave) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h = Math.imul(h ^ h >>> 15, 2246822519); h ^= h >>> 13; h = Math.imul(h, 3266489917); h ^= h >>> 16;
  b = { [FIXO[tipo] || PODE[(h >>> 0) % PODE.length]]: lendario(s) ? .3 : (String(s)[0] === 'V' ? FORCAV : FORCA)[Math.min(rar, 2)] }; cacheP.set(chave, b); return b;
}
const cacheI = new Map();
export function comEfeito(base, tipo, s) { if (!base) return base; s ??= 'L0'; const k = base.name + s; let o = cacheI.get(k); if (!o) { const buff = efeitos(tipo, base.rar || 0, s, base.name); cacheI.set(k, o = { ...base, ...(lendario(s) ? { rar: 3 } : {}), buff, txt: textoBuff(buff) }); } return o; }
const PRECO = [300, 1000, 2000]; // comum, raro e épico
export const PREMIO_NIVEL = 250, moedasDaVaga = (pos, times) => times > 1 ? 50 + Math.round(200 * (times - Math.min(Math.max(pos, 1), times)) / (times - 1)) : 50; // 250 para quem vence, 50 para o último
export const REVOLVERS = {
  cano_longo: { name: 'Revólver de Cano Longo', barrel: .24, metal: 0x6e6c70, frame: 0x8f7440, grip: 0x8a4626, price: 0, level: 1, rar: 0 },
  peacemaker: { name: 'Revólver Peacemaker', barrel: .19, metal: 0x5b5a60, frame: 0x55545a, grip: 0x6e3820, price: PRECO[0], level: 1, rar: 0 },
  schofield: { name: 'Revólver Schofield', barrel: .2, metal: 0x8c8b90, frame: 0x7d7c82, grip: 0x3b2a20, price: PRECO[0], level: 5, rar: 0 },
  navy: { name: 'Revólver Navy 1851', barrel: .21, metal: 0x4c5560, frame: 0xa8843c, grip: 0x9a5a30, price: PRECO[1], level: 10, rar: 1 },
  dourado: { name: 'Revólver Dourado', barrel: .2, metal: 0xc79a3e, frame: 0xd8ac48, grip: 0x7a3e22, price: PRECO[2], level: 20, rar: 2 },
};
// aparência escolhida para cada tipo de arma: campo do jogador, semente e tabela
export const PELES = { rev: ['skin', 'rev', REVOLVERS], winchester: ['win', 'win', {}], escopeta: ['esc', 'esc', {}] };
export const pele = (a, tipo) => a[PELES[tipo][0]], peleItem = (a, tipo) => { const [c, p, T] = PELES[tipo]; return comEfeito(T[a[c]], 'arma', a.pod[p]); };
export const BETA = ['pack:beta', 'rev:dourado', 'hat:pistoleiro-9', 'jaq:couro-9']; // presente permanente de quem joga a beta
const rev = { type: 'rev', dmg: 35, head: 1.7, tetoCabeca: 95, rate: .46, mag: 6, reload: 2.7, range: 130, fall: 38, certo: 60, spread: .0025, ads: .0004, kick: .034, draw: .34, zoom: 1.25, ammo: 'rev', long: 0 };
export const WEAPONS = {
  revolver: { ...rev, name: 'Revólver' },
  winchester: { type: 'winchester', name: 'Winchester', dmg: 50, head: 2, rate: 1.15, mag: 8, reload: 4.6, range: 480, fall: 220, certo: 200, spread: .003, ads: .0002, kick: .055, draw: .55, zoom: 2.2, ammo: 'win', long: 1 },
  // cada tiro solta 9 chumbos: devasta de perto, quase nada de longe
  escopeta: { type: 'escopeta', name: 'Escopeta', dmg: 11, chumbos: 9, cone: .05, head: 1.4, rate: .5, mag: 2, reload: 2.6, range: 60, fall: 7, perde: .92, certo: 40, spread: .002, ads: .001, kick: .085, draw: .5, zoom: 1.2, ammo: 'esc', long: 1 },
};
// raras do estande de tiro
WEAPONS.revolver_raro = { ...WEAPONS.revolver, name: 'Revólver Gravado', rare: 1, rar: 1, skin: 'dourado' };
WEAPONS.winchester_rara = { ...WEAPONS.winchester, name: 'Winchester Dourada', rare: 1, rar: 1 };
WEAPONS.escopeta_rara = { ...WEAPONS.escopeta, name: 'Escopeta do Xerife', rare: 1, rar: 1 };
export const AMMO = { rev: { name: 'Munição de Revólver', n: 60, max: 180 }, win: { name: 'Munição de Winchester', n: 60, max: 180 }, esc: { name: 'Cartuchos de Escopeta', n: 30, max: 90 } };
// cada abate vale moedas no fim da partida
export const MOEDAS_ABATE = 25;
export const DIFS = { facil: { mira: 2.2, reag: 1.8, cad: 1.5, dano: .7 }, medio: { mira: 1, reag: 1, cad: 1, dano: 1 }, dificil: { mira: .55, reag: .55, cad: .85, dano: 1 } };
export const HATS = {
  cowboy: { name: 'Chapéu de Cowboy', col: 0x7c4a2c, band: 0x4a2a1a, price: PRECO[0], level: 1, rar: 0 },
  vaqueiro: { name: 'Chapéu do Vaqueiro', col: 0xb08850, band: 0x5e3820, price: PRECO[0], level: 5, rar: 0 },
  rancheiro: { name: 'Chapéu do Rancheiro', col: 0x6b5a44, band: 0x2e2620, price: PRECO[0], level: 3, rar: 0 },
  apostador: { name: 'Chapéu do Apostador', col: 0x5c1f22, band: 0x1c1414, price: PRECO[1], level: 10, rar: 1 },
  barao: { name: 'Chapéu do Barão', col: 0x1c1a1e, band: 0xd8ac48, price: PRECO[2], level: 14, rar: 2 },
  mariachi: { name: 'Chapéu do Mariachi', col: 0xe8dcc0, band: 0xb02c28, price: PRECO[2], level: 18, rar: 2 },
  pistoleiro: { name: 'Chapéu do Pistoleiro', col: 0x4a3022, band: 0x8c2a22, price: PRECO[1], level: 8, rar: 1 },
  xerife: { name: 'Chapéu do Xerife', col: 0x2c2826, band: 0x1c1816, star: 1, price: PRECO[1], level: 12, rar: 1 },
  fazendeiro: { name: 'Chapéu do Fazendeiro', col: 0xd2c3a0, band: 0x6a4a30, price: PRECO[2], level: 16, rar: 2 },
  'pistoleiro-9': { name: 'Chapéu do Pioneiro', beta: 1, level: 1, rar: 2 },
};
// arma achada na partida: a especial sai rara ou épica conforme a semente
export const armaRar = it => !WEAPONS[it.id].rare ? 0 : lendario(it.s) ? 3 : it.s == null ? 1 : (+String(it.s).replace(/^\D/, '')) % 10 < 4 ? 2 : 1, armaItem = it => comEfeito({ ...WEAPONS[it.id], rar: armaRar(it) }, 'arma', it.s);
// jaquetas e equipamentos existem nas três raridades: a base é a comum, -1 a rara e -2 a épica
export const JACKETS = {
  'couro-9': { name: 'Jaqueta do Pioneiro', beta: 1, level: 1, rar: 2 },
  couro: { name: 'Jaqueta de Couro', price: PRECO[0], level: 4, rar: 0 }, 'couro-1': { name: 'Jaqueta Reforçada', price: PRECO[1], level: 13, rar: 1 }, 'couro-2': { name: 'Jaqueta do Bandoleiro', price: PRECO[2], level: 18, rar: 2 },
  guarda_po: { name: 'Guarda-pó', price: PRECO[0], level: 3, rar: 0 }, 'guarda_po-1': { name: 'Guarda-pó do Vaqueiro', price: PRECO[1], level: 11, rar: 1 }, 'guarda_po-2': { name: 'Guarda-pó do Caçador', price: PRECO[2], level: 17, rar: 2 },
  la: { name: 'Jaqueta de Lã', price: PRECO[0], level: 1, rar: 0 }, 'la-1': { name: 'Jaqueta de Inverno', price: PRECO[1], level: 9, rar: 1 }, 'la-2': { name: 'Jaqueta do Barão', price: PRECO[2], level: 15, rar: 2 },
};
export const GEAR = {
  cantilm: { name: 'Cantil de Cobre', price: PRECO[0], level: 2, rar: 0 }, 'cantilm-1': { name: 'Cantil de Prata', price: PRECO[1], level: 8, rar: 1 }, 'cantilm-2': { name: 'Cantil do Explorador', price: PRECO[2], level: 13, rar: 2 },
  kit: { name: 'Kit de Curativos', price: PRECO[0], level: 1, rar: 0 }, 'kit-1': { name: 'Kit do Médico', price: PRECO[1], level: 7, rar: 1 }, 'kit-2': { name: 'Kit do Cirurgião', price: PRECO[2], level: 13, rar: 2 },
  bandoleira: { name: 'Bandoleira de Couro', price: PRECO[0], level: 5, rar: 0 }, 'bandoleira-1': { name: 'Bandoleira do Pistoleiro', price: PRECO[1], level: 11, rar: 1 }, 'bandoleira-2': { name: 'Bandoleira do Xerife', price: PRECO[2], level: 16, rar: 2 },
  coldre: { name: 'Coldre de Couro', price: PRECO[0], level: 3, rar: 0 }, 'coldre-1': { name: 'Coldre Rápido', price: PRECO[1], level: 7, rar: 1 }, 'coldre-2': { name: 'Coldre do Duelista', price: PRECO[2], level: 14, rar: 2 },
  esporas: { name: 'Esporas', price: PRECO[0], level: 2, rar: 0 }, 'esporas-1': { name: 'Esporas de Prata', price: PRECO[1], level: 9, rar: 1 }, 'esporas-2': { name: 'Esporas de Ouro', price: PRECO[2], level: 15, rar: 2 },
};
// a.gear guarda letra + raridade: 'b2c0' é bandoleira épica com coldre comum
export const doGear = (gear, l) => { const i = gear.indexOf(l); return i < 0 ? null : GEAR[(l === 'b' ? 'bandoleira' : 'coldre') + (+gear[i + 1] ? '-' + gear[i + 1] : '')]; };
export const poeGear = (gear, l, r) => gear.replace(new RegExp(l + '\\d?'), '') + l + (r || 0);
export const PACKS = { beta: { name: 'Pacote Beta', beta: 1, level: 1, rar: 2, items: ['rev:dourado', 'hat:pistoleiro-9', 'jaq:couro-9'], txt: 'Revólver, chapéu e jaqueta épicos, com efeito de 15% cada, e mais 1.000 moedas' }, novato: { name: 'Pacote do Novato', price: 750, level: 3, rar: 0, items: ['hat:cowboy', 'gear:coldre', 'gear:bandoleira'], txt: 'Chapéu de Cowboy, coldre e bandoleira comuns' }, fronteira: { name: 'Pacote da Fronteira', price: 2500, level: 10, rar: 1, items: ['hat:pistoleiro', 'jaq:couro-1', 'gear:esporas-1'], txt: 'Chapéu do Pistoleiro, Jaqueta Reforçada e Esporas de Prata' }, barao: { name: 'Pacote do Barão', price: 5000, level: 17, rar: 2, items: ['hat:barao', 'rev:dourado', 'jaq:guarda_po-2'], txt: 'Chapéu do Barão, Revólver Dourado e guarda-pó épico' } };
export const CHARS = {
  cowboy: { name: 'Cowboy', hat: 'cowboy' }, xerife: { name: 'Xerife', hat: 'vaqueiro' }, foradalei: { name: 'Fora da Lei', hat: 'pistoleiro' }, cowgirl: { name: 'Cowgirl', hat: 'cowboy' }, jaqueta: { name: 'Jaqueta Longa', hat: 'xerife' },
};
export const SIMB = ['●', '◆', '★', '✦'], RAR = ['Comum', 'Raro', 'Épico', 'Lendário'], RARC = ['#d9d4c8', '#5fb4dc', '#c97be0', '#ffb52e'];
export const MAXLV = 30, xpFor = lv => lv < 10 ? 150 + (lv - 1) * 20 : lv < 20 ? 600 + (lv - 10) * 60 : 2000 + (lv - 20) * 200; // rápido até o 10, mais lento até o 20 e bem mais lento até o 30; // xp do nível lv para lv+1
export function levelOf(xp) { let lv = 1; while (lv < MAXLV && xp >= xpFor(lv)) { xp -= xpFor(lv); lv++; } return { lv, xp: lv >= MAXLV ? 0 : xp, need: xpFor(lv) }; }
export const BOTNAMES = ['Zé Pólvora', 'Maria Fumaça', 'Tonho Bala', 'Cascavel', 'João Poeira', 'Lobo Seco', 'Rosa Brava', 'Pé de Vento', 'Chico Faísca', 'Dama do Sul', 'Carcará', 'Nego D\'Água', 'Bento Ligeiro', 'Trovão', 'Tereza Tiro', 'Raposa', 'Mão de Ferro', 'Ana Coldre', 'Coiote', 'Juca Navalha', 'Falcão', 'Sete Léguas', 'Corisco', 'Dona Brasa', 'Urubu Rei', 'Tião Espora', 'Lampejo', 'Viúva Negra', 'Zeca Trinta', 'Pedra Lascada', 'Vento Norte', 'Severino', 'Jararaca', 'Olho Vivo', 'Lina Chumbo', 'Barba Ruiva', 'Gavião', 'Quebra Queixo', 'Mandacaru', 'Rita Chumbinho', 'Boca de Fogo', 'Sombra', 'Matias', 'Cangalha', 'Estrela', 'Bigode', 'Tatu', 'Flor de Cacto', 'Ferradura', 'Poeira'];
export const SEG = { segura: 'dinamite', segcantil: 'cantil', segband: 'bandagem', segbife: 'bife' }; // ação de ter o item na mão
