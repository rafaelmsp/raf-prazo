"""Navegação e download de PDF local do Manual 2º JEC — sem publicar arquivo restrito."""
from __future__ import annotations
import http.server
import pathlib
import socketserver
import threading
import hashlib
import json
from playwright.sync_api import sync_playwright

ROOT=pathlib.Path(__file__).resolve().parents[1]
SHOT=ROOT/"tests"/"screenshots-premium"

class Handler(http.server.SimpleHTTPRequestHandler):
    def __init__(self,*args,**kwargs):
        super().__init__(*args,directory=str(ROOT),**kwargs)
    def log_message(self,*args): pass

class Server(socketserver.ThreadingTCPServer):
    allow_reuse_address=True

def fixture_pdf():
    content=b"BT /F1 15 Tf 30 550 Td (Manual PDF de teste local) Tj ET\n"
    objects=[
        b"<< /Type /Catalog /Pages 2 0 R >>",
        b"<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
        b"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 450 600] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
        b"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
        b"<< /Length "+str(len(content)).encode()+b" >>\nstream\n"+content+b"endstream",
    ]
    buf=b"%PDF-1.4\n"
    offsets=[0]
    for i,obj in enumerate(objects,1):
        offsets.append(len(buf))
        buf+=str(i).encode()+b" 0 obj\n"+obj+b"\nendobj\n"
    index=len(buf)
    buf+=b"xref\n0 "+str(len(offsets)).encode()+b"\n0000000000 65535 f \n"
    for pos in offsets[1:]:buf+=f"{pos:010d} 00000 n \n".encode()
    buf+=b"trailer\n<< /Root 1 0 R /Size "+str(len(offsets)).encode()+b" >>\nstartxref\n"+str(index).encode()+b"\n%%EOF\n"
    return buf

def check(browser,base,width):
    context=browser.new_context(viewport={"width":width,"height":900},accept_downloads=True,
                                locale="pt-BR",color_scheme="light")
    page=context.new_page()
    page.add_init_script("""sessionStorage.setItem('raf-account-session-v1',JSON.stringify({access_token:'fixture-token',refresh_token:'fixture-refresh',expires_at:4102444800,user_id:'00000000-0000-4000-8000-000000000001',remember:false}))""")
    page.route('**/rest/v1/raf_suite_members_v1?*',lambda r:r.fulfill(status=200,content_type='application/json',body='[{"user_id":"00000000-0000-4000-8000-000000000001"}]'))
    page.route('**/rest/v1/raf_acesso_bases_v1?*',lambda r:r.fulfill(status=200,content_type='application/json',body='[]'))
    errors=[]
    uploads=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.on("request",lambda req: uploads.append(req.url) if req.method in ("POST","PUT","PATCH") else None)
    page.route("**/storage/v1/object/authenticated/raf-manual-privado/**",lambda r:r.fulfill(status=404,content_type="application/json",body='{"statusCode":"404"}'))
    page.goto(base+"/#manual",wait_until="domcontentloaded")
    page.wait_for_url("**/manual.html")
    page.locator("#rafManualSetup").wait_for(state="visible")
    assert page.locator("#rafManualView").is_visible()
    assert page.locator("#rafManualDownload").is_hidden()
    assert page.locator("#rafManualOpen").is_hidden()
    assert "Uso restrito" in page.locator("#rafManualView").inner_text()
    assert "jec@123" not in page.content()
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth+2")
    page.locator("#rafManualFileInput").set_input_files({
        "name":"Manual2JEC_teste.pdf","mimeType":"application/pdf","buffer":fixture_pdf()
    })
    page.locator("#rafManualDownload").wait_for(state="visible")
    assert page.locator("#rafManualOpen").is_visible()
    assert page.locator("#rafManualFrameBox").is_visible()
    assert page.locator("#rafManualFrame").get_attribute("src").startswith("blob:")
    assert page.locator("#rafManualDownload").get_attribute("href").startswith("blob:")
    assert "leitura exclusivamente local" in page.locator("#rafManualFeedback").inner_text()
    with page.expect_download() as result:
        page.locator("#rafManualDownload").click()
    assert result.value.suggested_filename=="Manual2JEC_teste.pdf"
    assert not uploads,f"Selecionar arquivo local nunca deve enviar o documento: {uploads}"
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth+2"),"PDF provoca overflow"
    if width==390:
        SHOT.mkdir(exist_ok=True)
        page.screenshot(path=str(SHOT/"manual-local-390.png"),full_page=True)
    page.locator("#rafManualClear").click()
    assert page.locator("#rafManualDownload").is_hidden()
    assert page.locator("#rafManualFrameBox").is_hidden()
    page.locator("#rafManualFileInput").set_input_files({
        "name":"nao_e_pdf.pdf","mimeType":"application/pdf","buffer":b"hello world"
    })
    page.wait_for_function("document.querySelector('#rafManualFeedback').textContent.includes('não foi identificado como PDF')")
    assert "não foi identificado como PDF" in page.locator("#rafManualFeedback").inner_text()
    assert page.locator("#rafManualDownload").is_hidden()
    assert page.evaluate("""() => !Object.keys(localStorage).some(k=>k.includes('manual'))""")

    page.locator("#rafManualBack").click()
    page.wait_for_url("**/index.html")
    page.locator("#rafUxHome").wait_for(state="visible")
    assert not errors,f"Erros de JavaScript: {errors}"
    print(f"MANUAL_LOCAL_OK {width}px: leitura, abertura, download, privacidade e retorno",flush=True)
    context.close()

