#!/usr/bin/env python3
"""Makes the album page WITHOUT any studio name, from gallery.html, and its films page from films.html: python3 tools/plain-gallery/build.py <out folder>

For work we do for another photographer, who passes the link on to their own clients. The page is the same as gallery.html
(same data, same corrections), but says nothing about who made it: no name, logo, phone number, price or email in the page,
the browser tab, the link preview or the page's source. It must live on a web address that has none of our names either.
Stops with an error if a text it expects has changed in gallery.html, or if any of our names is left.
"""
import re, sys, pathlib
here = pathlib.Path(__file__).resolve().parent
root = here.parent.parent
h = (root / 'gallery.html').read_text()
conf = (root / 'config.js').read_text()
val = lambda k: re.search(k + r":\s*'([^']+)'", conf).group(1)


def swap(old, new, n=1):
    global h
    if h.count(old) != n: raise SystemExit(f'gallery.html has changed: found {h.count(old)} times, expected {n}: {old[:90]}')
    h = h.replace(old, new)


swap('<title>Your gallery · Candid Cine Frame</title>',
     '<title>Album preview</title>\n<meta property="og:title" content="Album preview"><meta property="og:description" content="Look at every page and mark what you would like changed."><meta property="og:type" content="website">')
swap('<link rel="icon" type="image/png" href="assets/app/ccf-website/tab-48.png">',
     '<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%23555\' stroke-width=\'1.6\'%3E%3Cpath d=\'M12 6v14M12 6C9 4 5 4 2 5v14c3-1 7-1 10 1 3-2 7-2 10-1V5c-3-1-7-1-10 1z\'/%3E%3C/svg%3E">')
swap('<meta name="theme-color" content="#E7EDF2">', '<meta name="theme-color" content="#ffffff">')
# the shared look goes into the page itself (its file has our name); plain.css then takes our colours away
look = re.sub(r'/\*.*?\*/\n?', '', (root / 'ccf-look.css').read_text(), flags=re.S)
swap('<link rel="stylesheet" href="ccf-look.css?v=20261228a">\n<style>\n', '<style>\n' + look)
h = re.sub(r'/\* the look .*?\*/\n', '', h, count=1, flags=re.S)
swap('</style></head>', (here / 'plain.css').read_text() + '</style></head>')
swap('<script src="config.js"></script>\n', '')
# our choice first (album-pages.js) is for our own weddings only: the page works without it
h, n = re.subn(r'<script src="album-pages\.js[^"]*"></script>\n', '', h)
if n != 1: raise SystemExit('gallery.html has changed: album-pages.js')
swap('const CFG=window.GLO_CONFIG||{};', "const CFG=window.PAGE_CONFIG||{supabaseUrl:'%s',supabaseKey:'%s'};" % (val('supabaseUrl'), val('supabaseKey')))
swap('Please open the full link we sent you on WhatsApp.', 'Please open the full link you were sent.')
swap('Please contact Candid Cine Frame.', 'Please ask the person who sent it to you.')
swap("document.title=(D.g.title||'Your gallery')+' · Candid Cine Frame';", "document.title=D.g.title||'Album preview';if(D.g.data)D.g.data.sheetPrice=0;D.links={};")
# no way back to a couple's page, no leaves
h, n = re.subn(r"const SPRIG=.*?\n", "", h, count=1)
if n != 1: raise SystemExit('gallery.html has changed: leaves')
h, n = re.subn(r"(?:/\*[^\n]*\*/\n)?function home\(\)\{.*?\n", "", h, count=1)
if n != 1: raise SystemExit('gallery.html has changed: way back')
# the other photographer's own logo, name and details, if they gave them (D.brand = from their account, given by gallery_open; else gallery.data.brand, typed by staff; the logo is a file in the 'gallery' store or a small data: picture)
OWN = '''const own=()=>{const b=D.brand||set().brand||{},c=k=>String(b[k]||'').trim();return{name:c('name'),line:c('line'),phone:c('phone'),insta:c('insta').replace(/^(https?:\\/\\/)?(www\\.)?instagram\\.com\\//i,'').replace(/^@|\\/.*$/g,''),email:c('email'),web:c('web').replace(/^https?:\\/\\//i,'').replace(/\\/$/,''),logo:/^[\\w./-]+\\.(png|jpe?g|webp)$/i.test(c('logo'))?fileUrl(c('logo')):/^data:image\\/(png|jpeg|webp);base64,[\\w+/=]+$/.test(c('logo'))?c('logo'):''}};
function ownHead(){const b=own();return b.logo?`<img class="own" src="${esc(b.logo)}" alt="${esc(b.name||'Logo')}">`:b.name?`<p class="ownn">${esc(b.name)}</p>`:''}
function ownFoot(){const b=own(),L=[b.line&&esc(b.line),b.phone&&`<a href="tel:${esc(b.phone.replace(/[^+\\d]/g,''))}">${esc(b.phone)}</a>`,b.email&&`<a href="mailto:${esc(b.email)}">${esc(b.email)}</a>`,b.web&&`<a href="https://${esc(b.web)}" target="_blank" rel="noopener">${esc(b.web)}</a>`,b.insta&&`<a href="https://www.instagram.com/${esc(encodeURIComponent(b.insta))}/" target="_blank" rel="noopener">@${esc(b.insta)}</a>`].filter(Boolean);return(b.name?`<b>${esc(b.name)}</b><br>`:'')+(L.length?L.join(' · ')+'<br>':'')}
'''.replace('\\\\','\\')
swap("function top(h){", OWN + "function top(h){")
swap('${home()}<header class="cover">${SPRIG}<div class="in"><img src="assets/ccf-logo.png?r=4" alt="Candid Cine Frame">', '<header class="cover"><div class="in">${D?ownHead():\'\'}')
# a film by link would show our Google Drive or YouTube name
swap("const films=()=>items('video')", "const films=()=>items('video').filter(v=>v.path)")
swap("${s.msg?`<p>${esc(s.msg)}</p>`:''}`)}",
     "${s.msg?`<p>${esc(s.msg)}</p>`:''}<p class=\"shr\"><button class=\"btn sm\" data-a=\"share\">Share this album</button></p>`)}")
