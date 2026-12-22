// Estado, regras do jogo e sincronização.
// O estado é feito só de coisas que se somam (registro por dia, marcações), então dá para
// juntar celular e computador sem perder leitura: juntar(a, b) sempre dá o mesmo resultado.
//   log[dia][chave] = [xp, instante]   chaves: "jo_3" capítulo, "d_jo_3" desafio, "m_meta" missão
//   marcas["jo_3_16"] = instante, com a cor na casa decimal (…,3 = cor 3); negativo = desmarcado
//   notas["jo_3_16"] = [instante, texto]   texto vazio = apagada      cfg = último a mexer vence
const POR_ID = Object.fromEntries(LIVROS.map(l => [l.id, l]));
const TOTAL_CAPS = LIVROS.reduce((s, l) => s + l.n, 0);
const agora = () => Math.floor(Date.now() / 1000);
const dia = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const deDia = s => { const [a, m, d] = s.split('-').map(Number); return new Date(a, m - 1, d, 12); };
const soma = (s, n) => { const d = deDia(s); d.setDate(d.getDate() + n); return dia(d); };
const segunda = (s = dia()) => soma(s, -((deDia(s).getDay() + 6) % 7));

const SECOES = [['Pentateuco', 0, 5], ['Livros históricos', 5, 17], ['Poesia e sabedoria', 17, 22], ['Profetas maiores', 22, 27], ['Profetas menores', 27, 39], ['Evangelhos', 39, 43], ['Igreja primitiva', 43, 44], ['Cartas de Paulo', 44, 57], ['Outras cartas', 57, 65], ['Profecia', 65, 66]];
const ids = (a, b) => LIVROS.slice(a, b).map(l => l.id);
const PLANOS = {
  comeco: { nome: 'Primeiros passos', desc: 'Curto e direto, para quem está começando.', livros: ['mc', 'fp', 'tg', '1jo'] },
  evangelhos: { nome: 'Os quatro evangelhos', desc: 'A vida de Jesus contada por quatro vozes.', livros: ids(39, 43) },
  sabedoria: { nome: 'Salmos e Provérbios', desc: 'Oração, poesia e conselho para o dia.', livros: ['sl', 'pv'] },
  nt: { nome: 'Novo Testamento', desc: 'De Mateus a Apocalipse.', livros: ids(39, 66) },
  historia: { nome: 'A grande história', desc: 'Os livros que contam a narrativa, da criação à igreja.', livros: ['gn', 'ex', 'nm', 'js', 'jz', 'rt', '1sm', '2sm', '1rs', '2rs', 'dn', 'ed', 'et', 'ne', 'lc', 'at'] },
  biblia: { nome: 'A Bíblia inteira', desc: 'De Gênesis a Apocalipse, os 66 livros.', livros: ids(0, 66) }
};
const caps = livros => livros.reduce((s, id) => s + (POR_ID[id]?.n || 0), 0);
const NIVEIS = [[0, 'Grão de mostarda'], [150, 'Broto'], [500, 'Videira'], [1200, 'Figueira'], [2500, 'Oliveira'], [5000, 'Palmeira'], [10000, 'Cedro do Líbano']];
const nivel = xp => { let i = 0; while (NIVEIS[i + 1] && xp >= NIVEIS[i + 1][0]) i++; const de = NIVEIS[i][0], ate = NIVEIS[i + 1]?.[0]; return { i, nome: NIVEIS[i][1], prox: NIVEIS[i + 1]?.[1], falta: ate ? ate - xp : 0, pct: ate ? (xp - de) / (ate - de) * 100 : 100 }; };

