// The rules of the office mail and files (supabase/functions/office-google/core.js) against a made-up Google. No internet, no real account.  node tests/office-link.mjs
import fs from 'fs';
globalThis.window = globalThis;
await import(new URL('./ui/fake-google.js', import.meta.url));
const F = globalThis.FAKEG, DB = F.db, HERE = 'https://app.example', FO = 'application/vnd.google-apps.folder'; F.slow = 0;
const S = await F.core(new URL('../supabase/functions/office-google/core.js', import.meta.url).href, HERE);
let n = 0, bad = 0; const ok = (c, t) => { n++; if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + t); };
const own = { co: 'gd', sid: 'own', name: 'Owner', owner: true, ok: true }, pra = { co: 'gd', sid: 'ph', name: 'Prakash', ok: true }, anu = { co: 'gd', sid: 'acc', name: 'Anusha', ok: true }, nob = { co: 'gd', sid: 'ctr', name: 'Nila', ok: true };
const run = (w, op, a, origin = HERE) => S.run(w, op, a, { origin }), no = async (w, op, a, origin) => { try { await run(w, op, a, origin); return 'done'; } catch (e) { return e.code || String(e); } };
const P = 'prakash@example.com', A = 'anusha@example.com';

// who
ok(await no(null, 'me') === 'signin' && await no({ ...pra, ok: false }, 'mail.list') === 'signin', 'no PIN: nothing');
let m = await run(own, 'me'); ok(!m.linked && !m.ended && m.owner && m.mail === F.mail, 'owner, before connecting'); ok(await no(own, 'mail.list') === 'unlinked', 'nothing works before connecting');
// connecting
for (const x of ['start', 'end', 'people', 'setPerson', 'log']) ok(await no(pra, 'link.' + x, {}) === 'rights', `staff can not use link.${x}`);
const start = async () => new URL((await run(own, 'link.start')).url), st = u => u.searchParams.get('state'), fin = async o => { try { await S.finish(o); return 'done'; } catch (e) { return e.code; } };
let u = await start(); ok(u.host === 'accounts.google.com' && u.searchParams.get('access_type') === 'offline' && u.searchParams.get('code_challenge_method') === 'S256' && !/made-up-key|secret/.test(u.href), 'Google\'s page is asked for, no secret in the address');
ok(await fin({ code: 'x', state: 'guess' }) === 'late', 'a guessed return is refused'); ok(await fin({ error: 'access_denied', state: st(u) }) === 'closed' && await fin({ code: 'x', state: st(u) }) === 'late', 'a return works once only');
u = await start(); DB.states[0].till = 0; ok(await fin({ code: 'x', state: st(u) }) === 'late', 'too late is refused');
F.account = 'private@example.com'; u = await start(); ok(await fin({ code: 'x', state: st(u) }) === 'other' && !DB.row, 'another mailbox is not kept'); F.account = null;
F.scope = 'https://www.googleapis.com/auth/drive'; u = await start(); ok(await fin({ code: 'x', state: st(u) }) === 'scope' && !DB.row, 'half the permission is not kept'); F.scope = null;
u = await start(); ok(await fin({ code: 'x', state: st(u) }) === 'done' && DB.row.key === 'locked:made-up-key', 'connected, the key is locked before it is kept'); ok(!JSON.stringify(await run(own, 'me')).includes('key') && (await run(own, 'me')).linked, 'the key never goes out');
// closed by default
F.two(P, A); for (const [op, a] of [['mail.list', {}], ['drive.list', {}], ['jobs.folder', { job: '1', kind: 'choose' }], ['mail.send', { to: [{ mail: 'a@b.lk' }], text: 'x' }]]) ok(await no(pra, op, a) === 'rights', `no row: ${op} is closed`);
for (const x of ['constructor', 'mail', 'mail.constructor', 'mail.__proto__', '__proto__.x', 'drive.nothing']) ok(await no(own, x) === 'bad', 'unknown request ' + x);
// rights
const set = p => run(own, 'link.setPerson', { co: 'gd', folders: [], ...p }); await set({ sid: 'ph', mail: ' Prakash@Example.com ', send: true }); await set({ sid: 'acc', mail: A });
ok(await no(own, 'link.setPerson', { co: 'gd', sid: 'ctr', mail: F.mail }) === 'ownmail', 'the owner\'s own address can not be given away'); ok(await no(own, 'link.setPerson', { co: 'gd', sid: 'ctr', mail: P }) === 'taken', 'one address, one person');
// mail: each their own
const list = async (w, a) => (await run(w, 'mail.list', a)).list.map(t => t.subject).sort().join('|');
ok((await run(own, 'mail.list')).list.length === 5, 'the owner sees all');
ok(await list(pra) === 'Album 741 is ready|Hall opens at 7|Private question for the owner', 'Prakash: only mail to Prakash: ' + await list(pra)); ok(await list(anu) === 'Hall opens at 7|Statement for November', 'Anusha: only mail to Anusha');
ok(await no(nob, 'mail.list') === 'rights', 'a person without an address: no mail'); ok(await list(pra, { box: 'SENT' }) === 'Album 741' && await list(anu, { box: 'SENT' }) === '', 'Sent: only their own');
ok(!/Pretending/.test(await list(pra, { box: '' })), 'a mail from outside that pretends to come from Prakash is not Prakash\'s');
const byS = s => F.msgs.find(x => x.payload.headers.find(h => h.name === 'Subject').value === s), tw = byS('Private question for the owner'), T = await run(pra, 'mail.thread', { id: tw.threadId }); ok(T.length === 1 && T[0].id !== tw.id, 'a talk shared with the owner: only the part that was sent to Prakash');
ok((await run(pra, 'mail.list')).list.every(t => t.n === 1 && !/Only for you/.test(t.snippet)), 'also not in the short text of the list');
const ban = byS('Statement for November'); for (const op of ['thread', 'mark', 'bin']) ok(await no(pra, 'mail.' + op, { id: ban.threadId, yes: true, unread: true }) === 'gone', `Anusha's mail by its number: ${op} refused`); ok(await no(pra, 'mail.file', { id: ban.id, at: 'a1' }) === 'gone', 'attached file refused');
for (const text of ['} {to:anusha@example.com', 'Statement) OR (to:anusha', '" OR "', 'statement']) ok(!/Statement/.test(await list(pra, { text })), 'a search can not get around it: ' + text); ok(await list(pra, { text: 'album' }) === 'Album 741|Album 741 is ready', 'a search in their own mail works');
ok(await no(pra, 'mail.thread', { id: '../profile' }) === 'bad' && await no(pra, 'mail.list', { box: 'SPAM' }) === 'bad', 'odd numbers and boxes are refused');
// one mailbox: nobody bins a mail another person also got
ok(await no(pra, 'mail.bin', { id: byS('Hall opens at 7').threadId, yes: true }) === 'shared', 'a mail for two is not binned by one'); await run(pra, 'mail.bin', { id: byS('Album 741 is ready').threadId, yes: true }); ok(byS('Album 741 is ready').labelIds.includes('TRASH') && await list(pra, { box: 'TRASH' }) === 'Album 741 is ready', 'their own can be'); await run(pra, 'mail.bin', { id: byS('Album 741 is ready').threadId, yes: false });
await run(pra, 'mail.mark', { id: tw.threadId, unread: false }); ok(tw.labelIds.includes('UNREAD'), 'marking read touches only their own part');
// sending
ok(await no(anu, 'mail.send', { to: [{ mail: 'a@b.lk' }], text: 'x' }) === 'rights', 'reading only: sending refused');
await run(pra, 'mail.send', { to: [{ name: 'Couple', mail: 'couple@example.com' }], cc: [], subject: 'வாங்க', text: 'Yes', from: A, files: [{ name: 'பில்.pdf', type: 'application/pdf', data: 'AAEC' }] }); let s = F.sent.at(-1); ok(/Prakash.*<prakash@example\.com>/.test(s.from) && s.subject === 'வாங்க' && s.files[0].name === 'பில்.pdf' && s.files[0].data.length === 3, 'sent in their own name, whatever the page says; Tamil and file whole');
ok(await no(pra, 'mail.send', { to: [{ mail: 'a@b.lk' }], subject: 'x', text: 'x', answer: ban.id }) === 'gone', 'answering another person\'s mail refused'); await run(pra, 'mail.send', { to: [{ mail: 'a@b.lk' }], subject: 'a\r\nBcc: spy@example.com', text: 'x' }); ok(!/spy/.test(F.sent.at(-1).to + F.sent.at(-1).cc) && /Bcc: spy/.test(F.sent.at(-1).subject), 'no hidden line can be slipped into the head');
F.aliases = []; const k0 = F.sent.length; ok(await no(pra, 'mail.send', { to: [{ mail: 'a@b.lk' }], text: 'x' }) === 'sendas' && F.sent.length === k0, 'name not set up in Gmail: said, not sent as the owner'); F.aliases = [P];
ok(await no(pra, 'mail.send', { to: [{ mail: 'a@b.lk' }], text: 'x', files: [{ name: 'a', data: 'A'.repeat(26e6) }] }) === 'big' && await no(pra, 'mail.send', { to: [{ mail: 'nope' }], text: 'x' }) === 'address', 'too big, wrong address');
// files
const root = F.add('Work', FO), sub = F.add('December', FO, { parents: [root.id] }), a = F.add('a.pdf', 'application/pdf', { parents: [sub.id], body: new Uint8Array(3) }), sec = F.add('Salaries.pdf', 'application/pdf', { body: new Uint8Array(3) });
await set({ sid: 'acc', mail: A, files: 'some', folders: [{ id: root.id, name: 'Work' }] });
ok((await run(anu, 'drive.list')).files.map(f => f.name).join() === 'Work', 'only the chosen folder on top'); ok((await run(anu, 'drive.list', { place: sub.id })).files.length === 1 && (await run(anu, 'drive.get', { id: a.id })).name === 'a.pdf', 'and what is inside it');
for (const op of ['get', 'file', 'pdf', 'rename', 'move', 'copy', 'bin', 'people', 'share']) ok(await no(anu, 'drive.' + op, { id: sec.id, name: 'x', to: root.id, yes: true, role: 'reader' }) === 'gone', `a file outside: ${op} refused`);
ok(await no(anu, 'drive.move', { id: a.id, to: sec.id }) === 'gone' && await no(anu, 'drive.upload', { name: 'x', parent: 'nowhere' }) === 'gone' && await no(anu, 'drive.list', { place: 'elsewhere' }) === 'gone', 'nothing can be put outside'); ok((await run(anu, 'drive.list', { text: 'salaries' })).files.length === 0 && (await run(anu, 'drive.list', { place: 'recent' })).files.every(f => f.id === a.id), 'search and recent show only their folder');
ok(await no(anu, 'drive.bin', { id: root.id, yes: true }) === 'top' && !root.trashed, 'the chosen folder itself stays'); ok(await no(anu, 'drive.list', { text: "x' or name contains 'Sal" }) === 'done', 'a quote mark in a search is harmless');
// uploads of job photos
ok(await no(pra, 'jobs.folder', { co: 'gd', job: '1', kind: 'choose' }) === 'rights', 'job uploads only with the tick'); await set({ sid: 'ph', mail: P, send: true, uploads: true }); const j = await run(pra, 'jobs.folder', { co: 'gd', job: '741 Ravi and Meena', kind: 'choose' }), j2 = await run(pra, 'jobs.folder', { co: 'gd', job: '741 Ravi and Meena', kind: 'choose' }); ok(j.id === j2.id && /folders/.test(j.link), 'job folder: made once, found again');
const j3 = await run(pra, 'jobs.folder', { co: 'gd', job: '741 Ravi and Meena, new name', kind: 'finished', at: j.job }); ok(j3.job === j.job && j3.id !== j.id && (await run(pra, 'jobs.folder', { co: 'gd', job: '742 Other', kind: 'finished', at: root.id })).job !== root.id, 'renamed job: the same folder by its id; a folder from elsewhere is never taken');
// two companies, two folders (26 Dec 2026)
const cam = { co: 'ccf', sid: 'cam', name: 'Arun', ok: true }, acc2 = { ...anu, sid: 'acc2', both: true }; await set({ co: 'ccf', sid: 'cam', uploads: true }); await set({ sid: 'acc2', uploads: true });
const cos = async w => (await run(w, 'me')).cos.join(), g1 = await run(pra, 'jobs.folder', { co: 'gd', job: 'GD-0012 Mrs Selvi', kind: 'finished' }), c1 = await run(cam, 'jobs.folder', { job: '750 Couple', kind: 'finished' });
ok(await cos(pra) === 'gd' && await cos(cam) === 'ccf' && await cos(own) === 'ccf,gd' && await cos(acc2) === 'ccf,gd', 'me says for which company a person may upload');
const topOf = id => { let f = F.files.find(x => x.id === id), t = f; while (f) { t = f; f = F.files.find(x => f.parents.includes(x.id)); } return t.name; }; ok(topOf(g1.id) === 'GLO Jobs' && topOf(c1.id) === 'Jobs', 'orders in GLO Jobs, weddings in Jobs');
ok(await no(pra, 'jobs.folder', { co: 'ccf', job: '1', kind: 'finished' }) === 'rights' && await no(cam, 'jobs.folder', { co: 'gd', job: '1', kind: 'finished' }) === 'rights' && await no(own, 'jobs.folder', { co: 'constructor', job: '1', kind: 'finished' }) === 'bad', 'no folder in the other company');
for (const [w, x] of [[pra, c1], [cam, g1]]) ok(await no(w, 'jobs.list', { folder: x.id }) === 'gone' && await no(w, 'jobs.upload', { folder: x.id, name: 'a.jpg', size: 3, type: 'image/jpeg' }) === 'gone' && await no(w, 'jobs.share', { folder: x.id, on: true }) === 'gone' && await no(w, 'jobs.bin', { id: x.id }) === 'gone', `${w.name}: the other company's folder can not be opened, filled, shared or binned by its number`);
ok(await no(acc2, 'jobs.list', { folder: c1.id }) === 'done' && await no(acc2, 'jobs.list', { folder: g1.id }) === 'done' && await no(own, 'jobs.list', { folder: g1.id }) === 'done', 'the owner and accounts reach both');
ok((await run(cam, 'jobs.folder', { job: '751 X', kind: 'finished', at: g1.job })).job !== g1.job, 'an order\'s folder is never taken for a wedding');
const rm = await run(pra, 'jobs.room'); ok(rm.used >= 0 && rm.limit > rm.used, 'how full Google Drive is'); ok(await no(anu, 'jobs.room') === 'rights', 'only for people who may upload');
const up = await run(pra, 'jobs.upload', { folder: j.id, name: 'IMG_1.jpg', size: 3, type: 'image/jpeg' }); await F.put(up.url, new Blob([new Uint8Array(3)])); ok(!/made-up-pass/.test(up.url) && (await run(pra, 'jobs.list', { folder: j.id })).files[0].name === 'IMG_1.jpg', 'a photo goes up by the one-time address');
ok(await no(pra, 'jobs.upload', { folder: j.id, name: 'x' }, 'https://evil.example') === 'origin', 'another page can not ask for an address'); for (const [op, x] of [['upload', { folder: root.id, name: 'x' }], ['list', { folder: root.id }], ['share', { folder: root.id, on: true }], ['bin', { id: a.id }]]) ok(await no(pra, 'jobs.' + op, x) === 'gone', `outside the Jobs folder: ${op} refused`); ok(await no(pra, 'jobs.bin', { id: j.job }) === 'top', 'a whole job folder can not be binned');
await run(pra, 'jobs.share', { folder: j.id, on: true }); await run(pra, 'jobs.share', { folder: j.id, on: true }); const jf = F.files.find(f => f.id === j.id); ok(jf.perms.filter(x => x.type === 'anyone').length === 1 && jf.perms.at(-1).role === 'reader', 'link: anyone may look, once'); await run(pra, 'jobs.share', { folder: j.id, on: false }); ok(jf.perms.length === 1, 'link closed again'); ok(await no(pra, 'drive.list') === 'rights', 'uploading gives no look at the other files');
// log and ending
const L = (await run(own, 'link.log')).list; ok(L.some(l => l.act === 'sent mail' && l.sid === 'ph') && !/Please print it|made-up-key/.test(JSON.stringify(L)), 'the list of what was done has no words of a mail');
DB.row.at = 'later'; F.ended = true; ok(await no(pra, 'mail.list') === 'ended' && DB.row.key === null && (await run(own, 'me')).ended, 'password changed in Google: closed, and the owner is told'); F.ended = false; F.link(); ok(await no(pra, 'mail.list') === 'done', 'connected again'); await run(own, 'link.end'); ok(!DB.row && await no(pra, 'mail.list') === 'unlinked', 'disconnected: closed at once');
console.log(`${n - bad} of ${n} ok`); process.exit(bad ? 1 : 0);
