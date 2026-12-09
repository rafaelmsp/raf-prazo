'use strict';
// Local synthetic drafts; no storage, network or publication.
function createEditor(api,initial){
 const clone=x=>JSON.parse(JSON.stringify(x)), allowed=['start','action','decision','wait','handoff','reference','end'];
 const fresh=()=>({id:'local-demo',title:'Novo fluxograma demonstrativo',category:'demo',version:'0.1.0',status:'synthetic',classification:'public',sources:[],nodes:[{id:'n1',kind:'start',label:'Início'},{id:'n2',kind:'end',label:'Fim'}],edges:[{id:'e1',from:'n1',to:'n2'}]});
 const catalog=f=>({schemaVersion:'1.0',flows:[f]});
 function checked(f){
  if(f?.status!=='synthetic'||f.classification!=='public'||f.sources?.length||f.nodes?.some(n=>n.sourceRefs?.length||n.kind==='subflow')||f.nodes?.length>150||f.edges?.length>450)throw Error('Somente um exemplo sintético local, sem fontes restritas ou subfluxos, até 150 nós e 450 conexões.');
  const v=api.validateCatalog(catalog(f),{publicDemo:true});if(!v.ok)throw Error(v.errors.join('; '));return clone(f)
 }
 let flow=initial?checked(initial):fresh(),undo=[],redo=[];
 function commit(next){if(JSON.stringify(next)===JSON.stringify(flow))return snapshot();undo.push(flow);if(undo.length>100)undo.shift();flow=next;redo=[];return snapshot()}
 function change(fn){const n=clone(flow);fn(n);return commit(n)}
 function text(v,max=300){if(typeof v!=='string'||!v.trim()||v.length>max)throw Error('Texto obrigatório, máximo de '+max+' caracteres.');return v.trim()}
 const getNode=(f,id)=>{const n=f.nodes.find(n=>n.id===id);if(!n)throw Error('Nó inexistente');return n};
 function kind(v){if(!allowed.includes(v))throw Error('Tipo de nó inválido');return v}
 function nextId(items,prefix){let n=1;while(items.some(x=>x.id===prefix+n))n++;return prefix+n}
 function snapshot(){return {flow:clone(flow),validation:api.validateCatalog(catalog(flow),{publicDemo:true}),canUndo:undo.length>0,canRedo:redo.length>0}}
 function setTitle(title){return change(f=>{f.title=text(title)})}
 function addNode(label,type='action'){return change(f=>{if(f.nodes.length>=150)throw Error('Limite de 150 nós');f.nodes.push({id:nextId(f.nodes,'n'),kind:kind(type),label:text(label)})})}
 function editNode(id,patch){return change(f=>{const n=getNode(f,id);if(patch.label!==undefined)n.label=text(patch.label);if(patch.kind!==undefined)n.kind=kind(patch.kind);if(patch.instruction!==undefined){if(typeof patch.instruction!=='string'||patch.instruction.length>1000)throw Error('Instrução inválida');if(patch.instruction.trim())n.instruction=patch.instruction.trim();else delete n.instruction}})}
 function removeNode(id){return change(f=>{getNode(f,id);f.nodes=f.nodes.filter(n=>n.id!==id);f.edges=f.edges.filter(e=>e.from!==id&&e.to!==id)})}
 function addEdge(from,to,condition='',label=''){return change(f=>{getNode(f,from);getNode(f,to);if(f.edges.length>=450)throw Error('Limite de conexões');if(f.edges.some(e=>e.from===from&&e.to===to&&(e.condition||'')===condition.trim()))throw Error('Conexão duplicada');const e={id:nextId(f.edges,'e'),from,to};if(condition.trim())e.condition=text(condition,100);if(label.trim())e.label=text(label,100);f.edges.push(e)})}
 function removeEdge(id){return change(f=>{if(!f.edges.some(e=>e.id===id))throw Error('Conexão inexistente');f.edges=f.edges.filter(e=>e.id!==id)})}
 function back(){if(undo.length){redo.push(flow);flow=undo.pop()}return snapshot()}
 function forward(){if(redo.length){undo.push(flow);flow=redo.pop()}return snapshot()}
 function reset(){return commit(fresh())}
 function load(c){if(c?.schemaVersion!=='1.0'||!Array.isArray(c.flows)||c.flows.length!==1)throw Error('Importe um catálogo de exemplo com exatamente um fluxo.');const v=api.validateCatalog(c,{publicDemo:true});if(!v.ok)throw Error(v.errors.join('; '));return commit(checked(c.flows[0]))}
 function exportJSON(){const s=snapshot();if(!s.validation.ok)throw Error('Corrija as inconsistências antes de exportar.');return JSON.stringify(catalog(s.flow),null,2)+'\n'}
 return Object.freeze({snapshot,setTitle,addNode,editNode,removeNode,addEdge,removeEdge,back,forward,reset,load,exportJSON})
}
const RAFEditor=Object.freeze({createEditor});if(typeof module!=='undefined'&&module.exports)module.exports=RAFEditor;else window.RAFEditor=RAFEditor;
