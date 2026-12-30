#!/usr/bin/env python3
"""Copy client photos from Google Drive into the CCF client gallery (gallery.html).

Runs every 10 minutes on GitHub Actions (.github/workflows/drive-import.yml).
The designer's only step: put the photos in a Drive folder shared as
"Anyone with the link" and paste the folder link on the job, under
Client gallery, "Google Drive photos" (job.galDrive.link), or when ticking
"Sent for selection" (job.steps.notified.link).

For each such job this script:
  * makes the job's gallery if there is none (same defaults as gallery-admin.js create()),
  * copies every photo that is not in the gallery yet, the same way the app's
    upload does (gallery-admin.js addImages): a 2000 px preview, JPEG 80%, with the
    CCF logo when the gallery's "CCF logo on previews" is on, plus a 480 px
    thumbnail at 72%. Sub-folders become sections (one row per event on couple.html).
  * Photos already there (same section + file name) are skipped, so re-runs are safe.

GLO Digital albums (glo_run): the same for a folder linked on an album in the Management app, into GLO's own tables and
file store, with GLO's logo, through album_drive_jobs / album_drive_put (setup-glo-gallery.sql). The two companies never mix.

Secrets (GitHub → Settings → Secrets → Actions), never in this repo:
  SUPABASE_SERVICE_KEY  Supabase secret key (sb_secret_… or service_role)
  GOOGLE_API_KEY        Google Cloud API key with the Drive API enabled
"""
import io, os, re, sys, json, time, secrets, unicodedata, datetime
import requests
from PIL import Image, ImageOps, ImageFilter

SB_URL = os.environ.get('SUPABASE_URL', 'https://ajwmbvwpyaojattengty.supabase.co').rstrip('/')
SB_KEY = os.environ['SUPABASE_SERVICE_KEY']
G_KEY = os.environ['GOOGLE_API_KEY']
MAX_PER_RUN = int(os.environ.get('MAX_PER_RUN', '600'))   # photos per run; the rest go next run
DAYS = int(os.environ.get('LOOKBACK_DAYS', '120'))         # only jobs sent for selection recently
ONLY_JOB = os.environ.get('ONLY_JOB', '').strip()          # e.g. j734 for a manual run
DRY = os.environ.get('DRY_RUN') == '1'
REMAKE = os.environ.get('REMAKE') == '1'                  # re-make existing previews bigger than PREVIEW_PX (same file paths)
PREVIEW_PX = int(os.environ.get('PREVIEW_PX', '1600'))     # 21 Dec 2026: 1600 px / 75% to save storage (owner's choice)
PREVIEW_Q = int(os.environ.get('PREVIEW_Q', '75'))
LOGO = os.path.join(os.path.dirname(__file__), '..', 'assets', 'ccf-logo-white.png')
GLO_LOGO = os.path.join(os.path.dirname(__file__), '..', 'assets', 'glo-digital-white.png')
IMG_RE = re.compile(r'\.(jpe?g|png|webp|tiff?|heic|heif)$', re.I)

S = requests.Session()
S.headers.update({'apikey': SB_KEY, 'Authorization': 'Bearer ' + SB_KEY})


def log(*a):
    print(*a, flush=True)


# ---------- Supabase ----------
def rest(method, path, **kw):
    r = S.request(method, f'{SB_URL}/rest/v1/{path}', timeout=60, **kw)
    if r.status_code >= 300:
        raise RuntimeError(f'{method} {path}: {r.status_code} {r.text[:300]}')
    return r.json() if r.text else None


def rest_all(path, page=1000):
    """GET every row: the API returns at most 1000 rows per request, so page with offset."""
    out, off = [], 0
    while True:
        rows = rest('GET', f'{path}&order=id&limit={page}&offset={off}')
        out += rows
        if len(rows) < page: return out
        off += page


def put_file(path, data, store='gallery'):
    r = S.post(f'{SB_URL}/storage/v1/object/{store}/{path}', data=data, timeout=120,
               headers={'Content-Type': 'image/jpeg', 'x-upsert': 'true', 'cache-control': '31536000'})
    if r.status_code >= 300:
        raise RuntimeError(f'upload {path}: {r.status_code} {r.text[:200]}')


