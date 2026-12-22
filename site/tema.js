// Aparência: 'claro', 'escuro' ou 'auto' (segue o aparelho). Roda antes da página aparecer, para não piscar.
const Tema = {
  modo: 'claro', sistema: matchMedia('(prefers-color-scheme:dark)'),
  escuro() { const v = document.documentElement.dataset.theme; return this.modo === 'escuro' || this.modo === 'auto' && (v ? v === 'dark' : this.sistema.matches); },
  // quem usava só o "modo noite" da leitura passa a ter o app inteiro escuro
  doCfg: c => ['claro', 'escuro', 'auto'].includes(c?.tema) ? c.tema : c?.noite ? 'escuro' : 'claro',
  usar(m) {
    this.modo = m; const e = this.escuro(); document.documentElement.classList.toggle('escuro', e);
    document.querySelectorAll('img[data-humor]').forEach(i => { const s = this.ovelha(i.dataset.humor, i.dataset.borda); if (i.getAttribute('src') !== s) i.src = s; });
    document.querySelectorAll('[data-a=alternar-tema]').forEach(b => { b.innerHTML = e ? IC.sol : IC.lua; b.title = e ? 'Mudar para o modo claro' : 'Mudar para o modo escuro'; b.setAttribute('aria-label', b.title); });
  },
  ovelha(h, borda) { return `novelo/${h}${borda || this.escuro() ? '-borda' : ''}.svg`; } // no fundo escuro, contorno claro
};
try { Tema.usar(Tema.doCfg(JSON.parse(localStorage.getItem('fio:estado'))?.st?.cfg)); } catch {}
Tema.sistema.addEventListener('change', () => Tema.usar(Tema.modo));
new MutationObserver(() => Tema.usar(Tema.modo)).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
