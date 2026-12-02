/* GLO Studio — "Today's plan".
   Two parts for each person:
   1. Tasks from the owner's morning email check (Claude writes a "GLO PLAN" event in the owner's
      "GLO Plan" Google calendar; Supabase reads it — setup-v6.sql — and saves it as co/gd/plan/<date>).
   2. Their own pending work from the software (orders, frames, designs, accounts, CCF steps).
   Plan text format, one task per line:   Who | task      (Who = a name, a section, "All" — several with commas)
   Loaded after app.js. */
window.PLAN=(()=>{
const X=window.GLOAPP;const {S,Store,put,esc,rs,num,toast,todayK,nowISO,fmtD,fmtDT}=X;
const ui={busy:false,feed:null,ownerAll:false};
const T=s=>(window.GLOT?GLOT(s):s);

/* ---------- reading the plan text ---------- */
const SECTW={counter:['counter','front desk','reception','billing'],photo:['photo','photographer','photography','studio','studio team','camera'],design:['design','designer','graphics','graphic'],frame:['frame','frames','framing','frame section'],accounts:['accounts','accountant','accounts team','finance'],owner:['owner','management','boss','vasanth','it','it / administration','administration','admin'],ccf:['ccf','candid','candid cine frame','album team','album','wedding team']};
const norm=s=>String(s||'').toLowerCase().replace(/[^a-z0-9஀-௿ ]+/g,' ').replace(/\s+/g,' ').trim();
function hash(s){let h=5381;for(let i=0;i<s.length;i++)h=((h<<5)+h+s.charCodeAt(i))|0;return'p'+(h>>>0).toString(36)}
function parse(text){
  const out=[];let n=0;
  for(let raw of String(text||'').split(/\n+/)){
    let line=raw.replace(/^\s*[-•*\d.)]+\s*/,'').trim();if(!line||/^#/.test(line))continue;
    let who='Owner',what=line;const m=line.match(/^([^|:]{1,60})\s*[|:]\s*(.+)$/);
    if(m&&!/^https?$/i.test(m[1].trim())){who=m[1].trim();what=m[2].trim()}
    n++;out.push({id:hash(norm(who)+'|'+norm(what)),who,tags:who.split(/,|\/|&| and /i).map(norm).filter(Boolean),text:what,n});
  }
  return out;
}
const todayDoc=()=>(S.plan||[]).find(p=>p.id===todayK()||p.date===todayK());
const items=()=>parse((todayDoc()||{}).text);
const tickOf=it=>(S.plantick||[]).find(t=>t.id===todayK()+'~'+it.id);

/* who is this item for? */
function matchTag(tag,p){
  if(['all','everyone','all staff','staff','team'].includes(tag))return true;
  const nm=norm(p.name),first=nm.split(' ')[0];
  if(tag===nm||tag===first||tag===norm(p.id)||(first.length>3&&tag.startsWith(first))||(tag.length>3&&first.startsWith(tag)))return true;
  for(const s of p.sects||[])if((SECTW[s]||[]).includes(tag))return true;
  return false;
}
function forPerson(p){return items().filter(it=>it.tags.some(t=>matchTag(t,p)))}
function meP(){const me=X.me();if(!me)return null;
  if(me.co==='ccf'||me.role==='ccf')return{id:me.id,name:me.name,sects:['ccf'],ccf:true};
  return{id:me.id,name:me.name,sects:X.staffSects?X.staffSects(me):[],owner:me.role==='owner'}}

/* ---------- pending work from the software (GLO DIGITAL) ---------- */
function work(p){
  const W=[],sx=p.sects||[];const oo=X.openOrders?X.openOrders():[];const urg=o=>X.urgency?X.urgency(o):'';
  const lab=o=>`${o.no}${o.name?' · '+o.name:''}${o.phone?' · '+o.phone:''}`;
  const job=(o,why)=>W.push({t:(urg(o)==='late'?'⚠️ ':'')+why+' — '+lab(o),go:'jobs',late:urg(o)==='late',due:o.due||''});
  if(sx.includes('counter')){
    oo.filter(o=>o.status==='ready').forEach(o=>W.push({t:'📦 '+T('Ready for pickup')+' — '+lab(o)+(X.oBal&&X.oBal(o)>0?' · '+T('balance')+' '+rs(X.oBal(o)):''),go:'jobs',due:'0'}));
    oo.filter(o=>o.app&&o.app.result!=='success'&&o.app.status!=='later').forEach(o=>W.push({t:'🪪 '+T('Application to submit')+' — '+lab(o),go:'jobs',due:'1'}));
    const fl=X.drawerOf?X.drawerOf(todayK()):null;if(fl&&!fl.close&&!fl.C.some(c=>c.type==='float'))W.unshift({t:'💵 '+T('Enter the opening cash'),go:'counter',due:'0'});
    (S.cashouts||[]).filter(c=>c.status==='open').forEach(c=>W.push({t:'💸 '+T('Close cash out')+' — '+rs(c.amt)+' · '+(c.purpose||''),go:'jobs',due:'2'}));
  }
  for(const k of ['photo','design','frame'])if(sx.includes(k))oo.filter(o=>X.jobSect(o)===k&&['new','progress','approval','supplier','selection'].includes(o.status)&&(!o.assignee||o.assignee===p.id)).forEach(o=>{
    const st={new:T('Start'),progress:T('In progress'),approval:T('Waiting customer approval'),supplier:T('At supplier — collect'),selection:T('Waiting selection')}[o.status]||o.status;
    job(o,{photo:'📷',design:'🎨',frame:'🖼️'}[k]+' '+st)});
  if(sx.includes('accounts')||p.owner){
    const un=(S.expenses||[]).filter(e=>e.status==='unpaid');if(un.length)W.push({t:'🧾 '+un.length+' '+T('supplier bills not paid')+' · '+rs(un.reduce((a,e)=>a+num(e.amt),0)),go:'money',g:'owed',due:'3'});
    const y=new Date(Date.now()-864e5).toISOString().slice(0,10),dy=X.drawerOf?X.drawerOf(y):null;if(dy&&!dy.close&&(dy.C.length||dy.t&&dy.t.total))W.push({t:'🔒 '+T('Yesterday\'s day close is missing'),go:'money',g:'close',due:'1'});
    const rf=(S.refunds||[]).filter(r=>r.status!=='paid'&&r.status!=='rejected').length;if(rf)W.push({t:'↩️ '+rf+' '+T('refund(s) to handle'),go:'money',g:'refunds',due:'2'});
    const ap=(S.approvals||[]).filter(a=>a.status==='pending').length;if(ap&&p.owner)W.push({t:'⚑ '+ap+' '+T('discount(s) to approve'),go:'counter',due:'1'});
  }
  if(p.owner){const late=oo.filter(o=>urg(o)==='late').length;if(late)W.unshift({t:'⚠️ '+late+' '+T('late order(s) in GLO DIGITAL'),go:'jobs',late:true,due:'0'})}
  return W.sort((a,b)=>(b.late?1:0)-(a.late?1:0)||String(a.due).localeCompare(String(b.due)));
}

/* ---------- pieces of screen ---------- */
function itemRow(it,showWho){const tk=tickOf(it);
  return`<label class="ck pli${tk?' done':''}"><input type="checkbox" data-pl="tick" data-id="${esc(it.id)}" ${tk?'checked':''}> <span>${showWho?`<span class="pltag">${esc(it.who)}</span> `:''}${esc(it.text)}${tk?` <span class="sm mut">✓ ${esc(X.sname?X.sname(tk.by):tk.by)} ${esc(fmtT(tk.at))}</span>`:''}</span></label>`}
const fmtT=iso=>{try{return new Date(iso).toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'})}catch(e){return''}};
function workRow(w){return`<div class="plw${w.late?' late':''}"><span>${esc(w.t)}</span>${w.go?`<button class="lnk" data-pl="go" data-v="${esc(w.go)}" data-g="${esc(w.g||'')}">${T('Open')}</button>`:''}</div>`}
function emailBox(L,showWho){const doc=todayDoc();
  return`<div class="card"><h3 style="margin-top:0">📧 ${T('From the morning email check')}</h3>${!doc?`<p class="mut sm">${T('Nothing yet today. It arrives by itself in the morning.')}</p>`:L.length?L.map(it=>itemRow(it,showWho)).join(''):`<p class="mut sm">${T('No email tasks for you today.')} 👍</p>`}</div>`}

function view(){
  const p=meP();if(!p)return'';const own=p.owner,L=own?items():forPerson(p),W=p.ccf?[]:work(p);
  const open=L.filter(it=>!tickOf(it)).length;
  const groups={};if(own)for(const it of L)(groups[it.who]=groups[it.who]||[]).push(it);
  return`<div class="row" style="margin-bottom:6px"><h1 style="margin:0">📋 ${T("Today's plan")}</h1><span class="sp"></span><span class="mut">${new Date().toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long'})}</span></div>
  <p class="mut sm" style="margin-top:0">${open+W.length?`${open+W.length} ${T('things for you today')}. ${T('Tick each one when it is done.')}`:T('All done for today.')+' 🎉'}</p>
  <div class="hgrid">
  ${own?`<div class="card"><h3 style="margin-top:0">📧 ${T('From the morning email check')} <span class="sm mut">(${L.length-open}/${L.length} ${T('done')})</span></h3>${todayDoc()?Object.entries(groups).map(([w,G])=>`<div class="plg"><b>${esc(w)}</b>${G.map(it=>itemRow(it,false)).join('')}</div>`).join('')||'<p class="mut sm">Empty plan.</p>':`<p class="mut sm">${T('Nothing yet today. It arrives by itself in the morning.')}</p>`}${feedLine()}</div>`:emailBox(L,false)}
  ${p.ccf?'':`<div class="card"><h3 style="margin-top:0">🧰 ${T('Your work in the software')}</h3>${W.length?W.map(workRow).join(''):`<p class="mut sm">${T('Nothing waiting.')} 👍</p>`}</div>`}
  </div>`;
}
function ccfBlock(m,tasks){
  const p={id:m.id,name:m.name,sects:['ccf'],ccf:true};const L=forPerson(p);if(!todayDoc()&&!tasks.length)return'';
  return`<div class="card plccf"><h3 style="margin-top:0">📋 Today's plan</h3>${L.map(it=>itemRow(it,false)).join('')}${tasks.slice(0,6).map(t=>`<div class="plw"><span>▶ ${esc(t.text)}</span><button class="lnk" data-ca="job" data-id="${esc(t.id)}">Open</button></div>`).join('')}${!L.length&&!tasks.length?'<p class="mut sm">Nothing for you today. 👍</p>':''}</div>`}
function count(){const p=meP();if(!p||p.ccf)return 0;const L=p.owner?items():forPerson(p);return L.filter(it=>!tickOf(it)).length+work(p).length}
function chip(){const n=count();return n?`<button class="chip c-gold" data-pl="go" data-v="today">📋 ${n} ${T('today')}</button>`:''}

/* ---------- owner settings: where the plan comes from ---------- */
function feedLine(){const f=ui.feed;if(!f)return'';return`<p class="sm mut" style="margin-top:10px">${f.last_ok?T('Last read')+': '+esc(fmtDT(f.last_ok)):''}${f.last_err?` · <span style="color:var(--amb)">${esc(f.last_err)}</span>`:''}</p>`}
async function loadFeed(){if(Store.mode!=='supabase'||!Store.sb)return;try{const {data,error}=await Store.sb.from('plan_feed').select('*').eq('id',1).maybeSingle();if(error)throw error;ui.feed=data||{};ui.feedErr=null}catch(e){ui.feedErr=e.message||String(e)}X.render()}
function settings(){
  if(!ui.feed&&!ui.feedErr&&!ui.loading){ui.loading=true;loadFeed().finally(()=>ui.loading=false)}
  const f=ui.feed||{};
  return`<div class="card"><h3 style="margin-top:0">📋 ${T("Today's plan")} — automatic</h3>
  <ol class="sm"><li>Every morning Claude checks your email and writes a <b>GLO PLAN</b> event in your <b>GLO Plan</b> Google calendar.</li><li>From 6:30 am, every 30 minutes until 11 am, Supabase reads that calendar and puts the plan here.</li><li>Each person sees only their lines, plus their own pending work.</li></ol>
  ${ui.feedErr?`<p style="color:var(--red)">${esc(ui.feedErr)} — run <b>setup-v6.sql</b> in Supabase first.</p>`:''}
  <label>${T('Secret address in iCal format')} (Google Calendar → GLO Plan → Settings → Integrate calendar)<input id="plurl" value="${esc(f.url||'')}" placeholder="https://calendar.google.com/calendar/ical/…/private-…/basic.ics" autocomplete="off"></label>
  <div class="row" style="margin-top:8px"><button class="btn pri" data-pl="saveurl">Save</button><button class="btn" data-pl="fetch">Check now</button></div>${feedLine()}
  <h3>Write the plan by hand</h3><p class="sm mut">One task per line: <b>Who | task</b>. Who can be a name (Monisha, Prakash), a section (Counter, Photo, Design, Frame, Accounts, CCF, Owner) or All. This replaces today's plan.</p>
  <textarea id="pltext" rows="7" placeholder="Prakash | Follow up registrations 685 and 699&#10;Accounts | Reconcile utility bills&#10;Counter | Call customers with frames ready">${esc((todayDoc()||{}).text||'')}</textarea><div class="row" style="margin-top:8px"><button class="btn" data-pl="savetext">Save today's plan</button></div></div>`}

/* ---------- clicks ---------- */
document.addEventListener('click',async e=>{
  const b=e.target.closest('[data-pl]');if(!b)return;const a=b.dataset.pl;
  if(a==='tick'){const it=items().find(x=>x.id===b.dataset.id);if(!it)return;const me=X.me();const id=todayK()+'~'+it.id;
    if(b.checked)put('plantick',id,{date:todayK(),item:it.id,text:it.text,by:me.id,at:nowISO(),ts:todayK()});else put('plantick',id,null);return}
  if(a==='go'){e.preventDefault();const v=b.dataset.v;if(X.goTab)X.goTab(v,b.dataset.g);return}
  if(a==='saveurl'){const u=document.querySelector('#plurl').value.trim();if(u&&!/^https:\/\/calendar\.google\.com\/calendar\/ical\//.test(u)){toast('That is not a Google Calendar iCal address');return}
    const {error}=await Store.sb.from('plan_feed').upsert({id:1,url:u||null});if(error){toast(error.message);return}toast('Saved');loadFeed();return}
  if(a==='fetch'){if(ui.busy)return;ui.busy=true;b.textContent='Checking…';try{let r=await Store.sb.rpc('plan_fetch');if(r.error)throw r.error;if(r.data!=='asked'){toast(r.data);return}
      let res='still waiting';for(let i=0;i<6&&res==='still waiting';i++){await new Promise(k=>setTimeout(k,2500));r=await Store.sb.rpc('plan_store');if(r.error)throw r.error;res=r.data}
      toast({saved:'Plan updated',['no plan today']:'No GLO PLAN event for today yet',error:'The calendar address did not work'}[res]||res);if(Store.subs['co/gd/plan']&&Store.subs['co/gd/plan'].load)Store.subs['co/gd/plan'].load()}
    catch(x){toast(x.message||String(x))}finally{ui.busy=false;loadFeed()}return}
  if(a==='savetext'){const t=document.querySelector('#pltext').value.trim();put('plan',todayK(),{date:todayK(),text:t,src:'hand',ts:todayK()});toast("Today's plan saved");return}
});

return{view,settings,ccfBlock,chip,count,parse,items,forPerson};
})();
