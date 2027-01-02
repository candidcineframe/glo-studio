// Plain helpers for what Meta sends: the same text as in ../whatsapp/core.mjs (tests/ccf-whatsapp.mjs compares them), copied so the two functions share nothing.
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
