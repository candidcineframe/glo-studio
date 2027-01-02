// Meta passes a number's messages on only when its WhatsApp account is joined to the app (subscribed_apps). The page in Meta doesn't always do it,
// so the function looks once when it starts and joins it if it is missing. Writes only what happened to the log, never a key.
export async function join({ fetch, token, version, account, business, number, log }) {
  if (!token) return "no key yet";
  const G = "https://graph.facebook.com/" + version + "/", H = { headers: { Authorization: "Bearer " + token } };
  const get = async (p, o) => { const r = await fetch(G + p, { ...H, ...o }), j = await r.json().catch(() => ({})); if (!r.ok) { const e = j.error || {}; throw new Error("Meta " + r.status + " at " + ((o && o.method) || "GET") + " " + p.replace(/\?.*/, "") + " " + [e.code, e.error_subcode, e.message, e.error_user_msg, (e.error_data || {}).details].filter(Boolean).join(" ")); } return j; };
  try {
    const d = (await get("debug_token?input_token=" + encodeURIComponent(token))).data || {}, app = String(d.app_id || "");
    let ids = account ? [account] : [...new Set((d.granular_scopes || []).filter((s) => /^whatsapp_business_(management|messaging)$/.test(s.scope)).flatMap((s) => s.target_ids || []))];
    const say = (t) => { log("join: " + t); return t; };
    // a key for all accounts names none of them: ask Meta for the account, first from the number, then from the system user
    const tried = [];
    const ask = async (p, pick) => { if (ids.length) return; try { ids = (pick(await get(p)) || []).filter(Boolean).map(String); if (!ids.length) tried.push("empty"); } catch (e) { tried.push(String(e.message)); } };
    if (number) await ask(number + "?fields=whatsapp_business_account", (j) => [(j.whatsapp_business_account || {}).id]);
    await ask("me/assigned_whatsapp_business_accounts?fields=id", (j) => (j.data || []).map((x) => x.id));
    if (business) await ask(business + "/owned_whatsapp_business_accounts?fields=id", (j) => (j.data || []).map((x) => x.id));
    // only the account that holds our own number, never the one Meta made for testing
    if (number && ids.length > 1) { const own = []; for (const id of ids) try { if (((await get(id + "/phone_numbers?fields=id")).data || []).some((x) => String(x.id) === String(number))) own.push(id); } catch (e) { tried.push(String(e.message)); } if (!own.length) tried.push(ids.length + " accounts, none with our number"); ids = own; }   // an account of the WhatsApp Business phone app answers "not supported": passed over
    if (!ids.length) return say("no WhatsApp account found for the key; scopes " + (d.scopes || []).join(",") + "; expires " + d.expires_at + "; tried " + tried.join(" | "));
    const done = [];
    for (const id of ids) {
      let has = false; try { has = ((await get(id + "/subscribed_apps")).data || []).some((x) => String((x.whatsapp_business_api_data || {}).id) === app); } catch (e) { log("join: " + e.message); }
      if (number) {   // never join an account that doesn't hold our own number
        const n = (await get(id + "/phone_numbers?fields=id,status,platform_type,code_verification_status")).data || [], mine = n.find((x) => String(x.id) === String(number));
        if (!mine) { done.push("not joined, our number is not in it (" + n.length + " numbers)"); continue; }
        log("join: our number " + JSON.stringify({ ...mine, id: undefined }));
      }
      if (!has) await get(id + "/subscribed_apps", { method: "POST" });
      done.push(has ? "was joined" : "joined now");
    }
    return say(done.join(", ") + "; expires " + d.expires_at);
  } catch (e) { const t = String(e && e.message || e).split(token).join("***"); log("join: " + t); return t; }
}
