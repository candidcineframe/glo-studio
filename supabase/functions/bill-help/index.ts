// bill-help: turns a said or typed counter order into lines of a bill, with Claude (HANDOVER.md, rule 35). It saves nothing and makes no bill.
// Called by bill-ai.js: Store.sb.functions.invoke('bill-help', {body:{text, bill:[{id,qty}]}}). The app takes phone numbers, NIC numbers and names out of the text first.
// Needs the secret ANTHROPIC_API_KEY (Supabase, Edge Functions, Secrets), the same one as doc-read. Without it, or on any error, it answers {error} and the app reads the order itself.
// The price list and the owner's switch are read here with the rights of the person who asks, so nobody can use this for anything but this price list. Deploy with Verify JWT off (it checks the sign-in itself).
import Anthropic from "npm:@anthropic-ai/sdk";
import { createClient } from "npm:@supabase/supabase-js@2";
import { clean, MAX_TEXT, SCHEMA, sellable, system, user } from "./core.mjs";

const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const out = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });
// a stuck button or a script can't run up the cost: at most 20 a minute for each sign-in on this instance
const seen = new Map<string, number[]>();
const many = (id: string) => { const n = Date.now(), L = (seen.get(id) || []).filter((t) => n - t < 60000); L.push(n); seen.set(id, L); return L.length > 20; };

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return out(405, { error: "POST only" });
  const auth = req.headers.get("Authorization") || "";
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_ANON_KEY")!, { global: { headers: { Authorization: auth } } });
  const { data: u } = await sb.auth.getUser(auth.replace(/^Bearer\s+/i, ""));
  if (!u || !u.user) return out(401, { error: "sign in first" });
  const key = Deno.env.get("ANTHROPIC_API_KEY");
  if (!key) return out(503, { error: "no_key" });
  if (many(u.user.id)) return out(429, { error: "many" });
  let body: any;
  try { body = await req.json(); } catch { return out(400, { error: "bad json" }); }
  const text = String((body && body.text) || "").trim();
  if (!text || text.length > MAX_TEXT) return out(400, { error: "text" });

  const { data: docs, error } = await sb.from("docs").select("path,data").in("path", ["co/gd/cfg/items", "co/gd/cfg/settings"]);
  if (error) return out(502, { error: "price list" });
  const get = (p: string) => ((docs || []).find((d: any) => d.path === p) || {} as any).data || {};
  if (!(get("co/gd/cfg/settings").billHelp || {}).on) return out(403, { error: "off" });
  const items = (get("co/gd/cfg/items").list || []).filter(sellable);
  if (!items.length) return out(403, { error: "price list" });
  const ids = new Set(items.map((i: any) => i.id));
  const bill = (Array.isArray(body.bill) ? body.bill : []).slice(0, 40).filter((l: any) => l && ids.has(l.id)).map((l: any) => ({ id: l.id, qty: Math.max(1, Math.min(999, Number(l.qty) || 1)) }));

  const params: any = {
    model: "claude-opus-5-6",
    max_tokens: 6000,
    system: [{ type: "text", text: system(items), cache_control: { type: "ephemeral" } }],
    messages: [{ role: "user", content: user(text, bill) }],
    // low: a customer is standing at the counter, and the task is small
    output_config: { effort: "low", format: { type: "json_schema", schema: SCHEMA } },
    // if the first model declines, another one answers in the same call
    betas: ["server-side-fallback-2026-07-01"], fallbacks: "default",
  };
  try {
    const client = new Anthropic({ apiKey: key, timeout: 14000, maxRetries: 0 });
    const r: any = await client.beta.messages.create(params);
    if (r.stop_reason !== "end_turn") return out(502, { error: String(r.stop_reason) });
    const t = (r.content || []).filter((b: any) => b.type === "text").pop();
    if (!t) return out(502, { error: "no answer" });
    return out(200, { ok: true, result: clean(JSON.parse(t.text), items) });
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) return out(429, { error: "busy" });
    if (e instanceof Anthropic.APIError) return out(502, { error: `claude ${e.status || "no answer"}` });
    return out(502, { error: "answer not readable" });
  }
});
