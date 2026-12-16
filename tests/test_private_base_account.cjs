const {test}=require('node:test'),assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
const script=fs.readFileSync(require('node:path').join(__dirname,'../assets/raf-account.js'),'utf8');
function setup(){
 const storage=()=>{const m=new Map();return {getItem:k=>m.get(k)||null,setItem:(k,v)=>m.set(k,v),removeItem:k=>m.delete(k)}};
 const sessionStorage=storage(),localStorage=storage(),calls=[],user='00000000-0000-4000-8000-000000000001';
 let reply=[{module:'serventia',revision:1,payload:{fixture:true}}],window={addEventListener(){},dispatchEvent(){}};
 const ctx={window,sessionStorage,localStorage,URLSearchParams,AbortController,setTimeout,clearTimeout,navigator:{},crypto:require('node:crypto').webcrypto,CustomEvent:class{},fetch:async(url,options)=>{calls.push({url,options});return {ok:true,status:200,headers:{get:()=>null},json:async()=>reply}}};
 vm.runInNewContext(script,ctx);
 return {A:window.RAFAccount,calls,logIn(){sessionStorage.setItem('raf-account-session-v1',JSON.stringify({access_token:'fixture-token',refresh_token:'refresh',expires_at:4102444800,user_id:user,remember:false}))},answer(v){reply=v}};
}
test('authenticated base read uses session bearer and only allowed module',async()=>{const {A,logIn,calls}=setup();logIn();assert.equal((await A.getPrivateBase('serventia')).fixture,true);assert.equal(calls[0].options.headers.Authorization,'Bearer fixture-token');assert.match(calls[0].url,/raf_bases_privadas_v1\?select=module%2Crevision%2Cpayload&module=eq.serventia/);assert.equal(A.getKey,undefined);assert.equal(A.putKey,undefined);assert.equal(A.mount,undefined);await assert.rejects(A.getPrivateBase('other'));});
test('no session does not fetch, wrong version or no row fail',async()=>{const x=setup();await assert.rejects(x.A.getPrivateBase('procedimentos'));assert.equal(x.calls.length,0);x.logIn();await assert.rejects(x.A.getPrivateBase('procedimentos'));x.answer([]);await assert.rejects(x.A.getPrivateBase('serventia'));x.answer([{module:'procedimentos',revision:6,payload:{fixture:true}}]);assert.equal((await x.A.getPrivateBase('procedimentos')).fixture,true);});
