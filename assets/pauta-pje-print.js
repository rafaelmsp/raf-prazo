/* RAF Pauta — visualização e impressão em padrão PJe */
(function(){
'use strict';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const crestDefault=new URL('assets/brasao-nacional.png',document.baseURI).href;
let crest=crestDefault;try{crest=localStorage.getItem('raf-pje-crest-v2')||crestDefault}catch(e){}
const columns=['Data','Processo','Órgão julgador','Partes','Classe','Tipo de audiência','Sala','Situação'];
const key=r=>{const s=String(r.v[0]||'');const m=s.match(/(\d{2})\/(\d{2})\/(\d{2,4})\s+(\d{2}:\d{2})/);return m?(m[3].length===2?'20'+m[3]:m[3])+m[2]+m[1]+m[4]:s};
function open(){
 const d=modal('Visualizar pauta — padrão PJe');d.classList.add('report-dialog','pje-viewer');
 d.style.cssText='width:min(1280px,96vw);max-width:96vw;max-height:94vh;box-sizing:border-box;';
 const viewerStyle=el('style','');viewerStyle.textContent='#proDialog.pje-viewer .pje-toolbar{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin:8px 0;padding:6px;border:1px solid #cbd5e1;border-radius:8px;background:#eef3f8;color:#18314e}#proDialog.pje-viewer .pje-toolbar button{padding:6px 10px}#proDialog.pje-viewer .pje-toolbar output{min-width:52px;text-align:center;font-weight:700}#proDialog.pje-viewer .report-preview{display:block;width:100%;height:56vh;min-height:220px;box-sizing:border-box}#proDialog.pje-viewer.pje-max{position:fixed!important;inset:0!important;margin:0!important;width:100vw!important;max-width:none!important;height:100dvh!important;max-height:none!important;border-radius:0!important;display:flex;flex-direction:column;overflow:auto;padding:12px!important}#proDialog.pje-viewer.pje-max .report-preview{flex:1 0 220px;height:auto;min-height:220px}#proDialog.pje-viewer.pje-max .report-options{flex:none}';d.append(viewerStyle);
 const panel=el('div','');panel.className='report-options';d.append(panel);
 function select(label,opts){const l=el('label',label),s=document.createElement('select');opts.forEach(([v,t])=>s.add(new Option(t,v)));l.append(s);panel.append(l);return s}
 function check(label,initial){const l=el('label',''),c=document.createElement('input');c.type='checkbox';c.checked=initial;l.className='report-check';l.append(c,document.createTextNode(label));panel.append(l);return c}
 const names=[...new Set(rows.map(r=>String(r.v[6]||'Sem sala')))].sort((a,b)=>a.localeCompare(b,'pt-BR',{numeric:true}));
 const room=select('Sala',[['','Todas as salas'],...names.map(n=>[n,n])]);
 const layout=select('Organização',[['general','Ordem cronológica'],['group','Separar por sala']]);
 const status=select('Recorte',[['confirmed','Somente consta na pauta'],['all','Todos os registros importados'],['active','Excluir apenas retirados e fora da pauta']]);
 const docs=check('Exibir CPF/CNPJ (uso autorizado)',true),symbol=check('Exibir Brasão Nacional (uso autorizado)',true);
 const crestLabel=el('label','Brasão personalizado (PNG, JPG ou WebP)');const crestInput=document.createElement('input');crestInput.type='file';crestInput.accept='image/png,image/jpeg,image/webp';crestLabel.append(crestInput);panel.append(crestLabel);crestInput.onchange=async()=>{const f=crestInput.files[0];if(!f)return;if(!['image/png','image/jpeg','image/webp'].includes(f.type)||f.size>2000000){alert('Selecione uma imagem PNG, JPG ou WebP de até 2 MB.');return}try{const data=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(f)});const im=new Image();im.src=data;await im.decode();crest=data;try{localStorage.setItem('raf-pje-crest-v2',data)}catch(e){alert('Imagem carregada nesta sessão, mas não foi possível salvar a preferência.')}refresh()}catch(e){alert('Não foi possível abrir a imagem.')}};
 const info=el('p','');d.append(info);
 const frame=document.createElement('iframe');frame.className='report-preview';frame.title='Prévia da pauta para impressão';d.append(frame);
 const warning=el('p','');d.append(warning);
 const toolbar=el('div','');toolbar.className='pje-toolbar';frame.before(toolbar);
 let zoomMode='fit',zoom=1;
 function toolButton(label,fn){const b=el('button',label);b.type='button';b.onclick=fn;toolbar.append(b);return b}
 const minus=toolButton('−',()=>{zoomMode='manual';zoom=Math.max(.25,zoom-.1);applyZoom()});minus.title='Reduzir zoom';
 const zoomLabel=document.createElement('output');toolbar.append(zoomLabel);
 const plus=toolButton('+',()=>{zoomMode='manual';zoom=Math.min(2,zoom+.1);applyZoom()});plus.title='Aumentar zoom';
 toolButton('Ajustar largura',()=>{zoomMode='fit';applyZoom()});
 toolButton('Página inteira',()=>{zoomMode='page';applyZoom()});
 toolButton('100%',()=>{zoomMode='manual';zoom=1;applyZoom()});
 const max=toolButton('⛶ Maximizar',()=>{const active=d.classList.toggle('pje-max');max.textContent=active?'↙ Restaurar':'⛶ Maximizar';max.setAttribute('aria-pressed',String(active));requestAnimationFrame(applyZoom)});max.setAttribute('aria-pressed','false');
 function applyZoom(){
  if(!ready)return;const doc=frame.contentDocument;if(!doc)return;
  const width=297*96/25.4,height=210*96/25.4;
  if(zoomMode==='fit')zoom=Math.min(1.5,Math.max(.25,(frame.clientWidth-40)/width));
  if(zoomMode==='page')zoom=Math.min(1.5,Math.max(.25,Math.min((frame.clientWidth-40)/width,(frame.clientHeight-28)/height)));
  doc.documentElement.style.setProperty('--preview-zoom',String(zoom));
  zoomLabel.textContent=Math.round(zoom*100)+'%';
 }
 const observer=new ResizeObserver(()=>applyZoom());observer.observe(frame);
 d.addEventListener('close',()=>{observer.disconnect();d.classList.remove('pje-max','pje-viewer');d.style.cssText='';},{once:true});

 const selectRows=()=>rows.filter(r=>(!room.value||String(r.v[6]||'Sem sala')===room.value)&&(status.value==='all'||(!pjeCancelled(r.v[7])&&(status.value==='confirmed'?r.s===1:![3,4].includes(r.s))))).slice().sort((a,b)=>key(a).localeCompare(key(b)));
 function build(list,group){
 const dates=[...new Set(list.map(r=>String(r.v[0]||'').split(' ')[0]))].sort((a,b)=>key({v:[a+' 00:00']}).localeCompare(key({v:[b+' 00:00']})));
 const groups=group?[...new Set(list.map(r=>String(r.v[6]||'Sem sala')))].sort((a,b)=>a.localeCompare(b,'pt-BR',{numeric:true})).map(n=>[n,list.filter(r=>String(r.v[6]||'Sem sala')===n)]):[[room.value,list]];
 const emitted=new Date().toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit'}).replace(',','');
 const fullDate=v=>String(v||'Não informada').replace(/^(\d{2}\/\d{2}\/)\d{2}$/,m=>m.slice(0,-2)+'20'+m.slice(-2));
 const cellText=(r,i)=>{let v=String(r.v[i]??'');if(!docs.checked)v=maskText(v);if(i===3)return v.replace(/\s+X\s+/g,'\nX\n');if(i===1)return v.replace(/^(\d{7}-)(\d{2}\.\d{4}\.\d\.\d{2}\.\d{4})$/,'$1\n$2');if(i===4&&v.normalize('NFD').replace(/[\u0300-\u036f\s]/g,'').toUpperCase()==='PROCEDIMENTODOJUIZADOESPECIALCIVEL(436)')return 'PROCEDIME\nNTO DO\nJUIZADO\nESPECIAL\nCÍVEL (436)';return v;};
 const sections=groups.map(([name,items])=>'<section><header><div class="brand">'+(symbol.checked?'<img src="'+esc(crest)+'" alt="Brasão Nacional" referrerpolicy="no-referrer">':'')+'<div>Processo Judicial Eletrônico<br>Pauta de Audiência</div></div><small>Emitido em: '+esc(emitted)+'</small></header><div class="criteria">Todas as expressões:<br>Data maior &#39;'+esc(fullDate(dates[0]))+'&#39;<br>Data final menor &#39;'+esc(fullDate(dates[dates.length-1]))+'&#39;<br>Classificado por: Data crescente'+'</div><table><colgroup>'+[64.46,100.27,164.72,164.72,57.30,57.30,57.29,85.94].map(w=>'<col style="width:'+w+'pt">').join('')+'</colgroup><thead><tr>'+columns.map(c=>'<th>'+c+'</th>').join('')+'</tr></thead><tbody>'+items.map(r=>'<tr>'+columns.map((_,i)=>'<td'+(i===3?' class="parties"':'')+'>'+esc(cellText(r,i))+'</td>').join('')+'</tr>').join('')+'</tbody></table></section>').join('');
 return '<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>Pauta RAF — '+esc(room.value||'Geral')+'</title><style>@page{size:A4 landscape;margin:0}*{box-sizing:border-box;print-color-adjust:exact;-webkit-print-color-adjust:exact}html,body{margin:0;padding:0;background:white;color:#000;font:8pt Helvetica,Arial,sans-serif}section.sheet-page{position:relative;width:841.89pt;height:594.9pt;background:#fff;break-after:page;page-break-after:always}section.sheet-page:last-child{break-after:auto;page-break-after:auto}.sheet-page header{position:absolute;left:60pt;right:29.89pt;top:40pt;height:70.47pt;border-bottom:.5pt solid #000}.continuation-page header{border-bottom:0}.brand{position:absolute;left:2pt;top:2pt;display:flex;align-items:flex-start;gap:4pt;font-size:14pt;line-height:21pt}.brand img{width:60.83pt;height:66.22pt;object-fit:contain}.brand div{padding-top:7pt}header small{position:absolute;top:0;right:2pt;font-size:7pt;line-height:12pt}.sheet-page .criteria{position:absolute;top:117.5pt;left:60pt;right:29.89pt;font-size:8pt;line-height:12pt}.sheet-page table{position:absolute;top:177.22pt;left:60pt;width:752pt;table-layout:fixed;border-collapse:collapse;font:8pt/8pt Helvetica,Arial,sans-serif}.sheet-page.continuation-page table{top:128.22pt}thead{display:table-header-group}th,td{border:.5pt solid #000;padding:2.75pt 3pt;vertical-align:top;white-space:pre-wrap;overflow-wrap:anywhere;text-align:center;line-height:8pt;font-weight:normal}th{background:#e6e6e6;height:20pt;padding:1.75pt 3pt}td.parties{text-align:left}td:nth-child(1){white-space:nowrap}td:nth-child(2){overflow-wrap:anywhere}td:nth-child(5){overflow-wrap:anywhere}tr{break-inside:avoid;page-break-inside:avoid}.sheet-page .page-footer{position:absolute;left:60pt;right:29.89pt;top:549.5pt;height:24pt;border-top:1pt solid #aaa;text-align:center;padding-top:4pt;font:12pt/14pt Helvetica,Arial,sans-serif;color:#000}@media print{html,body{width:841.89pt;margin:0;padding:0}.sheet-page{margin:0;box-shadow:none;zoom:1!important}}@media screen{body{background:#e2e8f0;padding:12px;min-width:0}.sheet-page{zoom:var(--preview-zoom,1);margin:0 auto 12px;box-shadow:0 1px 6px #0003}}</style></head><body>'+sections+'</body></html>';
 }
 let generation=0,ready=false;
 function paginate(doc){
  const originals=Array.from(doc.body.querySelectorAll('section'));
  doc.body.replaceChildren();
  let pageNo=0;
  for(const original of originals){
   const sourceTable=original.querySelector('table');
   const sourceRows=Array.from(sourceTable.tBodies[0].rows);
   let page,table,body,footer;
   function newPage(){
    page=doc.createElement('section');page.className='sheet-page';
    page.append(original.querySelector('header').cloneNode(true));
    if(pageNo===0)page.append(original.querySelector('.criteria').cloneNode(true));
    else page.classList.add('continuation-page');
    table=sourceTable.cloneNode(true);body=table.tBodies[0];body.replaceChildren();page.append(table);
    footer=doc.createElement('div');footer.className='page-footer';footer.textContent=String(++pageNo);page.append(footer);
    doc.body.append(page);
   }
   function fits(){const p=page.getBoundingClientRect();return table.getBoundingClientRect().bottom<=p.top+p.height*(515.22/594.9)+0.1;}
   newPage();
   for(const sourceRow of sourceRows){
    const row=sourceRow.cloneNode(true);body.append(row);
    if(!fits()){
     row.remove();
     if(body.rows.length===0)throw Error('Uma audiência contém texto demais para uma página A4.');
     newPage();body.append(row);
     if(!fits())throw Error('Uma audiência contém texto demais para uma página A4.');
    }
   }
  }
 }
 function refresh(){
  const token=++generation,list=selectRows();ready=false;print.disabled=true;download.disabled=true;
  const pending=list.filter(r=>r.s!==1).length;
  info.textContent=list.length+' audiência(s) no recorte. Datas e situação conforme importação.';
  warning.textContent=pending?'Atenção: '+pending+' registro(s) deste recorte não estão classificados como Consta na pauta. A emissão não altera a pauta oficial.':'';
  frame.onload=async()=>{
   if(token!==generation)return;
   try{
    const doc=frame.contentDocument;
    await Promise.all(Array.from(doc.images).map(i=>i.decode().catch(()=>{})));
    if(doc.fonts)await doc.fonts.ready;
    if(token!==generation)return;
    paginate(doc);
    ready=true;applyZoom();print.disabled=!list.length;download.disabled=!list.length;
    info.textContent=list.length+' audiência(s) · '+doc.querySelectorAll('.sheet-page').length+' página(s).';
   }catch(e){if(token===generation)warning.textContent='Não foi possível paginar: '+e.message;}
  };
  frame.srcdoc=build(list,layout.value==='group');
 }
 async function printCurrent(){if(!ready)return;const doc=frame.contentDocument;if(!doc)return;const imgs=[...doc.images];await Promise.all(imgs.map(i=>i.decode().catch(()=>{})));if(symbol.checked&&imgs.some(i=>!i.naturalWidth)){alert('Brasão indisponível. Verifique a conexão ou desmarque a opção antes de imprimir.');return}frame.contentWindow.focus();frame.contentWindow.print()}
 const print=action(d,'Imprimir / salvar PDF',printCurrent);print.className='primary';
 const download=action(d,'Salvar HTML da pauta',()=>{if(ready)dl('Pauta-RAF-'+(room.value||'Geral').replace(/[^a-zA-Z0-9_-]/g,'-')+'.html','<!doctype html>'+frame.contentDocument.documentElement.outerHTML,'text/html;charset=utf-8')});
 panel.addEventListener('change',refresh);refresh();
}
const top=document.getElementById('reportTop');if(top&&!document.getElementById('pjePreview')){const b=el('button','Visualizar pauta por sala');b.id='pjePreview';b.type='button';b.onclick=open;top.before(b);top.onclick=open;top.textContent='▤ Gerar PDF (PJe)';}
})();