def cloud_check(browser,base):
    context=browser.new_context(viewport={"width":1100,"height":800},accept_downloads=True)
    page=context.new_page()
    page.add_init_script("""sessionStorage.setItem('raf-account-session-v1',JSON.stringify({access_token:'fixture-token',refresh_token:'fixture-refresh',expires_at:4102444800,user_id:'00000000-0000-4000-8000-000000000001',remember:false}))""")
    page.route('**/rest/v1/raf_suite_members_v1?*',lambda r:r.fulfill(status=200,content_type='application/json',body='[{"user_id":"00000000-0000-4000-8000-000000000001"}]'))
    pdf=fixture_pdf()
    sha=hashlib.sha256(pdf).hexdigest()
    script=(ROOT/"assets"/"manual-conta.js").read_text().replace("SIZE=72288070",f"SIZE={len(pdf)}").replace("CHUNK=4194304","CHUNK=256").replace("1f03e9032f0c0f983e6aaa0e1ab8af39461c831462d6eeac88373a6a41949bfe",sha)
    page.route("**/assets/manual-conta.js?*",lambda r:r.fulfill(status=200,content_type="application/javascript",body=script))
    objects={}
    def storage(route):
        req=route.request
        assert req.headers.get("authorization")=="Bearer fixture-token"
        name=req.url.rsplit("/",1)[-1]
        if req.method=="POST":
            objects[name]=req.post_data_buffer
            route.fulfill(status=200,content_type="application/json",body="{}")
        elif name in objects:
            route.fulfill(status=200,content_type="application/json" if name=="ready.json" else "application/octet-stream",body=objects[name])
        else:
            route.fulfill(status=404,content_type="application/json",body='{"statusCode":"404"}')
    page.route("**/storage/v1/object/**/raf-manual-privado/**",storage)
    page.route("**/storage/v1/object/raf-manual-privado/**",storage)
    page.goto(base+"/manual.html")
    page.locator("#rafManualSetup").wait_for(state="visible")
    page.locator("#rafManualFileInput").set_input_files({"name":"original.pdf","mimeType":"application/pdf","buffer":pdf})
    page.wait_for_function("!document.querySelector('#rafManualPublish').disabled")
    assert not objects, "A seleção não envia sem confirmação"
    page.on("dialog",lambda dialog:dialog.accept())
    page.locator("#rafManualPublish").click()
    page.wait_for_function("document.querySelector('#rafManualCloudStatus').textContent.includes('Manual aberto')")
    assert json.loads(objects["ready.json"])["sha256"]==sha
    assert b"".join(v for k,v in sorted(objects.items()) if k.endswith(".bin"))==pdf
    page.reload()
    page.wait_for_function("document.querySelector('#rafManualCloudStatus').textContent.includes('Manual aberto')")
    with page.expect_download() as result:
        page.locator("#rafManualDownload").click()
    assert result.value.path().read_bytes()==pdf
    assert page.locator("#rafManualSetup").is_hidden()
    context.close()
    print("MANUAL_CLOUD_OK: upload autorizado, reconstrução íntegra e reabertura sem senha adicional",flush=True)

def main():
    with Server(("127.0.0.1",0),Handler) as server:
        t=threading.Thread(target=server.serve_forever,daemon=True);t.start()
        with sync_playwright() as p:
            browser=p.chromium.launch(headless=True)
            try:
                for width in (360,390,1366):check(browser,f"http://127.0.0.1:{server.server_address[1]}",width)
                cloud_check(browser,f"http://127.0.0.1:{server.server_address[1]}")
            finally:browser.close()
        server.shutdown()

if __name__=="__main__":main()
