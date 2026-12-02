'use strict';
(function(){
const URL='https://ofzclrvndcsrevvyqufd.supabase.co/rest/v1/raf_pauta_retiradas_sync_v1',KEY='sb_publishable_zBlvKJqi0KDxCLnZBgM0Zg_pp28mfQ4';
let rows=[],loaded='',status='Consultando retiradas online…',seq=0,pending=false;
const relevant=()=>['agenda','calendario','retiradas','diario','relatorios'].includes(page);
const digits=x=>String(x||'').replace(/\D/g,'');
const cnj=x=>x.replace(/^(\d{7})(\d{2})(\d{4})(\d)(\d{2})(\d{4})$/,'$1-$2.$3.$4.$5.$6');
const localMatch=r=>state.removals.some(x=>digits(x.proc)===r.proc_digits&&x.aud===r.hearing_date&&(!r.room||x.room===r.room));
const daily=d=>rows.filter(x=>x.work_date===d);
const monthly=m=>rows.filter(x=>monthOf(x.hearing_date)===m);
function scope(){return page==='retiradas'&&filter.scope==='all'?'all':monthOf(selected);}
function current(){return loaded===scope();}
function verified(x){return x&&validDate(x.work_date)&&validDate(x.hearing_date)&&/^\d{20}$/.test(x.proc_digits)&&Number.isInteger(x.room)&&x.room>=0&&x.room<=99;}
function judge(r){const names=[...new Set(state.groups.filter(g=>g.aud===r.hearing_date&&g.room===r.room).map(g=>g.judge))];return names.length===1?names[0]:'Não informado na programação';}
function onlineOnly(xs){return xs.filter(r=>!localMatch(r));}
function count(xs){return {total:xs.length,extra:onlineOnly(xs).length,matched:xs.filter(localMatch).length};}
function filtered(){const q=filter.records.trim().toLowerCase();return rows.filter(r=>recordScope({work:r.work_date},'work')&&(!q||[cnj(r.proc_digits),r.proc_digits,fmt(r.hearing_date),fmt(r.work_date),judge(r),'Sala '+r.room,'RAF Pauta','retirado'].join(' ').toLowerCase().includes(q)));}
function card(){let xs=page==='retiradas'?filtered():page==='relatorios'?monthly(monthOf(selected)):daily(selected),c=count(xs),details=page==='retiradas';
let intro='<div class="row between wrap"><div><b>Retiradas sincronizadas · RAF Pauta</b><p class="small muted">'+esc(status)+'</p></div><span class="chip '+(current()?'green':'orange')+'">'+(current()?c.total+' online':'A verificar')+'</span></div>';
if(!current())return intro+'<p class="small muted">Os totais online não estão disponíveis para este recorte.</p>';
let totals='<p class="small muted">'+c.extra+' retirada(s) exclusiva(s) do RAF Pauta · '+c.matched+' já possuem registro manual correspondente.</p>';
if(!details)return intro+totals+'<div class="formactions">'+btn('Ver retiradas','nav','primary','data-page="retiradas"')+'</div>';
let listing=onlineOnly(xs);
return intro+totals+(listing.length?'<div class="scroll"><table><thead><tr><th>Processo</th><th>Registro online</th><th>Audiência</th><th>Sala / juiz(a) leigo(a)</th><th>Status</th></tr></thead><tbody>'+listing.map(r=>'<tr><td><b>'+esc(cnj(r.proc_digits))+'</b></td><td>'+fmt(r.work_date)+'</td><td>'+fmt(r.hearing_date)+'</td><td>'+esc((r.room?'Sala '+r.room:'Sala não informada')+' · '+judge(r))+'</td><td>'+chip('Retirado no RAF Pauta','red')+'</td></tr>').join('')+'</tbody></table></div>':'<p class="empty">Nenhuma retirada online adicional neste período.</p>')+'<p class="callout">A classificação é sincronizada após salvar a pauta online. Motivos, providências e anotações manuais não são inventados nem substituídos. Corrija a classificação no RAF Pauta enquanto a pauta correspondente estiver aberta. A baixa não é executada no PJe.</p><div class="formactions"><a href="./pauta.html" class="btn">Abrir RAF Pauta ↗</a><button class="btn" type="button" data-removal-refresh>Atualizar agora</button></div>';
}
function paint(){if(!relevant())return;const host=$('#main');if(!host)return;let target=$('#rafSyncRemovals');if(!target){target=document.createElement('section');target.id='rafSyncRemovals';target.className='panel raf-sync-removals';if(page==='agenda'){const anchor=host.querySelector('.cin-day-disclosure');if(anchor)anchor.after(target);else host.append(target);}else if(page==='retiradas'||page==='relatorios'){const head=host.querySelector('.head');if(head)head.after(target);else host.append(target);}else host.append(target);}target.innerHTML=card();if(page==='diario'||page==='relatorios'){const pre=host.querySelector('pre.report');if(pre)pre.textContent=page==='diario'?dailyText():monthText(monthOf(selected));}}
async function refresh(force=false){if(!relevant()||pending)return;const k=scope();if(!force&&loaded===k)return;const id=++seq;pending=true;if(loaded!==k){loaded='';rows=[];status='Consultando retiradas online…';paint();}try{const access=await RAFAccount.authorization();let result=[];for(let offset=0;offset<10000;offset+=500){let q=new URLSearchParams({select:'hearing_date,proc_digits,room,work_date',order:'work_date.desc,hearing_date.desc,proc_digits.asc,room.asc',limit:'500',offset:String(offset)});if(k!=='all'){const [a,b]=RAFPautaHistory.range(k);q.set('or','(and(work_date.gte.'+a+',work_date.lte.'+b+'),and(hearing_date.gte.'+a+',hearing_date.lte.'+b+'))');}const res=await fetch(URL+'?'+q,{headers:{apikey:KEY,Authorization:'Bearer '+access.token,Accept:'application/json'},cache:'no-store'});if(!res.ok)throw Error('HTTP '+res.status);const data=await res.json();RAFAccount.assertSession(access.version);if(!Array.isArray(data)||!data.every(verified))throw Error('Resposta inválida');result.push(...data);if(data.length<500)break;if(offset===9500)throw Error('Muitos registros; selecione um mês.');}if(id!==seq||scope()!==k)return;rows=result;loaded=k;status='Sincronizado com a pauta online';}catch(e){if(id!==seq)return;loaded='';rows=[];status='Sincronização indisponível · '+e.message;}finally{pending=false;if(id===seq){paint();if(scope()!==k&&relevant())void refresh();}}}
const baseRender=render;render=function(){baseRender();if(relevant()){paint();void refresh();}};
const baseDaily=dailyText;dailyText=function(d=selected){const base=baseDaily(d);if(!current()||scope()!=='all'&&scope()!==monthOf(d))return base+'\n\nRETIRADAS RAF PAUTA: sincronização não consultada para esta data.';let xs=daily(d),c=count(xs);return base+'\n\nRETIRADAS SINCRONIZADAS DO RAF PAUTA\n'+c.total+' online · '+c.matched+' com registro manual correspondente · '+c.extra+' adicionais (não somar duas vezes).\n'+(onlineOnly(xs).map(r=>cnj(r.proc_digits)+' | Audiência '+fmt(r.hearing_date)+' | '+(r.room?'Sala '+r.room:'Sala não informada')).join('\n')||'Sem registros adicionais.');};
const baseMonth=monthText;monthText=function(m){const base=baseMonth(m);if(!current()||scope()!=='all'&&scope()!==m)return base+'\n\nRETIRADAS RAF PAUTA: sincronização não consultada para este mês.';let c=count(monthly(m));return base+'\n\nRETIRADAS ONLINE (mês da audiência): '+c.total+' | Com registro manual: '+c.matched+' | Adicionais: '+c.extra;};
document.addEventListener('click',e=>{if(e.target.closest('[data-removal-refresh]'))void refresh(true)});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)void refresh(true)});
window.addEventListener('focus',()=>void refresh(true));
window.addEventListener('raf-account-logout',()=>{seq++;rows=[];loaded='';pending=false;status='Entre na conta RAF.';paint();});
document.addEventListener('raf-suite-ready',()=>void refresh(true));
setInterval(()=>{if(!document.hidden)void refresh(true)},15000);
render();
})();