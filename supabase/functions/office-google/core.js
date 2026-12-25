/* office-google, the rules (25 Dec 2026, owner's wish: staff use the office mail and files with only their PIN).
   One Google account is connected once by the owner; its key stays on the server. Every request of the app comes through run(): who asks → what may they do → Google.
   No network, no database and no secret of its own: index.ts hands them in, tests/office-link.mjs and the test copy hand in made-up ones. So this file runs in Deno, Node and a browser.

   who    {co, sid, name, owner, both, ok}  both = the owner and accounts, who work for both companies. Found by index.ts from the sign-in, never from what the browser says. From AI Studio also desk = its login {k, tok}, and trial
   rights {mail, send, files, folders, uploads}  one row per person, typed by the owner; no row = nothing at all
          mail    the person's own address; they see only mail to or from it. files: '' | 'some' (only `folders` and what is inside) | 'all'
   A refused request throws an error with a code; the app has plain words for each code. */
const DR = 'https://www.googleapis.com/drive/v3/files', UP = 'https://www.googleapis.com/upload/drive/v3/files';
const GM = 'https://gmail.googleapis.com/gmail/v1/users/me', GU = 'https://gmail.googleapis.com/upload/gmail/v1/users/me';
const TOKEN = 'https://oauth2.googleapis.com/token', AUTH = 'https://accounts.google.com/o/oauth2/v2/auth', REVOKE = 'https://oauth2.googleapis.com/revoke';
export const SCOPES = ['https://www.googleapis.com/auth/drive', 'https://www.googleapis.com/auth/gmail.modify'];
export const DOC = 'application/vnd.google-apps.document', SHEET = 'application/vnd.google-apps.spreadsheet', FOLDER = 'application/vnd.google-apps.folder';
const F = 'id,name,mimeType,size,modifiedTime,webViewLink,parents,shared,trashed,md5Checksum,capabilities(canEdit,canShare,canTrash,canCopy)';
const MAX = 18 * 1048576, ALL = { supportsAllDrives: true };
const err = (code, text, more) => Object.assign(new Error(text || code), { code }, more);

/* ---------- small helpers ---------- */
const enc = new TextEncoder();
export const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); };
export const unb = s => Uint8Array.from(atob(String(s || '').replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const url64 = u => b64(u).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const qs = o => '?' + Object.entries(o).filter(([, v]) => v !== '' && v != null && v !== false).flatMap(([k, v]) => (Array.isArray(v) ? v : [v]).map(x => k + '=' + encodeURIComponent(x))).join('&');
const lit = s => "'" + String(s).replace(/\\/g, '\\\\').replace(/'/g, "\\'") + "'";
/* an id goes into an address: nothing but what Google uses in ids */
const ID = s => { s = String(s || ''); if (!/^[\w-]{1,200}$/.test(s)) throw err('bad', 'id'); return s; };
const str = (s, n = 300) => String(s ?? '').slice(0, n);
const flat = s => String(s || '').replace(/[\r\n]+/g, ' ').trim();
const MAILRX = /^[A-Za-z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)+$/;
export const okMail = s => MAILRX.test(String(s || ''));
const low = s => String(s || '').trim().toLowerCase();
/* "Name <a@b.lk>, c@d.lk" → addresses in small letters */
export const addrs = s => (flat(s).match(/(?:"(?:\\.|[^"])*"|<[^>]*>|[^,;"<]+)+/g) || []).map(x => { const m = /<([^>]*)>\s*$/.exec(x.trim()); return low(m ? m[1] : x); }).filter(okMail);
const head = (m, n) => (m.payload && m.payload.headers || []).filter(h => h.name.toLowerCase() === n).map(h => h.value).join(', ');
async function each(L, fn, n = 6) { const R = []; let i = 0; await Promise.all(Array.from({ length: Math.min(n, L.length) }, async () => { while (i < L.length) { const k = i++; R[k] = await fn(L[k]); } })); return R; }

