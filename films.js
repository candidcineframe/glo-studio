/* The couple's films (films.html?g=<gallery id>): watch, mark changes on the timeline, test a song, download. Candid Cine Frame only.
   Same secret code and the same server functions as gallery.html. What the studio sets for each film is in gallery.data.films[item id]:
   {hd,uhd: links to watch, dl: link to download, ch: chapters [[sec,name]], len, done: finished, doneAt, off: taken off, xml: studio only}. &v=1 = to share: watch only. &check=1 = our own team looks: nothing is saved. */
(()=>{
const CFG=window.GLO_CONFIG||{},$=s=>document.querySelector(s),{tc,secs,kind,ytId,driveId,unpack,pack,isUrl}=FILM;
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const Q=new URLSearchParams(location.search),gid=Q.get('g')||'',fam=Q.get('v')==='1',view=fam||gid.startsWith('look-'),   /* fam: a link for family, only the films. view: watching only, also the couple's "View only" people */
  CHECKING=Q.get('check')==='1';
const ICON=p=>`<svg viewBox="0 0 24 24" aria-hidden="true">${p}</svg>`,BACK=ICON('<path d="M15 5l-7 7 7 7"/>'),PLAY=ICON('<path d="M6 4l14 8-14 8z"/>');
const CHECK='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M7 12.5l3.2 3.2L17 9"/></svg>';
const LS={get:k=>{try{return localStorage.getItem(k)||''}catch(e){return''}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}}};
const nat=(a,b)=>String(a).localeCompare(String(b),undefined,{numeric:true,sensitivity:'base'});
const secName=n=>String(n||'').replace(/^\s*\d+[\s._-]+/,'');
const fmtD=d=>new Date(d).toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'});
const fileUrl=p=>p?CFG.supabaseUrl.replace(/\/$/,'')+'/storage/v1/object/public/gallery/'+p.split('/').map(encodeURIComponent).join('/'):'';
let sb=null,D=null,notes=[],busy=false,PL=null,SP=null,tick=0;
const ui={f:+Q.get('f')||null,uhd:false,draft:null,song:null};
function toast(t,ms){const e=$('#toast');e.textContent=t;e.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove('on'),ms||2800)}
const loadScript=src=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=no;document.head.appendChild(s)});

/* ---------- data ---------- */
async function boot(){
  if(gid.length<20)return fail('This link is not complete. Please open the full link we sent you on WhatsApp.');
  try{
    if(!window.supabase)await loadScript('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/dist/umd/supabase.min.js');
    sb=window.supabase.createClient(CFG.supabaseUrl,CFG.supabaseKey,{auth:{persistSession:false,autoRefreshToken:false}});
    if(CHECKING)checkOnly();
    const{data,error}=await sb.rpc('gallery_open',{p_g:gid});if(error)throw error;
    if(!data)return fail('These films are closed or the link has changed. Please contact Candid Cine Frame.');
    D=data;await unlock();notes=D.notes||[];document.title=(D.g.title||'Your films')+' · Candid Cine Frame';
    const F=films();if(!F.some(f=>f.id===ui.f&&!f.lock))ui.f=F.length===1&&!F[0].lock?F[0].id:null;
    render();
  }catch(e){console.error(e);fail('We could not open your films. Please check your internet and try again.',true)}
}
/* A private film comes without its address. On a phone where the couple's page is open it unlocks by itself, elsewhere it asks for their PIN once. */
const homeKey=()=>LS.get('ccf-home-'+gid),locked=()=>D.items.some(i=>i.lock);
async function unlock(pin){if(!locked()||view)return'';const h=homeKey(),s=h.startsWith('s:');if(pin==null&&!h)return'needpin';
  try{const{data,error}=await sb.rpc('gallery_films',{p_g:gid,p_pin:pin!=null?pin:s?'':LS.get('ccf-pin-'+h),p_key:s?h.slice(2):''});if(error)throw error;if(data.error)return data.error;
    const M=D.g.data.films=D.g.data.films||{};for(const i of D.items){const f=data.films[i.id];if(!f)continue;const{url,path,thumb,...m}=f;Object.assign(i,{url,path,thumb,lock:false});M[i.id]={...M[i.id],...m}}return''}catch(e){return'net'}}
