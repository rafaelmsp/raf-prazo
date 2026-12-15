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
 assert r.request.headers.get('authorization')=='Bearer fixture-token'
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
   pg.add_init_script("""sessionStorage.setItem('raf-account-session-v1',JSON.stringify({access_token:'fixture-token',refresh_token:'fixture-refresh',expires_at:4102444800,user_id:'00000000-0000-4000-8000-000000000001',remember:false}))""")
   pg.route('**/rest/v1/raf_suite_members_v1?*',lambda r:r.fulfill(status=200,content_type='application/json',body='[{"user_id":"00000000-0000-4000-8000-000000000001"}]'))
   pg.route('**/rest/v1/raf_pauta_publica_v1?*',route)
   pg.on('pageerror',lambda e:errors.append(str(e)))
   pg.on('dialog',lambda d:d.accept())
   pg.goto(url)
   expect(pg.locator('#cloudBadge')).to_have_text('Nuvem vazia')
  import hashlib
  m=json.loads((root/'assets/pauta-premium/manifest.json').read_text(encoding='utf-8'))
  assert len(m['assets'])==51
  for asset in m['assets']:
   data=(root/'assets/pauta-premium'/asset['path']).read_bytes()
   assert len(data)==asset['bytes'] and hashlib.sha256(data).hexdigest()==asset['sha256']
   assert data[:4]==b'RIFF' and data[8:12]==b'WEBP'
  expect(a.locator('.metric-icon')).to_have_count(9)
  assert a.locator('#upload').evaluate("b=>getComputedStyle(b,'::before').backgroundImage.includes('/assets/pauta-premium/importar.webp')")
  assert a.evaluate("Array.from(document.querySelectorAll('.metric-icon')).every(i=>i.complete&&i.naturalWidth>0)")
  expect(a.locator('#premiumEmpty')).to_be_visible()
  assert a.locator('.brand-emblem').evaluate('(img)=>img.complete&&img.naturalWidth>0')
  expect(a.locator('#quick button')).to_have_count(8)
  a.locator('#visualGallery').click()
  expect(a.locator('.art-gallery figure')).to_have_count(51)
  a.locator('#proDialog button').first.click()
  for w in [390,800,1440]:
   a.set_viewport_size({'width':w,'height':850})
   assert a.evaluate('document.documentElement.scrollWidth<=innerWidth+1'),w
   a.locator('#focusMode').click()
   expect(a.locator('body')).to_have_class('pauta-premium focus-mode')
   expect(a.locator('#quick')).to_be_visible()
   assert a.locator('.sheet').bounding_box()['height']>100
   a.locator('#focusMode').click()
  a.set_viewport_size({'width':1440,'height':900})
  # Simulated successful PDF extraction; no real case or personal data.
  a.evaluate("""async data=>{rows=[{v:['01/01/2026 10:00','TESTE-001','Órgão fictício','','','','Sala 1',''],s:0,n:'',page:1}];source='fixture.pdf';pdfRef=await storeOriginal(new File([Uint8Array.from(data)],'fixture.pdf',{type:'application/pdf'}));rooms();render();pdfButton()}""",list(fixture_pdf))
  # Smart panel: exact hearing day and room, live selection and retractable controls.
  a.evaluate("""()=>localStorage.setItem('raf-agenda-v1',JSON.stringify({version:1,groups:[{aud:'2026-01-01',room:1,judge:'Dr. Fixture A',time:'09:00',count:35},{aud:'2026-01-01',room:2,judge:'Dra. Fixture B',time:'09:00',count:36}]}))""")
  a.locator('#smartToggle').click()
  expect(a.locator('#smartPanel')).to_be_visible()
  expect(a.locator('#smartPanel .smart-judge')).to_have_text('Dr. Fixture A')
  a.evaluate("""()=>{rows[0].v[6]='Sala 2';rooms();render()}""")
  expect(a.locator('#smartPanel .smart-judge')).to_have_text('Dra. Fixture B')
  a.locator('#smartPanel input[value="pending"]').check()
  expect(a.locator('#body tr')).to_have_class('s1 sel')
  expect(a.locator('#body .raf-gabinet-flag')).to_have_text('Sem resposta do gabinete')
  assert a.evaluate("rows[0].gabinetPending===true && rows[0].s===1")
  a.evaluate("document.getElementById('undo').click()")
  expect(a.locator('#body .raf-gabinet-flag')).to_have_count(0)
  assert a.evaluate("!rows[0].gabinetPending && rows[0].s===0")
  a.evaluate("document.getElementById('redo').click()")
  expect(a.locator('#body .raf-gabinet-flag')).to_have_count(1)
  a.locator('#smartPanel input[value="clear"]').check()
  expect(a.locator('#body .raf-gabinet-flag')).to_have_count(0)
  assert a.evaluate("!rows[0].gabinetPending && rows[0].s===1")
  a.evaluate("rows[0].s=0;render()")
  a.locator('#body td').nth(2).focus()
  a.keyboard.press('F7')
  expect(a.locator('#smartPanel')).to_be_hidden()
  a.keyboard.press('F7')
  expect(a.locator('#smartPanel')).to_be_visible()
  a.locator('#focusMode').click()
  expect(a.locator('#smartPanel')).to_be_hidden()
  a.locator('#focusMode').click()
  a.evaluate("""()=>{rows[0].v[6]='Sala 1';rooms();render()}""")
  a.locator('#cloudPublish').click()
  expect(a.locator('#cloudBadge')).to_have_text('Online')
  assert state['pdf_base64']==base64.b64encode(fixture_pdf).decode()
  c.locator('#cloudSync').click()
  expect(c.locator('#body')).to_contain_text('TESTE-001')
  expect(c.locator('#premiumEmpty')).to_be_hidden()
  assert c.evaluate("pdfIO('get',pdfRef).then(async p=>Array.from(new Uint8Array(await p.blob.arrayBuffer())))")==list(fixture_pdf)
  a.evaluate("selected=rows[0];mark(2,false)")
  expect(a.locator('#cloudBadge')).to_have_text('Online')
  assert state['payload']['rows'][0]['s']==2
  c.locator('#cloudSync').click()
  expect(c.locator('#body')).to_contain_text('Precisa conferir')
  a.evaluate("selected=rows[0];mark(3,false)")
  expect(a.get_by_role('radiogroup', name='Motivo de retirada')).to_be_visible()
  a.get_by_role('radio', name='Execução de título', exact=True).check()
  reason=a.locator('input[name="withdrawReason"]:checked').get_attribute('value')
  assert reason=='Execução de título'
  a.get_by_role('button', name='OK — Salvar motivo').click()
  expect(a.locator('#cloudBadge')).to_have_text('Online')
  assert state['payload']['rows'][0]['s']==3
  assert state['payload']['rows'][0]['n']=='Retirado de pauta — Execução de título'
  expect(a.locator('#withdrawStats')).to_contain_text('Execução de título')
  c.locator('#cloudSync').click()
  expect(c.locator('#body')).to_contain_text('Retirado de pauta — Execução de título')
  expect(c.locator('#withdrawStats')).to_contain_text('Execução de título')
  a.evaluate("selected=rows[0];mark(5,false)")
  expect(a.locator('#cloudBadge')).to_have_text('Online')
  assert state['payload']['rows'][0]['s']==5
  c.locator('#cloudSync').click()
  expect(c.locator('#body')).to_contain_text('Pendência de regularização')
  c.reload()
  expect(c.locator('#body')).to_contain_text('TESTE-001')
  # Incremental PDF update through the real import handler; simulated parser, no real cases.
  a.evaluate("""()=>{rows=[{v:['01/01/2026 10:00','0000001-00.2026.8.19.0021','Órgão','','','','Sala 1','designada'],s:1,n:'Conferência preservada',page:1},{v:['01/01/2026 11:00','0000002-00.2026.8.19.0021','Órgão','','','','Sala 1','designada'],s:3,n:'Retirado de pauta — Execução de título',page:1},{v:['01/01/2026 12:00','0000003-00.2026.8.19.0021','Órgão','','','','Sala 1','designada'],s:1,n:'OK',page:1}];rooms();render()}""")
  expect(a.locator('#cloudBadge')).to_have_text('Online')
  a.evaluate("""()=>{parse=async()=>[{v:['01/01/2026 10:00','0000001-00.2026.8.19.0021','Órgão','','','','Sala 1','cancelada'],s:0,n:'',page:1},{v:['01/01/2026 14:00','0000002-00.2026.8.19.0021','Órgão','','','','Sala 1','designada'],s:0,n:'',page:1},{v:['01/01/2026 15:00','0000004-00.2026.8.19.0021','Órgão','','','','Sala 1','designada'],s:0,n:'',page:1}]}""")
  before_compare=json.dumps(state['payload']['rows'],sort_keys=True)
  expect(a.locator('#compare')).to_contain_text('Importar PDF comparativo')
  a.locator('#compareFile').set_input_files({'name':'fixture-comparativo.pdf','mimeType':'application/pdf','buffer':fixture_pdf})
  expect(a.locator('#comparativeAudit')).to_be_visible()
  expect(a.locator('#comparativeAudit')).to_contain_text('Retirado no RAF, mas designado no PDF')
  expect(a.locator('#comparativeAudit')).to_contain_text('Verde no RAF, mas cancelado no PDF')
  a.locator('#comparativeFilter').select_option('manual')
  expect(a.locator('.comparative-results .comparative-row')).to_have_count(1)
  assert json.dumps(state['payload']['rows'],sort_keys=True)==before_compare
  a.locator('#proDialog button').first.click()
  a.locator('#pdf').set_input_files({'name':'fixture-update.pdf','mimeType':'application/pdf','buffer':fixture_pdf})
  expect(a.locator('#pjeApplyUpdate')).to_be_enabled()
  a.locator('#pjeApplyUpdate').click()
  expect(a.locator('#cloudBadge')).to_have_text('Online')
  expect(a.locator('td[data-pje-flag="cancelled"]')).to_have_count(1)
  expect(a.locator('td[data-pje-flag="missing"]')).to_have_count(1)
  expect(a.locator('td[data-pje-flag="new"]')).to_have_count(1)
  updated={r['v'][1]:r for r in state['payload']['rows']}
  assert len(updated)==4
  assert updated['0000001-00.2026.8.19.0021']['s']==1 and updated['0000001-00.2026.8.19.0021']['n']=='Conferência preservada'
  assert updated['0000002-00.2026.8.19.0021']['s']==3 and updated['0000002-00.2026.8.19.0021']['v'][0].endswith('14:00')
  assert updated['0000004-00.2026.8.19.0021']['s']==0
  c.locator('#cloudSync').click()
  expect(c.locator('td[data-pje-flag="cancelled"]')).to_have_count(1)
  expect(c.locator('td[data-pje-flag="new"]')).to_have_count(1)
  a.locator('#pdf').set_input_files({'name':'fixture-update.pdf','mimeType':'application/pdf','buffer':fixture_pdf})
  expect(a.locator('#pjeApplyUpdate')).to_be_disabled()
  a.locator('#proDialog button').first.click()
  # Final close is blocked by inconsistent manual/PJe status and pending new rows.
  a.locator('#closureOpen').click()
  a.locator('#closureImport').click()
  a.locator('#closureFile').set_input_files({'name':'fixture-final.pdf','mimeType':'application/pdf','buffer':fixture_pdf})
  expect(a.locator('#closureConfirm')).to_be_disabled()
  a.locator('#proDialog button').first.click()
  # Reconcile the fixture and close with a fresh final PDF.
  a.evaluate("""()=>{rows=[{v:['01/01/2026 10:00','0000001-00.2026.8.19.0021','Órgão','','','','Sala 1','designada'],s:1,n:'Conferido',page:1}];parse=async()=>[{v:[...rows[0].v],s:0,n:'',page:1}];rooms();render()}""")
  expect(a.locator('#cloudBadge')).to_have_text('Online')
  a.locator('#closureOpen').click()
  a.locator('#closureImport').click()
  a.locator('#closureFile').set_input_files({'name':'fixture-final.pdf','mimeType':'application/pdf','buffer':fixture_pdf})
  a.locator('#closureResponsible').fill('Responsável teste')
  a.locator('#closureScope').check()
  expect(a.locator('#closureConfirm')).to_be_enabled()
  a.locator('#closureConfirm').click()
  expect(a.locator('#closureStatus')).to_contain_text('Validada e encerrada')
  assert state['payload']['closureLog'][-1]['pdfHash']==hashlib.sha256(fixture_pdf).hexdigest()
  a.locator('#proDialog button').first.click()
  c.locator('#cloudSync').click()
  expect(c.locator('#closureStatus')).to_contain_text('Validada e encerrada')
  a.evaluate("rows[0].n='Alteração posterior';render()")
  expect(a.locator('#closureStatus')).to_contain_text('Reaberta')
  expect(a.locator('#cloudBadge')).to_have_text('Online')
  c.locator('#cloudSync').click()
  expect(c.locator('#closureStatus')).to_contain_text('Reaberta')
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
