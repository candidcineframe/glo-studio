// ccf-whatsapp: Candid Cine Frame's own WhatsApp number, 0701 6000 29 (Meta, WhatsApp Business Platform). The rules are in core.mjs; this file is the door.
// Apart from GLO DIGITAL's function `whatsapp`: own keys, own tables (cw_*), own private bucket. Needs setup-ccf-whatsapp.sql and these secrets, typed by the owner into Supabase, never in a file or a chat:
//   CCF_WA_TOKEN  the lasting key of Meta's system user    CCF_WA_SECRET  the app's secret    CCF_WA_VERIFY  a word of our own, the same one typed in Meta
//   CCF_WA_NUMBER  the number's ID in Meta (not the phone number)    CCF_WA_ACCOUNT  the WhatsApp account's ID    CCF_WA_VERSION  optional, e.g. v26.0
// Deploy with "Verify JWT" off, together with ../whatsapp/core.mjs and ../whatsapp/join.mjs: Meta has no sign-in. Everything is checked here.
import { createClient } from "npm:@supabase/supabase-js@2";
import { make, wanted } from "./core.mjs";
import { join } from "../whatsapp/join.mjs";
const E = (k: string) => (Deno.env.get(k) || "").trim(), url = E("SUPABASE_URL"), ORIGIN = "https://candidcineframe.github.io", version = E("CCF_WA_VERSION") || "v26.0", token = E("CCF_WA_TOKEN"), account = E("CCF_WA_ACCOUNT");
const admin = createClient(url, E("SUPABASE_SERVICE_ROLE_KEY"), { auth: { persistSession: false } }), box = admin.storage.from("ccf-whatsapp");
const core = make({
  env: { token, secret: E("CCF_WA_SECRET"), numId: E("CCF_WA_NUMBER"), version }, fetch, log: (t: string) => console.error("ccf-whatsapp", t),
  db: async (act: string, arg: unknown = {}) => { const { data, error } = await admin.rpc("cw_server", { p_act: act, p_arg: arg }); if (error) throw new Error(act + " " + error.message); return data; },
  // asked with the sign-in of the device, so the database decides: only the owner with his PIN
  who: async (auth: string, phone: string) => { if (!auth) return null; const sb = createClient(url, E("SUPABASE_ANON_KEY"), { global: { headers: { Authorization: auth } }, auth: { persistSession: false } });
    const { data, error } = await sb.rpc("cw_may", { p_phone: phone }); return error ? null : data; },
  put: async (path: string, b: Blob, mime: string) => { const { error } = await box.upload(path, b, { contentType: mime, upsert: true }); if (error) throw error; },
  link: async (path: string, name?: string) => { const { data, error } = await box.createSignedUrl(path, 300, name ? { download: name } : {}); if (error) throw error; return data.signedUrl; },
});
/* hands in the reminder's wording once; never changes or deletes one */
async function templates() {
  if (!account) return; const u = `https://graph.facebook.com/${version}/${account}/message_templates`, headers = { Authorization: "Bearer " + token, "Content-Type": "application/json" };
  const have = (await (await fetch(u + "?fields=name,language,status,category&limit=200", { headers })).json()).data || [];
  for (const w of wanted) { const h = have.find((x: any) => x.name === w.name && x.language === w.language); if (h) { console.log("ccf-whatsapp", "template", w.name, h.status, h.category); continue; }
    const r = await fetch(u, { method: "POST", headers, body: JSON.stringify(w) }), j = await r.json(); console.log("ccf-whatsapp", "template", w.name, r.ok ? "handed in" : "refused", j.status || j.error?.error_user_msg || j.error?.message); }
}
// @ts-ignore: EdgeRuntime is Supabase's own
if (token) EdgeRuntime.waitUntil((async () => { try { await join({ fetch, token, version, account, business: "", number: E("CCF_WA_NUMBER"), log: (t: string) => console.log("ccf-whatsapp", t) }); await templates(); } catch (e) { console.error("ccf-whatsapp", String(e).split(token).join("***")); } })());
const C = { "Access-Control-Allow-Origin": ORIGIN, "Vary": "Origin", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
Deno.serve(async (req) => {
  const out = (s: number, b: unknown) => new Response(JSON.stringify(b), { status: s, headers: { ...C, "Content-Type": "application/json", "Cache-Control": "no-store" } });
  if (req.method === "OPTIONS") return new Response("ok", { headers: C });
  if (req.method === "GET") { const q = new URL(req.url).searchParams, ok = E("CCF_WA_VERIFY") && q.get("hub.mode") === "subscribe" && q.get("hub.verify_token") === E("CCF_WA_VERIFY");
    return new Response(ok ? q.get("hub.challenge") || "" : "no", { status: ok ? 200 : 403, headers: { "Content-Type": "text/plain" } }); }
  if (req.method !== "POST") return out(405, { error: "bad" });
  if (+(req.headers.get("Content-Length") || 0) > 3 * 1048576) return out(413, { error: "big" });
  try {
    const sig = req.headers.get("x-hub-signature-256");
    if (sig) { const r = await core.hook(new Uint8Array(await req.arrayBuffer()), sig);
      // @ts-ignore: Meta gets its answer at once, the link goes out right after it
      if (r.after) EdgeRuntime.waitUntil(r.after()); return out(r.status, {}); }
    const { op, args } = await req.json(), a = req.headers.get("Authorization") || "";
    const r: any = op === "send" ? await core.send(a, args || {}) : op === "file" ? await core.file(a, args || {}) : op === "due" ? await core.due() : { status: 400, error: "bad" };
    return out(r.status, r);
  } catch (e) { console.error("ccf-whatsapp", String(e)); return out(500, { error: "failed" }); }   // Meta tries again later
});
