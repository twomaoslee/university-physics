#!/usr/bin/env python3
"""Verify published allowlist, exact PDF bytes, metadata, and local entry points."""
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlsplit,unquote,parse_qs
import hashlib,json,re
SITE=Path(__file__).resolve().parents[1];DIST=SITE/'dist'
source=json.loads((SITE/'materials.json').read_text());public=json.loads((DIST/'materials.json').read_text());byid={m['id']:m for m in public}
documents=[m for m in public if m['kind']=='document']
assert {m['id'] for m in documents}=={'syllabus','calendar'}
chapters=[m for m in public if m['kind']=='chapter']
assert len(chapters)==9 and all(m['status']=='awaiting_html' and 'file' not in m and 'source' not in m for m in chapters)
assert len(public)==len(source)==len(byid)
assert set((DIST/'pdf').glob('*.pdf'))=={DIST/m['file'] for m in documents}
for m in (m for m in source if m['kind']=='document'):
 p=byid[m['id']];data=(DIST/p['file']).read_bytes()
 assert hashlib.sha256(data).hexdigest()==p['sha256']
 original=SITE.parent/m['source']
 if original.is_file():assert data==original.read_bytes(),m['id']
 expected=json.loads((SITE/'material-state.json').read_text())['sha256'][m['file']]
 assert p['sha256']==expected,m['id']
 assert p['pages']>0
class Links(HTMLParser):
 def __init__(self):super().__init__();self.refs=[];self.ids=set()
 def handle_starttag(self,tag,attrs):
  a=dict(attrs)
  if a.get('id'):self.ids.add(a['id'])
  for k in ('href','src'):
   if k in a:self.refs.append(a[k])
errors=[]
for path in DIST.glob('*.html'):
 text=path.read_text();parser=Links();parser.feed(text)
 assert '{{' not in text,path
 assert not re.search(r'/Users/|考试成绩|答题纸|参考答案\.pdf|讲者备注',text),path
 for link in parser.refs:
  url=urlsplit(link)
  if url.scheme or url.netloc:continue
  target=(path.parent/unquote(url.path)).resolve() if url.path else path.resolve()
  if target.is_dir():target=target/'index.html'
  if not target.is_relative_to(DIST.resolve()) or not target.is_file():errors.append((path.name,link))
  if url.path=='reader.html':
   assert parse_qs(url.query).get('id',[''])[0] in {m['id'] for m in documents},link
  if not url.path and url.fragment:assert url.fragment in parser.ids,(path,url.fragment)
for asset in ['pdf.mjs','pdf.worker.mjs','LICENSE']:assert (DIST/'assets/pdfjs'/asset).is_file()
for folder in ['cmaps','standard_fonts','wasm']:assert any((DIST/'assets/pdfjs'/folder).iterdir())
index=json.loads((DIST/'search-index.json').read_text())
for m in documents:
 pages=[p['page'] for p in index if p['id']==m['id']]
 assert pages==list(range(1,m['pages']+1)),m['id']
assert not errors,errors
assert all(p['id'] in {'syllabus','calendar'} for p in index)
assert not list(DIST.rglob('chapter*.pdf'))
for path in DIST.rglob('*'):
 if path.is_file():
  assert path.stat().st_size<95*1024*1024,path
  assert path.suffix.lower() not in ('.pptx','.zip','.py','.docx'),path
acceptance_path=SITE/'release-readiness.json'
if acceptance_path.exists():
 acceptance=json.loads(acceptance_path.read_text())
 assert acceptance['website_visuals']=='passed' and acceptance['reader_operation']=='passed'
 for relative,digest in acceptance['sha256'].items():
  assert hashlib.sha256((SITE/relative).read_bytes()).hexdigest()==digest,relative
print(f'PASS: {len(documents)} exact-source teaching PDFs; 9 pending HTML chapters; no slide PDFs, {len(index)} searchable pages, valid static links and reader IDs; local PDF.js assets present.')