h, n = re.subn(r'<footer>Candid Cine Frame.*?</footer>', '<footer>${ownFoot()}These are preview copies, smaller than the final files.</footer>', h)
if n != 1: raise SystemExit('gallery.html has changed: footer')
h = re.sub(r'/\* No files here yet:.*?\*/', '', h)
swap('Your photos are being prepared. We will message you as soon as they are ready.', 'The album pages are being prepared. Please come back to this link a little later.')
swap('— Candid Cine Frame', '— Reply')
swap('Your album now goes for printing.', '')
swap("We'll message you when the updated pages are ready.", 'The updated pages will be on this same link.')
swap('Please message us for more changes.', 'Please ask for more changes where you got this link.')
swap("    sendphotos:sendPhotos,", "    share:async()=>{const url=location.href;try{if(navigator.share&&matchMedia('(pointer:coarse)').matches)return await navigator.share({title:document.title,url});await navigator.clipboard.writeText(url);toast('Link copied')}catch(e){if(e.name!=='AbortError')prompt('Copy this link',url)}},\n    sendphotos:sendPhotos,")
swap('window.GALLERY_TEST={reload};\n', '')
# the films of the same gallery: films.html with its scripts inside, treated in the same way
album = h
h = (root / 'films.html').read_text()
h = re.sub(r'<!-- .*? -->\n', '', h)
swap('<title>Your films · Candid Cine Frame</title>', '<title>Films</title>')
swap('<link rel="icon" type="image/png" href="assets/app/ccf-website/tab-48.png">\n', '')
swap('<meta name="theme-color" content="#E7EDF2">', '<meta name="theme-color" content="#ffffff">')
h, n = re.subn(r'<link rel="stylesheet" href="ccf-look\.css[^>]*>\n<style>\n/\* the look .*?\*/\n', lambda m: '<style>\n' + look, h, count=1)
if n != 1: raise SystemExit('films.html has changed: look')
swap('</style></head>', (here / 'plain.css').read_text() + '</style></head>')
code = '\n'.join(re.sub(r'^/\*.*?\*/\n', '', (root / f).read_text(), flags=re.S | re.M) for f in ('film-core.js', 'films.js'))
h, n = re.subn(r'<script src="config\.js"></script>\n<script src="film-core\.js[^>]*></script>\n<script src="films\.js[^>]*></script>', lambda m: '<script>\n' + code + '</script>', h)
if n != 1: raise SystemExit('films.html has changed: scripts')
swap('const CFG=window.GLO_CONFIG||{}', "const CFG=window.PAGE_CONFIG||{supabaseUrl:'%s',supabaseKey:'%s'}" % (val('supabaseUrl'), val('supabaseKey')))
swap('Please open the full link we sent you on WhatsApp.', 'Please open the full link you were sent.')
swap('Please contact Candid Cine Frame.', 'Please ask the person who sent it to you.')
swap("document.title=(D.g.title||'Your films')+' · Candid Cine Frame';", "document.title=D.g.title||'Films';")
# only films uploaded here: a link would show our Google Drive or YouTube name
swap("return items('video').map(i=>{const m=M[i.id]||{}", "return items('video').filter(i=>i.path).map(i=>{const{hd,uhd,dl,pic,...m}=M[i.id]||{}")
h, n = re.subn(r"const SPRIG=.*?\n(?:/\*[^\n]*\*/\n)?const homeUrl=.*?\nconst home=.*?\nconst top=.*?\n", lambda m: OWN + "const homeUrl=()=>'';\nconst top=h=>`<header class=\"cover\"><div class=\"in\">${D?ownHead():''}${h}</div></header>`;\n", h, count=1)
if n != 1: raise SystemExit('films.js has changed: top')
swap('`gallery.html?g=${', '`./?g=${')
h, n = re.subn(r"const foot=.*?\n", lambda m: "const foot=()=>`<footer>${ownFoot()}</footer>`;\n", h, count=1)
if n != 1: raise SystemExit('films.js has changed: footer')
swap('<p>Your wedding films</p>', '')
swap("${D.g.title||'Our wedding'}: our wedding films by Candid Cine Frame", "${D.g.title||'Our films'}")
swap(' <span class="mut sm">Candid Cine Frame</span>', ' <span class="mut sm">Reply</span>')
swap('We are preparing your film. We will message you as soon as it is ready.', 'The film is being prepared. Please come back to this link a little later.')
h, n = re.subn(r'window\.FILMS_TEST=.*?\n', '', h)
if n != 1: raise SystemExit('films.js has changed: test')
swap("'ccf-got-'", "'got-'", 2)
# no couple's page here, so no PIN and nothing private
swap("homeKey=()=>LS.get('ccf-home-'+gid)", "homeKey=()=>''")
swap("LS.get('ccf-pin-'+h)", "''")
swap('Type your PIN, the one we sent you on WhatsApp.', 'Type your PIN.')
films = h
for page, text in (('album', album), ('films', films)):
    bad = sorted({m.group(0) for m in re.finditer(r'candid|cine ?frame|\bccf|\bglo\b|glo[-_ ]?(studio|digital|books|_config)|vasanth\w*|harishanth|studio|\+94|assets/|[\w.]+@[\w]+\.com', text, re.I)})
    if bad: raise SystemExit(f'Names left in the {page} page: ' + ', '.join(bad))
out = pathlib.Path(sys.argv[1]); out.mkdir(parents=True, exist_ok=True)
(out / 'index.html').write_text(album)
(out / 'films.html').write_text(films)
(out / 'robots.txt').write_text('User-agent: *\nDisallow: /\n')
(out / '.nojekyll').write_text('')
print('made', out / 'index.html', 'and films.html, no names left')
