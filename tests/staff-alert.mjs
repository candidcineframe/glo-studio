// supabase/functions/staff-alert/push.mjs: what it sends is opened again as a phone would, with Node's own crypto. Run: node tests/staff-alert.mjs
import crypto from "node:crypto"; import { newKeys, send, words } from "../supabase/functions/staff-alert/push.mjs";
let bad = 0; const ck = (n, b) => { if (!b) bad++; console.log((b ? "ok   " : "FAIL ") + n); };
const phone = crypto.createECDH("prime256v1"); phone.generateKeys(); const auth = crypto.randomBytes(16), keys = await newKeys();
const hk = (salt, ikm, info, n) => Buffer.from(crypto.hkdfSync("sha256", ikm, salt, info, n));
const open = (b) => { b = Buffer.from(b); const salt = b.subarray(0, 16), n = b[20], from = b.subarray(21, 21 + n), body = b.subarray(21 + n);
  const ikm = hk(auth, phone.computeSecret(from), Buffer.concat([Buffer.from("WebPush: info\0"), phone.getPublicKey(), from]), 32), d = crypto.createDecipheriv("aes-128-gcm", hk(salt, ikm, "Content-Encoding: aes128gcm\0", 16), hk(salt, ikm, "Content-Encoding: nonce\0", 12));
  d.setAuthTag(body.subarray(-16)); const p = Buffer.concat([d.update(body.subarray(0, -16)), d.final()]); return JSON.parse(p.subarray(0, p.lastIndexOf(2)).toString()); };
const a = { id: "1", k: "chat", ch: "dm~a~b", co: "gd", imp: false, lang: "ta", name: "நிலா", endpoint: "https://web.push.apple.com/abc", p256dh: phone.getPublicKey("base64url"), auth: auth.toString("base64url") };
let got; const reply = (...st) => async (u, o) => { got = { u, o }; const s = st.length > 1 ? st.shift() : st[0]; if (!s) throw new Error("net"); return { ok: s < 300, status: s }; };
ck("sent", await send(a, keys, reply(201)) === "ok"); const m = open(got.o.body); ck("the phone can open it", m.t === "நிலா" && m.go.ch === "dm~a~b" && m.go.co === "gd" && m.tag === "dm~a~b");
const [, t, k] = got.o.headers.authorization.match(/^vapid t=(.+), k=(.+)$/), [h, c, s] = t.split("."), raw = Buffer.from(k, "base64url"), pub = crypto.createPublicKey({ format: "jwk", key: { kty: "EC", crv: "P-256", x: raw.subarray(1, 33).toString("base64url"), y: raw.subarray(33).toString("base64url") } }), cl = JSON.parse(Buffer.from(c, "base64url"));
ck("signed for this service", crypto.verify("sha256", Buffer.from(h + "." + c), { key: pub, dsaEncoding: "ieee-p1363" }, Buffer.from(s, "base64url")) && cl.aud === "https://web.push.apple.com" && cl.exp * 1000 < Date.now() + 864e5 && k === keys.pub);
ck("a phone that is gone", await send(a, keys, reply(410)) === "gone"); ck("tries again once", await send(a, keys, reply(0, 201)) === "ok" && await send(a, keys, reply(503)) === "failed"); ck("refused", await send(a, keys, reply(403)) === "failed");
await send({ ...a, k: "sos", ch: "" }, keys, reply(201)); ck("an emergency goes first", got.o.headers.urgency === "high");
ck("words", words({ ...a, lang: "en", k: "sos", name: "Kavin" }).t === "Emergency: Kavin" && words({ ...a, lang: "en", ch: "all~ccf", name: "Ruban", imp: true }).b === "Ruban: Important message" && words({ ...a, k: "leave" }).t === "நிலா விடுப்பு கேட்கிறார்");
await send({ ...a, k: "call", lang: "en", name: "Nila" }, keys, reply(201)); const cm = open(got.o.body); ck("a call goes first and not late", got.o.headers.urgency === "high" && got.o.headers.ttl === "30" && cm.t === "Nila is calling" && cm.go.k === "call" && words({ ...a, k: "missed", lang: "en" }).b === "Missed call");
ck("Claude needs you, without the question", words({ k: "claude", ch: "", co: "gd", lang: "en" }).t === "Claude needs you" && !/[a-z]{3}/.test(words({ k: "claude", ch: "", lang: "ta" }).b));
console.log(bad ? bad + " bad" : "all ok"); process.exit(bad ? 1 : 0);
