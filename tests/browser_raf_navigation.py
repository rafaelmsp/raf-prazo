from pathlib import Path
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from threading import Thread
import requests,tempfile,time,json,subprocess,base64,websocket,shutil,os
root=Path(__file__).resolve().parents[1]
class Handler(SimpleHTTPRequestHandler):
    def log_message(self,*a): pass
    def handle(self):
        try: super().handle()
        except (ConnectionResetError,ConnectionAbortedError,BrokenPipeError): pass
srv=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=str(root)))
Thread(target=srv.serve_forever,daemon=True).start()
base='http://127.0.0.1:'+str(srv.server_port)
profile=Path(tempfile.mkdtemp(prefix='raf-nav-qa-'))
chrome=os.environ.get('RAF_CHROME_BINARY') or shutil.which('chrome') or shutil.which('chromium') or str(Path(r'C:\Program Files\Google\Chrome\Application\chrome.exe'))
proc=subprocess.Popen([str(chrome),'--headless=new','--disable-gpu','--no-first-run','--remote-debugging-port=0','--remote-allow-origins=*','--user-data-dir='+str(profile),'--window-size=1366,900','about:blank'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
def wait(fn,timeout=20):
    end=time.monotonic()+timeout
    err=None
    while time.monotonic()<end:
        try:
            val=fn()
            if val:return val
        except Exception as e:err=e
        time.sleep(.15)
    raise AssertionError('Timeout: '+str(err))
wait(lambda: (profile/'DevToolsActivePort').exists())
port=int((profile/'DevToolsActivePort').read_text().splitlines()[0])
tab=wait(lambda:next((x for x in requests.get(f'http://127.0.0.1:{port}/json/list',timeout=2).json() if x['type']=='page'),None))
ws=websocket.create_connection(tab['webSocketDebuggerUrl'],timeout=15,suppress_origin=True)
seq=0
def cmd(method,params=None):
    global seq
    seq+=1; i=seq
    ws.send(json.dumps({'id':i,'method':method,'params':params or {}}))
    while True:
        msg=json.loads(ws.recv())
        if msg.get('id')==i:
            if 'error' in msg:raise RuntimeError(msg['error'])
            return msg.get('result',{})
def js(expr):
    result=cmd('Runtime.evaluate',{'expression':expr,'returnByValue':True,'awaitPromise':True})
    if 'exceptionDetails' in result:raise RuntimeError(result['exceptionDetails'].get('text'))
    return result['result'].get('value')
def visit(path):
    cmd('Page.navigate',{'url':base+'/'+path})
    wait(lambda: js("location.href.startsWith("+json.dumps(base+'/'+path)+")&&document.readyState!=='loading'"))
def check(c,msg):
    assert c,msg
    print('PASS',msg,flush=True)
def count(s):return js('document.querySelectorAll('+json.dumps(s)+').length')
def click(s):js('document.querySelector('+json.dumps(s)+').click()')
def val(s,v):js("(()=>{const q=document.querySelector("+json.dumps(s)+");q.value="+json.dumps(v)+";q.dispatchEvent(new Event('input',{bubbles:true}))})()")
def screenshot(name): (Path(tempfile.gettempdir())/name).write_bytes(base64.b64decode(cmd('Page.captureScreenshot',{'format':'png','fromSurface':True})['data']))
def metric(w,h,m=False):cmd('Emulation.setDeviceMetricsOverride',{'width':w,'height':h,'deviceScaleFactor':1,'mobile':m})
try:
    cmd('Page.enable');cmd('Runtime.enable');metric(1366,900)
    visit('suite.html');wait(lambda:count('.tile')==22)
    check(js('document.documentElement.scrollWidth<=innerWidth+1'),'central desktop sem overflow')
    screenshot('raf-suite-desktop.png')
    items=js('RAFNavigation.items')
    for i in items:
        if i['cat']!='externo': check(requests.get(i['href'],timeout=8).status_code==200,'rota '+i['id'])
    val('#q','auditoria');check(count('.tile')==1,'pesquisa por nome')
    click('.star');check(js("document.querySelector('.star').getAttribute('aria-pressed')")== 'true','favoritar')
    visit('suite.html');wait(lambda:count('.tile')==23);val('#q','auditoria');check(js("document.querySelector('.star').getAttribute('aria-pressed')")=='true','persistencia de favorito')
    click('#clear');click('#theme');check(js("document.body.classList.contains('light')"),'tema claro')
    check(js("document.querySelector('[data-id=teams] .open').target")=='_blank','externos em nova aba')
    check(js("document.querySelector('[data-id=pauta] .open').target")=='','internos na mesma aba')
    metric(390,844,True)
    check(js('document.documentElement.scrollWidth<=innerWidth+1'),'central 390px sem overflow')
    screenshot('raf-suite-mobile.png')
    click('#menu');check(js("document.querySelector('#menu').getAttribute('aria-expanded')")=='true','menu mobile')
    click('#nav [data-filter=interno]');check(count('.tile')==8,'filtro interno mobile')
    metric(1366,900)
    click('[data-id=pauta] .open');wait(lambda:js("location.href.includes('login.html')"))
    check(js("new URLSearchParams(location.search).get('next')==='pauta.html?editar=1'"),'pauta interna exige login e preserva modo edicao')
    visit('suite.html');wait(lambda:count('.tile')>=18)
    click('#nav [data-filter=recentes]');check(js("document.querySelector('.tile').dataset.id")=='pauta','ultimos acessos')
    visit('index.html?calc=1&raf=calc');wait(lambda:count('.raf-nav-launch')>0)
    if count('#rafTermsDialog[open]'):
        click('#rafTermsCheckbox');click('#rafTermsAccept')
    click('.raf-nav-launch');wait(lambda:count('#rafNavigationDialog[open]')==1)
    check(count('#rafNavigationDialog[open]')==1,'menu compartilhado na calculadora')
    val('.raf-nav-search input','certidoes');check(count('.raf-nav-row')==1,'busca do menu compartilhado')
    screenshot('raf-suite-drawer.png')
    click('.raf-nav-close');check(count('#rafNavigationDialog[open]')==0,'fechar menu')
    click('.raf-nav-launch');val('.raf-nav-search input','pauta pro');click('.raf-nav-row[data-raf-nav-id=pauta]');wait(lambda:count('#rafLoginModal[open]')==1);check(count('#rafLoginModal[open]')==1,'pauta em modo edicao pede login no menu da calculadora');click('#rafModalCancel');click('.raf-nav-close')
    visit('index.html#inicio');wait(lambda:count('.raf-nav-central-cta')==1);check(count('.raf-nav-central-cta')==1,'acesso direto pela visao geral')
    visit('acompanhamento.html');wait(lambda:count('.raf-nav-launch')>0);check(count('.raf-nav-more')==1,'atalhos contextuais recolhidos')
    print('QA CONCLUIDO',flush=True)
finally:
    ws.close();proc.terminate();srv.shutdown();time.sleep(1);shutil.rmtree(profile,ignore_errors=True)
