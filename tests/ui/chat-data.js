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
  /* what comes from the staff link: a file, profile pictures, stories, suggestions, in the form of setup-staff-link.sql */
  const b64=t=>'data:application/octet-stream;base64,'+btoa(t),file=(co,ch,from,ago,name,body)=>{const doc='lf'+(++n);D['co/'+co+'/linkfile/'+doc]={data:b64(body),by:from,ts:iso(ago)};m(ch,from,ago,'📎 '+name,{file:{name,size:body.length,doc},src:'staff'})};
  const pdf='%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 300 200]/Contents 4 0 R/Resources<</Font<</F1<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>>>>>>>endobj\n4 0 obj<</Length 52>>stream\nBT /F1 18 Tf 40 100 Td (Made-up shoot plan) Tj ET   \nendstream endobj\ntrailer<</Root 1 0 R>>\n%%EOF';
  file('gd',gd,'ph',62,'Frame sizes.txt','Made-up list\n12 x 18, black border\n8 x 12, no border');file('ccf',ccf,'des',142,'Shoot plan.pdf',pdf);
  const face=(bg,sk,hr)=>'data:image/svg+xml;utf8,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="${bg}"/><path d="M15 100a35 33 0 0 1 70 0z" fill="#5d6f7c"/><circle cx="50" cy="45" r="20" fill="${sk}"/><path d="M28 45a22 24 0 0 1 44 0q-22-14-44 0z" fill="${hr}"/></svg>`);
  D['co/gd/avatar/ph']={img:face('#cfdcd3','#b98a68','#2a211c'),v:'1',ts:iso(D1)};D['co/ccf/avatar/cam']={img:face('#e4d8c9','#a87955','#1f1a17'),v:'1',ts:iso(D1)};
  const story=(co,id,by,ago,text,img,seen=[])=>{D['co/'+co+'/story/'+id]={by,text,img:!!img,ts:iso(ago),seen};if(img)D['co/'+co+'/linkfile/'+id]={data:img,by,ts:iso(ago)}};
  story('gd','st-a1','ph',190,'New backdrop is up!',pic('#cfdcd3','#8fa3ad','Backdrop'));story('gd','st-a2','ph',80,'Come and see it');story('gd','st-a3','acc',95,'Happy Christmas to the whole team','',['ctr']);story('gd','st-old','ph',D1+30,'An old one');story('ccf','st-c1','cam',150,'Sunset at Galle',pic('#e4d8c9','#d9a06c','Galle'));
  const v=(id,ago,x)=>D[c+'voice/'+id]={anon:false,st:'open',ts:iso(ago),...x};v('v1',300,{kind:'idea',text:'One bag only for batteries. Then nobody has to look for them at the hall.',by:'cam'});v('v2',900,{kind:'problem',text:'The second light stand is broken.',by:null,anon:true});v('v3',D1,{kind:'mood',mood:4,note:'',talk:false,wk:'',by:'des'});
  const r=(id,ch,st)=>D[c+'reads/'+id]={ch,...(st?{st:{k:st,ts:iso(Math.min(20,(now/6e4+330)%1440))}}:{})},t=iso;
  r('vasanth',{[gd]:t(12),[dm('ctr','vasanth')]:t(17),[dm('acc','vasanth')]:t(100),[ccf]:t(100),[dm('cam','vasanth')]:t(D1),all:t(10),[job]:t(D1)});
  r('ctr',{[gd]:t(20),[dm('ctr','vasanth')]:t(100),[dm('ctr','ph')]:t(60),[dm('ctr','acc')]:t(60),all:t(10)});
  r('ph',{[gd]:t(5),[dm('ctr','ph')]:t(30),[dm('ph','vasanth')]:t(D1),all:t(10)},'cust');
  r('acc',{[gd]:t(50),[dm('acc','vasanth')]:t(90),[dm('ctr','acc')]:t(60),all:t(10)},'lunch');
  r('cam',{[ccf]:t(30),[job]:t(30),[dm('cam','vasanth')]:t(10)});r('des',{[ccf]:t(20),[job]:t(20)});return D}
})(typeof module==='object'&&module.exports?module.exports:window);
