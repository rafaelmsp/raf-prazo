'use strict';
(function(){
const origin='https://ofzclrvndcsrevvyqufd.supabase.co',apiKey='sb_publishable_zBlvKJqi0KDxCLnZBgM0Zg_pp28mfQ4',slot='raf-account-session-v1',emailSlot='raf-account-email-v1',lockSlot='raf-account-lock-v1';
const read=(s,k)=>{try{return s.getItem(k)}catch{return null}},remove=(s,k)=>{try{s.removeItem(k)}catch{}};
const tokenShape=x=>x&&typeof x.access_token==='string'&&typeof x.refresh_token==='string'&&Number.isFinite(x.expires_at)&&typeof x.user_id==='string';
let memory=null,epoch=0,accessVersion=0;const version=()=>accessVersion;const hasSession=()=>!!load();
function load(){if(memory)return memory;for(const s of [sessionStorage,localStorage]){try{const x=JSON.parse(read(s,slot));if(tokenShape(x)){memory=x;return x}}catch{}}return null}
function forget(){epoch++;memory=null;remove(sessionStorage,slot);remove(localStorage,slot)}
function save(x,remember){const v={access_token:x.access_token,refresh_token:x.refresh_token,expires_at:Number(x.expires_at)||Math.floor(Date.now()/1000)+Number(x.expires_in),user_id:x.user?.id,remember:!!remember};if(!tokenShape(v))throw Error('Sessão inválida.');forget();memory=v;try{(remember?localStorage:sessionStorage).setItem(slot,JSON.stringify(v))}catch{memory.remember=false}return v}
async function request(path,{method='GET',body,token,prefer}={}){const abort=new AbortController(),timer=setTimeout(()=>abort.abort(),15000);try{const res=await fetch(origin+path,{method,headers:{apikey:apiKey,Accept:'application/json',...(token?{Authorization:'Bearer '+token}:{}),...(body?{'Content-Type':'application/json'}:{}),...(prefer?{Prefer:prefer}:{})},body:body?JSON.stringify(body):undefined,signal:abort.signal,cache:'no-store'});if(!res.ok){const e=Error(res.status===401||res.status===400?'Credenciais ou sessão inválidas.':res.status===429?'Muitas tentativas. Tente novamente mais tarde.':'Acesso indisponível (HTTP '+res.status+').');e.status=res.status;throw e}if(res.status===204||res.headers.get('content-length')==='0')return null;return await res.json()}finally{clearTimeout(timer)}}
async function login(email,password,remember){const n=epoch;const x=await request('/auth/v1/token?grant_type=password',{method:'POST',body:{email,password}});if(n!==epoch)throw Error('Acesso interrompido.');const s=save(x,remember);if(remember)try{localStorage.setItem(emailSlot,email)}catch{}return s}
async function session(){const s=load();if(!s)return null;if(s.expires_at>Math.floor(Date.now()/1000)+60)return s;const refresh=async()=>{if(s.remember){try{const latest=JSON.parse(read(localStorage,slot));if(tokenShape(latest)&&latest.user_id===s.user_id&&latest.expires_at>Math.floor(Date.now()/1000)+60){memory=latest;return latest}}catch{}}const n=epoch;try{const x=await request('/auth/v1/token?grant_type=refresh_token',{method:'POST',body:{refresh_token:s.refresh_token}});if(n!==epoch)return null;if(x.user?.id!==s.user_id)throw Error('Conta incompatível.');return save(x,s.remember)}catch(e){if(n===epoch&&(e.status===400||e.status===401))forget();throw e}};return navigator.locks?.request?navigator.locks.request(slot,refresh):refresh()}
function signalLogout(){accessVersion++;forget();window.dispatchEvent(new CustomEvent('raf-account-logout'))}
async function logout(){const s=load();signalLogout();try{localStorage.setItem(lockSlot,crypto.randomUUID())}catch{}if(s)try{await request('/auth/v1/logout?scope=local',{method:'POST',token:s.access_token})}catch{}}
window.addEventListener('storage',e=>{if(e.key===lockSlot)signalLogout()});
async function authorization(){const s=await session();if(!s)throw Error('Entre na conta RAF para acessar a nuvem.');return {token:s.access_token,version:version()}}
function assertSession(v){if(v!==version()||!hasSession())throw Error('Sessão RAF encerrada.');}
function moduleName(n){if(!['serventia','procedimentos'].includes(n))throw Error('Módulo inválido.');return n}
async function getPrivateBase(n){
 const module=moduleName(n),a=await authorization();
 const expected=module==='procedimentos'?6:1;
 const q=new URLSearchParams({select:'module,revision,payload',module:'eq.'+module,limit:'1'});
 const rows=await request('/rest/v1/raf_bases_privadas_v1?'+q,{token:a.token});
 assertSession(a.version);
 if(!Array.isArray(rows)||rows.length!==1||rows[0].module!==module||rows[0].revision!==expected||!rows[0].payload||typeof rows[0].payload!=='object'||Array.isArray(rows[0].payload))throw Error('Base privada indisponível ou acesso não autorizado.');
 return rows[0].payload;
}
function mountCloud(host,adapter={}){
const n=(tag,t)=>{const x=document.createElement(tag);if(t)x.textContent=t;return x},label=(t,x)=>{const l=n('label',t);l.append(x);return l},input=(t,id,ac)=>{const x=n('input');x.type=t;x.id=id;x.autocomplete=ac;return x};
const details=n('details'),summary=n('summary','Conta RAF · acesso à nuvem'),form=n('form'),email=input('email','rafCloudEmail','username'),pass=input('password','rafCloudPassword','current-password'),remember=input('checkbox','rafCloudRemember','off'),go=n('button','Entrar'),out=n('button','Sair da conta RAF'),status=n('p');
email.required=pass.required=true;email.value=read(localStorage,emailSlot)||'';go.type='submit';go.id='rafCloudEnter';out.type='button';out.id='rafCloudLogout';out.hidden=true;status.id='rafCloudAccountState';status.setAttribute('role','status');
form.append(label('E-mail da conta RAF',email),label('Senha',pass),label('Salvar acesso neste dispositivo de confiança',remember),go);details.append(summary,form,out,status);host.append(details);
let working=false;
function busy(v){working=v;for(const x of [email,pass,remember,go,out])x.disabled=v}
function show(s){form.hidden=!!s;out.hidden=!s;summary.textContent=s?'Conta RAF · acesso conectado':'Conta RAF · entrar para sincronizar';status.textContent=s?'Sessão ativa. A senha não fica salva no navegador.':'Entre para consultar ou salvar os dados online.';if(!s)details.open=false}
async function connect(){const s=await session();show(s);if(s)await adapter.open?.()}
form.onsubmit=async e=>{e.preventDefault();if(working)return;busy(true);try{await login(email.value.trim(),pass.value,remember.checked);await connect();details.open=false}catch(e){status.textContent=e.message}finally{pass.value='';busy(false)}};
out.onclick=async()=>{if(working)return;if(adapter.beforeLogout&&!adapter.beforeLogout())return;busy(true);try{await logout()}finally{busy(false)}};
window.addEventListener('raf-account-logout',()=>{pass.value='';show(null);adapter.reset?.()});
void(async()=>{busy(true);try{await connect()}catch(e){show(null);status.textContent=e.message}finally{busy(false)}})();
}
async function verifyMember(){const s=await session();if(!s)return false;const v=version(),q=new URLSearchParams({select:'user_id',user_id:'eq.'+s.user_id,limit:'1'});const a=await request('/rest/v1/raf_suite_members_v1?'+q,{token:s.access_token});assertSession(v);return Array.isArray(a)&&a.length===1&&a[0].user_id===s.user_id}
window.RAFAccount=Object.freeze({login,session,logout,getPrivateBase,mountCloud,authorization,assertSession,hasSession,version,verifyMember});
})();

