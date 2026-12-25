// office-google — the office mail and files for the app, with only the PIN (25 Dec 2026). The rules are in core.js; this file is the door.
// Called by office-link.js: POST {op, args} with the sign-in of the device. AI Studio: POST {op, args, desk: {k, tok}} (setup-desk-ups.sql). Google sends the owner's browser back with GET ?code&state.
// Needs setup-office-google.sql and these secrets (Supabase → Edge Functions → Secrets, typed there by the owner, never in a file or a chat):
//   GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET  the Web client in the company's own Google project (sign-in screen on Internal)
//   OFFICE_MAIL                             the one mailbox that may be connected
//   OFFICE_KEY                              32 random bytes in base64; locks Google's key in the database (openssl rand -base64 32)
//   OFFICE_APP                              where the app opens, e.g. https://candidcineframe.github.io/glo-studio/ ; more upload pages after a comma
// Deploy with "Verify JWT" off: Google's way back has no sign-in. Every POST is checked here.
import { createClient } from "npm:@supabase/supabase-js@2";
import { make } from "./core.js";

const E = (k: string) => (Deno.env.get(k) || "").trim();
const url = E("SUPABASE_URL"), APPS = E("OFFICE_APP").split(",").map((x) => x.trim()).filter(Boolean), ORIGINS = APPS.map((x) => new URL(x).origin);
const admin = createClient(url, E("SUPABASE_SERVICE_ROLE_KEY"), { auth: { persistSession: false } });
const cors = (o: string) => ({
  "Access-Control-Allow-Origin": ORIGINS.includes(o) ? o : ORIGINS[0] || "null", "Vary": "Origin",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Expose-Headers": "x-file-name",
});

/* Google's key is locked with AES-GCM; the lock's key is a secret of this function, not in the database */
const raw = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0)), txt = (u: Uint8Array) => btoa(String.fromCharCode(...u));
const lock = () => crypto.subtle.importKey("raw", raw(E("OFFICE_KEY")), "AES-GCM", false, ["encrypt", "decrypt"]);
const seal = async (s: string) => { const iv = crypto.getRandomValues(new Uint8Array(12)); return txt(iv) + "." + txt(new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await lock(), new TextEncoder().encode(s)))); };
const open = async (s: string) => { const [iv, d] = s.split("."); return new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: raw(iv) }, await lock(), raw(d))); };

const must = (r: { data: any; error: any }) => { if (r.error) throw Object.assign(new Error(r.error.message), { code: "busy" }); return r.data; };
const T = (t: string) => admin.from(t);
const db = {
  link: async () => { const r = must(await T("office_link").select("*").eq("id", 1).maybeSingle()); return r && r.key ? r : null; },
  wasLinked: async () => !!(must(await T("office_link").select("id").eq("id", 1).maybeSingle())),
  saveLink: async (l: any) => { must(await T("office_link").upsert({ id: 1, ...l, at: new Date().toISOString() })); },
  ended: async () => { must(await T("office_link").update({ key: null }).eq("id", 1)); },
  dropLink: async () => { must(await T("office_link").delete().eq("id", 1)); },
  putState: async (s: any) => { must(await T("office_state").delete().lt("till", Date.now())); must(await T("office_state").insert(s)); },
  takeState: async (state: string) => { const r = must(await T("office_state").delete().eq("state", state).select()); return r && r[0] || null; },
  person: async (co: string, sid: string) => must(await T("office_people").select("*").eq("co", co).eq("sid", sid).maybeSingle()),
  people: async () => must(await T("office_people").select("*")) || [],
  setPerson: async (p: any) => { must(await T("office_people").upsert({ ...p, at: new Date().toISOString() })); },
  log: async (l: any) => { const r = await T("office_log").insert({ co: l.co, sid: l.sid, act: l.act, what: (l.what || "").slice(0, 300), to: (l.to || "").slice(0, 500) }); if (r.error) console.error("log", r.error.message); },
  deskJob: async (l: any, job: string) => must(await admin.rpc("desk_up_job", { k: l.k, tok: l.tok, p_job: job })),
  deskState: async (l: any) => must(await admin.rpc("desk_up_state", { k: l.k, tok: l.tok })),
  deskSave: async (l: any, job: string, rid: string, st: string, x: any) => must(await admin.rpc("desk_up_save", { k: l.k, tok: l.tok, p_job: job, p_rid: rid, p_st: st, p_x: x })),
  sent: async (w: any) => must(await T("office_sent").select("*").eq("co", w.co).eq("sid", w.sid).eq("rid", w.rid).maybeSingle()),
  /* old = the time the row was last touched when it was read, null = there was none; only one of two requests at the same moment gets true */
  sentClaim: async (r: any, old: number | null) => {
    if (old == null) { must(await T("office_sent").delete().lt("at", Date.now() - 7 * 864e5)); return !!must(await T("office_sent").upsert(r, { onConflict: "co,sid,rid", ignoreDuplicates: true }).select("rid")).length; }
    return !!must(await T("office_sent").update(r).eq("co", r.co).eq("sid", r.sid).eq("rid", r.rid).eq("at", old).neq("st", "sent").select("rid")).length;
  },
  sentSet: async (w: any, at: number | null, x: any) => { let q = T("office_sent").update(x).eq("co", w.co).eq("sid", w.sid).eq("rid", w.rid); if (at != null) q = q.eq("at", at).eq("st", "busy"); must(await q); },
  sentDrop: async (w: any, at: number) => { must(await T("office_sent").delete().eq("co", w.co).eq("sid", w.sid).eq("rid", w.rid).eq("at", at).eq("st", "busy")); },
  logs: async (n: number, before?: string) => { let q = T("office_log").select("*").order("ts", { ascending: false }).limit(n); if (before) q = q.lt("ts", before); return must(await q) || []; },
};
const core = make({
  env: { mail: E("OFFICE_MAIL"), clientId: E("GOOGLE_CLIENT_ID"), clientSecret: E("GOOGLE_CLIENT_SECRET"), redirect: `${url}/functions/v1/office-google`, origins: ORIGINS },
  db, seal, open, fetch: (u: string, o: any) => fetch(u, o),
});

