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
  if tag=='script': assert a.get('src','').split('?')[0] in ('app.js','assets/catalog.js','assets/conteudo.js','assets/base-protegida.js','assets/fundamentacao.js','../assets/raf-account.js','../assets/raf-entry.js','../assets/raf-navigation.js')
p=Check();p.feed(html)
assert len(p.ids)==len(set(p.ids))
assert set(re.findall(r"\$\('([^']+)'\)",js))<=set(p.ids)
assert "connect-src https://ofzclrvndcsrevvyqufd.supabase.co;" in html
assert "script-src 'self';" in html
assert 'raf-account.js' in html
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
assert len(base64.b64decode(seed['cipher']))==1867
assert 'password' not in seed and 'people' not in seed
print('22 explanatory records and encrypted historical envelope validated.')

assert 'raf-account.js?v=4' in html and "getPrivateBase('serventia')" in js
assert 'unlockSeed' not in html and 'base-protegida.js' not in html
assert 'deviceClear()' in js and 'restoreAccess' not in js
print('Central account access only; prior device cache is retired.')

# Generic asset recovery and legal catalogue consistency.
extra=json.loads((root/'assets/recuperadas/manifesto.json').read_text())['files']
assert len(extra)==36 and len(set(extra))==36
for path in extra:
 assert (root/'assets/recuperadas'/path).read_bytes()[:4]==b'RIFF'
legal=json.loads((root/'assets/fundamentacao.js').read_text().split('window.RAF_LEGAL = ',1)[1].strip().rstrip(';'))
assert set(legal['roles'])=={x['id'] for x in art}
assert len(legal['topics'])==35
for ids in legal['roles'].values():
 assert ids and all(t in legal['topics'] for t in ids)
for topic in legal['topics'].values():
 assert topic[1] and all(ref[0] in legal['laws'] for ref in topic[1])
for pattern,ids in legal['rules']:
 re.compile(pattern)
 assert all(t in legal['topics'] for t in ids)
assert all(x['url'].startswith('https://') for x in legal['laws'].values())
print('36 recovered images; 35 legal topics; 22 functional records; no private task list published.')

# Recovered roadmap glyphs (seven tiles from the original reference art).
sprite=(root/'assets/recuperadas/roadmap-sprite.png').read_bytes()
assert sprite[:8]==bytes.fromhex('89504e470d0a1a0a')
import struct
assert struct.unpack('>II',sprite[16:24])==(32,224)
assert 'premiumRoadmap()' in js and 'premiumShortcuts()' in js