def activity(action, detail, co='ccf'):
    try:
        rest('POST', 'activity_log', json={'co': co, 'who': 'Auto (Drive import)', 'device': 'GitHub',
                                           'action': action, 'detail': detail[:500]})
    except Exception as e:
        log('activity log failed:', e)


# ---------- Google Drive ----------
def folder_id(link):
    m = re.search(r'/folders/([A-Za-z0-9_-]{10,})', link or '') or re.search(r'[?&]id=([A-Za-z0-9_-]{10,})', link or '')
    return m.group(1) if m else None


def resource_key(link):
    m = re.search(r'[?&]resourcekey=([A-Za-z0-9_-]+)', link or '')
    return m.group(1) if m else None


def gdrive(path, params=None, rkeys=None, stream=False):
    p = dict(params or {}, key=G_KEY, supportsAllDrives='true')
    h = {'X-Goog-Drive-Resource-Keys': ','.join(rkeys)} if rkeys else {}
    for attempt in range(4):
        r = requests.get('https://www.googleapis.com/drive/v3/' + path, params=p, headers=h, timeout=120, stream=stream)
        if r.status_code in (429, 500, 502, 503):
            time.sleep(2 ** attempt * 3); continue
        if r.status_code >= 300:
            raise RuntimeError(f'Drive {path}: {r.status_code} {r.text[:300]}')
        return r
    raise RuntimeError(f'Drive {path}: still failing')


def list_photos(fid, rkey=None, section='', depth=0):
    """Photos in the folder; sub-folders become sections (only one level, like the app's folder upload)."""
    out, token = [], None
    rk = [f'{fid}/{rkey}'] if rkey else None
    while True:
        params = {'q': f"'{fid}' in parents and trashed=false", 'pageSize': 1000, 'includeItemsFromAllDrives': 'true',
                  'fields': 'nextPageToken,files(id,name,mimeType,size,resourceKey,thumbnailLink)'}
        if token: params['pageToken'] = token
        j = gdrive('files', params, rk).json()
        for f in j.get('files', []):
            if f['mimeType'] == 'application/vnd.google-apps.folder':
                if depth < 2:
                    out += list_photos(f['id'], f.get('resourceKey'), section or f['name'], depth + 1)
            elif (f['mimeType'].startswith('image/') or IMG_RE.search(f['name'])) and not f['name'].startswith('.'):
                out.append({'id': f['id'], 'name': f['name'], 'section': section or None, 'rk': f.get('resourceKey'), 'tl': f.get('thumbnailLink')})
        token = j.get('nextPageToken')
        if not token: return out


class Blocked(Exception):
    pass


def fetch_image(p):
    """Get the photo. Prefer Drive's image server at 2000 px (fast, already rotated, not rate-limited
    like file downloads); fall back to the original file."""
    if p.get('tl'):
        url = re.sub(r'=s\d+(-[a-z0-9-]+)?$', '', p['tl']) + f'=s{PREVIEW_PX}'
        r = requests.get(url, timeout=60)
        if r.status_code == 200 and r.headers.get('content-type', '').startswith('image/'):
            return r.content
    try:
        return gdrive(f"files/{p['id']}", {'alt': 'media'}, [f"{p['id']}/{p['rk']}"] if p['rk'] else None).content
    except RuntimeError as e:
        if ' 403 ' in str(e) and 'Sorry' in str(e):
            raise Blocked(str(e)[:80])
        raise


# ---------- images (same sizes as gallery-admin.js addImages) ----------
_logo = {}


def logo(path=LOGO):
    if path not in _logo:
        _logo[path] = Image.open(path).convert('RGBA')
    return _logo[path]


