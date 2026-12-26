// The rules of GLO DIGITAL's WhatsApp, without anything of the server, so tests/whatsapp.mjs can run them in Node.
const te = new TextEncoder();
const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
/* only Meta knows the app secret: a message without its right signature is refused */
export async function signed(raw, header, secret) {
  if (!secret || !/^sha256=[0-9a-f]{64}$/.test(header || "")) return false;
  const k = await crypto.subtle.importKey("raw", te.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const a = hex(await crypto.subtle.sign("HMAC", k, raw)), b = header.slice(7); let d = 0;
  for (let i = 0; i < 64; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
const FILES = ["image", "document", "audio", "video", "sticker"];
/* what Meta sends -> what the database keeps; anything for another number (numId) is left out */
export function read(body, numId) {
  const msgs = [], states = [];
  for (const e of body?.entry || []) for (const c of e.changes || []) {
    const v = c.value || {}; if (c.field !== "messages" || !numId || v.metadata?.phone_number_id !== numId) continue;
    const names = Object.fromEntries((v.contacts || []).map((x) => [x.wa_id, x.profile?.name || ""]));
    for (const m of v.messages || []) {
      if (!m.id || !/^\d{6,20}$/.test(m.from || "") || m.type === "reaction") continue;
      const f = FILES.includes(m.type) ? m[m.type] || {} : null, l = m.location, r = m.interactive?.button_reply || m.interactive?.list_reply;
      const text = f ? f.caption : m.text?.body ?? m.button?.text ?? r?.title ?? (l ? `https://maps.google.com/?q=${+l.latitude},${+l.longitude}` : "");
      msgs.push({ wid: m.id, phone: m.from, name: names[m.from] || "", ts: String(m.timestamp || ""), kind: f || m.type === "text" ? m.type : l ? "location" : text ? "text" : "other", body: text || "", media: f?.id || null, mime: f?.mime_type || null, fname: f?.filename || null });
    }
    for (const s of v.statuses || []) if (["sent", "delivered", "read", "failed"].includes(s.status)) states.push({ wid: s.id, status: s.status, err: s.errors?.[0]?.title || null });
  }
  return { msgs, states };
}
export const ext = (mime) => ({ "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "application/pdf": "pdf", "audio/ogg": "ogg", "audio/mpeg": "mp3", "audio/mp4": "m4a", "video/mp4": "mp4" })[String(mime || "").split(";")[0]] || "bin";

/* after 24 hours only wording that Meta has approved: these names and texts are made in Meta (WhatsApp Manager, Message templates, category Utility),
   once in English and once in Tamil. The same texts stand in wa.js. */
export const READY = {
  order_ready: { en: "Your order is ready. You can collect it at the shop. GLO DIGITAL", ta: "உங்கள் ஆர்டர் தயார். கடைக்கு வந்து பெற்றுக்கொள்ளலாம். GLO DIGITAL" },
  order_question: { en: "We have a question about your order. Please reply here. GLO DIGITAL", ta: "உங்கள் ஆர்டர் பற்றி ஒரு கேள்வி உள்ளது. இங்கே பதில் அனுப்பவும். GLO DIGITAL" },
};

/* d = { env, db(act, arg), who(auth, phone), fetch, put(path, blob, mime), link(path, name) } */
export function make(d) {
  const G = "https://graph.facebook.com/" + d.env.version, H = { authorization: "Bearer " + d.env.token };
  async function pull(list) {   // photos and papers are copied into our own private store, because Meta keeps them only a few days
    for (const m of list) try {
      const r = await d.fetch(`${G}/${m.media}?phone_number_id=${d.env.numId}`, { headers: H }); if (!r.ok) throw new Error("media " + r.status);
      const j = await r.json(), u = new URL(j.url); if (u.protocol !== "https:" || !/(^|\.)(fbsbx\.com|facebook\.com|fbcdn\.net|whatsapp\.net)$/.test(u.hostname)) throw new Error("media address");
      const f = await d.fetch(j.url, { headers: H }); if (!f.ok) throw new Error("file " + f.status);
      const path = `${m.phone}/${m.id}.${ext(m.mime)}`; await d.put(path, await f.blob(), String(m.mime || "application/octet-stream").split(";")[0]); await d.db("file", { id: m.id, path });
    } catch (e) { d.log(String(e.message)); }
  }
  async function out(phone, sid, body, msg) {
    const { id } = await d.db("new", { phone, body, sid });
    let r, j; try { r = await d.fetch(`${G}/${d.env.numId}/messages`, { method: "POST", headers: { ...H, "content-type": "application/json" }, body: JSON.stringify({ messaging_product: "whatsapp", recipient_type: "individual", to: phone, ...msg }) }); j = await r.json(); } catch { r = null; }
    const wid = j?.messages?.[0]?.id;
    if (!r?.ok || !wid) { await d.db("failed", { id, err: r ? j?.error?.message || "Meta " + r.status : "No answer from Meta, check before sending again" }); return { status: 502, error: r ? "failed" : "unsure", id }; }
    await d.db("sent", { id, wid }); return { status: 200, id };
  }
  return {
    hook: async (raw, sig) => {
      if (!await signed(raw, sig, d.env.secret)) return { status: 401 };
      const { msgs, states } = read(JSON.parse(new TextDecoder().decode(raw)), d.env.numId);
      for (const m of msgs) await d.db("in", m);
      for (const s of states) await d.db("status", s);
      return { status: 200, after: msgs.some((m) => m.media) ? async () => pull(await d.db("need")) : null };
    },
    send: async (auth, a) => {
      const body = String(a.body || "").trim(), phone = String(a.phone || ""); if (!body || body.length > 4096) return { status: 400, error: "text" };
      const p = await d.who(auth, phone); if (!p) return { status: 403, error: "rights" };
      if (!p.open) return { status: 409, error: "closed" };   // more than 24 hours since the customer wrote: Meta allows only approved wording
      return out(phone, p.sid, body, { type: "text", text: { body, preview_url: false } });
    },
    ready: async (auth, a) => {
      const phone = String(a.phone || ""), T = Object.hasOwn(READY, a.key) ? READY[a.key] : null, lang = a.lang === "ta" ? "ta" : "en"; if (!T) return { status: 400, error: "text" };
      const p = await d.who(auth, phone); if (!p) return { status: 403, error: "rights" };
      return out(phone, p.sid, T[lang], { type: "template", template: { name: a.key, language: { code: lang } } });
    },
    file: async (auth, a) => {
      let m = await d.db("path", { id: String(+a.id || 0) }); if (!m || !await d.who(auth, m.phone)) return { status: 403, error: "rights" };
      if (!m.path) { await pull(await d.db("need", { id: String(+a.id) })); m = await d.db("path", { id: String(+a.id) }); }
      return m.path ? { status: 200, url: await d.link(m.path, m.fname) } : { status: 404, error: "gone" };
    },
  };
}