/* ---------- a mail as text for Google ---------- */
const word = s => { s = flat(s); if (/^[\x20-\x7e]*$/.test(s)) return s; const L = []; let t = ''; for (const c of s) { if (enc.encode(t + c).length > 42) { L.push(t); t = ''; } t += c; } L.push(t); return L.map(x => `=?UTF-8?B?${b64(enc.encode(x))}?=`).join('\r\n '); };
const wrap = s => s.replace(/.{76}/g, '$&\r\n');
const addr = L => L.map(p => p.name ? `${/^[\x20-\x7e]*$/.test(flat(p.name)) ? `"${flat(p.name).replace(/["\\]/g, '\\$&')}"` : word(p.name)} <${p.mail}>` : p.mail).join(',\r\n ');
export function mime(m) {
  const b = 'glo' + Math.random().toString(36).slice(2), H = [`From: ${addr([m.from])}`, `To: ${addr(m.to)}`];
  if (m.cc.length) H.push(`Cc: ${addr(m.cc)}`);
  H.push(`Subject: ${word(m.subject)}`);
  if (m.reply) { H.push(`In-Reply-To: ${m.reply.mid}`); H.push('References: ' + ((m.reply.refs + ' ' + m.reply.mid).trim().split(/\s+/).slice(-12).join('\r\n '))); }
  if (m.tag) H.push(`X-Office-Mail: ${m.tag}`);
  H.push('MIME-Version: 1.0');
  const text = 'Content-Type: text/plain; charset="UTF-8"\r\nContent-Transfer-Encoding: base64\r\n\r\n' + wrap(b64(enc.encode(m.text.replace(/\r?\n/g, '\r\n'))));
  if (!m.files.length) return H.join('\r\n') + '\r\n' + text;
  let s = H.join('\r\n') + `\r\nContent-Type: multipart/mixed; boundary="${b}"\r\n\r\n--${b}\r\n${text}\r\n`;
  for (const f of m.files) {
    const n = flat(f.name).replace(/["\\]/g, '') || 'file', plain = /^[\x20-\x7e]*$/.test(n);
    s += `--${b}\r\nContent-Type: ${/^[\w.+-]+\/[\w.+-]+$/.test(f.type) ? f.type : 'application/octet-stream'}\r\nContent-Transfer-Encoding: base64\r\nContent-Disposition: attachment; ${plain ? `filename="${n}"` : `filename*=UTF-8''${encodeURIComponent(n).replace(/['()*]/g, c => '%' + c.charCodeAt(0).toString(16).toUpperCase())}`}\r\n\r\n${wrap(f.data)}\r\n`;
  }
  return s + `--${b}--`;
}

/* env {mail, clientId, clientSecret, redirect, origins}; db: see index.ts; seal/open lock and unlock the key; memo keeps the hourly pass between requests */
export function make({ env, db, fetch, seal, open, now = () => Date.now(), memo = {} }) {
  const office = low(env.mail);

  /* ---------- the key ---------- */
  async function pass() {
    const l = await db.link();
    if (!l) throw err('unlinked');
    if (memo.pass && memo.at === l.at && memo.till > now()) return memo.pass;
    let r;
    try { r = await fetch(TOKEN, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ client_id: env.clientId, client_secret: env.clientSecret, grant_type: 'refresh_token', refresh_token: await open(l.key) }).toString() }); } catch (e) { throw err('net'); }
    const j = await r.json().catch(() => ({}));
    /* password changed, permission taken away in Google or not used for 6 months: the owner connects again */
    if (j.error === 'invalid_grant') { memo.pass = null; await db.ended(); throw err('ended'); }
    if (!r.ok || !j.access_token) throw err('busy', 'token ' + r.status);
    Object.assign(memo, { pass: j.access_token, at: l.at, till: now() + (Math.max(60, +j.expires_in || 3600) - 60) * 1000 });
    return memo.pass;
  }
  async function call(u, o = {}, again) {
    const p = await pass(); let r;
    try { r = await fetch(u, { ...o, headers: { ...o.headers, Authorization: 'Bearer ' + p } }); } catch (e) { throw err('net'); }
    if (r.status === 401 && !again) { memo.pass = null; return call(u, o, true); }
    if (r.ok) return r;
    let t = ''; try { t = (await r.json()).error.message; } catch (e) { /* not json */ }
    throw err(r.status === 404 ? 'gone' : r.status === 403 ? 'no' : r.status === 429 || r.status >= 500 ? 'busy' : 'bad', t, { status: r.status });
  }
  const json = async (u, o) => { const r = await call(u, o); return r.status === 204 ? {} : r.json(); };
  const send = (u, m, b) => json(u, { method: m, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) });

  /* ---------- connecting, owner only ---------- */
  async function start(who) {
    if (!env.clientId || !env.clientSecret || !office) throw err('setup');
    const rnd = () => url64(crypto.getRandomValues(new Uint8Array(32))), state = rnd(), ver = rnd();
    await db.putState({ state, ver, till: now() + 10 * 60000, by: who.sid });
    return { url: AUTH + qs({ client_id: env.clientId, redirect_uri: env.redirect, response_type: 'code', scope: SCOPES.join(' '), access_type: 'offline', prompt: 'consent', login_hint: office, hd: office.split('@')[1], state, code_challenge_method: 'S256', code_challenge: url64(new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(ver)))) }) };
  }
  /* Google sends the owner's browser back here. The state is good once, for ten minutes, and only the office mailbox is accepted */
  async function finish({ code, state, error }) {
    const s = await db.takeState(str(state, 100));
    if (!s || s.till < now()) throw err('late');
    if (error || !code) throw err('closed');
    const r = await fetch(TOKEN, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ client_id: env.clientId, client_secret: env.clientSecret, grant_type: 'authorization_code', code, code_verifier: s.ver, redirect_uri: env.redirect }).toString() });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j.refresh_token) throw err('bad', 'code');
    const drop = () => fetch(REVOKE, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'token=' + encodeURIComponent(j.refresh_token) }).catch(() => {});
    if (!SCOPES.every(x => String(j.scope || '').split(' ').includes(x))) { await drop(); throw err('scope'); }
    const p = await fetch(GM + '/profile', { headers: { Authorization: 'Bearer ' + j.access_token } }), m = low((await p.json().catch(() => ({}))).emailAddress);
    if (m !== office) { await drop(); throw err('other', 'other mailbox', { mail: m }); }
    memo.pass = null;
    await db.saveLink({ key: await seal(j.refresh_token), mail: m, by: s.by });
    await db.log({ co: 'gd', sid: s.by, act: 'connected Google', what: m });
  }

  /* ---------- mail ---------- */
  /* a person's own mail: written to their address, or sent from it by this mailbox. The owner sees all. Mail in blind copy shows only to the owner */
  const mine = (R, m) => R.owner || !!R.mail && (['to', 'cc', 'delivered-to', 'x-gm-original-to'].some(h => addrs(head(m, h)).includes(R.mail)) || (m.labelIds || []).includes('SENT') && addrs(head(m, 'from')).includes(R.mail));
  const needMail = R => { if (!R.owner && !R.mail) throw err('rights'); };
  const HEADS = ['From', 'To', 'Cc', 'Subject', 'Date', 'Delivered-To', 'X-Gm-Original-To'];
  const meta = id => json(`${GM}/messages/${ID(id)}` + qs({ format: 'metadata', metadataHeaders: HEADS }));
  async function msg(R, id) { const m = await meta(id); if (!mine(R, m)) throw err('gone'); return m; }
  async function thread(R, id, format) {
    const t = await json(`${GM}/threads/${ID(id)}` + qs({ format, metadataHeaders: format === 'metadata' ? HEADS : null }));
    const L = (t.messages || []).filter(m => mine(R, m));
    if (!L.length) throw err('gone');
    return L;
  }
  /* one mail, one sending (table office_sent). A row is 'busy' while Google is asked, 'unsure' when no clear answer came, 'sent' with Google's id. A clear no from Google removes the row, so the next try sends.
     Every mail with a rid carries a random mark of ours (X-Office-Mail). When it is unsure, the mails sent since then are looked through for that mark, and only if it is not there after a while the mail is sent again */
  const WAIT = { unsure: 60, busy: 420 };
  async function once(R, rid, from, what) {
    if (!/^[0-9A-Za-z-]{8,64}$/.test(rid)) throw err('bad', 'rid');
    const w = { co: R.who.co, sid: R.who.sid, rid }, hash = b64(new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(JSON.stringify(what))))), old = await db.sent(w), same = old && old.hash === hash;
    const done = id => { if (!same) throw err('changed'); return { id }; };
    if (old && old.st === 'sent') return done(old.id);
    if (old) {
      let id; try { id = await marked(old, from); } catch (e) { throw ['net', 'busy'].includes(e.code) ? err('sending', '', { wait: 30 }) : e; }
      if (id) { await db.sentSet(w, null, { st: 'sent', id }); return done(id); }
      const left = Math.ceil(WAIT[old.st] - (now() - old.at) / 1000); if (left > 0) throw err('sending', '', { wait: Math.min(left, 60) });
    }
    const tag = same ? old.tag : crypto.randomUUID();
    return { tag, async go(f) {
      await pass();
      const at = now(); if (!await db.sentClaim({ ...w, st: 'busy', hash, tag, id: '', first: same ? old.first : at, at }, old && old.at)) throw err('sending', '', { wait: 5 });
      let r; try { r = await f(); } catch (e) {
        /* 4xx = Google did not take it. Anything else may have gone out */
        if (e.status >= 400 && e.status < 500) { await db.sentDrop(w, at).catch(() => {}); throw e; }
        await db.sentSet(w, at, { st: 'unsure', at: now() }).catch(() => {}); throw err('sending', '', { wait: WAIT.unsure });
      }
      /* it is out: a failing note must not look like a failed mail. The row stays 'busy' then, and the mark settles it later */
      await db.sentSet(w, null, { st: 'sent', id: r.id }).catch(() => {}); return r;
    } };
  }
  async function marked(o, from) {
    let page = ''; do {
      const r = await json(GM + '/messages' + qs({ labelIds: 'SENT', q: `from:${from} after:${Math.floor(o.first / 1000) - 120} before:${Math.ceil(o.at / 1000) + 900}`, maxResults: 100, pageToken: page, includeSpamTrash: true }));
      const L = await each(r.messages || [], async m => { try { return await json(`${GM}/messages/${ID(m.id)}` + qs({ format: 'metadata', metadataHeaders: 'X-Office-Mail' })); } catch (e) { if (e.code === 'gone') return null; throw e; } });
      const hit = L.find(m => m && head(m, 'x-office-mail').trim() === o.tag); if (hit) return hit.id; page = r.nextPageToken || '';
    } while (page); return '';
  }
  const BOX = ['INBOX', 'SENT', 'TRASH', ''];
  const mail = {
    async list(R, { box = 'INBOX', text = '', page = '' }) {
      needMail(R); if (!BOX.includes(box)) throw err('bad');
      /* braces and quotes out, so the words can not switch the address part off; mine() checks every mail once more */
      text = str(text, 200).replace(/[{}()"]/g, ' ').trim();
      const own = R.owner ? '' : `{to:${R.mail} cc:${R.mail} deliveredto:${R.mail} from:${R.mail}}`;
      const r = await json(GM + '/threads' + qs({ labelIds: text ? '' : box, q: [own, text && (R.owner ? text : `(${text})`)].filter(Boolean).join(' '), maxResults: 20, pageToken: str(page, 200), includeSpamTrash: box === 'TRASH' && !text }));
      const L = await each(r.threads || [], async t => {
        let M; try { M = await thread(R, t.id, 'metadata'); } catch (e) { if (e.code === 'gone') return null; throw e; }
        if (!text && box && !M.some(m => (m.labelIds || []).includes(box))) return null;
        const a = M[0], z = M[M.length - 1], lab = m => m.labelIds || [];
        return { id: t.id, n: M.length, subject: head(a, 'subject'), from: head(z, 'from'), to: head(z, 'to'), snippet: z.snippet || '', ts: new Date(+z.internalDate || 0).toISOString(), unread: M.some(m => lab(m).includes('UNREAD')), sent: lab(z).includes('SENT'), bin: M.every(m => lab(m).includes('TRASH')) };
      });
      return { list: L.filter(Boolean), next: r.nextPageToken || '' };
    },
    async thread(R, { id }) { needMail(R); const L = await thread(R, id, 'full'); await db.log({ ...R.who, act: 'opened mail', what: head(L[0], 'subject'), to: head(L[L.length - 1], 'from') }); return L; },
    async file(R, { id, at }) { needMail(R); await msg(R, id); return { data: (await json(`${GM}/messages/${ID(id)}/attachments/${encodeURIComponent(str(at, 2000))}`)).data }; },
    async mark(R, { id, unread }) { needMail(R); const L = await thread(R, id, 'metadata'); await each(L, m => send(`${GM}/messages/${m.id}/modify`, 'POST', unread ? { addLabelIds: ['UNREAD'] } : { removeLabelIds: ['UNREAD'] })); return {}; },
    /* one mailbox for everybody: a mail that also went to another office address is not taken away from them */
    async bin(R, { id, yes }) {
      needMail(R); const L = await thread(R, id, 'metadata');
      if (yes && !R.owner) { const others = new Set([office, ...(await db.people()).map(p => low(p.mail))].filter(x => x && x !== R.mail)); if (L.some(m => [...addrs(head(m, 'to')), ...addrs(head(m, 'cc'))].some(a => others.has(a)))) throw err('shared'); }
      await each(L, m => json(`${GM}/messages/${m.id}/${yes ? 'trash' : 'untrash'}`, { method: 'POST' }));
      await db.log({ ...R.who, act: yes ? 'moved mail to the bin' : 'put mail back', what: head(L[0], 'subject') }); return {};
    },
    /* rid = the app's own random number for one mail, so a mail is never sent twice when the internet breaks. The same rid from the same person answers with the first result.
       'sending' = the first try is not settled yet: ask again after `wait` seconds. 'changed' = the first one went out and this one reads differently. Kept for 7 days. Without rid everything is as before */
    async send(R, { to, cc, subject, text, files, answer, rid }) {
      needMail(R); if (!R.owner && !R.send) throw err('rights');
      const who = L => (Array.isArray(L) ? L : []).slice(0, 50).map(p => ({ name: str(p && p.name, 100), mail: String(p && p.mail || '').trim() }));
      to = who(to); cc = who(cc); files = (Array.isArray(files) ? files : []).slice(0, 25);
      if (!to.length || [...to, ...cc].some(p => !okMail(p.mail))) throw err('address');
      if (files.some(f => !/^[A-Za-z0-9+/]*={0,2}$/.test(f.data || ''))) throw err('bad'); if (files.reduce((s, f) => s + f.data.length * .75, 0) > MAX) throw err('big');
      const from = R.owner ? office : R.mail, one = rid == null ? null : await once(R, rid, from, [to, cc, str(subject, 500), str(text, 500000), files.map(f => [f.name, f.type, f.data]), answer || '']);
      if (one && one.id) return { id: one.id, again: true };
      /* Google quietly writes the main address when a name is not set up for sending, so say it instead */
      if (from !== office && !((await json(GM + '/settings/sendAs')).sendAs || []).some(a => low(a.sendAsEmail) === from && (!a.verificationStatus || a.verificationStatus === 'accepted'))) throw err('sendas', 'send as', { mail: from });
      let reply = null, thr = '';
      if (answer) { const m = await json(`${GM}/messages/${ID(answer)}` + qs({ format: 'metadata', metadataHeaders: [...HEADS, 'Message-ID', 'References'] })); if (!mine(R, m)) throw err('gone'); reply = { mid: flat(head(m, 'message-id')), refs: flat(head(m, 'references')) }; thr = m.threadId; if (!reply.mid) reply = null; }
      const raw = mime({ from: { name: R.who.name && !R.owner ? R.who.name : '', mail: from }, to, cc, subject: str(subject, 500), text: str(text, 500000), files, reply, tag: one && one.tag }), b = 'glo' + Math.random().toString(36).slice(2);
      const r = await (one ? one.go : f => f())(() => json(GU + '/messages/send?uploadType=multipart', { method: 'POST', headers: { 'Content-Type': `multipart/related; boundary=${b}` }, body: new Blob([`--${b}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify(thr ? { threadId: thr } : {})}\r\n--${b}\r\nContent-Type: message/rfc822\r\n\r\n`, raw, `\r\n--${b}--`]) }));
      await db.log({ ...R.who, act: 'sent mail', what: str(subject, 200), to: [...to, ...cc].map(p => p.mail).join(', ') }); return { id: r.id };
    },
  };

  /* ---------- files ---------- */
  const get = id => json(`${DR}/${ID(id)}` + qs({ fields: F, ...ALL }));
  /* is this file one of these folders or somewhere inside them? up through the parents, 25 steps at most */
  async function within(f, roots) {
    const seen = new Set(); let L = [f];
    for (let i = 0; i < 25 && L.length; i++) {
      if (L.some(x => roots.includes(x.id))) return true;
      const up = [...new Set(L.flatMap(x => x.parents || []))].filter(x => !seen.has(x)); up.forEach(x => seen.add(x));
      if (up.some(x => roots.includes(x))) return true;
      L = await each(up, async id => { try { return await json(`${DR}/${ID(id)}` + qs({ fields: 'id,parents', ...ALL })); } catch (e) { return { id, parents: [] }; } });
    }
    return false;
  }
  const free = R => R.owner || R.files === 'all', needFiles = R => { if (!free(R) && !(R.files === 'some' && R.folders.length)) throw err('rights'); };
  /* a file this person may use; `own` = also not one of their top folders itself (those can not be moved, renamed or binned) */
  async function file(R, id, own) { needFiles(R); const f = await get(id); if (!free(R)) { if (!await within(f, R.folders)) throw err('gone'); if (own && R.folders.includes(f.id)) throw err('top'); } return f; }
  async function place(R, id) { if (!id || id === 'root') { needFiles(R); if (free(R)) return ''; return R.folders[0]; } const f = await file(R, id); if (f.mimeType !== FOLDER) throw err('bad'); return f.id; }
  const did = (R, act, f, to) => db.log({ ...R.who, act, what: f.name, to });
  const drive = {
    async list(R, { place: p = 'root', text = '', page = '', kind = '' }) {
      needFiles(R); text = str(text, 200).trim();
      if (!free(R) && !text) {
        if (p === 'shared') return { files: [] };
        if (p === 'root') return { files: (await each(R.folders, x => get(x).catch(() => null))).filter(f => f && !f.trashed) };
      }
      const w = [`trashed=${p === 'bin'}`], special = ['root', 'shared', 'recent', 'bin', 'office'].includes(p);
      if (!special && !text) await place(R, p);
      if (text) w.push(`(name contains ${lit(text)} or fullText contains ${lit(text)})`); else if (p === 'shared') w.push('sharedWithMe=true'); else if (p === 'recent') w.push(`mimeType!=${lit(FOLDER)}`); else if (p !== 'bin' && p !== 'office') w.push(`${lit(p === 'root' ? 'root' : ID(p))} in parents`);
      if (p === 'office') w.push(`(mimeType=${lit(DOC)} or mimeType=${lit(SHEET)})`); if (kind === 'folder') w.push(`mimeType=${lit(FOLDER)}`);
      const r = await json(DR + qs({ q: w.join(' and '), fields: `nextPageToken,files(${F})`, pageSize: 50, pageToken: str(page, 2000), orderBy: text ? '' : p === 'recent' || p === 'office' ? 'modifiedTime desc' : 'folder,name_natural', includeItemsFromAllDrives: true, ...ALL }));
      /* search, recent and bin look everywhere: only what lies in the person's folders goes out */
      if (!free(R) && (text || special)) { const ok = await each(r.files, f => within(f, R.folders)); r.files = r.files.filter((f, i) => ok[i]); }
      return r;
    },
    get: (R, { id }) => file(R, id),
    async file(R, { id }) { const f = await file(R, id); await did(R, 'opened file', f); return { name: f.name, type: f.mimeType, body: (await call(`${DR}/${f.id}` + qs({ alt: 'media', ...ALL }))).body }; },
    async pdf(R, { id }) { const f = await file(R, id); await did(R, 'opened file', f); return { name: f.name + '.pdf', type: 'application/pdf', body: (await call(`${DR}/${f.id}/export` + qs({ mimeType: 'application/pdf' }))).body }; },
    /* the browser sends the bytes straight to Google: this gives the one-time address for one file */
    async upload(R, { name, type, size, parent, to }, origin) { const at = await place(R, parent); if (to && ![DOC, SHEET].includes(to)) throw err('bad'); const u = await session({ name, type, size, parent: at, to }, origin); await db.log({ ...R.who, act: 'added file', what: str(name) }); return u; },
    async make(R, { name, mimeType, parent }) { if (![DOC, SHEET, FOLDER].includes(mimeType)) throw err('bad'); const at = await place(R, parent), f = await send(DR + qs({ fields: F, ...ALL }), 'POST', { name: str(name), mimeType, ...(at ? { parents: [at] } : {}) }); await did(R, 'added file', f); return f; },
    async rename(R, { id, name }) { const f = await file(R, id, true), n = await send(`${DR}/${f.id}` + qs({ fields: F, ...ALL }), 'PATCH', { name: str(name) }); await did(R, 'renamed file', f, n.name); return n; },
    async move(R, { id, to }) { const f = await file(R, id, true), at = await place(R, to) || 'root', n = await send(`${DR}/${f.id}` + qs({ fields: F, addParents: at, removeParents: (f.parents || []).join(','), ...ALL }), 'PATCH', {}); await did(R, 'moved file', f); return n; },
    async copy(R, { id, name }) { const f = await file(R, id, true), n = await send(`${DR}/${f.id}/copy` + qs({ fields: F, ...ALL }), 'POST', { name: str(name) }); await did(R, 'copied file', f); return n; },
    async bin(R, { id, yes }) { const f = await file(R, id, true), n = await send(`${DR}/${f.id}` + qs({ fields: F, ...ALL }), 'PATCH', { trashed: !!yes }); await did(R, yes ? 'moved file to the bin' : 'put file back', f); return n; },
    async people(R, { id }) { const f = await file(R, id); return json(`${DR}/${f.id}/permissions` + qs({ fields: 'permissions(id,type,role,emailAddress,displayName)', pageSize: 100, ...ALL })); },
    async share(R, { id, mail: m, role, note }) {
      const f = await file(R, id, true); if (!['reader', 'commenter', 'writer'].includes(role) || !m && role !== 'reader') throw err('bad'); if (m && !okMail(m)) throw err('address');
      const r = await send(`${DR}/${f.id}/permissions` + qs({ sendNotificationEmail: m ? true : '', emailMessage: m ? str(note) : '', fields: 'id', ...ALL }), 'POST', m ? { type: 'user', role, emailAddress: m } : { type: 'anyone', role });
      await did(R, 'shared file', f, m || 'anyone with the link'); return r;
    },
    async unshare(R, { id, who }) { const f = await file(R, id, true); await call(`${DR}/${f.id}/permissions/${ID(who)}` + qs(ALL), { method: 'DELETE' }); await did(R, 'stopped sharing', f); return {}; },
    /* the folder of that name, made when it is not there yet: in My files, or in the person's first folder */
    async folder(R, { name }) { const at = await place(R, 'root'); return { id: await folder(str(name), at || 'root') }; },
  };
  async function folder(name, parent) {
    const r = await json(DR + qs({ q: `name=${lit(name)} and mimeType=${lit(FOLDER)} and ${lit(parent)} in parents and trashed=false`, fields: 'files(id,webViewLink)', pageSize: 1 }));
    return (r.files[0] || await send(DR + qs({ fields: F, ...ALL }), 'POST', { name, mimeType: FOLDER, ...(parent !== 'root' ? { parents: [parent] } : {}) })).id;
  }
  /* Google refuses a browser's upload unless the page's address was named when the upload was asked for */
  /* origin null = AI Studio, checked by its login: it is no web page, so there is no page's address to name */
  async function session({ name, type, size, parent, to }, origin) {
    if (origin !== null && !env.origins.includes(origin)) throw err('origin');
    type = /^[\w.+-]+\/[\w.+-]+$/.test(type || '') ? type : 'application/octet-stream';
    const r = await call(UP + qs({ uploadType: 'resumable', fields: F, ...ALL }), { method: 'POST', headers: { 'Content-Type': 'application/json; charset=UTF-8', 'X-Upload-Content-Type': type, ...(+size >= 0 ? { 'X-Upload-Content-Length': String(+size) } : {}), ...(origin === null ? {} : { Origin: origin }) }, body: JSON.stringify({ name: str(name) || 'File', ...(parent ? { parents: [parent] } : {}), ...(to ? { mimeType: to } : {}) }) });
    const url = r.headers.get('Location'); if (!url) throw err('bad'); return { url };
  }

  /* ---------- photos of a job: Jobs (Candid Cine Frame) or GLO Jobs (GLO DIGITAL) → job → For choosing | Finished. For the upload screens of the app, AI Studio and the staff link ---------- */
  const KIND = { choose: 'For choosing', finished: 'Finished' };
  const needJobs = R => { if (!R.owner && !R.uploads) throw err('rights'); };
  /* the companies stay apart: each has its own folder, and only the owner and accounts reach both */
  const ROOT = { ccf: 'Jobs', gd: 'GLO Jobs' }, jobsRoot = co => folder(ROOT[co], 'root');
  const mayCo = (R, co) => R.owner || R.both || R.who.co === co;
  async function inJobs(R, id, deep) { needJobs(R); const f = await get(id), tops = await Promise.all(['ccf', 'gd'].filter(co => mayCo(R, co)).map(jobsRoot)); if (tops.includes(f.id) || !await within(f, tops)) throw err('gone'); if (deep && (f.parents || []).some(x => tops.includes(x))) throw err('top'); return f; }
  const jobs = {
    /* at = the job's folder from an earlier answer, so a renamed job keeps its folder; if it is gone or in the bin, the name decides again */
    async folder(R, { job, kind, at, co = 'ccf' }) {
      needJobs(R); const n = flat(str(job, 120)); if (!n || !KIND[kind] || !Object.hasOwn(ROOT, co)) throw err('bad'); if (!mayCo(R, co)) throw err('rights'); const top = await jobsRoot(co); let j = '';
      if (at) { try { const f = await get(at); if (f.mimeType === FOLDER && !f.trashed && (f.parents || []).includes(top)) j = f.id; } catch (e) { if (e.code !== 'gone' && e.code !== 'bad') throw e; } }
      j = j || await folder(n, top); const f = await get(await folder(KIND[kind], j)); return { id: f.id, link: f.webViewLink, job: j };
    },
    /* how much space the office account has: {used, limit}; limit 0 = Google says no limit */
    async room(R) { needJobs(R); const q = (await json('https://www.googleapis.com/drive/v3/about' + qs({ fields: 'storageQuota(limit,usage)' }))).storageQuota || {}; return { used: +q.usage || 0, limit: +q.limit || 0 }; },
    async upload(R, { folder: to, name, size, type }, origin) { const f = await inJobs(R, to, true); if (f.mimeType !== FOLDER) throw err('bad'); return session({ name, size, type, parent: f.id }, origin); },
    async list(R, { folder: at, page = '' }) { const f = await inJobs(R, at); return json(DR + qs({ q: `${lit(f.id)} in parents and trashed=false`, fields: 'nextPageToken,files(id,name,mimeType,size,md5Checksum,modifiedTime,webViewLink)', pageSize: 1000, pageToken: str(page, 2000), orderBy: 'name_natural' })); },
    async share(R, { folder: at, on }) {
      const f = await inJobs(R, at); if (f.mimeType !== FOLDER) throw err('bad');
      const L = (await json(`${DR}/${f.id}/permissions` + qs({ fields: 'permissions(id,type,role)', pageSize: 100, ...ALL }))).permissions || [], any = L.filter(p => p.type === 'anyone');
      if (on && !any.length) await send(`${DR}/${f.id}/permissions` + qs({ fields: 'id', ...ALL }), 'POST', { type: 'anyone', role: 'reader' });
      if (!on) for (const p of any) await call(`${DR}/${f.id}/permissions/${ID(p.id)}` + qs(ALL), { method: 'DELETE' });
      await did(R, on ? 'shared job folder' : 'stopped sharing', f, on ? 'anyone with the link' : ''); return { link: f.webViewLink, on: !!on };
    },
    async bin(R, { id }) { const f = await inJobs(R, id, true); await send(`${DR}/${f.id}` + qs({ fields: 'id', ...ALL }), 'PATCH', { trashed: true }); await did(R, 'moved file to the bin', f); return {}; },
  };

  /* ---------- finished photos of a job from AI Studio (26 Dec 2026) ----------
     The Mac names only the job and the photos. Job name, folder and the record on the job (job.ups, see photo-up.js) are the server's: db.desk asks setup-desk-ups.sql, which looks at the login again each time.
     look → start → photo (one-time addresses, the Mac sends each photo straight there) → done. rid = the Mac's own number for one upload; every call may be repeated with it.
     A new upload over a broken-off one goes on with it. "For choosing" is not here: it also fills the couple's gallery, which only the management app can do. */
  const PIC = /\.(jpe?g|png|webp|tiff?|heic|heif)$/i;
  const jobOf = async (R, a) => { if (a.kind !== 'finished') throw err('bad', 'kind'); return R.desk.job(ID(a.job)); };
  const rid = a => { if (!/^[0-9A-Za-z-]{8,64}$/.test(a.rid || '')) throw err('bad', 'rid'); return a.rid; };
  const nameOf = J => [J.no, J.name].filter(Boolean).join(' ').replace(/[\\/:*?"<>|]+/g, ' ');
  async function inside(R, at) { const A = []; let page = ''; do { const r = await jobs.list(R, { folder: at, page }); A.push(...r.files); page = r.nextPageToken || ''; } while (page); return A.filter(f => f.mimeType !== FOLDER); }
  const brief = u => u ? { st: u.st, n: u.n, by: u.by, ts: u.ts, link: u.link } : null;
  /* photos up to the last Confirm belong to what was looked at and maybe sent */
  const okTill = u => [u, u.prev || {}].map(x => x.okTs || '').concat((Array.isArray(u.log) ? u.log : []).filter(l => l && l.a === 'ok').map(l => l.ts || '')).sort().at(-1);
  const mineNow = async (R, a) => { const J = await jobOf(R, a), u = J.up; if (!u || u.rid !== rid(a)) throw err('gone'); return u; };
  const up = {
    /* for the button and the job cards; does not ask Google */
    async state(R) { const s = await R.desk.state(); return { ...s, on: s.on && !!(await db.link()) }; },
    /* before the person presses Upload: is there an upload already, what is in the folder, is there room. Makes nothing */
    async look(R, a) {
      const J = await jobOf(R, a), last = J.up; let L = [];
      if (last && last.folder) try { L = await inside(R, last.folder); } catch (e) { if (e.code !== 'gone') throw e; }
      return { job: nameOf(J), last: brief(last), files: L.map(f => ({ name: f.name, size: +f.size, md5: f.md5Checksum || '' })), room: await jobs.room(R) };
    },
    async start(R, a) {
      const J = await jobOf(R, a), id = rid(a); if (J.up && J.up.rid === id && J.up.st === 'up') return brief(J.up);
      const f = await jobs.folder(R, { co: 'ccf', job: nameOf(J), kind: 'finished', at: J.at }), L = await inside(R, f.id);
      return brief(await R.desk.save(a.job, id, 'up', { folder: f.id, link: f.link, at: f.job, n: L.length, after: L.reduce((m, x) => x.modifiedTime > m ? x.modifiedTime : m, '') }));
    },
    /* files = up to 50 at a time. Google keeps an address for a week, so the Mac fetches them all at the start and goes on sending while the screen is locked; only done needs the login again */
    async photo(R, a) {
      const u = await mineNow(R, a), W = Array.isArray(a.files) ? a.files : []; if (u.st !== 'up') throw err('gone');
      if (!W.length || W.length > 50 || W.some(f => !f || !PIC.test(f.name || '') || /[\\/\r\n]/.test(f.name) || f.name.length > 200 || !(+f.size > 0))) throw err('bad', 'photo');
      await inJobs(R, u.folder, true); return { files: await each(W, async f => ({ name: f.name, url: (await session({ name: f.name, size: f.size, type: f.type || 'image/jpeg', parent: u.folder }, null)).url })) };
    },
    /* files = every photo of this upload as it is on the Mac. Only when Google has each one whole does it wait for Confirm; else the names that must be sent again come back */
    async done(R, a) {
      const u = await mineNow(R, a); if (['check', 'ok'].includes(u.st)) return { ...brief(u), missing: [] };
      const W = Array.isArray(a.files) ? a.files : []; if (!W.length || W.length > 10000 || new Set(W.map(f => f && f.name)).size !== W.length || W.some(f => !f || !PIC.test(f.name || '') || !(+f.size > 0) || !/^[0-9a-f]{32}$/i.test(f.md5 || ''))) throw err('bad', 'files');
      const L = await inside(R, u.folder), by = new Map(); for (const h of L) by.set(h.name, [...(by.get(h.name) || []), h]);
      const missing = [], old = [];
      for (const f of W) { const H = by.get(f.name) || [], good = H.filter(h => +h.size === +f.size && h.md5Checksum === f.md5.toLowerCase()); if (!good.length) missing.push(f.name); else old.push(...H.filter(h => h !== good[0])); }
      if (missing.length) return { ...brief(u), missing };
      /* the changed photo is there, so the one it replaces and doubles from a repeated send go to the bin */
      await each(old, async h => { try { await jobs.bin(R, { id: h.id }); } catch (e) { if (e.code !== 'gone') throw e; } }, 3);
      await jobs.share(R, { folder: u.folder, on: true });
      const N = L.filter(h => !old.includes(h));
      return { ...brief(await R.desk.save(a.job, a.rid, 'check', { n: N.length, bytes: N.reduce((s, h) => s + +h.size, 0), add: N.filter(h => h.modifiedTime > (u.after || '')).length })), missing: [] };
    },
    /* photos turned down in AI Studio after they went up: to Google's bin (30 days). The same rule as Take back in photo-up.js: before Confirm by the person who uploaded, what was confirmed only by the owner.
       A photo that is not exactly the one named stays and comes back in left. The folder never becomes empty this way: that is Take back. May be repeated */
    async bin(R, a) {
      const J = await jobOf(R, a), u = J.up, W = Array.isArray(a.files) ? a.files : []; if (!u || !u.folder) throw err('gone');
      if (!W.length || W.length > 200 || W.some(f => !f || typeof f.name !== 'string' || !(+f.size > 0) || !/^[0-9a-f]{32}$/i.test(f.md5 || ''))) throw err('bad', 'files');
      if (!R.owner) { if (u.st === 'ok') throw err('confirmed'); if (u.by !== R.who.sid) throw err('rights'); }
      const same = (h, f) => h.name === f.name && +h.size === +f.size && h.md5Checksum === f.md5.toLowerCase(), till = R.owner ? '' : okTill(u), L = await inside(R, u.folder), hit = L.filter(h => h.modifiedTime > till && W.some(f => same(h, f)));
      const N = L.filter(h => !hit.includes(h)); if (hit.length && !N.length) throw err('bad', 'empty');
      const was = (await json(DR + qs({ q: `${lit(ID(u.folder))} in parents and trashed=true`, fields: 'files(id,name,size,md5Checksum)', pageSize: 1000 }))).files;
      await each(hit, async h => { try { await jobs.bin(R, { id: h.id }); } catch (e) { if (e.code !== 'gone') throw e; } }, 3);
      const names = [...new Set(W.map(f => f.name))], out = names.filter(n => !N.some(h => W.some(f => f.name === n && same(h, f))) && W.some(f => f.name === n && [...hit, ...was].some(h => same(h, f))));
      const r = hit.length ? await R.desk.save(a.job, '', 'bin', { folder: u.folder, took: hit.length, names: hit.map(h => h.name).join(', '), n: N.length, bytes: N.reduce((s, h) => s + +h.size, 0), add: N.filter(h => h.modifiedTime > (u.after || '')).length }) : u;
      return { ...brief(r), bin: out, left: names.filter(n => !out.includes(n)) };
    },
  };

  /* ---------- the owner's page ---------- */
  const link = {
    async start(R) { return start(R.who); },
    async end(R) { const l = await db.link(); if (l) { try { await fetch(REVOKE, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'token=' + encodeURIComponent(await open(l.key)) }); } catch (e) { /* the key is thrown away here in any case */ } } memo.pass = null; await db.dropLink(); await db.log({ ...R.who, act: 'disconnected Google', what: office }); return {}; },
    async people() { return { people: await db.people() }; },
    async setPerson(R, p) {
      const row = { co: p.co === 'ccf' ? 'ccf' : 'gd', sid: str(p.sid, 60), mail: low(p.mail), send: !!p.send, files: ['some', 'all'].includes(p.files) ? p.files : '', folders: (Array.isArray(p.folders) ? p.folders : []).slice(0, 30).map(f => ({ id: ID(f.id), name: str(f.name, 150) })), uploads: !!p.uploads };
      if (!row.sid) throw err('bad'); if (row.mail && !okMail(row.mail)) throw err('address');
      /* the main address holds the owner's own mail; another person's address would show their mail to somebody else */
      if (row.mail === office) throw err('ownmail');
      /* the same person can be in both companies' staff lists, so only within one company */
      if (row.mail && (await db.people()).some(x => low(x.mail) === row.mail && x.co === row.co && x.sid !== row.sid)) throw err('taken');
      await db.setPerson(row); await db.log({ ...R.who, act: 'changed rights', what: row.co + '/' + row.sid, to: [row.mail, row.send && 'send', row.files && 'files: ' + row.files, row.uploads && 'uploads'].filter(Boolean).join(', ') || 'nothing' }); return {};
    },
    async log(R, { before }) { return { list: await db.logs(100, before) }; },
  };

  const OPS = { mail, drive, jobs, up, link };
  /* the only way in */
  /* the answers of setup-desk-ups.sql for one login; an {error} becomes the same kind of refusal as everywhere here */
  const deskOf = login => { const ask = async p => { const r = await p; if (!r || r.error) throw err(r && r.error || 'gone'); return r; }; return { job: j => ask(db.deskJob(login, j)), state: () => ask(db.deskState(login)), save: (j, id, st, x) => ask(db.deskSave(login, j, id, st, x)) }; };
  async function run(who, op, args = {}, { origin = '' } = {}) {
    if (!who || !who.ok) throw err('signin');
    const row = who.owner ? null : await db.person(who.co, who.sid);
    const R = { who: { co: who.co, sid: who.sid, name: who.name || '' }, owner: !!who.owner, both: !!who.both, mail: low(row && row.mail), send: !!(row && row.send), files: row && row.files || '', folders: (row && row.folders || []).map(f => f.id), uploads: !!(row && row.uploads) };
    if (op === 'me') { const l = await db.link(); return { linked: !!l, ended: !l && await db.wasLinked(), at: l && l.at || '', owner: R.owner, mail: R.owner ? office : R.mail, send: R.owner || R.send, files: R.owner ? 'all' : R.files, uploads: R.owner || R.uploads, cos: ['ccf', 'gd'].filter(co => mayCo(R, co)), set: !!(env.clientId && env.clientSecret && office) }; }
    const [g, n] = String(op || '').split('.');
    if (!Object.hasOwn(OPS, g) || !Object.hasOwn(OPS[g], n)) throw err('bad', 'unknown request');
    if (g === 'link' && !R.owner) throw err('rights');
    /* AI Studio: photos only through up.*, never the owner's page; a trial key (one person, one job) opens no mail and no files */
    if ((g === 'up') !== !!who.desk && ['up', 'jobs', 'link'].includes(g)) throw err('rights');
    if (who.desk) { if (who.trial && g !== 'up') throw err('trial'); origin = null; if (g === 'up') { if (n !== 'state') needJobs(R); R.desk = deskOf(who.desk); } }
    return OPS[g][n](R, args && typeof args === 'object' ? args : {}, origin);
  }
  return { run, finish };
}