def render(im, max_side, q, wm, mark=LOGO):
    w0, h0 = im.size
    k = min(1, max_side / max(w0, h0))
    w, h = round(w0 * k), round(h0 * k)
    out = im.resize((w, h), Image.LANCZOS) if k < 1 else im.copy()
    if wm:
        L = logo(mark)
        lw = round(max(w, h) * 0.11); lh = round(lw * L.height / L.width); m = round(min(w, h) * 0.03)
        lg = L.resize((lw, lh), Image.LANCZOS)
        a = lg.getchannel('A')
        shadow = Image.new('RGBA', lg.size, (0, 0, 0, 0)); shadow.putalpha(a.point(lambda v: int(v * 0.35)).filter(ImageFilter.GaussianBlur(max(2, lw / 60))))
        lg.putalpha(a.point(lambda v: int(v * 0.55)))
        base = out.convert('RGBA')
        base.alpha_composite(shadow, (w - lw - m, h - lh - m)); base.alpha_composite(lg, (w - lw - m, h - lh - m))
        out = base.convert('RGB')
    buf = io.BytesIO(); out.save(buf, 'JPEG', quality=q, progressive=True)
    return buf.getvalue(), w, h


A = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789'
rid = lambda n: ''.join(secrets.choice(A) for _ in range(n))


def safe(s):
    s = unicodedata.normalize('NFKD', s)
    s = re.sub(r'[^\w.\-]+', '_', s, flags=re.A); s = re.sub(r'_+', '_', s)
    return s[-80:]


def nat(s):
    return [int(t) if t.isdigit() else t.lower() for t in re.split(r'(\d+)', s or '')]


# ---------- main ----------
def jobs():
    since = (datetime.datetime.utcnow() - datetime.timedelta(days=DAYS)).isoformat()
    q = 'docs?select=path,data&path=like.co/ccf/jobs/*&data->%s->>link=like.*drive.google.com*'
    rows = {d['path']: d for f in ('steps->notified', 'galDrive') for d in rest('GET', q % f)}
    out = []
    for path, d in rows.items():
        j = d['data'] or {}; st = j.get('steps') or {}
        # the job's own "Google Drive photos" folder comes first; else the link on "Sent for selection"
        n = next((x for x in (j.get('galDrive') or {}, st.get('notified') or {}) if folder_id(x.get('link'))), None)
        jid = path.split('/')[-1]
        if not n: continue
        if ONLY_JOB and jid != ONLY_JOB: continue
        if not ONLY_JOB and (n.get('ts') or '') < since: continue
        out.append((jid, j, n['link']))
    return out


def gallery_for(jid, j):
    g = rest('GET', f'gallery?select=id,title,data,state&job_id=eq.{jid}&order=created_at.desc&limit=1')
    if g: return g[0], False
    title = re.sub(r'^\s*\d+\s*[–-]\s*', '', str(j.get('title') or j.get('client') or f"Job {j.get('no')}"))
    sett = (rest('GET', 'docs?select=data&path=eq.co/ccf/cfg/settings') or [{}])[0].get('data') or {}
    data = {'sheets': j.get('albumSheets') or None, 'perSheet': int(sett.get('galPerSheet') or 8),
            'sheetPrice': sett.get('extraSheet') or 0, 'msg': "Welcome! Tap ♥ on the photos you'd like in your album.",
            'watermark': True, 'open': {'photos': True, 'album': True, 'video': True}, 'counts': {}, 'dir': rid(24)}
    if j.get('noName'):   # work for another photographer: same as gallery-admin.js create()
        data.update(plain=True, watermark=False, sheetPrice=0, msg='Please look at every page. Tap a page to mark anything you would like changed.', **({'brand': j['brand']} if j.get('brand') else {}))
    row = {'id': rid(24), 'job_id': jid, 'title': title, 'client': j.get('client') or '', 'data': data, 'state': {}}
    if not DRY:
        rest('POST', 'gallery', json=row, headers={'Prefer': 'return=minimal'})
        activity('created gallery', title + ' · from Drive')
    return row, True


