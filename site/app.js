{
const $ = s => document.querySelector(s), esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), A = Armazem;
const pg = $('#pg'), hojeEl = $('#hoje'), tela = $('#tela'), folha = $('#folha'), N = window.Nuvem || null, largo = matchMedia('(min-width:900px)');
const pl = (n, um, uns) => `${n.toLocaleString('pt-BR')} ${n === 1 ? um : uns}`;
const data = (s, o = { day: 'numeric', month: 'long' }) => deDia(s).toLocaleDateString('pt-BR', o);
const bar = p => `<div class="fitabar"><i style="width:${Math.min(100, Math.max(0, p))}%"></i></div>`;
const ref = (id, n, v) => `${POR_ID[id].nome} ${n}${v ? ':' + v : ''}`;
// Traduções com "fora" têm direitos reservados: o app não guarda o texto, só abre o capítulo
// no site autorizado. "base" é a tradução livre usada no desafio e no versículo do dia.
const USFM = 'GEN EXO LEV NUM DEU JOS JDG RUT 1SA 2SA 1KI 2KI 1CH 2CH EZR NEH EST JOB PSA PRO ECC SNG ISA JER LAM EZK DAN HOS JOL AMO OBA JON MIC NAM HAB ZEP HAG ZEC MAL MAT MRK LUK JHN ACT ROM 1CO 2CO GAL EPH PHP COL 1TH 2TH 1TI 2TI TIT PHM HEB JAS 1PE 2PE 1JN 2JN 3JN JUD REV'.split(' ');
const VERSAO = {
  nbv: ['Nova Bíblia Viva', 'Linguagem de hoje. Lê aqui no app.'], blivre: ['Bíblia Livre', 'Almeida atualizada. Lê aqui no app.'],
  nvi: ['NVI', 'Nova Versão Internacional. Abre no YouVersion.', { base: 'nbv', site: 'YouVersion', url: (id, n) => `https://www.bible.com/pt/bible/129/${USFM[POR_ID[id].i]}.${n}.NVI` }],
  acf: ['ACF', 'Almeida Corrigida Fiel. Abre na Bíblia Online.', { base: 'blivre', site: 'Bíblia Online', url: (id, n) => `https://www.bibliaonline.com.br/acf/${{ job: 'j%C3%B3', at: 'atos' }[id] || id}/${n}` }]
};
let D, aba = 'trilha', abertas = null, busca = '', pilha = [], L = null, Z = null, I = null, P = null, focoAntes = null;
const c = () => A.st.cfg, ver = () => Object.hasOwn(VERSAO, c().ver || '') ? c().ver : 'nbv', fora = () => VERSAO[ver()][2], base = () => fora()?.base || ver();
// t = 1 marca ajustes feitos antes de a conta responder: perdem para o que já estiver salvo nela
const mudarCfg = o => { A.st.cfg = { ...A.st.cfg, ...o, t: c().t === 1 && !A.firme() ? 1 : agora() }; A.salvar(); };

// ── textos ──
const cache = {}; // cada arquivo traz alguns livros, um capítulo por linha: {l: livro, c: capítulo, v: versículos}
const arquivo = k => cache[k] ||= fetch(`biblia/${k}.json`).then(r => { if (!r.ok) throw 0; return r.json(); }).catch(e => { delete cache[k]; throw e; });
const livro = async (id, v = base()) => (await arquivo(`${v}-${POR_ID[id].arq}`)).filter(x => x.l === id).map(x => x.v);

// ── som ──
let ac; const som = (...n) => { if (c().mudo) return; try { ac ||= new AudioContext(); n.forEach((f, i) => { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + i * .09; o.type = 'triangle'; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.13, t + .015); g.gain.exponentialRampToValueAtTime(.001, t + .32); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + .34); }); } catch {} };
const aviso = t => { const a = $('#aviso'); a.textContent = t; a.classList.add('on'); clearTimeout(aviso.t); aviso.t = setTimeout(() => a.classList.remove('on'), 2600); };

// ── pagar missões e recalcular ──
function recalcular() {
  D = calcular(A.st); Tema.fita(c()); if (c().t && Tema.modo !== Tema.doCfg(c())) Tema.usar(Tema.doCfg(c())); if (!c().t) return;
  const m = missoes(D), h = A.st.log[D.hoje] || {}; let novo = false;
  for (const x of m) if (x.ok && !h['m_' + x.id]) { (A.st.log[D.hoje] ||= {})['m_' + x.id] = [x.xp, agora()]; novo = true; }
  if (novo) { D = calcular(A.st); A.salvar(); }
}
const registrar = (k, x) => { const h = A.st.log[dia()] ||= {}; h[k] = [Math.max(h[k]?.[0] || 0, x), agora()]; };

// ── topo ──
const ABAS = [['trilha', 'Trilha'], ['hoje', 'Hoje'], ['biblia', 'Bíblia'], ['liga', 'Ranking'], ['eu', 'Perfil']];
function topo() {
  $('#abas').innerHTML = ABAS.map(([i, n]) => `<button id="aba-${i}" data-a="aba" data-v="${i}" class="${i === 'hoje' ? 'so-cel' : ''}" ${aba === i ? 'aria-current="page"' : ''}>${IC[i]}${n}</button>`).join('');
  $('.marca b').hidden = false; $('#placar').innerHTML = `<button data-a="fio" class="${D.leuHoje ? '' : 'off'}" aria-label="Sua caminhada: ${pl(D.fio, 'dia', 'dias')}">${IC.fio}${D.fio}<span>${D.fio === 1 ? 'dia' : 'dias'}</span></button><button data-a="fio" class="${D.nos ? '' : 'off'}" aria-label="Cajados: ${D.nos}">${IC.noh}${D.nos}<span>${D.nos === 1 ? 'cajado' : 'cajados'}</span></button><button data-a="fio" aria-label="${D.xp.toLocaleString('pt-BR')} XP">${D.xp.toLocaleString('pt-BR')} <i>XP</i></button>`;
  const t = $('#topo'); if (t.scrollWidth > t.clientWidth) $('.marca b').hidden = true;
}

// ── humor do Novelo ──
const perdeuFio = () => !D.fio && D.diasLidos > 0, tarde = () => new Date().getHours() >= 18;
const humorTrilha = () => D.leuHoje ? 'feliz' : perdeuFio() ? 'triste' : D.fio && tarde() ? 'susto' : 'pisca';
const bichoFolha = h => `<div class="fl-bicho">${novelo(h)}</div>`;

// ── trilha ──
const ONDA = [0, 46, 74, 46, 0, -46, -74, -46], PASSO = 98;
function trecho(un) {
  const n = POR_ID[un.id].n, P = D.plano, prox = P.prox, atual = prox?.[0] === un.id ? prox[1] - 1 : -1, x = i => ONDA[i % 8], y = i => 50 + i * PASSO + (atual >= 0 && i >= atual ? atual ? 40 : 58 : 0), alt = y(n) + 60;
  const ok = i => i < n ? P.feito(un.id, i + 1) : un.f === n, seg = i => `M${150 + x(i)} ${y(i)}C${150 + x(i)} ${y(i) + 52} ${150 + (i + 1 < n ? x(i + 1) : 0)} ${y(i + 1) - 52} ${150 + (i + 1 < n ? x(i + 1) : 0)} ${y(i + 1)}`;
  const vez = i => prox && prox[0] === un.id && prox[1] === i + 1;
  let base = '', feito = '', nos = '';
  for (let i = 0; i < n; i++) {
    base += seg(i); if (ok(i) && (ok(i + 1) || vez(i + 1) || i + 1 === n && un.f === n)) feito += seg(i);
    const o = ok(i), v = vez(i), px = x(i);
    nos += `<button class="no ${o ? 'ok' : ''} ${v ? 'vez' : ''}" ${v ? 'id="vez"' : ''} style="top:${y(i)}px;translate:${px}px" data-a="cap" data-v="${un.id}_${i + 1}" aria-label="${esc(ref(un.id, i + 1))}${o ? ', lido' : v ? ', próximo' : ''}">${i + 1}</button>`;
    if (v) nos += `<span class="balao" style="top:${y(i) - 84}px;margin-left:${px}px">Ler agora</span><div class="novelo" style="top:${y(i) - 74}px;margin-left:${px > 0 || i % 8 === 0 ? px - 170 : px + 50}px">${novelo(humorTrilha())}</div>`;
  }
  nos += `<button class="no livro-fim ${un.f === n ? 'ok' : ''}" style="top:${y(n)}px" data-a="livro" data-v="${un.id}" aria-label="Selo de ${POR_ID[un.id].nome}">${un.f === n ? IC.perfeito : IC.livro}</button>`;
  return `<div class="trecho" style="height:${alt}px"><svg width="300" height="${alt}" fill="none" stroke-linecap="round" aria-hidden="true"><path d="${base}" style="stroke:var(--trilho)" stroke-width="17"/><path d="${feito}" stroke="#860d1f" stroke-width="17" transform="translate(0 3)"/><path d="${feito}" stroke="#c3162f" stroke-width="16"/><path d="${feito}" stroke="#ef8593" stroke-width="2" stroke-dasharray="7 9"/></svg>${nos}</div>`;
}
function vTrilha() {
  const P = D.plano; if (!P.livros.length) return `<div class="vazio">${novelo('duvida')}<h2>Escolha um plano</h2><p>Ele vira a sua trilha de capítulos.</p><button class="bt fita" data-a="planos">Ver planos</button></div>`;
  abertas ||= new Set([P.prox?.[0] || P.livros[0]]);
  return `<div class="plano"><h2>${esc(P.nome)}</h2><p class="p">${P.prox ? `${P.feitos} de ${P.total} capítulos. No seu ritmo, termina em ${data(P.fim, { day: 'numeric', month: 'long', year: 'numeric' })}.` : 'Plano concluído!'}</p><button class="bt papel" data-a="planos">Trocar</button></div>
  <div style="margin-bottom:22px">${bar(P.pct)}</div>
  ${P.prox ? '' : `<div class="vazio">${novelo('festa')}<h2>Você chegou ao fim!</h2><p>${P.total} capítulos lidos. Escolha o próximo plano ou leia este de novo.</p><button class="bt fita" data-a="planos">Escolher o próximo</button><br><button class="bt leve" data-a="recomecar">Ler de novo desde o começo</button></div>`}
  ${P.un.map(u => { const a = abertas.has(u.id), l = POR_ID[u.id]; return `<section class="unidade"><button class="selo-un" data-a="abre-un" data-v="${u.id}" aria-expanded="${a}"><span><b>${l.nome}</b>${u.f === l.n ? 'Livro completo' : `${u.f} de ${pl(l.n, 'capítulo', 'capítulos')}`}</span>${u.f === l.n ? IC.ok : a ? IC.fecha : IC.abre}</button>${a ? trecho(u) : ''}</section>`; }).join('')}`;
}
const irVez = suave => $('#vez')?.scrollIntoView({ block: 'center', behavior: suave ? 'smooth' : 'auto' });

