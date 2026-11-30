from pathlib import Path
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from functools import partial
from playwright.sync_api import sync_playwright, expect
import json
root=Path(__file__).resolve().parents[1]
server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(root)))
Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/'
calls=[]
fixture={'access_token':'fixture-access-token','refresh_token':'fixture-refresh-token','expires_at':4102444800,'user':{'id':'00000000-0000-4000-8000-000000000001'}}
def auth(r):
 calls.append('login')
 body=r.request.post_data_json
 assert body['email']=='fixture@example.test'
 if body['password']!='fixture-password-long':
  r.fulfill(status=400,content_type='application/json',body='{}');return
 r.fulfill(status=200,content_type='application/json',body=json.dumps(fixture))
def cloud(r):
 assert r.request.headers.get('authorization')=='Bearer fixture-access-token'
 calls.append('cloud')
 r.fulfill(status=200,content_type='application/json',body=json.dumps([dict(id=1,revision=0,generation=None,payload=None,pdf_name=None,updated_at='2026-11-30T16:00:00Z')]))
def history(r):
 assert r.request.headers.get('authorization')=='Bearer fixture-access-token'
 calls.append('history')
 r.fulfill(status=200,content_type='application/json',body='[]')
try:
 with sync_playwright() as p:
  b=p.chromium.launch()
  ctx=b.new_context(viewport={'width':1200,'height':900})
  ctx.route('**/auth/v1/token?grant_type=password',auth)
  ctx.route('**/auth/v1/logout?*',lambda r:r.fulfill(status=204,body=''))
  ctx.route('**/rest/v1/raf_pauta_publica_v1?*',cloud)
  ctx.route('**/rest/v1/raf_pauta_historico_v1?*',history)
  page=ctx.new_page()
  page.goto(url+'pauta.html')
  expect(page.locator('#rafCloudAccountState')).to_contain_text('Entre')
  assert not calls
  page.locator('#rafCloudAccount summary').click()
  page.locator('#rafCloudEmail').fill('fixture@example.test')
  page.locator('#rafCloudPassword').fill('incorrect')
  page.locator('#rafCloudEnter').click()
  expect(page.locator('#rafCloudAccountState')).to_contain_text('Credenciais')
  assert calls==['login']
  page.locator('#rafCloudPassword').fill('fixture-password-long')
  page.locator('#rafCloudRemember').check()
  page.locator('#rafCloudEnter').click()
  expect(page.locator('#cloudBadge')).to_have_text('Nuvem vazia')
  expect(page.locator('#rafCloudAccountState')).to_contain_text('Sessão ativa')
  assert page.evaluate("!!localStorage.getItem('raf-account-session-v1')")
  assert page.evaluate("!JSON.stringify(localStorage).includes('fixture-password-long')")
  page.reload()
  expect(page.locator('#rafCloudAccountState')).to_contain_text('Sessão ativa')
  second=ctx.new_page()
  second.goto(url+'agenda.html?history=1&day=2026-11-30')
  expect(second.locator('#rafCloudAccountState')).to_contain_text('Sessão ativa')
  expect(second.locator('#histResults')).to_contain_text('Histórico online atualizado')
  assert 'history' in calls
  second.locator('#rafCloudAccount summary').click()
  second.locator('#rafCloudLogout').click()
  expect(page.locator('#rafCloudAccountState')).to_contain_text('Entre')
  expect(second.locator('#histResults')).to_contain_text('Entre na conta RAF')
  assert page.evaluate("!localStorage.getItem('raf-account-session-v1')")
  assert calls.count('login')==2
  b.close()
 print('Conta RAF: login recusado/aceito, sessão lembrada entre páginas, logout entre abas e cabeçalhos autenticados aprovados com fixtures.')
finally:
 server.shutdown()
