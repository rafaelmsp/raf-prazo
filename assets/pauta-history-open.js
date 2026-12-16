'use strict';
(function(){
const H=window.RAFPautaHistory,params=new URLSearchParams(location.search),w=params.get('work'),h=params.get('aud'),version=params.get('version'),saved=params.get('saved');
const host=document.getElementById('archiveHost');
let started=false;
async function load(){
 if(started)return;started=true;
 try{
  if(!H.date(w)||!H.date(h)||!saved||!Number.isFinite(Date.parse(saved)))throw Error('Datas ou versão do arquivo inválidas. Abra novamente pelo histórico.');
  document.getElementById('backHistory').href='./agenda.html?history=1&day='+encodeURIComponent(w);
  const x=version?await H.version(version):await H.archive(w,h);
  if(!x||x.work_date!==w||x.hearing_date!==h||x.saved_at!==saved)throw Error('O arquivo mudou ou não está disponível. Volte ao histórico e abra a versão desejada.');
  window.RAFPautaArchiveView.open(x,true);
 }catch(e){host.textContent=e.message;}
}
document.addEventListener('raf-suite-ready',load);
if(document.documentElement.dataset.rafAuth==='ready')void load();
window.addEventListener('raf-account-logout',()=>{host.replaceChildren();});
})();
