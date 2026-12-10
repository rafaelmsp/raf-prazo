'use strict';
const fs=require('node:fs'),path=require('node:path');
const paths=["fluxos/guide.js","fluxos/navigation.js","fluxos/layout.js","fluxos/catalog.js","fluxos/app-v3.js","fluxos/index.html","procedimentos/engine.js","procedimentos/demo.js"];
const files=Object.fromEntries(paths.map(p=>[p,fs.readFileSync(path.resolve(__dirname,'../..',p),'utf8')]));
function smoke(files){
 const load=src=>{const module={exports:{}};new Function("module",src)(module);return module.exports};
 const guide=load(files["fluxos/guide.js"]),nav=load(files["fluxos/navigation.js"]),geo=load(files["fluxos/layout.js"]),api=load(files["fluxos/catalog.js"]),eng=load(files["procedimentos/engine.js"]),demo={};new Function("window",files["procedimentos/demo.js"])(demo);
 class Node{
  constructor(tag="div"){this.tagName=tag;this.children=[];this.attrs={};this.dataset={};this.style={};this.events={};this.hidden=false;this.disabled=false;this.value="";this.textContent="";this.scrollLeft=0;this.scrollTop=0;this.clientWidth=700;this.clientHeight=400;this.classes=new Set();this.classList={add:(...xs)=>xs.forEach(x=>this.classes.add(x)),remove:(...xs)=>xs.forEach(x=>this.classes.delete(x)),contains:x=>this.classes.has(x),toggle:(x,b)=>{const next=b===undefined?!this.classes.has(x):b;next?this.classes.add(x):this.classes.delete(x);return next}}}
  setAttribute(k,v){this.attrs[k]=String(v);if(k==="class")this.classes=new Set(String(v).split(" "));if(k.startsWith("data-"))this.dataset[k.slice(5)]=String(v)}
  getAttribute(k){return this.attrs[k]??null} append(...x){this.children.push(...x)} replaceChildren(...x){this.children=x;this.textContent=""}
  addEventListener(k,f){(this.events[k]??=[]).push(f)} click(){if(!this.disabled){this.onclick?.({target:this});this.emit("click")}}
  emit(k,props={}){const e={target:this,preventDefault(){},...props};for(const f of this.events[k]??[])f(e)}
  querySelectorAll(s){const key=s.match(/^\[data-([^\]]+)\]$/)?.[1];const res=[];function walk(n){if(key&&n.dataset[key]!==undefined)res.push(n);for(const c of n.children)walk(c)}for(const c of this.children)walk(c);return res}
  focus(){} animate(){} closest(s){return s==="[data-node]"&&this.dataset.node!==undefined?this:null}
  scrollTo(x,y){if(typeof x==="object"){y=x.top;x=x.left}this.scrollLeft=Math.max(0,x??0);this.scrollTop=Math.max(0,y??0);this.emit("scroll")}scrollBy(x,y){this.scrollTo(this.scrollLeft+x,this.scrollTop+y)}
  setPointerCapture(){} getBoundingClientRect(){return {left:0,top:0}} getScreenCTM(){return {inverse(){return {}}}}
 }
 const ids=[...files["fluxos/index.html"].matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]);const nodes=Object.fromEntries(ids.map(id=>[id,new Node()]));const win=new Node(),doc=new Node();doc.getElementById=id=>nodes[id];doc.createElement=tag=>new Node(tag);doc.createElementNS=(ns,tag)=>new Node(tag);doc.body=new Node();doc.documentElement=new Node();doc.documentElement.dataset.theme="dark";
 const rafCallbacks=[];let rafId=0;const raf=f=>{rafCallbacks.push(f);return ++rafId};const flush=()=>{while(rafCallbacks.length)rafCallbacks.shift()()};
 new Function("window","document","RAFGuide","RAFNavigation","RAFGraphLayout","RAFGraphCatalog","RAFProcedureEngine","RAFProcedureDemo","matchMedia","requestAnimationFrame","localStorage","ResizeObserver","DOMPoint",files["fluxos/app-v3.js"])(win,doc,guide,nav,geo,api,eng,demo.RAFProcedureDemo,()=>({matches:false}),raf,{getItem(){return null},setItem(){}},undefined,class{constructor(x,y){this.x=x;this.y=y}matrixTransform(){return this}});
 win.emit("DOMContentLoaded");flush();
 const checks=[],check=(name,value)=>{if(!value)throw new Error(name+": "+nodes.error.textContent);checks.push(name)},graph=nodes.graph,byId=id=>graph.querySelectorAll("[data-node]").find(n=>n.dataset.node===id);
 check("Inicialização sem erro",!nodes.error.textContent&&nodes.loader.hidden);
 check("Mapa geral com 15 áreas",graph.querySelectorAll("[data-node]").filter(n=>n.classes.has("category")).length===15);
 byId("mp02").click();flush();check("Expansão abre exemplo existente",!!byId("demo-P-02"));byId("mp03").click();flush();check("Área vazia exibe pendência",!!byId("mp03-pending"));
 byId("demo-P-02").click();flush();check("Abre diagrama de seis nós",graph.querySelectorAll("[data-node]").length===6&&!nodes.back.hidden);
 byId("n-q2").click();flush();check("Ficha e realce de percurso",nodes["node-title"].textContent.length>0&&graph.querySelectorAll("[data-edge]").some(n=>n.classes.has("active")));
 nodes["guide-toggle"].click();flush();check("Guia começa no início",!nodes["guide-panel"].hidden&&nodes["guide-choices"].children.length===1);
 nodes["guide-choices"].children[0].click();flush();check("Guia apresenta três escolhas",nodes["guide-choices"].children.length===3);
 const noIdea=nodes["guide-choices"].children.find(b=>b.textContent.includes("Não sei"));noIdea.click();flush();check("Incerteza encaminha à revisão e encerra",nodes["guide-choices"].children.length===0&&nodes["guide-status"].textContent.includes("encerrado"));
 check("Percurso realça duas conexões efetivamente escolhidas",graph.querySelectorAll("[data-edge]").filter(n=>n.classes.has("active")).length===2);
 nodes["guide-back"].click();flush();check("Voltar reabre as escolhas",nodes["guide-choices"].children.length===3);
 nodes["guide-reset"].click();flush();check("Reiniciar limpa o percurso",nodes["guide-choices"].children.length===1&&!graph.querySelectorAll("[data-edge]").some(n=>n.classes.has("active")));
 nodes["guide-toggle"].click();flush();check("Sair do guia restaura seleção livre",nodes["guide-panel"].hidden);
 byId("n-q2").click();flush();
 nodes.focus.click();flush();check("Foco amplia para pelo menos 100%",parseInt(nodes.zoom.value)>=100);
 const z=parseInt(nodes.zoom.value);nodes.plus.click();flush();check("Zoom altera escala",parseInt(nodes.zoom.value)>z);
 check("Minimapa renderizado",nodes.mini.children.length===7);
 nodes.mini.emit("click",{clientX:500,clientY:100});flush();check("Minimapa desloca viewport",nodes.viewport.scrollLeft>0);
 nodes.viewport.emit("pointerdown",{pointerType:"mouse",button:0,pointerId:1,clientX:100,clientY:100});const left=nodes.viewport.scrollLeft;nodes.viewport.emit("pointermove",{pointerId:1,clientX:50,clientY:100});nodes.viewport.emit("pointerup",{pointerId:1});flush();check("Arraste altera scroll e encerra captura",nodes.viewport.scrollLeft>left&&!nodes.viewport.classes.has("dragging"));
 nodes.theme.click();check("Tema alternado",doc.documentElement.dataset.theme==="light");
 nodes.motion.click();check("Movimento reduzido",doc.body.classes.has("reduce"));
 nodes.economy.click();check("Modo leve",doc.body.classes.has("economy")&&nodes.economy.getAttribute("aria-pressed")==="true");nodes.economy.click();check("Modo leve desativado",!doc.body.classes.has("economy"));
 nodes["nav-toggle"].click();nodes["detail-toggle"].click();flush();check("Painéis recolhíveis",doc.body.classes.has("hide-nav")&&doc.body.classes.has("hide-detail"));
 nodes.presentation.click();flush();check("Apresentação",doc.body.classes.has("present"));doc.emit("keydown",{key:"Escape"});flush();check("Escape retorna da apresentação",!doc.body.classes.has("present"));
 nodes.back.click();flush();check("Volta ao mapa",nodes.back.hidden&&!!byId("mp14"));
 nodes.all.click();flush();check("Expande 15 áreas",graph.querySelectorAll("[data-node]").filter(n=>n.getAttribute("aria-expanded")==="true").length===15);
 nodes.all.click();flush();check("Recolhe 15 áreas",graph.querySelectorAll("[data-node]").length===16);
 nodes.search.value="tutela";nodes.search.emit("input");check("Busca filtra a área",nodes.flows.children.length===2&&nodes.flows.children[0].textContent.includes("Tutelas"));
 nodes.search.value="turma recursal";nodes.search.emit("input");check("Busca encontra recursos",nodes.flows.children.some(n=>n.textContent.includes("Recursos e Turma Recursal")));
 nodes.search.value="";nodes.search.emit("input");byId("mp15").click();flush();check("Mapa recursal com nove fluxos",Array.from({length:9},(_,i)=>byId("demo-O-"+(90+i))).every(Boolean));
 byId("demo-O-94").click();flush();byId("n-q2").click();flush();check("Explicação de remessa",nodes["node-info"].textContent.includes("destino correto"));
 return checks;
}
console.log(smoke(files).join('\n'));