def remake(g, rows, photos, budget):
    """Write smaller previews over the existing files (same path, so nothing else changes)."""
    by = {(p['section'] or '') + '|' + p['name']: p for p in photos}
    wm = (g.get('data') or {}).get('watermark', True) is not False
    big = [r for r in rows if r.get('path') and max(r.get('w') or 0, r.get('h') or 0) > PREVIEW_PX]
    log(f"  remake: {len(big)} previews larger than {PREVIEW_PX}px")
    done = 0
    for r in big[:budget]:
        p = by.get((r['section'] or '') + '|' + r['name'])
        if not p: continue
        try:
            im = ImageOps.exif_transpose(Image.open(io.BytesIO(fetch_image(p)))).convert('RGB')
            pv, w, h = render(im, PREVIEW_PX, PREVIEW_Q, wm)
            put_file(r['path'], pv)
            try:
                rest('PATCH', f"gallery_item?id=eq.{r['id']}", json={'w': w, 'h': h}, headers={'Prefer': 'return=minimal'})
            except Exception:
                pass   # size columns are informational; gallery.html reads the image itself
            done += 1
            if done % 50 == 0: log(f'  remade {done}')
        except Blocked as e:
            log('  Google is limiting downloads; stopping', e); break
        except Exception as e:
            log('  remake failed', r['name'], e)
    log(f'  remade {done}')
    return done


def run_job(jid, j, link, budget):
    g, new = gallery_for(jid, j)
    if (g.get('data') or {}).get('closed'): return 0
    if (g.get('state') or {}).get('photos', {}).get('sent'):
        return 0   # selection already sent: leave the gallery as the couple saw it
    have_rows = rest_all(f"gallery_item?select=id,section,name,sort,path,w,h&gallery_id=eq.{g['id']}&kind=eq.photo")
    have = {(r['section'] or '') + '|' + r['name'] for r in have_rows}
    sort = max([r['sort'] or 0 for r in have_rows] or [0])
    photos = list_photos(folder_id(link), resource_key(link))
    todo = [p for p in photos if (p['section'] or '') + '|' + p['name'] not in have]
    todo.sort(key=lambda p: (nat(p['section'] or ''), nat(p['name'])))
    log(f"{jid}: gallery {g['id']}{' (new)' if new else ''} · Drive {len(photos)} · in gallery {len(have)} · to copy {len(todo)}")
    if REMAKE and not DRY:
        budget -= remake(g, have_rows, photos, budget)
    if not todo or DRY: return 0
    wm = (g.get('data') or {}).get('watermark', True) is not False
    done, errs = 0, []
    for p in todo[:budget]:
        try:
            raw = fetch_image(p)
            im = ImageOps.exif_transpose(Image.open(io.BytesIO(raw))).convert('RGB')
            pv, w, h = render(im, PREVIEW_PX, PREVIEW_Q, wm)
            th, _, _ = render(im, 480, 72, False)
            stem = re.sub(r'\.\w+$', '', p['name'])
            base = f"{(g.get('data') or {}).get('dir') or g['id']}/photo/{rid(6)}-{safe(stem)}"
            put_file(base + '.jpg', pv); put_file(base + '_t.jpg', th)
            sort += 1
            rest('POST', 'gallery_item', headers={'Prefer': 'return=minimal'}, json={
                'gallery_id': g['id'], 'kind': 'photo', 'name': p['name'], 'section': p['section'],
                'path': base + '.jpg', 'thumb': base + '_t.jpg', 'w': w, 'h': h, 'bytes': len(pv) + len(th), 'sort': sort})
            done += 1
            if done % 25 == 0: log(f'  {done}/{min(len(todo), budget)}')
        except Blocked as e:
            log('  Google is limiting downloads; stopping this run, the next run continues:', e); break
        except Exception as e:
            errs.append(f"{p['name']}: {e}"); log('  failed', p['name'], e)
    # keep the gallery's photo count up to date, like gallery-admin.js counts()
    n = rest_all(f"gallery_item?select=id,kind&gallery_id=eq.{g['id']}")
    cnt = {'photo': 0, 'album': 0, 'video': 0}
    for r in n: cnt[r['kind']] = cnt.get(r['kind'], 0) + 1
    data = dict(g.get('data') or {}, counts=cnt)
    rest('PATCH', f"gallery?id=eq.{g['id']}", json={'data': data, 'updated_at': datetime.datetime.utcnow().isoformat() + 'Z'},
         headers={'Prefer': 'return=minimal'})
    activity('uploaded to gallery', f"{g.get('title')} · {done} photos from Drive" + (f" · {len(errs)} failed: " + '; '.join(errs[:3]) if errs else ''))
    log(f'{jid}: copied {done}, failed {len(errs)}')
    return done


