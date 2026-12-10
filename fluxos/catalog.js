'use strict';
// RAF Fluxos V3 — validação semântica e adaptador conservador.
function validateCatalog(c, {publicDemo=false}={}) {
 const errors=[], bad=(p,m)=>errors.push(`${p}: ${m}`), obj=v=>v!==null&&typeof v==='object'&&!Array.isArray(v), str=v=>typeof v==='string'&&v.trim().length>0, id=v=>typeof v==='string'&&/^[A-Za-z0-9][A-Za-z0-9_.-]{0,127}$/.test(v)&&!['constructor','prototype','__proto__'].includes(v), kinds=['start','action','decision','wait','handoff','subflow','reference','end'];
 const check=(v,keys,required,p)=>{if(!obj(v)){bad(p,'objeto inválido');return false}for(const k of Object.keys(v))if(!keys.includes(k))bad(p,`campo não permitido: ${k}`);for(const k of required)if(!Object.hasOwn(v,k))bad(p,`campo obrigatório: ${k}`);return true};
 const sources=(v,p)=>{if(!Array.isArray(v)){bad(p,'lista inválida');return}v.forEach((s,i)=>{const k=`${p}[${i}]`;if(check(s,['reference','version','locator'],['reference','version'],k)&&(!str(s.reference)||!str(s.version)||(s.locator!==undefined&&typeof s.locator!=='string')))bad(k,'fonte inválida')})};
 if(!check(c,['schemaVersion','flows'],['schemaVersion','flows'],'catalog')||c.schemaVersion!=='1.0'||!Array.isArray(c.flows)){bad('catalog','versão ou lista incompatível');return {ok:false,errors}}
 const flows=new Map(),links=[];
 for(const [i,f] of c.flows.entries()){
  const p=`flows[${i}]`, fields=['id','title','category','version','status','classification','sources','nodes','edges'];
  if(!check(f,fields,fields,p))continue;
  if(!id(f.id)||flows.has(f.id))bad(p,'ID de fluxo inválido ou duplicado');else flows.set(f.id,f);
  if(!str(f.title)||!id(f.category)||!str(f.version)||!['synthetic','draft','in_review','approved','retired'].includes(f.status)||!['public','restricted'].includes(f.classification))bad(p,'metadados inválidos');
  if(publicDemo&&(f.classification!=='public'||f.status!=='synthetic'))bad(p,'a demonstração pública aceita somente exemplos sintéticos públicos');
  sources(f.sources,p+'.sources');if(f.status==='approved'&&(!Array.isArray(f.sources)||!f.sources.length))bad(p,'aprovação exige fonte');
  if(!Array.isArray(f.nodes)||!Array.isArray(f.edges)){bad(p,'nós ou conexões inválidos');continue}
  const nodes=new Map(),edgeIds=new Set(),out=new Map(),back=new Map(),starts=[],ends=[];
  for(const [j,n] of f.nodes.entries()){
   const q=`${p}.nodes[${j}]`;
   if(!check(n,['id','kind','label','instruction','role','subflowId','sourceRefs'],['id','kind','label'],q))continue;
   if(!id(n.id)||nodes.has(n.id)){bad(q,'ID inválido ou duplicado');continue}
   nodes.set(n.id,n);out.set(n.id,[]);back.set(n.id,[]);
   if(!kinds.includes(n.kind)||!str(n.label))bad(q,'tipo ou título inválido');
   if(n.instruction!==undefined&&typeof n.instruction!=='string')bad(q,'instrução inválida');
   if(n.role!==undefined&&!['execution','supervised','knowledge','unassigned'].includes(n.role))bad(q,'papel inválido');
   if(n.sourceRefs!==undefined)sources(n.sourceRefs,q+'.sourceRefs');
   if(n.kind==='start')starts.push(n.id);if(n.kind==='end')ends.push(n.id);
   if(n.kind==='subflow'){if(!id(n.subflowId))bad(q,'subfluxo obrigatório');else links.push([f.id,n.subflowId,q])}else if(n.subflowId!==undefined)bad(q,'referência de subfluxo em tipo incompatível');
  }
  for(const [j,e] of f.edges.entries()){
   const q=`${p}.edges[${j}]`;if(!check(e,['id','from','to','condition','label'],['id','from','to'],q))continue;
   if(!id(e.id)||edgeIds.has(e.id))bad(q,'ID de conexão inválido ou duplicado');edgeIds.add(e.id);
   if(!nodes.has(e.from)||!nodes.has(e.to)){bad(q,'extremidade inexistente');continue}
   if(e.condition!==undefined&&!str(e.condition))bad(q,'condição inválida');if(e.label!==undefined&&typeof e.label!=='string')bad(q,'rótulo inválido');
   out.get(e.from).push(e);back.get(e.to).push(e.from);
  }
  if(starts.length!==1)bad(p,'exige exatamente um início');if(!ends.length)bad(p,'exige pelo menos um término');
  for(const [k,n] of nodes){const es=out.get(k);
   if(n.kind==='start'&&back.get(k).length)bad(p+'.'+k,'início não recebe conexões');
   if(n.kind==='end'&&es.length)bad(p+'.'+k,'término não pode ter saída');
   if(n.kind==='decision'){const labels=es.map(e=>typeof e.condition==='string'?e.condition.trim().toLowerCase():'');if(es.length<2||labels.some(x=>!x)||new Set(labels).size!==labels.length)bad(p+'.'+k,'decisão exige duas ou mais condições distintas')}
   else if(n.kind!=='end'&&es.length!==1)bad(p+'.'+k,'etapa não decisória exige uma saída');
  }
  const walk=(seeds,next)=>{const seen=new Set(),stack=[...seeds];while(stack.length){const k=stack.pop();if(seen.has(k))continue;seen.add(k);for(const x of next(k))if(!seen.has(x))stack.push(x)}return seen};
  if(starts.length===1){const reach=walk(starts,k=>out.get(k).map(e=>e.to));for(const k of nodes.keys())if(!reach.has(k))bad(p+'.'+k,'nó inacessível')}
  if(ends.length){const reach=walk(ends,k=>back.get(k));for(const k of nodes.keys())if(!reach.has(k))bad(p+'.'+k,'não existe caminho para término')}
 }
 for(const [from,to,p] of links){const a=flows.get(from),b=flows.get(to);if(!b)bad(p,'subfluxo inexistente');else if(a&&a.classification==='public'&&b.classification==='restricted')bad(p,'fluxo público não referencia conteúdo restrito')}
 return {ok:errors.length===0,errors,flowCount:flows.size};
}
function adaptProcedureBase(base,engine,{publicDemo=false}={}){
 if(!engine||typeof engine.validate!=='function')throw new Error('Motor de origem obrigatório');
 engine.validate(base);
 if(publicDemo&&base.fonte.edicao!=='Demonstração pública')throw new Error('Origem não é demonstração pública');
 const flows=base.arvores_rascunho.map(a=>{
  const start='entry', map=k=>'n-'+k;
  const ficha=base.fichas.find(f=>f.id===a.fontes[0]),recursal=publicDemo&&/^O-9[0-8]$/.test(ficha.id);
  const nodes=[{id:start,kind:'start',label:'Início',role:'knowledge',...(recursal?{instruction:'Exemplo público de consulta. Identifique a situação e confira a orientação autorizada. Referência geral: Lei 9.099/95, arts. 12-A e 41 a 46.'}:{})}],edges=[{id:'entry-edge',from:start,to:map(a.inicio)}];
  for(const [k,n] of Object.entries(a.nos)){nodes.push({id:map(k),kind:'decision',label:n.pergunta,role:'knowledge',...(recursal?{instruction:ficha.etapas[Number(k.slice(1))-1]||ficha.ressalvas}:{})});for(const [choice,label] of [['sim','Sim'],['nao','Não'],['nao_sei','Não sei — revisão']])edges.push({id:`e-${k}-${choice}`,from:map(k),to:map(n[choice]),condition:choice,label})}
  for(const [k,t] of Object.entries(a.terminais))nodes.push({id:map(k),kind:'end',label:t.status==='revisao'?'Consultar revisão':'Consultar orientação',instruction:t.resultado,role:'knowledge'});
  return {id:a.id,title:ficha.titulo_inventario,category:engine.category(ficha),version:'0.1.0',status:publicDemo?'synthetic':'draft',classification:publicDemo?'public':'restricted',sources:publicDemo?[]:a.fontes.map(id=>({reference:id,version:base.fonte.edicao})),nodes,edges};
 });
 const catalog={schemaVersion:'1.0',flows};const result=validateCatalog(catalog,{publicDemo});if(!result.ok)throw new Error(result.errors.join('; '));return catalog;
}
const RAFGraphCatalog=Object.freeze({validateCatalog,adaptProcedureBase});
if(typeof module!=='undefined'&&module.exports)module.exports=RAFGraphCatalog;else window.RAFGraphCatalog=RAFGraphCatalog;
