'use strict';
(function(root){
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
const obj=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const str=(v,max=20000)=>typeof v==='string'&&v.trim().length>0&&v.length<=max;
const arr=(v,max=150)=>Array.isArray(v)&&v.length<=max&&v.every(x=>str(x));
const id=v=>str(v,120)&&/^[\p{L}\p{N}][\p{L}\p{N}_-]*$/u.test(v)&&!['constructor','prototype','__proto__'].includes(v);
const fail=m=>{throw new Error(m)};
const norm=s=>String(s??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const choices=['sim','nao','nao_sei'];
function validate(b){
 if(!obj(b)||b.schema_version!==1||!obj(b.fonte)||!str(b.fonte.edicao,100)||!Number.isInteger(b.fonte.paginas)||b.fonte.paginas<1||b.fonte.paginas>1000||!Array.isArray(b.fichas)||!b.fichas.length||b.fichas.length>500||!Array.isArray(b.arvores_rascunho)||b.arvores_rascunho.length>200)fail('Formato da base incompatível.');
 const ids=new Set(),trees=new Set();let questions=0,paths=0;
 for(const f of b.fichas){if(!obj(f)||!id(f.id)||ids.has(f.id)||!str(f.titulo_inventario,300)||!Number.isInteger(f.pagina_fisica)||f.pagina_fisica<1||f.pagina_fisica>b.fonte.paginas||!arr(f.etapas)||!arr(f.checklist)||!str(f.ressalvas)||f.regra_ativa!==false)fail('Ficha inválida ou regra ativa não permitida.');ids.add(f.id);for(const k of ['texto_fonte','referencia_declarada_na_fonte','modelo_certidao','modelo_textual_restrito','classificacao_manual','ponto_revisao_editorial'])if(f[k]!=null&&!str(f[k]))fail('Campo textual inválido.')}
 for(const a of b.arvores_rascunho){
  if(!obj(a)||!id(a.id)||trees.has(a.id)||a.ativo!==false||!arr(a.fontes,100)||!a.fontes.length||!a.fontes.every(x=>ids.has(x))||!obj(a.nos)||!obj(a.terminais)||!own(a.nos,a.inicio))fail('Árvore inválida ou fonte inexistente.');
  trees.add(a.id);const keys=Object.keys(a.nos),ends=Object.keys(a.terminais);if(keys.length>100||ends.length>100||!keys.length||!ends.length||[...keys,...ends].some(k=>!id(k))||keys.some(k=>own(a.terminais,k)))fail('Nós inválidos.');
  for(const [k,n] of Object.entries(a.nos)){if(!obj(n)||!str(n.pergunta,1500)||!choices.every(c=>id(n[c])&&(own(a.nos,n[c])||own(a.terminais,n[c]))))fail('Transição inválida.');const u=n.nao_sei;if(!own(a.terminais,u)||a.terminais[u].status!=='revisao')fail('Incerteza deve interromper para revisão.')}
  for(const t of Object.values(a.terminais))if(!obj(t)||!str(t.resultado)||t.acao_automatica!==false||!['revisao','consulta_ou_revisao'].includes(t.status))fail('Resultado não conservador.');
  const seen=new Set(),memo=new Map(),visiting=new Set();
  function walk(k){if(visiting.has(k))fail('Ciclo na árvore.');seen.add(k);if(own(a.terminais,k))return 1;if(memo.has(k))return memo.get(k);visiting.add(k);const v=choices.reduce((s,c)=>s+walk(a.nos[k][c]),0);visiting.delete(k);if(v>1000000)fail('Árvore excessivamente complexa.');memo.set(k,v);return v}
  paths+=walk(a.inicio);if(seen.size!==keys.length+ends.length)fail('Nó inacessível.');questions+=keys.length;
 }
 if(b.pontos_abertos!==undefined&&(!Array.isArray(b.pontos_abertos)||b.pontos_abertos.length>500||b.pontos_abertos.some(p=>!obj(p)||!str(p.descricao)||!arr(p.fontes)||!p.fontes.every(x=>ids.has(x)))))fail('Pendências inválidas.');
 return {fichas:ids.size,arvores:trees.size,perguntas:questions,caminhos:paths};
}
function current(a,history){let k=a.inicio;for(const c of history){if(!choices.includes(c)||!own(a.nos,k))fail('Caminho inválido.');k=a.nos[k][c]}return {id:k,question:own(a.nos,k)?a.nos[k]:null,result:own(a.terminais,k)?a.terminais[k]:null}}
function match(q,...values){const terms=norm(q).trim().split(/\s+/).filter(Boolean),hay=norm(values.flat(Infinity).join(' '));return terms.every(t=>hay.includes(t))}
function category(f){return f.id.startsWith('BF-')?'BF':f.id.startsWith('BV-')?'BV':f.id.split('-')[0]}
const api={validate,current,match,category,norm};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.RAFProcedureEngine=Object.freeze(api);
})(typeof window!=='undefined'?window:globalThis);