// ── hoje ──
const VERSOS = ['sl_119_105', 'jo_3_16', 'sl_23_1', 'is_40_31', 'fp_4_13', 'js_1_9', 'rm_8_28', 'pv_3_5', 'mt_11_28', 'sl_46_1', 'jr_29_11', '1co_13_13', 'mt_5_14', 'sl_121_1', 'gl_5_22', 'rm_12_2', 'jo_14_6', 'sl_37_5', '1jo_4_19', 'lm_3_22', 'is_41_10', 'ef_2_8', 'mt_6_33', 'sl_27_1', 'hb_11_1', '2tm_1_7', 'jo_8_12', 'sl_91_1', 'cl_3_23', 'tg_1_5', 'ap_21_4'];
const semana = () => { const s = segunda(D.hoje); return `<div class="semana">${['S', 'T', 'Q', 'Q', 'S', 'S', 'D'].map((l, i) => { const d = soma(s, i), k = D.dias[d]?.c ? 'ok' : D.nosUsados[d] ? 'noh' : ''; return `<div class="${k} ${d === D.hoje ? 'hj' : ''}" aria-label="${data(d, { weekday: 'long' })}: ${k === 'ok' ? 'lido' : k ? 'cajado usado' : 'sem leitura'}"><i>${k === 'ok' ? IC.ok : k ? IC.noh : ''}</i>${l}</div>`; }).join('')}</div>`; };
function vHoje() {
  const h = new Date().getHours(), nome = (c().nome || '').split(' ')[0], p = D.plano.prox, falta = D.meta - D.capsHoje, bateu = falta <= 0;
  const fala = bateu ? h >= 22 || h < 5 ? 'Meta cumprida e Cem já foi dormir. Amanhã a caminhada continua!' : 'Meta cumprida, Cem está em festa! Amanhã a caminhada continua.' : perdeuFio() ? 'A caminhada parou, mas Cem também já se perdeu e voltou. Leia um capítulo e recomece.' : D.fio && !D.leuHoje ? `${tarde() ? 'Cem está de olho no relógio! ' : ''}Leia hoje para não parar sua caminhada de ${pl(D.fio, 'dia', 'dias')}.` : D.leuHoje ? `Falta${falta > 1 ? 'm' : ''} ${pl(falta, 'capítulo', 'capítulos')} para a meta.` : 'Um capítulo já começa a sua caminhada.';
  const v = VERSOS[Math.round(deDia(D.hoje) / 864e5) % VERSOS.length].split('_'), rk = classif().vivos.slice(0, 3);
  setTimeout(async () => { try { const b = await livro(v[0]); document.querySelectorAll('.do-dia').forEach(e => e.textContent = b[v[1] - 1][v[2] - 1]); } catch {} });
  return `<div class="ola"><button data-a="cem" aria-label="Quem é Cem?">${novelo(bateu ? (h >= 22 || h < 5 ? 'dorme' : 'festa') : D.leuHoje ? 'feliz' : humorTrilha())}</button><div><h2>${h < 5 ? 'Boa noite' : h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite'}${nome ? ', ' + esc(nome) : ''}</h2><p>${fala}</p></div></div>
  ${p ? `<button class="bt fita larga" data-a="ler" data-v="${p[0]}_${p[1]}">Ler ${ref(p[0], p[1])}, ${minutos(p[0], p[1])} min</button>` : ''}
  ${convida()}<div class="bloco" style="margin-top:22px"><h3>Meta do dia <small>${D.capsHoje > D.meta ? `${D.capsHoje} capítulos lidos` : `${D.capsHoje} de ${pl(D.meta, 'capítulo', 'capítulos')}`}</small></h3>${bar(D.capsHoje / D.meta * 100)}</div>
  <div class="bloco"><h3>Sua semana <small>${D.fio ? `${pl(D.fio, 'dia', 'dias')} de caminhada` : D.diasLidos ? 'Caminhada parada' : 'Comece hoje'}</small></h3>${semana()}</div>
  <div class="bloco"><h3>Missões de hoje</h3>${missoes(D).map(m => `<div class="missao ${m.ok ? 'ok' : ''}"><span class="ic">${m.ok ? IC.ok : IC[m.icone]}</span><b>${m.nome}</b><em>+${m.xp} XP</em>${bar(m.a / m.b * 100)}</div>`).join('')}</div>
  <div class="bloco"><h3>Versículo do dia <small>${ref(...v)}</small></h3><p class="versiculo do-dia">&nbsp;</p><button class="bt leve" data-a="ler" data-v="${v[0]}_${v[1]}">Ler o capítulo</button></div>
  ${rk.length ? `<div class="bloco"><h3>Ranking da semana</h3>${rk.map((r, i) => linha(r, lugar(r, i))).join('')}</div>` : ''}`;
}

// ── conta (site público) ──
const visita = () => N && A.status === 'visita';
const convida = () => visita() ? `<div class="conta"><p><b>Seu progresso está só neste aparelho.</b> Entre com o Google para não perder nada se trocar de celular ou desinstalar.</p><button class="bt papel larga" data-a="entrar">${IC.eu}Entrar com Google</button></div>` : '';
const ESTADO = { nuvem: 'Salvo na sua conta', local: 'Só neste aparelho', visita: 'Só neste aparelho', abrindo: 'Conectando…', baixando: 'Sincronizando…', offline: 'Sem internet, envia depois' };
async function entrar() {
  if (N.embutido()) return abrirFolha('Abra no navegador', `${bichoFolha('duvida')}<p>O Google não permite entrar pelo navegador de dentro do Instagram e de outros apps. Toque nos três pontinhos e escolha <b>Abrir no navegador</b>, ou copie o endereço.</p><button class="bt fita larga" data-a="copiar-link">Copiar o endereço</button>`);
  try { await N.entrar(); if (!folha.hidden) fecharFolha(); aviso('Pronto, seu progresso está na sua conta'); }
  catch (e) { const k = e?.code || ''; if (/closed-by-user|cancelled-popup/.test(k)) return; aviso(/network/.test(k) ? 'Sem internet. Tente de novo daqui a pouco' : /popup-blocked/.test(k) ? 'O navegador bloqueou a janela do Google. Libere pop-ups e tente de novo' : 'Não consegui entrar agora. Tente de novo'); }
}
const fConta = () => abrirFolha('Sua conta', N.conta ? `<p>Você entrou como <b>${esc(N.conta.email || N.conta.nome)}</b>. ${ESTADO[A.status]}.</p><button class="bt papel larga" data-a="sair-conta">Sair desta conta</button><button class="bt leve larga" style="color:var(--fita-t)" data-a="excluir-conta">Excluir minha conta e meus dados</button>` : `${bichoFolha('amor')}<p>Entre com o Google para guardar seu progresso, usar em vários aparelhos e participar do ranking. O que você já leu aqui vai junto.</p><button class="bt fita larga" data-a="entrar">Entrar com Google</button><p class="p" style="margin-top:16px">Usamos só seu nome, e-mail e o identificador da conta. <a href="privacidade.html" target="_blank" rel="noopener">Política de privacidade</a></p>`);
const convidar = async () => { const d = { title: 'Bereanos', text: 'Estou lendo a Bíblia com o Bereanos. Vem ler comigo!', url: location.origin + location.pathname }; try { if (navigator.share) return await navigator.share(d); await navigator.clipboard.writeText(`${d.text} ${d.url}`); aviso('Convite copiado, é só colar'); } catch {} };
const instalar = async () => { if (await N.instalar()) return; abrirFolha('Instalar o app', `<p>${N.ios ? 'No iPhone: abra no <b>Safari</b>, toque em <b>Compartilhar</b> e depois em <b>Adicionar à Tela de Início</b>.' : 'No menu do navegador (os três pontinhos), toque em <b>Instalar app</b> ou <b>Adicionar à tela inicial</b>.'}</p><button class="bt fita larga" data-a="fechar">Entendi</button>`); };

