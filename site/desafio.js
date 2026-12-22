// Desafios montados a partir do próprio texto do capítulo: servem para os 1.189 capítulos
// e a resposta certa é sempre o que está escrito na tradução escolhida.
const sorteio = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const plano = s => s.toLowerCase().normalize('NFD').replace(/[^a-z0-9 ]/g, '').replace(/\s+/g, ' ').trim();
const qtd = s => s.split(' ').length;
const miolo = p => /^([^\p{L}\p{N}]*)([\p{L}\p{N}-]+)([^\p{L}\p{N}]*)$/u.exec(p);

function dCompletar(vs, usados) {
  const banco = new Map(); vs.forEach(v => v.split(' ').forEach(p => { const m = miolo(p); if (m && m[2].length >= 5) banco.set(plano(m[2]), m[2]); }));
  for (const i of sorteio(vs.keys())) {
    const v = vs[i], pal = v.split(' '); if (usados.has(i) || pal.length < 7 || pal.length > 42) continue;
    const noVerso = new Set(pal.map(plano));
    for (const j of sorteio(pal.keys())) {
      const m = miolo(pal[j]); if (!j || !m || m[2].length < 5 || pal.filter(p => plano(p) === plano(m[2])).length > 1) continue;
      const certa = m[2], mai = /^\p{Lu}/u.test(certa), nota = w => (w.slice(-1) === certa.slice(-1) ? 0 : 3) + (w.slice(-2) === certa.slice(-2) ? 0 : 1) + Math.abs(w.length - certa.length) + Math.random() * 2;
      const outras = [...banco].filter(([k, w]) => !noVerso.has(k) && /^\p{Lu}/u.test(w) === mai).map(([, w]) => w).sort((a, b) => nota(a) - nota(b)).slice(0, 3);
      if (outras.length < 3) continue;
      usados.add(i); return { tipo: 'completar', titulo: 'Complete o versículo', antes: pal.slice(0, j).join(' ') + ' ' + m[1], depois: m[3] + ' ' + pal.slice(j + 1).join(' '), alts: sorteio([certa, ...outras]), certa, ref: i + 1 };
    }
  }
}
function dOrdenar(vs, usados) {
  for (const i of sorteio(vs.keys())) {
    if (usados.has(i)) continue;
    const partes = vs[i].match(/[^.;:!?”]+[.;:!?”]*/g) || [], f = sorteio(partes.map(p => p.trim()).filter(p => { const n = qtd(p); return n >= 5 && n <= 9 && !/^[^\p{L}“‘]/u.test(p); }))[0];
    if (!f) continue; const pal = f.split(' ').map(p => p.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '')).filter(Boolean); if (pal.length < 5) continue;
    let mix = sorteio(pal); if (mix.join(' ') === pal.join(' ')) mix = [...pal].reverse();
    usados.add(i); return { tipo: 'ordenar', titulo: 'Monte a frase na ordem', pal, mix, certa: pal.join(' '), ref: i + 1 };
  }
}
function dContinuar(vs, usados) {
  const corta = v => { const p = v.split(' '); if (p.length < 12 || p.length > 40) return; for (let k = Math.floor(p.length * .4); k < p.length - 4; k++) if (/[,;:]$/.test(p[k])) return [p.slice(0, k + 1).join(' '), p.slice(k + 1).join(' ')]; };
  const pares = sorteio([...vs.keys()].map(i => [i, corta(vs[i])]).filter(x => x[1])), alvo = pares.find(([i]) => !usados.has(i)); if (!alvo) return;
  const fins = [], ja = new Set([plano(alvo[1][1])]); for (const [i, [, f]] of pares) if (i !== alvo[0] && !ja.has(plano(f))) { ja.add(plano(f)); fins.push(f); }
  if (fins.length < 2) return; usados.add(alvo[0]);
  return { tipo: 'escolher', titulo: 'Como o versículo continua?', texto: alvo[1][0].replace(/[,;:]$/, '') + '…', alts: sorteio([alvo[1][1], ...fins.slice(0, 2)]), certa: alvo[1][1], ref: alvo[0] + 1 };
}
function dPresente(vs, usados, fora) {
  const bom = v => { const n = qtd(v); return n >= 7 && n <= 28; }, aqui = new Set(vs.map(plano)), i = sorteio(vs.keys()).find(i => !usados.has(i) && bom(vs[i])); if (i == null) return;
  const o = [], ja = new Set(); for (const v of sorteio(fora)) if (o.length < 2 && bom(v) && !aqui.has(plano(v)) && !ja.has(plano(v))) { ja.add(plano(v)); o.push(v); }
  if (o.length < 2) return; usados.add(i);
  return { tipo: 'escolher', titulo: 'Qual destes você acabou de ler?', alts: sorteio([vs[i], ...o]), certa: vs[i], ref: i + 1 };
}
// outraVersao: a pessoa leu em outra tradução, então só entram perguntas pelo sentido, não pela palavra exata
function montarDesafio(vs, fora, outraVersao) {
  vs = vs.filter(Boolean); const usados = new Set(), r = [], ger = outraVersao ? [dPresente, dContinuar, dPresente, dContinuar] : [dCompletar, dOrdenar, sorteio([dContinuar, dPresente])[0]];
  for (const g of [...ger, dPresente, dContinuar, dCompletar, dOrdenar]) if (r.length < 3) { const q = g(vs, usados, fora); if (q) r.push(q); }
  if (r.length < 3) { usados.clear(); for (const g of [dCompletar, dPresente, dOrdenar, dCompletar]) if (r.length < 3) { const q = g(vs, usados, fora); if (q && !r.some(x => x.certa === q.certa)) r.push(q); } }
  return r;
}
