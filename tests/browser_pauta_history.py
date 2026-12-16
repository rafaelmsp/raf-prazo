from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from functools import partial
from playwright.sync_api import sync_playwright, expect
from urllib.parse import urlsplit, parse_qs
import json, re
root=Path(__file__).resolve().parents[1]
server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(root)))
Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/'
db={}
errors=[]
def history(r):
 assert r.request.headers.get('authorization')=='Bearer fixture-token'
 q=parse_qs(urlsplit(r.request.url).query)
 method=r.request.method
 w=q.get('work_date',[''])[0].removeprefix('eq.')
 h=q.get('hearing_date',[''])[0].removeprefix('eq.')
 stamp=q.get('saved_at',[''])[0].removeprefix('eq.')
 result=[]
 if method=='POST':
  v=r.request.post_data_json
  k=(v['work_date'],v['hearing_date'])
  if k in db:
   r.fulfill(status=409,content_type='application/json',body='{}');return
  assert set(v)=={'work_date','hearing_date','counts','partial','archive','archive_pdf_name','archive_pdf_base64'}
  assert v['archive']['version']==2
  assert [row['v'][1] for row in v['archive']['rows']]==['FICTICIO-001','FICTICIO-002']
  assert v['archive_pdf_name'] is None and v['archive_pdf_base64'] is None
  db[k]={**v,'has_archive':True,'saved_at':'2026-11-30T16:00:00Z'}
  result=[db[k]]
 elif method=='PATCH':
  if (w,h) in db and db[(w,h)]['saved_at']==stamp:
   db[(w,h)].update(r.request.post_data_json);db[(w,h)]['saved_at']='2026-11-30T17:00:00Z';result=[db[(w,h)]]
 elif method=='DELETE':
  if (w,h) in db and db[(w,h)]['saved_at']==stamp:
   result=[db.pop((w,h))]
 elif w and h:
  result=[db[(w,h)]] if (w,h) in db else []
 else:
  expr=q.get('or',[''])[0]
  for x in db.values():
   if any(lo<=x[col]<=hi for col,lo,hi in re.findall(r'(work_date|hearing_date)\.gte\.(\d{4}-\d\d-\d\d),\1\.lte\.(\d{4}-\d\d-\d\d)',expr)):
    result.append(x)
 fields=set(q.get('select',[''])[0].split(','))
 response=[{key:value for key,value in row.items() if key in fields} for row in result]
 if method=='GET' and 'archive' not in fields:
  assert 'FICTICIO' not in json.dumps(response)
 r.fulfill(status=200,content_type='application/json',body=json.dumps(response))
def cloud(r):
 r.fulfill(status=200,content_type='application/json',body=json.dumps([dict(id=1,revision=0,generation=None,payload=None,pdf_name=None,updated_at='2026-11-30T16:00:00Z')]))
try:
 with sync_playwright() as p:
  b=p.chromium.launch()
  a=b.new_page(viewport={'width':1440,'height':900});c=b.new_page(viewport={'width':1440,'height':900})
  for pg in (a,c):
   pg.add_init_script("""sessionStorage.setItem('raf-account-session-v1',JSON.stringify({access_token:'fixture-token',refresh_token:'fixture-refresh',expires_at:4102444800,user_id:'00000000-0000-4000-8000-000000000001',remember:false}))""")
   pg.route('**/rest/v1/raf_suite_members_v1?*',lambda r:r.fulfill(status=200,content_type='application/json',body='[{"user_id":"00000000-0000-4000-8000-000000000001"}]'))
   pg.route('**/rest/v1/raf_pauta_historico_v1?*',history)
   pg.route('**/rest/v1/raf_pauta_publica_v1?*',cloud)
   pg.on('pageerror',lambda e:errors.append(str(e)))
   pg.on('dialog',lambda d:d.accept())
  a.goto(url+'pauta.html?work=2026-11-30&aud=2026-12-01')
  expect(a.locator('#cloudBadge')).to_have_text('Nuvem vazia')
  a.evaluate("""()=>{rows=[{v:['01/12/2026 10:00','FICTICIO-001','Órgão fictício','','','','Sala 1',''],s:3,n:'não publicar',page:1},{v:['01/12/2026 11:00','FICTICIO-002','','','','','Sala 1',''],s:1,n:'',page:1},{v:['02/12/2026 12:00','FICTICIO-003','','','','','Sala 2',''],s:2,n:'',page:2}];source='fixture.pdf';rooms();render()}""")
  a.locator('#historySave').click()
  expect(a.locator('#historyWork')).to_have_value('2026-11-30')
  expect(a.locator('#historyHearing')).to_have_value('2026-12-01')
  expect(a.locator('#historySummary')).to_contain_text('2/2 conferidos')
  a.locator('#historyCommit').click()
  expect(a.locator('#historySummary')).to_contain_text('Pauta detalhada arquivada')
  assert db[('2026-11-30','2026-12-01')]['counts']==[0,1,0,1,0,0,0,0]
  assert db[('2026-11-30','2026-12-01')]['archive']['rows'][0]['n']=='não publicar'
  a.locator('#proDialog button').first.click()
  a.locator('#clearAll').click()
  expect(a.locator('#body tr')).to_have_count(0)
  assert len(db)==1
  # Fix Brasília clock outside reminder windows for deterministic history tests.
  c.clock.set_fixed_time('2026-12-16T12:00:00Z')
  c.goto(url+'agenda.html?history=1&day=2026-11-30')
  expect(c.locator('#histResults')).to_contain_text('Audiência: 01/12/2026')
  c.locator('#histDate').fill('2026-12-01')
  c.locator('#histType').select_option('hearing')
  c.locator('#histSearch').click()
  expect(c.locator('#histResults')).to_contain_text('Conferência 30/11/2026')
  c.locator('#histDate').fill('2026-11-30')
  c.locator('#histType').select_option('work')
  c.locator('#histSearch').click()
  expect(c.locator('#histResults')).to_contain_text('Audiência: 01/12/2026')
  c.locator('[data-hist-view]').click()
  expect(c.locator('#raf-history-archive')).to_contain_text('FICTICIO-001')
  local_before=c.evaluate("JSON.stringify({...localStorage})")
  db_before=json.dumps(db[('2026-11-30','2026-12-01')],sort_keys=True)
  c.locator('#openArchiveInPauta').click()
  expect(c).to_have_url(re.compile(r'pauta-arquivo\.html\?'))
  expect(c.locator('#archiveHost')).to_contain_text('FICTICIO-001')
  expect(c.locator('#archiveHost')).to_contain_text('FICTICIO-002')
  expect(c.locator('#archiveHost')).not_to_contain_text('FICTICIO-003')
  expect(c.locator('#archiveHost')).to_contain_text('01/12/2026')
  c.locator('#archiveHost input[type=search]').fill('FICTICIO-002')
  expect(c.locator('#archiveHost tbody tr')).to_have_count(1)
  assert c.evaluate("JSON.stringify({...localStorage})")==local_before
  assert json.dumps(db[('2026-11-30','2026-12-01')],sort_keys=True)==db_before
  c.locator('#backHistory').click()
  expect(c.locator('#histResults')).to_contain_text('Audiência: 01/12/2026')
  c.locator('[data-hist-delete]').click()
  expect(c.locator('#histResults')).to_contain_text('Nenhuma conferência registrada')
  assert not db
  assert not errors,errors
  b.close()
 print('Histórico: duas datas independentes, recorte de PDF, persistência após limpeza, pesquisa e exclusão aprovados.')
finally:
 server.shutdown()
