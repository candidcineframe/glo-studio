# tools/drive_import.py for a GLO Digital album, against a pretend Drive and server: no network. Run: python3 -B tests/drive-import.py (needs pillow, requests)
import os,io,sys,json,re
os.environ.update(SUPABASE_SERVICE_KEY='x',GOOGLE_API_KEY='x'); sys.path.insert(0,os.path.join(os.path.dirname(__file__),'..','tools'))
import drive_import as d
from PIL import Image
G='d'*24; put={}; rows=[]; info=[]; mode={'sent':False,'blocked':False}
def jpg(c):
    b=io.BytesIO(); Image.new('RGB',(3000,2000),c).save(b,'JPEG'); return b.getvalue()
def rest(m,p,**k):
    if p=='rpc/album_drive_jobs':
        if mode.get('none'): raise RuntimeError('POST rpc/album_drive_jobs: 404 {}')
        return [{'g':G,'no':'GD-0826','link':'https://drive.google.com/drive/folders/abcdefghijkl','sort':0,'have':[(r['section']+'|'+r['name']) for r in rows]}]
    if p=='rpc/album_drive_put':
        a=k['json']
        if mode['sent']: return {'ok':False,'error':'sent'}
        for r in a['p_list']:
            assert re.fullmatch(r'[A-Za-z0-9_-]{6,80}',r['uid']) and re.fullmatch(G+r'/[A-Za-z0-9._/-]{3,200}',r['path']); rows.append(r)
        if 'p_info' in a: info.append(a['p_info'])
        return {'ok':True}
    if p.startswith('docs?'): return []
    if p=='activity_log': assert k['json']['co']=='gd'; return
    raise Exception(p)
d.rest=rest; d.put_file=lambda p,b,store='gallery': put.__setitem__(store+':'+p,b)
def gd(path,params=None,rk=None,stream=False):
    if mode['blocked']: raise RuntimeError('Drive files: 404 not found')
    class R: 
        def json(s):
            q=params['q']
            return {'files':[{'id':'subfolder123','name':'Morning','mimeType':'application/vnd.google-apps.folder'},{'id':'imgA1234567','name':'IMG_10.jpg','mimeType':'image/jpeg'},{'id':'x1234567','name':'a.txt','mimeType':'text/plain'}]} if 'abcdef' in q else {'files':[{'id':f'img_{i}-abcdefg','name':f'IMG_{i}.jpg','mimeType':'image/jpeg'} for i in range(1,24)]}
        content=jpg('gray')
    return R()
d.gdrive=gd
d.main(); assert len(rows)==24 and info[-1]=={'seen':24,'added':24,'failed':0}, info
assert all(k.startswith('glo-album:') for k in put) and len(put)==48
im=Image.open(io.BytesIO(put['glo-album:'+rows[0]['path']])); print(im.size)
assert [r['name'] for r in rows[:3]]==['IMG_10.jpg','IMG_1.jpg','IMG_2.jpg']
d.main(); assert len(rows)==24 and info[-1]['added']==0
rows.clear(); mode['sent']=True; d.main()
mode.update(sent=False,blocked=True); d.main(); assert 'Anyone with the link' in info[-1]['err']
mode['none']=True; d.main(); print('importer ok')
