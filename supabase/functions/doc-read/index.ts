// doc-read — reads one document dropped in the 📥 Inbox (GLO Studio) with Claude and says what it is.
// Called by inbox-tools.js:  Store.sb.functions.invoke('doc-read', {body:{path, type, name, hints}})
//   path  = storage path in bucket "files" (the part after "sb:")
//   hints = {suppliers:[names], cats:[expense categories], jobs:["j734 · Name"]} to help matching
// Needs the secret ANTHROPIC_API_KEY (Supabase → Edge Functions → Secrets). Without it, or on any error,
// it answers {error} and the app falls back to the free reader in the browser.
import Anthropic from "npm:@anthropic-ai/sdk";
import { createClient } from "npm:@supabase/supabase-js@2";

const CORS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const out = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { ...CORS, "Content-Type": "application/json" } });

const str = { type: "string" };
const SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["kind", "company", "title", "date", "amount", "supplier", "billNo", "receiptNo", "bank", "acct4", "from", "to", "jobNo", "category", "summary", "confidence"],
  properties: {
    kind: { type: "string", enum: ["bill", "payment_receipt", "bank_statement", "ccf_client_payment", "ccf_job_document", "staff_hr", "other"] },
    company: { type: "string", enum: ["gd", "ccf", "unknown"] },
    title: str, date: str, amount: { type: "number" }, supplier: str, billNo: str, receiptNo: str,
    bank: str, acct4: str, from: str, to: str, jobNo: str, category: str, summary: str,
    confidence: { type: "string", enum: ["high", "medium", "low"] },
  },
};

const PROMPT = (h: any) => `You file documents for two Sri Lankan businesses owned by one person:
- GLO DIGITAL ("gd"): photo studio, printing, framing, passport/NIC photos, in Jaffna.
- Candid Cine Frame ("ccf"): wedding photography and film company.
Read the attached document and fill every field. Use "" (or 0 for amount) when a field is not on it. Never invent values.
kind:
- bill = a supplier bill / invoice / utility bill that the business must pay or has paid.
- payment_receipt = proof that the business PAID someone (bank transfer receipt, deposit slip, cash receipt from a supplier).
- bank_statement = a bank account statement covering a period.
- ccf_client_payment = a wedding client's payment slip or transfer to Candid Cine Frame (advance, balance).
- ccf_job_document = anything else for a wedding job: invitation, contract, timings, quotation.
- staff_hr = staff documents: leave letter, ID copy, CV, salary or EPF/ETF paper.
- other = anything else.
date = the document's own date as YYYY-MM-DD. amount = the total in rupees (number only).
supplier = who issued the bill or who was paid; use the exact name from this list if it matches: ${(h.suppliers || []).slice(0, 200).join("; ") || "(none)"}.
category = for a bill, the best match from: ${(h.cats || []).join("; ") || "(none)"}.
billNo = invoice/bill number. receiptNo = receipt, reference or transaction number.
bank, acct4 = bank name and ONLY the last 4 digits of the account. from, to = statement period as YYYY-MM-DD.
jobNo = Candid Cine Frame job number if the document names a client or job from this list (answer only the number): ${(h.jobs || []).slice(0, 150).join("; ") || "(none)"}.
title = a short clear name, e.g. "Lakdam bill 1234 · Rs 15,150". summary = one plain English sentence.
confidence = how sure you are of kind and company.`;

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return out(405, { error: "POST only" });
  const auth = req.headers.get("Authorization") || "";
  const url = Deno.env.get("SUPABASE_URL")!, anon = Deno.env.get("SUPABASE_ANON_KEY")!;
  const sb = createClient(url, anon, { global: { headers: { Authorization: auth } } });
  const { data: u } = await sb.auth.getUser(auth.replace(/^Bearer\s+/i, ""));
  if (!u || !u.user) return out(401, { error: "sign in first" });
  const key = Deno.env.get("ANTHROPIC_API_KEY");
  if (!key) return out(503, { error: "no_key" });

  let body: any;
  try { body = await req.json(); } catch { return out(400, { error: "bad json" }); }
  const path = String(body.path || "");
  if (!path || path.includes("..")) return out(400, { error: "path missing" });
  const { data: blob, error } = await sb.storage.from("files").download(path);
  if (error || !blob) return out(404, { error: "file not found: " + (error && error.message) });
  const type = String(body.type || blob.type || "");
  const bytes = new Uint8Array(await blob.arrayBuffer());
  if (bytes.length > 20 * 1024 * 1024) return out(413, { error: "file too large" });

  let doc: any;
  if (/^image\/(jpeg|png|gif|webp)$/.test(type)) doc = { type: "image", source: { type: "base64", media_type: type, data: b64(bytes) } };
  else if (type === "application/pdf") doc = { type: "document", source: { type: "base64", media_type: "application/pdf", data: b64(bytes) } };
  else if (/^text\/|csv/.test(type)) doc = { type: "text", text: "Document text:\n" + new TextDecoder().decode(bytes).slice(0, 200000) };
  else return out(415, { error: "type not supported: " + type });

  const client = new Anthropic({ apiKey: key });
  const params: any = {
    model: "claude-opus-5-5",
    max_tokens: 4000,
    messages: [{ role: "user", content: [doc, { type: "text", text: PROMPT(body.hints || {}) + "\nFile name: " + String(body.name || "") }] }],
    output_config: { effort: "medium", format: { type: "json_schema", schema: SCHEMA } },
  };
  try {
    let r: any;
    try {
      // On a policy decline, let the API retry on a fallback model in the same call.
      r = await client.beta.messages.create({ ...params, betas: ["server-side-fallback-2026-07-01"], fallbacks: "default" });
    } catch (e: any) {
      if (e && e.status === 400) r = await client.messages.create(params); else throw e;
    }
    if (r.stop_reason === "refusal") return out(422, { error: "refused" });
    const t = (r.content || []).find((b: any) => b.type === "text");
    if (!t) return out(502, { error: "no answer" });
    return out(200, { ok: true, reader: "claude", model: r.model, result: JSON.parse(t.text) });
  } catch (e: any) {
    return out(e && e.status === 429 ? 429 : 502, { error: String((e && e.message) || e).slice(0, 300) });
  }
});

function b64(a: Uint8Array) {
  let s = ""; for (let i = 0; i < a.length; i += 0x8000) s += String.fromCharCode(...a.subarray(i, i + 0x8000));
  return btoa(s);
}
