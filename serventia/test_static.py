from pathlib import Path
from html.parser import HTMLParser
import re
root=Path(__file__).parent
html=(root/'index.html').read_text()
js=(root/'app.js').read_text()
class Check(HTMLParser):
 def __init__(self): super().__init__(); self.ids=[]
 def handle_starttag(self,tag,attrs):
  a=dict(attrs)
  if 'id' in a:self.ids.append(a['id'])
  if tag=='script': assert a.get('src','').split('?')[0] in ('app.js','assets/catalog.js','assets/conteudo.js','assets/base-protegida.js')
p=Check();p.feed(html)
assert len(p.ids)==len(set(p.ids))
assert set(re.findall(r"\$\('([^']+)'\)",js))<=set(p.ids)
assert "connect-src 'none'" in html
assert 'AES-GCM' in js
assert not (root/'data').exists()
for path in [root.parent/'index.html',root.parent/'src/template.html']:
 assert 'id="navRafServentia"' in path.read_text()
print('Static checks passed; no internal seed packaged.')

import json
manifest=(root/'assets/catalog.js').read_text().split('window.RAF_ART = ',1)[1].rstrip().rstrip(';')
art=json.loads(manifest)
assert len(art)==22 and len({x['path'] for x in art})==22
assert sum(x['group']=='personagens' for x in art)==15
assert sum(x['group']=='etapas' for x in art)==7
for x in art:
 assert set(x)=={'id','title','group','path'}
 assert (root/x['path']).read_bytes()[:4]==b'RIFF'
print('22 generic images validated; no personnel dataset published.')

public=json.loads((root/'assets/conteudo.js').read_text().split('window.RAF_CONTENT = ',1)[1].strip().rstrip(';'))
assert set(public)=={x['id'] for x in art}
assert all(len(v)==3 and len(v[2])==3 for v in public.values())
import base64
seed=json.loads((root/'assets/base-protegida.js').read_text().split('window.RAF_SEED = ',1)[1].strip().rstrip(';'))
assert set(seed)=={'version','compression','salt','iv','cipher'}
assert len(base64.b64decode(seed['salt']))==16 and len(base64.b64decode(seed['iv']))==12
assert len(base64.b64decode(seed['cipher']))==1715
assert 'password' not in seed and 'people' not in seed
print('22 explanatory records and encrypted historical envelope validated.')

assert 'remember-label' in html and 'indexedDB.open(rememberDB,1)' in js
assert 'generateKey({name:' in js and 'deviceClear()' in js
print('Opt-in device access and manual lock configured.')
