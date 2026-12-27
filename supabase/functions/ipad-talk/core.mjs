// ipad-talk, the rules without network: who may ask, how much a day may cost, what goes to Claude. index.ts brings the real database and the real Claude, tests/ipad-talk-server.mjs made-up ones.
export const LANGS = ["en"];                       // the languages it talks in; the same list stands in ipad/talk-live.js. Tamil and Sinhala only on the owner's yes
export const CAP = 3, CAPMAX = 10, HOLD = 0.25;    // US dollars a day: without a choice in Settings, the most Settings can choose, kept aside for an answer that is on its way
export const DAYMAX = 800, MINMAX = 20, TESTS = 3; // answers a day, answers a minute, test talks a day
const HELLO = "Hello, welcome to GLO Digital. I am an automatic assistant. How can I help you?";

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
  const act = body && body.act, [s, early] = await Promise.all([d.settings(), act === "say" && /^[0-9a-f]{48}$/.test(String(body.key || "")) ? d.menu(body.key).catch(() => null) : null]), T = (s && s.ipad && s.ipad.talk) || {}, cap = Math.min(CAPMAX, Math.max(.5, +T.cap || CAP));
  const on = !!(s && s.ipad && s.ipad.on && T.on === true);
  const room = async () => { const b = await d.book(); return !b || b.day !== day(d.now()) || (b.usd + HOLD <= cap && b.n < DAYMAX); };
  if (act === "on") return [200, { on: on && d.ready && await room() }];

  /* one made-up customer with one made-up price: shows that the key, the model and the way there work. Nothing from outside goes in, three a day, inside the day's money */
  const test = act === "test";
  if (!test) {
    if (act !== "say" && act !== "gap") return [400, { error: "act" }];
    if (!on) return [200, { error: "off" }];
    if (!/^[0-9a-f]{48}$/.test(String(body.key || ""))) return [200, { error: "key" }];
  }
  const real = test ? { items: [{ id: "t1", name: "Visa – Test 35 × 45 mm", price: 1000 }] } : early || await d.menu(body.key);
  if (!real || real.error || !real.items) return [200, { error: real && real.error === "key" ? "key" : "off" }];
  if (act === "gap") { const q = txt(body.gap, 160); if (!q) return [400, { error: "gap" }];
    const r = await book(d, (b) => { const G = list(b.gaps, 60); if (G.some((x) => x.q.toLowerCase() === q.toLowerCase())) return "known"; b.gaps = [...G, { q, day: day(d.now()) }].slice(-60); }); return [200, { ok: !r.error }]; }
  if (!d.ready) return [200, { error: "setup" }];

  const M = menu(test ? { items: real.items } : body.menu, real), H = test ? [{ role: "user", content: d.core.state({ page: "home", lang: "en", phone: "not typed yet", digital: false, help: false, lines: [], total: 0 }) + "\n[CUSTOMER] hello, two photos for the test visa please, how much" }] : talk(body.talk);
  if (!H || !M.items.length) return [400, { error: "talk" }];
  if (!test && d.many()) return [200, { error: "busy" }];
  const r = await book(d, (b) => { if (test && (b.tests || 0) >= TESTS) return "tests"; if (b.usd + HOLD > cap || b.n >= DAYMAX) return "limit"; b.usd += HOLD; b.n++; if (test) b.tests = (b.tests || 0) + 1; });
  if (r.error) return [200, { error: r.error }];

  const first = [{ role: "user", content: "The customer has just come to the iPad." }, { role: "assistant", content: JSON.stringify({ lang: "en", do: [], say: HELLO, confirm: false }) }];
  let a = null, err = "";
  try { a = await d.ask(d.core.prompt(M, { langs: LANGS }), [...first, ...H]); } catch (e) { err = WHY(e); }
  /* what an answer without a bill cost is not known: then the money kept aside stays counted, except where Claude refused before it worked */
  const usd = a ? cost(a.usage || {}, a.model) : /^(credit|key|model|busy)$/.test(err) ? 0 : HOLD;
  /* the customer does not wait for the bookkeeping; until it is done the money kept aside counts */
  const done = book(d, (b) => { b.usd += usd - HOLD; if (err) b.err = { e: err, ts: new Date(d.now()).toISOString() }; else delete b.err; });
  if (d.later && !test) d.later(done.catch(() => {})); else await done;
  if (err) return [200, { error: err === "key" || err === "credit" ? "setup" : "busy", why: test ? err : undefined }];
  if (a.stop !== "end_turn" || !a.text) return [200, { error: "no answer", why: test ? a.stop : undefined }];
  return [200, { text: a.text, ...(test ? { usd, ms: a.ms, model: a.model, usage: a.usage } : {}) }];
}