// ── Bíblia ──
const simples = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/(\d)\s+(?=[a-z])/g, '$1').trim();
function estante() {
  const m = /^(.*?[a-z])\s*(\d+)?(?:[:.,]\d*)?$/.exec(simples(busca)), q = m ? m[1].trim() : simples(busca), n = m && +m[2];
  const bate = l => !q || simples(l.nome).startsWith(q) || simples(l.sigla) === q || (q.length > 2 && simples(l.nome).includes(q));
  const achados = q ? LIVROS.filter(bate).sort((a, b) => (simples(b.sigla) === q) - (simples(a.sigla) === q)) : [], um = achados.find(l => n >= 1 && n <= l.n);
  if (q && !achados.length) return `<div class="vazio">${novelo('duvida')}<p>Cem procurou e não achou esse livro. Tente “João 3” ou “Sl 23”.</p></div>`;
  return (um ? `<button class="bt fita larga" style="margin-bottom:20px" data-a="cap" data-v="${um.id}_${n}">Abrir ${ref(um.id, n)}</button>` : '') + SECOES.map(([t, a, b]) => { const ls = LIVROS.slice(a, b).filter(bate); return ls.length ? `<section class="secao"><h3>${t}</h3><div class="prateleira">${ls.map(l => { const p = D.porLivro[l.id] / l.n * 100; return `<button class="lombo ${p === 100 ? 'cheio' : p ? 'meio' : ''}" data-a="livro" data-v="${l.id}" aria-label="${l.nome}, ${D.porLivro[l.id]} de ${l.n} lidos"><i style="height:${p}%"></i><b>${l.nome.length > 13 ? l.nome.replace('Tessalonicenses', 'Tessalon.') : l.nome}</b></button>`; }).join('')}</div></section>` : ''; }).join('');
}
const vBiblia = () => `<h2>Sua estante</h2><p class="p">Cada livro se enche de ouro conforme você lê. ${D.livrosProntos.length} de 66 completos, ${pl(D.nLidos, 'capítulo lido', 'capítulos lidos')}.</p><div class="busca"><input type="search" id="busca" placeholder="Buscar: João 3, Sl 23…" aria-label="Buscar livro ou capítulo" value="${esc(busca)}" autocomplete="off"></div><div id="estante">${estante()}</div>`;

// ── ranking ──
function classif() {
  const w = segunda(), eu = A.uid, ls = A.liga.filter(r => r.id !== eu); 
  if (!c().oculto && c().t && eu) ls.push({ id: eu, n: c().nome || 'Você', a: c().av, w, x: D.semanaXp, t: D.xp, s: D.fio, d: D.hoje });
  const ord = ls.sort((a, b) => b.x - a.x || b.t - a.t || (a.id < b.id ? -1 : 1));
  return { vivos: ord.filter(r => r.w === w && r.x > 0), quietos: ord.filter(r => r.w !== w || !r.x) };
}
const linha = (r, i) => `<div class="linha ${r.id === A.uid ? 'eu' : ''}"><span class="pos">${i || ''}</span>${avatar(r.a)}<span class="nm"><b>${esc(r.n)}${r.id === A.uid ? ' (você)' : ''}</b><small>${nivel(r.t).nome}${r.s > 1 && r.d >= soma(D.hoje, -1) ? `, ${r.s} dias de caminhada` : ''}</small></span><em>${i ? r.x : 0} XP</em></div>`;
const lugar = (r, i) => r.id === A.uid && A.pos ? A.pos : i + 1; // fora dos 50 primeiros, a posição vem do servidor
const convite = () => N ? '<button class="bt ouro" data-a="convidar">Convidar alguém</button>' : `<claude-share hidden><button class="bt ouro">Convidar alguém</button></claude-share>`;
function vLiga() {
  const { vivos, quietos } = classif(), fim = soma(segunda(), 6), falta = Math.round((deDia(fim) - deDia(D.hoje)) / 864e5);
  const cab = `<div class="cab-liga"><h2>Ranking da semana</h2><p class="p">${falta ? `Termina no domingo, ${data(fim)}` : 'Termina hoje à meia-noite'}. Toda segunda, todo mundo volta ao zero.</p></div>`;
  if (visita()) return cab + `<div class="vazio">${novelo('amor')}<h3>Entre para participar</h3><p>O ranking usa a sua conta do Google. O XP que você já ganhou nesta semana entra junto.</p><button class="bt fita" data-a="entrar">Entrar com Google</button></div>`;
  if (!A.uid) return cab + `<div class="vazio">${novelo(A.status === 'abrindo' ? 'duvida' : 'dorme')}<h3>${A.status === 'abrindo' ? 'Conectando…' : 'Sem conexão com o ranking'}</h3><p>${A.status === 'abrindo' ? 'Buscando os outros leitores.' : 'Seu progresso continua salvo neste aparelho. Entre na sua conta para competir.'}</p></div>`;
  const pod = vivos.length >= 3 ? `<div class="podio">${[1, 0, 2].map(i => `<div class="l${i + 1}">${avatar(vivos[i].a, i ? '' : 'g')}<p>${esc(vivos[i].n)}</p><span>${i + 1}</span></div>`).join('')}</div>` : '';
  const total = vivos.length + quietos.length;
  return cab + pod + vivos.map((r, i) => linha(r, lugar(r, i))).join('') + (quietos.length ? `<h3 style="margin:24px auto 6px">Ainda não leram nesta semana</h3>${quietos.map(r => linha(r)).join('')}` : '')
    + (total < 2 ? `<div class="vazio" style="padding-top:26px">${novelo('amor')}<h3>Ler junto é mais legal</h3><p>${c().oculto ? 'Você está fora do ranking. Dá para voltar no Perfil.' : 'Por enquanto só tem você aqui. Chame amigos, família ou o grupo da igreja.'}</p>${convite()}</div>` : `<div class="vazio" style="padding-top:26px">${convite()}</div>`);
}

// ── autoria ──
const autor = () => `<div class="autor"><p><b>Bereanos</b> © 2026 Luis Felipe</p><p class="p">Criado por Luis Felipe</p><div><a href="https://www.instagram.com/luhisfelipe/" target="_blank" rel="noopener">${IC.foto}@luhisfelipe</a><a href="https://github.com/t1ctack" target="_blank" rel="noopener">${IC.codigo}t1ctack</a></div></div>`;

// ── perfil ──
function vEu() {
  const n = nivel(D.xp), ini = soma(segunda(), -7 * 15), S = SELOS.map(s => [...s, s[3](D)]), nuvem = ESTADO[A.status];
  const mapa = Array.from({ length: 112 }, (_, i) => { const d = soma(ini, i), x = D.dias[d]?.c || 0; return `<i class="${d > D.hoje ? 'f' : x >= 4 ? 'c' : x >= 2 ? 'b' : x ? 'a' : D.nosUsados[d] ? 'n' : ''}"></i>`; }).join('');
  const chave = (a, t, on) => `<button class="ajuste" data-a="${a}" role="switch" aria-checked="${on}">${t}<i class="chave"></i></button>`;
  return `<div class="eu-cab">${avatar(c().av, 'g')}<div><h2>${esc(c().nome || 'Leitor')}</h2><p class="p" style="margin:4px 0 8px">${n.nome}${n.prox ? `, faltam ${n.falta.toLocaleString('pt-BR')} XP para ${n.prox}` : ''}</p>${bar(n.pct)}</div></div>
  <div class="numeros"><div><b>${D.fio}</b><span>${D.fio === 1 ? 'dia' : 'dias'} de caminhada</span></div><div><b>${D.recorde}</b><span>maior caminhada</span></div><div><b>${D.nLidos}</b><span>capítulos</span></div><div><b>${D.livrosProntos.length}</b><span>livros</span></div></div>
  <div class="bloco" style="border:0"><h3>Últimas 16 semanas</h3><div class="mapa" role="img" aria-label="${pl(D.diasLidos, 'dia', 'dias')} com leitura ao todo">${mapa}</div></div>
  <div class="bloco"><h3>Selos <small>${S.filter(s => s[4]).length} de ${S.length}</small></h3><div class="selos">${S.map(s => `<div class="${s[4] ? 'ok' : ''}"><i>${IC[s[2]]}</i><b>${s[0]}</b>${s[1]}</div>`).join('')}</div></div>
  <div class="bloco"><h3>Versículos marcados <small>${D.marcas.length || ''}</small></h3>${D.marcas.length ? D.marcas.slice(0, P?.todas ? 1e3 : 5).map(k => { const [i, n, v] = k.split('_'); return POR_ID[i] ? `<button class="marcado" data-a="ver-verso" data-v="${k}"><b><i class="pinta m${corDe(k)}"></i>${ref(i, n, v)}</b><span data-verso="${k}">…</span></button>` : ''; }).join('') + (D.marcas.length > 5 && !P?.todas ? '<button class="bt leve" data-a="todas-marcas">Ver todos</button>' : '') : '<p class="p">Durante a leitura, toque em um versículo para marcar. Ele aparece aqui.</p>'}</div>
  <div class="bloco"><h3>Minhas anotações <small>${D.notas.length || ''}</small></h3>${D.notas.length ? D.notas.slice(0, P?.notas ? 1e4 : 5).map(([k, t, x]) => { const [i, n, v] = k.split('_'); return POR_ID[i] ? `<button class="marcado nota" data-a="anotar" data-v="${k}"><b>${ref(i, n, v)}<small>${data(dia(new Date(t * 1000)), { day: 'numeric', month: 'short' })}</small></b><span>${esc(x)}</span></button>` : ''; }).join('') + (D.notas.length > 5 && !P?.notas ? '<button class="bt leve" data-a="todas-notas">Ver todas</button>' : '') : '<p class="p">Toque em um versículo durante a leitura e escolha Anotar. Só você vê o que escreve.</p>'}</div>
  <div class="bloco"><h3>Ajustes</h3><button class="ajuste" data-a="tutorial">Como o app funciona<span>Ver tutorial</span></button><button class="ajuste" data-a="editar-eu">Nome e símbolo<span>Editar</span></button><button class="ajuste" data-a="planos">Plano de leitura<span>${esc(D.plano.nome)}</span></button><button class="ajuste" data-a="ritmo">Meta diária<span>${pl(D.meta, 'capítulo', 'capítulos')}</span></button><button class="ajuste" data-a="versao">Tradução<span>${VERSAO[ver()][0]}</span></button><button class="ajuste" data-a="aparencia">Aparência<span>${TEMAS.find(t => t[0] === Tema.modo)[1]}</span></button>${chave('mudo', 'Sons', !c().mudo)}${chave('oculto', 'Aparecer no ranking', !c().oculto)}${N ? `<button class="ajuste" data-a="conta">Conta Google<span>${N.conta ? nuvem : 'Entrar'}</span></button>${N.instalado() ? '' : '<button class="ajuste" data-a="instalar">Instalar no aparelho<span>Como fazer</span></button>'}` : `<div class="ajuste">Progresso<span>${nuvem}</span></div>`}<button class="ajuste" data-a="sobre">Sobre e créditos<span>Ver</span></button><button class="ajuste" data-a="apagar" style="color:var(--fita-t)">Apagar meu progresso</button></div>${autor()}`;
}
const encherMarcas = () => document.querySelectorAll('[data-verso]').forEach(async e => { const [i, n, v] = e.dataset.verso.split('_'); try { e.textContent = (await livro(i))[n - 1][v - 1] || ''; } catch { e.textContent = 'Texto indisponível agora.'; } });

