/* How many days a frame border takes: one rule for everybody (Vasanth, voice, 1 Jan 2027: customers, the iPad and staff all see it when they choose a border).
   The same file is in the online store (glodigitalstudio-website/border-days.js): change both.
   D comes from GLO Books (Border catalogue) and is published in gallery/site/borders-out.json:
     {out:[codes], std: days of every other border or null, days:{code:{'*':1,'12×16':0}}, w:{code: width in inch, for borders measured later}}
   '*' = every size, a size by itself wins; 0 = not ready quickly in this size, the normal days count. null = nobody has decided, so the old words "usually 1 to 2 days" stay. */
window.BDAYS=(()=>{
const size=s=>{const m=/(\d+(?:\.\d+)?)\s*[×xX*]\s*(\d+(?:\.\d+)?)/.exec(String(s||''));return m?[+m[1],+m[2]].sort((a,b)=>a-b).join('×'):''};
/* days for a border in a size, or null */
function of(D,code,s){D=D||{};const x=(D.days||{})[code],k=size(s);let n=x?(x[k]!=null?x[k]:k||!s?x['*']:null):null;return+n>0?+n:+D.std>0?+D.std:null}
/* a size nobody has in stock (typed by the customer) has no quick day */
const lead=n=>n==null?2:n;
/* borders that are quicker than the chosen one in this size, the most alike first. L: [{c,n,w}] already without borders that are out of stock */
const COL=[['black','dark','ebony'],['white'],['gold','golden'],['silver'],['brown','wood','teak','oak','mahogany','rosewood','reddish','walnut','red'],['blue','teal'],['green']],cols=n=>COL.map((k,i)=>k.some(w=>new RegExp('\\b'+w,'i').test(n))?i:-1).filter(i=>i>=0);
const wd=n=>String(n).toLowerCase().split(/[^a-z]+/).filter(Boolean),odd=(a,b)=>wd(a).filter(x=>!wd(b).includes(x)).length+wd(b).filter(x=>!wd(a).includes(x)).length;
function quicker(D,L,code,s,n){const me=L.find(b=>b.c===code),d=lead(of(D,code,s)),C=me?cols(me.n):[];
  return L.filter(b=>b.c!==code&&of(D,b.c,s)!=null&&of(D,b.c,s)<d).map(b=>({b,p:(cols(b.n).some(c=>C.includes(c))?0:10)+(cols(b.n)[0]===C[0]?0:3)+(me?Math.abs(b.w-me.w)*2+odd(b.n,me.n)*.6:0)})).sort((x,y)=>x.p-y.p).slice(0,n||2).map(x=>x.b)}
return{of,lead,quicker,size}})();
