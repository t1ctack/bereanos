// Conta Google e dados na nuvem (Firebase), só no site público.
// Regra de ouro: nada é sobrescrito às cegas. Cada envio lê o que está na conta, junta com o
// que está no aparelho (juntar, em nucleo.js) e só então grava. Assim celular e computador convivem.
//   usuarios/{uid} = { j: estado em JSON, em: quando }      privado, só a própria pessoa lê
//   liga/{uid}     = { n, a, k, t, s, d }                   ranking; k = "segunda-feira_XP com zeros"
window.Nuvem = {
  conta: null, convite: null, ios: /iPhone|iPad|iPod/.test(navigator.userAgent) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1,
  embutido: () => /Instagram|FBAN|FBAV|FB_IAB|TikTok|musical_ly|Bytedance|Line\/|LinkedInApp|Snapchat|; wv\)/i.test(navigator.userAgent),
  instalado: () => matchMedia('(display-mode:standalone)').matches || navigator.standalone === true,
  async instalar() { if (!this.convite) return false; const c = this.convite; this.convite = null; c.prompt(); await c.userChoice; return true; },
  google() { const g = new FB.GoogleAuthProvider(); g.setCustomParameters({ prompt: 'select_account' }); return g; },
  entrar() { return FB.signInWithPopup(this.auth, this.google()); },
  async sair() { // só sai depois de garantir que tudo subiu
    if (Armazem.pendente || !Armazem.pronto) await Armazem.despachar();
    if (Armazem.pendente) return false;
    await FB.signOut(this.auth); this.limparAparelho(); return true;
  },
  async excluir() {
    const u = this.auth.currentUser; await FB.reauthenticateWithPopup(u, this.google());
    Armazem.parado = true; clearTimeout(Armazem.tm);
    await FB.deleteDoc(FB.doc(this.db, 'liga', u.uid)); await FB.deleteDoc(FB.doc(this.db, 'usuarios', u.uid)); await FB.deleteUser(u); this.limparAparelho();
  },
  limparAparelho() { Armazem.parado = true; try { localStorage.removeItem('fio:estado'); } catch {} location.replace(location.pathname); }
};
addEventListener('beforeinstallprompt', e => { e.preventDefault(); Nuvem.convite = e; });