// ── desenhar ──
const VISTA = { trilha: vTrilha, hoje: vHoje, biblia: vBiblia, liga: vLiga, eu: vEu };
function desenhar(troca) {
  if (largo.matches && aba === 'hoje') aba = 'trilha';
  topo(); if (largo.matches) hojeEl.innerHTML = vHoje(); else hojeEl.innerHTML = '';
  if (!troca && pg.contains(document.activeElement) && document.activeElement.matches('input')) return;
  pg.innerHTML = VISTA[aba](); if (aba === 'eu') encherMarcas();
  if (troca) { pg.classList.remove('vira'); void pg.offsetWidth; pg.classList.add('vira'); pg.scrollTop = 0; if (aba === 'trilha') irVez(); }
  Tutorial.lugar();
}
const ir = a => { aba = a; abertas = null; P = null; desenhar(true); camadas(); if (a === 'liga') A.verLiga?.(); };

// ── tutorial ──
const tutorial = () => { if (!folha.hidden) fecharFolha(); Tutorial.abrir({ ir, aviso, largo: () => largo.matches, primeira: !D.nLidos && !!D.plano.prox, ler: () => ler(...D.plano.prox), fim: () => { if (!c().tut) mudarCfg({ tut: 1 }); } }); };
const talvezTutorial = () => { if (c().t && !c().tut && !D.nLidos) setTimeout(() => { if (tela.hidden && folha.hidden && !c().tut) tutorial(); }, 900); };

// ── camadas ──
// o que está por baixo sai do alcance do teclado e do leitor de tela
function camadas() { const t = !tela.hidden, f = !folha.hidden; $('#topo').inert = $('#livro').inert = t || f; tela.inert = f; if (t || f || aba !== 'trilha') guardar(); }
new MutationObserver(camadas).observe(tela, { attributes: true, attributeFilter: ['hidden'] });
// botão "voltar" do celular: fecha o que estiver aberto em vez de sair do app (só no site próprio)
let guarda = false;
function guardar() { if (N && !guarda) { guarda = true; history.pushState({ bereia: 1 }, ''); } }
if (N) addEventListener('popstate', () => {
  guarda = false;
  if (Tutorial.el) Tutorial.pular(); else if (!folha.hidden) fecharFolha(); else if (I) { if (I.p) inicio(I.p - 1); else return history.back(); }
  else if (Z) ACAO.pular(); else if (!tela.hidden) { pilha = []; fecharTela(); } else if (aba !== 'trilha') ir('trilha'); else return history.back();
  if (!tela.hidden || !folha.hidden || aba !== 'trilha') guardar();
});

// ── folha ──
function abrirFolha(titulo, corpo) { guardarNota(); nk = null; if (folha.hidden) focoAntes = document.activeElement; folha.innerHTML = `<div class="fl" role="dialog" aria-modal="true" aria-label="${esc(titulo)}"><div class="fl-cab"><h2>${esc(titulo)}</h2><button class="x" data-a="fechar" aria-label="Fechar">${IC.x}</button></div>${corpo}</div>`; folha.hidden = false; camadas(); folha.querySelector('.x').focus({ preventScroll: true }); }
function fecharFolha() { const k = guardarNota(); nk = null; folha.hidden = true; folha.innerHTML = ''; camadas(); if (focoAntes?.isConnected) focoAntes.focus({ preventScroll: true }); if (k) notaMudou(k); }
function fCap(id, n) {
  const l = D.lidos[`${id}_${n}`], jaHoje = A.st.log[dia()]?.[`${id}_${n}`];
  abrirFolha(ref(id, n), `<p>${minutos(id, n)} min de leitura. ${jaHoje ? 'Você já leu hoje.' : `Vale ${xpCap(id, n, !!l)} XP, mais até 10 no desafio.`}${l && !jaHoje ? ` Última leitura em ${data(dia(new Date(l * 1000)))}.` : ''}</p><button class="bt fita larga" data-a="ler" data-v="${id}_${n}">${l ? 'Ler de novo' : 'Ler agora'}</button><button class="bt papel larga" data-a="papel" data-v="${id}_${n}">Já li na minha Bíblia de papel</button>`);
}
const fLivro = id => abrirFolha(POR_ID[id].nome, `<p>${D.porLivro[id]} de ${pl(POR_ID[id].n, 'capítulo lido', 'capítulos lidos')}.</p><div class="caps">${POR_ID[id].pal.map((_, i) => `<button class="${D.lidos[id + '_' + (i + 1)] ? 'ok' : ''}" data-a="cap" data-v="${id}_${i + 1}" aria-label="Capítulo ${i + 1}${D.lidos[id + '_' + (i + 1)] ? ', lido' : ''}">${i + 1}</button>`).join('')}</div>`);
const fFio = () => { const n = nivel(D.xp), item = (i, t, d) => `<div class="missao"><span class="ic">${i}</span><b>${t}</b><span></span><span class="p" style="grid-column:2/4">${d}</span></div>`; abrirFolha('Seus números', `${semana()}<div style="margin:18px 0">${item(IC.fio, `Caminhada: ${pl(D.fio, 'dia seguido', 'dias seguidos')}`, 'Leia pelo menos um capítulo por dia para ela crescer. Se parar, volta ao zero.')}${item(IC.noh, `Cajados: ${D.nos} de 2`, 'É a sua proteção. A cada 7 dias seguidos você ganha um. Se faltar um dia, ele segura a caminhada sozinho.')}${item('<b>XP</b>', `${D.xp.toLocaleString('pt-BR')} pontos`, `Você ganha lendo, acertando o desafio e cumprindo missões. Vale para o ranking da semana e para subir de nível. Seu nível: ${n.nome}.`)}</div><button class="bt fita larga" data-a="fechar">Entendi</button>`); };

const fCem = () => abrirFolha('Quem é Cem?', `${bichoFolha('amor')}<p>Em Lucas 15, Jesus conta de um pastor que tinha cem ovelhas. Uma se perdeu, e ele deixou as noventa e nove para ir buscar só aquela, até encontrar.</p><p>Cem é essa ovelha. Por isso, quando você some por uns dias, ninguém dá bronca: é só voltar.</p><button class="bt fita larga" data-a="ler" data-v="lc_15">Ler Lucas 15</button>`);

// ── planos ──
const opPlanos = atual => Object.entries(PLANOS).map(([k, p]) => `<button data-a="plano" data-v="${k}" aria-pressed="${atual === k}"><span><b>${p.nome}</b><small>${p.desc}</small></span><span class="p">${caps(p.livros)} cap.</span></button>`).join('') + `<button data-a="montar" aria-pressed="${atual === 'meu'}"><span><b>Montar o meu</b><small>Você escolhe os livros.</small></span>${IC.mais.replace('<svg', '<svg width="24"')}</button>`;
const opRitmo = (livros, m) => { const t = caps(livros); return `<div class="opc">${[...new Set([1, 2, 3, 5, 10, m])].sort((a, b) => a - b).map(n => `<button data-a="meta" data-v="${n}" aria-pressed="${n === m}"><span><b>${pl(n, 'capítulo', 'capítulos')} por dia</b><small>Cerca de ${Math.max(1, Math.round(livros.reduce((s, i) => s + POR_ID[i].pal.reduce((a, b) => a + b, 0), 0) / t / 190 * n))} min</small></span><span class="p">até ${data(soma(dia(), Math.ceil(t / n) - 1), { day: 'numeric', month: 'short', year: 'numeric' })}</span></button>`).join('')}</div><label for="ate"><b>Ou diga até quando quer terminar</b></label><input type="date" id="ate" style="margin:8px 0 18px" min="${soma(dia(), 1)}">`; };
const montar = () => { const s = P.livros; return `<div class="fichas"><button data-a="tudo" data-v="0_39">Antigo Testamento</button><button data-a="tudo" data-v="39_66">Novo Testamento</button><button data-a="tudo" data-v="">Limpar</button></div>${SECOES.map(([t, a, b]) => `<h3 style="font-size:21px;margin-bottom:8px">${t}</h3><div class="fichas">${LIVROS.slice(a, b).map(l => `<button data-a="tira-poe" data-v="${l.id}" aria-pressed="${s.has(l.id)}">${l.nome}</button>`).join('')}</div>`).join('')}`; };
const peMontar = () => { const n = caps([...P.livros]); return `<button class="bt fita larga" data-a="usar-meu" ${n ? '' : 'disabled'}>${n ? `Usar este plano, ${pl(n, 'capítulo', 'capítulos')}` : 'Escolha pelo menos um livro'}</button>`; };
const fRitmo = () => abrirFolha('Quantos capítulos por dia?', `${opRitmo(P.livrosL, P.meta)}<button class="bt fita larga" data-a="salvar-ritmo">Salvar</button>`);
function aplicarPlano() { mudarCfg({ plano: P.nome, pid: P.pid, livros: P.livrosL, meta: P.meta, desde: P.mesmo ? c().desde || 0 : 0 }); recalcular(); fecharFolha(); ir('trilha'); aviso('Plano atualizado'); }

