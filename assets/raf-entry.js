'use strict';
(function(){
const A=window.RAFAccount,root=new URL('../',document.currentScript.src),login=new URL('login.html',root),original=location.href;
const allowed=new Set(['','index.html','manual.html','pauta.html','pauta-arquivo.html','agenda.html','agenda-dezembro.html','acompanhamento.html','central/','central/index.html','prazos/','prazos/index.html','procedimentos/','procedimentos/index.html','serventia/','serventia/index.html']);
function route(){const u=new URL(original),relative=u.pathname.slice(root.pathname.length);return allowed.has(relative)?relative+u.search+u.hash:'index.html'}
function redirect(reason){document.documentElement.dataset.rafAuth='pending';const current=new URL(original);if(current.pathname===new URL('pauta.html',root).pathname&&current.searchParams.get('editar')!=='1'){location.replace(new URL('pauta-publica.html',root).href);return}login.searchParams.set('next',route());if(reason)login.searchParams.set('reason',reason);location.replace(login.href)}
window.addEventListener('raf-account-logout',()=>redirect('logout'));
async function check(){if(!A||!A.hasSession()){redirect();return}try{if(!await A.verifyMember()){await A.logout();redirect('denied');return}document.documentElement.dataset.rafAuth='ready';document.dispatchEvent(new CustomEvent('raf-suite-ready'));}catch(e){redirect('verify')}}
void check();
document.addEventListener('DOMContentLoaded',()=>{const b=document.createElement('button');b.id='rafSuiteLogout';b.type='button';b.className='raf-suite-exit';b.textContent='Sair da conta RAF';b.addEventListener('click',async()=>{if(confirm('Deseja sair da conta RAF? Salve as alterações pendentes antes de continuar.'))await A.logout()});(document.querySelector('#mainSidebar,.sidefoot,.header-controls,.top-actions,.topRight,footer')||document.body).append(b)});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&document.documentElement.dataset.rafAuth==='ready')void check()});
window.addEventListener('pageshow',e=>{if(e.persisted){document.documentElement.dataset.rafAuth='pending';void check()}});
})();