const vazio = () => ({ v: 1, e: 0, cfg: { t: 0 }, log: {}, marcas: {}, notas: {} });
const obj = x => x && typeof x === 'object' && !Array.isArray(x) ? x : {};
function limpar(s) { s = obj(s); return { v: 1, e: +s.e || 0, cfg: { t: 0, ...obj(s.cfg) }, log: obj(s.log), marcas: obj(s.marcas), notas: Object.fromEntries(Object.entries(obj(s.notas)).map(([k, x]) => [k, nota(x)]).filter(x => x[1][0] > 0)) }; }
const nota = x => Array.isArray(x) ? [+x[0] || 0, String(x[1] ?? '')] : [0, ''];
function juntar(a, b) {
  a = limpar(a); b = limpar(b);
  if (a.e !== b.e) return structuredClone(a.e > b.e ? a : b);
  const r = { v: 1, e: a.e, cfg: { ...(b.cfg.t > a.cfg.t ? b.cfg : a.cfg) }, log: {}, marcas: { ...a.marcas }, notas: { ...a.notas } };
  for (const d of new Set([...Object.keys(a.log), ...Object.keys(b.log)])) {
    const x = obj(a.log[d]), y = obj(b.log[d]), o = r.log[d] = {};
    for (const k of new Set([...Object.keys(x), ...Object.keys(y)])) { const p = x[k] || [0, 0], q = y[k] || [0, 0]; o[k] = [Math.max(+p[0] || 0, +q[0] || 0), Math.max(+p[1] || 0, +q[1] || 0)]; }
  }
  for (const [k, t] of Object.entries(b.marcas)) if (Math.abs(t) > Math.abs(r.marcas[k] || 0)) r.marcas[k] = t;
  for (const [k, x] of Object.entries(b.notas)) { const p = nota(r.notas[k]), q = nota(x); if (q[0] > p[0] || q[0] === p[0] && q[1] > p[1]) r.notas[k] = q; }
  return r;
}
const canon = x => Array.isArray(x) ? '[' + x.map(canon).join() + ']' : x && typeof x === 'object' ? '{' + Object.keys(x).sort().map(k => JSON.stringify(k) + ':' + canon(x[k])).join() + '}' : JSON.stringify(x) ?? 'null';

const CAP = /^([1-3]?[a-z]+)_(\d+)$/;
function calcular(st, hoje = dia()) {
  const D = { hoje, xp: 0, lidos: {}, dias: {}, semanaXp: 0, perfeitos: 0, perfHoje: 0, livrosProntos: [], maiorDia: 0 };
  const seg = segunda(hoje);
  for (const [d, itens] of Object.entries(st.log)) {
    const o = D.dias[d] = { c: 0, xp: 0, salmo: 0, evan: 0 };
    for (const [k, [x, t]] of Object.entries(itens)) {
      D.xp += x; o.xp += x; if (d >= seg) D.semanaXp += x;
      const m = CAP.exec(k);
      if (m && POR_ID[m[1]]) { o.c++; D.lidos[k] = Math.max(D.lidos[k] || 0, t); if (m[1] === 'sl') o.salmo++; if (POR_ID[m[1]].i > 38 && POR_ID[m[1]].i < 43) o.evan++; }
      else if (k.startsWith('d_') && x >= 10) { D.perfeitos++; if (d === hoje) D.perfHoje++; }
    }
    D.maiorDia = Math.max(D.maiorDia, o.c);
  }
  // caminhada (D.fio = dias seguidos): cada 7 dias rendem um cajado (D.nos, máx. 2), que cobre um dia sem leitura
  const lidosEm = Object.keys(D.dias).filter(d => D.dias[d].c && d <= hoje).sort();
  let fio = 0, nos = 0, rec = 0; D.nosUsados = {};
  if (lidosEm.length) for (let d = lidosEm[0]; d <= hoje; d = soma(d, 1)) {
    if (D.dias[d]?.c) { fio++; if (fio % 7 === 0 && nos < 2) nos++; } else if (d < hoje) { if (fio && nos) { nos--; D.nosUsados[d] = 1; } else fio = 0; }
    rec = Math.max(rec, fio);
  }
  Object.assign(D, { fio, nos, recorde: rec, leuHoje: !!D.dias[hoje]?.c, capsHoje: D.dias[hoje]?.c || 0, diasLidos: lidosEm.length });
  D.nLidos = Object.keys(D.lidos).length;
  D.porLivro = {}; for (const l of LIVROS) { let n = 0; for (let c = 1; c <= l.n; c++) if (D.lidos[l.id + '_' + c]) n++; D.porLivro[l.id] = n; if (n === l.n) D.livrosProntos.push(l.id); }
  D.marcas = Object.entries(st.marcas).filter(([, t]) => t > 0).sort((a, b) => b[1] - a[1]).map(([k]) => k);
  D.notas = Object.entries(st.notas).map(([k, x]) => [k, ...nota(x)]).filter(x => x[2]).sort((a, b) => b[1] - a[1]);
  D.marcouHoje = Object.values(st.marcas).some(t => t > 0 && dia(new Date(t * 1000)) === hoje);
  // plano
  const c = st.cfg, livros = (Array.isArray(c.livros) ? c.livros : []).filter(id => POR_ID[id]), desde = +c.desde || 0;
  const feito = (id, n) => (D.lidos[id + '_' + n] || 0) > desde || (!desde && !!D.lidos[id + '_' + n]);
  const P = D.plano = { nome: c.plano || '', livros, total: caps(livros), feitos: 0, prox: null, un: [] };
  for (const id of livros) { let f = 0; for (let n = 1; n <= POR_ID[id].n; n++) feito(id, n) ? f++ : P.prox ||= [id, n]; P.feitos += f; P.un.push({ id, f }); }
  P.feito = feito; P.pct = P.total ? P.feitos / P.total * 100 : 0; D.meta = Math.min(20, Math.max(1, +c.meta || 1));
  P.fim = soma(hoje, Math.max(0, Math.ceil((P.total - P.feitos - Math.max(0, D.meta - D.capsHoje)) / D.meta)));
  return D;
}