// ── início ──
function inicio(p = 0) {
  I ||= { nome: '', av: 'peixe-1', pid: 'comeco', livros: PLANOS.comeco.livros, plano: PLANOS.comeco.nome, meta: 1 }; I.p = p;
  P = { livros: new Set(I.livros), livrosL: I.livros, meta: I.meta };
  const passo = `<div class="passo">${p ? `<button class="x" style="margin:0" data-a="ini" data-v="${p - 1}" aria-label="Voltar">${IC.volta}</button>` : ''}${bar((p + 1) / 4 * 100)}<button class="x" id="tema-ini" style="margin:0" data-a="alternar-tema" aria-label="Alternar modo claro e escuro">${Tema.escuro() ? IC.sol : IC.lua}</button></div>`;
  const corpo = [
    () => `<div class="corpo"><div class="novelo-g">${novelo('pisca')}</div><h2 style="text-align:center">Oi! Eu sou Cem.</h2><p class="p" style="text-align:center">A ovelha número cem, aquela que o pastor foi buscar. Vamos ler a Bíblia juntos, um pouco por dia, como os bereanos? Me conta: como posso te chamar?</p><input type="text" id="nome" maxlength="24" placeholder="Seu nome ou apelido" aria-label="Seu nome ou apelido" value="${esc(I.nome)}" autocomplete="nickname"><p class="p" style="margin-top:10px">Aparece no ranking. Pode ser um apelido.</p>${!N ? '' : N.conta ? `<p class="p" style="margin-top:16px;text-align:center">Conectado como <b>${esc(N.conta.email || N.conta.nome)}</b></p>` : '<button class="bt papel larga" style="margin-top:18px" data-a="entrar">Já tenho conta, entrar com Google</button>'}</div>`,
    () => `<div class="corpo"><h2>Escolha seu símbolo</h2><p class="p">Ele aparece ao lado do seu nome.</p>${escolheAv(I.av)}</div>`,
    () => `<div class="corpo"><h2>Por onde vamos?</h2><p class="p">Dá para trocar quando quiser. O que você já leu continua contando.</p><div class="opc">${opPlanos(I.pid)}</div></div>`,
    () => `<div class="corpo"><h2>Qual é o seu ritmo?</h2><p class="p">Comece leve. Constância vale mais que velocidade.</p>${opRitmo(I.livros, I.meta)}</div>`][p]();
  tela.className = 'papel'; tela.hidden = false; tela.innerHTML = `<div class="ini">${passo}${corpo}<button class="bt fita larga" id="ini-ok" data-a="ini-ok" ${p || I.nome.trim() ? '' : 'disabled'}>${p === 3 ? 'Abrir a Bíblia' : 'Continuar'}</button></div>`; tela.scrollTop = 0;
}
const escolheAv = av => { const [s, k] = av.split('-'); return `<div id="esc-av"><div style="display:grid;place-items:center;margin-bottom:20px">${avatar(av, 'g')}</div><div class="escolha-av ic">${Object.keys(SIMB).map(x => `<button data-a="av" data-v="${x}-${k}" aria-pressed="${x === s}" aria-label="${x}">${avatar(`${x}-${k}`)}</button>`).join('')}</div><div class="escolha-av">${COR.map((q, i) => `<button data-a="av" data-v="${s}-${i}" aria-pressed="${i === +k}" aria-label="Cor ${i + 1}"><span class="av" style="background:${q[0]}"></span></button>`).join('')}</div></div>`; };

