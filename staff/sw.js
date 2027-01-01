/* Keeps the staff link on the phone, so it opens without signal. Studio data is not kept here: api.js keeps that.
   New version: change V. */
const V='staff-21',SHELL=['./','staff.css?v=21','icons.js?v=21','api.js?v=21','../scan-tools.js?v=21','../swipe-reply.js?v=21','scan.js?v=21','more.js?v=21','home.js?v=21','alerts.js?v=21','calls.js?v=21','claude.js?v=21','dates.js?v=21','orders.js?v=21','feedback-words.js?v=21','feedback.js?v=21','app.js?v=21','fonts/jakarta.woff2','fonts/playfair-600.woff2','shoot.html','shoot-join.js?v=2','shoot-frame.js?v=2','../config.js?v=20261211a','../assets/glo-mark.svg','../assets/glo-mark-white.svg','../assets/ccf-logo.png','../assets/ccf-logo-white.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('staff-')&&x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET')return;const own=u.origin===location.origin&&/\/(staff|shoot|assets)\/|\/(config|scan-tools|swipe-reply)\.js/.test(u.pathname),font=/fonts\.(googleapis|gstatic)\.com$/.test(u.hostname);if(!own&&!font)return;
 e.respondWith((async()=>{const c=await caches.open(V),nav=e.request.mode==='navigate'&&!/shoot\.html$/.test(u.pathname),key=nav?'./':e.request,old=await c.match(key,nav?{ignoreSearch:true}:undefined);
  const net=fetch(e.request).then(r=>{if(r.ok||r.type==='opaque')c.put(key,r.clone());return r});
  /* what is on the phone opens at once and is renewed behind it (the Shoot page is large); the first time it comes from the internet */
  if(old&&!nav){e.waitUntil(net.catch(()=>{}));return old}
  if(old)return Promise.race([net,new Promise((_,no)=>setTimeout(no,3500))]).catch(()=>old);
  return net})())});
/* an alert from the server (supabase/functions/staff-alert). iPhone wants every alert to be shown; elsewhere nothing is shown while the app is open in front */
self.addEventListener('push',e=>e.waitUntil((async()=>{let d={};try{d=e.data.json()}catch(x){}
 const all=await clients.matchAll({type:'window',includeUncontrolled:true}),seen=all.some(c=>c.visibilityState==='visible'&&c.focused),call=d.go&&d.go.k==='call';if(call)for(const c of all)c.postMessage({ring:1});if(seen&&!/iPhone|iPad|Macintosh/.test(navigator.userAgent))return;
 const ccf=d.go&&d.go.co==='ccf';await self.registration.showNotification(d.t||'Staff link',{body:d.b||'',tag:d.tag||'staff',renotify:true,...(call?{requireInteraction:true,vibrate:[500,250,500,250,500,250,500]}:{}),icon:'../assets/app/'+(ccf?'ccf':'glo')+'-staff/icon-192.png',data:d.go||null})})()));
self.addEventListener('notificationclick',e=>{e.notification.close();const go=e.notification.data;e.waitUntil((async()=>{const w=(await clients.matchAll({type:'window',includeUncontrolled:true})).find(c=>new URL(c.url).pathname.startsWith(new URL('./',self.location).pathname));
 if(w){if(go)w.postMessage({go});return w.focus()}return clients.openWindow('./'+(go&&go.co==='ccf'?'?ccf':'?gd')+(go?'#go='+encodeURIComponent(JSON.stringify(go)):''))})())});
