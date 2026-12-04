#!/usr/bin/env python3
"""Verify the published materials, assets, and student entry points."""
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlsplit,unquote,parse_qs
import hashlib,json,re
from slides import PRIVATE_REFERENCE, SPEAKER_NOTES, digest, references, relative_target
SITE=Path(__file__).resolve().parents[1];DIST=SITE/'dist'
source=json.loads((SITE/'materials.json').read_text());public=json.loads((DIST/'materials.json').read_text());byid={m['id']:m for m in public}
documents=[m for m in public if m['kind']=='document']
assert {m['id'] for m in documents}=={'syllabus','calendar'}
chapters=[m for m in public if m['kind']=='chapter']
assert [m['number'] for m in chapters]==[0,1,2,3,5,6,8,9,10]
assert len({m['file'] for m in chapters})==len(chapters)
state=json.loads((SITE/'material-state.json').read_text())['sha256']
home=(DIST/'index.html').read_text()
for m in chapters:
    number=f'{m["number"]:02d}'
    assert m['status']=='published' and m['video_status']=='pending' and 'source' not in m
    assert m['file']==f'slides/chapter{number}/lecture{number}.html'
    path=DIST/m['file']
    assert digest(path)==m['sha256']==state[m['file']]
    chapter=path.parent.resolve()
    for published in chapter.rglob('*'):
        if published.suffix.lower() not in {'.html','.svg','.css'}:continue
        text=published.read_text()
        if published.suffix.lower()=='.html':
            assert not PRIVATE_REFERENCE.search(text) and not SPEAKER_NOTES.search(text),published
        for link in references(published,text):
            relative_target(published,link,chapter)
    card=re.search(r'<article class="lecture" id="'+m['id']+r'".*?</article>',home).group()
    assert f'href="{m["file"]}"' in card and '科普视频 · 待发布' in card,m['id']
assert 'HTML 课件待发布' not in home
assert {path.name for path in (DIST/'slides').iterdir()}=={f'chapter{m["number"]:02d}' for m in chapters}
assert not (DIST/'videos').exists() and not any('科普' in path.name for path in DIST.rglob('*'))

assert len(public)==len(source)==len(byid)
assert set((DIST/'pdf').glob('*.pdf'))=={DIST/m['file'] for m in documents}
for m in (m for m in source if m['kind']=='document'):
 p=byid[m['id']];data=(DIST/p['file']).read_bytes()
 assert hashlib.sha256(data).hexdigest()==p['sha256']
 original=SITE.parent/m['source']
 if original.is_file():assert data==original.read_bytes(),m['id']
 expected=state[m['file']]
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
  assert path.suffix.lower() not in ('.pptx','.ppt','.zip','.py','.docx','.md','.qmd'),path
acceptance_path=SITE/'release-readiness.json'
if acceptance_path.exists():
 acceptance=json.loads(acceptance_path.read_text())
 assert acceptance['website_visuals']=='passed' and acceptance['reader_operation']=='passed'
 for relative,digest in acceptance['sha256'].items():
  assert hashlib.sha256((SITE/relative).read_bytes()).hexdigest()==digest,relative
print(f'PASS: {len(documents)} exact-source teaching PDFs; 9 HTML chapters with pending science-video entries; no slide PDFs, {len(index)} searchable pages, valid static links and reader IDs; local PDF.js assets present.')
