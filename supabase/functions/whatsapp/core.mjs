// The rules of GLO DIGITAL's WhatsApp, without anything of the server, so tests/whatsapp.mjs can run them in Node.
import { feedback } from "./feedback.mjs";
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
  first_contact: { en: "Thank you for contacting us. Please reply here, so that we can help you with your photo, print or frame. GLO DIGITAL", ta: "எங்களைத் தொடர்பு கொண்டதற்கு நன்றி. உங்கள் புகைப்படம், பிரிண்ட் அல்லது பிரேம் பற்றி உதவ, இங்கே பதில் அனுப்பவும். GLO DIGITAL" },
  order_question: { en: "We have a question about your order. Please reply here. GLO DIGITAL", ta: "உங்கள் ஆர்டர் பற்றி ஒரு கேள்வி உள்ளது. இங்கே பதில் அனுப்பவும். GLO DIGITAL" },
};

/* the bill, sent by itself after it is made. Always approved wording, so it also reaches a customer who has never written. In Meta: name bill_receipt, category Utility. */
export const BILL = {
  en: "Thank you for your order at GLO DIGITAL.\n\nOrder number: *{{1}}*\nItems: {{2}}\n\nTotal: *{{3}}*\nPaid: {{4}}\nReady by: {{5}}\n\n{{6}}\n\nPlease tell us your order number when you collect.",
  ta: "GLO DIGITAL-இல் ஆர்டர் செய்ததற்கு நன்றி.\n\nஆர்டர் எண்: *{{1}}*\nபொருட்கள்: {{2}}\n\nமொத்தம்: *{{3}}*\nசெலுத்தியது: {{4}}\nதயாராகும் நேரம்: {{5}}\n\n{{6}}\n\nஎடுக்க வரும்போது உங்கள் ஆர்டர் எண்ணைக் கூறவும்.",
};
/* the online store (OG- orders): after the order the bank details, or, while a price is missing, only that we send the price; later that it is ready. English, like the store. */
export const STORE = {
  store_bank: "Thank you for your online order at GLO DIGITAL.\n\nOrder number: *{{1}}*\nItems: {{2}}\nTotal: *{{3}}*\n{{4}}\n\nPlease pay by bank transfer:\nBank: {{5}}\nAccount name: {{6}}\nAccount number: *{{7}}*\n\nPlease write the order number on the transfer and send the slip here. We start as soon as the payment shows.",
  store_price: "Thank you for your online order at GLO DIGITAL.\n\nOrder number: *{{1}}*\nItems: {{2}}\n\nWe look at it and send you the price and the bank details here. Please don't pay before that.",
  store_ready: "Your online order at GLO DIGITAL is ready.\n\nOrder number: *{{1}}*\n{{2}}\n{{3}}\n\nQuestions? Please reply here.",
};
const PAGE = "https://candidcineframe.github.io/glo-studio/", num = (x) => +x || 0, rs = (n) => "Rs. " + Math.round(num(n)).toLocaleString("en-LK");
const one = (s) => String(s ?? "").replace(/\s+/g, " ").trim(), cut = (s, n) => s.length > n ? s.slice(0, n - 1).trimEnd() + "…" : s;   // Meta refuses new lines and many spaces inside a value
export const fill = (t, v) => t.replace(/\{\{(\d)\}\}/g, (_, i) => v[i - 1]);
/* the number as WhatsApp wants it, or "" when it can't be a mobile (a Sri Lankan landline has no WhatsApp) */
export function mobile(p) {
  let d = String(p || "").replace(/\D/g, ""); const abroad = /^\s*(\+|00)/.test(String(p || ""));
  if (d.startsWith("00")) d = d.slice(2); if (d.length === 10 && d[0] === "0") d = "94" + d.slice(1); else if (d.length === 9 && d[0] === "7") d = "94" + d;
  return /^947\d{8}$/.test(d) || abroad && !d.startsWith("94") && /^[1-9]\d{8,14}$/.test(d) ? d : "";
}
const itemsOf = (o) => {
  const ta = o.lang === "ta", names = (o.lines || []).map((l) => one(l.name) + (num(l.qty) > 1 ? " ×" + num(l.qty) : "") + (l.free ? (ta ? " (இலவசம்)" : " (free)") : ""));
  let items = "", n = 0; for (const x of names) { const y = (items ? items + " · " : "") + cut(x, 90); if (y.length > 260) break; items = y; n++; } return (n < names.length ? items + ` · +${names.length - n}` : items) || "-";
};
const left = (o) => num(o.total) - (o.pays || []).reduce((a, p) => a + num(p.amt), 0);
const day = (d, o) => new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Colombo", weekday: "short", day: "numeric", month: "short", ...o }).format(new Date(d));
/* k = order | ready; gives [name of the wording, its values], or null when nothing should go out */
export function storeMsg(k, o, bank, st = {}) {
  const w = o.web || {}, deliver = /deliver/i.test(w.get || ""), no = cut(one(o.no), 30), shop = one(st.address || "118A, Galle Road, Wellawatte, Colombo 06");
  if (k === "ready") return w.kind === "order" ? ["store_ready", [no, left(o) > 0 ? "Still to pay: " + rs(left(o)) : "Paid in full.", deliver ? "We arrange the delivery with you here." : "You can collect it at " + cut(shop, 120) + "."]] : null;
  if (num(w.quotes) > 0 || !(num(o.total) > 0) || w.kind !== "order") return ["store_price", [no, itemsOf(o)]];
  if (!bank?.no || !bank.bank || !bank.name || left(o) <= 0) return null;   // no account saved, or already paid
  return ["store_bank", [no, itemsOf(o), rs(o.total), deliver ? "The delivery charge comes on top. We tell you here how much it is." : `Collect at GLO DIGITAL: ${day(o.due || o.ts)}, once the payment shows.`, ...[bank.bank, bank.name, bank.no].map((x) => cut(one(x), 90))]];
}
/* o = the order as the database has it, st = the settings. Gives the six values of BILL; links are never cut, policies are left out one by one when there is no room */
export function billValues(o, st = {}) {
  const ta = o.lang === "ta", L = o.lines || [], pays = o.pays || [], open = left(o), paid = num(o.total) - open;
  const ways = [...new Set(pays.map((p) => one(p.method)).filter(Boolean))].join(", ");
  const pay = rs(paid) + (paid && ways ? ` (${cut(ways, 40)})` : "") + (open > 0 ? ` · ${ta ? "மீதி" : "Balance"}: ${rs(open)}` : "");
  const due = day(o.due || o.ts, { hour: "numeric", minute: "2-digit", hour12: true });
  const a = o.app, note = [];
  if (a && a.via === "whatsapp" && a.token) {
    const N = Math.max(1, num(a.n) || 1), ks = Array.from({ length: N }, (_, i) => (a.kinds || [])[i] || a.type || "nic"), many = new Set(ks).size > 1;   // the same address as formLink in app.js
    note.push((ta ? `விண்ணப்ப விவரங்களை இங்கே நிரப்பவும்${N > 1 ? ` (${N} பேர், ஒவ்வொருவருக்கும் ஒரு முறை)` : ""}: ` : `Please fill in your application details here${N > 1 ? `, once for each person (${N} people)` : ""}: `) + `${PAGE}form.html?t=${a.token}&k=${a.type}&n=${encodeURIComponent(o.no)}${N > 1 ? "&p=" + N : ""}${many ? "&ks=" + ks.join(",") : ""}${o.phone ? "#" + String(o.phone).replace(/\D/g, "") : ""}`);
  }
  if (o.album?.g) note.push((ta ? "உங்கள் ஆல்பத்துக்கான படங்களை இந்த link-இல் தேர்வு செய்யலாம். படங்கள் தயாரானதும் தெரிவிப்போம்: " : "You choose the photos for your album on this link. We will tell you when they are ready: ") + `${PAGE}glo-album.html?g=${o.album.g}&l=${ta ? "ta" : "en"}`);
  const k = new Set(L.map((l) => l.kind)), P = (ta ? st.policiesTa : st.policies) || {}, shop = one(st.whatsapp);
  const line = one(st.phones).split(/[·,/;|]/).map((x) => x.trim()).find((x) => /^(\+?94|0)[1-68-9]/.test(x.replace(/[^\d+]/g, ""))) || "";   // the landline; a mobile number in that box may be private
  const call = [line && (ta ? `அழைக்க ${line}` : `call ${line}`), shop && (ta ? `WhatsApp அழைப்பு ${shop}` : `WhatsApp call ${shop}`)].filter(Boolean).join(ta ? " அல்லது " : ", or ");
  note.push(call ? (ta ? "கேள்விகளுக்கு: " : "Questions: ") + call + "." : "GLO DIGITAL.");
  if (["print", "frame", "design"].some((x) => k.has(x))) note.push(ta ? "உங்கள் படங்களை இந்த உரையாடலிலேயே அனுப்பலாம். நல்ல தரத்துக்கு Document ஆக அனுப்பவும்." : "You can send your photos here in this chat, best as a Document for full quality.");
  const v = [cut(one(o.no), 30), itemsOf(o), rs(o.total), pay, due], room = 1000 - fill(BILL[ta ? "ta" : "en"], [...v, ""]).length;
  for (const p of [(k.has("frame") || k.has("design") || open > 0) && P.refund, k.has("frame") && P.frame, (k.has("photo") || k.has("sitting")) && P.photo]) if (p && [...note, one(p)].join(" ").length <= room) note.push(one(p));
  return [...v, note.join(" ")];
}