Object.assign(Armazem, {
  pendente: false, parado: false, ultSinc: 0, ultLiga: 0,
  gravarLocal() { if (this.parado) return; try { localStorage.setItem('fio:estado', JSON.stringify({ uid: this.dono, st: this.st, p: this.pendente })); } catch {} },
  salvar() { if (this.uid) this.pendente = true; this.gravarLocal(); this.enviar(); },
  async ligar() {
    this.lerLocal(); try { this.pendente = !!JSON.parse(localStorage.getItem('fio:estado'))?.p; } catch {}
    try {
      const app = FB.initializeApp(BEREIA_FIREBASE); Nuvem.db = FB.getFirestore(app);
      Nuvem.auth = FB.initializeAuth(app, { persistence: [FB.indexedDBLocalPersistence, FB.browserLocalPersistence], popupRedirectResolver: FB.browserPopupRedirectResolver });
      FB.onAuthStateChanged(Nuvem.auth, u => u ? this.entrou(u) : this.semConta());
    } catch { this.semConta(); }
    const voltar = () => { if (document.visibilityState === 'visible' && this.uid && Date.now() - this.ultSinc > 60000) this.baixar(); };
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') { if (this.pendente && this.pronto) { clearTimeout(this.tm); this.despachar(); } } else voltar(); });
    addEventListener('online', () => { this.ultSinc = 0; voltar(); }); addEventListener('focus', voltar);
  },
  semConta() { if (this.parado) return; this.uid = null; Nuvem.conta = null; this.pronto = false; this.status = 'visita'; this.aoMudar(); },
  async entrou(u) {
    Nuvem.conta = { nome: u.displayName || '', email: u.email || '' };
    if (this.dono && this.dono !== u.uid) { this.st = vazio(); this.dono = null; this.pendente = false; } // outra conta usou este aparelho
    this.uid = u.uid; this.status = 'baixando'; this.aoMudar(); await this.baixar(); this.verLiga();
  },
  async ler() { const s = await FB.getDoc(FB.doc(Nuvem.db, 'usuarios', this.uid)); return s.exists() ? limpar(JSON.parse(s.data().j)) : null; },
  // quem estava sem conta traz o que leu, mas nome, plano e ajustes guardados na conta prevalecem
  receber(longe) { if (!longe) return; if (!this.dono) { this.st.e = longe.e; if (longe.cfg.t) this.st.cfg.t = Math.min(this.st.cfg.t, 1); } this.st = juntar(this.st, longe); },
  async baixar() {
    if (this.baixando) return; this.baixando = true; const eu = this.uid;
    try {
      const longe = await this.ler(); if (eu !== this.uid || this.parado) return;
      this.receber(longe); this.dono = eu; this.pronto = true; this.status = 'nuvem'; this.ultSinc = Date.now();
      if (this.st.cfg.t && (!longe || canon(longe) !== canon(this.st))) { this.pendente = true; this.enviar(); } else { this.pendente = false; this.publicar(); }
    } catch { this.status = 'offline'; }
    finally { this.baixando = false; }
    this.gravarLocal(); this.aoMudar();
  },
  enviar() { if (!this.pronto || this.parado) return; clearTimeout(this.tm); this.tm = setTimeout(() => this.despachar(), 1500); },
  async despachar() {
    if (this.parado || !this.uid) return; if (!this.pronto) return this.baixar();
    if (this.indo) { this.denovo = true; return this.indo; }
    const ref = FB.doc(Nuvem.db, 'usuarios', this.uid);
    this.indo = (async () => {
      const antes = canon(this.st), era = this.status; let novo;
      try {
        await FB.runTransaction(Nuvem.db, async t => { const s = await t.get(ref); novo = s.exists() ? juntar(this.st, limpar(JSON.parse(s.data().j))) : limpar(structuredClone(this.st)); t.set(ref, { j: JSON.stringify(novo), em: Date.now() }); });
        const mudouAqui = canon(this.st) !== antes; this.st = juntar(this.st, novo); this.pendente = mudouAqui; if (mudouAqui) this.denovo = true; this.status = 'nuvem'; this.ultSinc = Date.now();
        this.gravarLocal(); if (canon(novo) !== antes || era !== 'nuvem') this.aoMudar();
      } catch { this.status = 'offline'; if (era !== 'offline') this.aoMudar(); }
    })();
    await this.indo; this.indo = null; await this.publicar();
    if (this.denovo) { this.denovo = false; this.enviar(); }
  },
  async publicar() { // linha no ranking: só quando mudou, para economizar a cota gratuita
    if (!this.uid || !this.pronto || this.pub || this.parado || !this.st.cfg.t) return; const D = calcular(this.st), c = this.st.cfg, ref = FB.doc(Nuvem.db, 'liga', this.uid);
    const l = c.oculto || !D.semanaXp ? null : { n: (c.nome || 'Leitor').slice(0, 24), a: c.av || 'peixe-0', k: segunda() + '_' + String(Math.min(D.semanaXp, 20000)).padStart(6, '0'), t: D.xp, s: D.fio, d: dia() }, k = canon(l);
    if (k === this.ultL) return; this.pub = true;
    try { l ? await FB.setDoc(ref, l) : await FB.deleteDoc(ref); this.ultL = k; this.ultLiga = 0; if (this.vendoLiga?.()) this.verLiga(); } catch {} this.pub = false;
  },
  async verLiga() {
    if (!this.uid || Date.now() - this.ultLiga < 45000) return; this.ultLiga = Date.now();
    const w = segunda(), col = FB.collection(Nuvem.db, 'liga'), n = v => Number.isFinite(+v) ? Math.max(0, Math.round(+v)) : 0;
    try {
      const q = await FB.getDocs(FB.query(col, FB.where('k', '>', w + '_000000'), FB.where('k', '<', w + '`'), FB.orderBy('k', 'desc'), FB.limit(50)));
      this.liga = q.docs.map(d => { const x = obj(d.data()), [sem, xp] = String(x.k || '').split('_'); return { id: d.id, n: String(x.n ?? 'Alguém').slice(0, 24), a: String(x.a ?? ''), w: sem, x: n(xp), t: n(x.t), s: n(x.s), d: String(x.d ?? '') }; });
      const meu = calcular(this.st).semanaXp; this.pos = 0;
      if (this.liga.length === 50 && meu && !this.liga.some(r => r.id === this.uid)) this.pos = 1 + (await FB.getCount(FB.query(col, FB.where('k', '>', `${w}_${String(meu).padStart(6, '0')}`), FB.where('k', '<', w + '`')))).data().count;
      this.ligaOk = true; this.aoLiga();
    } catch { this.ultLiga = 0; }
  }
});
// funciona sem internet e abre rápido
if ('serviceWorker' in navigator) addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
