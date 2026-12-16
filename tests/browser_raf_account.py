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
  ctx.route('**/rest/v1/raf_suite_members_v1?*',lambda r:r.fulfill(status=200,content_type='application/json',body='[{"user_id":"00000000-0000-4000-8000-000000000001"}]'))
  ctx.route('**/auth/v1/logout?*',lambda r:r.fulfill(status=204,body=''))
  ctx.route('**/rest/v1/raf_pauta_publica_v1?*',cloud)
  ctx.route('**/rest/v1/raf_pauta_historico_v1?*',history)
  page=ctx.new_page()
  page.goto(url)
  expect(page.locator('#rafUxHome')).to_be_visible()
  expect(page.locator('html')).to_have_attribute('data-raf-auth','public')
  assert page.locator('.raf-ux-tile').count()==14
  assert page.locator('.raf-ux-access-badge[data-kind="private"]').count()==7
  assert not calls
  page.goto(url+'prazos/')
  expect(page.locator('html')).to_have_attribute('data-raf-auth','public')
  assert not calls
  page.goto(url+'acompanhamento.html')
  expect(page.locator('#empty')).to_be_visible()
  assert not calls
  page.goto(url)
  if page.locator('#rafTermsDialog').is_visible():
   page.locator('#rafTermsCheckbox').check()
   page.locator('#rafTermsAccept').click()
  page.locator('[data-ux-action="agenda"]').click()
  expect(page.locator('#rafLoginModal')).to_be_visible()
  expect(page.locator('#rafModalReason')).to_contain_text('RAF Agenda')
  assert page.url==url
  page.locator('#rafModalCancel').click()
  expect(page.locator('#rafLoginModal')).to_be_hidden()
  expect(page.locator('#rafUxHome')).to_be_visible()
  ctx.route('**/rest/v1/raf_pauta_acompanhamento_v1?*',lambda r:r.fulfill(status=200,content_type='application/json',body=json.dumps([dict(active=True,revision=2,statuses=[0,1,2,3],updated_at='2026-11-30T16:00:00Z')])))
  page.locator('[data-ux-action="pauta"]').click()
  expect(page.locator('#rows tr')).to_have_count(4)
  expect(page.locator('#summary')).to_contain_text('2 de 4')
  assert page.url.endswith('pauta-publica.html')
  assert not page.locator('#historySave').count()
  page.locator('#rafPautaEdit').click()
  expect(page.locator('#rafLoginModal')).to_be_visible()
  page.locator('#rafModalCancel').click()
  expect(page.locator('#rafLoginModal')).to_be_hidden()
  page.goto(url)
  page.locator('#rafPublicLogin').click()
  expect(page.locator('#rafLoginModal')).to_be_visible()
  assert not calls
  page.locator('#rafEmail').fill('fixture@example.test')
  page.locator('#rafPassword').fill('incorrect')
  page.locator('#rafEnter').click()
  expect(page.locator('#rafLoginStatus')).to_contain_text('Credenciais')
  assert calls==['login']
  page.locator('#rafPassword').fill('fixture-password-long')
  page.locator('#rafShow').click()
  expect(page.locator('#rafPassword')).to_have_attribute('type','text')
  page.locator('#rafShow').click()
  page.locator('#rafRemember').check()
  page.locator('#rafEnter').click()
  expect(page.locator('html')).to_have_attribute('data-raf-auth','public')
  expect(page.locator('#rafLoginModal')).to_be_hidden()
  expect(page.locator('#rafUxHome')).to_be_visible()
  expect(page.locator('#rafPublicLogout')).to_be_visible()
  assert page.locator('.raf-ux-tile').count()==14
  page.goto(url)
  expect(page.locator('html')).to_have_attribute('data-raf-auth','public')
  expect(page.locator('#rafUxHome')).to_be_visible()
  assert calls.count('login')==2
  assert page.evaluate("!!localStorage.getItem('raf-account-session-v1')")
  assert page.evaluate("!JSON.stringify(localStorage).includes('fixture-password-long')")
  page.locator('[data-ux-action="pauta"]').click()
  expect(page.locator('html')).to_have_attribute('data-raf-auth','ready')
  expect(page.locator('#cloudBadge')).to_have_text('Nuvem vazia')
  page.reload()
  expect(page.locator('html')).to_have_attribute('data-raf-auth','ready')
  second=ctx.new_page()
  # Auth/history checks must not be interrupted by real-time Agenda reminders.
  second.clock.set_fixed_time('2026-12-16T12:00:00Z')
  second.goto(url+'agenda.html?history=1&day=2026-11-30')
  expect(second.locator('html')).to_have_attribute('data-raf-auth','ready')
  expect(second.locator('#histResults')).to_contain_text('Histórico online atualizado')
  assert 'history' in calls
  second.on('dialog',lambda d:d.accept())
  second.locator('#rafSuiteLogout').click()
  expect(page.locator('#rows tr')).to_have_count(4)
  expect(second.locator('#rafLogin')).to_be_visible()
  assert page.evaluate("!localStorage.getItem('raf-account-session-v1')")
  assert calls.count('login')==2
  page.goto(url+'pauta.html')
  expect(page.locator('#rows tr')).to_have_count(4)
  assert page.url.endswith('pauta-publica.html')
  page.locator('#filter').select_option('3')
  expect(page.locator('#rows tr')).to_have_count(1)
  for path in ['pauta.html?editar=1','agenda.html','central/','procedimentos/','serventia/','manual.html']:
   page.goto(url+path)
   expect(page.locator('#rafLogin')).to_be_visible()
  # The backend rejects a valid login which is not an authorized member.
  ctx.unroute('**/rest/v1/raf_suite_members_v1?*')
  ctx.route('**/rest/v1/raf_suite_members_v1?*',lambda r:r.fulfill(status=200,content_type='application/json',body='[]'))
  page.locator('#rafEmail').fill('fixture@example.test')
  page.locator('#rafPassword').fill('fixture-password-long')
  page.locator('#rafEnter').click()
  expect(page.locator('#rafLoginStatus')).to_contain_text('não está autorizada')
  assert page.evaluate("!localStorage.getItem('raf-account-session-v1')")
  page.goto(url)
  page.locator('[data-ux-action="manual"]').click()
  expect(page.locator('#rafLoginModal')).to_be_visible()
  expect(page.locator('#rafModalReason')).to_contain_text('Manual do 2º JEC')
  page.locator('#rafModalCancel').click()
  expect(page.locator('#rafLoginModal')).to_be_hidden()
  b.close()
 print('Visão Geral e ferramentas livres abertas sem sessão; módulos internos, login, sessão e logout testados com fixtures.')
finally:
 server.shutdown()
