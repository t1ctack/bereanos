// Tutorial guiado: escurece a tela, ilumina uma parte e Cem explica.
// Tutorial.abrir(ponte) recebe do app: ir(aba), largo(), primeira (ainda não leu nada), ler(), fim().
const Tutorial = {
  passos: p => [
    { cem: 'pisca', t: 'Vamos dar uma volta?', d: 'Em menos de um minuto eu mostro como tudo funciona. Dá para rever depois, no botão “?” lá em cima.', ok: 'Vamos lá' },
    { aba: 'trilha', alvo: ['#vez', '.balao'], cem: 'feliz', t: 'Esta é a sua trilha', d: 'Cada círculo é um capítulo da Bíblia. O <b>vermelho</b> é o próximo, os <b>dourados</b> você já leu. É só tocar para abrir.' },
    { aba: 'trilha', alvo: p.largo() ? ['#vez', '.balao'] : [], cem: 'duvida', t: 'Leia e responda', d: 'No fim do capítulo, toque em <b>Terminei</b>. Vêm 3 perguntas rápidas sobre o que você leu. Errou? Sem problema, o capítulo conta igual.<br><br>Leu na sua Bíblia de papel? Também vale: escolha essa opção ao tocar no capítulo.' },
    { alvo: ['#placar'], cem: 'festa', t: 'Seus números', lista: [[IC.fio, '<b>Chama:</b> dias seguidos de leitura.'], [IC.noh, '<b>Cajado:</b> protege você se faltar um dia. Ganha um a cada 7 dias.'], ['<b>XP</b>', '<b>Pontos:</b> valem para o nível e o ranking.']] },
    { aba: p.largo() ? null : 'hoje', alvo: [p.largo() ? '#hoje .ola' : '#aba-hoje'], cem: 'susto', t: 'O que fazer hoje', d: 'Aqui ficam a sua <b>meta do dia</b>, as <b>missões</b> que dão pontos extras e o versículo do dia. Está sem tempo? Comece por aqui.' },
    { aba: 'biblia', alvo: ['#aba-biblia'], cem: 'feliz', t: 'A Bíblia inteira', d: 'Abra qualquer livro quando quiser, mesmo fora do plano. Cada livro da estante vai ficando <b>dourado</b> conforme você lê.<br><br>Durante a leitura, toque num versículo para marcar com uma cor ou <b>escrever uma anotação</b>, e em <b>Aa</b> para mudar a letra ou a tradução.' },
    { aba: 'liga', alvo: ['#aba-liga'], cem: 'amor', t: 'Ler junto é melhor', d: 'O ranking soma os pontos da semana e recomeça toda <b>segunda-feira</b>. Se preferir ler sem competir, dá para sair dele no Perfil.' },
    { aba: 'eu', alvo: ['#aba-eu'], cem: 'pisca', t: 'Do seu jeito', d: 'No Perfil você troca o <b>plano</b>, a <b>meta</b> e a <b>tradução</b>, e vê seus selos, versículos marcados e anotações.<br><br>Prefere a tela mais escura? Toque na <b>lua</b> lá em cima.' },
    { aba: 'trilha', alvo: ['#vez', '.balao'], cem: 'festa', t: 'Tudo pronto!', d: p.primeira ? 'Que tal ler o primeiro capítulo agora?' : 'Agora é só continuar de onde parou. Boa leitura!', ok: p.primeira ? 'Ler agora' : 'Concluir', fim: true }
  ],
  abrir(p) {
    if (this.el) return;
    this.p = p; this.i = 0; this.aba = null; this.l = this.passos(p); this.volta = document.activeElement;
    this.el = document.createElement('div'); this.el.id = 'tutor'; this.el.innerHTML = '<div id="tutor-luz"></div><div id="tutor-fala" role="dialog" aria-modal="true" aria-labelledby="tutor-t"></div>';
    this.el.addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (b) this[b.dataset.t](); });
    document.body.append(this.el); this.mostrar();
  },
  mostrar() {
    const s = this.l[this.i], n = this.l.length;
    if (s.aba && s.aba !== this.aba) this.p.ir(this.aba = s.aba); // mesma aba: não redesenha a página
    document.querySelector('#pg').classList.remove('vira'); // a virada de página entortaria a medida
    this.trazer(s);
    const f = this.el.querySelector('#tutor-fala');
    f.innerHTML = `${novelo(s.cem)}<div class="tt"><h3 id="tutor-t">${s.t}</h3>${s.lista ? s.lista.map(([i, x]) => `<p class="tl"><span>${i}</span><span>${x}</span></p>`).join('') : `<p>${s.d}</p>`}</div>
      <div class="tp"><button class="bt leve" data-t="${s.fim && this.p.primeira ? 'explorar' : this.i && !s.fim ? 'antes' : 'pular'}">${s.fim ? this.p.primeira ? 'Explorar o app' : 'Fechar' : this.i ? 'Voltar' : 'Pular tutorial'}</button><button class="bt fita" id="tutor-ok" data-t="depois">${s.ok || 'Próximo'}</button></div>
      <div class="tb"><i style="width:${(this.i + 1) / n * 100}%"></i></div>${this.i && !s.fim ? `<button class="tx" data-t="pular">Pular</button>` : ''}`;
    this.lugar(); f.querySelector('#tutor-ok').focus({ preventScroll: true });
  },
  // a parte explicada pode estar rolada para fora da tela: traz de volta antes de medir
  trazer(s) {
    const e = s.alvo?.length && document.querySelector(s.alvo[0]), pag = e && e.closest('.pagina'); if (!pag) return;
    const a = e.getBoundingClientRect(), b = pag.getBoundingClientRect(); pag.scrollTop += a.top - b.top - (b.height - a.height) / 2;
  },
  lugar() {
    if (!this.el) return; const s = this.l[this.i]; this.trazer(s); const luz = this.el.querySelector('#tutor-luz'), f = this.el.querySelector('#tutor-fala'), W = innerWidth, H = innerHeight;
    const r = (s.alvo || []).map(a => document.querySelector(a)).filter(Boolean).map(e => e.getBoundingClientRect()).filter(b => b.width && b.bottom > 0 && b.top < H);
    f.style.cssText = ''; const w = f.offsetWidth, h = f.offsetHeight, m = 12;
    if (!r.length) { luz.className = 'cheia'; Object.assign(luz.style, { left: W / 2 - 1 + 'px', top: H / 2 - 1 + 'px', width: '2px', height: '2px' }); f.style.left = (W - w) / 2 + 'px'; f.style.top = Math.max(m, (H - h) / 2) + 'px'; return; }
    const g = 8, x0 = Math.max(4, Math.min(...r.map(b => b.left)) - g), y0 = Math.max(4, Math.min(...r.map(b => b.top)) - g), x1 = Math.min(W - 4, Math.max(...r.map(b => b.right)) + g), y1 = Math.min(H - 4, Math.max(...r.map(b => b.bottom)) + g);
    luz.className = ''; Object.assign(luz.style, { left: x0 + 'px', top: y0 + 'px', width: x1 - x0 + 'px', height: y1 - y0 + 'px' });
    const limita = (v, max) => Math.max(m, Math.min(v, max - m)); let left = limita((x0 + x1 - w) / 2, W - w), top;
    if (H - y1 >= h + 2 * m) top = y1 + m; else if (y0 >= h + 2 * m) top = y0 - h - m;
    else { top = limita((y0 + y1 - h) / 2, H - h); if (W - x1 >= w + 2 * m) left = x1 + m; else if (x0 >= w + 2 * m) left = x0 - w - m; else top = y0 > H - y1 ? m : H - h - m; }
    f.style.left = left + 'px'; f.style.top = top + 'px';
  },
  antes() { this.i--; this.mostrar(); },
  depois() { if (this.l[this.i].fim) { const ler = this.p.primeira; this.sair(); if (ler) this.p.ler(); return; } this.i++; this.mostrar(); },
  explorar() { this.sair(); },
  pular() { const cedo = !this.l[this.i].fim; this.sair(); this.p.ir('trilha'); if (cedo) this.p.aviso('Para rever, toque no “?” lá em cima'); },
  sair() { this.el.remove(); this.el = null; this.p.fim(); if (this.volta?.isConnected) this.volta.focus({ preventScroll: true }); }
};
document.addEventListener('keydown', e => {
  const T = Tutorial; if (!T.el) return; const b = [...T.el.querySelectorAll('button')], k = e.key;
  if (k === 'Escape') { e.stopImmediatePropagation(); T.pular(); } else if (k === 'ArrowRight' && !T.l[T.i].fim) T.depois(); else if (k === 'ArrowLeft' && T.i) T.antes();
  else if (k === 'Tab') { e.preventDefault(); const j = b.indexOf(document.activeElement); b[(j + (e.shiftKey ? b.length - 1 : 1)) % b.length].focus(); }
}, true);
addEventListener('resize', () => Tutorial.lugar());
