/* Films of Candid Cine Frame couples: the rules shared by the couple's page (films.html) and the studio side (gallery-admin.js). No screen here, no saving. Test: tests/ui/films-admin.js */
window.FILM=(()=>{
const pad=n=>String(n).padStart(2,'0');
/* 135 → 2:15 */
const tc=t=>{t=Math.max(0,Math.floor((+t||0)+1e-6));const h=Math.floor(t/3600),m=Math.floor(t%3600/60),s=t%60;return(h?h+':'+pad(m):m)+':'+pad(s)};
/* "2:15", "1:02:15", "2.15" or "135" → seconds; null when it is no time */
const secs=v=>{const m=/^\s*(?:(\d{1,2})[:.])?(\d{1,3})[:.](\d{1,2})\s*$/.exec(v);if(m)return+m[3]>59?null:(+m[1]||0)*3600+ +m[2]*60+ +m[3];return/^\s*\d{1,5}\s*$/.test(v)?+v:null};

/* ---------- links ---------- */
const driveId=u=>{const m=String(u||'').match(/drive\.google\.com\/(?:file\/d\/|open\?id=|uc\?(?:.*&)?id=)([\w-]{20,})/);return m?m[1]:null};
const ytId=u=>{const m=String(u||'').match(/^https?:\/\/(?:[\w-]+\.)*(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:.*[?&]v=|embed\/|shorts\/|live\/|v\/))([\w-]{11})(?![\w-])/);return m?m[1]:null};
const isUrl=u=>/^https:\/\/[^\s<>"]+$/i.test(u||'');
/* the start time inside a YouTube link: ?t=65, &t=1m5s, ?start=65 */
const ytAt=u=>{const m=/[?&#](?:t|start)=(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?(?:&|$)/.exec(u||'');return m?(+m[1]||0)*3600+(+m[2]||0)*60+(+m[3]||0):0};
/* how a film can play: yt = YouTube, drive = Google's own frame (its time can't be read or set), file = a direct file */
const kind=u=>ytId(u)?'yt':driveId(u)?'drive':u?'file':'';

/* ---------- a couple's change: kept as plain words in gallery_note.body, so nothing in the database changes and old screens can read it ----------
   "until 2:40 · Please make this shorter"
   "♪ https://youtu.be/xxxxxxxxxxx from 1:05 · This song for the entrance"   (a song file of their own is only named) */
const pack=({end,song,songAt,text})=>[end!=null?'until '+tc(end):'',song?`♪ ${song} from ${tc(songAt)}`:'',String(text||'').trim()].filter(Boolean).join(' · ');
const unpack=body=>{let s=String(body||'');const o={end:null,song:'',songAt:0,text:''};let m;
  if(m=/^until (\d+(?::\d\d){1,2})(?: · |$)/.exec(s)){o.end=secs(m[1]);s=s.slice(m[0].length)}
  if(m=/^♪ (.+?) from (\d+(?::\d\d){1,2})(?: · |$)/.exec(s)){o.song=m[1];o.songAt=secs(m[2]);s=s.slice(m[0].length)}
  o.text=s;return o};
/* one line for lists and markers */
const line=n=>{const o=unpack(n.body);return[o.song?`Song: ${o.song} from ${tc(o.songAt)}`:'',o.text].filter(Boolean).join(' · ')};

/* ---------- chapters: [[seconds,"name"],…] ---------- */
const chapters=text=>String(text||'').split(/\n/).map(l=>{const m=/^\s*(\d+(?:[:.]\d{1,2}){1,2})\s*[-–·]?\s*(.+?)\s*$/.exec(l);const t=m&&secs(m[1]);return t!=null&&m?[t,m[2].slice(0,80)]:null}).filter(Boolean).sort((a,b)=>a[0]-b[0]);
const chapterText=L=>(L||[]).map(c=>tc(c[0])+' '+c[1]).join('\n');

/* ---------- Final Cut Pro XML ----------
   Times are fractions ("1001/30000s"), so everything is counted in whole numbers (BigInt), never rounded. */
const B=x=>BigInt(x),gcd=(a,b)=>{a=a<0n?-a:a;b=b<0n?-b:b;while(b)[a,b]=[b,a%b];return a||1n};
const F=(n,d=1n)=>{if(d<0n){n=-n;d=-d}const k=gcd(n,d);return{n:n/k,d:d/k}};
const fr=s=>{s=String(s||'0s').trim().replace(/s$/,'');if(s.includes('/')){const[a,b]=s.split('/');return F(B(a),B(b))}const[i,f='']=s.split('.');return F(B((i||'0')+f),10n**B(f.length))};
const add=(a,b)=>F(a.n*b.d+b.n*a.d,a.d*b.d),sub=(a,b)=>F(a.n*b.d-b.n*a.d,a.d*b.d),mul=(a,b)=>F(a.n*b.n,a.d*b.d),div=(a,b)=>F(a.n*b.d,a.d*b.n);
const cmp=(a,b)=>{const x=a.n*b.d-b.n*a.d;return x<0n?-1:x>0n?1:0},str=a=>a.d===1n?`${a.n}s`:`${a.n}/${a.d}s`,num=a=>Number(a.n)/Number(a.d);
const ZERO=F(0n);
/* markers come after connected clips and before these (Apple's DTD) */
const AFTER=new Set(['audio-channel-source','audio-role-source','sync-source','filter-video','filter-video-mask','filter-audio','metadata','reserved']);
const HOSTS=new Set(['asset-clip','clip','ref-clip','sync-clip','mc-clip','gap','title','video','audio']);
const kids=(e,...t)=>[...e.children].filter(c=>!t.length||t.includes(c.tagName));

function read(text){
  const doc=new DOMParser().parseFromString(text,'application/xml');
  if(doc.getElementsByTagName('parsererror').length||!doc.getElementsByTagName('fcpxml').length)throw new Error('This is not a Final Cut Pro XML file');
  const P=doc.getElementsByTagName('project');if(!P.length)throw new Error('No project in this file. In Final Cut Pro click the project in the browser, then File, Export XML');
  if(P.length>1)throw new Error('This file has '+P.length+' projects. Click only the project of this film, then File, Export XML');
  const proj=P[0],seq=proj.getElementsByTagName('sequence')[0],spine=seq&&kids(seq,'spine')[0];if(!spine)throw new Error('The project has no timeline');
  const by=(tag,id)=>[...doc.getElementsByTagName(tag)].find(f=>f.getAttribute('id')===id),fmt=by('format',seq.getAttribute('format'));
  const fd=fr((fmt&&fmt.getAttribute('frameDuration'))||'100/2500s'),t0=fr(seq.getAttribute('tcStart'));
  /* the main storyline: element that takes the marker, its place and length */
  const len=e=>{const a=e.getAttribute('duration')||((by('asset',e.getAttribute('ref'))||e).getAttribute('duration'));return a?fr(a):null};
  let at=t0;const els=[];
  for(const e of kids(spine)){if(e.tagName==='transition')continue;const c=e.tagName==='audition'?kids(e)[0]:e;if(!c||!HOSTS.has(c.tagName))continue;
    const d=len(c);if(!d)continue;const o=e.getAttribute('offset')!=null?fr(e.getAttribute('offset')):at;els.push({e:c,o,d});at=add(o,d)}
  if(!els.length)throw new Error('The timeline is empty');
  return{doc,proj,fd,t0,els,end:at};
}
/* speed changes: from the clip's own time to the time of its picture, and back */
const points=e=>{const m=kids(e,'timeMap')[0];const P=m?kids(m,'timept').map(p=>({t:fr(p.getAttribute('time')),v:fr(p.getAttribute('value'))})):[];return P.length>1?P:null};
const along=(P,x,a,b)=>{let k=0;while(k<P.length-2&&cmp(x,P[k+1][a])>=0)k++;const p=P[k],q=P[k+1],w=sub(q[a],p[a]);return cmp(w,ZERO)===0?p[b]:add(p[b],mul(sub(q[b],p[b]),div(sub(x,p[a]),w)))};
const snap=(x,fd)=>{const k=div(x,fd);return F(k.n/k.d*fd.n,fd.d)};

/* The couple's changes as red to-do markers in a copy of the project. notes: [{t, body, by}], in film time from 0:00 */
function mark(text,notes){
  const{doc,proj,fd,t0,els}=read(text);let late=0,retimed=0;
  for(const n of notes){
    let T=add(t0,F(B(Math.round((+n.t||0)/num(fd)))*fd.n,fd.d)),h=els.find(x=>cmp(x.o,T)<=0&&cmp(T,add(x.o,x.d))<0);
    if(!h){late++;h=els[els.length-1];T=sub(add(h.o,h.d),fd)}
    let at=add(fr(h.e.getAttribute('start')),sub(T,h.o));const P=points(h.e);
    if(P){retimed++;at=snap(along(P,at,'t','v'),fd)}
    const o=unpack(n.body),m=doc.createElement('marker'),flat=s=>s.replace(/\s+/g,' ').trim();
    m.setAttribute('start',str(at));m.setAttribute('duration',str(fd));
    m.setAttribute('value',flat(`${tc(n.t)}${o.end!=null?' to '+tc(o.end):''} ${o.song?'SONG':n.by||'Client'}: ${o.text||(o.song?'try this song':'')}`).slice(0,250));
    m.setAttribute('completed','0');
    const more=[o.song?`Song: ${o.song}, from ${tc(o.songAt)}`:'',o.text.length>150?o.text:''].filter(Boolean).join('\n');if(more)m.setAttribute('note',more);
    h.e.insertBefore(m,kids(h.e).find(c=>AFTER.has(c.tagName))||null);
  }
  const name=(proj.getAttribute('name')||'Project')+' - client changes';proj.setAttribute('name',name);proj.removeAttribute('uid');
  let xml=new XMLSerializer().serializeToString(doc);if(!/^<\?xml/.test(xml))xml='<?xml version="1.0" encoding="UTF-8"?>\n'+xml;
  return{xml,name,placed:notes.length,late,retimed};
}
/* What a project says about the film: its length and its chapter markers, also those on connected clips */
function info(text){
  const{proj,fd,t0,els,end}=read(text),out=[];
  const walk=(e,at,d)=>{const s=fr(e.getAttribute('start')),P=points(e);
    for(const m of kids(e,'chapter-marker')){let x=fr(m.getAttribute('start'));if(P)x=along(P,x,'v','t');const T=add(at,sub(x,s));
      if(cmp(T,at)>=0&&(!d||cmp(T,add(at,d))<0))out.push([Math.round(num(sub(T,t0))*1000)/1000,(m.getAttribute('value')||'Chapter').slice(0,80)])}
    for(const c of kids(e)){const place=()=>add(at,sub(fr(c.getAttribute('offset')),s));
      if(c.tagName==='spine')for(const k of kids(c)){if(HOSTS.has(k.tagName)){const b=add(place(),fr(k.getAttribute('offset')));walk(k,b,k.getAttribute('duration')?fr(k.getAttribute('duration')):null)}}
      else if(HOSTS.has(c.tagName)&&+c.getAttribute('lane'))walk(c,place(),c.getAttribute('duration')?fr(c.getAttribute('duration')):null)}};
  for(const x of els)walk(x.e,x.o,x.d);
  return{name:proj.getAttribute('name')||'Project',fps:Math.round(100/num(fd))/100,len:Math.round(num(sub(end,t0))*100)/100,ch:out.sort((a,b)=>a[0]-b[0])};
}
return{tc,secs,driveId,ytId,ytAt,isUrl,kind,pack,unpack,line,chapters,chapterText,mark,info};
})();
