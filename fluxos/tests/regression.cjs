'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const api=require('../catalog.js'),geo=require('../layout.js'),eng=require('../../procedimentos/engine.js');
const ctx={window:{}};vm.runInNewContext(fs.readFileSync(path.join(__dirname,'../../procedimentos/demo.js'),'utf8'),ctx);
function regression(api,geo,eng,base){
 const c=api.adaptProcedureBase(base,eng,{publicDemo:true}),clone=()=>JSON.parse(JSON.stringify(c));
 const check=(name,ok)=>{if(!ok)throw new Error(name);return name};
 const out=[check('13 árvores adaptadas',c.flows.length===13),check('catálogo público válido',api.validateCatalog(c,{publicDemo:true}).ok),check('classificação conservadora por padrão',api.adaptProcedureBase(base,eng).flows.every(f=>f.classification==='restricted')),check('82 nós',c.flows.reduce((a,f)=>a+f.nodes.length,0)===82),check('103 conexões',c.flows.reduce((a,f)=>a+f.edges.length,0)===103)];
 const mutations=[['ID duplicado',x=>x.flows[0].nodes.push({...x.flows[0].nodes[0]})],['aresta inválida',x=>x.flows[0].edges[0].to='ausente'],['campo não permitido',x=>x.flows[0].payload='x'],['classificação restrita',x=>x.flows[0].classification='restricted'],['condição ausente',x=>delete x.flows[0].edges[1].condition],['condição duplicada',x=>x.flows[0].edges[2].condition=x.flows[0].edges[1].condition],['nó inalcançável',x=>x.flows[0].nodes.push({id:'isolado',kind:'end',label:'isolado'})],['aprovação sem fonte',x=>x.flows[0].status='approved'],['caminho sem término',x=>{const f=x.flows[0];f.edges=f.edges.map(e=>e.from==='n-q2'?{...e,to:'n-q2'}:e)}]];
 for(const [name,mutate] of mutations){const x=clone();mutate(x);out.push(check('rejeita '+name,!api.validateCatalog(x,{publicDemo:true}).ok))}
 for(const f of c.flows){const l=geo.layoutFlow(f);out.push(check('layout '+f.id,l.nodes.length===f.nodes.length&&l.edges.length===f.edges.length&&l.nodes.every(n=>Number.isFinite(n.x)&&Number.isFinite(n.y))));out.push(check('percursos '+f.id,f.nodes.every(n=>geo.pathToNode(f,n.id)?.nodes.at(-1)===n.id)))}
 return out;
}
const result=regression(api,geo,eng,ctx.window.RAFProcedureDemo);console.log(result.join('\n'));console.log(result.length+' verificações aprovadas');
