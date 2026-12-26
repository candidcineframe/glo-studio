/* stmt-open, the rules (26 Dec 2026, owner's wish: locked bank and card statements open without typing the password every time).
   The owner types the password of each account once; it is locked and kept on the server. A statement is unlocked here and only the opened
   statement goes back. No password ever leaves this file again: not to a browser, not into an error, not into the log.
   No network, database or secret of its own: index.ts hands them in, tests/stmt-open.mjs and the test copy hand in made-up ones.

   who   {co, sid, name, owner, level, ok} found by index.ts from the sign-in and the PIN, never from what the browser says
   acct  {id, label, bank, last4, kind:'bank'|'card', co:'gd'|'ccf'|'me', keys:[locked passwords, newest first], at, used}
         co 'me' = the owner's own: nobody else may open it or even see that it is in the list */
const err = (code, more) => Object.assign(new Error(code), { code }, more);
const enc = new TextEncoder(), MAX = 12 * 1048576, KEEP = 4;
export const b64 = u => { let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); };
export const unb = s => Uint8Array.from(atob(String(s || '')), c => c.charCodeAt(0));
const str = (s, n) => String(s ?? '').replace(/[\r\n]+/g, ' ').trim().slice(0, n);

/* does an account or card number that ends in these four digits stand in the statement? "4000 12XX XXXX 1234", "001020039212" */
export function hasNo(text, last4) {
  const t = String(text || '').replace(/([\dXx*•])[ -]+(?=[\dXx*•])/g, '$1');
  return (t.match(/[\dXx*•]{8,}/g) || []).some(x => x.endsWith(last4) && /\d{4}$/.test(x));
}

export function make({ db, seal, open, unlock, text }) {
  const show = a => ({ id: a.id, label: a.label, bank: a.bank, last4: a.last4, kind: a.kind, co: a.co, keys: a.keys.length, at: a.at, used: a.used || null });
  const mine = who => a => who.owner || a.co !== 'me';
  const need = who => { if (!who || !who.ok) throw err('signin'); if (!who.owner && who.level !== 'manager') throw err('rights'); };
  const boss = who => { need(who); if (!who.owner) throw err('rights'); };

  const ops = {
    async me(who) { need(who); return { owner: !!who.owner, list: (await db.all()).filter(mine(who)).map(show) }; },

    /* a new account, or changes to one. pass left empty = the password stays as it is */
    async save(who, a) {
      boss(who);
      const L = await db.all(), was = a.id ? L.find(x => x.id === a.id) : null;
      if (a.id && !was) throw err('gone');
      const n = { id: was ? was.id : crypto.randomUUID(), label: str(a.label, 60), bank: str(a.bank, 40), last4: String(a.last4 || '').replace(/\D/g, ''), kind: a.kind === 'card' ? 'card' : 'bank', co: ['gd', 'ccf', 'me'].includes(a.co) ? a.co : '', keys: was ? [...was.keys] : [], at: was ? was.at : null, used: was ? was.used : null };
      const pass = String(a.pass || '');
      if (!n.label || n.last4.length !== 4 || !n.co) throw err('fill');
      if (!pass && !n.keys.length) throw err('nopass');
      if (pass.length > 200) throw err('fill');
      if (L.some(x => x.id !== n.id && x.last4 === n.last4 && x.bank.toLowerCase() === n.bank.toLowerCase())) throw err('twice');
      if (pass) { n.keys = [await seal(pass, n.id), ...n.keys].slice(0, KEEP); n.at = new Date().toISOString(); n.used = null; }
      await db.put(n); await db.log({ sid: who.sid, act: was ? (pass ? 'new password' : 'changed') : 'added', acct: n.id });
      return show(n);
    },

    async remove(who, a) { boss(who); const x = (await db.all()).find(y => y.id === a.id); if (!x) throw err('gone'); await db.del(x.id); await db.log({ sid: who.sid, act: 'removed', acct: x.id }); return { ok: true }; },

    /* pdf (base64) → the opened statement. acct = the owner's choice when two accounts share a password */
    async open(who, a) {
      need(who);
      if (typeof a.pdf !== 'string' || a.pdf.length > MAX * 1.4) throw err('big');
      let bytes; try { bytes = unb(a.pdf); } catch (e) { throw err('file'); }
      if (!/%PDF-/.test(new TextDecoder('latin1').decode(bytes.subarray(0, 1024)))) throw err('file');
      const hit = [];let lost = 0;
      const tried = new Map();   // the same password on several cards is tried once
      for (const x of await db.all()) for (let i = 0; i < x.keys.length; i++) {
        let pass; try { pass = await open(x.keys[i], x.id); } catch (e) { lost++; continue; }
        if (!tried.has(pass)) tried.set(pass, await unlock(bytes, pass));
        if (tried.get(pass)) { hit.push({ x, old: i > 0, out: tried.get(pass) }); break; }
      }
      if (!hit.length) throw err(lost ? 'key' : 'locked');
      const t = await text(hit[0].out).catch(() => ''), named = hit.filter(h => hasNo(t, h.x.last4));
      let L = named.length ? named : hit;
      /* somebody else than the owner: only when it is certain that it is a company's statement */
      if (!who.owner && L.some(h => h.x.co === 'me')) throw err('personal');
      if (a.acct) L = L.filter(h => h.x.id === a.acct);
      if (!L.length) throw err('locked');
      if (L.length > 1) throw err('pick', { list: L.map(h => show(h.x)) });
      const h = L[0]; await db.used(h.x.id); await db.log({ sid: who.sid, act: 'opened', acct: h.x.id });
      return { acct: { id: h.x.id, label: h.x.label, bank: h.x.bank, last4: h.x.last4, kind: h.x.kind, co: h.x.co }, sure: !!named.length, old: h.old, pdf: b64(h.out) };
    },
  };
  return async (who, op, args) => { if (!Object.hasOwn(ops, op)) throw err('bad'); return ops[op](who, args && typeof args === 'object' ? args : {}); };
}

/* the lock: AES-GCM with a key that is a secret of the function; the account's id is part of the lock, so a locked password can't be moved to another account */
export function locker(key64) {
  const key = () => crypto.subtle.importKey('raw', unb(key64), 'AES-GCM', false, ['encrypt', 'decrypt']);
  return {
    seal: async (s, id) => { const iv = crypto.getRandomValues(new Uint8Array(12)); return b64(iv) + '.' + b64(new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv, additionalData: enc.encode(id) }, await key(), enc.encode(s)))); },
    open: async (s, id) => { const [iv, d] = s.split('.'); return new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb(iv), additionalData: enc.encode(id) }, await key(), unb(d))); },
  };
}
