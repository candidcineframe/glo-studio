// whatsapp: GLO DIGITAL's own WhatsApp number (Meta, WhatsApp Business Platform). The rules are in core.mjs; this file is the door.
// Meta calls it: GET = the check when the address is saved, POST with x-hub-signature-256 = messages and ticks. GLO Books calls it: POST {op, args} with the sign-in of the device.
// Needs setup-whatsapp.sql and these secrets (Supabase > Edge Functions > Secrets, typed there by the owner, never in a file or a chat):
//   WA_TOKEN    the lasting key of Meta's system user     WA_SECRET   the app's secret     WA_VERIFY   a word of our own, the same one typed in Meta
//   WA_NUMBER   the number's ID in Meta (not the phone number)     WA_VERSION   optional, e.g. v26.0     WA_ACCOUNT   optional, the WhatsApp account's ID, only if the key doesn't tell it, and for templates.mjs     WA_BUSINESS   optional, the business portfolio's ID, to look the account up
// Deploy with "Verify JWT" off: Meta has no sign-in. Everything is checked here.
import { createClient } from "npm:@supabase/supabase-js@2";
import { make } from "./core.mjs";
import { join } from "./join.mjs";
import { templates } from "./templates.mjs";
const E = (k: string) => (Deno.env.get(k) || "").trim(), url = E("SUPABASE_URL"), ORIGIN = "https://candidcineframe.github.io";
const admin = createClient(url, E("SUPABASE_SERVICE_ROLE_KEY"), { auth: { persistSession: false } });
// asked with the sign-in of the device, so the database decides who may
const ask = async (auth: string, fn: string, args: Record<string, string>) => {
  if (!auth) return null; const sb = createClient(url, E("SUPABASE_ANON_KEY"), { global: { headers: { Authorization: auth } }, auth: { persistSession: false } });
  const { data, error } = await sb.rpc(fn, args); return error ? null : data; };
const core = make({
  env: { token: E("WA_TOKEN"), secret: E("WA_SECRET"), numId: E("WA_NUMBER"), version: E("WA_VERSION") || "v26.0" }, fetch, log: (t: string) => console.error("whatsapp", t),
  db: async (act: string, arg: unknown = {}) => { const { data, error } = await admin.rpc("wa_server", { p_act: act, p_arg: arg }); if (error) throw new Error(act + " " + error.message); return data; },
  who: (auth: string, phone: string) => ask(auth, "wa_may", { p_phone: phone }),
  bill: (auth: string, id: string) => ask(auth, "wa_bill", { p_order: id }),
  feed: async (token: string, fb: string) => { const { data, error } = await admin.rpc("feedback_wa_may", { p_token: token, p_fb: fb }); return error ? null : data; },   // the staff app has no sign-in, only its own secret and the PIN
  put: async (path: string, b: Blob, mime: string) => { const { error } = await admin.storage.from("whatsapp").upload(path, b, { contentType: mime, upsert: true }); if (error) throw error; },
  id: () => crypto.randomUUID(),
  door: async (path: string) => { const { data, error } = await admin.storage.from("whatsapp").createSignedUploadUrl(path); if (error) throw error; return data.token; },
  link: async (path: string, name?: string, seconds = 300) => { const { data, error } = await admin.storage.from("whatsapp").createSignedUrl(path, seconds, name ? { download: name } : {}); if (error) throw error; return data.signedUrl; },
});
// @ts-ignore: EdgeRuntime is Supabase's own
if (E("WA_TOKEN")) EdgeRuntime.waitUntil((async () => { const meta = { fetch, token: E("WA_TOKEN"), version: E("WA_VERSION") || "v26.0", account: E("WA_ACCOUNT"), log: (t: string) => console.log("whatsapp", t) };
  await join({ ...meta, business: E("WA_BUSINESS"), number: E("WA_NUMBER") }); await templates(meta); })());
const C = { "Access-Control-Allow-Origin": ORIGIN, "Vary": "Origin", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
Deno.serve(async (req) => {
  const out = (s: number, b: unknown) => new Response(JSON.stringify(b), { status: s, headers: { ...C, "Content-Type": "application/json", "Cache-Control": "no-store" } });
  if (req.method === "OPTIONS") return new Response("ok", { headers: C });
  if (req.method === "GET") {
    const q = new URL(req.url).searchParams, ok = E("WA_VERIFY") && q.get("hub.mode") === "subscribe" && q.get("hub.verify_token") === E("WA_VERIFY");
    if (!ok && q.has("hub.verify_token")) { const w = E("WA_VERIFY"), g = q.get("hub.verify_token") || ""; console.error("whatsapp", "the word from Meta is not WA_VERIFY", JSON.stringify({ saved: w.length, got: g.length, sameWithoutCase: w.toLowerCase() === g.trim().toLowerCase(), number: E("WA_NUMBER").length, secret: E("WA_SECRET").length })); }   // lengths only, never the word
    return new Response(ok ? q.get("hub.challenge") || "" : "no", { status: ok ? 200 : 403, headers: { "Content-Type": "text/plain" } });
  }
  if (req.method !== "POST") return out(405, { error: "bad" });
  if (+(req.headers.get("Content-Length") || 0) > 3 * 1048576) return out(413, { error: "big" });
  try {
    const sig = req.headers.get("x-hub-signature-256");
    if (sig) {
      const r = await core.hook(new Uint8Array(await req.arrayBuffer()), sig);
      // @ts-ignore: EdgeRuntime is Supabase's own; Meta gets its answer at once, the photos are fetched after it
      if (r.after) EdgeRuntime.waitUntil(r.after());
      return out(r.status, {});
    }
    const { op, args } = await req.json(), a = req.headers.get("Authorization") || "";
    const r: any = op === "send" ? await core.send(a, args || {}) : op === "borders" ? await core.borders(a, args || {}) : op === "upload" ? await core.upload(a, args || {}) : op === "photo" ? await core.photo(a, args || {}) : op === "ready" ? await core.ready(a, args || {}) : op === "feedback" ? await core.feedback(args || {}) : op === "store" ? await core.store() : op === "bill" ? await core.bill(a, args || {}) : op === "file" ? await core.file(a, args || {}) : { status: 400, error: "bad" };
    return out(r.status, r);
  } catch (e) { console.error("whatsapp", String(e)); return out(500, { error: "failed" }); }   // Meta tries again later
});
