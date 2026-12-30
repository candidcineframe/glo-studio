#!/usr/bin/env python3
"""Test copy of "our album choice": python3 tests/choice-demo/build.py OUT-FOLDER. Made-up couple, drawn pictures, nothing leaves the page.
The real gallery.html, album-pages.js and gallery-admin.js run in it, against the pretend server in server.js."""
import pathlib, re, shutil, sys
from PIL import Image, ImageDraw, ImageFont, ImageOps
here = pathlib.Path(__file__).resolve().parent; R = here.parent.parent; O = pathlib.Path(sys.argv[1]); (O / 'pics').mkdir(parents=True, exist_ok=True)
rd = lambda f: (R / f).read_text()
strip = lambda s: re.sub(r'((?:src|href)="[\w./-]+\.(?:js|css|png|svg))\?[^"]*"', r'\1"', s)
g = strip(rd('gallery.html')).replace('location.search', "'?g=samplechoice000000000000'").replace("CFG.supabaseUrl.replace(/\\/$/,'')+'/storage/v1/object/public/gallery/'", "'pics/'")
g = re.sub(r'<link rel="icon"[^>]*>\n?|<meta name="robots"[^>]*>', '', g).replace('assets/ccf-logo.png?r=4', 'assets/ccf-logo.png')
assert "'pics/'" in g
BAR = '<p style="margin:0;padding:2px 14px;background:#fff;color:#444;font:14px/1.4 system-ui,sans-serif;border-bottom:1px solid #ddd">Test copy, made-up couple. <a href="index.html" style="color:#333;display:inline-block;padding:12px 4px">Back to the start</a></p>'
g = g.replace('<body>', '<body>' + BAR).replace('<script src="config.js"></script>', '<script>window.GLO_CONFIG={supabaseUrl:"https://example.com",supabaseKey:"none"}</script>').replace('<script src="album-pages.js"></script>', '<script src="album-pages.js"></script>\n<script src="server.js"></script>')
(O / 'gallery.html').write_text(g)
a = rd('gallery-admin.js').replace("CFGU()+'/storage/v1/object/public/gallery/'", "'pics/'"); assert "'pics/'" in a
(O / 'gallery-admin.js').write_text(a)
style = re.search(r'<style>.*?</style>', rd('index.html'), re.S).group(0)
fonts = re.search(r'<link href="https://fonts.googleapis[^>]*>', rd('index.html')).group(0)
(O / 'books.html').write_text((here / 'books.html').read_text().replace('<!--style-->', fonts + style).replace('<!--bar-->', BAR))
for f in ('album-pages.js', 'ccf-look.css'): shutil.copy(R / f, O / f)
for f in ('server.js', 'index.html'): shutil.copy(here / f, O / f)
(O / 'assets').mkdir(exist_ok=True); shutil.copy(R / 'assets/ccf-logo.png', O / 'assets/ccf-logo.png')
src = sorted((R / 'tests/one-look-demo/pics').glob('IMG_*.jpg')); font = ImageFont.load_default(34)
for n in range(1, 43):   # 42 pictures from the 16 drawings: tall ones cut from the middle, some turned over, each with its number
    im = Image.open(src[(n * 7) % 16]).convert('RGB'); w, h = im.size
    if n % 3 == 0: im = im.crop((250, 0, 650, 600)).resize((600, 900), Image.LANCZOS)
    if (n // 16) % 2: im = ImageOps.mirror(im)
    d = ImageDraw.Draw(im); d.rounded_rectangle((im.width - 84, im.height - 60, im.width - 14, im.height - 14), 12, fill='white'); d.text((im.width - 49, im.height - 37), str(n), fill='#33414E', font=font, anchor='mm')
    im.save(O / f'pics/IMG_{4000 + n}.jpg', quality=80, optimize=True)
print('built', O)
