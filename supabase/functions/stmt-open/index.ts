// stmt-open: opens locked bank and card statements for GLO Books (26 Dec 2026). The rules are in core.js; this file is the door.
// Called by stmt-lock.js: POST {op, args} with the sign-in of the device. Needs setup-statements.sql and one secret
// (Supabase → Edge Functions → Secrets, made and typed there by the owner, never in a file or a chat):
//   STMT_KEY   32 random bytes in base64 (openssl rand -base64 32); locks the statement passwords in the database.
//              If it is lost or changed, the owner types the statement passwords again.
// Deploy with "Verify JWT" on. Nothing about a request is printed: no password, no file, no line of a statement.
import { createClient } from "npm:@supabase/supabase-js@2.45.4";
import { PDFDocument } from "npm:@cantoo/pdf-lib@2.11.1";
import { extractText, getDocumentProxy } from "npm:unpdf@1.4.0";
import { locker, make } from "./core.js";

const E = (k: string) => (Deno.env.get(k) || "").trim();
const url = E("SUPABASE_URL"), ORIGINS = ["https://candidcineframe.github.io"];
const admin = createClient(url, E("SUPABASE_SERVICE_ROLE_KEY"), { auth: { persistSession: false } });
const must = (r: { data: any; error: any }) => { if (r.error) throw Object.assign(new Error("db"), { code: "busy" }); return r.data; };
const T = (t: string) => admin.from(t);
const db = {
  all: async () => must(await T("stmt_acct").select("*").order("label")) || [],
  put: async (a: any) => { must(await T("stmt_acct").upsert(a)); },
  del: async (id: string) => { must(await T("stmt_acct").delete().eq("id", id)); },
  used: async (id: string) => { must(await T("stmt_acct").update({ used: new Date().toISOString() }).eq("id", id)); },
  log: async (l: any) => { must(await T("stmt_log").insert(l)); },
};
const run = make({
  db, ...locker(E("STMT_KEY")),
  unlock: async (b: Uint8Array, password: string) => { try { return await (await PDFDocument.load(b, { password, updateMetadata: false })).save(); } catch (_) { return null; } },
  text: async (b: Uint8Array) => (await extractText(await getDocumentProxy(b.slice()), { mergePages: true })).text,
});

async function who(auth: string) {
  if (!auth) return null;
  const sb = createClient(url, E("SUPABASE_ANON_KEY"), { global: { headers: { Authorization: auth } }, auth: { persistSession: false } });
  const { data: u } = await sb.auth.getUser(auth.replace(/^Bearer\s+/i, "")); if (!u || !u.user) return null;
  const { data, error } = await sb.rpc("stmt_who"); return error ? null : data;
}
const STATUS: Record<string, number> = { signin: 401, rights: 403, personal: 403, gone: 404, big: 413, busy: 503, setup: 503 };

Deno.serve(async (req) => {
  const o = req.headers.get("Origin") || "";
  const C = { "Access-Control-Allow-Origin": ORIGINS.includes(o) ? o : ORIGINS[0], "Vary": "Origin", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
  const out = (s: number, b: unknown) => new Response(JSON.stringify(b), { status: s, headers: { ...C, "Content-Type": "application/json", "Cache-Control": "no-store" } });
  if (req.method === "OPTIONS") return new Response("ok", { headers: C });
  if (req.method !== "POST") return out(405, { error: "bad" });
  try {
    if (!E("STMT_KEY")) return out(503, { error: "setup" });
    const w = await who(req.headers.get("Authorization") || ""); if (!w) return out(401, { error: "signin" });
    let b: any; try { b = await req.json(); } catch (_) { return out(400, { error: "bad" }); }
    return out(200, await run(w, String(b.op || ""), b.args));
  } catch (e: any) {
    const code = e && e.code && /^[a-z]{2,10}$/.test(e.code) ? e.code : "busy";
    if (code === "busy") console.error("stmt-open failed");
    return out(STATUS[code] || 400, { error: code, ...(e && e.list ? { list: e.list } : {}) });
  }
});
