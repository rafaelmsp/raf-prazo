'use strict';
const fs=require('node:fs'),path=require('node:path');
const paths=["fluxos/catalog.js","fluxos/layout.js","fluxos/editor-core.js","fluxos/editor-ui.js","fluxos/editor.html"];
const files=Object.fromEntries(paths.map(p=>[p,fs.readFileSync(path.resolve(__dirname,'../..',p),'utf8')]));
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
function editorSmoke(files,Node){
 const load=s=>{const module={exports:{}};new Function("module",s)(module);return module.exports};
 const ids=[...files["fluxos/editor.html"].matchAll(/\bid="([^"]+)"/g)].map(m=>m[1]),nodes=Object.fromEntries(ids.map(id=>[id,new Node()])),win=new Node(),doc=new Node();doc.getElementById=id=>nodes[id];doc.createElement=tag=>new Node(tag);doc.createElementNS=(ns,tag)=>new Node(tag);doc.body=new Node();doc.documentElement=new Node();doc.documentElement.dataset.theme="dark";
 new Function("window","document","RAFEditor","RAFGraphCatalog","RAFGraphLayout","localStorage","confirm",files["fluxos/editor-ui.js"])(win,doc,load(files["fluxos/editor-core.js"]),load(files["fluxos/catalog.js"]),load(files["fluxos/layout.js"]),{getItem(){return null},setItem(){}},()=>true);win.emit("DOMContentLoaded");
 const checks=[],check=(n,b)=>{if(!b)throw Error(n+': '+nodes.message.textContent);checks.push(n)},click=id=>nodes[id].click(),set=(id,value)=>nodes[id].value=value;
 check("Editor abre com dois nós e exportação habilitada",nodes.graph.querySelectorAll("[data-node]").length===2&&!nodes.export.disabled);
 set("title","Meu exemplo fictício");click("save-title");check("Título sincronizado",nodes["flow-title"].textContent==="Meu exemplo fictício");
 set("new-label","Verificar dados");set("new-kind","action");click("add-node");check("Nó criado e selecionado",nodes.graph.querySelectorAll("[data-node]").length===3&&!nodes["node-form"].hidden);
 check("Rascunho incompleto bloqueia exportação",nodes.export.disabled&&nodes.errors.children.length>0);
 nodes.edges.children[0].click();set("from","n1");set("to","n3");click("add-edge");set("from","n3");set("to","n2");click("add-edge");check("Conexões corrigem validade",!nodes.export.disabled&&nodes.edges.children.length===2);
 set("edit-label","Conferir documento fictício");set("edit-kind","action");set("instruction","Apenas exemplo");click("save-node");check("Ficha atualizada",nodes.nodes.children.some(n=>n.textContent.includes("Conferir documento fictício")));
 click("delete-node");check("Exclusão remove nó e conexões",nodes.graph.querySelectorAll("[data-node]").length===2&&nodes.edges.children.length===0&&nodes.export.disabled);
 click("undo");check("Desfazer recupera fluxo",nodes.graph.querySelectorAll("[data-node]").length===3&&!nodes.export.disabled);
 click("redo");check("Refazer restaura exclusão",nodes.graph.querySelectorAll("[data-node]").length===2);
 click("new");check("Novo exemplo",nodes.edges.children.length===1&&!nodes.export.disabled);
 const z=parseInt(nodes.zoom.value);click("plus");check("Zoom",parseInt(nodes.zoom.value)>z);
 click("theme");check("Tema claro",doc.documentElement.dataset.theme==="light");
 return checks
}
console.log(editorSmoke(files,Node).join('\n'));
