// Deixa o app abrir sem internet. VERSAO é trocada a cada publicação por ferramentas/preparar.py.
const VERSAO = 'dev', APP = 'app-' + VERSAO, TEXTO = 'texto-' + '__TEXTO__';
const CASCA = [/*CASCA*/];
addEventListener('install', e => e.waitUntil(caches.open(APP).then(c => c.addAll(CASCA.map(u => new Request(u, { cache: 'reload' })))).then(() => skipWaiting())));
addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== APP && k !== TEXTO).map(k => caches.delete(k)))).then(() => clients.claim())));
addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/__/')) return; // login do Google passa direto
  // textos da Bíblia: guarda na primeira leitura e não baixa de novo
  if (u.pathname.startsWith('/biblia/')) return e.respondWith(caches.open(TEXTO).then(async c => await c.match(e.request) || fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; })));
  if (e.request.mode === 'navigate') return e.respondWith(fetch(e.request).catch(async () => await caches.match(u.pathname === '/' ? '/index.html' : e.request) || caches.match('/index.html')));
  e.respondWith(caches.match(e.request, { cacheName: APP }).then(r => r || fetch(e.request)));
});
