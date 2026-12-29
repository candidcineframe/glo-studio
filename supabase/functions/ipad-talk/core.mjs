// ipad-talk, the rules without network: who may ask, how much a day may cost, what goes to Claude. index.ts brings the real database and the real Claude, tests/ipad-talk-server.mjs made-up ones.
export const LANGS = ["en", "ta"];                       // the languages it talks in; the same list stands in ipad/talk-live.js. Tamil on the owner's word, 29 Dec 2026, 5:38 PM; Sinhala only on the owner's yes
export const CAP = 3, CAPMAX = 10, HOLD = 0.25;    // US dollars a day: without a choice in Settings, the most Settings can choose, kept aside for an answer that is on its way
export const DAYMAX = 800, MINMAX = 20, TESTS = 3; // answers a day, answers a minute, test talks a day
export const SECMAX = 17000, CHRMAX = 480000, HEARMAX = 16, SAYMAX = 900; // Microsoft Speech, a month: seconds heard, letters spoken, both a little below its free amount (5 hours, 500,000); the longest sentence in seconds and in letters

const txt = (v, n) => String(v ?? "").replace(/[\u0000-\u001f\u007f]+/g, " ").trim().slice(0, n);
const price = (v) => v === null || v === undefined || v === "" || !Number.isFinite(+v) ? null : +v;
const list = (v, n) => (Array.isArray(v) ? v : []).slice(0, n);
export const day = (now) => new Date(now + 5.5 * 36e5).toISOString().slice(0, 10);

