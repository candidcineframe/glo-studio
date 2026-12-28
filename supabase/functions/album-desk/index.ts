// album-desk: the door for www.candidcineframe.com/albums/ (photographers abroad). The rules are in desk.js.
// POST {op, args}. No sign-in of the office is needed: the visitor's own sign-in is args.t, checked in the database at every call.
// Needs setup-album-desk.sql, setup-office-google.sql and the five secrets of office-google. Deploy with "Verify JWT" off.
import { createClient } from "npm:@supabase/supabase-js@2";
import { make as office } from "../office-google/core.js";
import { make } from "./desk.js";

const E = (k: string) => (Deno.env.get(k) || "").trim();
const ORIGINS = ["https://www.candidcineframe.com", "https://candidcineframe.com", "https://candidcineframe.github.io"];
const admin = createClient(E("SUPABASE_URL"), E("SUPABASE_SERVICE_ROLE_KEY"), { auth: { persistSession: false } });
const raw = (s: string) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
const open = async (s: string) => { const [iv, d] = s.split("."), k = await crypto.subtle.importKey("raw", raw(E("OFFICE_KEY")), "AES-GCM", false, ["decrypt"]); return new TextDecoder().decode(await crypto.subtle.decrypt({ name: "AES-GCM", iv: raw(iv) }, k, raw(d))); };
const T = (t: string) => admin.from(t), busy = () => Object.assign(new Error("busy"), { code: "busy" });
/* this function may only use the connection, never make or end it */
const core = office({
  env: { mail: E("OFFICE_MAIL"), clientId: E("GOOGLE_CLIENT_ID"), clientSecret: E("GOOGLE_CLIENT_SECRET"), redirect: "", origins: ORIGINS },
  db: {
    link: async () => { const r = await T("office_link").select("*").eq("id", 1).maybeSingle(); if (r.error) throw busy(); return r.data && r.data.key ? r.data : null; },
    ended: async () => { await T("office_link").update({ key: null }).eq("id", 1); },
    person: async () => ({ uploads: true }),
    log: async (l: any) => { await T("office_log").insert({ co: "ccf", sid: "customer", act: l.act, what: (l.what || "").slice(0, 300), to: "" }); },
  },
  seal: async () => { throw busy(); }, open, fetch: (u: string, o: any) => fetch(u, o),
});
const JOBS = ["jobs.folder", "jobs.share", "jobs.list", "jobs.upload", "jobs.room"];
const desk = make({
  sql: async (act: string, args: unknown, ip: string) => { const { data, error } = await admin.rpc("album_do", { p_act: act, p: args, p_ip: ip }); if (error) { console.error("album_do", act, error.message); throw busy(); } return data; },
  google: (op: string, args: unknown, origin = "") => { if (!JOBS.includes(op)) throw busy(); return core.run({ co: "ccf", sid: "customer", name: "Customer", owner: false, ok: true }, op, args, { origin }); },
});
const mark = async (s: string) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s + E("OFFICE_KEY"))))].slice(0, 12).map((x) => x.toString(16).padStart(2, "0")).join("");

Deno.serve(async (req) => {
  const o = req.headers.get("Origin") || "", C = { "Access-Control-Allow-Origin": ORIGINS.includes(o) ? o : ORIGINS[0], "Vary": "Origin", "Access-Control-Allow-Headers": "content-type, apikey, authorization", "Access-Control-Allow-Methods": "POST, OPTIONS" };
  const out = (s: number, b: unknown) => new Response(JSON.stringify(b), { status: s, headers: { ...C, "Content-Type": "application/json", "Cache-Control": "no-store" } });
  if (req.method === "OPTIONS") return new Response("ok", { headers: C });
  if (req.method !== "POST") return out(405, { error: "bad" });
  if (+(req.headers.get("Content-Length") || 0) > 300000) return out(413, { error: "bad" });
  try {
    const { op, args } = await req.json();
    return out(200, await desk.run(op, args, { origin: o, ip: await mark((req.headers.get("x-forwarded-for") || "").split(",")[0].trim()) }));
  } catch (e: any) {
    if (!e.code) console.error("album-desk", e.message);
    /* a fault of the office account is not the visitor's business */
    const c = ["unlinked", "ended", "setup", "rights", "no", "top"].includes(e.code) ? "room" : e.code || "busy";
    return out(c === "signin" ? 401 : c === "busy" || c === "net" ? 503 : 400, { error: c });
  }
});
