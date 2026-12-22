<img src="site/icones/icone-192.png" width="96" alt="">

# Bereanos

App gratuito para ler a Bíblia um capítulo por dia, com trilha de leitura, desafios rápidos,
missões, ranking semanal e a ovelha Cem. O nome vem de Atos 17:11.

Criado por **Luis Felipe** ([@luhisfelipe](https://www.instagram.com/luhisfelipe/), [t1ctack](https://github.com/t1ctack)).

![Bereanos](site/icones/compartilhar.png)

## O que tem

- Bíblia inteira em duas traduções livres, que funciona também sem internet depois da primeira leitura
- 6 planos prontos ou plano próprio, com meta diária ou data final
- Versículos marcados em 6 cores, anotações por versículo e marca-página em 10 cores
- Desafio de 3 perguntas montado a partir do texto de cada capítulo
- Dias de caminhada, cajados, XP, níveis, selos e ranking da semana
- Modo claro, escuro e automático; tutorial guiado
- Entrada opcional com Google para guardar o progresso e usar em vários aparelhos
- Instalável no celular e no computador, sem loja

## Como está organizado

| Pasta | O que é |
|---|---|
| `site/` | O app: HTML, CSS e JavaScript puros, sem etapa de compilação |
| `site/nucleo.js` | Regras do jogo e a função que junta o progresso de vários aparelhos |
| `site/nuvem.js` | Conta Google, sincronização e ranking (Firebase) |
| `site/desafio.js` | Gerador das perguntas |
| `firestore.rules` | Quem pode ler e gravar o quê |
| `testes/` | Regras do jogo e fluxos de conta, com o Firebase simulado |

## Rodar e testar

```bash
python3 -m http.server -d site 8000     # abre em http://localhost:8000
node testes/regras.js
pip install playwright && playwright install chromium && python3 testes/publico.py
```

## Publicar

A hospedagem é o Firebase Hosting, no plano gratuito. `site/config.js` guarda a identificação
pública do projeto; ela não é segredo.

```bash
python3 ferramentas/preparar.py
npx firebase-tools@16 deploy --project appbereanos
```

Cada envio para `main` roda os testes e, se tudo passar, publica sozinho. O GitHub entra no Google
sem chave nem senha guardada; `ferramentas/no-ar.sh` foi o que criou essa permissão, uma única vez.

## Direitos

Código e visual © 2026 Luis Felipe, todos os direitos reservados. Textos bíblicos, fontes e
bibliotecas têm licenças próprias, listadas em [LICENSE](LICENSE).
