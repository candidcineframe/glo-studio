// staff-ice: tells a staff phone which helpers it may use for a voice call (setup-staff-calls.sql, staff/calls.js).
// Without secrets it gives only Cloudflare's free "what is my address" helper: enough on most Wi-Fi, often not on mobile data.
// With the secrets TURN_KEY_ID and TURN_KEY_TOKEN (Cloudflare, Realtime, TURN) it also gives a relay for that one phone, valid for 4 hours.
// The secrets stay here. A phone gets one only after staff_call() says it is a known phone with its PIN typed. Deploy with "Verify JWT" OFF.
const URL_ = Deno.env.get("SUPABASE_URL")!;
const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "content-type, apikey", "access-control-allow-methods": "POST, OPTIONS" };
const STUN = [{ urls: "stun:stun.cloudflare.com:3478" }];
const out = (x: unknown, status = 200) => Response.json(x, { status, headers: cors });

Deno.serve(async (q) => {
  if (q.method === "OPTIONS") return new Response(null, { headers: cors });
  try {
    const apikey = q.headers.get("apikey") || "", { token } = await q.json();
    const r = await fetch(URL_ + "/rest/v1/rpc/staff_call", { method: "POST", headers: { apikey, "content-type": "application/json" }, body: JSON.stringify({ p_token: String(token || ""), p_act: "may" }) });
    if (!r.ok || !(await r.json()).ok) return out({ error: "phone" }, 403);
    const id = Deno.env.get("TURN_KEY_ID"), key = Deno.env.get("TURN_KEY_TOKEN");
    if (!id || !key) return out({ iceServers: STUN });
    const t = await fetch(`https://rtc.live.cloudflare.com/v1/turn/keys/${id}/credentials/generate-ice-servers`, { method: "POST", signal: AbortSignal.timeout(5000), headers: { authorization: "Bearer " + key, "content-type": "application/json" }, body: '{"ttl":14400}' });
    if (!t.ok) { console.error("turn", t.status); return out({ iceServers: STUN }); }
    // browsers block port 53, asking it only makes the start of a call slower
    const list = [(await t.json()).iceServers].flat().map((x: { urls: string | string[] }) => ({ ...x, urls: [x.urls].flat().filter((u) => !/:53(\?|$)/.test(u)) })).filter((x) => x.urls.length);
    return out({ iceServers: list.length ? list : STUN });
  } catch (e) {
    console.error(String(e));
    return out({ iceServers: STUN });
  }
});
