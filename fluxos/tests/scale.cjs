'use strict';
const G=require('../layout.js'),N=require('../navigation.js'),C=require('../catalog.js');
function scaleTests(G,N,C){
 const results=[];
 for(const count of [100,500,1000]){
  // A bounded-depth synthetic decision DAG with convergence, not a judicial procedure.
  const nodes=[{id:'start',kind:'start',label:'Início de teste'}],edges=[{id:'edge-start',from:'start',to:'n1'}];
  for(let i=1;i<count;i++){
   const last=i===count-1,remaining=count-i;
   const kind=last?'end':remaining>2?'decision':'action';
   nodes.push({id:'n'+i,kind,label:'Nó sintético '+i});
   if(!last){edges.push({id:'e'+i+'a',from:'n'+i,to:'n'+(i+1),...(kind==='decision'?{condition:'a'}:{})});if(kind==='decision')edges.push({id:'e'+i+'b',from:'n'+i,to:'n'+Math.min(count-1,i+5),condition:'b'})}
  }
  const f={id:'stress-'+count,title:'Teste de escala',category:'test',version:'1',status:'synthetic',classification:'public',sources:[],nodes,edges};
  const valid=C.validateCatalog({schemaVersion:'1.0',flows:[f]},{publicDemo:true});if(!valid.ok)throw new Error(valid.errors.join('; '));
  const l=G.layoutFlow(f),last=G.pathToNode(f,'n'+(count-1));
  const bounds=l.nodes.every(n=>[n.x,n.y,n.w,n.h].every(Number.isFinite)&&n.x>=0&&n.y>=0&&n.x+n.w<=l.width&&n.y+n.h<=l.height);
  if(l.nodes.length!==count||l.edges.length!==edges.length||!bounds||last?.nodes.at(-1)!=='n'+(count-1))throw new Error('Escala inválida: '+count);
  results.push({nodes:count,edges:edges.length,layoutBounds:bounds,pathFound:true});
 }
 const all=N.overviewLayout(N.areas,N.areas.map(a=>a.id),[]);if(all.nodes.filter(n=>n.kind==='pending').length!==15)throw new Error('Mapa vazio incorreto');
 return results;
}
console.table(scaleTests(G,N,C));
