/* Made-up staff messages, for tests/ui/chat.js and for the test copy of the staff chat. No real person, order or message. */
(function(root){
/* a soft two-note sound, so that the voice notes can be played */
function tone(sec){const r=8000,n=r*sec,b=new Uint8Array(44+n),v=new DataView(b.buffer),t=(o,s)=>[...s].forEach((c,i)=>b[o+i]=c.charCodeAt(0));t(0,'RIFF');v.setUint32(4,36+n,true);t(8,'WAVEfmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,r,true);v.setUint32(28,r,true);v.setUint16(32,1,true);v.setUint16(34,8,true);t(36,'data');v.setUint32(40,n,true);
  for(let i=0;i<n;i++)b[44+i]=128+22*Math.sin(i/r*6.283*(i%r<r/2?330:392))*Math.min(1,(r/2-i%(r/2))/900);let s='';for(const x of b)s+=String.fromCharCode(x);return'data:audio/wav;base64,'+btoa(s)}
const pic=(a,b,t)=>'data:image/svg+xml;utf8,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="600" height="440"><rect width="600" height="440" fill="${a}"/><rect x="120" y="60" width="360" height="300" fill="#1d1a16"/><rect x="146" y="86" width="308" height="248" fill="#f5f1e8"/><rect x="176" y="112" width="248" height="196" fill="${b}"/><circle cx="300" cy="190" r="34" fill="#f1d9c0"/><path d="M228 308a72 72 0 0 1 144 0z" fill="#54403a"/><text x="300" y="408" font-family="sans-serif" font-size="24" text-anchor="middle" fill="#3a332b">${t}</text></svg>`);
root.chatData=function(D,now=Date.now()){const c='co/ccf/',iso=m=>new Date(now-m*6e4).toISOString(),dm=(a,b)=>'dm~'+[a,b].sort().join('~');let n=0;
  for(const k of Object.keys(D))if(k.startsWith(c+'chat/')||k.startsWith(c+'reads/'))delete D[k];
  const m=(ch,from,ago,text,x={})=>{const id=ch+'~d'+(++n);D[c+'chat/'+id]={ch,from,text,ts:iso(ago),...x}};
  const D1=1440,gd='all~gd',ccf='all~ccf',job='job~j742';
  m(gd,'vasanth',D1*2+300,'Tomorrow is a holiday. The studio is open, please check the roster.');m(gd,'ctr',D1*2+280,'Okay, I checked. I am on duty.');
  m(gd,'vasanth',95,'Good morning. Please finish the two passport orders first.',{imp:true});m(gd,'ctr',91,'Yes, both will be ready before 11.');m(gd,'ph',60,'Glass or no glass for the 12 × 18 frame?');m(gd,'ctr',57,'With glass. The customer comes at 5.');m(gd,'ph',30,'This is the frame, please check the border',{img:pic('#d8cdb9','#8fa3ad','12 × 18, black border')});m(gd,'ctr',26,'Looks good 👍');m(gd,'ph',9,'Frame is ready to collect');m(gd,'ph',8,'I kept it on the left shelf');
  m(dm('ctr','vasanth'),'ctr',200,'The new paper came. 5 packets.');m(dm('ctr','vasanth'),'vasanth',190,'Good. Please add it to stock.');m(dm('ctr','vasanth'),'ctr',188,'Done');m(dm('ctr','vasanth'),'vasanth',18,'',{aud:tone(6),secs:6});
  m(dm('ctr','ph'),'ph',75,'Can you send me the photo of the old frame?');m(dm('ctr','ph'),'ctr',70,'Okay, sending the photo now');
  m(dm('ctr','acc'),'acc',D1+120,'Leave on Friday is okay');
  m(dm('ph','vasanth'),'vasanth',D1+200,'📞 Missed call: I called you at 14:10 and you did not answer. Please reply here with the reason.',{mc:true,imp:true});
  m(dm('acc','vasanth'),'acc',130,'The electricity bill is paid.');m(dm('acc','vasanth'),'vasanth',120,'Thank you');
  m('all','vasanth',D1*3,'Happy new month to everyone.');
  m(ccf,'des',140,'Album pages are done');m(ccf,'cam',44,'Batteries and cards are ready for the weekend');m(job,'cam',D1+60,'Hall load in is at 7:30 in the morning');m(job,'des',50,'Selection list is in the folder https://drive.example/made-up');
  m(dm('cam','vasanth'),'vasanth',D1+30,'Call me after the shoot');m(dm('cam','vasanth'),'cam',D1+20,'Sure');
  const r=(id,ch,st)=>D[c+'reads/'+id]={ch,...(st?{st:{k:st,ts:iso(Math.min(20,(now/6e4+330)%1440))}}:{})},t=iso;
  r('vasanth',{[gd]:t(12),[dm('ctr','vasanth')]:t(17),[dm('acc','vasanth')]:t(100),[ccf]:t(100),[dm('cam','vasanth')]:t(D1),all:t(10),[job]:t(D1)});
  r('ctr',{[gd]:t(20),[dm('ctr','vasanth')]:t(100),[dm('ctr','ph')]:t(60),[dm('ctr','acc')]:t(60),all:t(10)});
  r('ph',{[gd]:t(5),[dm('ctr','ph')]:t(30),[dm('ph','vasanth')]:t(D1),all:t(10)},'cust');
  r('acc',{[gd]:t(50),[dm('acc','vasanth')]:t(90),[dm('ctr','acc')]:t(60),all:t(10)},'lunch');
  r('cam',{[ccf]:t(30),[job]:t(30),[dm('cam','vasanth')]:t(10)});r('des',{[ccf]:t(20),[job]:t(20)});return D}
})(typeof module==='object'&&module.exports?module.exports:window);
