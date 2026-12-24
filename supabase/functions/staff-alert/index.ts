// staff-alert: rings the staff's phones for a new message, an emergency or a leave request while the staff link is closed.
// Called by the database (setup-staff-alerts.sql) after something is saved. It takes no input: it only sends what the database says is waiting,
// so it is harmless if somebody else calls it. Deploy with "Verify JWT" OFF. Needs no secret of its own: on its first run it makes the studio's
// key pair and keeps it in the closed table link_keys.
import { newKeys, send } from "./push.mjs";

const URL_ = Deno.env.get("SUPABASE_URL")!;
const KEY = JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS") || "{}").default || Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
async function db(act: string, arg: unknown = {}) {
  const headers: Record<string, string> = { apikey: KEY, "content-type": "application/json" };
  if (KEY.startsWith("eyJ")) headers.authorization = "Bearer " + KEY; // the older kind of key
  const r = await fetch(URL_ + "/rest/v1/rpc/staff_alert", { method: "POST", headers, body: JSON.stringify({ p_act: act, p_arg: arg }) });
  if (!r.ok) throw new Error(act + " " + r.status);
  return await r.json();
}
Deno.serve(async () => {
  try {
    let keys = await db("keys");
    if (!keys.pub) keys = await db("keys", await newKeys());
    const list = await db("take"), gone: string[] = [];
    let ok = 0;
    await Promise.all(list.map(async (a: { endpoint: string }) => { const r = await send(a, keys); if (r === "ok") ok++; else if (r === "gone") gone.push(a.endpoint); }));
    if (gone.length) await db("gone", { list: gone });
    return Response.json({ ok });
  } catch (e) {
    console.error(String(e));
    return Response.json({ error: "failed" }, { status: 500 });
  }
});
