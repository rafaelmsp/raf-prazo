'use strict';
(function(){
const A=window.RAFAccount,root=new URL('../',document.currentScript.src);
if(!A)return;
const routes=Object.freeze({manual:'manual.html',pauta:'pauta.html',agenda:'agenda.html',auditoria:'agenda.html?view=auditoria',historyPauta:'agenda.html?history=1',central:'central/',serventia:'serventia/',procedimentos:'procedimentos/'});
const labels={manual:'Manual do 2º JEC',pauta:'RAF Pauta PRO',agenda:'RAF Agenda',auditoria:'RAF Auditoria',historyPauta:'Histórico de conferências',central:'Central Operacional',serventia:'RAF Serventia',procedimentos:'RAF Procedimentos'};
const nav={navManual:'manual',navPautaPro:'pauta',navRafAgenda:'agenda',navRafAuditoria:'auditoria',navRafCentral:'central',navRafServentia:'serventia',navRafProcedimentos:'procedimentos'};
const protectedPaths=new Map([['manual.html','manual'],['pauta.html','pauta'],['agenda.html','agenda'],['agenda-dezembro.html','agenda'],['central/','central'],['central/index.html','central'],['serventia/','serventia'],['serventia/index.html','serventia'],['procedimentos/','procedimentos'],['procedimentos/index.html','procedimentos']]);
let modal,busy=false,checking=false,goal=null,returnFocus=null;
function safePath(value){try{const u=new URL(value,root);if(u.origin===root.origin&&u.pathname.startsWith(root.pathname)&&protectedPaths.has(u.pathname.slice(root.pathname.length)))return u.href}catch{}return null}
function build(){
 if(modal)return modal;
 modal=document.createElement('dialog');modal.id='rafLoginModal';modal.className='raf-auth-modal';modal.setAttribute('aria-labelledby','rafModalLoginTitle');
 modal.innerHTML='<div class="raf-auth-layout"><section class="raf-auth-visual"><img class="raf-auth-art" alt=""><div class="raf-auth-copy"><span>RAF SUITE · CENTRAL OPERACIONAL</span><strong>Seu trabalho, em um só lugar.</strong><p>Agenda, pauta, prazos, certidões, serventia e procedimentos.</p></div></section><section class="raf-auth-panel"><button type="button" id="rafModalClose" class="raf-auth-close" aria-label="Fechar janela de acesso">×</button><div class="raf-auth-brand"><img alt=""><span>RAF Suite</span></div><h2 id="rafModalLoginTitle">Entrar na sua conta</h2><p id="rafModalReason">Acesso reservado aos módulos internos.</p><form id="rafLogin"><label for="rafEmail">E-mail</label><input id="rafEmail" type="email" autocomplete="username" placeholder="Seu e-mail" required maxlength="254"><label for="rafPassword">Senha</label><div class="raf-auth-password"><input id="rafPassword" type="password" autocomplete="current-password" placeholder="Sua senha" required maxlength="512"><button id="rafShow" type="button" aria-pressed="false">Mostrar</button></div><label class="raf-auth-remember"><input id="rafRemember" type="checkbox">Salvar acesso neste dispositivo de confiança</label><button id="rafEnter" type="submit">Entrar no RAF Suite</button><p id="rafLoginStatus" role="status" aria-live="polite"></p></form><button id="rafModalCancel" class="raf-auth-cancel" type="button">Continuar sem login</button><p class="raf-auth-note">A senha não é salva pelo sistema. Não salve a sessão em um computador compartilhado.</p></section></div>';
 modal.querySelector('.raf-auth-art').src=new URL('assets/pauta-premium/hero-tribunal.webp',root).href;
 modal.querySelector('.raf-auth-brand img').src=new URL('assets/pauta-premium/agenda.webp',root).href;
 document.body.append(modal);
 const $=id=>modal.querySelector('#'+id),pass=$('rafPassword'),show=$('rafShow');
 function conceal(){pass.type='password';show.textContent='Mostrar';show.setAttribute('aria-pressed','false')}
 function setBusy(v){busy=v;for(const id of ['rafEmail','rafPassword','rafShow','rafRemember','rafEnter','rafModalClose','rafModalCancel'])$(id).disabled=v}
 show.onclick=()=>{if(pass.type==='password'){pass.type='text';show.textContent='Ocultar';show.setAttribute('aria-pressed','true')}else conceal()};
 const close=()=>{if(!busy)modal.close()};
 $('rafModalClose').onclick=close;$('rafModalCancel').onclick=close;
 modal.addEventListener('cancel',e=>{if(busy)e.preventDefault()});
 modal.addEventListener('close',()=>{pass.value='';conceal();$('rafLoginStatus').textContent='';goal=null;returnFocus?.focus();returnFocus=null});
 $('rafLogin').onsubmit=async e=>{e.preventDefault();if(busy)return;setBusy(true);$('rafLoginStatus').textContent='Verificando acesso…';const next=goal;try{await A.login($('rafEmail').value.trim(),pass.value,$('rafRemember').checked);if(!await A.verifyMember()){await A.logout();throw Error('Esta conta não está autorizada no RAF Suite.')}window.dispatchEvent(new Event('raf-account-login'));setBusy(false);modal.close();if(next)location.assign(next)}catch(err){$('rafLoginStatus').textContent=err.message||'Não foi possível entrar. Tente novamente.'}finally{pass.value='';conceal();setBusy(false)}};
 return modal
}
function show(target,label,trigger){const d=build();if(d.open)return;goal=target;returnFocus=trigger||document.activeElement;d.querySelector('#rafModalReason').textContent=label?'Entre para acessar '+label+'.':'Acesso reservado aos módulos internos.';try{d.querySelector('#rafEmail').value=localStorage.getItem('raf-account-email-v1')||''}catch{}d.querySelector('#rafRemember').checked=false;d.showModal();d.querySelector('#rafEmail').focus()}
async function open(target,label,trigger,publicPauta=false){if(busy||checking||modal?.open)return;if(A.hasSession()){checking=true;try{if(await A.verifyMember()){if(target)location.assign(target);return}}catch{}finally{checking=false}await A.logout()}if(publicPauta){location.assign(new URL('pauta-publica.html',root).href);return}show(target,label,trigger)}
document.addEventListener('click',e=>{
 if(e.button!==0||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
 const t=e.target instanceof Element?e.target.closest('button,a'):null;if(!t)return;
 let key=t.dataset.uxAction||nav[t.id],target=null,label=null;
 if(Object.hasOwn(routes,key)){target=safePath(routes[key]);label=labels[key]}
 else if(t.id==='rafPublicLogin'){e.preventDefault();e.stopImmediatePropagation();void open(null,null,t);return}
 else if(t instanceof HTMLAnchorElement){target=safePath(t.href);if(target){const u=new URL(target);key=protectedPaths.get(u.pathname.slice(root.pathname.length));label=labels[key]}}
 if(!target)return;e.preventDefault();e.stopImmediatePropagation();void open(target,label,t,key==='pauta'&&t.id!=='rafPautaEdit'&&new URL(target).searchParams.get('editar')!=='1')
},true);
window.RAFLoginModal=Object.freeze({open:(route,label,publicPauta=false)=>open(safePath(route),label,document.activeElement,publicPauta)});
})();