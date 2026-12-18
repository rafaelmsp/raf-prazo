'use strict';
(function(){
const A=window.RAFAccount,$=id=>document.getElementById(id),root=new URL('./',location.href),q=new URLSearchParams(location.search),allow=new Set(['','index.html','suite.html','manual.html','pauta.html','pauta-arquivo.html','agenda.html','agenda-dezembro.html','acompanhamento.html','central/','central/index.html','prazos/','prazos/index.html','procedimentos/','procedimentos/index.html','serventia/','serventia/index.html']);
function next(){try{const v=new URL(q.get('next')||'index.html',root);if(v.origin===root.origin&&v.pathname.startsWith(root.pathname)&&allow.has(v.pathname.slice(root.pathname.length))){if(v.pathname===root.pathname||v.pathname===root.pathname+'index.html'){if(!v.hash)v.hash='inicio'}return v.href}}catch{}return new URL('index.html#inicio',root).href}
if(q.has('next')&&!q.get('next')&&!q.get('reason')){location.replace(new URL('index.html',root).href);return}
const email=$('rafEmail'),pass=$('rafPassword'),remember=$('rafRemember'),enter=$('rafEnter'),status=$('rafLoginStatus'),show=$('rafShow');
try{email.value=localStorage.getItem('raf-account-email-v1')||''}catch{}
let busy=false;function lock(v){busy=v;for(const x of [email,pass,remember,enter,show])x.disabled=v}
async function authorize(){if(!await A.verifyMember()){await A.logout();throw Error('Esta conta não está autorizada no RAF Suite.')}location.replace(next())}
show.onclick=()=>{const visible=pass.type==='password';pass.type=visible?'text':'password';show.textContent=visible?'Ocultar':'Mostrar';show.setAttribute('aria-pressed',String(visible))};
$('rafLogin').onsubmit=async e=>{e.preventDefault();if(busy)return;lock(true);status.textContent='Verificando acesso…';try{await A.login(email.value.trim(),pass.value,remember.checked);await authorize()}catch(e){status.textContent=e.message;lock(false)}finally{pass.value='';pass.type='password';show.textContent='Mostrar';show.setAttribute('aria-pressed','false')}};
if(q.get('reason')==='denied')status.textContent='Esta conta não tem autorização para acessar a área restrita.';
else if(q.get('reason')==='verify')status.textContent='Não foi possível verificar sua sessão. Entre novamente na conta RAF.';
if(A.hasSession()&&!['logout','verify','denied'].includes(q.get('reason'))){lock(true);status.textContent='Restaurando sessão…';void authorize().catch(e=>{status.textContent=e.message;lock(false)})}
})();