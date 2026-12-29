// The rules of the film test page: who may play the test film, and for how long. No customers, no database.
// Bunny Stream's rule: token = SHA-256 of (security key + video id + expiry in seconds), written in hex.
export const HOURS = 6;            // longer than any film, so it never stops halfway
const TRIES = 5, WAIT = 15 * 60e3; // five wrong PINs = 15 minutes, as on the couple's page

const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, "0")).join("");
const sha = async (s) => hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)));

export function make({ key, library, video, pin, now = Date.now }) {
  const ready = !!key && /^\d+$/.test(library || "") && /^[0-9a-f-]{36}$/.test(video || "") && /^\d{6}$/.test(pin || "");
  const wrong = new Map(); // visitor -> {n, until}; kept only while the function is awake, enough for a test
  const link = async () => {
    const expires = Math.floor(now() / 1000) + HOURS * 3600;
    return { ok: true, url: `https://player.mediadelivery.net/embed/${library}/${video}?token=${await sha(key + video + expires)}&expires=${expires}&autoplay=false` };
  };
  return async (op, given, who) => {
    if (!ready) return { error: "setup" };
    if (op === "highlight") return link(); // opens with the link alone
    if (op !== "main") return { error: "bad" };
    let w = wrong.get(who);
    if (w && w.until && w.until <= now()) { wrong.delete(who); w = null; }
    if (w && w.until) return { error: "locked" };
    if (await sha(String(given ?? "")) === await sha(pin)) { wrong.delete(who); return link(); }
    w = w || { n: 0, until: 0 }; w.n++; if (w.n >= TRIES) w.until = now() + WAIT;
    if (wrong.size > 5000) wrong.clear();
    wrong.set(who, w);
    return { error: w.until ? "locked" : "pin", left: Math.max(0, TRIES - w.n) };
  };
}