// ── leitor ──
async function ler(id, n, rolar = 0, aqui = false, alvo = 0) {
  if (!folha.hidden) fecharFolha();
  L = { id, n, ini: Date.now(), sel: null, aqui }; tela.hidden = false; tela.className = 'leitor'; tela.style.setProperty('--tam', (c().tam || 20) + 'px'); tela.scrollTop = 0;
  const cab = `<div class="lt-topo"><div><button class="x" data-a="sair" aria-label="Voltar">${IC.volta}</button><b>${ref(id, n)}</b><button class="x" data-a="alternar-tema" aria-label="Alternar modo claro e escuro">${Tema.escuro() ? IC.sol : IC.lua}</button><button class="x aa" data-a="letra" aria-label="Letra, tema e tradução">Aa</button></div></div>`;
  const f = fora();
  if (f && !aqui) {
    tela.innerHTML = cab + `<div class="fora">${novelo('pisca')}<h2>${ref(id, n)}</h2><p>A ${VERSAO[ver()][0]} tem direitos reservados, então a leitura abre no ${f.site === 'YouVersion' ? 'YouVersion' : 'site Bíblia Online'}. Leia lá e volte aqui para contar o capítulo.</p><a class="bt fita larga" id="abrir-fora" href="${f.url(id, n)}" target="_blank" rel="noopener">Abrir na ${VERSAO[ver()][0]}, ${minutos(id, n)} min</a><button class="bt papel larga" data-a="terminei">Já li, ir para o desafio</button><button class="bt leve" data-a="aqui">Ler aqui na ${VERSAO[f.base][0]}</button></div>`; return;
  }
  tela.innerHTML = cab + `<div class="texto"><p class="p">Abrindo o capítulo…</p></div>`; const eu = L;
  try { L.vs = (await livro(id))[n - 1]; } catch { if (L === eu) tela.innerHTML = cab + `<div class="vazio" style="padding:60px 20px">${novelo('susto')}<h3>Não consegui abrir o texto</h3><p>Verifique a internet e tente de novo.</p><button class="bt fita" data-a="ler" data-v="${id}_${n}">Tentar de novo</button></div>`; return; }
  if (L !== eu) return;
  const poesia = ['sl', 'pv', 'ct', 'lm', 'job'].includes(id);
  tela.innerHTML = cab + `<i id="marcador"></i><article class="texto ${poesia ? 'sangra' : ''}"><h2>${POR_ID[id].nome}</h2><p class="p">Capítulo ${n}, ${minutos(id, n)} min. Toque em um versículo para marcar ou anotar.</p><span class="cap" aria-hidden="true">${n}</span>${L.vs.map((v, i) => v ? `<span class="v ${classeV(`${id}_${n}_${i + 1}`)}" data-a="verso" data-v="${i + 1}" tabindex="0" role="button"><sup>${i + 1}</sup>${esc(v)} </span>${icNota(`${id}_${n}_${i + 1}`)}` : '').join('')}</article><div class="lt-fim"><button class="bt fita larga" data-a="terminei">Terminei o capítulo</button><p class="p">${VERSAO[base()][0]}</p></div><div id="acao"></div>`;
  tela.scrollTop = rolar; const e = alvo && tela.querySelector(`.v[data-v="${alvo}"]`); if (e) { selecionar(alvo); tela.scrollTop += e.getBoundingClientRect().top - tela.clientHeight * .3; } fita();
}
function fita() { const m = $('#marcador'); if (!m) return; const t = tela.scrollHeight - tela.clientHeight, p = t > 0 ? Math.min(1, tela.scrollTop / t) : 1; m.style.height = 44 + p * Math.max(0, tela.clientHeight - 130) + 'px'; }
tela.addEventListener('scroll', () => L && requestAnimationFrame(fita), { passive: true }); addEventListener('resize', () => L && fita());
function selecionar(v) {
  tela.querySelectorAll('.v.s').forEach(e => e.classList.remove('s')); L.sel = L.sel === v ? null : v; const a = $('#acao'); if (!L.sel) { a.innerHTML = ''; return; }
  const e = tela.querySelector(`.v[data-v="${v}"]`); e.classList.add('s'); acaoVerso();
  const r = e.getBoundingClientRect(), falta = Math.min(r.bottom - $('.lt-acao').getBoundingClientRect().top + 14, r.top - 80); if (falta > 0) tela.scrollBy({ top: falta, behavior: 'smooth' }); // não deixa o versículo atrás da barra
}
// ── cores e anotações ──
const CORES = ['Amarelo', 'Verde', 'Azul', 'Rosa', 'Roxo', 'Laranja'];
const corDe = k => Math.min(CORES.length - 1, Math.round(Math.abs(A.st.marcas[k] || 0) % 1 * 10));
const classeV = k => A.st.marcas[k] > 0 ? 'm m' + corDe(k) : '', temNota = k => nota(A.st.notas[k])[1];
const icNota = k => temNota(k) ? `<button class="nt" data-a="anotar" data-v="${k}" aria-label="Sua anotação em ${ref(...k.split('_'))}">${IC.nota}</button>` : '';
const depois = t => Math.max(agora(), Math.floor(Math.abs(t || 0)) + 1); // sempre mais novo que o anterior, senão a junção escolheria o antigo
function acaoVerso() {
  const a = $('#acao'); if (!a || !L?.sel) return; const k = `${L.id}_${L.n}_${L.sel}`, on = A.st.marcas[k] > 0, q = corDe(k);
  a.innerHTML = `<div class="lt-acao" role="group" aria-label="${ref(L.id, L.n, L.sel)}"><div><b>${ref(L.id, L.n, L.sel)}</b><button data-a="copiar">${IC.copia}Copiar</button><button data-a="anotar" data-v="${k}">${IC.nota}${temNota(k) ? 'Ver nota' : 'Anotar'}</button></div><div class="cores">${CORES.map((n, i) => `<button data-a="marcar" data-v="${i}" aria-pressed="${on && q === i}" aria-label="Marcar de ${n.toLowerCase()}"><i class="pinta m${i}">${on && q === i ? IC.ok : ''}</i></button>`).join('')}</div></div>`;
}
let nk = null, nBase = '', nTm; // versículo da anotação aberta. Ela se salva sozinha: ao digitar (no aparelho) e ao fechar (na conta)
const NOTA_MAX = 3000, NOTAS_MAX = N ? 4e5 : 15e4;
function fNota(k) {
  const [i, n, v] = k.split('_'), x = temNota(k), aberto = L?.id === i && L.n === +n;
  abrirFolha(ref(i, n, v), `<blockquote class="cita" tabindex="0" data-verso="${k}">…</blockquote><textarea id="nota" rows="6" maxlength="${NOTA_MAX}" aria-label="Sua anotação" placeholder="O que este versículo diz para você?">${esc(x)}</textarea><p class="p" id="nota-st">Só você vê. Salva sozinha.</p><button class="bt fita larga" data-a="fechar">Pronto</button>${aberto ? '' : `<button class="bt papel larga" data-a="ver-verso" data-v="${k}">Abrir o capítulo</button>`}${x ? '<button class="bt leve larga" style="color:var(--fita-t)" data-a="apagar-nota">Apagar anotação</button>' : ''}`);
  nk = k; nBase = x.trim(); encherMarcas(); if (!x) $('#nota').focus({ preventScroll: true });
}
// põe o texto no estado; devolve o versículo se algo mudou
function guardarNota(rascunho) {
  clearTimeout(nTm); const e = $('#nota'); if (!nk || !e) return null; const x = e.value.trim(), velha = nota(A.st.notas[nk]);
  if (x !== nBase) { // só grava o que foi digitado aqui: nota aberta e parada não passa por cima da edição de outro aparelho
    if (x.length > velha[1].length && D.notas.reduce((s, o) => s + o[2].length, x.length - velha[1].length) > NOTAS_MAX) { aviso('Suas anotações encheram o espaço. Apague alguma antiga'); return null; }
    A.st.notas[nk] = [depois(velha[0]), x]; nBase = x; sujas.add(nk);
  }
  if (!sujas.size) return null; if (rascunho) { A.gravarLocal(); return null; }
  sujas.clear(); A.salvar(); recalcular(); return nk;
}
const sujas = new Set();
function notaMudou(k) {
  const [i, n, v] = k.split('_'); if (tela.hidden) return desenhar(); if (L?.id !== i || L.n !== +n) return;
  const e = tela.querySelector(`.v[data-v="${v}"]`); if (!e) return; if (e.nextElementSibling?.matches('.nt')) e.nextElementSibling.remove(); e.insertAdjacentHTML('afterend', icNota(k)); acaoVerso();
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') guardarNota(); }, true);
const opFita = () => `<h3 class="sub">Cor do marca-página</h3><div class="fitas">${Tema.fitas.map(([k, n]) => `<button data-a="fita" data-v="${k}" aria-pressed="${Tema.fitaDe(c()) === k}"><i data-fita="${k}"></i>${n}</button>`).join('')}</div>`;
const TEMAS = [['claro', 'Claro'], ['escuro', 'Escuro'], ['auto', 'Automático']];
const opTema = () => `<div class="fichas">${TEMAS.map(([k, n]) => `<button data-a="tema" data-v="${k}" aria-pressed="${Tema.modo === k}">${n}</button>`).join('')}</div>`;
const fAparencia = () => abrirFolha('Aparência', `<p>O modo escuro usa tons de couro e cansa menos os olhos à noite. No automático, o app acompanha o seu aparelho.</p>${opTema()}${opFita()}<button class="bt fita larga" data-a="fechar">Pronto</button>`);
function mudarTema(m) { if (I) I.tema = m; else mudarCfg({ tema: m, noite: false }); Tema.usar(m); if (tela.hidden) desenhar(); }
const fLetra = () => abrirFolha('Leitura', `<div class="fichas">${[[17, 'Pequena'], [20, 'Média'], [24, 'Grande'], [29, 'Enorme']].map(([t, n]) => `<button data-a="tam" data-v="${t}" aria-pressed="${(c().tam || 20) === t}">${n}</button>`).join('')}</div>${opTema()}${opFita()}<h3 class="sub">Tradução</h3>${opVersao()}`);
const opVersao = () => `<div class="opc">${Object.entries(VERSAO).map(([k, [n, d]]) => `<button data-a="ver" data-v="${k}" aria-pressed="${ver() === k}"><span><b>${n}</b><small>${d}</small></span></button>`).join('')}</div>`;

// ── terminar, desafio, festa ──
async function terminar(id, n, papel) {
  if (Z) return; // toque duplo
  const seg = papel ? 0 : Math.round((Date.now() - L.ini) / 1000); fecharFolha();
  Z = { id, n, seg, papel, fora: fora() && !L?.aqui && VERSAO[base()][0], i: 0, certos: 0, qs: [] }; const eu = Z;
  try { const b = await livro(id), outros = b.length > 1 ? b.filter((_, i) => i !== n - 1).flat() : (await livro(LIVROS[POR_ID[id].i - 1].id)).flat(); Z.qs = montarDesafio(b[n - 1], outros, !!Z.fora); } catch {}
  if (Z !== eu) return; // a pessoa saiu enquanto o desafio era montado
  L = null; tela.style.cssText = ''; Z.qs.length ? questao() : premiar();
}
function questao() {
  const q = Z.q = Z.qs[Z.i]; Z.resp = null; Z.ordem = []; Z.visto = false;
  const corpo = q.tipo === 'ordenar' ? `<div class="resp" id="resp" aria-label="Sua frase"></div><div class="banco" id="banco">${q.mix.map((p, i) => `<button data-a="poe" data-v="${i}">${esc(p)}</button>`).join('')}</div>`
    : `${q.tipo === 'completar' ? `<p class="dz-verso">${esc(q.antes)}<span style="white-space:nowrap"><span class="lacuna" id="lac">&nbsp;</span>${esc(q.depois.split(' ')[0])}</span> ${esc(q.depois.split(' ').slice(1).join(' '))}</p>` : q.texto ? `<p class="dz-verso">${esc(q.texto)}</p>` : ''}<div class="alts ${q.tipo === 'completar' ? 'duas' : ''}">${q.alts.map((a, i) => `<button data-a="alt" data-v="${i}" aria-pressed="false">${esc(a)}</button>`).join('')}</div>`;
  tela.hidden = false; tela.className = 'papel'; tela.scrollTop = 0;
  tela.innerHTML = `<div class="dz"><div class="dz-topo"><button class="x" data-a="pular" aria-label="Pular o desafio">${IC.x}</button>${bar(Z.i / Z.qs.length * 100)}</div><div class="dz-corpo" id="dz"><h2>${q.titulo}</h2>${Z.fora ? `<p class="p" style="margin:-8px 0 18px">Texto da ${Z.fora}. As palavras podem mudar, o sentido é o mesmo.</p>` : ''}${corpo}</div><div class="dz-pe" id="pe"><div><button class="bt fita larga" id="conf" data-a="conferir" disabled>Conferir</button></div></div></div>`;
}
function conferir() {
  if (!Z?.q || Z.visto) return;
  const q = Z.q, dada = q.tipo === 'ordenar' ? Z.ordem.map(i => q.mix[i]).join(' ') : q.alts[Z.resp], ok = dada === q.certa; Z.visto = true; if (ok) Z.certos++;
  ok ? som(660, 880) : som(220, 180);
  if (q.alts) document.querySelectorAll('.alts button').forEach((b, i) => { b.disabled = true; if (q.alts[i] === q.certa) b.className = 'certa'; else if (i === Z.resp) b.className = 'errada'; }); else document.querySelectorAll('#resp button,#banco button').forEach(b => b.disabled = true);
  if (q.tipo === 'completar') $('#lac').textContent = q.certa; if (!ok) $('#dz').classList.add('treme');
  const pe = $('#pe'); pe.className = 'dz-pe ' + (ok ? 'certo' : 'erro'); pe.innerHTML = `<div role="status">${novelo(ok ? ['pisca', 'feliz', 'festa'][Z.i % 3] : 'triste', 'dz-bicho')}<h3>${ok ? ['Isso mesmo!', 'Muito bem!', 'Na ponta da língua!'][Z.i % 3] : 'Quase!'}</h3>${ok ? '' : `<p>${q.tipo === 'completar' ? 'A palavra era: ' : 'O certo é: '}${esc(q.certa)}</p>`}<button class="bt ${ok ? 'ouro' : 'fita'} larga" id="seguir" data-a="seguir">Continuar</button></div>`; $('#seguir').focus();
}
function premiar() {
  if (!Z) return;
  const z = Z, { id, n } = z, k = `${id}_${n}`, antes = { fio: D.leuHoje, nos: D.nos, livro: D.livrosProntos.includes(id), nivel: nivel(D.xp).i, xp: D.xp, meta: D.capsHoje >= D.meta };
  const jaHoje = A.st.log[dia()]?.[k]; registrar(k, jaHoje ? jaHoje[0] : xpCap(id, n, !!D.lidos[k])); if (Z.certos) registrar('d_' + k, Z.certos === Z.qs.length ? 10 : Z.certos * 2);
  recalcular(); A.salvar(); abertas = null;
  const nv = nivel(D.xp), prox = D.plano.prox; pilha = [];
  pilha.push(() => festa(`${novelo(z.qs.length && z.certos === z.qs.length ? 'amor' : 'festa', 'bicho', true)}<h2>${z.certos === z.qs.length && z.qs.length ? 'Perfeito!' : 'Capítulo lido!'}</h2><p>${ref(id, n)}${!antes.meta && D.capsHoje >= D.meta ? '. Meta do dia cumprida!' : ''}</p><div class="trio"><div><b>+${D.xp - antes.xp}</b>XP</div><div><b>${z.qs.length ? `${z.certos}/${z.qs.length}` : '—'}</b>acertos</div><div><b>${z.papel ? 'Papel' : z.seg < 60 ? z.seg + 's' : Math.round(z.seg / 60) + 'min'}</b>leitura</div></div>`, true));
  if (!antes.fio) pilha.push(() => festa(`<div class="gig">${D.fio}</div><h2>${D.fio === 1 ? 'Sua caminhada começou!' : `${D.fio} dias de caminhada!`}</h2><p>${D.nos > antes.nos ? 'Mais 7 dias seguidos: você ganhou um cajado. Se faltar um dia, ele segura a sua caminhada.' : 'Volte amanhã para dar mais um passo.'}</p>${semana()}`));
  if (!antes.livro && D.livrosProntos.includes(id)) pilha.push(() => festa(`<div style="width:150px;height:150px;border-radius:50%;display:grid;place-items:center;font-size:0;background:var(--ouro);color:#3a2b08;box-shadow:0 8px 0 var(--ouro3),inset 0 0 0 9px #efd58f">${IC.livro.replace('<svg', '<svg width="84"')}</div><h2>${POR_ID[id].nome} completo!</h2><p>Mais um livro dourado na sua estante. Faltam ${66 - D.livrosProntos.length}.</p>`, true));
  if (nv.i > antes.nivel) pilha.push(() => festa(`${novelo('pisca', 'bicho', true)}<h2>${nv.nome}</h2><p>Você subiu de nível com ${D.xp.toLocaleString('pt-BR')} XP.</p>`, true));
  Z = null; proxFesta();
}
function festa(html, confete) {
  const prox = !pilha.length && D.plano.prox; som(523, 659, 784, 1047); tela.hidden = false; tela.className = ''; tela.scrollTop = 0;
  tela.innerHTML = `<div class="festa">${confete ? Array.from({ length: 34 }, (_, i) => `<i class="pp" style="left:${(i * 37) % 100}%;background:${['#d3ab50', '#f3dc98', '#c3162f', '#fff6df'][i % 4]};animation-delay:${(i * 53 % 90) / 100}s;rotate:${i * 47}deg"></i>`).join('') : ''}${html}<button class="bt ouro" id="festa-ok" data-a="festa-ok">Continuar</button>${prox ? `<button class="bt leve" style="color:var(--ouro2);margin:0" data-a="ler" data-v="${prox[0]}_${prox[1]}">Ler também ${ref(...prox)}</button>` : ''}</div>`; $('#festa-ok').focus({ preventScroll: true });
}
const proxFesta = () => { const f = pilha.shift(); if (f) return f(); fecharTela(); };
function fecharTela() { pilha = []; L = Z = null; tela.hidden = true; tela.innerHTML = ''; tela.className = ''; tela.style.cssText = ''; recalcular(); desenhar(); if (aba === 'trilha') irVez(true); }

// ── ações ──
const par = v => { const i = v.lastIndexOf('_'); return [v.slice(0, i), +v.slice(i + 1)]; };
const ACAO = {
  aba: v => ir(v), tutorial, fio: fFio, cem: fCem, fechar: fecharFolha, planos: () => { P = { livros: new Set(D.plano.livros), livrosL: D.plano.livros, meta: D.meta }; abrirFolha('Plano de leitura', `<p>O que você já leu continua contando.</p><div class="opc">${opPlanos(c().pid)}</div>`); },
  'abre-un': v => { const y = pg.scrollTop; abertas.has(v) ? abertas.delete(v) : abertas.add(v); desenhar(); pg.scrollTop = y; document.querySelector(`[data-a="abre-un"][data-v="${v}"]`)?.focus({ preventScroll: true }); },
  cap: v => fCap(...par(v)), livro: fLivro, ler: v => ler(...par(v)), papel: v => terminar(...par(v), true), 'todas-marcas': () => { P = { ...P, todas: true }; desenhar(); }, 'todas-notas': () => { P = { ...P, notas: true }; desenhar(); },
  'ver-verso': v => { const [i, n, x] = v.split('_'); ler(i, +n, 0, true, +x); },
  plano: v => { if (I) { Object.assign(I, { pid: v, plano: PLANOS[v].nome, livros: PLANOS[v].livros }); const y = tela.scrollTop; inicio(2); tela.scrollTop = y; return; } P = { pid: v, nome: PLANOS[v].nome, livrosL: PLANOS[v].livros, meta: D.meta, mesmo: v === c().pid }; fRitmo(); },
  montar: () => { P.livros = new Set(c().pid === 'meu' || I?.pid === 'meu' ? P.livrosL : []); abrirFolha('Monte o seu plano', `<div id="mt">${montar()}</div><div id="mt-pe" style="position:sticky;bottom:-24px;background:var(--papel);padding:12px 0 24px;margin-bottom:-24px">${peMontar()}</div>`); },
  'tira-poe': (v, b) => { const s = P.livros; s.has(v) ? s.delete(v) : s.add(v); b.setAttribute('aria-pressed', s.has(v)); $('#mt-pe').innerHTML = peMontar(); },
  tudo: v => { if (!v) P.livros.clear(); else { const [a, b] = v.split('_').map(Number); ids(a, b).forEach(i => P.livros.add(i)); } $('#mt').innerHTML = montar(); $('#mt-pe').innerHTML = peMontar(); },
  'usar-meu': () => { const l = LIVROS.filter(x => P.livros.has(x.id)).map(x => x.id), nome = l.length === 1 ? POR_ID[l[0]].nome : 'Meu plano'; if (I) { Object.assign(I, { pid: 'meu', plano: nome, livros: l }); fecharFolha(); return inicio(3); } P = { pid: 'meu', nome, livrosL: l, meta: D.meta }; fRitmo(); },
  ritmo: () => { P = { pid: c().pid, nome: D.plano.nome, livrosL: D.plano.livros, meta: D.meta, mesmo: true }; fRitmo(); },
  meta: v => { if (I) { I.meta = +v; const y = tela.scrollTop; inicio(3); tela.scrollTop = y; return; } P.meta = +v; const y = $('.fl').scrollTop; fRitmo(); $('.fl').scrollTop = y; }, 'salvar-ritmo': aplicarPlano,
  recomecar: () => { mudarCfg({ desde: agora() }); recalcular(); ir('trilha'); },
  ini: v => inicio(+v), 'ini-ok': () => { if (I.p < 3) return inicio(I.p + 1); A.st.cfg = { ...A.st.cfg, nome: I.nome.trim().slice(0, 24), av: I.av, pid: I.pid, plano: I.plano, livros: I.livros, meta: I.meta, ...(I.tema ? { tema: I.tema } : {}), t: A.firme() ? agora() : 1 }; I = null; A.salvar(); recalcular(); fecharTela(); ir('trilha'); som(523, 784); talvezTutorial(); },
  av: (v) => { if (I) I.av = v; else P.av = v; $('#esc-av').outerHTML = escolheAv(v); },
  'editar-eu': () => { P = { av: c().av || 'peixe-0' }; abrirFolha('Nome e símbolo', `<input type="text" id="nome2" maxlength="24" aria-label="Nome" value="${esc(c().nome || '')}" style="margin-bottom:20px">${escolheAv(P.av)}<button class="bt fita larga" data-a="salvar-eu">Salvar</button>`); },
  'salvar-eu': () => { const n = $('#nome2').value.trim(); if (!n) return $('#nome2').focus(); mudarCfg({ nome: n, av: P.av }); recalcular(); fecharFolha(); desenhar(); },
  mudo: () => { mudarCfg({ mudo: !c().mudo }); desenhar(); som(660); }, oculto: () => { mudarCfg({ oculto: !c().oculto }); desenhar(); },
  versao: () => abrirFolha('Tradução', opVersao()), ver: v => { mudarCfg({ ver: v }); fecharFolha(); L ? ler(L.id, L.n) : (recalcular(), desenhar()); },
  letra: fLetra, tam: v => { mudarCfg({ tam: +v }); tela.style.setProperty('--tam', v + 'px'); fita(); fLetra(); }, tema: v => { mudarTema(v); $('[data-a=letra]') && L ? fLetra() : fAparencia(); }, 'alternar-tema': () => { mudarTema(Tema.escuro() ? 'claro' : 'escuro'); if (I) return; aviso(Tema.escuro() ? 'Modo escuro ligado' : 'Modo claro ligado'); }, aparencia: () => fAparencia(),
  aqui: () => ler(L.id, L.n, 0, true), verso: v => selecionar(+v), marcar: v => {
    const k = `${L.id}_${L.n}_${L.sel}`, era = A.st.marcas[k], on = !(era > 0 && corDe(k) === +v); A.st.marcas[k] = on ? depois(era) + v / 10 : -depois(era);
    A.salvar(); recalcular(); tela.querySelector(`.v[data-v="${L.sel}"]`).className = `v s ${classeV(k)}`; if (on) som(784); acaoVerso(); $(`.cores [data-v="${v}"]`)?.focus({ preventScroll: true });
  },
  anotar: k => fNota(k), 'apagar-nota': () => { $('#nota').value = ''; fecharFolha(); aviso('Anotação apagada'); },
  fita: v => { mudarCfg({ fita: v }); Tema.fita(c()); const y = $('.fl').scrollTop; L ? fLetra() : fAparencia(); $('.fl').scrollTop = y; $(`[data-a=fita][data-v="${v}"]`)?.focus({ preventScroll: true }); },
  copiar: async () => { try { await navigator.clipboard.writeText(`“${L.vs[L.sel - 1]}” ${ref(L.id, L.n, L.sel)} (${VERSAO[base()][0]})`); aviso('Versículo copiado'); } catch { aviso('Não consegui copiar aqui'); } },
  entrar, conta: () => fConta(), convidar, instalar,
  'copiar-link': async () => { try { await navigator.clipboard.writeText(location.origin + location.pathname); aviso('Endereço copiado'); } catch { aviso(location.host + location.pathname); } },
  'sair-conta': async () => { if (!await N.sair()) abrirFolha('Sem internet', `${bichoFolha('susto')}<p>Suas últimas leituras ainda não subiram para a conta. Conecte à internet antes de sair, para não perder nada.</p><button class="bt fita larga" data-a="fechar">Entendi</button>`); },
  'excluir-conta': () => abrirFolha('Excluir a conta?', `${bichoFolha('triste')}<p>Sua conta no Bereanos, todo o progresso e seu nome no ranking serão apagados de vez. O Google vai pedir para você confirmar.</p><button class="bt papel larga" data-a="fechar">Manter minha conta</button><button class="bt fita larga" data-a="excluir-sim">Excluir tudo</button>`),
  'excluir-sim': async () => { try { await N.excluir(); } catch (e) { if (!/closed-by-user|cancelled/.test(e?.code || '')) aviso('Não consegui excluir agora. Tente de novo'); } },
  sair: fecharTela, terminei: () => { if (!L) return; const s = (Date.now() - L.ini) / 1000, m = minutos(L.id, L.n); if (s < POR_ID[L.id].pal[L.n - 1] / 9) return abrirFolha('Já?', `${bichoFolha('tedio')}<p>Cem desconfiou: esse capítulo costuma levar ${pl(m, 'minuto', 'minutos')}. Leia no seu tempo: o desafio vem logo depois.</p><button class="bt fita larga" data-a="fechar">Voltar ao texto</button><button class="bt papel larga" data-a="papel" data-v="${L.id}_${L.n}">Já tinha lido na Bíblia de papel</button>`); terminar(L.id, L.n); },
  alt: (v, b) => { if (!Z || Z.visto) return; Z.resp = +v; document.querySelectorAll('.alts button').forEach(x => { x.classList.toggle('sel', x === b); x.setAttribute('aria-pressed', x === b); }); if ($('#lac')) $('#lac').textContent = b.textContent; $('#conf').disabled = false; },
  poe: (v, b) => { if (!Z || Z.visto || Z.ordem.includes(+v)) return; b.classList.add('foi'); Z.ordem.push(+v); resp(); }, tira: v => { if (!Z || Z.visto) return; Z.ordem = Z.ordem.filter(i => i !== +v); $(`#banco [data-v="${v}"]`).classList.remove('foi'); resp(); },
  conferir, seguir: () => { if (!Z?.visto) return; ++Z.i < Z.qs.length ? questao() : premiar(); }, pular: () => { abrirFolha('Pular o desafio?', bichoFolha('bravo') + '<p>Cem não gostou da ideia, mas o capítulo conta como lido do mesmo jeito. Você só perde os pontos das perguntas que faltam.</p><button class="bt fita larga" data-a="fechar">Continuar respondendo</button><button class="bt papel larga" data-a="pular-sim">Pular</button>'); }, 'pular-sim': () => { fecharFolha(); premiar(); }, 'festa-ok': proxFesta,
  apagar: () => abrirFolha('Apagar tudo?', bichoFolha('triste') + '<p>Capítulos lidos, caminhada, XP, versículos marcados e anotações somem de todos os seus aparelhos. Não dá para desfazer.</p><button class="bt papel larga" data-a="fechar">Manter meu progresso</button><button class="bt fita larga" data-a="apagar-sim">Apagar tudo</button>'),
  'apagar-sim': () => { A.st = { ...vazio(), e: A.st.e + 1, cfg: { ...c(), desde: 0, t: agora() } }; A.salvar(); recalcular(); fecharFolha(); ir('trilha'); },
  sobre: () => abrirFolha('Sobre o Bereanos', `${autor()}<p>O aviso acima é do app. Os textos bíblicos e as fontes pertencem aos seus donos, listados abaixo.</p><p>O nome vem de Atos 17:11: os bereanos, moradores da cidade de Bereia, receberam a palavra com boa vontade e examinavam as Escrituras todos os dias. A ovelha Cem vem de Lucas 15.</p><h3 style="margin:20px 0 10px">Traduções e fontes</h3><p><b>Biblica® Open Nova Bíblia Viva 2007</b> © 2007, 2010 Biblica, Inc. Licença <a href="https://creativecommons.org/licenses/by-sa/4.0/deed.pt-br" target="_blank" rel="noopener">CC BY-SA 4.0</a>. O original está disponível de graça em <a href="https://www.biblica.com">biblica.com</a> e <a href="https://open.bible">open.bible</a>. “Biblica” é marca registrada da Biblica, Inc.</p><p><b>Bíblia Livre (BLIVRE)</b> © Diego Santos, Mario Sérgio e Marco Teles, fevereiro de 2018. Licença <a href="https://creativecommons.org/licenses/by/4.0/deed.pt-br" target="_blank" rel="noopener">CC BY 4.0</a>. Os espaços e a pontuação da NBV e da BLIVRE foram ajustados para a tela.</p><p><b>NVI</b> © Biblica, Inc. e <b>ACF</b> © Sociedade Bíblica Trinitariana do Brasil, todos os direitos reservados. O app não guarda esses textos: só abre o capítulo em <a href="https://www.bible.com/pt/bible/129/JHN.1.NVI" target="_blank" rel="noopener">bible.com</a> e <a href="https://www.bibliaonline.com.br/acf" target="_blank" rel="noopener">bibliaonline.com.br</a>.</p><p>Fontes Grenze Gotisch, Figtree e Literata, licença SIL OFL.</p><p>Seu progresso é privado. No ranking aparecem apenas nome, símbolo, XP, dias de caminhada e o último dia em que você abriu o app.${N ? ' <a href="privacidade.html" target="_blank" rel="noopener">Política de privacidade</a>' : ''}</p>`)
};
function resp() { $('#resp').innerHTML = Z.ordem.map(i => `<button data-a="tira" data-v="${i}">${esc(Z.q.mix[i])}</button>`).join(''); $('#conf').disabled = Z.ordem.length !== Z.q.mix.length; }
document.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && !b.disabled) ACAO[b.dataset.a]?.(b.dataset.v, b); else if (e.target === folha) fecharFolha(); });
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { if (!folha.hidden) fecharFolha(); else if (L) fecharTela(); }
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('.v')) { e.preventDefault(); e.target.click(); }
  if (e.key === 'Enter' && e.target.id === 'nome' && I?.nome.trim()) inicio(1);
  if (e.key === 'Tab' && !folha.hidden) { const f = [...folha.querySelectorAll('button:not(:disabled),input,textarea,a')], a = document.activeElement; if (!folha.contains(a) || (e.shiftKey ? a === f[0] : a === f.at(-1))) { e.preventDefault(); (e.shiftKey ? f.at(-1) : f[0]).focus(); } }
});
document.addEventListener('input', e => { const t = e.target; if (t.id === 'nota') { clearTimeout(nTm); nTm = setTimeout(() => guardarNota(true), 700); const f = NOTA_MAX - t.value.length; $('#nota-st').textContent = f < 300 ? `Faltam ${pl(f, 'letra', 'letras')} para o limite.` : 'Só você vê. Salva sozinha.'; } if (t.id === 'nome') { I.nome = t.value; $('#ini-ok').disabled = !t.value.trim(); } if (t.id === 'busca') { busca = t.value; $('#estante').innerHTML = estante(); } });
document.addEventListener('change', e => { if (e.target.id !== 'ate' || !e.target.value) return; const dias = Math.round((deDia(e.target.value) - deDia(dia())) / 864e5) + 1; if (dias < 1) return; const m = Math.ceil(caps(I ? I.livros : P.livrosL) / dias); if (m > 20) return aviso(`Seriam ${m} capítulos por dia. Escolha uma data mais longe.`); ACAO.meta(m); });
largo.addEventListener('change', () => { if (D && c().t) desenhar(true); });
let ultDia = dia(); setInterval(() => { if (dia() !== ultDia) { ultDia = dia(); recalcular(); if (tela.hidden) desenhar(); A.publicar(); } }, 30000);