# ---------- GLO Digital albums ----------
def rpc(fn, args):
    return rest('POST', 'rpc/' + fn, json=args)


def glo_jobs():
    try:
        L = rpc('album_drive_jobs', {'p_days': DAYS})
    except RuntimeError as e:
        if ' 404 ' in str(e):      # the GLO gallery is not on the server yet
            return []
        raise
    return [a for a in L or [] if not ONLY_JOB or a['no'] == ONLY_JOB]


def run_glo(a, budget):
    def finish(**info):
        r = rpc('album_drive_put', {'p_g': a['g'], 'p_list': [], 'p_info': info}) or {}
        if not r.get('ok') and r.get('error') != 'sent': raise RuntimeError(f"album not updated: {r.get('error')}")
    try:
        photos = list_photos(folder_id(a['link']), resource_key(a['link']))
    except RuntimeError as e:
        log(f"{a['no']}: folder not readable: {e}")
        if not DRY and re.search(r': (403|404) ', str(e)):
            finish(seen=0, added=0, failed=0, err='The folder could not be opened. Share it as "Anyone with the link" in Google Drive.')
            return 0
        raise
    key = lambda p: ((p['section'] or '')[:100]) + '|' + p['name'][:200]
    have = set(a['have'])
    todo = sorted((p for p in photos if key(p) not in have), key=lambda p: (nat(p['section'] or ''), nat(p['name'])))
    log(f"{a['no']}: Drive {len(photos)} · in gallery {len(have)} · to copy {len(todo)}")
    if DRY: return 0
    done, errs, rows, stop, sort = 0, [], [], False, a['sort'] or 0

    def flush():
        nonlocal done, rows, stop
        if not rows: return
        r = rpc('album_drive_put', {'p_g': a['g'], 'p_list': rows}) or {}
        if r.get('ok'): done += len(rows)
        else:
            stop = True; log('  the album took no more photos:', r.get('error'))
            if r.get('error') != 'sent': errs.extend(x['name'] for x in rows)
        rows = []

    for p in todo[:budget]:
        try:
            im = ImageOps.exif_transpose(Image.open(io.BytesIO(fetch_image(p)))).convert('RGB')
            pv, w, h = render(im, PREVIEW_PX, PREVIEW_Q, True, GLO_LOGO)
            th, _, _ = render(im, 480, 72, False)
            uid = 'd-' + p['id'][:78]; base = f"{a['g']}/photo/{uid}"
            put_file(base + '.jpg', pv, 'glo-album'); put_file(base + '_t.jpg', th, 'glo-album')
            sort += 1
            rows.append({'uid': uid, 'kind': 'photo', 'name': p['name'][:200], 'section': (p['section'] or '')[:100], 'path': base + '.jpg',
                         'thumb': base + '_t.jpg', 'w': w, 'h': h, 'bytes': len(pv) + len(th), 'sort': sort})
        except Blocked as e:
            log('  Google is limiting downloads; stopping this run, the next run continues:', e); break
        except Exception as e:
            errs.append(p['name']); log('  failed', p['name'], e)
        if len(rows) >= 20: flush()
        if stop: break
    flush()
    finish(seen=len(photos), added=done, failed=len(errs))
    if done or errs: activity('uploaded to album', f"{a['no']} · {done} photos from Drive" + (f" · {len(errs)} failed: " + '; '.join(errs[:3]) if errs else ''), 'gd')
    log(f"{a['no']}: copied {done}, failed {len(errs)}")
    return done


def main():
    budget, bad = MAX_PER_RUN, 0
    for jid, j, link in jobs():
        if budget <= 0: break
        try:
            budget -= run_job(jid, j, link, budget)
        except Exception as e:
            bad += 1; log(f'{jid}: ERROR {e}')
    try:
        albums = glo_jobs()
    except Exception as e:
        albums = []; bad += 1; log(f'GLO albums: ERROR {e}')
    for a in albums:
        if budget <= 0: break
        try:
            budget -= run_glo(a, budget)
        except Exception as e:
            bad += 1; log(f"{a['no']}: ERROR {e}")
    if bad: sys.exit(1)   # a red run on GitHub emails the repo owner


if __name__ == '__main__':
    main()
