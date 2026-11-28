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
  if tag=='script': assert a.get('src')=='app.js'
p=Check();p.feed(html)
assert len(p.ids)==len(set(p.ids))
assert set(re.findall(r"\$\('([^']+)'\)",js))<=set(p.ids)
assert "connect-src 'none'" in html
assert 'AES-GCM' in js
assert not (root/'data').exists()
for path in [root.parent/'index.html',root.parent/'src/template.html']:
 assert 'id="navRafServentia"' in path.read_text()
print('Static checks passed; no internal seed packaged.')
