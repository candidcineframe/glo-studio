/* Candid Cine Frame planner: the sums behind the wedding day. No screen code and no internet, so it can be tested by itself (tests/day.js).
   Times are minutes after midnight, Sri Lanka time. */
(function(root){
'use strict';
const hm=t=>{const m=/^(\d{1,2}):(\d{2})/.exec(t||'');return m?+m[1]*60+ +m[2]:null};
const str=n=>{n=((Math.round(n)%1440)+1440)%1440;return String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0')};

/* Sunrise and sunset for Colombo (NOAA method, within about a minute or two). */
function sun(date,lat=6.9271,lon=79.8612,tz=330){
  const [y,m,d]=date.split('-').map(Number),r=Math.PI/180,day=(Date.UTC(y,m-1,d)-Date.UTC(y,0,1))/864e5+1;
  const g=2*Math.PI/365*(day-1);
  const eq=229.18*(0.000075+0.001868*Math.cos(g)-0.032077*Math.sin(g)-0.014615*Math.cos(2*g)-0.040849*Math.sin(2*g));
  const dec=0.006918-0.399912*Math.cos(g)+0.070257*Math.sin(g)-0.006758*Math.cos(2*g)+0.000907*Math.sin(2*g)-0.002697*Math.cos(3*g)+0.00148*Math.sin(3*g);
  const ha=Math.acos(Math.cos(90.833*r)/(Math.cos(lat*r)*Math.cos(dec))-Math.tan(lat*r)*Math.tan(dec))/r;
  return{rise:720-4*(lon+ha)-eq+tz,set:720-4*(lon-ha)-eq+tz};
}
/* The day is cut into 8 equal parts; which part is which depends on the weekday (Sunday first). */
const PART={rahu:[8,2,7,5,6,4,3],yama:[5,4,3,2,1,7,6],guli:[7,6,5,4,3,2,1]};
function kalam(date){
  const s=sun(date),w=new Date(date+'T00:00:00Z').getUTCDay(),p=(s.set-s.rise)/8,o={rise:Math.round(s.rise),set:Math.round(s.set)};
  for(const k in PART){const n=PART[k][w];o[k]=[Math.round(s.rise+(n-1)*p),Math.round(s.rise+n*p)]}
  return o;
}
/* The priest's own times win over the worked-out ones. */
function badTimes(date,times){
  const T=times||{},k=date?kalam(date):null,one=(id,name)=>{const a=hm(T[id+'From']),b=hm(T[id+'To']);
    if(a!=null&&b!=null&&b>a)return{id,name,from:a,to:b,priest:true};return k?{id,name,from:k[id][0],to:k[id][1],priest:false}:null};
  return[one('rahu','Rahu kalam'),one('yama','Yamagandam')].filter(Boolean);
}
const clash=(m,bad)=>bad.find(b=>m>=b.from&&m<b.to)||null;

/* A first plan, worked backwards from the fixed time.
   The minutes for the ceremony come from the studio's own wedding running order in CCF Shoot (thali at 09:40 there). */
function makePlan(a){
  const F=hm(a.fixed);if(F==null)return{items:[],notes:[a.kind==='church'?'Add the church service time first.':'Add the auspicious time first.']};
  const L=[],notes=[],S=a.date?sun(a.date):{rise:370,set:1095};
  const n=(v,d)=>{const x=parseInt(v,10);return x>=0?x:d};
  const add=(side,start,dur,item,o)=>L.push({side,time:start,dur,item,...(o||{})});
  /* back(): place a list so that it ends at `end` */
  const back=(side,end,list)=>{for(let i=list.length-1;i>=0;i--){const [dur,item,o]=list[i];end-=dur;add(side,end,dur,item,o)}return end};
  if(a.kind==='saree'){
    add('hall',F,15,'The saree entry',{lock:true});
    back('hall',F,[[60,'Guests arrive and are welcomed',{prio:'flex',min:30}],[45,'Ritual bath and arati',{min:30}],[60,'Saree and jewellery',{min:45}]]);
    add('hall',F+15,60,'Family blessings',{min:30});add('hall',F+75,45,'Cake and celebration',{prio:'flex',min:20});add('hall',F+120,45,'Portraits with family',{prio:'flex',min:20});
    notes.push('Check the order with your priest or family elder.');
  }else if(a.kind==='church'){
    /* Christian wedding: everything is planned around the start of the church service. The minutes are usual ones for the couple to change; the church's own order always wins.
       reception:true = this part is at the reception place, not at the church. */
    const service=Math.max(30,n(a.serviceMin,60)),thali=a.thali==='yes'?5:0,talk=Math.max(5,service-30-thali),gap=n(a.churchArrive,15);
    add('hall',F-30,30,'Guests arrive at the church',{prio:'flex',min:15});
    add('hall',F,5,'Church service begins',{lock:true});
    let t=F+5;const next=(dur,item,o)=>{add('hall',t,dur,item,o);t+=dur};
    next(5,'The bride walks in',{min:5});next(talk,'Hymns, readings and message',{prio:'keep'});next(10,'Vows and rings',{prio:'keep'});if(thali)next(5,'Thali tying',{prio:'keep'});
    next(5,'Signing the register',{prio:'keep'});next(5,'Final blessing and walking out',{prio:'keep'});
    next(30,'Family photos at the church',{prio:'flex',min:15});
    if(a.shoot==='after'){if(a.date&&t+30>S.set)notes.push('Sunset is about '+str(S.set)+', so there may be little daylight left for the couple photos. A place with good lights will help.');next(30,'Couple photos',{prio:'flex',min:15,where:a.shootPlace||''})}
    if(a.reception!=='no'){next(n(a.toReception,30),'Everyone travels to the reception',{prio:'keep',travel:true});const o={reception:true};
      next(10,'The couple’s entrance',o);next(15,'Cake and toast',o);next(10,'First dance',o);next(60,'Dinner and time with guests',{...o,prio:'flex',min:30})}
    const go=n(a.brideTravel,30),mk=n(a.makeupMin,120);
    let end=back('bride',F-gap,[[30,'Getting into the dress',{min:20}],[n(a.bridePhotos,45),'Photos of the bride in her dress',{prio:'flex',min:20}],[15,'Family photos and a prayer at home',{prio:'flex',min:10}],[go,'Bride leaves home for the church',{prio:'keep',travel:true}]]);
    if(a.makeup==='out'){const t1=n(a.makeupTravel,20);end=back('bride',end,[[mk,'Bride’s makeup at the artist’s place',{prio:'keep'}],[t1,'Bride travels home from makeup',{prio:'keep',travel:true}]])}
    else end=back('bride',end,[[mk,'Bride’s makeup at home',{prio:'keep'}]]);
    const g=back('groom',F-30,[[60,'Groom gets ready',{min:40}],[20,'Photos of the groom and best man',{prio:'flex',min:10}],[n(a.groomTravel,30),'Groom leaves home for the church',{prio:'keep',travel:true}]]);
    if(Math.min(end,g)<180)notes.push('This starts very early. A shorter makeup time will help.');
    notes.push('Your church’s order always comes first. Change anything you like.');
  }else{
    add('hall',F-115,15,'Groom arrives and is welcomed',{aus:true,min:10});
    add('hall',F-100,30,'Ceremony begins',{min:20});
    add('hall',F-70,15,'Bride’s entry',{aus:true,min:10});
    add('hall',F-55,20,'Kanyadhanam',{min:15});
    add('hall',F-35,10,'Thali goes round for blessings',{min:10});
    add('hall',F-25,25,'Bride changes into the koorai saree',{min:20});
    add('hall',F,5,'Thali tying',{lock:true});
    add('hall',F+5,55,'Garlands, rituals and parents’ blessings',{min:45});
    add('hall',F+60,50,'Guests bless the couple',{min:30});
    add('hall',F+110,60,'Group and family photos',{prio:'flex',min:30});
    add('hall',F+170,30,'Lunch',{min:20});
    let end=F-130; /* the bride is in the hall before the groom arrives */
    const go=n(a.brideTravel,30),shootMax=120;
    if(a.shoot==='before'){
      const t2=n(a.shootToHall,go),latest=end-t2,start=Math.max(Math.ceil(S.rise/5)*5,latest-shootMax),dur=latest-start;
      if(dur>=45){
        back('bride',end,[[t2,'Bride travels to the hall',{prio:'keep',travel:true}]]);
        add('bride',start,dur,'Photo shoot before the ceremony',{prio:'flex',min:Math.min(45,dur),where:a.shootPlace||''});
        if(dur<shootMax)notes.push('Sunrise is about '+str(S.rise)+', so there are '+dur+' minutes for the photo shoot, not the full 2 hours.');
        const t1=n(a.homeToShoot,20);add('bride',start-t1,t1,'Bride leaves home for the photo shoot',{prio:'keep',travel:true,aus:true});end=start-t1;
      }else{a={...a,shoot:'after'};notes.push('There is not enough daylight for a photo shoot before this time, so we put it after lunch.')}
    }
    if(a.shoot!=='before'){add('bride',end-go,go,'Bride leaves home for the hall',{prio:'keep',travel:true,aus:true});end-=go}
    if(a.shoot==='after')add('hall',F+200,60,'Couple photo shoot',{prio:'flex',min:15,where:a.shootPlace||''});
    end=back('bride',end,[[10,'Lighting the kuthu vilakku'],[20,'Family photos at home',{prio:'flex',min:10}],[10,'Prayers in the prayer room'],[10,'Blessing from father and mother'],[10,'The veil and the bouquet']]);
    const mk=n(a.makeupMin,120);
    if(a.makeup==='out'){const t=n(a.makeupTravel,20);end=back('bride',end,[[mk,'Bride’s makeup at the artist’s place',{prio:'keep'}],[t,'Bride travels home from makeup',{prio:'keep',travel:true}]])}
    else end=back('bride',end,[[mk,'Bride’s makeup at home',{prio:'keep'}]]);
    let g=F-115;const gt=n(a.groomTravel,30);
    const home=[[60,'Groom gets ready',{min:40}],[10,'Lighting the kuthu vilakku']];if(a.paal==='yes')home.push([30,'Paal Arugu',{min:20}]);
    home.push([10,'Prayers and parents’ blessing'],[gt,'Groom leaves home for the hall',{prio:'keep',travel:true,aus:true}]);
    g=back('groom',g,home);
    if(Math.min(end,g)<180)notes.push('This starts very early. A shorter makeup time or a photo shoot after the ceremony will help.');
    if(Math.min(end,g)<0)notes.push('Some parts fall on the night before. Please check the times.');
    notes.push('Your priest’s order always comes first. Change anything you like.');
  }
  L.sort((x,y)=>x.time-y.time);
  return{items:L.map(x=>({...x,time:str(x.time)})),notes};
}

/* Running late. side = whose day is late, late = minutes. Free gaps go first, then flexible parts, then normal parts.
   Fixed times never move. Returns new rows, and how many minutes could not be saved. */
function runLate(items,side,fromId,late){
  const all=items.map((x,i)=>({x,i,at:hm(x.time)})).filter(r=>r.at!=null).sort((p,q)=>p.at-q.at||p.i-q.i);
  const seq=all.filter(r=>!r.x.done&&(side==='hall'||!r.x.side||r.x.side===side||r.x.side==='hall')&&(side!=='hall'||!r.x.side||r.x.side==='hall'));
  const s=Math.max(0,seq.findIndex(r=>r.x.id===fromId)),out={};
  let push=late,k=s,cur=null,short=0;
  if(seq[s]&&seq[s].x.lock)return{changes:out,short:late,fixed:seq[s].x};
  while(k<seq.length&&push>0){
    let e=k;while(e<seq.length&&!seq[e].x.lock)e++;
    const seg=seq.slice(k,e),fix=seq[e];
    const use=seg.map(r=>+r.x.dur||15),min=seg.map((r,i)=>r.x.prio==='keep'?use[i]:Math.min(use[i],+r.x.min||Math.ceil(use[i]*(r.x.prio==='flex'?.4:.7)/5)*5));
    const lay=()=>{let c=seg.length?seg[0].at+(cur==null?push:0):0;if(cur!=null&&seg.length)c=Math.max(seg[0].at,cur);
      return seg.map((r,i)=>{const st=i?Math.max(r.at,c):c;c=st+use[i];return st})};
    let st=lay(),end=()=>seg.length?st[seg.length-1]+use[seg.length-1]:0;
    if(fix){
      for(const want of['flex',''])for(let i=0;i<seg.length;i++){
        let over=end()-fix.at;if(over<=0)break;if((seg[i].x.prio||'')!==want)continue;
        const cut=Math.min(over,use[i]-min[i]);if(cut>0){use[i]-=cut;st=lay()}}
      short=Math.max(0,end()-fix.at);
    }
    seg.forEach((r,i)=>{if(st[i]!==r.at||use[i]!==(+r.x.dur||15))out[r.x.id]={time:str(st[i]),dur:use[i]}});
    if(short)return{changes:out,short,fixed:fix.x};
    if(!fix)break;
    cur=fix.at+(+fix.x.dur||5);push=0;k=e+1;
  }
  return{changes:out,short:0};
}
root.PlannerDay={hm,str,sun,kalam,badTimes,clash,makePlan,runLate};
if(typeof module!=='undefined')module.exports=root.PlannerDay;
})(typeof window!=='undefined'?window:globalThis);