// ── ligar ──
$('#logo').innerHTML = $('#capa-logo').innerHTML = LOGO; Tema.usar(Tema.modo);
let aberto = false, volta = null;
function abrir() {
  if (aberto) return; aberto = true; recalcular();
  if (c().t) { topo(); ir(volta?.aba && VISTA[volta.aba] ? volta.aba : 'trilha'); if (volta?.L) ler(...volta.L); else talvezTutorial(); } else { D.plano.livros = []; topo(); I = volta?.I || null; if (I?.tema) Tema.usar(I.tema); inicio(I?.p || 0); }
  setTimeout(() => { $('#capa').classList.add('abre'); setTimeout(() => $('#capa').remove(), 700); }, 250);
}
A.aoMudar = () => {
  if (!aberto) { if (c().t || A.pronto || !['abrindo', 'baixando'].includes(A.status)) abrir(); return; }
  if (I && c().t) { I = null; recalcular(); fecharTela(); ir('trilha'); return; }
  if (I) { if (N?.conta && !I.p) { I.nome ||= (N.conta.nome || '').split(' ')[0].slice(0, 24); inicio(0); } return; }
  recalcular(); if (tela.hidden) desenhar();
};
A.aoLiga = () => { if (!aberto || !tela.hidden || !c().t) return; if (aba === 'liga') pg.innerHTML = vLiga(); if (largo.matches) hojeEl.innerHTML = vHoje(); };
const hot = window.claude?.hot; hot?.snapshot?.(() => ({ aba, I, L: L && [L.id, L.n, tela.scrollTop, L.aqui] }));
const partir = d => { volta = d && typeof d === 'object' ? d : null; A.ligar(); if (c().t) abrir(); setTimeout(abrir, 9000); };
hot?.ready ? hot.ready(partir) : partir(hot?.data);
}
