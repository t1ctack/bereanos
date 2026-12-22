// Regras do jogo e gerador de desafios, conferidos nos 1.189 capítulos das duas traduções.
const RAIZ = require('path').join(__dirname, '..', 'site');
const fs=require('fs'),vm=require('vm');const c=vm.createContext({console,structuredClone,window:{},localStorage:{getItem(){},setItem(){}}});
vm.runInContext(['dados','nucleo','desafio'].map(f=>fs.readFileSync(RAIZ+'/'+f+'.js','utf8')).join('\n')+`
;globalThis.X={LIVROS,juntar,calcular,vazio,canon,soma,dia,montarDesafio,missoes,plano,PLANOS,caps,segunda,deDia}`,c);const X=c.X,T=(v,l)=>JSON.parse(fs.readFileSync(`${RAIZ}/biblia/${v}-${l.arq}.json`)).filter(x=>x.l===l.id).map(x=>x.v),A=require('assert');
for(const [k,p] of Object.entries(X.PLANOS))console.log(k,X.caps(p.livros));
for(const v of ['nbv','blivre']){let n=0,cur=0,bad=0,tip={};for(const l of X.LIVROS){const b=T(v,l);A.equal(b.length,l.n);
 b.forEach((vs,i)=>{let fora=b.filter((_,j)=>j!==i).flat();if(b.length<2)fora=T(v,X.LIVROS[l.i?l.i-1:1]).flat();const q=X.montarDesafio(vs,fora);n++;if(q.length<3){cur++;console.log(v,l.id,i+1,q.length)}
 for(const x of q){tip[x.titulo]=(tip[x.titulo]||0)+1;if(x.alts){if(!x.alts.includes(x.certa)||new Set(x.alts.map(X.plano)).size!==x.alts.length){bad++;console.log('DUP',l.id,i+1,x)}}}})}console.log(v,n,'curtos',cur,'ruins',bad,tip)}
// sequência
const mk=ds=>{const s=X.vazio();s.cfg={t:1,livros:['jo'],meta:1};ds.forEach((d,i)=>s.log[d]={['jo_'+(i%21+1)]:[12,1000+i]});return s};const h='2026-12-21',D=n=>X.soma(h,-n),r=a=>Array.from({length:a},(_,i)=>i);
let k=X.calcular(mk(r(5).map(D)),h);A.equal(k.fio,5);A.equal(k.nos,0);
k=X.calcular(mk(r(9).map(i=>D(i+1))),h);A.equal(k.fio,9);A.equal(k.nos,1);A.equal(k.leuHoje,false);
k=X.calcular(mk([D(0),...r(8).map(i=>D(i+2))]),h);A.equal(k.fio,9);A.equal(k.nos,0);A.ok(k.nosUsados[D(1)]);
k=X.calcular(mk([D(0),D(2),D(3)]),h);A.equal(k.fio,1);A.equal(k.recorde,2);
A.equal(X.segunda('2026-12-21'),'2026-12-21');A.equal(X.segunda('2026-12-20'),'2026-12-14');
// juntar
const a=mk([D(0),D(1)]),b=mk([D(1),D(4)]);b.cfg={t:9,meta:3};b.marcas={jo_3_16:-50};a.marcas={jo_3_16:20};const ab=X.juntar(a,b),ba=X.juntar(b,a);A.equal(X.canon(ab),X.canon(ba));A.equal(X.canon(X.juntar(ab,a)),X.canon(ab));A.equal(ab.cfg.meta,3);A.equal(ab.marcas.jo_3_16,-50);A.equal(Object.keys(ab.log).length,3);
// anotações e cores: vence a mais nova, a ordem não importa, apagar não ressuscita, aparelho antigo não atrapalha
{const u=mk([]),w=mk([]),i=(p,q)=>{const x=X.juntar(p,q);A.equal(X.canon(x),X.canon(X.juntar(q,p)));A.equal(X.canon(X.juntar(x,p)),X.canon(x));return x};
u.notas={jo_3_16:[10,'velha'],sl_23_1:[5,'só aqui']};w.notas={jo_3_16:[20,'nova'],mc_1_1:[7,'só lá']};let x=i(u,w);A.equal(x.notas.jo_3_16[1],'nova');A.equal(Object.keys(x.notas).length,3);
w.notas.jo_3_16=[30,''];x=i(x,w);A.equal(x.notas.jo_3_16[1],'');A.equal(X.calcular(x).notas.length,2);
w.notas={jo_3_16:[10,'empate']};A.equal(i(u,w).notas.jo_3_16[1],'velha');delete w.notas;A.equal(Object.keys(i(u,w).notas).length,2);
w.notas={jo_3_16:'lixo',a:null,b:[99]};i(u,w);
u.marcas={jo_3_16:20.3};w.marcas={jo_3_16:19.5};A.equal(i(u,w).marcas.jo_3_16,20.3);w.marcas={jo_3_16:-21};A.equal(X.calcular(i(u,w)).marcas.length,0);}
const z=X.vazio();z.e=1;A.equal(Object.keys(X.juntar(a,z).log).length,0);
for(let i=0;i<40;i++){const m=X.missoes({...k,hoje:D(-i),dias:{}});A.equal(new Set(m.map(x=>x.id)).size,3)}
{/*outraVersao*/let k=0,tp={};for(const v of ['nbv','blivre'])for(const l of X.LIVROS){const b=T(v,l);b.forEach((vs,i)=>{const o=b.length>1?b.filter((_,j)=>j!==i).flat():T(v,X.LIVROS[l.i-1]).flat();const q=X.montarDesafio(vs,o,true);if(q.length<3)k++;q.forEach(x=>tp[x.titulo]=(tp[x.titulo]||0)+1)})}console.log('sentido, curtos',k,tp);A.ok(k<4)}
console.log('ok');
