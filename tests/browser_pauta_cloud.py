from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
from threading import Thread
from playwright.sync_api import sync_playwright, expect
import json, base64
from urllib.parse import urlsplit, parse_qs
root=Path(__file__).resolve().parents[1]
server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(root)))
Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/pauta.html'
state=dict(id=1,revision=0,generation=None,payload=None,pdf_name=None,pdf_base64=None,updated_at='2026-01-01T00:00:00Z')
fixture_pdf=b'%PDF-1.4\n% fixture only\n%%EOF\n'
errors=[]
def route(r):
 q=parse_qs(urlsplit(r.request.url).query)
 if r.request.method=='PATCH':
  if q.get('revision',[None])[0]!=f"eq.{state['revision']}":
   r.fulfill(status=200,content_type='application/json',body='[]');return
  state.update(r.request.post_data_json)
 if 'generation' in q and q['generation'][0]!='eq.'+str(state['generation']):
  r.fulfill(status=200,content_type='application/json',body='[]');return
 fields=q.get('select',[''])[0].split(',')
 r.fulfill(status=200,content_type='application/json',body=json.dumps([{k:state[k] for k in fields}]))
try:
 with sync_playwright() as p:
  b=p.chromium.launch()
  a=b.new_page(); c=b.new_page()
  for pg in [a,c]:
   pg.route('**/rest/v1/raf_pauta_publica_v1?*',route)
   pg.on('pageerror',lambda e:errors.append(str(e)))
   pg.on('dialog',lambda d:d.accept())
   pg.goto(url)
   expect(pg.locator('#cloudBadge')).to_have_text('Nuvem vazia')
  # Simulated successful PDF extraction; no real case or personal data.
  a.evaluate("""async data=>{rows=[{v:['01/01/2026 10:00','TESTE-001','Órgão fictício','','','','Sala 1',''],s:0,n:'',page:1}];source='fixture.pdf';pdfRef=await storeOriginal(new File([Uint8Array.from(data)],'fixture.pdf',{type:'application/pdf'}));rooms();render();pdfButton()}""",list(fixture_pdf))
  a.locator('#cloudPublish').click()
  expect(a.locator('#cloudBadge')).to_have_text('Online')
  assert state['pdf_base64']==base64.b64encode(fixture_pdf).decode()
  c.locator('#cloudSync').click()
  expect(c.locator('#body')).to_contain_text('TESTE-001')
  assert c.evaluate("pdfIO('get',pdfRef).then(async p=>Array.from(new Uint8Array(await p.blob.arrayBuffer())))")==list(fixture_pdf)
  a.evaluate("selected=rows[0];mark(2,false)")
  expect(a.locator('#cloudBadge')).to_have_text('Online')
  assert state['payload']['rows'][0]['s']==2
  c.locator('#cloudSync').click()
  expect(c.locator('#body')).to_contain_text('Precisa conferir')
  a.evaluate("selected=rows[0];mark(3,false)")
  expect(a.locator('#cloudBadge')).to_have_text('Online')
  assert state['payload']['rows'][0]['s']==3
  c.locator('#cloudSync').click()
  expect(c.locator('#body')).to_contain_text('Retirado de pauta')
  a.evaluate("selected=rows[0];mark(5,false)")
  expect(a.locator('#cloudBadge')).to_have_text('Online')
  assert state['payload']['rows'][0]['s']==5
  c.locator('#cloudSync').click()
  expect(c.locator('#body')).to_contain_text('Pendência de regularização')
  c.reload()
  expect(c.locator('#body')).to_contain_text('TESTE-001')
  a.locator('#clearAll').click()
  expect(a.locator('#cloudBadge')).to_have_text('Nuvem vazia')
  assert state['payload'] is None and state['pdf_base64'] is None and state['generation'] is None
  c.locator('#cloudSync').click()
  expect(c.locator('#body tr')).to_have_count(0)
  c.reload()
  expect(c.locator('#body tr')).to_have_count(0)
  assert not errors,errors
  b.close()
 print('Pauta online: publicação, PDF, sincronização em dois perfis, reabertura e exclusão confirmados com fixture.')
finally:
 server.shutdown()
