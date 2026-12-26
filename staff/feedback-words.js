/* Customer feedback, GLO DIGITAL: the words of the thank-you message and the few rules around it.
   One file for both places that use it: the staff link (feedback.js, Vasanth's phone) and GLO Books (../feedback-page.js).
   Nothing here sends anything: a person opens WhatsApp or SMS with the words ready and sends them.
   r = {stars, name, tags, comment, phone, noWa, vch:{pct, cap, until, used}, ts} */
window.FBWORDS=(()=>{
const TAG={Service:'சேவை','Photo quality':'படத்தின் தரம்',Price:'விலை','Waiting time':'காத்திருப்பு நேரம்',Staff:'ஊழியர் நடத்தை','Place / cleanliness':'இடம், சுத்தம்'};
const MN=['January February March April May June July August September October November December'.split(' '),'ஜனவரி பிப்ரவரி மார்ச் ஏப்ரல் மே ஜூன் ஜூலை ஆகஸ்ட் செப்டம்பர் அக்டோபர் நவம்பர் டிசம்பர்'.split(' ')];
const today=()=>new Date(Date.now()+198e5).toISOString().slice(0,10),day=(k,ta)=>+k.slice(8)+' '+MN[ta?1:0][+k.slice(5,7)-1]+' '+k.slice(0,4);
const low=r=>r.stars<=3,told=r=>!!(r.comment||(r.tags||[]).length);
/* the discount is only mentioned while the customer can still use it */
const open=r=>{const v=r.vch;return!!v&&!v.used&&+v.pct>0&&/^\d{4}-\d\d-\d\d$/.test(v.until||'')&&v.until>=today()};
const tags=(r,ta)=>(r.tags||[]).map(t=>ta?TAG[t]||t:t).join(', ');
function msg(r,ta){const n=(r.name||'').trim(),v=r.vch||{},S=[];
 if(ta){S.push(`வணக்கம்${n?' '+n:''}, GLO DIGITAL இலிருந்து பேசுகிறோம்.`);
  if(low(r)){S.push(`எங்களிடம் வந்ததற்கும் மதிப்பீடு தந்ததற்கும் நன்றி. நீங்கள் ${r.stars} நட்சத்திரம் தந்தீர்கள். எங்களிடம் ஏதோ குறை இருந்திருக்கிறது, அதற்கு வருந்துகிறோம்.`);
   S.push(r.comment?'நீங்கள் எழுதியதைப் படித்தோம், அதைச் சரிசெய்ய விரும்புகிறோம். வேறு ஏதாவது சொல்ல வேண்டுமா?':told(r)?`நீங்கள் குறித்தது: ${tags(r,1)}. என்ன நடந்தது, நாங்கள் எப்படி மேம்படுத்தலாம்? இங்கேயே சுருக்கமாகப் பதில் எழுதினால் போதும்.`:'என்ன காரணம்? நாங்கள் எப்படி மேம்படுத்தலாம்? இங்கேயே சுருக்கமாகப் பதில் எழுதினால் போதும்.')}
  else S.push(`எங்களிடம் வந்ததற்கும் ${r.stars} நட்சத்திரம் தந்ததற்கும் மிக்க நன்றி. எங்கள் குழுவுக்கு மிகுந்த மகிழ்ச்சி.`);
  if(open(r))S.push(`நன்றியாக, உங்கள் அடுத்த புகைப்படம், பிரிண்ட் அல்லது ஃப்ரேமுக்கு ${v.pct}% தள்ளுபடி${v.cap?` (அதிகபட்சம் ரூ. ${v.cap})`:''}, ${day(v.until,1)} வரை. கவுண்டரில் உங்கள் போன் எண்ணைச் சொன்னால் போதும்.`)}
 else{S.push(`Hello${n?' '+n:''}, this is GLO DIGITAL.`);
  if(low(r)){S.push(`Thank you for coming to us and for giving us your rating. You gave ${r.stars} ${r.stars===1?'star':'stars'}, so something could have been better, and we are sorry about that.`);
   S.push(r.comment?'We have read what you wrote and want to put it right. Is there anything else we should know?':told(r)?`You marked: ${tags(r)}. What happened, and how can we improve? A short reply here is enough.`:'What was the reason, and how can we improve? A short reply here is enough.')}
  else S.push(`Thank you very much for coming to us and for giving us ${r.stars} stars. It means a lot to our team.`);
  if(open(r))S.push(`As a thank you, you have ${v.pct}% off your next photos, prints or frames${v.cap?` (up to Rs ${v.cap})`:''} until ${day(v.until)}. Just tell us your phone number at the counter.`)}
 return S.join(' ')}
/* over GLO DIGITAL's own number the first message must be wording that Meta has approved, so nobody can change it. The same texts and the same choice stand
   in supabase/functions/whatsapp/feedback.mjs (tests/whatsapp-feedback.mjs compares them) */
const READY={sorry:["Hello, this is GLO DIGITAL. Thank you for coming to us and for your rating of order {{1}}.\n\nSomething could have been better, and we are sorry about that. What was the reason, and how can we improve?\n\nA short reply here is enough.",
  "வணக்கம், GLO DIGITAL இலிருந்து பேசுகிறோம். எங்களிடம் வந்ததற்கும், ஆர்டர் {{1}}-க்கு மதிப்பீடு தந்ததற்கும் நன்றி.\n\nஎங்களிடம் ஏதோ குறை இருந்திருக்கிறது, அதற்கு வருந்துகிறோம். என்ன காரணம்? நாங்கள் எப்படி மேம்படுத்தலாம்?\n\nஇங்கேயே சுருக்கமாகப் பதில் எழுதினால் போதும்."],
 read:["Hello, this is GLO DIGITAL. Thank you for coming to us and for your rating of order {{1}}.\n\nWe have read what you told us. We are sorry about it and want to put it right. Is there anything else we should know?\n\nA short reply here is enough.",
  "வணக்கம், GLO DIGITAL இலிருந்து பேசுகிறோம். எங்களிடம் வந்ததற்கும், ஆர்டர் {{1}}-க்கு மதிப்பீடு தந்ததற்கும் நன்றி.\n\nநீங்கள் சொன்னதைப் படித்தோம். அதற்கு வருந்துகிறோம், சரிசெய்ய விரும்புகிறோம். வேறு ஏதாவது சொல்ல வேண்டுமா?\n\nஇங்கேயே சுருக்கமாகப் பதில் எழுதினால் போதும்."],
 thanks:["Hello, this is GLO DIGITAL. Thank you very much for coming to us and for your kind rating of order {{1}}. It means a lot to our team.",
  "வணக்கம், GLO DIGITAL இலிருந்து பேசுகிறோம். எங்களிடம் வந்ததற்கும், ஆர்டர் {{1}}-க்கு நல்ல மதிப்பீடு தந்ததற்கும் மிக்க நன்றி. எங்கள் குழுவுக்கு மிகுந்த மகிழ்ச்சி."],
 gift:["Hello, this is GLO DIGITAL. Thank you very much for coming to us and for your kind rating of order {{1}}. It means a lot to our team.\n\nAs a thank you, you have {{2}}% off your next photos, prints or frames (up to Rs. {{3}}) until {{4}}. Just tell us your phone number at the counter.",
  "வணக்கம், GLO DIGITAL இலிருந்து பேசுகிறோம். எங்களிடம் வந்ததற்கும், ஆர்டர் {{1}}-க்கு நல்ல மதிப்பீடு தந்ததற்கும் மிக்க நன்றி. எங்கள் குழுவுக்கு மிகுந்த மகிழ்ச்சி.\n\nநன்றியாக, உங்கள் அடுத்த புகைப்படம், பிரிண்ட் அல்லது ஃப்ரேமுக்கு {{2}}% தள்ளுபடி (அதிகபட்சம் ரூ. {{3}}), {{4}} வரை. கவுண்டரில் உங்கள் போன் எண்ணைச் சொன்னால் போதும்."]};
const short=k=>+k.slice(8)+' '+MN[0][+k.slice(5,7)-1].slice(0,3)+' '+k.slice(0,4);
function first(r,ta){const v=r.vch||{},k=low(r)?(told(r)?'read':'sorry'):open(r)&&+v.cap>0?'gift':'thanks',X=[r.no,v.pct,v.cap,k==='gift'?short(v.until):''];return READY[k][ta?1:0].replace(/\{\{(\d)\}\}/g,(_,i)=>X[i-1])}
/* a kind end after the customer has answered; only put into the box, Vasanth can change it */
const after=(r,ta)=>{const v=r.vch||{};return ta?'சொன்னதற்கு மிக்க நன்றி. இதைச் சரிசெய்வோம்.'+(open(r)?` நன்றியாக, உங்கள் அடுத்த புகைப்படம், பிரிண்ட் அல்லது ஃப்ரேமுக்கு ${v.pct}% தள்ளுபடி${v.cap?` (அதிகபட்சம் ரூ. ${v.cap})`:''}, ${day(v.until,1)} வரை. கவுண்டரில் உங்கள் போன் எண்ணைச் சொன்னால் போதும்.`:'')
 :'Thank you very much for telling us. We will put this right.'+(open(r)?` As a thank you, you have ${v.pct}% off your next photos, prints or frames${v.cap?` (up to Rs. ${v.cap})`:''} until ${day(v.until)}. Just tell us your phone number at the counter.`:'')};
/* 077 123 4567, 77 123 4567 and +94 77 123 4567 are the same phone */
const num=p=>{let d=String(p||'').replace(/\D/g,'');if(d.startsWith('00'))d=d.slice(2);if(d.length===10&&d[0]==='0')d='94'+d.slice(1);else if(d.length===9)d='94'+d;return d.length>=9?d:''};
const link=(r,t)=>{const n=num(r.phone);return!n?'':r.noWa?`sms:+${n}?&body=${encodeURIComponent(t)}`:`https://wa.me/${n}?text=${encodeURIComponent(t)}`};
/* still to do: 3 stars or less for 30 days, a thank-you for 4 and 5 stars for 3 days; after that it is only in the list */
const waits=r=>!r.care&&r.stars>0&&Date.now()-Date.parse(r.ts)<(low(r)?30:3)*864e5;
return{TAG,msg,first,after,low,told,open,tags,num,link,waits,day}})();
