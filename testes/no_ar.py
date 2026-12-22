"""Confere o site publicado de verdade: abre, guarda para uso sem internet e recusa estranhos no banco."""
import re, sys, time, json, urllib.request, urllib.error
from playwright.sync_api import sync_playwright
P = re.search(r"projectId: '([^']+)'", open('site/config.js').read())[1]
K = re.search(r"apiKey: '([^']+)'", open('site/config.js').read())[1]
SITE = f'https://{P}.web.app/'
falhas = 0
def ok(nome, v, extra=''):
    global falhas; falhas += not v; print('ok  ' if v else 'FALHOU', nome, extra if not v else '')

with sync_playwright() as pw:
    b = pw.chromium.launch(); c = b.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True)
    p = c.new_page(); erros = []
    p.on('pageerror', lambda e: erros.append(str(e)))
    p.on('console', lambda m: m.type == 'error' and erros.append(m.text))
    p.goto(SITE, wait_until='networkidle')
    ok('abre a tela inicial', p.get_by_text('Eu sou Cem').first.is_visible())
    pronto = p.evaluate("Promise.race([navigator.serviceWorker.ready.then(() => true), new Promise(f => setTimeout(f, 20000, false))])")
    ok('guarda o app para usar sem internet', pronto)
    ok('nenhum erro ao abrir', not erros, erros)
    with p.expect_popup() as j: p.get_by_role('button', name='entrar com Google').click()
    try: j.value.wait_for_url(re.compile('accounts.google.com'), timeout=20000); v = True
    except Exception: v = False
    ok('janela do Google abre', v, j.value.url[:80]); j.value.close(); p.wait_for_timeout(500)
    # o login usa uma moldura do firebaseapp.com: ela precisa carregar sem ser barrada
    q = c.new_page(); r = q.goto(f'https://{P}.firebaseapp.com/__/auth/iframe')
    ok('moldura do login liberada', r.ok and 'x-frame-options' not in r.headers, r.headers)
    q.goto(SITE + 'privacidade.html'); ok('privacidade abre', 'rivacidade' in q.title())
    c.set_offline(True); p.reload(); p.wait_for_timeout(1500)
    ok('abre sem internet', p.get_by_text('Eu sou Cem').first.is_visible())
    b.close()

base = f'https://firestore.googleapis.com/v1/projects/{P}/databases/(default)/documents'
def pede(url, metodo='GET', corpo=None):
    r = urllib.request.Request(url + f'?key={K}', method=metodo, data=json.dumps(corpo).encode() if corpo else None, headers={'Content-Type': 'application/json'})
    try: return urllib.request.urlopen(r, timeout=30).status
    except urllib.error.HTTPError as e: return e.code
ok('estranho não lê progresso', pede(base + '/usuarios/teste') == 403)
ok('estranho não lista progresso', pede(base + '/usuarios') == 403)
ok('estranho não lê o ranking', pede(base + '/liga') == 403)
ok('estranho não grava', pede(base + '/liga/teste', 'PATCH', {'fields': {'n': {'stringValue': 'x'}}}) == 403)
print('TUDO CERTO' if not falhas else f'{falhas} falha(s)'); sys.exit(falhas > 0)