/* the price list comes from the server; the iPad only says how it groups it. A price that is not in the server's list becomes "counter" */
export function menu(given, real) {
  const by = new Map(list(real && real.items, 1000).map((i) => [i.id, i])), known = new Set([...by.values()].map((i) => price(i.price)).filter((p) => p !== null)), g = given || {}, p = (v) => known.has(price(v)) ? price(v) : null;
  return {
    items: list(g.items, 400).filter((i) => i && by.has(i.id)).map((i) => { const r = by.get(i.id), m = i.more && p(i.more.price) !== null && +i.more.from > 0 ? { from: Math.round(+i.more.from), price: p(i.more.price) } : null;
      return { id: txt(r.id, 60), name: txt(r.name, 100), price: price(r.price), ...(r.plus ? { plus: { name: txt(r.plus.name, 60), price: price(r.plus.price) } } : {}), ...(m ? { more: m } : {}) }; }),
    countries: list(g.countries, 120).filter(Boolean).map((c) => ({ k: txt(c.k, 40), name: txt(c.name, 60), size: txt(c.size, 30), price: p(c.price) })),
    rules: list(g.rules, 60).map((x) => txt(x, 700)), frames: list(g.frames, 4).map((x) => txt(x, 1500)), borders: list(g.borders, 80).map((x) => txt(x, 60)),
    forms: { passport: txt(g.forms && g.forms.passport, 800), nic: txt(g.forms && g.forms.nic, 800) },
  };
}
/* the talk so far: customer and Claude in turn, the customer last. null = not a talk */
export function talk(v) {
  const L = Array.isArray(v) ? v : []; if (!L.length || L.length > 44 || L.length % 2 === 0) return null; let n = 0;
  for (const [i, m] of L.entries()) { if (!m || m.role !== (i % 2 ? "assistant" : "user") || typeof m.content !== "string" || !m.content || m.content.length > 6000) return null; n += m.content.length; }
  return n > 60000 ? null : L.map((m) => ({ role: m.role, content: m.content }));
}
/* US dollars, from what Claude says it used. Another model than ours (after a decline) is counted with the dearer price */
export function cost(u, model) {
  const d = /opus-5-6/.test(model || "") ? 1 : 1.25, c = u.cache_creation || {}, h = c.ephemeral_1h_input_tokens || 0, all = u.cache_creation_input_tokens || 0;
  return d * ((u.input_tokens || 0) * 4 + h * 8 + Math.max(0, all - h) * 5 + (u.cache_read_input_tokens || 0) * (d > 1 ? .5 : .2) + (u.output_tokens || 0) * 20) / 1e6;
}
/* one recorded sentence: WAV, 16,000 samples a second, one channel, 16 bits, at most HEARMAX seconds. null = something else */
const HEAR = Object.fromEntries(Object.entries({ en: "en-IN", ta: "ta-IN" }).filter(([l]) => LANGS.includes(l)));
export function wav(v) {
  if (typeof v !== "string" || v.length < 2000 || v.length > (HEARMAX * 32000 + 44) * 4 / 3 + 8) return null; let s; try { s = atob(v); } catch { return null; }
  const u = Uint8Array.from(s, (c) => c.charCodeAt(0)), g = new DataView(u.buffer);
  return s.slice(0, 4) === "RIFF" && s.slice(8, 16) === "WAVEfmt " && s.slice(36, 40) === "data" && g.getUint16(20, true) === 1 && g.getUint16(22, true) === 1 && g.getUint32(24, true) === 16000 && g.getUint16(34, true) === 16 && g.getUint32(40, true) === u.length - 44 ? u : null;
}
const b64 = (u) => { let s = ""; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(s); };
/* what goes to Microsoft and what comes back. f = fetch */
/* Microsoft hears Tamil only as ta-IN, and speaks it as ta-LK. Kumar, the man, chosen by the owner (voice, 29 Dec 2026, 5:38 PM). A language is used only when it stands in LANGS */
export const VOICES = { en: ["en-IN", "en-IN-NeerjaNeural"], ta: ["ta-LK", "ta-LK-KumarNeural"] };
const SLOW = "-8%";                                    // "speak slowly" (Vasanth, customer-answers.md, 29 Dec 2026)
export function speech(key, region, f) {
  if (!key || !/^[a-z0-9]{3,30}$/.test(region)) return null;
  const call = async (u, h, body) => { const r = await f(u, { method: "POST", headers: { "Ocp-Apim-Subscription-Key": key, "User-Agent": "counter-talk", ...h }, body, signal: AbortSignal.timeout(9000) }); if (!r.ok) { const e = new Error("speech " + r.status); e.setup = r.status === 401 || r.status === 403; throw e; } return r; };
  return {
    hear: async (w, l) => { const r = await (await call(`https://${region}.stt.speech.microsoft.com/speech/recognition/conversation/cognitiveservices/v1?language=${l}&format=detailed&profanity=raw`, { "Content-Type": "audio/wav; codecs=audio/pcm; samplerate=16000", Accept: "application/json" }, w)).json();
      if (r.RecognitionStatus === "Error") throw new Error("speech error"); const L = r.RecognitionStatus === "Success" ? [...new Set([r.DisplayText, ...list(r.NBest, 5).map((x) => x && x.Display)].map((x) => txt(x, 600)).filter(Boolean))] : []; return { text: L[0] || "", alt: L.slice(1, 3) }; },
    say: async (t, l, plain) => { const [x, v] = VOICES[l]; const s = `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="${x}"><voice name="${v}"><prosody rate="${SLOW}">${t.replace(/[&<>"']/g, (c) => "&#" + c.charCodeAt(0) + ";")}</prosody></voice></speak>`;
      return new Uint8Array(await (await call(`https://${region}.tts.speech.microsoft.com/cognitiveservices/v1`, { "Content-Type": "application/ssml+xml", "X-Microsoft-OutputFormat": plain ? "riff-16khz-16bit-mono-pcm" : "audio-24khz-48kbitrate-mono-mp3" }, s)).arrayBuffer()); },
  };
}
const WHY = (e) => { const s = e && e.status, m = String((e && e.message) || ""); return /credit balance/i.test(m) ? "credit" : s === 401 || s === 403 ? "key" : s === 429 || s === 529 ? "busy" : s === 404 ? "model" : "no answer"; };

