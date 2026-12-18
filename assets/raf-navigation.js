'use strict';
/* Catálogo único e seletor compartilhado. Não substitui a autorização dos módulos. */
(function(){
const root = new URL('../', document.currentScript.src);
const categories=Object.freeze({todos:'Visão geral',favoritos:'Favoritos',recentes:'Últimos acessos',interno:'Área interna',publico:'Ferramentas públicas',externo:'Portais externos'});
const defs=[
 ['pauta','RAF Pauta Pro','Conferir audiências, identificar pendências e organizar a pauta.','interno','pauta.html?editar=1','calendar-check'],
 ['agenda','RAF Agenda','Consultar o expediente, as escalas e as tarefas da equipe.','interno','agenda.html','calendar'],
 ['auditoria','RAF Auditoria','Revisar processos e identificar pendências.','interno','agenda.html?view=auditoria','check'],
 ['central','RAF Central Operacional','Consultar orientações e atalhos da rotina cartorária.','interno','central/','grid'],
 ['serventia','RAF Serventia','Consultar atribuições, atividades e referências da serventia.','interno','serventia/','network'],
 ['procedimentos','RAF Procedimentos','Consultar fluxos, etapas e listas de conferência.','interno','procedimentos/','list'],
 ['manual','Manual Operacional','Consultar o manual de rotinas cartorárias.','interno','manual.html','book'],
 ['arquivo','Histórico de conferências','Localizar conferências anteriores por data.','interno','agenda.html?history=1','archive'],
 ['balcao','RAF Balcão Virtual','Consultar mensagens padronizadas para atendimento virtual.','publico','index.html#balcao-virtual','message'],
 ['certidoes','RAF Certidões','Elaborar certidões a partir de modelos padronizados.','publico','index.html#certidoes','file'],
 ['calc','RAF Prazo','Calcular prazos e consultar o calendário judicial.','publico','index.html?calc=1&raf=calc','calculator'],
 ['biblioteca','Biblioteca de prazos','Consultar prazos processuais e fundamentos legais.','publico','prazos/','book'],
 ['pauta-publica','Pauta pública','Consultar a pauta atual, sem alterar registros.','publico','pauta-publica.html','calendar'],
 ['acomp','Acompanhamento','Acompanhar o progresso das atividades compartilhadas.','publico','acompanhamento.html','list'],
 ['tjrj','TJRJ','Portal oficial do tribunal.','externo','https://www.tjrj.jus.br/','landmark'],
 ['pje','PJe TJRJ — 1º grau','Acesso ao processo judicial eletrônico.','externo','https://tjrj.pje.jus.br/1g/login.seam','scale'],
 ['teams','Microsoft Teams','Acessar o ambiente de comunicação.','externo','https://teams.microsoft.com/','video'],
 ['lei','Legislação federal','Consultar legislação no Planalto.','externo','https://www.planalto.gov.br/ccivil_03/','book']
];
const items=Object.freeze(defs.map(([id,name,desc,cat,path,icon])=>Object.freeze({id,name,desc,cat,path,icon,href:new URL(path,root).href})));
const map=new Map(items.map(i=>[i.id,i]));
const defaults=['pauta','agenda','balcao','certidoes'];
const keys={fav:'raf-suite:nav:favorites:v1',recent:'raf-suite:nav:recent:v1',theme:'raf-suite:nav:theme:v1'};
function ids(key,defaultValue){try{const a=JSON.parse(localStorage.getItem(key));return Array.isArray(a)?[...new Set(a.filter(x=>typeof x==='string'&&map.has(x)))]:defaultValue.slice()}catch{return defaultValue.slice()}}
function persist(key,value){try{localStorage.setItem(key,JSON.stringify(value))}catch{}}
function favorites(){return ids(keys.fav,defaults)}
function recent(){return ids(keys.recent,[])}
function toggle(id){if(!map.has(id))return;const a=favorites();persist(keys.fav,a.includes(id)?a.filter(x=>x!==id):[...a,id]);window.dispatchEvent(new Event('raf-navigation-change'))}
function record(id){if(!map.has(id))return;persist(keys.recent,[id,...recent().filter(x=>x!==id)].slice(0,12));window.dispatchEvent(new Event('raf-navigation-change'))}
const normalize=v=>String(v).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
function search(q){const words=normalize(q).trim().split(/\s+/).filter(Boolean);return items.filter(i=>words.every(w=>normalize(i.name+' '+i.desc+' '+i.cat+' '+categories[i.cat]).includes(w)))}
const paths={
 home:'<path d="m3 10 9-7 9 7v10H3z"/><path d="M9 20v-7h6v7"/>',
 grid:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
 star:'<path d="m12 3 2.8 5.8 6.4.9-4.6 4.5 1.1 6.3-5.7-3-5.7 3 1.1-6.3-4.6-4.5 6.4-.9z"/>',
 history:'<path d="M3 12a9 9 0 1 1 3 6.7M3 4v8h8M12 7v5l3 2"/>',
 lock:'<rect x="5" y="10" width="14" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3"/>',
 globe:'<circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/>',
 external:'<path d="M14 3h7v7m0-7L11 13M10 5H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5"/>',
 search:'<circle cx="10.8" cy="10.8" r="6.8"/><path d="m16 16 4.5 4.5"/>',
 calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18"/>',
 'calendar-check':'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18m-11 5 2 2 4-4"/>',
 check:'<path d="m12 3 8 3v6c0 4-4 7-8 9-4-2-8-5-8-9V6z M8 12l3 3 5-5"/>',
 network:'<rect x="9" y="2" width="6" height="6" rx="1"/><rect x="2" y="16" width="6" height="6" rx="1"/><rect x="16" y="16" width="6" height="6" rx="1"/><path d="M12 8v5M5 16v-3h14v3"/>',
 list:'<rect x="5" y="3" width="14" height="18" rx="2"/><path d="m8 9 1 1 2-2m2 1h3m-8 6 1 1 2-2m2 1h3"/>',
 book:'<path d="M12 6c-3-2-6-3-10-2v15c4-1 7 0 10 2 3-2 6-3 10-2V4c-4-1-7 0-10 2zm0 0v15"/>',
 archive:'<rect x="3" y="3" width="18" height="5" rx="1"/><path d="M5 8v12h14V8M9 12h6"/>',
 message:'<path d="M3 5h18v13H9l-6 4zM7 10h10m-10 4h6"/>',
 file:'<path d="M5 3h9l5 5v13H5zm9 0v6h5M8 13h8m-8 4h8"/>',
 calculator:'<rect x="5" y="2" width="14" height="20" rx="2"/><path d="M8 5h8v4H8zM8 13h2m4 0h2m-8 4h2m4 0h2"/>',
 landmark:'<path d="m2 8 10-5 10 5H2zm2 13h16M6 10v8m6-8v8m6-8v8"/>',
 scale:'<path d="M12 3v17m-5 1h10M3 7h18M5 7l-3 7h6zm14 0-3 7h6z"/>',
 video:'<rect x="3" y="5" width="12" height="14" rx="2"/><path d="m15 10 6-4v12l-6-4"/>',
 arrow:'<path d="M5 12h14m-6-6 6 6-6 6"/>'
};
function icon(name){const el=document.createElement('span');el.className='raf-nav-icon-svg';el.setAttribute('aria-hidden','true');el.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'+(paths[name]||paths.grid)+'</svg>';return el}
const catIcon={todos:'home',favoritos:'star',recentes:'history',interno:'lock',publico:'globe',externo:'external'};
function anchor(item,label='Abrir'){const a=document.createElement('a');a.href=item.href;a.textContent=label;a.dataset.rafNavId=item.id;if(item.cat==='externo'){a.target='_blank';a.rel='noopener noreferrer'}a.addEventListener('click',()=>record(item.id));a.addEventListener('auxclick',e=>{if(e.button===1)record(item.id)});return a}
function current(){const u=new URL(location.href),p=u.pathname.slice(root.pathname.length).replace(/index\.html$/,'');if(p===''){if(u.hash==='#balcao-virtual')return 'balcao';if(u.hash==='#certidoes')return 'certidoes';return u.searchParams.has('calc')?'calc':null}if(p==='agenda.html'){if(u.searchParams.get('view')==='auditoria')return 'auditoria';if(u.searchParams.has('history'))return 'arquivo';return 'agenda'}if(p==='agenda-dezembro.html')return 'agenda';if(p==='pauta-arquivo.html')return 'arquivo';return items.find(i=>i.cat!=='externo'&&new URL(i.href).pathname.replace(/index\.html$/,'')===u.pathname.replace(/index\.html$/,''))?.id||null}
function select(filter){if(filter==='favoritos')return favorites().map(id=>map.get(id));if(filter==='recentes')return recent().map(id=>map.get(id));return filter==='todos'?items:items.filter(i=>i.cat===filter)}
const related={pauta:['agenda','certidoes','auditoria','procedimentos'],agenda:['pauta','auditoria','arquivo','central'],auditoria:['pauta','agenda','arquivo','certidoes'],arquivo:['pauta','agenda','auditoria'],central:['agenda','pauta','procedimentos','serventia'],balcao:['certidoes','procedimentos','teams'],certidoes:['pauta','balcao','procedimentos'],calc:['biblioteca','certidoes','lei']};
const pageIsSuite=location.pathname===new URL('suite.html',root).pathname;
window.RAFNavigation=Object.freeze({root,items,categories,catIcon,icon,keys,favorites,recent,toggle,record,search,select,anchor,current});
let dialog,query,list,filter='todos',launch,previous;
function renderDrawer(){if(!dialog)return;const q=query.value.trim();list.replaceChildren();const c=current();function section(label,arr){if(!arr.length)return;const s=document.createElement('section');const h=document.createElement('h3');h.textContent=label;s.append(h);for(const i of arr){const a=anchor(i,'');a.className='raf-nav-row';a.append(icon(i.icon));const name=document.createElement('span');name.textContent=i.name;a.append(name);if(i.id===c){a.setAttribute('aria-current','page');const active=document.createElement('small');active.textContent='Atual';a.append(active)}else a.append(icon(i.cat==='externo'?'external':i.cat==='interno'?'lock':'arrow'));s.append(a)}list.append(s)}
if(q)section('Resultados',search(q));else if(filter==='todos'){section('Relacionados', (related[c]||[]).map(id=>map.get(id)));section('Favoritos',select('favoritos'));for(const f of ['interno','publico','externo'])section(categories[f],select(f))}else section(categories[filter],select(filter));
if(!list.childElementCount){const p=document.createElement('p');p.textContent='Nenhuma ferramenta encontrada. Tente outro termo de busca.';list.append(p)}
dialog.querySelectorAll('[data-filter]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.filter===filter)))}
function buildDrawer(){if(dialog)return;dialog=document.createElement('dialog');dialog.id='rafNavigationDialog';dialog.className='raf-navigation-dialog';dialog.setAttribute('aria-label','Navegar pelo RAF Suite');dialog.innerHTML='<div class="raf-nav-head"><div><strong>RAF Suite</strong><small id="rafNavContext"></small></div><button type="button" class="raf-nav-close" aria-label="Fechar navegação">×</button></div><div class="raf-nav-search"><input type="search" aria-label="Buscar sistema" placeholder="Buscar ferramenta, atividade ou portal..." autocomplete="off"><kbd>Ctrl K</kbd></div><div class="raf-nav-filters" aria-label="Categorias"></div><div class="raf-nav-list"></div><a class="raf-nav-hub">Abrir central completa <span aria-hidden="true">→</span></a>';document.body.append(dialog);query=dialog.querySelector('input');list=dialog.querySelector('.raf-nav-list');const filters=dialog.querySelector('.raf-nav-filters');for(const f of Object.keys(categories)){const b=document.createElement('button');b.type='button';b.dataset.filter=f;b.setAttribute('aria-pressed','false');b.textContent=({todos:'Todos',favoritos:'Favoritos',recentes:'Recentes',interno:'Internos',publico:'Públicos',externo:'Externos'})[f];b.onclick=()=>{filter=f;query.value='';renderDrawer()};filters.append(b)}
dialog.querySelector('.raf-nav-hub').href=new URL('suite.html',root).href;dialog.querySelector('.raf-nav-close').onclick=()=>dialog.close();dialog.addEventListener('close',()=>{previous?.focus({preventScroll:true})});dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()}});query.addEventListener('input',renderDrawer);query.addEventListener('keydown',e=>{if(e.key==='Enter'){const a=list.querySelector('a');if(a){e.preventDefault();a.click()}}});window.addEventListener('raf-navigation-change',renderDrawer);window.addEventListener('storage',renderDrawer)}
function open(){if(document.documentElement.dataset.rafAuth==='pending')return;buildDrawer();if(dialog.open)return;previous=document.activeElement;filter='todos';query.value='';dialog.querySelector('#rafNavContext').textContent=map.get(current())?.name||'Central de navegação';renderDrawer();dialog.showModal();query.focus()}
function init(){if(pageIsSuite)return;const id=current();if(id)record(id);window.addEventListener('hashchange',()=>{const id=current();if(id)record(id)});
const basePath=location.pathname.slice(root.pathname.length);
const choose={
 'index.html':'.raf-root-home','':'.raf-root-home','prazos/':'.raf-brand-link','prazos/index.html':'.raf-brand-link',
 'agenda.html':'.raf-return-home','agenda-dezembro.html':'.sidebar a[href="./index.html"]',
 'pauta.html':'.raf-return-home','pauta-publica.html':'header a[href="./index.html"]','pauta-arquivo.html':'header .header-controls',
 'central/':'.raf-return-home','central/index.html':'.raf-return-home','serventia/':'header a[href="../"]','serventia/index.html':'header a[href="../"]',
 'procedimentos/':'header a[href="../"]','procedimentos/index.html':'header a[href="../"]','manual.html':'#rafManualBack','acompanhamento.html':'.raf-return-home','login.html':'.public-return'
};
const target=document.querySelector(choose[basePath]||'header');if(!target)return;
launch=document.createElement('a');launch.href=new URL('suite.html',root).href;launch.className='raf-nav-launch';launch.setAttribute('aria-label','Abrir menu RAF Suite');launch.setAttribute('title','RAF Suite — navegar entre sistemas (Ctrl+K)');launch.setAttribute('aria-haspopup','dialog');launch.append(icon('grid'));const label=document.createElement('span');label.textContent='RAF Suite';launch.append(label);
if(target.matches('a')&&!target.matches('.raf-brand-link,#rafManualBack,.public-return')){if(target.classList.contains('raf-return-home'))launch.classList.add('raf-return-home');target.replaceWith(launch)}else if(target.matches('a'))target.after(launch);else target.prepend(launch);
const strip=launch.closest('.raf-return-nav');
if(strip){const extras=[...strip.children].filter(n=>n.matches('a')&&n!==launch);if(extras.length){const more=document.createElement('details');more.className='raf-nav-more';const summary=document.createElement('summary');summary.textContent='Atalhos deste módulo';const box=document.createElement('div');extras.forEach(a=>box.append(a));more.append(summary,box);strip.append(more)}}
launch.addEventListener('click',e=>{if(!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey&&e.button===0){e.preventDefault();open()}});
document.addEventListener('keydown',e=>{if(!(e.ctrlKey||e.metaKey)||e.key.toLowerCase()!=='k'||e.altKey||e.shiftKey)return;if(dialog?.open){e.preventDefault();e.stopImmediatePropagation();dialog.close();return}if(document.querySelector('dialog[open]')||document.documentElement.dataset.rafAuth==='pending')return;e.preventDefault();e.stopImmediatePropagation();open()},true);
// Keep the legacy workspace and its tool-specific search, but make the central easy to find.
if(basePath===''||basePath==='index.html'){
 function addCentral(){const hero=document.querySelector('.raf-ux-hero');if(hero&&!hero.querySelector('.raf-nav-central-cta')){const a=document.createElement('a');a.href=new URL('suite.html',root).href;a.className='raf-nav-central-cta';a.append(icon('grid'),document.createTextNode(' Acessar central RAF Suite'),icon('arrow'));hero.append(a)}}addCentral();setTimeout(addCentral,100);
}
}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',init,{once:true});else init();
})();