const LOCKSAY={wrongpin:'Wrong PIN. Please try again.',locked:'Too many tries. Please wait 15 minutes.',needpin:'Please type your 6-digit PIN.',net:'No connection. Please try again.'};
function askPin(msg){dialog(`<h2>This film is private</h2>${view||gid.startsWith('look-')?'<p>It opens from the couple’s own page. Please ask them to show you.</p><div class="row end"><button class="btn pri" data-a="close">Close</button></div>':`<p>Type your PIN, the one we sent you on WhatsApp.</p><input id="fpin" type="text" inputmode="numeric" autocomplete="off" maxlength="6" aria-label="Your PIN" style="width:100%"><p id="fperr" role="alert">${esc(msg||'')}</p><div class="row end"><button class="btn" data-a="close">Not now</button><button class="btn pri" data-a="pin">Open the film</button></div>`}`)}
async function tryPin(b){const v=($('#fpin')||{}).value||'';if(!/^\d{6}$/.test(v)){$('#fperr').textContent=LOCKSAY.needpin;return}b.disabled=true;const e=await unlock(v);if(e){b.disabled=false;$('#fperr').textContent=LOCKSAY[e]||'This film cannot be opened. Please message us.';return}close();show(ui.want||null,true)}
/* the same as in gallery.html: everything can be tried, the couple's notes stay as they are */
function checkOnly(){const ask=sb.rpc.bind(sb);let n=9e9;sb.rpc=async(f,a)=>f==='gallery_open'||f==='gallery_films'?ask(f,a):{error:null,data:f==='gallery_note_add'?++n:/^gallery_send/.test(f)?{...D.g.state,video:{round:1,...st(),sent:new Date().toISOString(),notes:toCheck().reduce((x,f)=>x+mine(f).length,0)}}:true}}
const set=()=>D.g.data||{},st=()=>(D.g.state||{}).video||{},round=()=>+st().round||1,sent=()=>!!st().sent;
const items=k=>D.items.filter(i=>i.kind===k);
/* the films to show, in the studio's order: the item and the studio's settings in one */
function films(){if((set().open||{}).video===false)return[];const M=set().films||{};
  return items('video').map(i=>{const m=M[i.id]||{},file=i.path?fileUrl(i.path):'',main=m.hd||i.url||file;return{id:+i.id,name:i.name||'Film',ev:i.section||'',sort:+i.sort||0,hd:main||m.uhd||'',uhd:m.uhd&&main&&kind(main)==='file'&&kind(m.uhd)==='file'?m.uhd:'',file,dl:m.dl||'',ch:m.ch||[],len:+m.len||0,lock:!!i.lock,done:!!m.done,doneAt:m.doneAt||'',off:!!m.off,pic:i.thumb?fileUrl(i.thumb):isUrl(m.pic)?m.pic:ytId(main)?`https://i.ytimg.com/vi/${ytId(main)}/hqdefault.jpg`:''}})
    .filter(f=>!f.off&&(f.hd||f.lock)).sort((a,b)=>a.sort-b.sort||nat(a.name,b.name))}
const film=()=>films().find(f=>f.id===ui.f);
const open=f=>!view&&!f.done&&!sent();                       // changes can be marked
const mine=f=>notes.filter(n=>+n.item===f.id&&n.author==='client'&&+n.round===round());
const toCheck=()=>films().filter(f=>!f.done&&!f.lock);
const events=()=>{const m=new Map();for(const f of films()){if(!m.has(f.ev))m.set(f.ev,[]);m.get(f.ev).push(f)}return[...m]};
const dur=f=>(PL&&PL.dur())||f.len||0;
/* until when we keep the films: counted from the day a film was finished */
function keep(f){const n=+set().keepDays||365;   /* one year, or the number typed in the gallery window */
  if(!f.doneAt)return`We keep your films for ${n} days after they are finished.`;return`We keep this film until ${fmtD(Date.parse(f.doneAt)+n*864e5)}. After that we may remove it.`}

/* ---------- top, tabs, list of films ---------- */
const SPRIG='<svg class="sprig" viewBox="0 0 150 210" fill="none" stroke="currentColor" stroke-width="1.300" aria-hidden="true"><path d="M140 4C112 50 98 104 96 206"/>'+[[128,28,-1],[118,50,1],[112,72,-1],[106,96,1],[102,122,-1],[99,148,1],[97,174,-1]].map(([x,y,s])=>`<path d="M${x} ${y}c${s*12}-16 ${s*30}-20 ${s*44}-14-6 14-24 22${s>0?'-':' '}44 14z"/><path d="M${x} ${y}l${s*32}-8"/>`).join('')+'</svg>';
/* the way back only on a device that has opened the couple's page, never on a shared link (the same rule as gallery.html) */
const homeUrl=()=>{const c=fam?'':homeKey();return!c?'':'couple.html?'+(c.startsWith('s:')?'s='+encodeURIComponent(c.slice(2)):'c='+encodeURIComponent(c))};
const home=()=>{const c=homeUrl();return c?`<div class="nav"><a class="nbtn" href="${c}">${BACK}Our wedding</a></div>`:''};
const top=h=>`${CHECKING?'<p class="info" style="margin:0;border-radius:0"><b>For checking only.</b> Try everything. Nothing you press is saved or sent.</p>':''}${home()}<header class="cover">${SPRIG}<div class="in"><img src="assets/ccf-logo.png?r=4" alt="Candid Cine Frame">${h}</div></header>`;
const galLink=t=>`gallery.html?g=${encodeURIComponent(gid)}&tab=${t}${CHECKING?'&check=1':''}`;
function tabs(){if(fam)return'';const o=set().open||{},T=[];if(items('photo').length&&o.photos!==false)T.push(['photos','Photos']);if(items('album').length&&o.album!==false)T.push(['album','Album']);
  return T.length?`<nav class="tabs" aria-label="Sections"><div class="in">${T.map(([k,l])=>`<a class="tab" href="${galLink(k)}">${l}</a>`).join('')}<a class="tab on" aria-current="page" href="#" data-a="all">Films</a></div></nav>`:''}
