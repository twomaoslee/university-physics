#!/usr/bin/env python3
"""Build the course site from the approved materials and Quarto decks."""
from pathlib import Path
from datetime import datetime
from zoneinfo import ZoneInfo
from html import escape as e
import argparse,hashlib,json,shutil,subprocess,re,tempfile
from slides import copy_deck, digest
SITE=Path(__file__).resolve().parents[1];ROOT=SITE.parent;DIST=SITE/'dist'
materials=json.loads((SITE/'materials.json').read_text())
parser=argparse.ArgumentParser(description=__doc__)
parser.add_argument('--home-only',action='store_true',help='Rebuild site chrome and homepage using the existing published material snapshot')
args=parser.parse_args()
DIST.mkdir(exist_ok=True)
for name in ['site.css','site.js','reader.html','reader.css','reader.js']:shutil.copy2(SITE/name,DIST/name)
shutil.copytree(SITE/'assets',DIST/'assets',dirs_exist_ok=True)
(DIST/'pdf').mkdir(exist_ok=True)
public=[];search=[];hashes={}
if args.home_only:
 public=json.loads((DIST/'materials.json').read_text())
 hashes=json.loads((SITE/'material-state.json').read_text())['sha256']
slide_stage=tempfile.TemporaryDirectory(prefix='b1-slides-', dir=SITE/'tmp' if (SITE/'tmp').exists() else SITE)
slide_dir=Path(slide_stage.name)
for m in ([] if args.home_only else materials):
 if m['kind']=='chapter':
  number=f'{m["number"]:02d}'
  assert m['status']=='published' and m['video_status']=='pending'
  assert m['file']==f'slides/chapter{number}/lecture{number}.html'
  source=(ROOT/m['source']).resolve()
  assert source.parent.parent==(ROOT/'Quarto课件').resolve()
  assert source.parent.name.startswith(f'第{number}章-') and source.name==f'lecture{number}.html'
  target=slide_dir/f'chapter{number}'
  copy_deck(source,target)
  data={k:v for k,v in m.items() if k!='source'}
  data['sha256']=digest(target/source.name)
  public.append(data)
  hashes[m['file']]=data['sha256']
  continue
 assert m['kind']=='document' and m['id'] in ('syllabus','calendar')
 source=(ROOT/m['source']).resolve();assert source.is_relative_to(ROOT.resolve())
 target=DIST/m['file'];shutil.copy2(source,target)
 pages=subprocess.check_output(['pdftotext','-layout',str(source),'-'],text=True).split('\f')
 if not pages[-1].strip():pages.pop()
 data={k:v for k,v in m.items() if k!='source'}
 data.update(pages=len(pages),size=f'{target.stat().st_size/1048576:.1f} MB',sha256=hashlib.sha256(target.read_bytes()).hexdigest())
 public.append(data);hashes[m['file']]=data['sha256']
 for n,page in enumerate(pages,1):search.append(dict(id=m['id'],page=n,text=re.sub(r'\s+',' ',page).strip()))
slides=DIST/'slides'
if not args.home_only:
 if slides.exists():shutil.rmtree(slides)
 shutil.copytree(slide_dir,slides)
slide_stage.cleanup()
if not args.home_only:
 (DIST/'materials.json').write_text(json.dumps(public,ensure_ascii=False,separators=(',',':')))
 (DIST/'search-index.json').write_text(json.dumps(search,ensure_ascii=False,separators=(',',':')))
chapters=[m for m in public if m['kind']=='chapter'];parts=[]
for m in chapters:
 title='绪论' if m['number']==0 else f'第 {m["number"]} 章：{m["title"]}'
 actions=(
  f'<a class="action primary" href="{m["file"]}" target="_blank" rel="noopener" '
  f'aria-label="在新标签页打开{e(title,quote=True)}课件">课堂课件</a>'
  '<details class="video-entry"><summary class="action">科普视频 · 待发布</summary>'
  f'<p>{e(m["title"])}的科普视频将在这里提供。</p></details>'
 )
 parts.append(f'<article class="lecture" id="{m["id"]}" data-unit="{m["unit"]}" data-search="{e(m["title"]+" "+m["description"]+" "+m["topics"],quote=True)}"><div class="lecture-number">{m["number"]:02d}</div><div><h3>{title}</h3><p>{m["description"]}</p><p class="file-info">{m["unit"]}</p></div><div class="actions">{actions}</div></article>')
plans={0:('第 1 周',2),1:('第 1—2 周',6),2:('第 3—4 周',6),3:('第 4—5 周',8),5:('第 6—7 周',6),6:('第 8—9 周',10),8:('第 10—13 周',12),9:('第 12—14 周',6),10:('第 14—16 周',8)}
units=[]
for unit,desc in [('力学','从运动描述到运动规律'),('振动、波与光','从局部振动到波的传播与叠加'),('热学','从微观统计到宏观过程')]:
 li=[]
 for m in chapters:
  if m['unit']!=unit:continue
  week,h=plans[m['number']]
  li.append(f'<li><span class="num">{m["number"]:02d}</span><div><a href="#{m["id"]}">{m["title"]}</a><p>{week}</p></div><span class="hours">{h} 学时</span></li>')
 units.append(f'<article class="unit"><div><h3>{unit}</h3><small>{desc}</small></div><ol>{"".join(li)}</ol></article>')
resources=[]
for m in public:
 if m['kind']!='document':continue
 resources.append(f'<article class="reading"><h3>{m["title"]}</h3><p>{m["description"]}</p><p class="file-info">{m["pages"]} 页 · {m["size"]}</p><div class="resource-links"><a href="reader.html?id={m["id"]}">在线阅读 →</a><a href="{m["file"]}" download>下载 PDF ↓</a></div></article>')
stamp_path=SITE/'material-state.json';old=json.loads(stamp_path.read_text()) if stamp_path.exists() else {}
updated=old.get('updated') if old.get('sha256')==hashes else datetime.now(ZoneInfo('Asia/Shanghai')).strftime('%Y-%m-%d')
stamp_path.write_text(json.dumps(dict(updated=updated,sha256=hashes),ensure_ascii=False,indent=2)+'\n')
text=(SITE/'index.template.html').read_text()
for a,b in {'{{CHAPTERS}}':'\n'.join(parts),'{{CURRICULUM}}':'\n'.join(units),'{{RESOURCES}}':'\n'.join(resources),'{{UPDATED}}':updated}.items():text=text.replace(a,b)
(DIST/'index.html').write_text(text);(DIST/'.nojekyll').touch()
(DIST/'robots.txt').write_text('User-agent: *\nAllow: /\nSitemap: https://zimin.li/university-physics/sitemap.xml\n')
(DIST/'sitemap.xml').write_text('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>https://zimin.li/university-physics/</loc></url></urlset>')
print(f"Built {len(chapters)} HTML decks and {len(public)-len(chapters)} teaching documents.")
