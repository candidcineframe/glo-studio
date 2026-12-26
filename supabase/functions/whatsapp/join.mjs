// Meta passes a number's messages on only when its WhatsApp account is joined to the app (subscribed_apps). The page in Meta doesn't always do it,
// so the function looks once when it starts and joins it if it is missing. Writes only what happened to the log, never a key.
export async function join({ fetch, token, version, account, log }) {
  if (!token) return "no key yet";
  const G = "https://graph.facebook.com/" + version + "/", H = { headers: { Authorization: "Bearer " + token } };
  const get = async (p, o) => { const r = await fetch(G + p, { ...H, ...o }), j = await r.json().catch(() => ({})); if (!r.ok) throw new Error("Meta " + r.status + " " + ((j.error && (j.error.code + " " + j.error.message)) || "")); return j; };
  try {
    const d = (await get("debug_token?input_token=" + encodeURIComponent(token))).data || {}, app = String(d.app_id || "");
    const ids = account ? [account] : [...new Set((d.granular_scopes || []).filter((s) => /^whatsapp_business_(management|messaging)$/.test(s.scope)).flatMap((s) => s.target_ids || []))];
    const say = (t) => { log("join: " + t); return t; };
    if (!ids.length) return say("no WhatsApp account found for the key; scopes " + (d.scopes || []).join(",") + "; expires " + d.expires_at);
    const done = [];
    for (const id of ids) {
      const has = ((await get(id + "/subscribed_apps")).data || []).some((x) => String((x.whatsapp_business_api_data || {}).id) === app);
      if (!has) await get(id + "/subscribed_apps", { method: "POST" });
      done.push(has ? "was joined" : "joined now");
    }
    return say(done.join(", ") + "; expires " + d.expires_at);
  } catch (e) { const t = String(e && e.message || e).split(token).join("***"); log("join: " + t); return t; }
}
