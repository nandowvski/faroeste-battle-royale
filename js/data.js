// Regras do jogo: armas, itens, chapéus, jaquetas, personagens e níveis. Buffs sempre pequenos.
export const VERSION = 'v0.020';
export const REVOLVERS = {
  cano_longo: { name: 'Revólver de Cano Longo', barrel: .24, metal: 0x6e6c70, frame: 0x8f7440, grip: 0x8a4626, price: 0, level: 1, rar: 0 },
  peacemaker: { name: 'Revólver Peacemaker', barrel: .19, metal: 0x5b5a60, frame: 0x55545a, grip: 0x6e3820, price: 400, level: 1, rar: 0 },
  schofield: { name: 'Revólver Schofield', barrel: .2, metal: 0x8c8b90, frame: 0x7d7c82, grip: 0x3b2a20, price: 650, level: 5, rar: 0 },
  navy: { name: 'Revólver Navy 1851', barrel: .21, metal: 0x4c5560, frame: 0xa8843c, grip: 0x9a5a30, price: 900, level: 10, rar: 1 },
  dourado: { name: 'Revólver Dourado', barrel: .2, metal: 0xc79a3e, frame: 0xd8ac48, grip: 0x7a3e22, price: 2400, level: 20, rar: 2 },
};
// visual do rifle (o dano é o mesmo)
export const RIFLES = { dourado: { name: 'Rifle Dourado', beta: 1, level: 1, rar: 2 } };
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
WEAPONS.revolver_raro = { ...WEAPONS.revolver, name: 'Revólver Gravado', rare: 1, bonus: .02, crit: .05, skin: 'dourado' };
WEAPONS.rifle_raro = { ...WEAPONS.rifle, name: 'Rifle do Caçador', rare: 1, bonus: .03, crit: .05 };
WEAPONS.winchester_rara = { ...WEAPONS.winchester, name: 'Winchester de Prata', rare: 1, bonus: .03, crit: .10 };
WEAPONS.escopeta_rara = { ...WEAPONS.escopeta, name: 'Escopeta do Xerife', rare: 1, bonus: .03, crit: .05 };
export const AMMO = { rev: { name: 'Munição de Revólver', n: 60, max: 180 }, rifle: { name: 'Munição de Rifle', n: 60, max: 240 }, win: { name: 'Munição de Winchester', n: 60, max: 180 }, esc: { name: 'Cartuchos de Escopeta', n: 30, max: 90 } };
// prêmio surpresa de cada abate; cada tipo soma até 5 vezes
export const PREMIOS = { vel: { txt: 'de velocidade de movimento', icone: 'bota' }, dmg: { txt: 'de dano', icone: 'alvo' }, rate: { txt: 'de velocidade de disparo', icone: 'raio' } }, PREMIO = .05, PREMIO_MAX = 5;
export const DIFS = { facil: { mira: 2.2, reag: 1.8, cad: 1.5, dano: .7 }, medio: { mira: 1, reag: 1, cad: 1, dano: 1 }, dificil: { mira: .55, reag: .55, cad: .85, dano: 1 } };
export const HATS = {
  cowboy: { name: 'Chapéu de Cowboy', col: 0x7c4a2c, band: 0x4a2a1a, price: 250, level: 1, rar: 0, buff: { reload: .03 }, txt: '+3% de recarga' },
  vaqueiro: { name: 'Chapéu do Vaqueiro', col: 0xb08850, band: 0x5e3820, price: 800, level: 5, rar: 0, buff: { draw: .08 }, txt: '+8% de saque' },
  pistoleiro: { name: 'Chapéu do Pistoleiro', col: 0x4a3022, band: 0x8c2a22, price: 1400, level: 8, rar: 1, buff: { rate: .05 }, txt: '+5% de velocidade de disparo' },
  xerife: { name: 'Chapéu do Xerife', col: 0x2c2826, band: 0x1c1816, star: 1, price: 1800, level: 12, rar: 1, buff: { dmg: .05 }, txt: '+5% de dano' },
  fazendeiro: { name: 'Chapéu do Fazendeiro', col: 0xd2c3a0, band: 0x6a4a30, price: 2200, level: 16, rar: 2, buff: { def: .05 }, txt: '+5% de defesa' },
};
export const JACKETS = {
  couro: { name: 'Jaqueta de Couro', col: 0x7c4a2c, buff: { def: .05 }, txt: '+5% de defesa' },
  guarda_po: { name: 'Guarda-pó', col: 0xb39468, buff: { stam: .08 }, txt: '+8% de fôlego' },
  la: { name: 'Jaqueta de Lã', col: 0x55402f, buff: { heal: .1 }, txt: '+10% na cura' },
};
export const GEAR = {
  bandoleira: { name: 'Bandoleira de Couro', price: 300, level: 5, rar: 1, buff: { reload: .1 }, txt: '+10% de recarga' },
  coldre: { name: 'Coldre de Couro', price: 200, level: 3, rar: 0, buff: { draw: .05 }, txt: '+5% de saque' },
  esporas: { name: 'Esporas', buff: {}, txt: '+10% de galope (tecla C)' },
};
export const PACKS = { beta: { name: 'Pacote Beta', beta: 1, level: 1, rar: 2, items: ['rev:dourado', 'rifle:dourado'], txt: 'Revólver e rifle dourados' }, fronteira: { name: 'Pacote da Fronteira', price: 1000, level: 10, rar: 1, items: ['hat:vaqueiro', 'gear:coldre', 'gear:bandoleira'], txt: 'Vaqueiro, coldre e bandoleira' } };
export const CHARS = {
  cowboy: { name: 'Cowboy', hat: 'cowboy' }, xerife: { name: 'Xerife', hat: 'vaqueiro' }, foradalei: { name: 'Fora da Lei', hat: 'pistoleiro' }, cowgirl: { name: 'Cowgirl', hat: 'cowboy' }, jaqueta: { name: 'Jaqueta Longa', hat: 'xerife' },
};
export const RAR = ['Comum', 'Raro', 'Épico'], RARC = ['#d8b56a', '#5fb4dc', '#c46fd0'];
export const MAXLV = 30, xpFor = lv => 200 + (lv - 1) * 90; // xp do nível lv para lv+1
export function levelOf(xp) { let lv = 1; while (lv < MAXLV && xp >= xpFor(lv)) { xp -= xpFor(lv); lv++; } return { lv, xp: lv >= MAXLV ? 0 : xp, need: xpFor(lv) }; }
export const BOTNAMES = ['Zé Pólvora', 'Maria Fumaça', 'Tonho Bala', 'Cascavel', 'João Poeira', 'Lobo Seco', 'Rosa Brava', 'Pé de Vento', 'Chico Faísca', 'Dama do Sul', 'Carcará', 'Nego D\'Água', 'Bento Ligeiro', 'Trovão', 'Tereza Tiro', 'Raposa', 'Mão de Ferro', 'Ana Coldre', 'Coiote', 'Juca Navalha', 'Falcão', 'Sete Léguas', 'Corisco', 'Dona Brasa', 'Urubu Rei', 'Tião Espora', 'Lampejo', 'Viúva Negra', 'Zeca Trinta', 'Pedra Lascada', 'Vento Norte', 'Severino', 'Jararaca', 'Olho Vivo', 'Lina Chumbo', 'Barba Ruiva', 'Gavião', 'Quebra Queixo', 'Mandacaru', 'Rita Rifle', 'Boca de Fogo', 'Sombra', 'Matias', 'Cangalha', 'Estrela', 'Bigode', 'Tatu', 'Flor de Cacto', 'Ferradura', 'Poeira'];