const TYPES = { "image/jpeg": "jpg", "image/png": "png", "application/pdf": "pdf" };   // what staff may send; full quality goes as a file, which WhatsApp leaves as it is
/* d = { env, db(act, arg), who(auth, phone), bill(auth, order), feed(phone secret, feedback), fetch, put(path, blob, mime), link(path, name, seconds), door(path), id() } */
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
  const T = (name, code, v) => ({ type: "template", template: { name, language: { code }, components: [{ type: "body", parameters: v.map((text) => ({ type: "text", text })) }] } });
  async function out(phone, sid, body, msg, more = {}) {
    const { id } = await d.db("new", { phone, body, sid, ...more }); if (!id) return { status: 409, error: "again" };   // this bill has already gone out
    let r, j; try { r = await d.fetch(`${G}/${d.env.numId}/messages`, { method: "POST", headers: { ...H, "content-type": "application/json" }, body: JSON.stringify({ messaging_product: "whatsapp", recipient_type: "individual", to: phone, ...msg }) }); j = await r.json(); } catch { r = null; }
    const wid = j?.messages?.[0]?.id;
    if (!r?.ok || !wid) { await d.db("failed", { id, err: r ? j?.error?.message || "Meta " + r.status : "No answer from Meta, check before sending again" }); return { status: 502, error: r ? "failed" : "unsure", id }; }
    await d.db("sent", { id, wid }); return { status: 200, id };
  }
  async function file(id, may) {
    id = String(+id || 0); let m = await d.db("path", { id }); if (!m || !await may(m.phone)) return { status: 403, error: "rights" };
    if (!m.path) { await pull(await d.db("need", { id })); m = await d.db("path", { id }); }
    return m.path ? { status: 200, url: await d.link(m.path, m.fname) } : { status: 404, error: "gone" };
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
    /* pictures of our frame borders, from the public page; each one is a message of its own */
    borders: async (auth, a) => {
      const phone = String(a.phone || ""), L = Array.isArray(a.list) ? a.list.slice(0, 10) : []; if (!L.length || L.some((x) => !/^SP\d{1,3}[A-Z]{0,2}$/.test(String(x?.id)))) return { status: 400, error: "text" };
      const p = await d.who(auth, phone); if (!p) return { status: 403, error: "rights" };
      if (!p.open) return { status: 409, error: "closed" };
      let done = 0, r = { status: 200 };
      for (const x of L) { const body = cut(one(x.text || x.id), 120); r = await out(phone, p.sid, body, { type: "image", image: { link: `${PAGE}assets/borders/${x.id}-c.jpg`, caption: body } }, { kind: "image", fname: "border:" + x.id }); if (r.status !== 200) break; done++; }
      return { ...r, done };
    },
    /* a photo or paper for the customer, in two steps: a door into our private store for this one file (it never passes through this function), then the message with a link that Meta fetches at once */
    upload: async (auth, a) => {
      const phone = String(a.phone || ""), e = Object.hasOwn(TYPES, a.mime) ? TYPES[a.mime] : ""; if (!e || !(a.size > 0 && a.size <= 45 * 1048576)) return { status: 400, error: "file" };
      const p = await d.who(auth, phone); if (!p) return { status: 403, error: "rights" };
      if (!p.open) return { status: 409, error: "closed" };
      const path = `${phone}/out-${d.id()}.${e}`; return { status: 200, path, token: await d.door(path) };
    },
    photo: async (auth, a) => {
      const phone = String(a.phone || ""), path = String(a.path || ""), m = /^(\d{6,20})\/out-[\w-]{8,60}\.(jpg|png|pdf)$/.exec(path); if (!m || m[1] !== phone) return { status: 400, error: "file" };
      const p = await d.who(auth, phone); if (!p) return { status: 403, error: "rights" };
      if (!p.open) return { status: 409, error: "closed" };
      const pic = a.as === "image" && m[2] !== "pdf", name = cut(one(String(a.name ?? "").replace(/[\\/:*?"<>|]/g, " ")).replace(/\.\w{2,4}$/, "").trim() || "GLO DIGITAL", 80) + "." + m[2], link = await d.link(path, name, 3600);
      const r = await out(phone, p.sid, "", pic ? { type: "image", image: { link } } : { type: "document", document: { link, filename: name } }, { kind: pic ? "image" : "document", fname: name });
      if (r.id) await d.db("file", { id: r.id, path }); return r;
    },
    ready: async (auth, a) => {
      const phone = String(a.phone || ""), W = Object.hasOwn(READY, a.key) ? READY[a.key] : null, lang = a.lang === "ta" ? "ta" : "en"; if (!W) return { status: 400, error: "text" };
      const p = await d.who(auth, phone); if (!p) return { status: 403, error: "rights" };
      return out(phone, p.sid, W[lang], { type: "template", template: { name: a.key, language: { code: lang } } });
    },
    /* only the order's id comes from the app: the words are made from the order in the database */
    bill: async (auth, a) => {
      const id = String(a.id || ""), p = id && await d.bill(auth, id); if (!p) return { status: 403, error: "rights" };
      if (!p.on && !p.owner) return { status: 409, error: "off" };
      const j = await d.db("order", { id }), o = j?.order; if (!o) return { status: 404, error: "wait" };   // the counter's save is still on its way
      const phone = mobile(o.phone), lang = o.lang === "ta" ? "ta" : "en"; if (!phone || o.walkin || o.noWa || o.ccf || o.status === "cancelled") return { status: 400, error: "phone" };
      const v = billValues(o, j.settings || {});
      return out(phone, p.sid, fill(BILL[lang], v), T("bill_receipt", lang, v), { ref: "bill:" + id, again: a.again === true, name: one(o.name) });
    },
    /* the database wakes this after an online order; anybody may knock, because only what the database has put in the queue goes out, and each once */
    store: async () => {
      for (const q of await d.db("due") || []) try {
        const o = q.order || {}, m = o.status === "cancelled" ? null : storeMsg(q.kind, o, q.bank, q.settings || {}), phone = mobile(o.phone); if (!m) continue;
        const more = { ref: `store:${q.kind}:${q.id}`, name: one(o.name) }, body = fill(STORE[m[0]], m[1]);
        if (phone) await out(phone, null, body, T(m[0], "en", m[1]), more);
      } catch (e) { d.log("store " + String(e.message)); }
      return { status: 200 };
    },
    file: async (auth, a) => file(a.id, async (phone) => !!await d.who(auth, phone)),
    feedback: feedback({ d, out, T, fill, file: (id, phone) => file(id, async (p) => p === phone) }),   // the owner's staff app, see feedback.mjs
  };
}
