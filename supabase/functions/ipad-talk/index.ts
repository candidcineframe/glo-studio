// ipad-talk: Claude talks with the customer on the counter iPad (HANDOVER.md, rule 36). The rules are in core.mjs, what Claude is told is in ipad/talk-core.js.
// Called by ipad/talk-live.js. The iPad has no sign-in: its own key is checked by kiosk_ipad(), which also gives the price list. Deploy with Verify JWT off.
// Off until the owner switches it on in GLO Books (co/gd/cfg/settings, ipad.talk.on). The day's money and the questions Claude could not answer stand in co/gd/live/ipadtalk. What customers say is kept nowhere.
// Needs the secret ANTHROPIC_API_KEY (Supabase, Edge Functions, Secrets), the same one as doc-read.
// Better ears and voice (Microsoft Speech, free plan F0): the secret AZURE_SPEECH_KEY; AZURE_SPEECH_REGION only if it is not southeastasia. Without them the iPad uses its own.
// Deployed as one line, pinned to a commit of this repository: import "https://raw.githubusercontent.com/candidcineframe/glo-studio/<commit>/supabase/functions/ipad-talk/index.ts";
import Anthropic from "npm:@anthropic-ai/sdk";
import { createClient } from "npm:@supabase/supabase-js@2";
import "../../../ipad/talk-core.js";
import { handle, MINMAX, speech } from "./core.mjs";

const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const out = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });
const url = Deno.env.get("SUPABASE_URL")!, opt = { auth: { persistSession: false, autoRefreshToken: false } };
const sb = createClient(url, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, opt), pub = createClient(url, Deno.env.get("SUPABASE_ANON_KEY")!, opt);
const key = Deno.env.get("ANTHROPIC_API_KEY") || "", BOOK = "co/gd/live/ipadtalk";

const data = async (path: string) => { const { data: r, error } = await sb.from("docs").select("data").eq("path", path).maybeSingle(); if (error) throw new Error("database"); return r ? r.data : null; };
const times: Record<string, number[]> = {};
const menus = new Map<string, { t: number; m: any }>();
const deps = {
  now: () => Date.now(), ready: !!key, speech: speech(Deno.env.get("AZURE_SPEECH_KEY") || "", Deno.env.get("AZURE_SPEECH_REGION") || "southeastasia", fetch), core: (globalThis as any).TALKCORE,
  later: (p: Promise<unknown>) => (globalThis as any).EdgeRuntime.waitUntil(p),
  many: (k = "say") => { const n = Date.now(), L = times[k] = (times[k] || []).filter((t) => n - t < 60000); L.push(n); return L.length > MINMAX * (k === "say" ? 1 : 3); },
  settings: () => data("co/gd/cfg/settings"),
  // checked again every minute, so a disconnected iPad stops soon
  menu: async (k: string) => { const c = menus.get(k); if (c && Date.now() - c.t < 60000) return c.m; const { data: m, error } = await pub.rpc("kiosk_ipad", { p_key: k, p_act: "menu", p_arg: {} }); if (error) throw new Error("database"); if (m && m.items) { if (menus.size > 20) menus.clear(); menus.set(k, { t: Date.now(), m }); } return m; },
  book: () => data(BOOK),
  // the only record the server may write, and only through this function (setup-ipad-talk.sql)
  keep: async (b: any, rev: number | null) => { const { data: r, error } = await sb.rpc("ipad_talk_keep", { p_data: b, p_rev: rev }); if (error) throw new Error("book: " + error.message); return r === true; },
  ask: async (system: string, messages: any[]) => {
    const client = new Anthropic({ apiKey: key, timeout: 30000, maxRetries: 0 }), t = Date.now(), last = messages[messages.length - 1];
    const params: any = {
      model: "claude-opus-5-6", max_tokens: 3000,
      // the price list and the shop's answers stay the same all day: kept for an hour, so only the first customer pays for reading them
      system: [{ type: "text", text: system, cache_control: { type: "ephemeral", ttl: "1h" } }],
      messages: [...messages.slice(0, -1), { role: last.role, content: [{ type: "text", text: last.content, cache_control: { type: "ephemeral" } }] }],
      output_config: { effort: "low" },   // a customer stands there and waits
      betas: ["server-side-fallback-2026-07-01"], fallbacks: "default",
    };
    const r: any = await client.beta.messages.create(params);
    return { text: (r.content || []).filter((b: any) => b.type === "text").map((b: any) => b.text).join(""), usage: r.usage, model: r.model, stop: r.stop_reason, ms: Date.now() - t };
  },
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return out(405, { error: "POST only" });
  let body: any;
  try { const t = await req.text(); if (t.length > 700000) return out(413, { error: "big" }); body = JSON.parse(t); if (t.length > 200000 && body?.act !== "hear") return out(413, { error: "big" }); } catch { return out(400, { error: "bad json" }); }
  try { const [s, b] = await handle(body, deps); return out(s, b); } catch (e) { console.error("ipad-talk", String((e as any)?.message || e).slice(0, 200)); return out(502, { error: "no answer" }); }
});
