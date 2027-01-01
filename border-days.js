/* How many days a frame border takes: one rule for everybody (Vasanth, voice, 1 Jan 2027: customers, the iPad and staff all see it when they choose a border).
   The same file is in the online store (glodigitalstudio-website/border-days.js): change both.
   D comes from GLO Books (Border catalogue) and is published in gallery/site/borders-out.json:
     {out:[codes], std: days of every other border or null, days:{code:{'*':1,'12×16':0}}, w:{code: width in inch, for borders measured later}}
   rules:[{d} or {wd:[4],cut:[days before, hour],at:hour,fit:hours,next,off:[dates]}], r:{code: which rule}: the delivery days of the supplier, without any name
   add:[{c,n,w}], n:{code: new name}, p:{code: version or {c,s} pictures}, pb: where the pictures are, cond: the words of "conditions apply"
   '*' = every size, a size by itself wins; 0 = not ready quickly in this size, the normal days count. null = nobody has decided, so the old words "usually 1 to 2 days" stay. */
window.BDAYS=(()=>{
const size=s=>{const m=/(\d+(?:\.\d+)?)\s*[×xX*]\s*(\d+(?:\.\d+)?)/.exec(String(s||''));return m?[+m[1],+m[2]].sort((a,b)=>a-b).join('×'):''};
/* when a supplier brings a frame that is ordered now, and when it is in the frame: {n: days from today, h: hour, day:'YYYY-MM-DD' it comes}. Everything in the shop's time, also for a customer abroad.
   wd 4 = Thursday, cut [1,12] = ordered until noon the day before, at 16 = they come about 4 PM, fit = hours to put the frame; next = the next delivery is on this date (holidays, problems); off = days they don't come */
const DAY=864e5,iso=t=>new Date(t).toISOString().slice(0,10);
function comes(r,now){const t=(now==null?Date.now():+now)+198e5,t0=Math.floor(t/DAY)*DAY,fit=r.fit==null?1:+r.fit,at=r.at==null?16:+r.at,end=(d,h)=>{const over=h>19;return{n:Math.round((d-t0)/DAY)+(over?1:0),h:over?11:Math.max(10,Math.ceil(h)),day:iso(d)}};
  if(r.next&&r.next>=iso(t0))return end(Date.parse(r.next),at+fit);
  if(!(r.wd||[]).length)return r.d!=null&&r.d!==''?{n:+r.d,h:17,day:iso(t0+r.d*DAY)}:null;const[cd,ch]=r.cut||[1,12];
  for(let i=0;i<60;i++){const d=t0+i*DAY;if(r.wd.includes(new Date(d).getUTCDay())&&!(r.off||[]).includes(iso(d))&&t<=d-cd*DAY+ch*36e5)return end(d,at+fit)}return null}
/* days for a border in a size, or null: the border itself, then one number for all others, then the supplier's delivery day */
function of(D,code,s,now){D=D||{};const x=(D.days||{})[code],k=size(s);let n=x?(x[k]!=null?x[k]:k||!s?x['*']:null):null;if(+n>0)return+n;if(+D.std>0)return+D.std;const r=(D.rules||[])[(D.r||{})[code]],c=r&&comes(r,now);return c?Math.max(1,c.n):null}
/* the borders customers can choose: the built-in list with the owner's changes. L and the answer: [{code,w,name,out}] */
function list(D,L){D=D||{};const out=new Set(D.out||[]),has=Array.isArray(D.out);return[...L.filter(b=>!(D.add||[]).some(a=>a.c===b.code)),...(D.add||[]).map(a=>({code:a.c,w:a.w,name:a.n}))].map(b=>({...b,w:String((D.w||{})[b.code]||b.w||''),name:(D.n||{})[b.code]||b.name,out:has?out.has(b.code):!!b.out})).filter(b=>!b.out&&+b.w>0)}
/* picture of a border, k 'c' corner or 's' strip; here = the page's own file */
const img=(D,c,k,here)=>{const p=((D||{}).p||{})[c];return p?(p[k]||D.pb+encodeURIComponent(c)+'-'+k+'.jpg?v='+p):here};
/* a size nobody has in stock (typed by the customer) has no quick day */
const lead=n=>n==null?2:n;
/* borders that are ready in 1 day in this size when the chosen one is not, the most alike first. L: [{c,n,w}] already without borders that are out of stock */
const COL=[['black','dark','ebony'],['white'],['gold','golden'],['silver'],['brown','wood','teak','oak','mahogany','rosewood','reddish','walnut','red'],['blue','teal'],['green']],cols=n=>COL.map((k,i)=>k.some(w=>new RegExp('\\b'+w,'i').test(n))?i:-1).filter(i=>i>=0);
const wd=n=>String(n).toLowerCase().split(/[^a-z]+/).filter(Boolean),odd=(a,b)=>wd(a).filter(x=>!wd(b).includes(x)).length+wd(b).filter(x=>!wd(a).includes(x)).length;
function quicker(D,L,code,s,n){const me=L.find(b=>b.c===code),d=lead(of(D,code,s)),C=me?cols(me.n):[];
  return L.filter(b=>b.c!==code&&of(D,b.c,s)===1&&d>1).map(b=>({b,p:(cols(b.n).some(c=>C.includes(c))?0:10)+(cols(b.n)[0]===C[0]?0:3)+(me?Math.abs(b.w-me.w)*2+odd(b.n,me.n)*.6:0)})).sort((x,y)=>x.p-y.p).slice(0,n||2).map(x=>x.b)}
return{of,lead,quicker,size,comes,list,img}})();
