/* CCF Shoot on GitHub + Supabase.
   The app was written for a Claude artifact database (window.claude.use('db')).
   This file gives it the same database calls, kept in the shared Supabase "docs" table
   under co/ccf/shoot/<collection>/<id>, so it works on any phone signed in to GLO Studio. */
(function () {
  const CFG = window.GLO_CONFIG || {};
  const BASE = 'co/ccf/shoot/';
  const sb = window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseKey, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storageKey: 'glo-auth', lock: async (_n, _t, fn) => await fn() }
  });
  window.__sb = sb;
  let session = null;
  const subs = {}; // coll -> { rows: Map(id -> data), cbs: [] }
  let channel = null;

  const snapOf = (rows, opts) => {
    let list = [...rows].map(([id, d]) => ({ id, d }));
    if (opts && opts.order) {
      const { f, dir } = opts.order;
      list.sort((a, b) => { const x = a.d[f], y = b.d[f]; return (x < y ? -1 : x > y ? 1 : 0) * (dir === 'desc' ? -1 : 1) });
    }
    if (opts && opts.limit) list = list.slice(0, opts.limit);
    return { docs: list.map(x => ({ id: x.id, exists: true, data: () => JSON.parse(JSON.stringify(x.d)) })), metadata: { fromCache: false }, size: list.length, empty: !list.length };
  };
  const emit = coll => { const s = subs[coll]; if (!s) return; for (const c of s.cbs) { try { c.cb(snapOf(s.rows, c.opts)) } catch (e) { console.warn(e) } } };

  async function load(coll) {
    const s = subs[coll]; const full = BASE + coll;
    for (let from = 0; ; from += 1000) {
      const { data, error } = await sb.from('docs').select('path,data').eq('coll', full).range(from, from + 999);
      if (error) { s.cbs.forEach(c => c.err && c.err(error)); return }
      for (const r of data) s.rows.set(r.path.split('/').pop(), r.data);
      if (data.length < 1000) break;
    }
    s.loaded = true; emit(coll);
  }
  function startRealtime() {
    if (channel) return;
    channel = sb.channel('shoot-docs').on('postgres_changes', { event: '*', schema: 'public', table: 'docs' }, p => {
      const path = (p.new && p.new.path) || (p.old && p.old.path); if (!path || !path.startsWith(BASE)) return;
      const rest = path.slice(BASE.length), i = rest.indexOf('/'); if (i < 0) return;
      const coll = rest.slice(0, i), id = rest.slice(i + 1), s = subs[coll]; if (!s) return;
      if (p.eventType === 'DELETE') s.rows.delete(id); else s.rows.set(id, p.new.data);
      emit(coll);
    }).subscribe(st => { if (st === 'SUBSCRIBED') for (const c in subs) load(c) });
    // Coming back to the app after the phone slept: reload so nothing is missed.
    document.addEventListener('visibilitychange', () => { if (!document.hidden) for (const c in subs) load(c) });
  }

  async function write(coll, id, data) {
    const path = BASE + coll + '/' + id;
    const { error } = await sb.from('docs').upsert({ path, coll: BASE + coll, data, ts: typeof data.ts === 'string' ? data.ts : null, updated_at: new Date().toISOString() });
    if (error) { const e = new Error(error.message); e.code = /row-level|permission/i.test(error.message) ? 'permission_denied' : error.code; throw e }
    if (subs[coll]) { subs[coll].rows.set(id, data); emit(coll) }
  }
  async function del(coll, id) {
    const { error } = await sb.from('docs').delete().eq('path', BASE + coll + '/' + id);
    if (error) throw new Error(error.message);
    if (subs[coll]) { subs[coll].rows.delete(id); emit(coll) }
  }
  async function read(coll, id) {
    const { data, error } = await sb.from('docs').select('data').eq('path', BASE + coll + '/' + id).maybeSingle();
    if (error) throw new Error(error.message);
    return { id, exists: !!data, data: () => (data ? data.data : undefined) };
  }

  function docRef(coll, id) {
    return {
      id,
      set: d => write(coll, id, JSON.parse(JSON.stringify(d))),
      update: async d => { const g = await read(coll, id); return write(coll, id, Object.assign({}, g.data() || {}, d)) },
      delete: () => del(coll, id),
      get: () => read(coll, id),
      acquire: async () => ({ acquired: false }) // the old "export my own source" helper is not needed here
    };
  }
  function query(coll, opts) {
    return {
      orderBy: (f, dir) => query(coll, Object.assign({}, opts, { order: { f, dir } })),
      limit: n => query(coll, Object.assign({}, opts, { limit: n })),
      where: () => query(coll, opts),
      doc: id => docRef(coll, id || (Date.now().toString(36) + Math.random().toString(36).slice(2, 8))),
      add: async d => { const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 8); await write(coll, id, d); return { id } },
      onSnapshot(cb, err) {
        const s = subs[coll] || (subs[coll] = { rows: new Map(), cbs: [], loaded: false });
        const entry = { cb, err, opts }; s.cbs.push(entry);
        if (s.loaded) setTimeout(() => cb(snapOf(s.rows, opts)), 0); else if (s.cbs.length === 1) load(coll);
        startRealtime();
        return () => { s.cbs = s.cbs.filter(x => x !== entry) };
      }
    };
  }
  const db = {
    collection: name => query(name, {}),
    doc: path => { const i = path.lastIndexOf('/'); return docRef(path.slice(0, i), path.slice(i + 1)) }
  };

  /* ---------- sign-in (same account as GLO Studio on this phone) ---------- */
  function signInScreen() {
    const w = document.createElement('div');
    w.id = 'sbSignIn';
    w.innerHTML = `<style>#sbSignIn{position:fixed;inset:0;z-index:99999;background:#f5f5f7;display:flex;align-items:center;justify-content:center;padding:20px;font-family:-apple-system,BlinkMacSystemFont,Inter,sans-serif}
#sbSignIn .c{background:#fff;border-radius:18px;box-shadow:0 4px 24px rgba(0,0,0,.08);padding:26px;max-width:380px;width:100%}
#sbSignIn h1{font-size:22px;margin:0 0 6px}#sbSignIn p{color:#6e6e73;font-size:14px;line-height:1.5;margin:6px 0}
#sbSignIn label{display:block;font-size:13px;font-weight:600;margin-top:12px}
#sbSignIn input{width:100%;box-sizing:border-box;font-size:17px;padding:12px;border:1px solid #d2d2d7;border-radius:10px;margin-top:6px}
#sbSignIn button{width:100%;margin-top:16px;font-size:17px;font-weight:600;padding:14px;border:0;border-radius:12px;background:#0071e3;color:#fff}
#sbSignIn .lnk{background:none;color:#0071e3;font-weight:500;margin-top:8px;padding:6px}#sbSignIn .err{color:#d70015;font-weight:600}</style>
<div class="c"><h1>CCF Shoot</h1><p>Sign in once on this phone — the same email and password as GLO Studio. சாதனத்தில் ஒருமுறை உள்நுழையுங்கள் (GLO Studio போலவே).</p>
<form id="sbF"><label>Email<input id="sbE" type="email" autocomplete="username" required></label>
<label>Password<input id="sbP" type="password" autocomplete="current-password" required></label>
<p id="sbM"></p><button>Sign in</button><button type="button" class="lnk" id="sbForgot">Forgot password?</button></form></div>`;
    document.body.appendChild(w);
    const m = w.querySelector('#sbM');
    w.querySelector('#sbF').onsubmit = async e => {
      e.preventDefault(); const b = e.target.querySelector('button'); b.disabled = true; b.textContent = 'Signing in…';
      const { error } = await sb.auth.signInWithPassword({ email: w.querySelector('#sbE').value.trim(), password: w.querySelector('#sbP').value });
      if (error) { b.disabled = false; b.textContent = 'Sign in'; m.className = 'err'; m.textContent = 'Wrong email or password.'; return }
      location.reload();
    };
    w.querySelector('#sbForgot').onclick = async () => {
      const em = w.querySelector('#sbE').value.trim(); if (!em) { m.className = 'err'; m.textContent = 'Type the email first.'; return }
      const { error } = await sb.auth.resetPasswordForEmail(em, { redirectTo: new URL('../reset.html', location.href).href });
      m.className = error ? 'err' : ''; m.textContent = error ? 'Could not send: ' + error.message : 'Reset email sent. Open it on this phone.';
    };
  }

  /* ---------- one-time copy of the old artifact's data (owner only) ---------- */
  async function seedOnce() {
    try {
      const g = await read('meta', 'seed'); if (g.exists) return;
      const k = await sb.from('docs').select('data').eq('path', 'co/ccf/cfg/shootseed').maybeSingle();
      if (!k.data || !k.data.data || !k.data.data.key) return;
      const enc = await (await fetch('seed.enc?v=1')).arrayBuffer();
      const raw = Uint8Array.from(atob(k.data.data.key), c => c.charCodeAt(0));
      const key = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['decrypt']);
      const buf = new Uint8Array(enc), iv = buf.slice(0, 12), body = buf.slice(12);
      const rows = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, body)));
      for (let i = 0; i < rows.length; i += 50) {
        const part = rows.slice(i, i + 50).map(r => ({ path: BASE + r.c + '/' + r.id, coll: BASE + r.c, data: r.d, ts: null, updated_at: new Date().toISOString() }));
        const { error } = await sb.from('docs').upsert(part, { onConflict: 'path', ignoreDuplicates: true }); if (error) { console.warn(error); return }
      }
      await write('meta', 'seed', { at: new Date().toISOString(), n: rows.length });
      for (const c in subs) load(c);
    } catch (e) { console.warn('seed', e) }
  }

  const ready = (async () => {
    try { session = (await sb.auth.getSession()).data.session } catch (e) { session = null }
    if (!session) { if (document.body) signInScreen(); else document.addEventListener('DOMContentLoaded', signInScreen); return false }
    seedOnce();
    return true;
  })();

  window.claude = {
    use: async cap => {
      const ok = await ready;
      if (!ok) return null;
      if (cap === 'db') return db;
      if (cap === 'user') return { id: async () => session.user.id, email: async () => session.user.email };
      return null; // desktop, dictation, tts, downloads: not on GitHub
    }
  };
  window.CCFShoot = { signOut: async () => { await sb.auth.signOut(); location.reload() } };
})();
