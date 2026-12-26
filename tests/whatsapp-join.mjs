import { join } from "../supabase/functions/whatsapp/join.mjs";
let bad = 0; const ok = (n, c) => { console.log(c ? "ok  " : "BAD ", n); if (!c) bad++; };
const run = async (subs, scopes, fail) => { const calls = [], logs = [];
  const fetch = async (u, o = {}) => { calls.push((o.method || "GET") + " " + u.replace(/\?.*/, "").split("/").slice(4).join("/")); const R = (b, s = 200) => ({ ok: s < 400, status: s, json: async () => b });
    if (fail) return R({ error: { code: 190, message: "bad key TOK" } }, 401);
    return R(u.includes("debug_token") ? { data: { app_id: "9", expires_at: 0, granular_scopes: scopes } } : (o.method === "POST" ? { success: true } : { data: subs })); };
  return { r: await join({ fetch, token: "TOK", version: "v26.0", account: "", log: (t) => logs.push(t) }), calls, logs }; };
const S = [{ scope: "whatsapp_business_management", target_ids: ["77"] }, { scope: "whatsapp_business_messaging", target_ids: ["77"] }];
let x = await run([], S); ok("joins when missing, once", x.calls.filter((c) => c === "POST 77/subscribed_apps").length === 1);
x = await run([{ whatsapp_business_api_data: { id: "9" } }], S); ok("already joined: changes nothing", !x.calls.some((c) => c.startsWith("POST")));
x = await run([], []); ok("no account: says so, changes nothing", /no WhatsApp account/.test(x.r) && !x.calls.some((c) => c.startsWith("POST")));
{ const calls = [], R = (b) => ({ ok: true, status: 200, json: async () => b });
  const fetch = async (u, o = {}) => { calls.push((o.method || "GET") + " " + u); return R(u.includes("debug_token") ? { data: { app_id: "9", granular_scopes: [] } } : u.includes("me/assigned") ? { data: [{ id: "1" }, { id: "77" }] } : u.includes("/phone_numbers") ? { data: [{ id: u.includes("/77/") ? "55" : "3" }] } : u.includes("/subscribed_apps") ? { data: [] } : {}); };
  await join({ fetch, token: "TOK", version: "v26.0", account: "", number: "55", log: () => 0 });
  const before = calls.length, r = await join({ fetch, token: "TOK", version: "v26.0", account: "1", number: "55", log: () => 0 }); ok("a wrong account is never joined", /not in it/.test(r) && !calls.slice(before).some((c) => c.startsWith("POST")));
  const p = calls.filter((c) => c.startsWith("POST")); ok("a key for all accounts: joins only the account with our number", p.length === 1 && p[0].includes("/77/")); }
x = await run([], S, 1); ok("a refused key is logged without the key", /190/.test(x.logs[0]) && !x.logs[0].includes("TOK"));
ok("no key: does nothing", await join({ token: "" }) === "no key yet");
process.exit(bad ? 1 : 0);
