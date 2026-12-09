'use strict';
const api=require('../catalog.js'),E=require('../editor-core.js');
function editorTests(api,create){
 const e=create(api),checks=[],check=(n,b)=>{if(!b)throw Error(n);checks.push(n)},reject=(fn)=>{try{fn();return false}catch(_){return true}};
 check('rascunho inicial válido',e.snapshot().validation.ok);
 e.setTitle('Exemplo de teste');check('título editável',e.snapshot().flow.title==='Exemplo de teste');
 e.addNode('Conferir dados','action');check('nó novo identificado',e.snapshot().flow.nodes.some(n=>n.id==='n3'));
 check('nó isolado impede exportação',!e.snapshot().validation.ok&&reject(()=>e.exportJSON()));
 e.removeEdge('e1');e.addEdge('n1','n3');e.addEdge('n3','n2');check('conexões recompostas',e.snapshot().validation.ok);
 e.editNode('n3',{label:'Revisar dados',instruction:'Exemplo fictício.'});check('ficha editável',e.snapshot().flow.nodes.find(n=>n.id==='n3').label==='Revisar dados');
 check('conexão duplicada bloqueada',reject(()=>e.addEdge('n3','n2')));
 const j=e.exportJSON();check('JSON válido exportado',JSON.parse(j).flows[0].status==='synthetic');
 e.removeNode('n3');check('exclusão remove arestas incidentes',e.snapshot().flow.edges.length===0);
 e.back();check('desfazer restaura nó e arestas',e.snapshot().validation.ok&&e.snapshot().flow.nodes.length===3);
 e.forward();check('refazer restaura exclusão',e.snapshot().flow.nodes.length===2);
 e.load(JSON.parse(j));check('importação restaura fluxo',e.snapshot().validation.ok&&e.snapshot().flow.nodes.length===3);
 const restricted=JSON.parse(j);restricted.flows[0].classification='restricted';check('importação restrita rejeitada',reject(()=>e.load(restricted)));
 check('tipo inválido rejeitado',reject(()=>e.addNode('x','unknown')));
 check('conexão inexistente rejeitada',reject(()=>e.addEdge('missing','n2')));
 e.editNode('n3',{kind:'decision'});check('decisão incompleta detectada',!e.snapshot().validation.ok);
 e.back();check('restaura validade após desfazer',e.snapshot().validation.ok);
 const safe=e.snapshot();safe.flow.nodes.length=0;check('snapshot isolado',e.snapshot().flow.nodes.length===3);
 e.reset();check('novo exemplo inicial',e.snapshot().flow.nodes.length===2&&e.snapshot().validation.ok);
 return checks
}
console.log(editorTests(api,E.createEditor).join('\n'));
