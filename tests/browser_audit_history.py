"""Browser regression with fictional Excel reports and a mocked private cloud."""
from pathlib import Path
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from functools import partial
from urllib.parse import parse_qs, urlsplit
import os
from playwright.sync_api import sync_playwright, expect

root = Path(__file__).resolve().parents[1]
server = ThreadingHTTPServer(('127.0.0.1', 0), partial(SimpleHTTPRequestHandler, directory=str(root)))
Thread(target=server.serve_forever, daemon=True).start()
url = f'http://127.0.0.1:{server.server_port}/agenda.html?view=auditoria'
user = '00000000-0000-4000-8000-000000000001'
session, files, errors = {}, {}, []

def api(route):
    req = route.request
    assert req.headers.get('authorization') == 'Bearer fixture-token'
    args = parse_qs(urlsplit(req.url).query)
    data = []
    if 'raf_suite_members' in req.url:
        data = [{'user_id': user}]
    elif 'raf_auditoria_sessao' in req.url:
        if req.method in ('POST', 'PATCH'):
            assert req.method != 'PATCH' or args['revision'] == [f'eq.{session["revision"]}']
            session.update(req.post_data_json)
        if session:
            data = [session]
    else:
        if req.method == 'POST':
            part = req.post_data_json
            assert part['user_id'] == user
            files.setdefault(part['file_id'], {})[part['part']] = part
            data = [part]
        else:
            file_id = args['file_id'][0][3:]
            data = list(files.get(file_id, {}).values())
    route.fulfill(json=data)

def import_excel(page, name, process):
    content = f'<html><table><tr><th>Processo</th><th>Tarefas</th></tr><tr><td>{process}</td><td>Conferência fictícia</td></tr></table></html>'.encode()
    with page.expect_file_chooser() as chooser:
        page.locator('[data-aud-act=import-excel]').click()
    chooser.value.set_files({'name': name, 'mimeType': 'application/vnd.ms-excel', 'buffer': content})
    page.get_by_role('button', name='Importar registros').click()
    expect(page.locator('.aud-sheet')).to_contain_text(process)
    return content

try:
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=os.environ.get('RAF_TEST_CHROMIUM'), args=['--no-sandbox'])
        def setup():
            pg = browser.new_page(accept_downloads=True, viewport={'width':1440,'height':900})
            # Regressão de histórico não deve depender dos lembretes do expediente.
            # 09h de Brasília, antes de qualquer alarme; timers continuam funcionando.
            pg.clock.set_fixed_time('2026-12-16T12:00:00Z')
            pg.add_init_script(f"""sessionStorage.setItem('raf-account-session-v1',JSON.stringify({{access_token:'fixture-token',refresh_token:'fixture-refresh',expires_at:4102444800,user_id:'{user}',remember:false}}))""")
            
            for table in ('raf_suite_members_v1', 'raf_auditoria_sessao_v1', 'raf_auditoria_arquivo_v1'):
                pg.route(f'**/rest/v1/{table}?*', api)
            pg.on('dialog', lambda d:d.accept())
            pg.on('pageerror', lambda e:errors.append(str(e)))
            pg.goto(url, wait_until='domcontentloaded')
            expect(pg.locator('html')).to_have_attribute('data-raf-auth','ready')
            return pg

        first = setup()
        a = '0000001-01.2026.8.19.0000'
        b = '0000002-02.2026.8.19.0000'
        original = import_excel(first, 'auditoria-a.xls', a)
        first.evaluate("""() => {const row=state.audits[0]; row.notes='Conferido no trabalho'; row.auditReview='regular'; saveAuditDelta(row,'Auditoria alterada');}""")
        first.locator('[data-aud-act=cloud-save]').click()
        expect(first.locator('[data-aud-cloud-status]').first).to_contain_text('Online', timeout=12000)
        first.locator('[data-aud-act=clear]').click()
        first.locator('.aud-clear-confirm').click()
        expect(first.locator('.aud-clear-dialog')).to_have_count(0)
        import_excel(first, 'auditoria-b.xls', b)
        expect(first.locator('[data-aud-cloud-status]').first).to_contain_text('Online', timeout=15000)
        assert len(session['payload']['history']) == 1
        assert len(files) == 3
        second = setup()
        second.locator('[data-aud-act=cloud-open]').click()
        expect(second.locator('.aud-sheet')).to_contain_text(b)
        second.locator('[data-aud-act=history]').click()
        expect(second.locator('.aud-original-dialog')).to_contain_text('auditoria-a.xls')
        with second.expect_download() as saved:
            second.get_by_role('button', name='Baixar original').click()
        assert saved.value.suggested_filename == 'auditoria-a.xls'
        assert saved.value.path().read_bytes() == original
        second.get_by_role('button', name='Reabrir conferência').click()
        expect(second.locator('.aud-sheet')).to_contain_text(a)
        assert second.evaluate('state.audits[0].notes') == 'Conferido no trabalho'
        assert second.evaluate('state.audits[0].auditReview') == 'regular'
        expect(second.locator('[data-aud-cloud-status]').first).to_contain_text('Online', timeout=15000)
        assert len(session['payload']['history']) == 2
        assert not errors, errors
        print('OK: upload, archive, new report, separate browser, original bytes and restored notes/classification.')
finally:
    server.shutdown()
