// The rules of Candid Cine Frame's WhatsApp, without anything of the server, so tests/ccf-whatsapp.mjs can run them in Node.
// signed, read and ext are the same plain helpers as in GLO DIGITAL's function (../whatsapp/core.mjs goes along when this is deployed). No data, key or table is shared.
import { signed, read, ext } from "../whatsapp/core.mjs";
export const PLAN = "https://www.candidcineframe.com/plan/";
export const LINK = `Vanakkam! Thank you for contacting Candid Cine Frame. Start planning your day here: ${PLAN}\n\nChoose what you need, and Vasanth will contact you personally.`;
/* more than 24 hours after they wrote, so Meta has to approve it: name plan_reminder, English, category Marketing (Meta charges a small amount for each) */
export const REMIND = `Vanakkam! Just a gentle reminder from Candid Cine Frame. Your planning link is ready whenever you are: ${PLAN}\n\nReply here if you have a question.`;
export const wanted = [{ name: "plan_reminder", language: "en", category: "MARKETING", components: [{ type: "BODY", text: REMIND }] }];

/* d = { env, db(act, arg), who(auth, phone), fetch, put(path, blob, mime), link(path, name), log } */
export function make(d) {
  const G = "https://graph.facebook.com/" + d.env.version, H = { authorization: "Bearer " + d.env.token };
  async function pull(list) {   // photos are copied into our own private store, because Meta keeps them only a few days
    for (const m of list) try {
      const r = await d.fetch(`${G}/${m.media}?phone_number_id=${d.env.numId}`, { headers: H }); if (!r.ok) throw new Error("media " + r.status);
      const j = await r.json(), u = new URL(j.url); if (u.protocol !== "https:" || !/(^|\.)(fbsbx\.com|facebook\.com|fbcdn\.net|whatsapp\.net)$/.test(u.hostname)) throw new Error("media address");
      const f = await d.fetch(j.url, { headers: H }); if (!f.ok) throw new Error("file " + f.status);
      const path = `${m.phone}/${m.id}.${ext(m.mime)}`; await d.put(path, await f.blob(), String(m.mime || "application/octet-stream").split(";")[0]); await d.db("file", { id: m.id, path });
    } catch (e) { d.log(String(e.message)); }
  }
  async function out(phone, body, msg, auto) {
    const { id } = await d.db("new", { phone, body, auto }); if (!id) return { status: 409, error: "again" };   // this automatic message has already gone to them
    let r, j; try { r = await d.fetch(`${G}/${d.env.numId}/messages`, { method: "POST", headers: { ...H, "content-type": "application/json" }, body: JSON.stringify({ messaging_product: "whatsapp", recipient_type: "individual", to: phone, ...msg }) }); j = await r.json(); } catch { r = null; }
    const wid = j?.messages?.[0]?.id;
    if (!r?.ok || !wid) { await d.db("failed", { id, err: r ? j?.error?.message || "Meta " + r.status : "No answer from Meta, check before sending again" }); return { status: 502, error: r ? "failed" : "unsure", id }; }
    await d.db("sent", { id, wid }); return { status: 200, id };
  }
  return {
    hook: async (raw, sig) => {
      if (!await signed(raw, sig, d.env.secret)) return { status: 401 };
      const { msgs, states } = read(JSON.parse(new TextDecoder().decode(raw)), d.env.numId), link = [];
      for (const m of msgs) if ((await d.db("in", m))?.link) link.push(m.phone);   // the database decides who is a new inquiry
      for (const s of states) await d.db("status", s);
      const media = msgs.some((m) => m.media);
      return { status: 200, after: link.length || media ? async () => { for (const p of link) await out(p, LINK, { type: "text", text: { body: LINK, preview_url: true } }, "link"); if (media) await pull(await d.db("need")); } : null };
    },
    send: async (auth, a) => {
      const body = String(a.body || "").trim(), phone = String(a.phone || ""); if (!body || body.length > 4096) return { status: 400, error: "text" };
      const p = await d.who(auth, phone); if (!p) return { status: 403, error: "rights" };
      if (!p.open) return { status: 409, error: "closed" };   // more than 24 hours since they wrote: Meta allows only approved wording
      return out(phone, body, { type: "text", text: { body, preview_url: /https?:\/\//.test(body) } });
    },
    /* the database wakes this every hour; anybody may knock, because only the people the database picks get it, and each once */
    due: async () => {
      for (const p of await d.db("due") || []) try { await out(p, REMIND, { type: "template", template: { name: "plan_reminder", language: { code: "en" } } }, "remind"); } catch (e) { d.log("due " + String(e.message)); }
      return { status: 200 };
    },
    file: async (auth, a) => {
      let m = await d.db("path", { id: String(+a.id || 0) }); if (!m || !await d.who(auth, m.phone)) return { status: 403, error: "rights" };
      if (!m.path) { await pull(await d.db("need", { id: String(+a.id) })); m = await d.db("path", { id: String(+a.id) }); }
      return m.path ? { status: 200, url: await d.link(m.path, m.fname) } : { status: 404, error: "gone" };
    },
  };
}