/* Who asks. office_who() reads the device's sign-in and the PIN sign-in in the database (setup-office-google.sql). AI Studio has a login of its own,
   see desk() below. The staff link has tokens of its own too: add their check here, the rules in core.js stay the same. */
async function who(auth: string) {
  if (!auth) return null;
  const sb = createClient(url, E("SUPABASE_ANON_KEY"), { global: { headers: { Authorization: auth } }, auth: { persistSession: false } });
  const { data: u } = await sb.auth.getUser(auth.replace(/^Bearer\s+/i, "")); if (!u || !u.user) return null;
  const { data, error } = await sb.rpc("office_who"); if (error) { console.error("office_who", error.message); return null; }
  return data;
}
/* AI Studio: {k, tok} beside op and args, never in the address or a log. Looked up by setup-desk-ups.sql; until that has run, every such call is refused */
async function desk(l: any) {
  if (typeof l.k !== "string" || typeof l.tok !== "string" || l.k.length > 200 || l.tok.length > 200) return null;
  const { data, error } = await admin.rpc("desk_up_who", { k: l.k, tok: l.tok });
  if (error) { console.error("desk_up_who", error.message); return null; }
  if (data.error) throw Object.assign(new Error(data.error), { code: data.error });
  return { ...data, desk: { k: l.k, tok: l.tok } };
}
const STATUS: Record<string, number> = { signin: 401, key: 401, rights: 403, needs: 403, trial: 403, company: 403, off: 403, confirmed: 403, gone: 404, sending: 409, changed: 409 };

Deno.serve(async (req) => {
  const o = req.headers.get("Origin") || "", C = cors(o), out = (s: number, b: unknown) => new Response(JSON.stringify(b), { status: s, headers: { ...C, "Content-Type": "application/json", "Cache-Control": "no-store" } });
  if (req.method === "OPTIONS") return new Response("ok", { headers: C });
  if (req.method === "GET") {
    const q = new URL(req.url).searchParams; let r = "ok";
    try { await core.finish({ code: q.get("code"), state: q.get("state"), error: q.get("error") }); } catch (e: any) { r = e.code || "bad"; if (!e.code) console.error("finish", e.message); }
    return new Response(null, { status: 302, headers: { Location: `${APPS[0]}?google=${r}#settings`, "Referrer-Policy": "no-referrer", "Cache-Control": "no-store" } });
  }
  if (req.method !== "POST") return out(405, { error: "bad" });
  if (+(req.headers.get("Content-Length") || 0) > 26 * 1048576) return out(413, { error: "big" });
  try {
    const { op, args, desk: l } = await req.json(), p = l && typeof l === "object" ? await desk(l) : await who(req.headers.get("Authorization") || ""), r: any = await core.run(p, op, args, { origin: o });
    if (r && r.body !== undefined && r.name) return new Response(r.body, { headers: { ...C, "Content-Type": "application/octet-stream", "x-file-name": encodeURIComponent(r.name), "Cache-Control": "no-store" } });
    return out(200, r);
  } catch (e: any) { if (!e.code) console.error("office-google", e.message); return out(STATUS[e.code] || 400, { error: e.code || "bad", mail: e.mail, wait: e.wait }); }
});
