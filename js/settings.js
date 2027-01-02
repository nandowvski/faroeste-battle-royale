// Opções do jogador, guardadas no navegador. `settings` é um objeto vivo: leia direto dele.
export const DEF = {
  versao: 2,
  mira: { estilo: 'cruz', movimento: 'abre', cor: '#ffffff', tamanho: 8, abertura: 5, espessura: 2, ponto: true, contorno: true, opacidade: 1 },
  audio: { geral: .8, musica: .35, efeitos: .7, tiros: .9, ambiente: .4 },
  teclas: { frente: 'KeyW', tras: 'KeyS', esq: 'KeyA', dir: 'KeyD', correr: 'ShiftLeft', pular: 'Space', agachar: 'ControlLeft', usar: 'KeyE', recarregar: 'KeyR', cavalo: 'KeyV', espora: 'KeyC', empinar: 'KeyN', arma1: 'Digit1', arma2: 'Digit2', arma3: 'Digit3', dinamite: 'Digit4', cantil: 'Digit5', bandagem: 'Digit6', bife: 'Digit7', mapa: 'KeyM', inventario: 'Tab', largar: 'KeyG', alimentar: 'KeyF', escovar: 'KeyB', faca: 'AltLeft', binoculo: 'KeyH', lampiao: 'KeyL' },
  hud: { escala: 1, minimapa: true, zoom: 1, bussola: true, buffs: true, dano: true, fps: true, dicas: true },
  camera: { fov1: 75, maos1: 0, fov3: 75, dist3: 3.6 },
  graficos: { qualidade: 'alto', escala: 1, distancia: 1, sombras: 'alta', limiteFps: 0, direto: true, telaCheia: true, sens: 1, sensMira: .7, sensBino: 1, inverterY: false },
};
export const PRESETS = { alto: { escala: 1, distancia: 1, sombras: 'alta' }, medio: { escala: .85, distancia: .8, sombras: 'media' }, baixo: { escala: .65, distancia: .6, sombras: 'off' } };
export const KEYS = DEF.teclas;
const CHAVE = 'faroeste.opcoes';
const juntar = (base, x) => { const o = {}; for (const k in base) { const b = base[k], v = x?.[k]; o[k] = b && typeof b === 'object' ? juntar(b, v) : typeof v === typeof b ? v : b; } return o; };
let salvo = null; try { salvo = JSON.parse(localStorage.getItem(CHAVE)); } catch {}
export const settings = juntar(DEF, salvo);
if (salvo && !(salvo.versao >= 2)) { settings.versao = 2; if (settings.teclas.agachar === 'KeyX') settings.teclas.agachar = 'ControlLeft'; }
const ouvintes = new Set();
export function saveSettings() { try { localStorage.setItem(CHAVE, JSON.stringify(settings)); } catch {} ouvintes.forEach(f => f(settings)); }
export function onSettings(cb) { ouvintes.add(cb); return () => ouvintes.delete(cb); }
