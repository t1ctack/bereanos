#!/usr/bin/env python3
"""Prepara a pasta site/ para publicar em dist/: troca o endereço e versiona o cache offline.

Uso: python3 ferramentas/preparar.py        (gera dist/)
"""
import hashlib, pathlib, re, shutil

RAIZ = pathlib.Path(__file__).resolve().parent.parent
SITE, DIST = RAIZ / "site", RAIZ / "dist"

def main():
    config = (SITE / "config.js").read_text(encoding="utf-8")
    projeto = re.search(r"projectId: '([^']+)'", config)[1]
    if projeto == "PREENCHER":
        raise SystemExit("Preencha site/config.js com os dados do Firebase antes de publicar.")
    shutil.rmtree(DIST, ignore_errors=True)
    shutil.copytree(SITE, DIST)
    for nome in ("index.html", "robots.txt", "sitemap.xml"):
        p = DIST / nome
        p.write_text(p.read_text(encoding="utf-8").replace("__ENDERECO__", f"https://{projeto}.web.app"), encoding="utf-8")
    def resumo(arquivos):
        h = hashlib.sha256()
        for a in arquivos:
            h.update(a.relative_to(DIST).as_posix().encode() + a.read_bytes())
        return h.hexdigest()[:10]
    todos = sorted(a for a in DIST.rglob("*") if a.is_file() and a.name != "sw.js")
    textos = [a for a in todos if a.parent.name == "biblia"]
    casca = [a for a in todos if a.parent.name != "biblia" and a.name not in ("compartilhar.png", "robots.txt", "sitemap.xml")]
    sw = (DIST / "sw.js").read_text(encoding="utf-8")
    sw = sw.replace("VERSAO = 'dev'", f"VERSAO = '{resumo(casca)}'").replace("__TEXTO__", resumo(textos))
    sw = sw.replace("/*CASCA*/", ", ".join(repr("/" + a.relative_to(DIST).as_posix()) for a in casca))
    (DIST / "sw.js").write_text(sw, encoding="utf-8")
    print(f"dist/ pronta para https://{projeto}.web.app com {len(todos) + 1} arquivos")

if __name__ == "__main__":
    main()
