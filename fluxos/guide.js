'use strict';
// Explicit user choices; no automated legal actions.
function createGuide(flow){
 const start=flow.nodes.find(n=>n.kind==='start');if(!start)throw new Error('Fluxo sem início');
 const byId=new Map(flow.nodes.map(n=>[n.id,n])),byEdge=new Map(flow.edges.map(e=>[e.id,e]));
 const out=new Map(flow.nodes.map(n=>[n.id,[]]));for(const e of flow.edges){if(!byId.has(e.from)||!byId.has(e.to))throw new Error('Conexão inválida');out.get(e.from).push(e)}
 let nodes=[start.id],edges=[];
 function snapshot(){const current=byId.get(nodes.at(-1));return {current:{...current},nodes:[...nodes],edges:[...edges],choices:current.kind==='end'?[]:out.get(current.id).map(e=>({...e})),canBack:edges.length>0,finished:current.kind==='end'}}
 function next(edgeId){const e=byEdge.get(edgeId);if(!e||e.from!==nodes.at(-1)||byId.get(nodes.at(-1)).kind==='end')throw new Error('Escolha não pertence à etapa atual');if(edges.length>=1000)throw new Error('Limite de percurso atingido; reinicie ou retorne');edges.push(e.id);nodes.push(e.to);return snapshot()}
 function back(){if(edges.length){edges.pop();nodes.pop()}return snapshot()}
 function reset(){nodes=[start.id];edges=[];return snapshot()}
 return Object.freeze({snapshot,next,back,reset})
}
const RAFGuide=Object.freeze({createGuide});if(typeof module!=='undefined'&&module.exports)module.exports=RAFGuide;else window.RAFGuide=RAFGuide;
