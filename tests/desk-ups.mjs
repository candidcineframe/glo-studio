// A whole upload as AI Studio does it: core.js in front of a made-up Google, the job record in the throwaway database of tests/desk-ups.sh. Run that, not this file.
import { execFileSync } from 'child_process'; import { createHash } from 'crypto';
globalThis.window = globalThis; globalThis.PHUP = { md5: u => createHash('md5').update(u).digest('hex') };
await import(new URL('./ui/fake-google.js', import.meta.url));
const F = globalThis.FAKEG, DB = F.db; F.slow = 0; F.link();
const lit = v => v == null ? 'null' : "'" + String(v).replace(/'/g, "''") + "'", sql = q => execFileSync(process.env.PSQL, ['-Atq', '-v', 'ON_ERROR_STOP=1', '-c', q], { encoding: 'utf8' }).trim();
const call = (f, ...a) => JSON.parse(sql(`set role service_role; select ${f}(${a.map(x => x && typeof x === 'object' ? lit(JSON.stringify(x)) + '::jsonb' : lit(x)).join(', ')})`) || 'null');
DB.deskJob = async (l, j) => call('desk_up_job', l.k, l.tok, j); DB.deskState = async l => call('desk_up_state', l.k, l.tok); DB.deskSave = async (l, j, rid, st, x) => call('desk_up_save', l.k, l.tok, j, rid, st, x);
const S = await F.core(new URL('../supabase/functions/office-google/core.js', import.meta.url).href, 'https://app.example');
let n = 0, bad = 0; const ok = (c, t) => { n++; if (!c) bad++; console.log((c ? 'ok   ' : 'FAIL ') + t); };
const E = JSON.parse(sql('select env()')), who = s => { const r = call('desk_up_who', E.key, E[s]); return { ...r, desk: { k: E.key, tok: E[s] } }; }, c1 = who('c1'), c2 = who('c2'), web = { co: 'ccf', sid: 'c1', name: 'Arun', ok: true };
const row = p => ({ co: 'ccf', mail: '', send: false, files: '', folders: [], uploads: false, ...p }); DB.who = [row({ sid: 'c1', uploads: true })];
const run = (w, op, a, o = '') => S.run(w, op, a, { origin: o }), no = async (w, op, a, o) => { try { await run(w, op, a, o); return 'done'; } catch (e) { return e.code || String(e); } };
const job = 'j3', kind = 'finished', A = { job, kind }, rec = () => JSON.parse(sql(`select coalesce(data->'ups'->'finished', 'null') from docs where path = 'co/ccf/jobs/${job}'`));
const pic = (name, fill, size = 3000) => { const u = new Uint8Array(size).fill(fill); return { name, u, size, md5: PHUP.md5(u) }; }, info = L => L.map(({ name, size, md5 }) => ({ name, size, md5 }));
const send = async (rid, f, w = c1) => { const { url } = (await run(w, 'up.photo', { ...A, rid, files: [{ name: f.name, size: f.size, type: 'image/jpeg' }] })).files[0]; await F.put(url, new Blob([f.u])); return url; };
const inDrive = () => { const u = rec(); return F.files.filter(f => f.parents.includes(u.folder) && !f.trashed).map(f => f.name).sort().join(); };

// doors
ok(await no(web, 'up.look', A, 'https://app.example') === 'rights', 'the AI Studio calls are not for a browser');
for (const op of ['jobs.folder', 'jobs.upload', 'jobs.share', 'jobs.bin', 'link.people', 'link.start']) ok(await no(c1, op, {}) === 'rights' && await no({ ...c1, owner: true }, op, {}) === 'rights', `AI Studio can not use ${op}, the owner neither`);
ok(await no(c2, 'up.look', A) === 'rights', 'a person without the upload tick'); ok(await no({ ...c1, trial: true }, 'drive.list') === 'trial' && await no({ ...c1, trial: true }, 'mail.list') === 'trial', 'a trial key opens no mail and no files');
ok(await no(c1, 'up.look', { job, kind: 'choose' }) === 'bad' && await no(c1, 'up.look', { job: '../x', kind }) === 'bad' && await no(c1, 'up.look', { job: 'nothing', kind }) === 'gone', 'only finished photos, only a real job');
ok(await no(c1, 'up.constructor', A) === 'bad', 'unknown request');
let z = await run(c1, 'up.state'); ok(z.on && z.may && !Object.keys(z.jobs).includes(job) && F.log.length === 0, 'state: button shows, Google was not asked'); z = await run(c2, 'up.state'); ok(z.on && !z.may, 'state: no button for a person without the tick');
// first upload
const files0 = F.files.length; let l = await run(c1, 'up.look', A); ok(!l.last && !l.files.length && l.room.limit > 0 && l.job === '913 Model family' && F.files.length <= files0 && !rec(), 'looking makes nothing');
ok(await no(c1, 'up.photo', { ...A, rid: 'upload-01', files: [{ name: 'a.jpg', size: 5 }] }) === 'gone' && await no(c1, 'up.start', { ...A, rid: 'x' }) === 'bad', 'no photo before the start');
const P = [pic('IMG_1.jpg', 1), pic('IMG_2.jpg', 2), pic('IMG_3.jpg', 3)]; let s = await run(c1, 'up.start', { ...A, rid: 'upload-01' }); ok(s.st === 'up' && /folders/.test(s.link) && rec().st === 'up', 'started, the job says so');
const m0 = F.files.length; await run(c1, 'up.start', { ...A, rid: 'upload-01' }); ok(F.files.length === m0, 'the same start again makes no second folder');
const url = await send('upload-01', P[0]); ok(!/made-up-pass/.test(url), 'a photo goes up by its one-time address, without a page\'s address'); await send('upload-01', P[1]);
for (const name of ['../x.jpg', 'notes.exe', '']) ok(await no(c1, 'up.photo', { ...A, rid: 'upload-01', files: [{ name, size: 5 }] }) === 'bad', `refused as a photo: "${name}"`);
let d = await run(c1, 'up.done', { ...A, rid: 'upload-01', files: info(P) }); ok(d.missing.join() === 'IMG_3.jpg' && rec().st === 'up', 'one missing: said by name, not finished'); const folder = F.files.find(f => f.id === rec().folder); ok(folder.perms.length === 1, 'and the link is still closed');
await send('upload-01', { ...P[2], u: new Uint8Array(3000).fill(9) }); d = await run(c1, 'up.done', { ...A, rid: 'upload-01', files: info(P) }); ok(d.missing.join() === 'IMG_3.jpg', 'a photo that arrived broken counts as missing');
await send('upload-01', P[2]); d = await run(c1, 'up.done', { ...A, rid: 'upload-01', files: info(P) }); ok(!d.missing.length && d.st === 'check' && d.n === 3 && inDrive() === 'IMG_1.jpg,IMG_2.jpg,IMG_3.jpg', 'all there: waits for Confirm, the broken one is in the bin');
ok(rec().bytes === 9000 && rec().add === 3 && rec().by === 'c1' && folder.perms.filter(p => p.type === 'anyone' && p.role === 'reader').length === 1, 'the job has count and size from Google, the link lets people look only');
d = await run(c1, 'up.done', { ...A, rid: 'upload-01', files: info(P) }); ok(d.st === 'check' && rec().log.length === 2, 'done twice counts once'); ok(await no(c1, 'up.photo', { ...A, rid: 'upload-01', files: [{ name: 'late.jpg', size: 5 }] }) === 'gone', 'no photo after the end');
for (const [files, t] of [[[], 'no photos'], [[...info(P), info(P)[0]], 'one name twice'], [[{ name: 'a.jpg', size: 3 }], 'no fingerprint']]) { await run(c1, 'up.start', { ...A, rid: 'upload-bad' }); ok(await no(c1, 'up.done', { ...A, rid: 'upload-bad', files }) === 'bad', 'done refused: ' + t); }
// one photo changed, one new, after a break with a new number
await new Promise(r => setTimeout(r, 700)); const N = [P[0], pic('IMG_2.jpg', 22), P[2], pic('IMG_4.jpg', 4)]; l = await run(c1, 'up.look', A); const have = new Map(l.files.map(f => [f.name, f.md5])), need = N.filter(f => have.get(f.name) !== f.md5); ok(need.length === 2 && l.last.st === 'up', 'only what changed or is new has to go');
await run(c1, 'up.start', { ...A, rid: 'upload-02' }); for (const f of need) await send('upload-02', f); d = await run(c1, 'up.done', { ...A, rid: 'upload-02', files: info(N) }); ok(d.st === 'check' && d.n === 4 && inDrive() === 'IMG_1.jpg,IMG_2.jpg,IMG_3.jpg,IMG_4.jpg', 'the changed photo took the place of the old one');
ok(rec().prev.st === 'check' && rec().prev.n === 3, 'the record before is kept, for Take back'); ok(await no(c1, 'up.done', { ...A, rid: 'upload-01', files: info(P) }) === 'gone', 'the old upload can not end the new one');
// addresses fetched before the screen locks; a photo that went up twice after a lost answer
const many = Array.from({ length: 50 }, (_, i) => pic(`M_${i}.jpg`, i, 100)); await run(c1, 'up.start', { ...A, rid: 'upload-03' }); const U = (await run(c1, 'up.photo', { ...A, rid: 'upload-03', files: info(many) })).files, twice = (await run(c1, 'up.photo', { ...A, rid: 'upload-03', files: info(many.slice(0, 1)) })).files[0];
ok(U.length === 50 && U.every((x, i) => x.name === many[i].name) && new Set(U.map(x => x.url)).size === 50 && await no(c1, 'up.photo', { ...A, rid: 'upload-03', files: info([...many, pic('x.jpg', 1)]) }) === 'bad', '50 addresses at once, in order, not more');
sql("update desk_sessions set at = now() - interval '19 hours' where sid = 'c1'"); for (let i = 0; i < 50; i++) await F.put(U[i].url, new Blob([many[i].u])); await F.put(twice.url, new Blob([many[0].u])); ok(await no(c1, 'up.done', { ...A, rid: 'upload-03', files: info(many) }) === 'signin', 'logged out: the photos still go up, but ending needs the login');
sql("update desk_sessions set at = now() where sid = 'c1'"); d = await run(c1, 'up.done', { ...A, rid: 'upload-03', files: info(many) }); ok(d.st === 'check' && d.n === 54 && inDrive().split(',').filter(x => x === 'M_0.jpg').length === 1, 'after the PIN it ends, and the double is in the bin');
sql("update desk_sessions set at = now() - interval '19 hours'"); ok(await no(c1, 'up.look', A) === 'signin', 'a login that ran out in the middle: log in again');
console.log(`${n - bad} of ${n} upload checks ok`); process.exit(bad ? 1 : 0);