// Missões: a meta do dia mais duas sorteadas pela data
const MISSOES = { meta: ['Cumpra a meta de hoje', 10, 'meta', D => [D.capsHoje, D.meta]], perfeito: ['Acerte tudo em um desafio', 10, 'perfeito', D => [D.perfHoje, 1]], marcar: ['Marque um versículo', 5, 'marca', D => [+D.marcouHoje, 1]], salmo: ['Leia um salmo', 10, 'harpa', D => [D.dias[D.hoje]?.salmo || 0, 1]], extra: ['Leia um capítulo além da meta', 15, 'mais', D => [D.capsHoje, D.meta + 1]], evangelho: ['Leia um capítulo dos evangelhos', 10, 'livro', D => [D.dias[D.hoje]?.evan || 0, 1]] };
function missoes(D) {
  const n = Math.round(deDia(D.hoje) / 864e5), p = ['perfeito', 'marcar', 'salmo', 'extra', 'evangelho'];
  return ['meta', p[n % 5], p[(n + 1 + (n % 4)) % 5]].map(id => { const [nome, xp, icone, f] = MISSOES[id], [a, b] = f(D); return { id, nome, xp, icone, a: Math.min(a, b), b, ok: a >= b }; });
}
const SELOS = [['Primeira página', 'Leia 1 capítulo', 'livro', D => D.nLidos >= 1], ['Pé na estrada', '7 dias seguidos', 'chama', D => D.recorde >= 7], ['Firme no caminho', '30 dias seguidos', 'chama', D => D.recorde >= 30], ['Um ano no caminho', '365 dias seguidos', 'chama', D => D.recorde >= 365], ['Livro completo', 'Termine 1 livro', 'biblia', D => D.livrosProntos.length >= 1], ['Boa notícia', 'Leia os 4 evangelhos', 'biblia', D => ['mt', 'mc', 'lc', 'jo'].every(i => D.livrosProntos.includes(i))], ['Memória boa', '10 desafios perfeitos', 'perfeito', D => D.perfeitos >= 10], ['Maratona', '10 capítulos em um dia', 'mais', D => D.maiorDia >= 10], ['Salmista', 'Leia 50 salmos', 'harpa', D => D.porLivro.sl >= 50], ['Caderno cheio', 'Marque 20 versículos', 'marca', D => D.marcas.length >= 20], ['Cem capítulos', 'Leia 100 capítulos', 'trilha', D => D.nLidos >= 100], ['De capa a capa', 'Leia a Bíblia inteira', 'liga', D => D.nLidos >= TOTAL_CAPS]];
const xpCap = (id, n, reler) => reler ? 5 : 10 + Math.min(20, Math.round(POR_ID[id].pal[n - 1] / 100));
const minutos = (id, n) => Math.max(1, Math.round(POR_ID[id].pal[n - 1] / 190));

