"""Testa conta, sincronização, ranking e uso sem internet no site público, com o Firebase simulado.

Uso: pip install playwright && playwright install chromium && python3 testes/publico.py
"""
import functools, http.server, json, pathlib, re, shutil, subprocess, sys, tempfile, threading
from playwright.sync_api import sync_playwright

RAIZ = pathlib.Path(__file__).resolve().parent.parent
tmp = pathlib.Path(tempfile.mkdtemp())
shutil.copytree(RAIZ, tmp / "r", ignore=shutil.ignore_patterns(".git", "dist"))
cfg = tmp / "r/site/config.js"
cfg.write_text(re.sub(r"'(PREENCHER|[^']*)'(?=[,\s])", "'teste'", cfg.read_text(encoding="utf-8")), encoding="utf-8")
subprocess.run([sys.executable, tmp / "r/ferramentas/preparar.py"], check=True)
shutil.copy(RAIZ / "testes/simulado.js", tmp / "r/dist/vendor/firebase.js")

class Quieto(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(("127.0.0.1", 8140), functools.partial(Quieto, directory=tmp / "r/dist"))
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL, BD, FORA, erros = "http://127.0.0.1:8140/", {}, [False], []
ANA, BIA = ({"uid": u, "displayName": n, "email": e} for u, n, e in (("ana1", "Ana Souza", "ana@x.com"), ("bia2", "Beatriz", "bia@x.com")))

def aparelho(b, conta=ANA, w=390, h=844, **k):
    k.setdefault("service_workers", "block")
    c = b.new_context(viewport={"width": w, "height": h}, **k)
    c.expose_function("bdLer", lambda p: json.dumps(BD.get(p)))
    c.expose_function("bdGravar", lambda p, s: BD.__setitem__(p, json.loads(s)))
    c.expose_function("bdLista", lambda n: json.dumps({k.split("/")[1]: v for k, v in BD.items() if k.startswith(n + "/") and v}))
    c.expose_function("bdFora", lambda: FORA[0])
    c.add_init_script(f"window.__conta={json.dumps(conta)}")
    p = c.new_page(); p.set_default_timeout(12000); p.on("pageerror", lambda e: erros.append(str(e))); p.goto(URL)
    return p

def comecar(p, nome="Teste", plano=None):
    p.fill("#nome", nome); p.click("#ini-ok"); p.click("#ini-ok")
    if plano: p.click(f'[data-v="{plano}"]')
    p.click("#ini-ok"); p.click("#ini-ok"); p.wait_for_selector("#tutor"); p.click("#tutor [data-t=pular]")

def ler(p):
    p.click("#aba-trilha"); p.click("#vez"); p.click(".fl [data-a=papel]"); p.wait_for_selector("#conf"); p.click("[data-a=pular]"); p.click("[data-a=pular-sim]")
    while p.query_selector("#festa-ok"): p.click("#festa-ok"); p.wait_for_timeout(150)

lidos = lambda p: p.evaluate("calcular(Armazem.st).nLidos")
estado = lambda p: p.evaluate("Armazem.status")
nuvem = lambda u: json.loads(BD[f"usuarios/{u}"]["j"])
conta_lidos = lambda st: len({k for d in st["log"].values() for k in d if re.fullmatch(r"[1-3]?[a-z]+_\d+", k) and not k.startswith("m_")})
def ok(cond, nome): print("ok  " if cond else "ERRO", nome); erros.append(nome) if not cond else None
def entrar(p): p.click("#aba-eu"); p.click("[data-a=conta]"); p.click(".fl [data-a=entrar]"); p.wait_for_function("Armazem.status==='nuvem'"); p.wait_for_timeout(1900)

with sync_playwright() as pw:
    b = pw.chromium.launch()
    a = aparelho(b); a.wait_for_selector("#nome"); ok(a.is_visible(".ini [data-a=entrar]"), "primeira tela oferece entrar")
    comecar(a, "Ana"); ler(a); ler(a); a.click("#aba-hoje"); ok(a.is_visible(".conta"), "visitante vê o aviso de que está só no aparelho")
    a.click("#aba-liga"); ok("Entre para participar" in a.inner_text("#pg"), "ranking pede conta"); ok(not BD, "visitante não grava nada na nuvem")
    a.reload(); a.wait_for_selector("#abas [aria-current]"); ok(lidos(a) == 2, "visitante recarrega e continua")
    entrar(a); ok(conta_lidos(nuvem("ana1")) == 2 and nuvem("ana1")["cfg"]["nome"] == "Ana", "ao entrar, o progresso de visitante sobe"); ok("liga/ana1" in BD, "entrou no ranking")
    pc = aparelho(b, w=1366, h=768); pc.wait_for_selector("#nome"); pc.click(".ini [data-a=entrar]"); pc.wait_for_selector("#vez"); pc.wait_for_timeout(1200)
    ok(lidos(pc) == 2 and pc.evaluate("Armazem.st.cfg.nome") == "Ana", "computador novo recebe tudo ao entrar"); ok(not pc.query_selector("#tutor"), "tutorial não repete em outro aparelho")
    ler(pc); ler(a); pc.wait_for_timeout(1900); a.wait_for_timeout(600); ok(conta_lidos(nuvem("ana1")) == 3, "dois aparelhos lendo juntos não se apagam")
    # anotações e cores
    abre = lambda p: (p.evaluate("Armazem.ultSinc=0;Armazem.baixar()"), p.wait_for_timeout(500), p.click("#aba-biblia"), p.fill("#busca", "Marcos 1"), p.click("#estante .bt"), p.click(".fl [data-a=ler]"), p.wait_for_selector(".v"))
    nota = lambda p, v: (p.click(f'.v[data-v="{v}"]'), p.click(".lt-acao [data-a=anotar]"), p.wait_for_selector("#nota"))
    abre(a); a.click('.v[data-v="2"]'); a.click('.lt-acao [data-a=marcar][data-v="2"]'); a.click('.lt-acao [data-a=marcar][data-v="1"]'); ok(a.is_visible('.v.m.m1[data-v="2"]'), "troca a cor do versículo no mesmo segundo")
    MAU = '<img src=x onerror="window.furo=1"> Deus é fiel\n"aspas" & linha dois'
    nota(a, 3); a.fill("#nota", MAU); a.click(".fl .x"); ok(a.is_visible('.nt[data-v="mc_1_3"]'), "fechar no X já salva a anotação")
    a.wait_for_timeout(1900); ok(nuvem("ana1")["notas"]["mc_1_3"][1] == MAU, "anotação sobe para a conta"); ok(nuvem("ana1")["marcas"]["mc_1_2"] % 1 > .05, "a cor sobe para a conta")
    abre(pc); ok(pc.is_visible('.nt[data-v="mc_1_3"]') and pc.is_visible('.v.m.m1[data-v="2"]'), "anotação e cor aparecem no computador")
    pc.click('.nt[data-v="mc_1_3"]'); ok(pc.input_value("#nota") == MAU, "abre a anotação inteira"); pc.fill("#nota", "mudei no computador"); pc.click(".fl .bt.fita"); pc.wait_for_timeout(1900)
    a.evaluate("Armazem.ultSinc=0;Armazem.baixar()"); a.wait_for_timeout(700); a.click('.nt[data-v="mc_1_3"]'); ok(a.input_value("#nota") == "mudei no computador", "edição do computador chega no celular"); a.go_back(); a.wait_for_timeout(200)
    a.click('.nt[data-v="mc_1_3"]'); a.evaluate("Armazem.st.notas.mc_1_3=[Armazem.st.notas.mc_1_3[0]+9,'edição de fora']"); a.click(".fl .x"); ok(a.evaluate("Armazem.st.notas.mc_1_3[1]") == "edição de fora", "nota aberta e parada não apaga edição de outro aparelho"); a.evaluate("Armazem.salvar()")
    nota(a, 5); a.type("#nota", "rascunho"); a.wait_for_timeout(900); a.reload(); a.wait_for_selector("#abas [aria-current]"); a.click("#aba-eu"); ok("rascunho" in a.inner_text("#pg"), "app fechado no meio: o que foi digitado fica")
    a.click('.nota[data-v="mc_1_3"]'); a.wait_for_selector("#nota"); a.click(".fl [data-a=ver-verso]"); a.wait_for_selector('.v.s[data-v="3"]'); ok(True, "do perfil, abre o capítulo no versículo"); a.click("[data-a=sair]")
    a.click('.nota[data-v="mc_1_3"]'); a.click("[data-a=apagar-nota]"); a.wait_for_timeout(1900); pc.evaluate("Armazem.ultSinc=0;Armazem.baixar()"); pc.wait_for_timeout(700); ok(pc.evaluate("calcular(Armazem.st).notas.map(x=>x[0]).join()") == "mc_1_5", "apagar vale em todos os aparelhos")
    a.click("[data-a=aparencia]"); a.click('[data-a=fita][data-v="azul"]'); a.click(".fl .bt.fita"); a.reload(); ok(a.evaluate("document.documentElement.dataset.fita") == "azul", "cor do marca-página fica guardada")
    ok(not a.evaluate("window.furo") and not pc.evaluate("window.furo"), "texto da anotação nunca vira código"); pc.click("[data-a=sair]"); a.wait_for_selector("#abas [aria-current]"); a.wait_for_timeout(1900)
    a.evaluate("localStorage.clear()"); a.goto(URL); a.wait_for_selector("#nome"); a.click(".ini [data-a=entrar]"); a.wait_for_selector("#vez"); a.wait_for_timeout(1000); ok(lidos(a) == 3, "desinstalou, entrou de novo: progresso de volta")
    FORA[0] = True; ler(a); a.wait_for_timeout(1900); ok(estado(a) == "offline" and lidos(a) == 4, "sem internet continua lendo")
    a.reload(); a.wait_for_selector("#abas [aria-current]"); a.wait_for_timeout(500); ok(lidos(a) == 4, "sem internet, fecha e abre sem perder")
    a.click("#aba-eu"); a.click("[data-a=conta]"); a.click("[data-a=sair-conta]"); a.wait_for_timeout(400); ok("Sem internet" in a.inner_text(".fl") and lidos(a) == 4, "não deixa sair com leitura não enviada"); a.click(".fl .bt.fita")
    FORA[0] = False; a.evaluate("dispatchEvent(new Event('online'))"); a.wait_for_timeout(2300); ok(conta_lidos(nuvem("ana1")) == 4 and estado(a) == "nuvem", "internet voltou: envia sozinho")
    a.click("#aba-eu"); a.click("[data-a=conta]"); a.click("[data-a=sair-conta]"); a.wait_for_selector("#nome"); ok(a.evaluate("!JSON.parse(localStorage.getItem('fio:estado')||'{}').st?.cfg?.t"), "ao sair, o aparelho fica limpo")
    a.evaluate(f"window.__conta={json.dumps(BIA)}"); comecar(a, "Visita", "nt"); ler(a); entrar(a); ok(conta_lidos(nuvem("bia2")) == 1 and conta_lidos(nuvem("ana1")) == 4, "outra conta no mesmo aparelho não mistura")
    a.click("#aba-liga"); a.wait_for_timeout(700); t = a.inner_text("#pg"); ok("Ana" in t and "Visita (você)" in t, "ranking mostra as duas pessoas")
    g = aparelho(b); g.wait_for_selector("#nome"); comecar(g, "Outro", "sabedoria"); ler(g); entrar(g); st = nuvem("ana1"); ok(conta_lidos(st) == 5 and st["cfg"]["nome"] == "Ana" and st["cfg"]["pid"] == "comeco", "visitante entra em conta antiga: soma leituras, mantém nome e plano da conta")
    g.click("#aba-eu"); g.click("[data-a=oculto]"); g.wait_for_timeout(2000); ok(BD.get("liga/ana1") is None, "esconder do ranking remove a linha")
    g.click("[data-a=apagar]"); g.click("[data-a=apagar-sim]"); g.wait_for_timeout(2000); ok(conta_lidos(nuvem("ana1")) == 0, "apagar progresso limpa a conta")
    pc.evaluate("Armazem.ultSinc=0;Armazem.baixar()"); pc.wait_for_timeout(2300); ok(lidos(pc) == 0 and conta_lidos(nuvem("ana1")) == 0, "aparelho antigo não ressuscita o que foi apagado")
    g.click("#aba-eu"); g.click("[data-a=conta]"); g.click("[data-a=excluir-conta]"); g.click("[data-a=excluir-sim]"); g.wait_for_selector("#nome"); ok(BD.get("usuarios/ana1") is None and BD.get("liga/ana1") is None, "excluir conta apaga tudo")
    z = aparelho(b); z.wait_for_selector("#nome"); z.evaluate("window.__fecha=1"); z.click(".ini [data-a=entrar]"); z.wait_for_timeout(300); ok(z.is_visible("#nome"), "fechou a janela do Google: nada quebra")
    comecar(z); z.click("#aba-eu"); z.go_back(); z.wait_for_timeout(400); ok(z.is_visible("#vez"), "voltar do celular vai para a trilha"); z.click("#vez"); z.go_back(); z.wait_for_timeout(300); ok(not z.query_selector(".fl"), "voltar fecha a folha")
    z.click("#vez"); z.click(".fl .bt.fita"); z.wait_for_selector(".v"); z.go_back(); z.wait_for_timeout(500); ok(z.is_visible("#vez") and not z.query_selector(".v"), "voltar fecha a leitura")
    i = aparelho(b, user_agent="Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile Instagram 350.0"); i.wait_for_selector("#nome"); i.click(".ini [data-a=entrar]"); ok("Abra no navegador" in i.inner_text(".fl"), "dentro do Instagram explica como abrir no navegador")
    for n in range(60): BD[f"liga/x{n}"] = {"n": f"Leitor {n}", "a": "peixe-0", "k": a.evaluate("segunda()") + "_" + str(500 + n).zfill(6), "t": 900, "s": 3, "d": a.evaluate("dia()")}
    a.evaluate("Armazem.ultLiga=0"); a.click("#aba-trilha"); a.click("#aba-liga"); a.wait_for_timeout(900); ok(a.inner_text(".linha.eu .pos") == "61", "fora dos 50 primeiros mostra a posição real")
    s = aparelho(b, service_workers="allow"); s.wait_for_selector("#nome"); s.evaluate("navigator.serviceWorker.ready.then(()=>1)"); s.wait_for_timeout(1500); s.reload(); s.wait_for_selector("#nome"); comecar(s); s.click("#vez"); s.click(".fl .bt.fita"); s.wait_for_selector(".v"); s.click("[data-a=sair]"); s.wait_for_timeout(400)
    s.context.set_offline(True); s.reload(); s.wait_for_selector("#vez"); s.click("#vez"); s.click(".fl .bt.fita"); s.wait_for_selector(".v"); ok(True, "instalado: abre e lê sem internet")
    s.context.set_offline(False); pr = s.context.new_page(); pr.goto(URL + "privacidade.html"); ok("LGPD" in pr.inner_text("main"), "política de privacidade abre")
    b.close()
print("\nTUDO CERTO" if not erros else f"\nFALHAS: {erros}"); sys.exit(bool(erros))
