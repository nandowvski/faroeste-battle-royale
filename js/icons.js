// Ícones de linha (dourados pelo CSS) e desenhos coloridos dos espaços do HUD.
const P = {
  jogar: '<circle cx="12" cy="12" r="10"/><path d="M10 8l6 4-6 4z"/>',
  config: '<circle cx="12" cy="12" r="3.2"/><path d="M10.3 2h3.4l.5 2.8 1.8.8 2.4-1.7 2.4 2.4-1.7 2.4.8 1.8 2.8.5v3.4l-2.8.5-.8 1.8 1.7 2.4-2.4 2.4-2.4-1.7-1.8.8-.5 2.6h-3.4l-.5-2.6-1.8-.8-2.4 1.7-2.4-2.4 1.7-2.4-.8-1.8L1.300 13.700v-3.400l2.800-.5.800-1.800-1.700-2.400 2.400-2.400 2.400 1.700 1.800-.8z"/>',
  amigos: '<circle cx="9" cy="8" r="3.5"/><path d="M2 20c0-4 3-6.5 7-6.5s7 2.500 7 6.500zM16 5a3.3 3.3 0 010 6.400M18 14c2.500.8 4 2.800 4 6h-3"/>',
  loja: '<path d="M5 8h14l1 13H4zM8.500 10V6.500a3.500 3.500 0 017 0V10"/>',
  encolher: '<path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/>', sair: '<path d="M14 4H4v16h10M9 12h12M17 8l4 4-4 4"/>',
  voltar: '<path d="M11 6l-6 6 6 6M5 12h15"/>', seta: '<path d="M9 5l7 7-7 7"/>', ir: '<path d="M4 12h15M13 6l6 6-6 6"/>',
  pessoa: '<circle cx="12" cy="7.500" r="4" fill="currentColor"/><path d="M4 21c0-5 3.500-7 8-7s8 2 8 7z" fill="currentColor"/>',
  cadeado: '<rect x="5" y="10" width="14" height="11" rx="1.500" fill="currentColor"/><path d="M8 10V7a4 4 0 018 0v3"/>',
  olho: '<path d="M2 12s3.500-6 10-6 10 6 10 6-3.500 6-10 6-10-6-10-6z"/><circle cx="12" cy="12" r="3" fill="currentColor"/>',
  email: '<rect x="3" y="5" width="18" height="14" rx="1.500"/><path d="M3 7l9 7 9-7"/>',
  copiar: '<rect x="8" y="8" width="12" height="13" rx="1.500"/><path d="M16 8V3H4v13h4"/>',
  chave: '<circle cx="8" cy="15" r="5"/><path d="M11.500 11.500L21 2m-4 4l3 3m-6 0l2.500 2.500"/>',
  mais: '<path d="M12 8v8M8 12h8"/><rect x="4" y="3" width="16" height="18" rx="2"/>',
  maisAmigo: '<circle cx="9" cy="8" r="3.500"/><path d="M2 20c0-4 3-6.500 7-6.500s7 2.500 7 6.500zM19 8v6M16 11h6"/>',
  ok: '<path d="M5 12l5 5 9-10"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>',
  estrela: '<path d="M12 2l2.400 7.600L22 12l-7.600 2.400L12 22l-2.400-7.600L2 12l7.600-2.400z" fill="currentColor"/>',
  chuva: '<path d="M7 14a4 4 0 0 1 .5-8A5.500 5.500 0 0 1 18 7.500 3.300 3.300 0 0 1 17.500 14zM8 17l-1 3M12.500 17l-1 3M17 17l-1 3"/>',
  passo: '<path d="M8.500 3c2 0 3 2 3 4.500S10.500 11 10.500 12H7C7 10.500 5.800 9.500 5.800 7S6.800 3 8.500 3zM7.200 14h3.200c.3 2-.2 3.200-1.600 3.200S7 16 7.200 14zM16 8c1.700 0 2.700 1.500 2.700 4s-1.200 3.500-1.200 5H14c0-1-1-2-1-4.500S14 8 16 8zM14 18.500h3.300c.2 1.800-.4 2.800-1.700 2.800s-1.800-1-1.600-2.800z"/>',
  jaqueta: '<path d="M8.500 3L3 6.500 4.500 13l2-.5V21h4.700V8L8.500 3zM15.500 3L21 6.500 19.500 13l-2-.5V21h-4.700V8l2.700-5zM10 3.200L12 6l2-2.800z"/>',
  chapeu: '<path d="M2 15c3 3.500 17 3.500 20 0-1.500-1-3-1-4.500-.5L16 7c-1-2-3-.5-4-.5S9 5 8 7l-1.500 7.500C5 14 3.500 14 2 15zM6.800 12.500c3 1 7.400 1 10.400 0"/>',
  revolver: '<path d="M2 7h19v4h-7l-1 2H9.500L8 20H3.500l2-7L3 11zM9.500 13c0 3 3.500 3 3.500 0"/>',
  cinto: '<path d="M2 14L18 4l4 5L6 20zM7 12l3 4M10 10l3 4M13 8l3 4M16 6l3 4"/>',
  presente: '<path d="M3 8h18v4H3zM5 12v9h14v-9M12 8v13M12 8C9 8 6 6.500 7.500 4S12 5 12 8c0-3 3-6.500 4.500-4S15 8 12 8"/>',
  espadas: '<path d="M4 4l12 12m-2 3l5-5m-2 2l4 4M20 4L8 16m2 3l-5-5m2 2l-4 4"/>',
  sala: '<path d="M4 21V9l8-6 8 6v12zM8 21v-9h8v9M8 15h8M8 18h8"/>',
  caveira: '<path d="M12 2C6.500 2 3.500 5.500 3.500 10c0 3 1.500 4.500 3 5.500V20h3v-2h1.500v2h2v-2h1.500v2h3v-4.500c1.500-1 3-2.500 3-5.500 0-4.500-3-8-8.500-8zM8.300 9a2 2 0 110 4 2 2 0 010-4zm7.400 0a2 2 0 110 4 2 2 0 010-4z" fill="currentColor" fill-rule="evenodd" stroke="none"/>',
  gota: '<path d="M12 3s6.500 7.500 6.500 12a6.500 6.500 0 01-13 0C5.500 10.500 12 3 12 3z" fill="currentColor"/>',
  coracao: '<path d="M12 21C5 15.500 2.500 12 2.500 8.300A5 5 0 0112 6a5 5 0 019.500 2.300C21.500 12 19 15.500 12 21z" fill="currentColor"/>',
  recarga: '<path d="M5 21v-9c0-2.500 1-4.500 2-6 1 1.500 2 3.500 2 6v9zM10.500 21v-9c0-2.500 1-4.500 2-6 1 1.500 2 3.500 2 6v9zM16 21v-9c0-2.500 1-4.500 2-6 1 1.500 2 3.500 2 6v9z" fill="currentColor" stroke="none"/>',
  folego: '<path d="M2 9h11a3 3 0 10-3-3M2 13h16a3 3 0 11-3 3M2 17h8a2.500 2.500 0 11-2.500 2.500"/>',
  bota: '<path d="M7 3h7v10l6 3v4H5v-6z" fill="currentColor"/>',
  cavalo: '<path d="M6 21l1-7-3-1 2-5 5-3V2l3 3c4 2 5 8 5 16h-8c0-4 4-5 3-9-1 3-4 3-4 6z"/>',
  escudo: '<path d="M12 2l8 3v7c0 5-4 8-8 10-4-2-8-5-8-10V5z"/>', raio: '<path d="M13 2L5 14h6l-1 8 9-13h-6z" fill="currentColor"/>',
  alvo: '<circle cx="12" cy="12" r="8"/><path d="M12 1v7M12 16v7M1 12h7M16 12h7"/>',
  igreja: '<path d="M12 2v5M10 4h4M7 21V11l5-4 5 4v10zM3 21v-6l4-2M21 21v-6l-4-2M10.500 21v-4h3v4"/>',
  saloon: '<path d="M4 21V8h16v13M3 8l2-4h14l2 4M7 12h3v3H7zM14 12h3v3h-3zM10 21v-3h4v3"/>',
  casa: '<path d="M3 11l9-7 9 7M5 10v11h14V10M10 21v-6h4v6"/>',
  rio: '<path d="M2 9c3-3 5 3 8 0s5 3 8 0l4-1M2 16c3-3 5 3 8 0s5 3 8 0l4-1"/>',
  montanha: '<path d="M2 20l7-13 4 7 3-4 6 10z"/>', cacto: '<path d="M10 22V4a2 2 0 014 0v18M10 14H7a2 2 0 01-2-2V8M14 11h3a2 2 0 002-2V6"/>',
  maos: '<g stroke="none" fill="currentColor"><g id="hf" transform="rotate(16 8 15)"><rect x="3.600" y="10.500" width="7.800" height="9.500" rx="2.600"/><rect x="3.600" y="5.600" width="1.700" height="8" rx=".85"/><rect x="5.650" y="4" width="1.700" height="9" rx=".85"/><rect x="7.700" y="4.200" width="1.700" height="9" rx=".85"/><rect x="9.750" y="5.800" width="1.650" height="8" rx=".82"/><rect x="1.300" y="10.600" width="1.700" height="5.600" rx=".85" transform="rotate(-32 2 16)"/><rect x="5" y="18.500" width="5" height="4.500"/></g><g transform="matrix(-1 0 0 1 24 0) rotate(16 8 15)" opacity=".72"><rect x="3.600" y="10.500" width="7.800" height="9.500" rx="2.600"/><rect x="3.600" y="5.600" width="1.700" height="8" rx=".85"/><rect x="5.650" y="4" width="1.700" height="9" rx=".85"/><rect x="7.700" y="4.200" width="1.700" height="9" rx=".85"/><rect x="9.750" y="5.800" width="1.650" height="8" rx=".82"/><rect x="1.300" y="10.600" width="1.700" height="5.600" rx=".85" transform="rotate(-32 2 16)"/><rect x="5" y="18.500" width="5" height="4.500"/></g></g><path d="M12 .8v2M8.300 1.300l.7 1.700M15.700 1.300l-.7 1.700" stroke-width="1.200"/>',
  estrada: '<path d="M2 12h4M10 12h4M18 12h4"/>',
};
export const ic = (n, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">${P[n] || ''}</svg>`;

const arma = (cano, corpo, cabo) => `<g transform="rotate(-38 32 32)">${cabo}${corpo}${cano}</g>`;
const R = (x, y, w, h, c, r = 1) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`;
const longa = (metal, extra = '') => arma(R(30, 27, 34, 3.5, metal) + R(34, 31, 22, 2.5, '#4a4850') + extra, R(22, 27, 16, 8, '#5b5a60', 2), '<path d="M23 28L2 33v10l8-1 14-8z" fill="#8a4626"/>');
export const ITENS = {
  revolver: arma(R(32, 24, 28, 5, '#8d8b92') + R(56, 21, 3, 3, '#8d8b92'), R(20, 22, 16, 11, '#6e6c72', 3) + R(24, 24, 9, 7, '#a7a5ab', 2) + '<path d="M27 33q2 9 9 2" fill="none" stroke="#8d8b92" stroke-width="2"/>', '<path d="M21 28L10 47q4 5 10 2l8-17z" fill="#8a4626"/>'),
  winchester: longa('#8d8b92', R(36, 30, 14, 5, '#a8652f') + '<path d="M26 35q0 9 10 5" fill="none" stroke="#c9a04a" stroke-width="2.500"/>'),
  escopeta: arma(R(30, 25.500, 32, 3.200, '#8d8b92') + R(30, 29.500, 32, 3.200, '#6e6c72') + R(34, 32.500, 15, 4, '#8a4626', 2), R(20, 25, 13, 10, '#5b5a60', 2) + '<path d="M21 35q2 6 9 0" fill="none" stroke="#c9a04a" stroke-width="2"/>', '<path d="M21 27L2 34v10l8-1 12-8z" fill="#8a4626"/>'),
  dinamite: `<g transform="rotate(20 32 32)">${R(20, 20, 8, 34, '#b23a2c', 3)}${R(29, 18, 8, 36, '#cc4a36', 3)}${R(38, 20, 8, 34, '#a33326', 3)}${R(19, 32, 28, 6, '#d8b56a')}<path d="M33 18q0-10 10-10" stroke="#5a4a3a" stroke-width="2" fill="none"/><circle cx="45" cy="8" r="3.500" fill="#ffc14a"/></g>`,
  cantil: `${R(27, 9, 10, 9, '#5b5a60', 2)}<circle cx="32" cy="37" r="20" fill="#8a4a2a"/><circle cx="32" cy="37" r="14" fill="#a35c34"/><path d="M14 30q18-22 36 0" stroke="#4a2a1a" stroke-width="3" fill="none"/><path d="M14 40h36" stroke="#5a301c" stroke-width="4"/>`,
  bife: '<path d="M10 38C5 26 14 12 29 10c13-2 26 6 27 20 1 12-8 15-15 16-6 1-8 8-16 8-8 0-13-8-15-16z" fill="#f3dfc0" stroke="#8a4a34" stroke-width="2"/><path d="M15 37c-4-9 3-20 15-22 11-1.500 21 5 21.500 15.500.5 8-6 10.500-12 11.500-7 1-8 7-14.500 7.500-5 .3-8.500-6-10-12.500z" fill="#b5402e"/><path d="M20 33c1-7 6-11 13-12M27 41c3-5 8-7 14-8M38 24c3 .5 5 2 6 4" stroke="#de8672" stroke-width="2.500" fill="none" stroke-linecap="round"/><circle cx="25" cy="31" r="5" fill="#fff6e4" stroke="#d8b78e" stroke-width="1.500"/><circle cx="25" cy="31" r="2" fill="#d99a80"/>',
  bandagem: `<g transform="rotate(45 32 32)">${R(6, 24, 52, 16, '#e8b79a', 8)}</g><g transform="rotate(-45 32 32)">${R(6, 24, 52, 16, '#f0c6aa', 8)}${R(23, 25, 18, 14, '#d98a76', 2)}</g>`,
};
export const item = n => `<svg viewBox="0 0 64 64">${ITENS[n] || ''}</svg>`;