// Armazém: a única parte que sabe onde os dados moram. Aqui fica a versão que roda dentro
// do Claude; no site público, nuvem.js troca estes métodos pelos do Firebase.
const Armazem = {
  st: vazio(), uid: null, status: 'abrindo', pronto: false, liga: [], ligaOk: false, aoMudar() {}, aoLiga() {}, dono: null, pos: 0,
  // ajustes valem na hora quando a conta já respondeu ou quando não há conta
  firme() { return this.pronto || this.status === 'local' || this.status === 'visita'; },
  lerLocal() { try { const j = JSON.parse(localStorage.getItem('fio:estado')); if (j) { this.dono = j.uid || null; this.st = limpar(j.st); } } catch {} },
  gravarLocal() { try { localStorage.setItem('fio:estado', JSON.stringify({ uid: this.uid || this.dono, st: this.st })); } catch {} },
  async ligar() {
    this.lerLocal();
    try {
      if (!window.claude?.use) throw 0;
      const [db, user] = await Promise.all([claude.use('db'), claude.use('user')]);
      const uid = await user?.id();
      if (!db || !uid) throw 0;
      if (this.dono && this.dono !== uid) this.st = vazio(); // outra conta usou este navegador
      this.uid = uid; this.db = db; this.doc = db.doc(`data/users/${uid}/estado`);
      this.doc.onSnapshot(s => this.chegou(s), () => { this.status = 'local'; this.aoMudar(); });
      db.collection('liga').limit(1000).onSnapshot(q => {
        this.liga = q.docs.map(d => { const x = obj(d.data()), n = v => Number.isFinite(+v) ? Math.max(0, Math.round(+v)) : 0; return { id: d.id, n: String(x.n ?? 'Alguém').slice(0, 24), a: String(x.a ?? ''), w: String(x.w ?? ''), x: n(x.x), t: n(x.t), s: n(x.s), d: String(x.d ?? '') }; });
        if (!q.metadata.fromCache) this.ligaOk = true; this.aoLiga();
      }, () => {});
    } catch { this.status = 'local'; this.aoMudar(); }
  },
  chegou(s) {
    const longe = s.exists ? limpar(structuredClone(s.data())) : null, antes = canon(this.st);
    if (longe) this.st = juntar(this.st, longe);
    if (!s.metadata.fromCache) { this.pronto = true; if (this.status !== 'local') this.status = 'nuvem'; if (!longe ? this.st.cfg.t : canon(longe) !== canon(this.st)) this.enviar(); else if (this.st.cfg.t) this.publicar(); }
    this.gravarLocal();
    if (canon(this.st) !== antes || !this.visto) { this.visto = true; this.aoMudar(); }
  },
  salvar() { this.gravarLocal(); this.enviar(); },
  enviar() { if (!this.pronto) return; clearTimeout(this.tm); this.tm = setTimeout(() => this.despachar(), 500); },
  async despachar() {
    if (this.indo) { this.denovo = true; return; } this.indo = true;
    try { await this.doc.set(structuredClone(this.st)); this.status = 'nuvem'; }
    catch (e) { const era = this.status; this.status = 'local'; if (e?.code === 'unavailable' && !this.tentou) { this.tentou = true; setTimeout(() => { this.tentou = false; this.enviar(); }, 3000 + Math.random() * 3000); } if (era !== 'local') this.aoMudar(); }
    this.indo = false; await this.publicar();
    if (this.denovo) { this.denovo = false; this.enviar(); }
  },
  async publicar() { // linha no ranking: só quando algo mudou
    if (!this.uid || !this.pronto || this.pub || !this.st.cfg.t) return; const D = calcular(this.st), c = this.st.cfg, ref = this.db.doc('liga/' + this.uid);
    const l = c.oculto ? null : { n: c.nome || 'Leitor', a: c.av || 'peixe-0', w: segunda(), x: D.semanaXp, t: D.xp, s: D.fio, d: dia() }, k = canon(l);
    if (k === this.ultL) return; this.pub = true;
    try { l ? await ref.set(l) : await ref.delete(); this.ultL = k; } catch {} this.pub = false;
  }
};
