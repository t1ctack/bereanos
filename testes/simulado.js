// Imita o Firebase na memória do teste. As contas e os documentos vivem fora da página
// (funções bd*), para dois "aparelhos" enxergarem o mesmo banco.
window.FB = (() => {
  let ouvinte; const erro = code => Object.assign(new Error(code), { code }), rede = async () => { if (await bdFora()) throw erro('unavailable'); };
  const snap = (id, b) => ({ id, exists: () => b != null, data: () => b }), auth = { currentUser: null };
  const entra = u => { auth.currentUser = u; u ? localStorage.setItem('mock:u', JSON.stringify(u)) : localStorage.removeItem('mock:u'); ouvinte(u); };
  return {
    initializeApp: () => ({}), getFirestore: () => ({}), initializeAuth: () => auth, GoogleAuthProvider: class { setCustomParameters() {} },
    onAuthStateChanged(a, f) { ouvinte = f; const u = JSON.parse(localStorage.getItem('mock:u') || 'null'); auth.currentUser = u; setTimeout(() => f(u), 60); },
    async signInWithPopup() { if (window.__fecha) throw erro('auth/popup-closed-by-user'); await rede(); entra(window.__conta); }, async signOut() { entra(null); }, async reauthenticateWithPopup() {}, async deleteUser() { entra(null); },
    doc: (db, c, id) => c + '/' + id, async getDoc(p) { await rede(); return snap(p.split('/')[1], JSON.parse(await bdLer(p))); },
    async setDoc(p, d) { await rede(); await bdGravar(p, JSON.stringify(d)); }, async deleteDoc(p) { await rede(); await bdGravar(p, 'null'); },
    async runTransaction(db, f) { await rede(); let w; await f({ get: async p => snap('', JSON.parse(await bdLer(p))), set: (p, d) => { w = [p, d]; } }); await bdGravar(w[0], JSON.stringify(w[1])); },
    collection: (db, c) => c, where: (f, o, v) => ({ f, o, v }), orderBy: () => ({ ord: 1 }), limit: n => ({ n }), query: (c, ...r) => ({ c, r }),
    async getDocs(q) { await rede(); let l = Object.entries(JSON.parse(await bdLista(q.c))); for (const r of q.r) if (r.o) l = l.filter(([, d]) => r.o === '>' ? d[r.f] > r.v : d[r.f] < r.v); l.sort((a, b) => a[1].k < b[1].k ? 1 : -1); const n = q.r.find(r => r.n)?.n || 1e9; return { docs: l.slice(0, n).map(([i, d]) => snap(i, d)) }; },
    async getCount(q) { return { data: ((n) => () => ({ count: n }))((await this.getDocs(q)).docs.length) }; }
  };
})();
