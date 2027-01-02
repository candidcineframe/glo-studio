// Web Push without a library: the message is locked for one phone (RFC 8291, aes128gcm) and signed with the studio's key (RFC 8292, VAPID).
// Only Web Crypto, so the same file runs in the Supabase function and in tests/staff-alert.mjs.
const te = new TextEncoder(), S = crypto.subtle;
export const b64 = (u) => btoa(String.fromCharCode(...new Uint8Array(u))).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
export const un64 = (t) => Uint8Array.from(atob(t.replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0));
const join = (...a) => { const o = new Uint8Array(a.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of a) { o.set(x, i); i += x.length; } return o; };
const hkdf = async (salt, ikm, info, n) => new Uint8Array(await S.deriveBits({ name: "HKDF", hash: "SHA-256", salt, info }, await S.importKey("raw", ikm, "HKDF", false, ["deriveBits"]), n * 8));

/** a new pair of keys for the studio: {pub, priv} */
export async function newKeys() {
  const k = await S.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign"]);
  return { pub: b64(await S.exportKey("raw", k.publicKey)), priv: (await S.exportKey("jwk", k.privateKey)).d };
}
export async function lock(sub, text) {
  const them = un64(sub.p256dh), me = await S.generateKey({ name: "ECDH", namedCurve: "P-256" }, true, ["deriveBits"]);
  const mine = new Uint8Array(await S.exportKey("raw", me.publicKey)), salt = crypto.getRandomValues(new Uint8Array(16));
  const shared = new Uint8Array(await S.deriveBits({ name: "ECDH", public: await S.importKey("raw", them, { name: "ECDH", namedCurve: "P-256" }, false, []) }, me.privateKey, 256));
  const ikm = await hkdf(un64(sub.auth), shared, join(te.encode("WebPush: info\0"), them, mine), 32);
  const key = await S.importKey("raw", await hkdf(salt, ikm, te.encode("Content-Encoding: aes128gcm\0"), 16), "AES-GCM", false, ["encrypt"]);
  const iv = await hkdf(salt, ikm, te.encode("Content-Encoding: nonce\0"), 12);
  const body = new Uint8Array(await S.encrypt({ name: "AES-GCM", iv }, key, join(te.encode(text), new Uint8Array([2]))));
  return join(salt, new Uint8Array([0, 0, 16, 0, mine.length]), mine, body);
}
export async function sign(endpoint, keys, now = Date.now()) {
  const p = un64(keys.pub), jwk = { kty: "EC", crv: "P-256", d: keys.priv, x: b64(p.slice(1, 33)), y: b64(p.slice(33, 65)) };
  const head = b64(te.encode('{"typ":"JWT","alg":"ES256"}')) + "." + b64(te.encode(JSON.stringify({ aud: new URL(endpoint).origin, exp: Math.floor(now / 1000) + 43200, sub: "https://www.glodigitalstudio.com" })));
  const sig = await S.sign({ name: "ECDSA", hash: "SHA-256" }, await S.importKey("jwk", jwk, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]), te.encode(head));
  return `vapid t=${head}.${b64(sig)}, k=${keys.pub}`;
}
/** What the phone shows. Only who and what kind: the message itself, the reason for leave and the kind of emergency stay in the app, behind the PIN. */
export function words(a) {
  const ta = a.lang === "ta", n = a.name || (ta ? "ஊழியர்" : "Staff"), co = a.co === "ccf" ? "Candid Cine Frame" : "GLO DIGITAL";
  if (a.k === "sos") return { t: (ta ? "அவசரம்: " : "Emergency: ") + n, b: ta ? "பார்க்க தொடவும்" : "Tap to see it" };
  if (a.k === "leave") return { t: ta ? `${n} விடுப்பு கேட்கிறார்` : `${n} asks for leave`, b: ta ? "பதில் சொல்ல தொடவும்" : "Tap to answer" };
  if (a.k === "feedback") return { t: a.imp ? (ta ? "வாடிக்கையாளர் கருத்து: 3 நட்சத்திரம் அல்லது குறைவு" : "Customer feedback: 3 stars or less") : ta ? "புதிய வாடிக்கையாளர் கருத்து" : "New customer feedback", b: ta ? "பார்க்க தொடவும்" : "Tap to see it" };
  if (a.k === "album") return { t: ta ? "புதிய ஆல்பம் ஆர்டர்" : "New album making order", b: ta ? "GLO Books-இல் designer-ஐத் தேர்ந்தெடுக்கவும்" : "Open GLO Books and choose the designer" };
  if (a.k === "call") return { t: ta ? `${n} அழைக்கிறார்` : `${n} is calling`, b: ta ? "பேச தொடவும்" : "Tap to answer" };
  if (a.k === "claude") return { t: ta ? "Claude உங்களைக் கேட்கிறது" : "Claude needs you", b: ta ? "பார்க்க தொடவும்" : "Tap to see it" };
  if (a.k === "date") return { t: ta ? "திருமண நாள் கேட்கிறார்கள்" : "A couple asks if a day is free", b: ta ? "பதில் சொல்ல தொடவும்" : "Tap to answer. They wait one hour" };
  if (a.k === "datebook") return { t: ta ? "ஒரு ஜோடி பதிவு செய்ய விரும்புகிறது" : "A couple wants to book", b: ta ? "பார்க்க தொடவும்" : "Tap to see it" };
  if (a.k === "cwa") return { t: ta ? "ஒரு ஜோடி WhatsApp-இல் எழுதியுள்ளது" : "A couple wrote on WhatsApp", b: ta ? "பதில் சொல்ல GLO Books-ஐத் திறக்கவும்" : "Open GLO Books to answer" };
  if (a.k === "missed") return { t: n, b: ta ? "தவறிய அழைப்பு" : "Missed call" };
  const m = a.imp ? (ta ? "முக்கியமான செய்தி" : "Important message") : ta ? "புதிய செய்தி" : "New message";
  return a.ch.startsWith("all~") ? { t: ta ? `${co} குழு` : `${co} team`, b: `${n}: ${m}` } : { t: n, b: m };
}
/** Sends one alert. The answer: "ok", "gone" (this phone no longer takes alerts) or "failed". */
export async function send(a, keys, go = fetch) {
  const call = a.k === "call", urgent = a.k !== "chat" || a.imp, body = await lock(a, JSON.stringify({ ...words(a), tag: a.ch || a.k + a.id, go: { co: a.co, k: a.k, ch: a.ch } }));
  for (let i = 0; i < 2; i++) {
    let r; try {
      r = await go(a.endpoint, { method: "POST", signal: AbortSignal.timeout(10000), body, headers: { authorization: await sign(a.endpoint, keys), "content-encoding": "aes128gcm", "content-type": "application/octet-stream", ttl: call ? "30" : urgent ? "86400" : "14400", urgency: urgent ? "high" : "normal" } });
      if (r.ok) return "ok"; if (r.status === 404 || r.status === 410) return "gone"; if (r.status < 500 && r.status !== 429) { console.warn("push refused", r.status); return "failed"; }
    } catch (e) { console.warn("push", String(e)); }
    if (!i) await new Promise((ok) => setTimeout(ok, 1500));
  }
  return "failed";
}
