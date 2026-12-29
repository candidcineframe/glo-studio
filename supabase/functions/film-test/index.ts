// film-test: the lock of tests/film-test/ (a trial of Bunny Stream with a made-up couple). Touches no table and no customer.
// Secrets: BUNNY_TEST_KEY, BUNNY_TEST_LIBRARY, BUNNY_TEST_VIDEO, FILM_TEST_PIN. Deploy with "Verify JWT" off. Delete it after the trial.
import { make } from "./core.js";

const E = (k: string) => (Deno.env.get(k) || "").trim();
const ORIGIN = "https://candidcineframe.github.io";
const run = make({ key: E("BUNNY_TEST_KEY"), library: E("BUNNY_TEST_LIBRARY"), video: E("BUNNY_TEST_VIDEO"), pin: E("FILM_TEST_PIN") });
const H = { "Access-Control-Allow-Origin": ORIGIN, "Vary": "Origin", "Access-Control-Allow-Headers": "content-type, apikey, authorization", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const out = (s: number, b: unknown) => new Response(JSON.stringify(b), { status: s, headers: { ...H, "Content-Type": "application/json", "Cache-Control": "no-store" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: H });
  if (req.method !== "POST") return out(405, { error: "bad" });
  try {
    const t = await req.text(); if (t.length > 500) return out(413, { error: "bad" });
    const { op, pin } = JSON.parse(t);
    return out(200, await run(op, pin, (req.headers.get("x-forwarded-for") || "").split(",")[0].trim()));
  } catch { return out(400, { error: "bad" }); }
});
