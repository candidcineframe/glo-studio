// Test copy of the short menu: node tests/menu-demo/build.js <new, empty out folder>. The made-up shop of tests/stock-demo, both companies, the short menu ticked for everybody. Nothing leaves the browser.
const fs=require('fs'),path=require('path'),{execFileSync:run}=require('child_process'),O=process.argv[2],R=path.join(__dirname,'../..');
run('node',[path.join(R,'tests/stock-demo/build.js'),O]);
const ed=(f,...L)=>{let s=fs.readFileSync(path.join(O,f),'utf8');for(const [a,b] of L){if(!s.includes(a))throw new Error('not found: '+a);s=s.replace(a,()=>b)}fs.writeFileSync(path.join(O,f),s)};
ed('index.html',['<title>Stock test copy</title>','<title>GLO Books short menu, test copy</title>'],[/<meta name="claude:search"[^>]*>/.exec(fs.readFileSync(path.join(O,'index.html'),'utf8'))[0],'<meta name="claude:search" content="A test copy of a photo studio management app with made-up data. It tries a shorter menu: a few names on top, or at the bottom of a phone, with the pages inside them, and a menu each person can have arranged.">']);
ed('demo.js',["WHO=[['own','Owner','jobs'],['acc','Accounts','stock'],['ctr','Counter','counter'],['ph','Frame maker','jobs']],KEY='stock-1'","WHO=[['own','Vasanth','dash'],['acc','Accounts','dash'],['ctr','Counter staff','counter'],['ph','Photographer','jobs'],['ccf:cam','CCF staff','']],KEY='menu-1'"],
 ["JSON.stringify(stockData(DEMOBASE()))","(()=>{const A=stockData(DEMOBASE());A['co/gd/cfg/settings'].menuFor=['own','acc','ctr','ph','cam'];return JSON.stringify(A)})()"],
 ["'gloMe','own|'+today())};","'gloMe','own|'+today());location.hash='dash'};"],
 ["localStorage.setItem('gloCo','gd');location.hash=tab","localStorage.setItem('gloCo',id.startsWith('ccf:')?'ccf':'gd');location.hash=tab"],
 ["Test copy, made-up shop. Try as:","Test copy, made-up names and amounts. Try as:"],[" btn('Count the frames',false,()=>window.STK.count('frame'));"," "]);
console.log('built '+O);
