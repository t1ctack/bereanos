"""Regras do banco com pessoas simuladas, no emulador do Firebase:
npx firebase-tools@16 emulators:exec --only firestore --project demo-bereanos "python3 testes/banco.py" """
import base64, json, os, re, sys, urllib.request, urllib.error
H = os.environ.get('FIRESTORE_EMULATOR_HOST', '127.0.0.1:8080')
B = f'http://{H}/v1/projects/demo-bereanos/databases/(default)/documents'
b64 = lambda o: base64.urlsafe_b64encode(json.dumps(o).encode()).rstrip(b'=').decode()
def ficha(uid): return b64({'alg': 'none', 'typ': 'JWT'}) + '.' + b64({'sub': uid, 'user_id': uid, 'aud': 'demo-bereanos', 'iss': 'https://securetoken.google.com/demo-bereanos', 'iat': 1, 'exp': 4102444800}) + '.'
def val(v): return {'integerValue': str(v)} if type(v) is int else {'doubleValue': v} if type(v) is float else {'stringValue': v}
def pede(quem, cam, metodo='GET', dados=None, corpo=None):
    d = {'fields': {k: val(v) for k, v in dados.items()}} if dados is not None else corpo
    r = urllib.request.Request(B + cam, method=metodo, data=json.dumps(d).encode() if d else None, headers={'Content-Type': 'application/json', **({'Authorization': 'Bearer ' + ficha(quem)} if quem else {})})
    try: return urllib.request.urlopen(r).status
    except urllib.error.HTTPError as e: return e.code
falhas = 0
def confere(nome, veio, quer):
    global falhas; certo = veio == quer; falhas += not certo; print('ok  ' if certo else 'FALHOU', nome, '' if certo else f'(veio {veio}, esperado {quer})')
eu = {'j': '{"v":1}', 'em': 1797954715750}
linha = {'n': 'Ana', 'a': 'peixe-0', 'k': '2026-12-21_000120', 't': 120, 's': 3, 'd': '2026-12-22'}
confere('salvo o meu progresso', pede('ana', '/usuarios/ana', 'PATCH', eu), 200)
confere('leio o meu progresso', pede('ana', '/usuarios/ana'), 200)
confere('conta nova lê vazio sem erro', pede('nova', '/usuarios/nova'), 404)
confere('outro não lê o meu', pede('beto', '/usuarios/ana'), 403)
confere('outro não grava no meu', pede('beto', '/usuarios/ana', 'PATCH', eu), 403)
confere('outro não apaga o meu', pede('beto', '/usuarios/ana', 'DELETE'), 403)
confere('ninguém lista os progressos', pede('beto', '/usuarios'), 403)
confere('progresso gigante recusado', pede('ana', '/usuarios/ana', 'PATCH', {**eu, 'j': 'x' * 900001}), 403)
confere('campo estranho recusado', pede('ana', '/usuarios/ana', 'PATCH', {**eu, 'z': 1}), 403)
confere('entro no ranking', pede('ana', '/liga/ana', 'PATCH', linha), 200)
simbolos = re.findall(r"([a-z]+): ic\(", open('site/arte.js').read().split('const SIMB')[1].split('const avatar')[0])
assert len(simbolos) > 4
for s in simbolos: confere(f'símbolo {s} aceito', pede('ana', '/liga/ana', 'PATCH', {**linha, 'a': s + '-7'}), 200)
confere('XP máximo da semana aceito', pede('ana', '/liga/ana', 'PATCH', {**linha, 'k': '2026-12-21_020000'}), 200)
confere('XP absurdo recusado', pede('ana', '/liga/ana', 'PATCH', {**linha, 'k': '2026-12-21_020001'}), 403)
confere('nome longo recusado', pede('ana', '/liga/ana', 'PATCH', {**linha, 'n': 'a' * 25}), 403)
confere('linha incompleta recusada', pede('ana', '/liga/ana', 'PATCH', {'n': 'Ana'}), 403)
confere('outro não mexe na minha linha', pede('beto', '/liga/ana', 'PATCH', linha), 403)
q = {'structuredQuery': {'from': [{'collectionId': 'liga'}], 'orderBy': [{'field': {'fieldPath': 'k'}, 'direction': 'DESCENDING'}], 'limit': 50}}
confere('quem tem conta vê o ranking', pede('beto', ':runQuery', 'POST', corpo=q), 200)
confere('sem conta não vê o ranking', pede(None, ':runQuery', 'POST', corpo=q), 403)
confere('saio do ranking', pede('ana', '/liga/ana', 'DELETE'), 200)
confere('apago o meu progresso', pede('ana', '/usuarios/ana', 'DELETE'), 200)
print('TUDO CERTO' if not falhas else f'{falhas} falha(s)'); sys.exit(falhas > 0)
