// Logo e ícones em SVG; o mascote vem da pasta novelo/.
const LOGO = `<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="1" y="1" width="62" height="62" rx="14" fill="#1b1512"/><rect x="4.500" y="4.500" width="55" height="55" rx="11" fill="none" stroke="#d3ab50" stroke-width="1.600"/><path d="M17 4h12v52l-6-6-6 6z" fill="#c3162f"/><path d="M17 4h4v48l-4 4z" fill="#860d1f"/><path fill-rule="evenodd" d="M32 12h9.500a8.500 8.500 0 0 1 5.500 15a9.800 9.800 0 0 1-3.500 19H32zM38 17.500v6h3.500a3 3 0 0 0 0-6zM38 29.500v10.500h5a5.250 5.250 0 0 0 0-10.500z" fill="#e3c06a"/><path d="M32 12h9.500a8.500 8.500 0 0 1 6 2.500H32z" fill="#fbeab5"/></svg>`;

const ic = (d, extra = '') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d.startsWith('<') ? d : `<path d="${d}"/>`}${extra}</svg>`;
const IC = {
  trilha: ic('M6 3c0 5 12 4 12 9S6 16 6 21', '<circle cx="6" cy="3.500" r="1.500"/><circle cx="18" cy="12" r="1.500"/><circle cx="6" cy="20.500" r="1.500"/>'),
  hoje: ic('<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.600 5.600l1.500 1.500M16.900 16.900l1.500 1.500M18.400 5.600l-1.500 1.500M7.100 16.900l-1.500 1.500"/>'),
  biblia: ic('M5 4.500A1.500 1.500 0 0 1 6.500 3H19v18H6.500A1.500 1.500 0 0 1 5 19.500zM5 18h14', '<path d="M12 6.500v7M9.500 9h5"/>'),
  liga: ic('M7 4h10v5a5 5 0 0 1-10 0zM7 5H4c0 3 1 5 3.500 5M17 5h3c0 3-1 5-3.500 5M12 14v4M8 21h8M9.500 18h5'),
  eu: ic('<circle cx="12" cy="8" r="4"/><path d="M4 21c1-5 4-7 8-7s7 2 8 7"/>'),
  fio: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12.500 1.500c.8 4.600 7 7.300 7 13.200a7.500 7.500 0 0 1-15 0c0-3.300 1.900-5.200 3-7.700.9 1 1.400 2 1.600 3.200 2-2.200 3.400-5 3.400-8.700z" fill="#e0304a"/><path d="M12.200 11.500c.4 2.300 3.300 3.300 3.300 6a3.500 3.500 0 0 1-7 0c0-1.700 1-2.600 1.500-3.900.5.400.8.900 1 1.500.7-1 1.200-2.200 1.200-3.600z" fill="#f3dc98"/></svg>`,
  noh: ic('M8.500 22V8.500a4.750 4.750 0 0 1 9.500 0c0 2-1.200 3.300-2.700 3.300'),
  xp: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l3 6.500 7 .8-5.200 4.800L18.200 21 12 17.500 5.800 21l1.400-6.900L2 9.300l7-.8z" fill="#e3c06a"/></svg>`,
  ok: ic('M5 12.500l4.500 4.500L19 7.500'), x: ic('M6 6l12 12M18 6L6 18'), volta: ic('M15 5l-7 7 7 7'), abre: ic('M6 9l6 6 6-6'), fecha: ic('M6 15l6-6 6 6'),
  meta: ic('<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>'),
  perfeito: ic('M12 3l2.700 5.700 6.300.8-4.600 4.300 1.200 6.200L12 17l-5.600 3 1.200-6.200L3 9.500l6.300-.8z'),
  marca: ic('M4 20h16M7 16l9-12 4 3-9 11H7z'), cedo: ic('M3 18h18M6 18a6 6 0 0 1 12 0M12 4v3M4 10l2 1M20 10l-2 1'),
  harpa: ic('M6 21V6c0-3 4-4 6-1s5 1 7 0c0 7-5 11-11 16zM10 8v9M13.500 8v6M16.500 7.500V11'),
  foto: ic('<rect x="3" y="6" width="18" height="14" rx="3"/><circle cx="12" cy="13" r="4"/><path d="M8 6l1.500-2.500h5L16 6"/>'), codigo: ic('M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16'),
  lua: ic('M20 14.500A8.500 8.500 0 1 1 9.500 4a7 7 0 0 0 10.500 10.500z'), sol: ic('<circle cx="12" cy="12" r="4"/><path d="M12 2.500v2M12 19.500v2M2.500 12h2M19.500 12h2M5.300 5.300l1.400 1.400M17.300 17.300l1.400 1.400M18.700 5.300l-1.400 1.400M6.700 17.300l-1.400 1.400"/>'),
  nota: ic('M4 20l1-4.500L16 4.500l3.500 3.500L8.500 19zM13.500 7l3.500 3.500'), copia: ic('<rect x="8" y="8" width="12" height="12" rx="2.500"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>'),
  mais: ic('M12 5v14M5 12h14'), livro: ic('M12 6c-2-2-5-2-9-2v14c4 0 7 0 9 2 2-2 5-2 9-2V4c-4 0-7 0-9 2zM12 6v14'),
  chama: ic('M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-4 2.500-6.500C10 8 11 6 12 3zM12 20a3 3 0 0 0 3-3c0-2-2-2.500-3-5-1 2.500-3 3-3 5a3 3 0 0 0 3 3z')
};
// símbolos de avatar
const SIMB = {
  peixe: ic('M3 6c5 9 12 9 18 6-6-3-13-3-18 6'), ancora: ic('<circle cx="12" cy="5" r="2"/><path d="M12 7v14M8 11h8M4 13c0 5 4 8 8 8s8-3 8-8"/>'),
  coroa: ic('M4 18L3 7l5 4 4-7 4 7 5-4-1 11zM4 21h16'), estrela: IC.perfeito, chama: IC.chama,
  ramo: ic('M4 20C9 18 15 13 20 4M9 16c-3 0-4-2-4-5 3 0 4 2 4 5zM13 12c-3-1-4-3-3-6 3 1 4 3 3 6zM12 14c1 3 3 4 6 3-1-3-3-4-6-3z'),
  arco: ic('M3 19a9 9 0 0 1 18 0M7 19a5 5 0 0 1 10 0M11 19a1 1 0 0 1 2 0'), harpa: IC.harpa
};
const COR = [['#14100e', '#f3dc98'], ['#c3162f', '#ffe9b8'], ['#d3ab50', '#2a1f0a'], ['#6b4a2a', '#ffeec8'], ['#fffaee', '#860d1f'], ['#2f3b2c', '#f3dc98'], ['#27354d', '#f3dc98'], ['#5a2440', '#ffe0d0']];
const avatar = (a, g = '') => { const [s, c] = String(a || '').split('-'); const cor = COR[+c] || COR[0]; return `<span class="av ${g}" style="background:${cor[0]};color:${cor[1]}">${SIMB[s] && Object.hasOwn(SIMB, s) ? SIMB[s] : SIMB.peixe}</span>`; };

// Cem, a ovelha mascote (Lucas 15). Humores (arquivos em novelo/): feliz, festa, pisca, amor, duvida, susto, tedio, bravo, triste, dorme.
// As versões "-borda" têm contorno claro, para o modo escuro e as telas pretas.
const HUMORES = ['feliz', 'festa', 'pisca', 'amor', 'duvida', 'susto', 'tedio', 'bravo', 'triste', 'dorme'];
const novelo = (humor = 'feliz', cls = '', borda) => `<img src="${Tema.ovelha(humor, borda)}" data-humor="${humor}" ${borda ? 'data-borda="1"' : ''} class="${cls}" alt="" width="200" height="200" draggable="false">`;
setTimeout(() => new Set([...HUMORES.map(h => Tema.ovelha(h)), ...['festa', 'amor', 'pisca'].map(h => Tema.ovelha(h, true))]).forEach(u => { new Image().src = u; }), 2500);
