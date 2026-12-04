"""Optional: convert user-owned TTF files locally; original files remain intact."""
from pathlib import Path
import argparse, re, io
p=argparse.ArgumentParser(); p.add_argument('--confirm-license',action='store_true'); args=p.parse_args()
if not args.confirm_license: p.error('Confirm you have permission to convert and publish these fonts.')
from fontTools.ttLib import TTFont
root=Path(__file__).resolve().parent.parent
weights=['Regular','Medium','SemiBold','Bold']; pages=[root/'index.html',root/'static-site.html']
texts=[x.read_text(encoding='utf-8') for x in pages]
if any('id="site-critical-css"' not in t or 'fonts/UAFSans-Bold.ttf' not in t or "format('woff2')" in t for t in texts): raise SystemExit('Expected unconverted RC3 HTML; no changes applied.')
outputs={}
for weight in weights:
    path=root/'fonts'/f'UAFSans-{weight}.ttf'
    with TTFont(path) as f:
        cmap=f.getBestCmap(); f.flavor='woff2'; b=io.BytesIO(); f.save(b)
    data=b.getvalue()
    with TTFont(io.BytesIO(data)) as check:
        if check.getBestCmap()!=cmap: raise RuntimeError('Glyph map changed')
    outputs[path.with_suffix('.woff2')]=data
for path,data in outputs.items(): path.write_bytes(data); print(path.name,len(data),'bytes')
for path,text in zip(pages,texts):
    for weight in weights:
        old=f"url('fonts/UAFSans-{weight}.ttf') format('truetype')"
        new=f"url('fonts/UAFSans-{weight}.woff2') format('woff2'), "+old
        if text.count(old)!=1: raise RuntimeError('Unexpected CSS')
        text=text.replace(old,new)
    text=text.replace('href="fonts/UAFSans-Bold.ttf" as="font" type="font/ttf"','href="fonts/UAFSans-Bold.woff2" as="font" type="font/woff2"')
    path.write_text(text,encoding='utf-8')
print('Done; original TTF and shared CSS are unchanged.')
