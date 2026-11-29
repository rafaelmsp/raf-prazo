from pathlib import Path
from threading import Thread
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
import json
from playwright.sync_api import sync_playwright, expect

root=Path(__file__).resolve().parents[1]
server=ThreadingHTTPServer(('127.0.0.1',0),partial(SimpleHTTPRequestHandler,directory=str(root)))
Thread(target=server.serve_forever,daemon=True).start()
url=f'http://127.0.0.1:{server.server_port}/serventia/'
# Fictitious fixture only: never publish actual internal data.
icon='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+X4XcAAAAASUVORK5CYII='
data={'version':1,'source':'Base fictícia para testes','people':{'p1':{'id':'p1','name':'Pessoa Teste','title':'Função Teste','icon':icon}},'phases':[{'id':'a','title':'Área A','icon':icon,'members':[{'id':'p1','tasks':['Tarefa fictícia']}]},{'id':'b','title':'Área B','icon':icon,'members':[{'id':'p1','tasks':['Outra tarefa']}]}],'history':[]}
try:
 with sync_playwright() as p:
  browser=p.chromium.launch()
  page=browser.new_page(viewport={'width':1440,'height':900})
  errors=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto(url)
  expect(page.locator('#workspace')).to_be_hidden()
  expect(page.locator('#publicGallery .art-tile')).to_have_count(15)
  page.locator('#publicGallery .art-tile').first.click()
  expect(page.locator('#detail')).to_be_visible()
  page.locator('#close').click()
  page.get_by_role('button',name='Mapa da Serventia',exact=True).click()
  expect(page.locator('#publicGallery .art-tile')).to_have_count(7)
  page.get_by_role('button',name='Visão geral',exact=True).click()
  assert page.evaluate("Promise.all(window.RAF_ART.map(async a=>{const i=new Image();i.src=a.path;await i.decode();return i.naturalWidth>0})).then(v=>v.every(Boolean))")
  page.locator('#file').set_input_files({'name':'fixture.json','mimeType':'application/json','buffer':json.dumps(data).encode()})
  expect(page.locator('#metrics')).to_contain_text('1 perfis')
  expect(page.locator('.profile')).to_have_count(1)
  page.locator('.profile').click()
  expect(page.locator('#detail')).to_be_visible()
  expect(page.locator('#detailBody')).to_contain_text('Outra tarefa')
  page.locator('#close').click()
  page.get_by_role('button',name='Mapa da Serventia',exact=True).click()
  expect(page.locator('.node')).to_have_count(2)
  page.locator('#zoom').click()
  expect(page.locator('.map')).to_have_attribute('data-zoom','2')
  page.locator('.node button').first.click()
  expect(page.locator('#detailBody')).to_contain_text('Tarefa fictícia')
  expect(page.locator('#detailBody')).not_to_contain_text('Outra tarefa')
  page.get_by_role('button',name='Ver todas as fases').click()
  expect(page.locator('#detailBody')).to_contain_text('Outra tarefa')
  page.locator('#close').click()
  page.locator('#query').fill('inexistente')
  expect(page.locator('.node')).to_have_count(0)
  page.locator('#query').fill('')
  page.locator('#compact').click()
  expect(page.locator('.node ul')).to_have_count(0)
  page.get_by_role('button',name='Administração',exact=True).click()
  page.get_by_role('textbox',name='Responsável',exact=True).fill('Pessoa Atualizada')
  page.get_by_role('button',name='Salvar perfil').click()
  page.get_by_role('button',name='Histórico',exact=True).click()
  expect(page.locator('#content')).to_contain_text('Pessoa Atualizada')
  page.locator('#password').fill('senha-ficticia-123')
  page.locator('#save').click()
  expect(page.locator('#status')).to_contain_text('criptografada',timeout=15000)
  assert 'Pessoa Atualizada' not in page.evaluate("localStorage.getItem('raf-serventia.v1.encrypted')")
  page.once('dialog',lambda d:d.accept())
  page.locator('#lock').click()
  expect(page.locator('#workspace')).to_be_hidden()
  page.reload()
  page.locator('#password').fill('senha-incorreta-123')
  page.locator('#unlock').click()
  expect(page.locator('#status')).to_contain_text('Não foi possível abrir')
  page.locator('#password').fill('senha-ficticia-123')
  page.locator('#unlock').click()
  expect(page.locator('#metrics')).to_contain_text('2 vínculos',timeout=15000)
  expect(page.locator('.profile')).to_contain_text('Pessoa Atualizada')
  page.set_viewport_size({'width':390,'height':844})
  page.get_by_role('button',name='Mapa da Serventia',exact=True).click()
  expect(page.locator('.node')).to_have_count(2)
  assert page.evaluate('document.documentElement.scrollWidth <= innerWidth + 1')
  page.once('dialog',lambda d:d.accept())
  page.locator('#erase').click()
  assert page.evaluate("localStorage.getItem('raf-serventia.v1.encrypted')") is None
  assert not errors,errors
  browser.close()
 print('Browser tests passed: import, modal, search, map, editing, encryption, history, mobile.')
finally:
 server.shutdown()
