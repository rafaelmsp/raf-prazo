'use strict';
(function(){
const root='assets/pauta-premium/',bindings={upload:'importar',originalPDF:'pdf',vaultSave:'backup',vaultOpen:'restaurar',add:'adicionar',save:'exportar',restore:'processos',csv:'baixar',undo:'desfazer',clearMarks:'checklist',clearAll:'lixeira',compare:'comparar',cert:'certidao',redo:'refazer',settings:'configuracao',cloudPublish:'importar',cloudOpen:'processos',cloudSync:'sincronizar',copy:'copiar',clearSelection:'selecao',nextTop:'conferencia',reportTop:'relatorio',focusMode:'expandir',visualGallery:'info',emptyUpload:'pdf',emptyOnline:'sincronizar'};
function art(node,name){if(!node)return;node.classList.add('pauta-icon');node.style.setProperty('--tool-art','url("'+new URL(root+name+'.webp',document.baseURI).href+'")')}
for(const [id,asset] of Object.entries(bindings))art(document.getElementById(id),asset);
art(document.querySelector('#cloudBar > strong'),'sincronizar');art(document.querySelector('button[onclick="reportOpen()"]'),'imprimir');
const links=document.querySelectorAll('.raf-return-nav a');['inicio','processos','agenda','editar','agenda','conferencia'].forEach((a,i)=>art(links[i],a));
$('emptyUpload').onclick=()=>$('upload').click();
$('emptyOnline').onclick=()=>{if($('cloudOpen').disabled){$('cloudSync').click();return}$('cloudOpen').click()};
$('visualGallery').onclick=async()=>{const d=modal('Acervo visual · RAF Pauta PRO 3.0');d.setAttribute('aria-label','Acervo visual');d.style.width='min(960px,94vw)';const g=document.createElement('div');g.className='art-gallery';d.append(el('p','Artes originais recortadas dos mosaicos e otimizadas para a interface.'));d.append(g);try{const resp=await fetch(root+'manifest.json');if(!resp.ok)throw Error();const m=await resp.json();for(const a of m.assets){if(!/^[a-z0-9-]+\.webp$/.test(a.path))continue;const fig=document.createElement('figure'),im=new Image();im.loading='lazy';im.alt='';im.src=root+a.path;fig.append(im,el('figcaption',a.path.replace('.webp','').replaceAll('-',' ')));g.append(fig)}}catch{g.textContent='Acervo indisponível.'}d.addEventListener('close',()=>{d.style.width='';d.removeAttribute('aria-label')},{once:true})};
})();