function fail(msg,retry){$('#app').innerHTML=`${top('')}<div class="empty"><p>${esc(msg)}</p>${retry?'<button class="btn pri" onclick="location.reload()">Try again</button>':''}</div>`}
const foot=()=>`<footer>Candid Cine Frame · ${esc(set().phone||'+94 77 300 0873')}<br>Wellawatte, Colombo · <a href="https://www.candidcineframe.com/plan/" target="_blank" rel="noopener" style="display:inline-block;padding:12px 0">Book your date</a></footer>`;
function render(){
  stop();const f=film();PL&&PL.kill();SP&&SP.kill();PL=SP=null;clearInterval(tick);ui.draft=null;ui.song=null;
  $('#app').innerHTML=top(`<h1>${esc(D.g.title||'Your films')}</h1><p>Your wedding films</p>`)+tabs()+`<main>${f?vFilm(f):vList()}</main>${foot()}<div id="bar"></div>`;
  bar();if(f){mount(f);tl();changes();song();tick=setInterval(beat,200)}
}
function status(f){if(f.lock)return`<small>${view||gid.startsWith('look-')?'Private':'Private · opens with your PIN'}</small>`;if(view)return'';const n=mine(f).length;if(f.done)return`<small class="ok">Finished${f.dl||f.file?' · ready to download':''}</small>`;return`<small>${sent()?(st().notes===0?'Approved, we are finishing it':'We are working on your changes'):n?n+(n>1?' changes':' change')+' marked':'Ready for you to check'}</small>`}
function vList(){
  const E=events();if(!E.length)return'<div class="empty">We are preparing your film. We will message you as soon as it is ready.</div>';
  const P=view||(set().open||{}).photos===false?[]:items('photo');
  return banner()+'<div class="evs">'+E.map(([ev,L])=>`<section${L.length>1?' class="many"':''}>${E.length>1||ev?`<h2 class="sec-h">${esc(secName(ev)||'More films')}</h2>`:''}<div class="films">${L.map(f=>`<button class="fm" data-a="film" data-v="${f.id}"><span class="th">${f.pic?`<img src="${esc(f.pic)}" alt="" loading="lazy">`:''}<span class="go">${PLAY}</span>${f.len?`<span class="len">${tc(f.len)}</span>`:''}</span><span class="tx"><b>${esc(f.name)}</b>${f.ch.length?`<small>${f.ch.length} chapters</small>`:''}${status(f)}</span></button>`).join('')}</div></section>`).join('')+'</div>'
    +(films().some(f=>f.done)&&!view?share():'')
    +(P.length>3?`<h2 class="sec-h">Moments</h2><div class="four">${[0,1,2,3].map(i=>P[Math.floor(i*P.length/4)]).map(p=>`<img src="${esc(fileUrl(p.thumb||p.path))}" alt="" loading="lazy">`).join('')}</div><a class="btn" href="${galLink('photos')}">Open the photo gallery</a>`:'');
}
/* from the one link, family gets a link of its own on the couple's page; this address would also open the photo choice */
const share=()=>homeUrl()?`<h2 class="sec-h">Share with family</h2><div class="box"><p>Give each person a link of their own from your wedding page.</p><a class="btn pri" href="${homeUrl()}">Open our wedding page</a></div>`:D.items.some(i=>i.kind==='video'&&(i.lock||((set().films||{})[i.id]||{}).lock))||gid.startsWith('look-')?'':`<h2 class="sec-h">Share with family</h2><div class="box"><p>This link is only for watching. Your changes, photos and plans are not shown.</p><div class="row"><button class="btn pri" data-a="wa">Send on WhatsApp</button><button class="btn" data-a="copy">Copy link</button></div></div>`;
const shareUrl=()=>location.href.split(/[?#]/)[0]+'?g='+encodeURIComponent(gid)+'&v=1';
function banner(){if(view||!toCheck().length)return'';const v=st();
  return sent()?`<div class="sent">${CHECK}<div><b>${v.notes===0?'Films approved':`Sent · ${v.notes} change${v.notes===1?'':'s'}`}</b><div class="sm">Received on ${fmtD(v.sent)}. ${v.notes===0?'Thank you! We will finish your films as they are.':'We will make these changes and send you the final films.'}</div></div></div>`
    :'<div class="info">Watch each film. When you want something changed, pause there and press <b>Mark a change here</b>. One round of changes is included, so mark everything in all films, then press <b>Send my changes</b>.</div>'}

/* ---------- one film ---------- */
function vFilm(f){
  const F=films(),drive=kind(f.hd)==='drive';
  return`${F.length>1?`<button class="back" data-a="all">${BACK}All films</button><div class="chips" role="group" aria-label="Films">${F.map(x=>`<button class="chip${x.id===f.id?' on':''}" data-a="film" data-v="${x.id}">${x.ev?`<span>${esc(secName(x.ev))}</span>`:''}${esc(x.name)}</button>`).join('')}</div>`:''}${banner()}
  <div class="two"><div><div class="fh">${f.ev?`<p>${esc(secName(f.ev))}</p>`:''}<h2>${esc(f.name)}</h2><span class="sp"></span>${f.uhd?'<div class="q" role="group" aria-label="Picture quality"><button data-a="q" data-v="hd" class="on" aria-pressed="true">HD</button><button data-a="q" data-v="uhd" aria-pressed="false">4K</button></div>':''}</div>
    <div class="player" id="player"></div>
    ${kind(f.hd)==='yt'?'<p class="mut sm" style="margin:8px 4px 0">For HD or 4K, tap the wheel on the film and choose Quality.</p>':''}
    ${drive?(f.ch.length?`<div class="box" style="margin-top:14px"><h3>Chapters</h3>${f.ch.map(c=>`<div style="padding:4px 0"><b>${tc(c[0])}</b> ${esc(c[1])}</div>`).join('')}</div>`:''):`<div class="now"><span id="nc"></span><span id="nt"></span></div><div class="tl" id="tl" role="slider" tabindex="0" aria-label="Place in the film" aria-valuemin="0"></div>${f.ch.length?`<div class="chips" id="ch" role="group" aria-label="Chapters" style="margin-top:6px">${f.ch.map((c,i)=>`<button class="chip" data-a="seek" data-v="${c[0]}" data-c="${i}"><span>${tc(c[0])}</span>${esc(c[1])}</button>`).join('')}</div>`:''}`}
  </div><div>${!view&&f.done&&(f.dl||f.file)?`<div class="box"><h3>Download your film</h3><p>${esc(keep(f))} Please keep two copies of your own.</p><button class="btn pri wide" data-a="down">Download</button><p class="good" id="got" style="margin:10px 0 0">${got(f)}</p></div>`:''}<div id="chg"></div><div id="song"></div></div></div>`;
}
const got=f=>{const d=LS.get('ccf-got-'+f.id);return d?`Downloaded on this device on ${fmtD(d)}. Do you have a second copy?`:''};

/* Players: one shape for a file, YouTube and Drive. seek(t) never starts a film that stands still */
function filePlayer(box,src,tag){
  const v=document.createElement(tag||'video');v.controls=true;v.preload=tag?'auto':'metadata';v.playsInline=true;if(!tag)v.setAttribute('controlslist','nodownload');v.src=src;box.appendChild(v);
  const p={el:v,time:()=>v.currentTime||0,dur:()=>isFinite(v.duration)?v.duration:0,seek:t=>{v.currentTime=t},play:()=>{const r=v.play();if(r)r.catch(e=>{if(e.name==='NotAllowedError')p.refused=true})},pause:()=>v.pause(),on:()=>!v.paused&&!v.ended,run:()=>!v.paused&&!v.ended&&v.readyState>2&&!v.seeking,mute:b=>{v.muted=b},kill:()=>{v.pause();v.removeAttribute('src');v.load();v.remove()},bad:''};
  v.onerror=()=>{if(!v.getAttribute('src'))return;p.bad='This cannot be played here.';if(p.onbad)p.onbad()};return p}
let ytReady=null;const YTapi=()=>ytReady=ytReady||new Promise((ok,no)=>{if(window.YT&&YT.Player)return ok();window.onYouTubeIframeAPIReady=ok;loadScript('https://www.youtube.com/iframe_api').catch(e=>{ytReady=null;no(e)})});
function ytPlayer(box,id,at){
  const d=document.createElement('div');box.appendChild(d);let y=null,dead=false,want=at||0,muted=false,go=false;const S=()=>y&&y.getPlayerState?y.getPlayerState():-1;
  const p={el:d,time:()=>y?(S()===5||S()===-1?want:y.getCurrentTime()||0):want,dur:()=>y&&y.getDuration&&y.getDuration()||0,
    /* a film that is only laid ready would start by itself with seekTo, so it is laid ready again from the new time */
    seek:t=>{want=t;if(!y)return;const s=S();if(s===5||s===-1)y.cueVideoById({videoId:id,startSeconds:t});else y.seekTo(t,true)},
    play:()=>{go=true;if(y)y.playVideo()},pause:()=>{go=false;if(y)y.pauseVideo()},on:()=>{const s=S();return s===1||s===3},run:()=>S()===1,mute:b=>{muted=b;if(y)b?y.mute():y.unMute()},kill:()=>{dead=true;try{y&&y.destroy()}catch(e){}box.innerHTML=''},bad:''};
  const bad=t=>{p.bad=t;if(p.onbad)p.onbad()};
  YTapi().then(()=>{if(dead)return;const o=new YT.Player(d,{videoId:id,width:'100%',height:'100%',playerVars:{playsinline:1,rel:0,start:Math.floor(want),origin:location.origin},events:{onReady:()=>{if(dead)return;y=o;if(muted)y.mute();if(want%1||want!==(at||0))p.seek(want);if(go)y.playVideo();if(p.onready)p.onready()},
    onError:e=>bad([101,150].includes(e.data)?'The owner of this video does not allow it to play on other pages. Please try another link of the same song.':'This YouTube video cannot be played here. Please try another link.')}})}).catch(()=>bad('YouTube could not be opened. Please check your internet.'));
  return p}
function drivePlayer(box,id){const e=document.createElement('iframe');e.src=`https://drive.google.com/file/d/${id}/preview`;e.allow='autoplay; fullscreen';e.allowFullscreen=true;e.title='Your film';box.appendChild(e);
  const no=()=>{};return{el:e,drive:true,time:()=>0,dur:()=>0,seek:no,play:no,pause:no,on:()=>false,run:()=>false,mute:no,kill:()=>e.remove(),bad:''}}
function mount(f){const box=$('#player'),u=ui.uhd&&f.uhd?f.uhd:f.hd,k=kind(u);
  PL=k==='yt'?ytPlayer(box,ytId(u)):k==='drive'?drivePlayer(box,driveId(u)):filePlayer(box,u);if(k==='file'&&f.pic)PL.el.poster=f.pic;
  PL.onbad=()=>{if(ui.uhd&&f.uhd){toast('This device cannot play the 4K film. Showing HD.',4500);quality('hd')}else toast(PL.bad||'The film could not be opened.',5000)};
  if(k==='file')PL.el.addEventListener('loadedmetadata',()=>{tl();song()});else PL.onready=()=>{tl();song()}}
function quality(v){const f=film();if(!f||!f.uhd||ui.uhd===(v==='uhd'))return;stop();const t=PL.time(),was=PL.on();ui.uhd=v==='uhd';PL.kill();mount(f);const n=PL;n.el.addEventListener('loadedmetadata',()=>{n.seek(t);if(was)n.play()},{once:true});
  document.querySelectorAll('[data-a=q]').forEach(b=>{const on=b.dataset.v===v;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on)})}

/* ---------- timeline ---------- */
const order=f=>notes.filter(n=>+n.item===f.id).sort((a,b)=>(+a.t||0)-(+b.t||0)||a.id-b.id);
function numbered(f){let k=0;return order(f).map(n=>({...n,...unpack(n.body),old:+n.round!==round(),no:+n.round===round()?++k:'✓'}))}
function tl(){const e=$('#tl'),f=film();if(!e||!f)return;const d=dur(f);e.hidden=!d;if(!d)return;const pc=t=>Math.min(100,Math.max(0,t/d*100)),C=f.ch.filter(c=>c[0]<d);
  if(C.length&&C[0][0]>0)C.unshift([0,'']);if(!C.length)C.push([0,'']);const N=view||f.done?[]:numbered(f);
  e.innerHTML=`<div class="lane">${C.map((c,i)=>{const b=C[i+1]?C[i+1][0]:d;return`<span class="seg" data-t="${c[0]}" style="left:${pc(c[0])}%;width:${pc(b)-pc(c[0])}%">${(b-c[0])/d*(e.clientWidth||340)>56?esc(c[1]):''}</span>`}).join('')}${N.filter(n=>n.end!=null).map(n=>`<i class="rg" style="left:${pc(n.t)}%;width:${pc(n.end)-pc(n.t)}%"></i>`).join('')}</div>${N.map(n=>`<span class="pin${n.old?' old':''}" data-t="${+n.t}" style="left:${pc(+n.t)}%">${n.no}</span>`).join('')}<i class="hd"></i>`;
  e.setAttribute('aria-valuemax',Math.round(d));beat()}
function at(ev){const e=$('#tl'),r=e.getBoundingClientRect(),d=dur(film());let t=Math.min(1,Math.max(0,(ev.clientX-r.left)/r.width))*d;
  if(ev.clientY-r.top<38){let best=18;e.querySelectorAll('.pin').forEach(p=>{const x=Math.abs(r.left+p.offsetLeft+p.offsetWidth/2-ev.clientX);if(x<best){best=x;t=+p.dataset.t}})}return Math.min(t,Math.max(0,d-.1))}
/* moved by hand: two films never run on their own afterwards */
function goTo(t){if(!PL)return;if(duo)stop();PL.seek(Math.max(0,t));head(t)}
function head(t){const e=$('#tl'),f=film();if(!e||e.hidden||!f)return;const d=dur(f);if(!d)return;const h=e.querySelector('.hd');if(h)h.style.left=Math.min(100,t/d*100)+'%';
  let c=-1;f.ch.forEach((x,i)=>{if(x[0]<=t+.05)c=i});$('#nt').innerHTML=`<b>${tc(t)}</b> / ${tc(d)}`;$('#nc').innerHTML=c>=0?`<b>${esc(f.ch[c][1])}</b>`:'';
  e.setAttribute('aria-valuenow',Math.round(t));e.setAttribute('aria-valuetext',tc(t)+(c>=0?', '+f.ch[c][1]:''));
  e.querySelectorAll('.seg').forEach(s=>s.classList.toggle('on',c>=0&&+s.dataset.t===f.ch[c][0]));
  if(head.c!==c){head.c=c;const L=$('#ch');if(L)L.querySelectorAll('.chip').forEach((b,i)=>{b.classList.toggle('on',i===c);if(i===c&&PL.on())L.scrollTo({left:b.offsetLeft-L.offsetLeft-40,behavior:'smooth'})})}}
function beat(){if(!PL||PL.drive)return;const f=film();if(f&&dur(f)&&Math.abs(dur(f)-(tl.d||0))>.5&&!at.drag){tl.d=dur(f);tl();if(ui.song&&SP)song()}if(!at.drag)head(PL.time());const b=$('#mk');if(b)b.textContent='Mark a change here · '+tc(PL.time());together()}

/* ---------- changes ---------- */
const QUICK=['Take this out','Make it shorter','Keep this longer','Use another moment','Change the song','Sound is too loud','Sound is too low','Fix the name'];
function changes(){const e=$('#chg'),f=film();if(!e||!f)return;if(view||f.done){e.innerHTML='';return}
  const N=numbered(f),d=ui.draft,o=open(f),drive=PL&&PL.drive,ta=$('#nx');if(d&&ta)d.text=ta.value;
  if(!o&&!N.length){e.innerHTML='';return}
  e.innerHTML=`<div class="box"><h3>Your changes</h3>${!o?'':d?`<div class="form"><div class="when"><b>At</b>${drive?`<input type="text" class="tm" id="t0" inputmode="numeric" placeholder="2:15" value="${d.t!=null?tc(d.t):''}" aria-label="Time in the film">`:`<button class="sq" data-a="nud" data-v="-1" aria-label="One second earlier">−1s</button><b id="dt">${tc(d.t)}</b><button class="sq" data-a="nud" data-v="1" aria-label="One second later">+1s</button>${d.end!=null?`<b>to ${tc(d.end)}</b><button class="sq" data-a="noend">Only this moment</button>`:'<button class="sq" data-a="end">Until where the film is now</button>'}`}</div>
      ${drive?'<p>Look at the time on the film and type it here.</p>':d.end==null?'<p>For a longer part, play on to its end and press “Until where the film is now”.</p>':''}
      ${d.song?`<p><b>Song:</b> ${esc(d.song)}, from ${tc(d.songAt)}</p>`:`<div class="chips" role="group" aria-label="Quick words">${QUICK.map(q=>`<button class="chip" data-a="quick" data-v="${q}">${q}</button>`).join('')}</div>`}
      <textarea id="nx" maxlength="700" placeholder="${d.song?'Anything to add? (not needed)':'What should we change here?'}" aria-label="What should we change here?">${esc(d.text||'')}</textarea><div class="row end" style="margin-top:10px"><button class="btn sm" data-a="cancel">Cancel</button><button class="btn sm pri" data-a="save">Save change</button></div></div>`
    :`<button class="btn pri wide" id="mk" data-a="mark">Mark a change here</button>${N.length?'':'<p style="margin:10px 0 0">Nothing marked yet. The film pauses while you write.</p>'}`}
    ${N.length?`<ol class="nl">${N.map(n=>{const when=tc(n.t)+(n.end!=null?' to '+tc(n.end):'');return`<li class="${n.old?'old':''}"><span class="no">${n.no}</span>${drive?`<span class="k">${when}</span>`:`<button class="k" data-a="seek" data-v="${+n.t||0}" aria-label="Go to ${when}">${when}</button>`}<span class="t">${n.song?`<b>Song</b> ${isUrl(n.song)?`<a href="${esc(n.song)}" target="_blank" rel="noopener">${esc(n.song.replace(/^https:\/\/(www\.)?/,''))}</a>`:esc(n.song)}, from ${tc(n.songAt)}${n.text?'\n':''}`:''}${esc(n.text)}${n.author!=='client'?' <span class="mut sm">Candid Cine Frame</span>':''}</span>${o&&!n.old&&n.author==='client'?`<button class="rm" data-a="del" data-id="${n.id}">Remove</button>`:''}</li>`}).join('')}</ol>`:''}</div>`}
function mark(extra){if(!PL)return;stop();PL.pause();ui.draft={t:PL.drive?null:PL.time(),end:null,text:'',...extra};changes();const e=$(PL.drive?'#t0':'#nx');if(e){e.focus({preventScroll:true});e.scrollIntoView({block:'center',behavior:'smooth'})}}
async function save(){const d=ui.draft,f=film(),text=($('#nx')||{}).value||'';if(!d||busy)return;if(PL.drive){d.t=secs($('#t0').value);if(d.t==null)return toast('Please type the time like this: 2:15')}
  if(!text.trim()&&!d.song)return toast('Please write what we should change');
  busy=true;const body=pack({end:d.end,song:d.song,songAt:d.songAt,text}),t=Math.round(d.t*100)/100;let r;try{r=await sb.rpc('gallery_note_add',{p_g:gid,p_item:f.id,p_t:t,p_x:null,p_y:null,p_body:body})}catch(e){r={error:e}}busy=false;
  if(r.error)return toast('Not saved. Check your internet and try again.');
  notes.push({id:+r.data,item:f.id,t,body,author:'client',round:round()});ui.draft=null;changes();tl();bar();toast('Saved. You can come back any time.')}
async function del(id){let r;try{r=await sb.rpc('gallery_note_del',{p_g:gid,p_note:+id})}catch(e){r={error:e}}if(r.error||!r.data)return toast('Could not remove it. Try again.');notes=notes.filter(n=>+n.id!==+id);changes();tl();bar()}
function bar(){const e=$('#bar'),L=toCheck();if(!e)return;if(view||sent()||!L.length){e.innerHTML='';return}const n=L.reduce((a,f)=>a+mine(f).length,0),with_=L.filter(f=>mine(f).length).length;
  e.innerHTML=`<div class="bar"><div class="in"><span class="est"><b>${n}</b> change${n===1?'':'s'}${with_>1?` in ${with_} films`:''}</span><button class="btn pri" data-a="send">${n?'Send my changes':L.length>1?'Approve all films':'Approve the film'}</button></div></div>`}
function askSend(){const L=toCheck(),n=L.reduce((a,f)=>a+mine(f).length,0),names=L.map(f=>`<li>${f.ev?esc(secName(f.ev))+' · ':''}${esc(f.name)}: ${mine(f).length?`<b>${mine(f).length} change${mine(f).length>1?'s':''}</b>`:'no changes'}</li>`).join('');if(PL)PL.pause();stop();
  dialog(`<h2>${n?`Send ${n} change${n>1?'s':''}?`:L.length>1?'Approve all films?':'Approve the film?'}</h2><p>${n?'This is your one round of changes, so please check that everything is marked.':'We will finish exactly what you have seen.'}</p><ul>${names}</ul><div class="row end"><button class="btn" data-a="close">Keep watching</button><button class="btn pri" data-a="dosend">${n?'Send':'Approve'}</button></div>`)}
async function doSend(b){if(busy)return;busy=true;b.disabled=true;b.textContent='Sending…';let r;try{r=await sb.rpc('gallery_send_logged',{p_g:gid,p_what:'video'});if(r.error)r=await sb.rpc('gallery_send',{p_g:gid,p_what:'video'})}catch(e){r={error:e}}busy=false;close();
  if(r.error)return toast('Not sent. Check your internet and try again.');D.g.state=r.data;render();scrollTo({top:0,behavior:'smooth'});toast('Sent. Thank you!')}

/* ---------- song test: the film and a song on two timelines, started together ----------
   Only to listen: nothing is copied or kept. A song file from the phone never leaves the phone. */
let duo=null;const songOn=f=>set().songs===true&&open(f)&&PL&&!PL.drive;
function song(){const e=$('#song'),f=film();if(!e||!f)return;if(!songOn(f)){e.innerHTML='';return}const s=ui.song;
  if(!s){e.innerHTML='<div class="box"><h3>Try another song</h3><p>Play your film with a song you like, and hear if it suits.</p><button class="btn wide" data-a="song">Try a song</button></div>';return}
  if(!$('#sbox'))e.innerHTML=`<div class="box"><h3>Try another song</h3><p>Paste a YouTube link, or choose a song on this device. It is only for listening here.</p>
    <div class="or"><input type="text" id="su" inputmode="url" autocapitalize="off" placeholder="https://youtu.be/…" aria-label="Link of the song"><button class="btn sm pri" data-a="sload">Open</button></div><label class="btn sm wide" style="margin-top:8px;cursor:pointer">Choose a song on this device<input type="file" id="sf" accept="audio/*,video/mp4" hidden></label>
    <div id="sbox"></div><div id="sctl"></div></div>`;
  $('#sctl').innerHTML=!SP?'':`<div class="lane2"><div class="top2"><span>Film starts at</span><b id="fl">${tc(s.a)}</b></div><input type="range" id="fr" min="0" max="${Math.max(1,Math.floor(dur(f)))}" step="0.5" value="${s.a}" aria-label="Film starts at"><div class="row"><button class="sq" data-a="mv" data-k="a" data-v="-1">−1s</button><button class="sq" data-a="mv" data-k="a" data-v="1">+1s</button></div></div>
    <div class="lane2"><div class="top2"><span>Song starts at</span><b id="sl">${tc(s.b)}</b></div><input type="range" id="sr" min="0" max="${Math.max(1,Math.floor(SP.dur()||600))}" step="0.5" value="${s.b}" aria-label="Song starts at"><div class="row"><button class="sq" data-a="mv" data-k="b" data-v="-1">−1s</button><button class="sq" data-a="mv" data-k="b" data-v="1">+1s</button></div></div>
    <div class="row" style="padding-top:12px;border-top:1px solid var(--sep)"><button class="btn pri" style="flex:1 1 160px" data-a="duo">${duo?'Stop':'Play together'}</button><button class="btn" data-a="fs" aria-pressed="${s.snd}">Film sound: ${s.snd?'on':'off'}</button></div>
    <button class="btn wide" style="margin-top:10px" data-a="ask">Ask for this song here</button>`}
function loadSong(src,name){const s=ui.song;if(!s)return;stop();if(SP)SP.kill();SP=null;$('#sbox').innerHTML='';const y=ytId(src);
  if(!name&&!y){if(!isUrl(src))return toast('Please paste the full link, starting with https://'),song();if(driveId(src)||/spotify\.|music\.apple|instagram\.|facebook\.|tiktok\./i.test(src))return toast('That site does not let its songs play here. Please use a YouTube link, or a song on this device.',5500),song()}
  const box=document.createElement('div');box.className='sv'+(y?' yt':'');$('#sbox').appendChild(box);s.src=name||src;s.b=y?FILM.ytAt(src):0;
  SP=y?ytPlayer(box,y,s.b):filePlayer(box,src,'audio');const me=SP;SP.onbad=()=>{if(SP!==me)return;stop();toast(me.bad==='This cannot be played here.'?'This link is not a song that can play here. Please use a YouTube link, or a song on this device.':me.bad,6000);me.kill();SP=null;$('#sbox').innerHTML='';song()};
  if(y)SP.onready=song;else SP.el.addEventListener('loadedmetadata',song);song()}
function play2(){const s=ui.song;if(!SP||!PL)return;PL.pause();PL.mute(!s.snd);PL.seek(s.a);SP.seek(s.b);PL.refused=SP.refused=false;SP.play();PL.play();duo={a:s.a,b:s.b,t0:Date.now(),fix:0,ran:false,off:0};song();$('#player').scrollIntoView({block:'nearest',behavior:'smooth'})}
function stop(){if(!duo)return;duo=null;if(PL){PL.pause();PL.mute(false)}if(SP)SP.pause();song()}
/* keeps the two together: a song that runs ahead or behind is moved back into step; one that stops, stops the other */
function together(){const u=duo;if(!u)return;const now=Date.now(),A=PL.run(),Z=SP.run();
  if(A&&Z){u.ran=true;u.off=0;const gap=(SP.time()-u.b)-(PL.time()-u.a);u.gap=gap;if(Math.abs(gap)>.3&&now-u.fix>2500){u.fix=now;SP.seek(Math.max(0,u.b+PL.time()-u.a+.1))}return}
  if(u.ran&&(!PL.on()||!SP.on())){u.off=u.off||now;if(now-u.off>700)stop();return}
  if(!u.ran&&(PL.refused||SP.refused||now-u.t0>12000)){stop();toast('Your phone stopped one of the two. Press play once on the song itself, pause it, then press Play together again.',7000)}}

/* ---------- download ---------- */
const dlUrl=f=>{const id=driveId(f.dl);return id?`https://drive.google.com/uc?export=download&id=${id}`:f.dl||f.file+'?download='+encodeURIComponent(f.name.replace(/[^\w \-]+/g,'')+'.'+((/\.(\w{2,4})$/.exec(f.file)||[])[1]||'mp4'))};
function askDown(){const f=film();if(PL)PL.pause();dialog(`<h2>Before you download</h2><p>${esc(keep(f))}</p><ul><li>Save the film on a computer.</li><li>Make a second copy on a hard disk or in the cloud, in another place.</li><li>Open both copies once and see that they play.</li></ul><p>The film is large, so use Wi-Fi.</p><div class="row end"><button class="btn" data-a="close">Not now</button><a class="btn pri" data-a="dl" href="${esc(dlUrl(f))}" target="_blank" rel="noopener" download>Download the film</a></div>`)}
function afterDown(){const f=film();LS.set('ccf-got-'+f.id,new Date().toISOString());const e=$('#got');if(e)e.textContent=got(f);setTimeout(()=>dialog(`<h2>Your download has started</h2><p>${esc(keep(f))}</p><p><b>Please keep two copies</b>, in two different places. A phone alone is not safe enough for a wedding film.</p><div class="row end"><button class="btn pri" data-a="close">I will keep two copies</button></div>`),600)}

/* ---------- buttons ---------- */
function dialog(h){$('#dlgb').innerHTML=h;$('#dlg').classList.add('on');setTimeout(()=>{const b=$('#dlgb .pri');if(b)b.focus()},30)}
function close(){$('#dlg').classList.remove('on')}
function show(id,push){const L=id&&films().find(f=>f.id===id);if(L&&L.lock){ui.want=id;return askPin()}tl.d=0;ui.f=id;ui.uhd=false;head.c=null;if(push)try{history.pushState({f:id},'')}catch(e){}render();scrollTo({top:id?$('main').offsetTop-70:0})}
const A={all:()=>film()&&films().length>1&&show(null,true),film:b=>+b.dataset.v!==ui.f&&show(+b.dataset.v,true),q:b=>quality(b.dataset.v),
  seek:b=>{goTo(+b.dataset.v);const p=$('#player').getBoundingClientRect();if(p.top<0||p.bottom>innerHeight)$('#player').scrollIntoView({block:'center',behavior:'smooth'})},
  mark:()=>mark(),cancel:()=>{ui.draft=null;changes()},save,del:b=>{if(!b.dataset.c){b.dataset.c=1;b.textContent='Tap again';return}del(b.dataset.id)},
  nud:b=>{const d=ui.draft;d.t=Math.max(0,d.t+ +b.dataset.v);if(d.end!=null&&d.end<=d.t)d.end=null;PL.seek(d.t);changes()},end:()=>{const d=ui.draft,t=PL.time();if(t<=d.t+.5)return toast('Play the film on to the end of the part first');PL.pause();d.end=t;changes()},noend:()=>{ui.draft.end=null;changes()},
  quick:b=>{const t=$('#nx');t.value=(t.value.trim()?t.value.trim()+'. ':'')+b.dataset.v;t.focus()},
  song:()=>{ui.song={a:Math.floor(PL.time()*2)/2,b:0,snd:false,src:''};song();$('#su').focus()},sload:()=>loadSong($('#su').value.trim()),duo:()=>duo?stop():play2(),fs:()=>{const s=ui.song;s.snd=!s.snd;if(duo)PL.mute(!s.snd);song()},
  mv:b=>move(b.dataset.k,ui.song[b.dataset.k]+ +b.dataset.v),ask:()=>{const s=ui.song;mark({t:s.a,song:s.src,songAt:s.b})},
  pin:b=>tryPin(b),send:askSend,dosend:b=>doSend(b),close,down:askDown,dl:()=>afterDown(),
  wa:()=>window.open('https://wa.me/?text='+encodeURIComponent(`${D.g.title||'Our wedding'}: our wedding films by Candid Cine Frame\n${shareUrl()}`),'_blank','noopener'),
  copy:async()=>{try{await navigator.clipboard.writeText(shareUrl());toast('Link copied')}catch(e){toast(shareUrl(),9000)}}};
function move(k,v){const s=ui.song,r=$(k==='a'?'#fr':'#sr');s[k]=Math.min(+r.max,Math.max(0,v));if(duo)stop();r.value=s[k];$(k==='a'?'#fl':'#sl').textContent=tc(s[k]);(k==='a'?PL:SP).seek(s[k])}
document.addEventListener('click',e=>{if(e.target.id==='dlg')return close();const b=e.target.closest('[data-a]');if(!b||!A[b.dataset.a])return;if(b.dataset.a!=='dl')e.preventDefault();A[b.dataset.a](b)});
document.addEventListener('input',e=>{if(e.target.id==='fr')move('a',+e.target.value);if(e.target.id==='sr')move('b',+e.target.value)});
document.addEventListener('change',e=>{if(e.target.id==='sf'&&e.target.files[0]){const f=e.target.files[0];loadSong(URL.createObjectURL(f),'my own file “'+f.name.slice(0,120)+'”');e.target.value=''}});
document.addEventListener('pointerdown',e=>{if(e.target.closest('#tl')&&e.button===0){at.drag=true;goTo(at(e))}});
document.addEventListener('pointermove',e=>{if(at.drag){const t=at(e);head(t);clearTimeout(at.t);at.t=setTimeout(()=>PL&&PL.seek(t),60)}});
for(const k of['pointerup','pointercancel'])document.addEventListener(k,e=>{if(!at.drag)return;at.drag=false;clearTimeout(at.t);if(k==='pointerup')goTo(at(e))});
document.addEventListener('keydown',e=>{if(e.key==='Escape')close();if(e.key==='Enter'&&e.target.id==='su')A.sload();if(e.target.id==='tl'){const d={ArrowRight:1,ArrowLeft:-1,PageUp:10,PageDown:-10}[e.key];if(d){e.preventDefault();goTo(Math.min(PL.time()+d,dur(film())))}}});
addEventListener('popstate',e=>{if(D&&ui.f!==((e.state||{}).f||null)){const F=films();show((e.state||{}).f||(F.length===1&&!F[0].lock?F[0].id:null))}});
addEventListener('resize',()=>{clearTimeout(tl.t);tl.t=setTimeout(tl,150)});
window.FILMS_TEST={get:()=>({PL,SP,duo,ui,notes})};
boot();
})();
