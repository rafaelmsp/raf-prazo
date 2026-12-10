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
  page.add_init_script("""sessionStorage.setItem('raf-account-session-v1',JSON.stringify({access_token:'fixture-token',refresh_token:'fixture-refresh',expires_at:4102444800,user_id:'00000000-0000-4000-8000-000000000001',remember:false}))""")
  page.route('**/rest/v1/raf_suite_members_v1?*',lambda r:r.fulfill(status=200,content_type='application/json',body='[{"user_id":"00000000-0000-4000-8000-000000000001"}]'))
  page.route('**/rest/v1/raf_acesso_bases_v1?*',lambda r:r.fulfill(status=200,content_type='application/json',body='[]'))
  errors=[]
  page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto(url+'procedimentos/')
  expect(page.locator('#statCards')).to_have_text('13')
  expect(page.locator('#areaGrid button')).to_have_count(5)
  expect(page.locator('#artGallery .gallery-card')).to_have_count(47)
  page.locator('#collapseList').click()
  expect(page.locator('#listControls')).to_be_hidden()
  page.locator('#collapseList').click()
  expect(page.locator('#listControls')).to_be_visible()
  expect(page.locator('#items button')).to_have_count(13)
  page.locator('#search').fill('tutela')
  expect(page.locator('#items button')).to_have_count(1)
  page.locator('#items button').click()
  expect(page.locator('#detail meter')).to_be_visible()
  expect(page.locator('#detail meter')).to_have_attribute('value','0')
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
  expect(page.locator('#items button')).to_have_count(13)
  page.locator('#items button').first.click()
  expect(page.locator('#detail .steps li')).to_have_count(3)
  page.get_by_role('button',name='Adicionar aos favoritos').click()
  page.locator('#favoritesOnly').check()
  expect(page.locator('#items button')).to_have_count(1)
  page.locator('#favoritesOnly').uncheck()
  page.locator('#access > summary').click()
  page.locator('.manual-import summary').click()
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
  page.locator('#lockPrivate').click()
  expect(page.locator('#accessState')).to_have_text('Demonstração pública')
  assert 'Fixture privada fictícia' not in page.locator('body').inner_text()
  assert 'Fixture privada fictícia' not in page.locator('#referencePage').text_content()
  assert 'TESTE PRIVADO FICTÍCIO' not in page.locator('body').text_content()
  # Verify the production blob exactly, then exercise the UI with a synthetic encrypted fixture.
  import hashlib
  encrypted=(root/'procedimentos/assets/base-v6.enc').read_bytes()
  assert len(encrypted)==295517
  assert hashlib.sha256(encrypted).hexdigest()=='f24ed86778b481cd6609bf53d0bb177b6997962aace1bbe03e7eabcc3f909f97'
  fake=page.evaluate("""async fixture=>{const raw=crypto.getRandomValues(new Uint8Array(32)),key=await crypto.subtle.importKey('raw',raw,{name:'AES-GCM'},false,['encrypt']);const iv=Uint8Array.from(atob('EJOGzuhwppWtmWo2'),c=>c.charCodeAt(0));const cipher=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,new TextEncoder().encode(JSON.stringify(fixture)));return {key:btoa(String.fromCharCode(...raw)).replace(/\\+/g,'-').replace(/\\//g,'_').replace(/=+$/,''),cipher:Array.from(new Uint8Array(cipher))}}""",fixture)
  page.route('**/assets/base-v6.enc?*',lambda route:route.fulfill(status=200,content_type='application/octet-stream',body=bytes(fake['cipher'])))
  page.locator('#access > summary').click()
  page.locator('#privateKey').fill('chave-incorreta')
  page.locator('#unlockPrivate').click()
  expect(page.locator('#importStatus')).to_contain_text('Não foi possível abrir')
  page.locator('#privateKey').fill(fake['key'])
  page.locator('#unlockPrivate').click()
  expect(page.locator('#accessState')).to_have_text('Somente nesta sessão')
  expect(page.locator('#privateKey')).to_have_value('')
  page.reload()
  expect(page.locator('#accessState')).to_have_text('Demonstração pública')
  page.locator('#access > summary').click()
  page.locator('#privateKey').fill(fake['key'])
  page.locator('#rememberPrivate').check()
  page.locator('#unlockPrivate').click()
  expect(page.locator('#accessState')).to_have_text('Acesso lembrado neste dispositivo')
  assert page.evaluate("RAFProcedureAccess.read().then(k=>k.type==='secret' && k.extractable===false)")
  assert fake['key'] not in page.evaluate("JSON.stringify(localStorage)")
  page.reload()
  expect(page.locator('#accessState')).to_have_text('Acesso lembrado neste dispositivo')
  page.locator('#lockPrivate').click()
  expect(page.locator('#accessState')).to_have_text('Demonstração pública')
  expect(page.locator('#importStatus')).to_contain_text('Chave lembrada removida')
  page.reload()
  expect(page.locator('#accessState')).to_have_text('Demonstração pública')
  assert page.evaluate('RAFProcedureAccess.read().then(k=>!k)')
  page.unroute('**/assets/base-v6.enc?*')
  page.locator('#theme').click()
  expect(page.locator('html')).to_have_attribute('data-theme','dark')
  page.locator('#visualSettings summary').first.click()
  page.locator('#artZip').set_input_files({'name':'invalid.zip','mimeType':'application/zip','buffer':b'not a zip'})
  expect(page.locator('#artMessage')).to_contain_text('Pacote recusado')
  page.locator('#visualSettings summary').first.click()
  for w in [320,390,800,1440]:
   page.set_viewport_size({'width':w,'height':850})
   assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1'),w
   if w<=760:
    page.locator('#menuToggle').click()
    expect(page.locator('#mainNav')).to_be_visible()
    page.locator('#menuToggle').click()
    expect(page.locator('#mainNav')).to_be_hidden()
   page.locator('#items button').first.click()
   assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1'),w
  # A positive ZIP install/reload/removal uses 47 copies of a public fixture.
  # The real package's exact SHA-256 values are fixed by art.js; the fixture
  # overrides only those expected digests in an isolated test context.
  import io,zipfile,re
  pack_context=b.new_context(viewport={'width':390,'height':850})
  art_page=pack_context.new_page()
  art_page.add_init_script("""sessionStorage.setItem('raf-account-session-v1',JSON.stringify({access_token:'fixture-token',refresh_token:'fixture-refresh',expires_at:4102444800,user_id:'00000000-0000-4000-8000-000000000001',remember:false}))""")
  art_page.route('**/rest/v1/raf_suite_members_v1?*',lambda r:r.fulfill(status=200,content_type='application/json',body='[{"user_id":"00000000-0000-4000-8000-000000000001"}]'))
  art_page.route('**/rest/v1/raf_acesso_bases_v1?*',lambda r:r.fulfill(status=200,content_type='application/json',body='[]'))
  art_code=(root/'procedimentos/art.js').read_text(encoding='utf-8')
  expected=json.loads(re.search(r'const RAF_ART_HASHES=Object\.freeze\((\{.*?\})\);',art_code).group(1))
  assert len(expected)==47
  published_manifest=json.loads((root/'procedimentos/assets/premium/manifest.json').read_text(encoding='utf-8'))
  assert {a['arquivo']:a['sha256'] for a in published_manifest['assets']}==expected
  for asset in published_manifest['assets']:
   data=(root/'procedimentos/assets/premium'/asset['arquivo']).read_bytes()
   assert len(data)==asset['bytes'] and hashlib.sha256(data).hexdigest()==asset['sha256']
   assert data[:4]==b'RIFF' and data[8:12]==b'WEBP'
  expect(page.locator('#artState')).to_have_text('47 artes publicadas')
  assert page.evaluate("document.querySelector('.hero-art').src.includes('/assets/premium/') && document.querySelector('.hero-art').naturalWidth>0")
  fixture_art=(root/'serventia/assets/recuperadas/identidade/balanca.webp').read_bytes()
  digest=hashlib.sha256(fixture_art).hexdigest()
  fixture_code=art_code.replace(json.dumps(expected,ensure_ascii=False,separators=(',',':')),json.dumps({k:digest for k in expected},separators=(',',':')))
  assert fixture_code!=art_code
  art_page.route('**/art.js?v=3',lambda route:route.fulfill(status=200,content_type='application/javascript',body=fixture_code))
  stream=io.BytesIO()
  with zipfile.ZipFile(stream,'w',compression=zipfile.ZIP_DEFLATED) as z:
   for k in expected:
    z.writestr('RAF_Procedimentos_Artes_Premium/'+k,fixture_art)
  art_page.goto(url+'procedimentos/')
  art_page.locator('#visualSettings > summary').click()
  art_page.locator('#artZip').set_input_files({'name':'fixture.zip','mimeType':'application/zip','buffer':stream.getvalue()})
  expect(art_page.locator('#artState')).to_have_text('47 artes instaladas neste navegador')
  expect(art_page.locator('#artMessage')).to_contain_text('47 artes originais instaladas')
  assert art_page.evaluate("document.querySelector('.hero-art').src.startsWith('blob:')")
  art_page.reload()
  expect(art_page.locator('#artState')).to_have_text('47 artes instaladas neste navegador')
  art_page.locator('#visualSettings > summary').click()
  art_page.locator('#artReset').click()
  expect(art_page.locator('#artState')).to_contain_text('Ícones de reserva')
  art_page.reload()
  expect(art_page.locator('#artState')).to_contain_text('Ícones de reserva')
  pack_context.close()
  page.goto(url)
  expect(page.locator('#navRafProcedimentos')).to_have_count(1)
  expect(page.locator('#rafProcedimentosHome')).to_have_count(1)
  assert page.locator('#rafProcedimentosHome').get_attribute('href')=='./procedimentos/'
  assert not errors,errors
  b.close()
 print('RAF Procedimentos: navegação, busca, filtros, árvores, checklist, importação, privacidade, tema e larguras aprovados.')
finally:
 server.shutdown()
