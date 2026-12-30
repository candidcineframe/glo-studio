// Claude talking with the customer: what leaves the iPad and what is let through from the answer. node tests/ipad-talk.mjs
import {createRequire} from 'module';const K=createRequire(import.meta.url)('../ipad/talk-core.js');let n=0,bad=0;const ok=(c,t)=>{n++;if(!c)bad++;console.log((c?'ok   ':'FAIL ')+t)};
const c=x=>K.clean(x);
ok(c('my number is 077 123 4567 please').phone==='0771234567'&&!/\d/.test(c('my number is 077 123 4567 please').text),'a phone number stays here and goes to the number pad');
ok(c('+94 77 123 4567').phone==='0771234567','with +94');ok(!/\d{3}/.test(c('NIC 199012345678').text)&&!/\d{3}/.test(c('id 901234567V ok').text),'NIC numbers are taken out');
ok(c('My name is Kumar Selvam and I need a visa photo').text==='(name) and I need a visa photo','a name is taken out: '+c('My name is Kumar Selvam and I need a visa photo').text);ok(c('My name is Kumar I need a passport').text.includes('I need a passport'),'the rest stays');
ok(c('two photos 35 x 45, 8 x 12 frame').text==='two photos 35 x 45, 8 x 12 frame','sizes stay');ok(c('what is the name of the form').text==='what is the name of the form','the word name alone changes nothing');
ok(K.parse('sorry')===null&&K.parse('{"say":""}')===null,'no answer is no answer');const p=K.parse('```json\n{"lang":"xx","do":[{"a":"add","id":"p1","q":9999},{"a":"delete"},{"a":"pay","v":"free"},{"a":"show","page":"admin"},{"a":"set","line":1,"q":0}],"say":"Hi"}\n```');
ok(p.lang===''&&p.do.length===2&&p.do[0].q===200&&p.do[1].q===0&&p.confirm===false,'only known actions, with limits');
const m={items:[{id:'a',name:'A',price:1000},{id:'n',name:'NIC',price:1500,plus:{name:'Envelope',price:100}}]},s={lines:[{k:'a',q:3,name:'Visa UK',p:1000},{k:'n',q:1,name:'NIC',p:1500}],total:4600,sent:'7'};
ok(K.money('It is Rs 1,000 each, Rs 3,000 for three, Rs. 4600 in all.',m,s,'en').bad===0,'prices of the list pass');ok(K.money('Only Rs 950 for you',m,s,'en').say==='Only the price on the screen for you','an invented price is not said');ok(K.money('அது 950 ரூபாய்',m,s,'ta').bad===1&&K.money('අලුත් ගාස්තුව රුපියල් 200',m,s,'si').bad===0,'also in Tamil and Sinhala; government fees pass');
ok(K.fill('You have {order}, {total}. Number {number}.',s,'en')==='You have 3 × Visa UK and 1 × NIC, Rs 4,600. Number 7.','the sums come from the iPad');ok(K.fill('மொத்தம் {total}',s,'ta')==='மொத்தம் 4,600 ரூபாய்','in Tamil');ok(K.fill('Total Rs {total} {foo}',s,'en')==='Total Rs 4,600','no double Rs, no left over signs');
ok(K.sign(s)!==K.sign({...s,lines:[{...s.lines[0],q:2},s.lines[1]]}),'a changed order is another order');ok(!/077/.test(K.state({page:'home',lang:'en',phone:'typed',lines:[],total:0})),'the state has no number');
ok(K.aloud('A 5×7 print is Rs 300, 2 × 8x12 frames',"en")==='A 5 by 7 print is 300 rupees, 2 8 by 12 frames','aloud: 5 by 7, rupees: '+K.aloud('A 5×7 print is Rs 300, 2 × 8x12 frames',"en"));
ok(K.aloud('5×7 பிரிண்ட் Rs 300','ta')==='5 பை 7 பிரிண்ட் 300 ரூபாய்'&&K.aloud('Call 1962 or 011 250 2182','en')==='Call 1 9 6 2 or 0 1 1 2 5 0 2 1 8 2','in Tamil, and telephone numbers one by one');
ok(K.parse({say:'x',gap:'Do you print on mugs, call 0771234567'}).gap==='Do you print on mugs, call (number typed)','what it did not know comes back, without numbers');
/* the owner's answers of 29 Dec 2026 */
const M={items:[],countries:[],frames:[],borders:[],rules:[],forms:{passport:'x',nic:'x'}},en=K.prompt(M,{langs:['en']}),ta=K.prompt(M,{langs:['en','ta']});
ok(/வாங்கோ|எதுக்கு எடுக்கிறீங்க/.test(ta)&&!/எதுக்கு எடுக்கிறீங்க/.test(en),'the Tamil way of talking only where Tamil is on');ok([en,ta].every(x=>x.includes(K.ANSWERS)),'the shop answers are in both');
ok(!/\brent\b|staff pay|salar/i.test(K.ANSWERS)&&!/no spoken price|cash or card/i.test(K.ANSWERS),'no rent or staff pay, and nothing that is only for the counter');
console.log(n+' checks, '+bad+' bad');process.exit(bad?1:0);
