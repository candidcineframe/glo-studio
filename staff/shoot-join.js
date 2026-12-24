/* Turns the page of CCF Shoot (../shoot/index.html) into the one shown inside the staff link. The Shoot app itself is not changed:
   only its own sign-in, its direct line to the database and its separate chat are left out, and shoot-frame.js takes their place. */
window.SHOOTJOIN=(html,base)=>{
 const cut=[/<script src="\.\.\/config\.js[^>]*><\/script>/,/<script src="https:\/\/cdn\.jsdelivr\.net\/npm\/@supabase[^>]*><\/script>/,/<script src="sb-shim\.js[^>]*><\/script>/,/<script src="chat\.js[^>]*><\/script>/,/<link rel="manifest"[^>]*>/];
 for(const r of cut){if(!r.test(html))throw new Error('CCF Shoot has changed: '+r+' not found. Check staff/shoot-join.js.');html=html.replace(r,'')}
 return html.replace('<head>',()=>'<head>\n<base href="'+base.shoot+'">\n<script src="'+base.staff+'shoot-frame.js?v=1"><\/script>')};
