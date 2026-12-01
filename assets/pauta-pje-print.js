/* RAF Pauta — visualização e impressão em padrão PJe */
(function(){
'use strict';
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const crestDefault='https://upload.wikimedia.org/wikipedia/commons/b/bf/Coat_of_arms_of_Brazil.svg';
let crest=crestDefault;try{crest=localStorage.getItem('raf-pje-crest-v1')||crestDefault}catch(e){}
const columns=['Data','Processo','Órgão julgador','Partes','Classe','Tipo de audiência','Sala','Situação'];
const key=r=>{const s=String(r.v[0]||'');const m=s.match(/(\d{2})\/(\d{2})\/(\d{2,4})\s+(\d{2}:\d{2})/);return m?(m[3].length===2?'20'+m[3]:m[3])+m[2]+m[1]+m[4]:s};
function open(){
 const d=modal('Visualizar pauta — padrão PJe');d.classList.add('report-dialog');
 const panel=el('div','');panel.className='report-options';d.append(panel);
 function select(label,opts){const l=el('label',label),s=document.createElement('select');opts.forEach(([v,t])=>s.add(new Option(t,v)));l.append(s);panel.append(l);return s}
 function check(label,initial){const l=el('label',''),c=document.createElement('input');c.type='checkbox';c.checked=initial;l.className='report-check';l.append(c,document.createTextNode(label));panel.append(l);return c}
 const names=[...new Set(rows.map(r=>String(r.v[6]||'Sem sala')))].sort((a,b)=>a.localeCompare(b,'pt-BR',{numeric:true}));
 const room=select('Sala',[['','Todas as salas'],...names.map(n=>[n,n])]);
 const layout=select('Organização',[['general','Ordem cronológica'],['group','Separar por sala']]);
 const status=select('Recorte',[['confirmed','Somente consta na pauta'],['all','Todos os registros importados'],['active','Excluir apenas retirados e fora da pauta']]);
 const docs=check('Exibir CPF/CNPJ (uso autorizado)',true),symbol=check('Exibir Brasão Nacional (uso autorizado)',true);
 const crestLabel=el('label','Brasão personalizado (PNG, JPG ou WebP)');const crestInput=document.createElement('input');crestInput.type='file';crestInput.accept='image/png,image/jpeg,image/webp';crestLabel.append(crestInput);panel.append(crestLabel);crestInput.onchange=async()=>{const f=crestInput.files[0];if(!f)return;if(!['image/png','image/jpeg','image/webp'].includes(f.type)||f.size>2000000){alert('Selecione uma imagem PNG, JPG ou WebP de até 2 MB.');return}try{const data=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(f)});const im=new Image();im.src=data;await im.decode();crest=data;try{localStorage.setItem('raf-pje-crest-v1',data)}catch(e){alert('Imagem carregada nesta sessão, mas não foi possível salvar a preferência.')}refresh()}catch(e){alert('Não foi possível abrir a imagem.')}};
 const info=el('p','');d.append(info);
 const frame=document.createElement('iframe');frame.className='report-preview';frame.title='Prévia da pauta para impressão';d.append(frame);
 const warning=el('p','');d.append(warning);
 const selectRows=()=>rows.filter(r=>(!room.value||String(r.v[6]||'Sem sala')===room.value)&&(status.value==='all'||(status.value==='confirmed'?r.s===1:![3,4].includes(r.s)))).slice().sort((a,b)=>key(a).localeCompare(key(b)));
 function build(list,group){
 const dates=[...new Set(list.map(r=>String(r.v[0]||'').split(' ')[0]))].sort((a,b)=>key({v:[a+' 00:00']}).localeCompare(key({v:[b+' 00:00']})));
 const groups=group?[...new Set(list.map(r=>String(r.v[6]||'Sem sala')))].sort((a,b)=>a.localeCompare(b,'pt-BR',{numeric:true})).map(n=>[n,list.filter(r=>String(r.v[6]||'Sem sala')===n)]):[[room.value,list]];
 const emitted=new Date().toLocaleString('pt-BR');
 const sections=groups.map(([name,items])=>'<section><header><div class="brand">'+(symbol.checked?'<img src="'+esc(crest)+'" alt="Brasão Nacional" referrerpolicy="no-referrer">':'')+'<div>Processo Judicial Eletrônico<br>Pauta de Audiência'+(name?' — '+esc(name):'')+'</div></div><small>Emitido em: '+esc(emitted)+'</small></header><div class="criteria">Todas as expressões:<br>Data inicial: '+esc(dates[0]||'Não informada')+'<br>Data final: '+esc(dates[dates.length-1]||'Não informada')+'<br>Classificado por: Data crescente'+(name?'<br>Sala: '+esc(name):'')+'</div><table><colgroup>'+[8.6,13.3,22,22,7.6,7.6,7.6,11.3].map(w=>'<col style="width:'+w+'%">').join('')+'</colgroup><thead><tr>'+columns.map(c=>'<th>'+c+'</th>').join('')+'</tr></thead><tbody>'+items.map(r=>'<tr>'+columns.map((_,i)=>'<td'+(i===3?' class="parties"':'')+'>'+esc(docs.checked?String(r.v[i]??''):maskText(String(r.v[i]??'')))+'</td>').join('')+'</tr>').join('')+'</tbody></table></section>').join('');
 return '<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>Pauta RAF — '+esc(room.value||'Geral')+'</title><style>@page{size:A4 landscape;margin:14mm 10mm 16mm 20mm;@bottom-center{content:counter(page);font:10pt Arial}}*{box-sizing:border-box}body{margin:0;background:white;color:black;font:8pt Arial,sans-serif}section+section{break-before:page}header{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:1px solid #333;padding-bottom:2mm;margin-bottom:2mm}.brand{display:flex;align-items:center;gap:2mm;font-size:15pt;line-height:1.4}.brand img{width:22mm;height:24mm;object-fit:contain}small{font-size:7pt}.notice{font-size:7pt;margin:1mm 0 2mm}.criteria{line-height:1.45;margin:2mm 0 4mm}table{border-collapse:collapse;width:100%;table-layout:fixed;font-size:8pt}thead{display:table-header-group}th,td{border:1px solid #222;padding:1.5mm 1mm;vertical-align:top;white-space:pre-wrap;overflow-wrap:anywhere;text-align:center;line-height:1.12}th{background:#e5e5e5;font-weight:normal;vertical-align:middle}td.parties{text-align:left}tr{break-inside:avoid;page-break-inside:avoid}footer{margin-top:8mm;border-top:1px solid #aaa;padding-top:2mm;font-size:7pt}*{print-color-adjust:exact;-webkit-print-color-adjust:exact}@media screen{body{padding:16px;min-width:760px}}</style></head><body>'+sections+'</body></html>';
 }
 function refresh(){const list=selectRows();const pending=list.filter(r=>r.s!==1).length;info.textContent=list.length+' audiência(s) no recorte. Datas e situação conforme importação.';warning.textContent=pending?'Atenção: '+pending+' registro(s) deste recorte não estão classificados como Consta na pauta. A emissão não altera a pauta oficial.':'';frame.srcdoc=build(list,layout.value==='group');print.disabled=!list.length;download.disabled=!list.length}
 async function printCurrent(){const doc=frame.contentDocument; if(!doc)return; const imgs=[...doc.images];await Promise.all(imgs.map(i=>i.decode().catch(()=>{})));if(symbol.checked&&imgs.some(i=>!i.naturalWidth)){alert('Brasão indisponível. Verifique a conexão ou desmarque a opção antes de imprimir.');return}frame.contentWindow.focus();frame.contentWindow.print()}
 const print=action(d,'Imprimir / salvar PDF',printCurrent);print.className='primary';
 const download=action(d,'Salvar HTML da pauta',()=>dl('Pauta-RAF-'+(room.value||'Geral').replace(/[^a-zA-Z0-9_-]/g,'-')+'.html',build(selectRows(),layout.value==='group'),'text/html;charset=utf-8'));
 panel.addEventListener('change',refresh);refresh();
}
const top=document.getElementById('reportTop');if(top&&!document.getElementById('pjePreview')){const b=el('button','Visualizar pauta por sala');b.id='pjePreview';b.type='button';b.onclick=open;top.before(b);top.onclick=open;top.textContent='▤ Gerar PDF (PJe)';}
})();