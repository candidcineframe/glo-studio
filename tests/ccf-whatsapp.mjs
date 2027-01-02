// supabase/functions/ccf-whatsapp/core.mjs against a made-up Meta. Run: node tests/ccf-whatsapp.mjs
import crypto from "node:crypto"; import fs from "node:fs"; import { make, LINK, REMIND, PLAN, wanted } from "../supabase/functions/ccf-whatsapp/core.mjs"; import { words } from "../supabase/functions/staff-alert/push.mjs";
let bad = 0; const ck = (n, b) => { if (!b) bad++; console.log((b ? "ok   " : "FAIL ") + n); };
const S = "made-up", sig = (r) => "sha256=" + crypto.createHmac("sha256", S).update(r).digest("hex"), raw = (o) => new TextEncoder().encode(JSON.stringify(o));
const hook = (v, id = "N1") => raw({ entry: [{ changes: [{ field: "messages", value: { metadata: { phone_number_id: id }, ...v } }] }] }), text = { id: "w1", from: "94770000001", timestamp: "1700000000", type: "text", text: { body: "Hi" } };
let calls, who, meta, link, taken; const reset = () => { calls = []; who = { open: true }; link = true; taken = false; meta = async () => Response.json({ messages: [{ id: "out1" }] }); }; reset();
const core = make({ env: { token: "T", secret: S, numId: "N1", version: "v1" }, log: () => {}, fetch: (u, o) => { calls.push({ u, o }); return meta(u); }, who: async (a) => a ? who : null, put: async () => {}, link: async (p) => "https://signed/" + p,
  db: async (act, arg) => { calls.push({ act, arg }); return act === "in" ? { id: 1, link } : act === "new" ? { id: taken ? null : 5 } : act === "due" ? ["94770000001", "94770000002"] : act === "need" ? [] : {}; } });
const sent = () => calls.filter((c) => c.u).map((c) => JSON.parse(c.o.body)), did = (a) => calls.some((c) => c.act === a);
ck("unsigned: nothing happens", (await core.hook(hook({ messages: [text] }), "sha256=" + "0".repeat(64))).status === 401 && !calls.length);
let r = hook({ messages: [text] }), h = await core.hook(r, sig(r)); ck("Meta gets its answer before the link goes", h.status === 200 && !sent().length); await h.after();
ck("a new inquiry gets the link", sent().length === 1 && sent()[0].to === "94770000001" && sent()[0].text.body === LINK && LINK.includes(PLAN) && calls.find((c) => c.act === "new").arg.auto === "link");
ck("no price, no question", !/\brs\b|lkr|price|\?/i.test(LINK.replace(PLAN, "")));
reset(); link = false; h = await core.hook(r, sig(r)); ck("anybody else: only kept for the owner", h.after === null && did("in") && !sent().length);
reset(); taken = true; h = await core.hook(r, sig(r)); await h.after(); ck("already sent once: not again", !sent().length);
reset(); r = hook({ messages: [text] }, "GLO"); await core.hook(r, sig(r)); ck("a message to GLO DIGITAL's number is left alone", !calls.length);
reset(); ck("his answer", (await core.send("a", { phone: "94770000001", body: " Yes " })).status === 200 && sent()[0].text.body === "Yes" && !calls.find((c) => c.act === "new").arg.auto);
reset(); who = null; ck("nobody else can send", (await core.send("a", { phone: "9", body: "x" })).status === 403 && (await core.send("", { phone: "9", body: "x" })).status === 403 && !calls.length); reset(); who.open = false; ck("after 24 hours refused before Meta", (await core.send("a", { phone: "9", body: "x" })).status === 409 && !calls.length);
reset(); await core.due(); ck("reminder: approved wording, once for each", sent().length === 2 && sent().every((s) => s.type === "template" && s.template.name === "plan_reminder" && !s.text) && calls.filter((c) => c.act === "new").every((c) => c.arg.auto === "remind" && c.arg.body === REMIND)); ck("the wording handed to Meta is the same", wanted[0].components[0].text === REMIND && wanted[0].name === "plan_reminder");
reset(); meta = async () => Response.json({ error: { message: "No card" } }, { status: 400 }); ck("Meta refuses: written down", (await core.send("a", { phone: "9", body: "x" })).status === 502 && calls.find((c) => c.act === "failed").arg.err === "No card");
const w = words({ k: "cwa", ch: "", co: "ccf", lang: "en", name: "Nila" }); ck("the phone alert names nobody", /wrote on WhatsApp/.test(w.t) && !JSON.stringify(w).includes("Nila"));
const ui = fs.readFileSync(new URL("../ccf-wa.js", import.meta.url), "utf8"); ck("the page never touches GLO DIGITAL's chats", !/['"]wa_|invoke\('whatsapp'/.test(ui));
const F = (f) => fs.readFileSync(new URL("../supabase/functions/" + f, import.meta.url), "utf8"); ck("the helpers are the same as GLO DIGITAL's", F("whatsapp/core.mjs").includes(F("ccf-whatsapp/meta.mjs").split("\n").slice(1).join("\n").trim()) && F("whatsapp/join.mjs") === F("ccf-whatsapp/join.mjs"));
process.exit(bad ? 1 : 0);