/* changes the day's book; two answers at the same moment can't overwrite each other */
async function book(d, f) {
  for (let i = 0; i < 6; i++) {
    const old = await d.book(), t = day(d.now()), b = old && old.day === t ? { ...old } : { ...(old || {}), day: t, usd: 0, n: 0, tests: 0 };
    const no = f(b); if (no) return { error: no, b }; b.rev = ((old && old.rev) || 0) + 1; b.ts = new Date(d.now()).toISOString(); b.usd = Math.max(0, Math.round((b.usd || 0) * 1e5) / 1e5);
    if (await d.keep(b, old ? old.rev || 0 : null)) return { b };
  }
  return { error: "busy" };
}

export async function handle(body, d) {
  const act = body && body.act, [s, early] = await Promise.all([d.settings(), /^(say|hear|voice)$/.test(act) && /^[0-9a-f]{48}$/.test(String(body.key || "")) ? d.menu(body.key).catch(() => null) : null]), T = (s && s.ipad && s.ipad.talk) || {}, cap = Math.min(CAPMAX, Math.max(.5, +T.cap || CAP));
  const on = !!(s && s.ipad && s.ipad.on && T.on === true);
  const room = async () => { const b = await d.book(); return !b || b.day !== day(d.now()) || (b.usd + HOLD <= cap && b.n < DAYMAX); };
  /* Microsoft Speech only hears and speaks, Claude answers. Without its key, or with the month's free amount used up, the iPad takes its own ears and voice */
  const month = day(d.now()).slice(0, 7), used = (b) => b && b.ms && b.ms.m === month ? b.ms : { m: month, sec: 0, chr: 0 };
  /* test: the small "we are testing" note on the iPad, there until the owner takes the tick off */
  if (act === "on") { const b = on && d.ready ? await d.book() : null, u = used(b); return [200, { on: on && d.ready && await room(), voice: !!(on && d.speech && u.sec + HEARMAX <= SECMAX && u.chr + SAYMAX <= CHRMAX), test: !!(s && s.ipad && s.ipad.on && s.ipad.testing !== false) }]; }
  if (act === "voicetest") {      // says one fixed sentence and listens to itself: shows that the key works. Shares the three tests a day
    if (!d.speech) return [200, { error: "setup" }];
    const t = "Two photos for the UK visa, five by seven, please.", r = await book(d, (b) => { if ((b.tests || 0) >= TESTS) return "tests"; const u = { ...used(b) }; if (u.sec + 5 > SECMAX || u.chr + t.length > CHRMAX) return "limit"; b.tests = (b.tests || 0) + 1; u.sec += 5; u.chr += t.length; b.ms = u; });
    if (r.error) return [200, { error: r.error }];
    try { const t0 = d.now(), w = await d.speech.say(t, "en", true), t1 = d.now(), h = await d.speech.hear(w, "en-IN"); return [200, { said: t, heard: h.text, sayMs: t1 - t0, hearMs: d.now() - t1 }]; } catch (e) { return [200, { error: "no answer", why: txt(e && e.message, 80) }]; }
  }

  /* one made-up customer with one made-up price: shows that the key, the model and the way there work. Nothing from outside goes in, three a day, inside the day's money */
  const test = act === "test";
  if (!test) {
    if (!/^(say|gap|hear|voice)$/.test(act)) return [400, { error: "act" }];
    if (!on) return [200, { error: "off" }];
    if (!/^[0-9a-f]{48}$/.test(String(body.key || ""))) return [200, { error: "key" }];
  }
  const nic = test && body.case === "nic";      // the owner's first correction: a NIC photo is the acknowledgement alone (28 Dec 2026)
  const real = nic ? { items: [{ id: "p1", name: "Passport photo 35×45 (4 copies + image)", price: 1000 }, { id: "n1", name: "NIC online acknowledgement", price: 400, plus: { name: "Envelope", price: 100 } }] } : test ? { items: [{ id: "t1", name: "Visa – Test 35 × 45 mm", price: 1000 }] } : early || await d.menu(body.key);
  if (!real || real.error || !real.items) return [200, { error: real && real.error === "key" ? "key" : "off" }];
  if (act === "gap") { const q = txt(body.gap, 160); if (!q) return [400, { error: "gap" }];
    const r = await book(d, (b) => { const G = list(b.gaps, 60); if (G.some((x) => x.q.toLowerCase() === q.toLowerCase())) return "known"; b.gaps = [...G, { q, day: day(d.now()) }].slice(-60); }); return [200, { ok: !r.error }]; }
  if (act === "hear" || act === "voice") {
    if (!d.speech) return [200, { error: "setup" }];
    const l = act === "hear" ? HEAR[String(body.lang || "").slice(0, 2)] : LANGS.includes(body.lang) && body.lang, w = act === "hear" ? wav(body.wav) : null, t = act === "voice" ? txt(body.text, SAYMAX) : "";
    if (!l || (act === "hear" ? !w : !t)) return [400, { error: act }];
    if (d.many("speech")) return [200, { error: "busy" }];
    const r = await book(d, (b) => { const u = { ...used(b) }; if (w) u.sec += Math.ceil(w.length / 32000); u.chr += t.length; if (u.sec > SECMAX || u.chr > CHRMAX) return "limit"; b.ms = u; });
    if (r.error) return [200, { error: r.error }];
    try { return [200, w ? await d.speech.hear(w, l) : { mp3: b64(await d.speech.say(t, l)) }]; } catch (e) { return [200, { error: e && e.setup ? "setup" : "busy" }]; }
  }
  if (!d.ready) return [200, { error: "setup" }];

  const M = menu(test ? { items: real.items } : body.menu, real), H = test ? [{ role: "user", content: d.core.state({ page: "home", lang: "en", phone: "not typed yet", digital: false, help: false, lines: [], total: 0 }) + "\n[CUSTOMER] " + (nic ? "I want to take a NIC photo, only for me, how much is it" : "hello, two photos for the test visa please, how much") }] : talk(body.talk);
  if (!H || !M.items.length) return [400, { error: "talk" }];
  if (!test && d.many()) return [200, { error: "busy" }];
  const r = await book(d, (b) => { if (test && (b.tests || 0) >= TESTS) return "tests"; if (b.usd + HOLD > cap || b.n >= DAYMAX) return "limit"; b.usd += HOLD; b.n++; if (test) b.tests = (b.tests || 0) + 1; });
  if (r.error) return [200, { error: r.error }];

  const first = [{ role: "user", content: "The customer has just come to the iPad." }, { role: "assistant", content: JSON.stringify({ lang: "en", do: [], say: d.core.hello(d.now()), confirm: false }) }];
  let a = null, err = "";
  try { a = await d.ask(d.core.prompt(M, { langs: LANGS, rules: T.rules }), [...first, ...H]); } catch (e) { err = WHY(e); }
  /* what an answer without a bill cost is not known: then the money kept aside stays counted, except where Claude refused before it worked */
  const usd = a ? cost(a.usage || {}, a.model) : /^(credit|key|model|busy)$/.test(err) ? 0 : HOLD;
  /* the customer does not wait for the bookkeeping; until it is done the money kept aside counts */
  const done = book(d, (b) => { b.usd += usd - HOLD; if (err) b.err = { e: err, ts: new Date(d.now()).toISOString() }; else delete b.err; });
  if (d.later && !test) d.later(done.catch(() => {})); else await done;
  if (err) return [200, { error: err === "key" || err === "credit" ? "setup" : "busy", why: test ? err : undefined }];
  if (a.stop !== "end_turn" || !a.text) return [200, { error: "no answer", why: test ? a.stop : undefined }];
  return [200, { text: a.text, ...(test ? { usd, ms: a.ms, model: a.model, usage: a.usage } : {}) }];
}
