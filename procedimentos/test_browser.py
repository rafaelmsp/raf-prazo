from pathlib import Path
from threading import Thread
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
from playwright.sync_api import sync_playwright, expect
import json
root=Path(__file__).resolve().parents[1]
server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(root)))
Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/'
try:
 with sync_playwright() as p:
  b=p.chromium.launch()
  page=b.new_page(viewport={'width':1440,'height':900})
  errors=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto(url+'procedimentos/')
  expect(page.locator('#statCards')).to_have_text('4')
  expect(page.locator('#items button')).to_have_count(4)
  page.locator('#search').fill('tutela')
  expect(page.locator('#items button')).to_have_count(1)
  page.locator('#items button').click()
  page.locator('[data-answer="sim"]').click()
  page.locator('[data-answer="nao"]').click()
  expect(page.locator('#detail .warning')).to_contain_text('pedido não apreciado')
  page.locator('#detail input[type="checkbox"]').first.check()
  expect(page.locator('#detail progress')).to_have_attribute('value','1')
  page.get_by_role('button',name='Voltar uma pergunta').click()
  page.locator('[data-answer="nao_sei"]').click()
  expect(page.locator('#detail .danger')).to_be_visible()
  expect(page.locator('#detail progress')).to_have_attribute('value','0')
  page.get_by_role('button',name='Reiniciar consulta').click()
  expect(page.locator('[data-answer="sim"]')).to_be_visible()
  page.get_by_role('button',name='Biblioteca',exact=True).click()
  page.locator('#search').fill('')
  expect(page.locator('#items button')).to_have_count(4)
  page.locator('#items button').first.click()
  expect(page.locator('#detail .steps li')).to_have_count(3)
  page.get_by_role('button',name='Adicionar aos favoritos').click()
  page.locator('#favoritesOnly').check()
  expect(page.locator('#items button')).to_have_count(1)
  page.locator('#favoritesOnly').uncheck()
  page.locator('#access summary').click()
  page.locator('#import').set_input_files({'name':'invalid.json','mimeType':'application/json','buffer':b'{}'})
  expect(page.locator('#importStatus')).to_contain_text('Importação recusada')
  fixture=page.evaluate('JSON.parse(JSON.stringify(window.RAFProcedureDemo))')
  fixture['fonte']['edicao']='Fixture privada fictícia'
  fixture['fichas'][0]['titulo_inventario']='TESTE PRIVADO FICTÍCIO'
  page.locator('#import').set_input_files({'name':'fixture.json','mimeType':'application/json','buffer':json.dumps(fixture).encode()})
  expect(page.locator('#accessState')).to_have_text('Somente nesta sessão')
  page.locator('#items button').first.click()
  expect(page.locator('#detail')).to_contain_text('RASCUNHO EDITORIAL')
  page.get_by_role('button',name='Fontes e revisão').click()
  expect(page.locator('#referencePage')).to_contain_text('Fixture privada fictícia')
  assert page.evaluate("!JSON.stringify(localStorage).includes('TESTE PRIVADO')")
  page.locator('#access summary').click()
  page.locator('#clearPrivate').click()
  expect(page.locator('#accessState')).to_have_text('Demonstração pública')
  assert 'Fixture privada fictícia' not in page.locator('body').inner_text()
  assert 'Fixture privada fictícia' not in page.locator('#referencePage').text_content()
  assert 'TESTE PRIVADO FICTÍCIO' not in page.locator('body').text_content()
  page.locator('#theme').click()
  expect(page.locator('html')).to_have_attribute('data-theme','dark')
  for w in [320,390,800,1440]:
   page.set_viewport_size({'width':w,'height':850})
   assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1'),w
   page.locator('#items button').first.click()
   assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1'),w
  page.goto(url)
  expect(page.locator('#navRafProcedimentos')).to_have_count(1)
  expect(page.locator('#rafProcedimentosHome')).to_have_count(1)
  assert page.locator('#rafProcedimentosHome').get_attribute('href')=='./procedimentos/'
  assert not errors,errors
  b.close()
 print('RAF Procedimentos: navegação, busca, filtros, árvores, checklist, importação, privacidade, tema e larguras aprovados.')
finally:
 server.shutdown()
