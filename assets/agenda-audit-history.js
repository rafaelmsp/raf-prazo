'use strict';
(function(){
const files=()=>window.RAFAuditFiles, cloud=()=>window.RAFAuditCloud;
const entries=()=>state.auditReportHistory||[];
function validEntry(x){
 return typeof x?.title==='string'&&x.title.length<=255&&Number.isFinite(Date.parse(x.at))&&
 Number.isSafeInteger(x.count)&&x.count>0&&files().valid(x.snapshot)&&
 (x.original==null||files().valid(x.original));
}
async function stage(rows){
 const groups=new Map(), next=entries().slice(), created=[];
 for(const r of rows){const k=r.excelLayout||'';if(!groups.has(k))groups.set(k,[]);groups.get(k).push(r);}
 try{
  for(const [key,group] of groups){
   const layout=state.auditExcelLayouts?.[key]||null, original=layout?.original||null;
   const data=JSON.stringify({v:1,rows:group,layout,key});
   const hash=await files().digest(new Blob([data]));
   if(next.some(x=>x.snapshot.sha256===hash))continue;
   const snapshot=await files().store(new File([data],'auditoria.json',{type:'application/json'}));
   created.push(snapshot.id);
   next.push({title:original?.name||'Auditoria sem arquivo original',at:now(),count:group.length,original,snapshot});
  }
  return {next,rollback:()=>Promise.allSettled(created.map(id=>files().remove(id)))};
 }catch(e){await Promise.allSettled(created.map(id=>files().remove(id)));throw e;}
}
async function load(m){
 let blob=await files().get(m);if(!blob)blob=await cloud().retrieve(m);
 return blob;
}
function show(){
 const history=entries();
 const dlg=document.createElement('dialog');dlg.className='aud-bulk-dialog aud-original-dialog';
 const el=(tag,label)=>{const n=document.createElement(tag);n.textContent=label;return n;};
 const button=(label,fn)=>{const b=el('button',label);b.type='button';b.className='btn';b.onclick=fn;return b;};
 dlg.append(el('h2','Histórico de auditorias'));
 dlg.append(el('p',history.length?'Reabra uma conferência ou baixe o arquivo original. Limpar a tabela não apaga este histórico.':'As auditorias ficam aqui quando você limpa a tabela ou atualiza registros com outro arquivo.'));
 for(const x of history.filter(validEntry).slice().reverse()){
  const p=el('div','');p.className='row wrap';
  p.append(el('strong',x.title+' · '+new Date(x.at).toLocaleString('pt-BR')+' · '+x.count+' registros'));
  p.append(button('Reabrir conferência',async e=>{
   const b=e.currentTarget;b.disabled=true;
   try{
    const ownerState=state;
    const v=JSON.parse(await (await load(x.snapshot)).text());
    if(v?.v!==1||!Array.isArray(v.rows)||v.rows.length!==x.count||typeof v.key!=='string'||
       (v.layout&&v.layout.original?.id!==x.original?.id))throw Error('Conferência inválida.');
    if(state!==ownerState)throw Error('A sessão mudou. Abra o histórico novamente.');
    const old=state, layouts=v.key&&v.layout?{[v.key]:v.layout}:{};
    const candidate={...old,audits:v.rows,auditExcelLayouts:layouts,prefs:{...old.prefs,auditExcelLayout:v.key||null,auditLastId:null,auditUndoId:null,auditUndoIds:[]},log:old.log.slice()};
    if(!validate(candidate))throw Error('Registros históricos inválidos.');
    const staged=await stage(old.audits);
    if(state!==old){await staged.rollback();throw Error('A sessão mudou. Abra o histórico novamente.');}
    state={...candidate,auditReportHistory:staged.next};
    save('Auditoria reaberta do histórico',x.title);
    if(!storageOK){state=old;await staged.rollback();throw Error('Não foi possível salvar a conferência aberta.');}
    dlg.close();window.RAFAuditGrid.refresh();toast('Conferência reaberta. A auditoria anterior foi preservada.');
   }catch(err){toast(err.message);}finally{b.disabled=false;}
  }));
  if(x.original)p.append(button('Baixar original',async e=>{const b=e.currentTarget;b.disabled=true;try{files().download(x.original,await load(x.original));}catch(err){toast(err.message);}finally{b.disabled=false;}}));
  dlg.append(p);
 }
 dlg.append(button('Fechar',()=>dlg.close()));
 dlg.addEventListener('close',()=>dlg.remove(),{once:true});document.body.append(dlg);dlg.showModal();
}
window.RAFAuditHistory=Object.freeze({stage,show,validEntry});
})();
