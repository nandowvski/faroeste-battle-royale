// Regras do jogo: armas, itens, chapéus, jaquetas, personagens e níveis. Buffs sempre pequenos.
export const VERSION = 'v0.020';
// Poderes: item comum dá 1, raro dá 2 e épico dá 3. O texto sai sozinho dos números.
const NOME = { heal: 'na cura', def: 'de defesa', dmg: 'de dano', rate: 'de velocidade de disparo', reload: 'de recarga', draw: 'de saque', vel: 'de movimento', stam: 'de fôlego', crit: 'de crítico', gal: 'de galope' };
export const textoBuff = b => Object.entries(b).map(([k, v]) => `+${Math.round(v * 100)}% ${NOME[k]}`).join(' · ');
export const REVOLVERS = {
  cano_longo: { name: 'Revólver de Cano Longo', barrel: .24, metal: 0x6e6c70, frame: 0x8f7440, grip: 0x8a4626, price: 0, level: 1, rar: 0, buff: { dmg: .03 } },
  peacemaker: { name: 'Revólver Peacemaker', barrel: .19, metal: 0x5b5a60, frame: 0x55545a, grip: 0x6e3820, price: 400, level: 1, rar: 0, buff: { draw: .08 } },
  schofield: { name: 'Revólver Schofield', barrel: .2, metal: 0x8c8b90, frame: 0x7d7c82, grip: 0x3b2a20, price: 650, level: 5, rar: 0, buff: { reload: .08 } },
  navy: { name: 'Revólver Navy 1851', barrel: .21, metal: 0x4c5560, frame: 0xa8843c, grip: 0x9a5a30, price: 900, level: 10, rar: 1, buff: { dmg: .05, rate: .05 } },
  dourado: { name: 'Revólver Dourado', barrel: .2, metal: 0xc79a3e, frame: 0xd8ac48, grip: 0x7a3e22, price: 2400, level: 20, rar: 2, buff: { dmg: .1, reload: .1, draw: .15 } },
};
// visual do rifle (o dano é o mesmo)
export const RIFLES = { dourado: { name: 'Rifle Dourado', beta: 1, level: 1, rar: 2, buff: { dmg: .1, reload: .1, rate: .05 } } };
export const BETA = ['pack:beta', 'rev:dourado', 'rifle:dourado']; // presente permanente de quem joga a beta
const rev = { type: 'rev', dmg: 35, head: 1.7, tetoCabeca: 95, rate: .46, mag: 6, reload: 2.7, range: 130, fall: 38, certo: 60, spread: .0025, ads: .0004, kick: .034, draw: .34, zoom: 1.25, ammo: 'rev', long: 0 };
export const WEAPONS = {
  revolver: { ...rev, name: 'Revólver' },
  rifle: { type: 'rifle', name: 'Rifle', dmg: 20, head: 1.6, tetoCabeca: 48, rate: .32, auto: 1, mag: 15, reload: 3.0, range: 300, fall: 90, certo: 120, spread: .004, ads: .0008, kick: .024, draw: .5, zoom: 1.45, ammo: 'rifle', long: 1 },
  winchester: { type: 'winchester', name: 'Winchester', dmg: 75, head: 2, matador: 1, rate: 1.15, mag: 8, reload: 4.6, range: 480, fall: 220, certo: 200, spread: .003, ads: .0002, kick: .055, draw: .55, zoom: 2.2, ammo: 'win', long: 1 },
  // cada tiro solta 9 chumbos: devasta de perto, quase nada de longe
  escopeta: { type: 'escopeta', name: 'Escopeta', dmg: 11, chumbos: 9, cone: .05, head: 1.4, rate: .5, mag: 2, reload: 2.6, range: 60, fall: 7, perde: .92, certo: 40, spread: .002, ads: .001, kick: .085, draw: .5, zoom: 1.2, ammo: 'esc', long: 1 },
};
// raras do estande de tiro
WEAPONS.revolver_raro = { ...WEAPONS.revolver, name: 'Revólver Gravado', rare: 1, bonus: .1, crit: .05, skin: 'dourado' };
WEAPONS.rifle_raro = { ...WEAPONS.rifle, name: 'Rifle do Caçador', rare: 1, bonus: .1, crit: .05 };
WEAPONS.winchester_rara = { ...WEAPONS.winchester, name: 'Winchester de Prata', rare: 1, bonus: .1, crit: .10 };
WEAPONS.escopeta_rara = { ...WEAPONS.escopeta, name: 'Escopeta do Xerife', rare: 1, bonus: .1, crit: .05 };
export const AMMO = { rev: { name: 'Munição de Revólver', n: 60, max: 180 }, rifle: { name: 'Munição de Rifle', n: 60, max: 240 }, win: { name: 'Munição de Winchester', n: 60, max: 180 }, esc: { name: 'Cartuchos de Escopeta', n: 30, max: 90 } };
// prêmio surpresa de cada abate; cada tipo soma até 5 vezes
export const PREMIOS = { vel: { txt: 'de velocidade de movimento', icone: 'bota' }, dmg: { txt: 'de dano', icone: 'alvo' }, rate: { txt: 'de velocidade de disparo', icone: 'raio' } }, PREMIO = .05, PREMIO_MAX = 5;
export const DIFS = { facil: { mira: 2.2, reag: 1.8, cad: 1.5, dano: .7 }, medio: { mira: 1, reag: 1, cad: 1, dano: 1 }, dificil: { mira: .55, reag: .55, cad: .85, dano: 1 } };
export const HATS = {
  cowboy: { name: 'Chapéu de Cowboy', col: 0x7c4a2c, band: 0x4a2a1a, price: 250, level: 1, rar: 0, buff: { reload: .05 } },
  vaqueiro: { name: 'Chapéu do Vaqueiro', col: 0xb08850, band: 0x5e3820, price: 800, level: 5, rar: 0, buff: { draw: .08 } },
  pistoleiro: { name: 'Chapéu do Pistoleiro', col: 0x4a3022, band: 0x8c2a22, price: 1400, level: 8, rar: 1, buff: { dmg: .05, rate: .05 } },
  xerife: { name: 'Chapéu do Xerife', col: 0x2c2826, band: 0x1c1816, star: 1, price: 1800, level: 12, rar: 1, buff: { def: .08, reload: .08 } },
  fazendeiro: { name: 'Chapéu do Fazendeiro', col: 0xd2c3a0, band: 0x6a4a30, price: 2200, level: 16, rar: 2, buff: { def: .05, reload: .1, dmg: .15 } },
};
// jaquetas e equipamentos existem nas três raridades: a base é a comum, -1 a rara e -2 a épica
export const JACKETS = {
  couro: { name: 'Jaqueta de Couro', price: 500, level: 4, rar: 0, buff: { def: .08 } }, 'couro-1': { name: 'Jaqueta Reforçada', price: 1600, level: 13, rar: 1, buff: { def: .12, heal: .08 } }, 'couro-2': { name: 'Jaqueta do Bandoleiro', rar: 2, buff: { def: .2, heal: .1, dmg: .05 } },
  guarda_po: { name: 'Guarda-pó', price: 450, level: 3, rar: 0, buff: { stam: .1 } }, 'guarda_po-1': { name: 'Guarda-pó do Vaqueiro', price: 1400, level: 11, rar: 1, buff: { stam: .15, vel: .05 } }, 'guarda_po-2': { name: 'Guarda-pó do Caçador', rar: 2, buff: { stam: .25, vel: .08, crit: .03 } },
  la: { name: 'Jaqueta de Lã', price: 400, level: 1, rar: 0, buff: { heal: .1 } }, 'la-1': { name: 'Jaqueta de Inverno', price: 1300, level: 9, rar: 1, buff: { heal: .15, def: .08 } }, 'la-2': { name: 'Jaqueta do Barão', rar: 2, buff: { heal: .25, def: .15, reload: .1 } },
};
export const GEAR = {
  bandoleira: { name: 'Bandoleira de Couro', price: 300, level: 5, rar: 0, buff: { reload: .08 } }, 'bandoleira-1': { name: 'Bandoleira do Pistoleiro', price: 1100, level: 11, rar: 1, buff: { reload: .12, dmg: .05 } }, 'bandoleira-2': { name: 'Bandoleira do Xerife', rar: 2, buff: { reload: .2, rate: .08, dmg: .05 } },
  coldre: { name: 'Coldre de Couro', price: 200, level: 3, rar: 0, buff: { draw: .08 } }, 'coldre-1': { name: 'Coldre Rápido', price: 900, level: 7, rar: 1, buff: { draw: .15, rate: .05 } }, 'coldre-2': { name: 'Coldre do Duelista', rar: 2, buff: { draw: .25, rate: .08, crit: .03 } },
  esporas: { name: 'Esporas', price: 350, level: 2, rar: 0, buff: { gal: .1 } }, 'esporas-1': { name: 'Esporas de Prata', price: 1000, level: 9, rar: 1, buff: { gal: .15, stam: .08 } }, 'esporas-2': { name: 'Esporas de Ouro', rar: 2, buff: { gal: .2, stam: .15, vel: .05 } },
};
// a.gear guarda letra + raridade: 'b2c0' é bandoleira épica com coldre comum
export const doGear = (gear, l) => { const i = gear.indexOf(l); return i < 0 ? null : GEAR[(l === 'b' ? 'bandoleira' : 'coldre') + (+gear[i + 1] ? '-' + gear[i + 1] : '')]; };
export const poeGear = (gear, l, r) => gear.replace(new RegExp(l + '\\d?'), '') + l + (r || 0);
export const PACKS = { beta: { name: 'Pacote Beta', beta: 1, level: 1, rar: 2, items: ['rev:dourado', 'rifle:dourado'], txt: 'Revólver e rifle dourados' }, fronteira: { name: 'Pacote da Fronteira', price: 1000, level: 10, rar: 1, items: ['hat:vaqueiro', 'gear:coldre', 'gear:bandoleira'], txt: 'Vaqueiro, coldre e bandoleira' } };
export const CHARS = {
  cowboy: { name: 'Cowboy', hat: 'cowboy' }, xerife: { name: 'Xerife', hat: 'vaqueiro' }, foradalei: { name: 'Fora da Lei', hat: 'pistoleiro' }, cowgirl: { name: 'Cowgirl', hat: 'cowboy' }, jaqueta: { name: 'Jaqueta Longa', hat: 'xerife' },
};
export const SIMB = ['●', '◆', '★'], RAR = ['Comum', 'Raro', 'Épico'], RARC = ['#d8b56a', '#5fb4dc', '#c46fd0'];
export const MAXLV = 30, xpFor = lv => 200 + (lv - 1) * 90; // xp do nível lv para lv+1
export function levelOf(xp) { let lv = 1; while (lv < MAXLV && xp >= xpFor(lv)) { xp -= xpFor(lv); lv++; } return { lv, xp: lv >= MAXLV ? 0 : xp, need: xpFor(lv) }; }
export const BOTNAMES = ['Zé Pólvora', 'Maria Fumaça', 'Tonho Bala', 'Cascavel', 'João Poeira', 'Lobo Seco', 'Rosa Brava', 'Pé de Vento', 'Chico Faísca', 'Dama do Sul', 'Carcará', 'Nego D\'Água', 'Bento Ligeiro', 'Trovão', 'Tereza Tiro', 'Raposa', 'Mão de Ferro', 'Ana Coldre', 'Coiote', 'Juca Navalha', 'Falcão', 'Sete Léguas', 'Corisco', 'Dona Brasa', 'Urubu Rei', 'Tião Espora', 'Lampejo', 'Viúva Negra', 'Zeca Trinta', 'Pedra Lascada', 'Vento Norte', 'Severino', 'Jararaca', 'Olho Vivo', 'Lina Chumbo', 'Barba Ruiva', 'Gavião', 'Quebra Queixo', 'Mandacaru', 'Rita Rifle', 'Boca de Fogo', 'Sombra', 'Matias', 'Cangalha', 'Estrela', 'Bigode', 'Tatu', 'Flor de Cacto', 'Ferradura', 'Poeira'];

for (const T of [HATS, JACKETS, GEAR, REVOLVERS, RIFLES]) for (const k in T) if (T[k].buff) T[k].txt = textoBuff(T[k].buff);
