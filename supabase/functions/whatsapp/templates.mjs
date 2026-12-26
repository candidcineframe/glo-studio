// Every wording we start a chat with must be approved by Meta. The function looks once when it starts and hands in what is missing
// (English and Tamil; category Utility, only the feedback thank-you with the discount is Marketing); it never changes or deletes one. How far Meta is stands in the log: "templates: ...".
import { BILL, READY, STORE } from "./core.mjs";
import { feedWanted } from "./feedback.mjs";
const EXAMPLE = {
  en: ["GD-0001", "Passport photo ×2 · Glass frame 8×12", "Rs. 2,500", "Rs. 1,000 (Cash) · Balance: Rs. 1,500", "Mon, 28 Dec, 5:00 pm", "Questions: 077 000 0000. Please collect your frame within two months of the ready date."],
  ta: ["GD-0001", "Passport photo ×2 · Glass frame 8×12", "Rs. 2,500", "Rs. 1,000 (Cash) · மீதி: Rs. 1,500", "Mon, 28 Dec, 5:00 pm", "கேள்விகளுக்கு: 077 000 0000."],
};
const SHOP = {
  store_bank: ["OG-0001", "Glass frame 8×12", "Rs. 2,500", "Collect at GLO DIGITAL: Mon 28 Dec, once the payment shows.", "Example Bank, Wellawatte", "Example Company", "000 000 000"],
  store_price: ["OG-0001", "Photo restoration"], store_ready: ["OG-0001", "Paid in full.", "You can collect it at 118A, Galle Road, Wellawatte, Colombo 06."],
};
export const wanted = () => [...Object.entries(READY).flatMap(([name, T]) => ["en", "ta"].map((language) => ({ name, language, category: "UTILITY", components: [{ type: "BODY", text: T[language] }] }))),
  ...["en", "ta"].map((language) => ({ name: "bill_receipt", language, category: "UTILITY", components: [{ type: "BODY", text: BILL[language], example: { body_text: [EXAMPLE[language]] } }] })),
  ...Object.keys(STORE).map((name) => ({ name, language: "en", category: "UTILITY", components: [{ type: "BODY", text: STORE[name], example: { body_text: [SHOP[name]] } }] })), ...feedWanted()];
export async function templates({ fetch, token, version, account, log }) {
  if (!token || !account) return "no account";
  const url = `https://graph.facebook.com/${version}/${account}/message_templates`, headers = { Authorization: "Bearer " + token, "Content-Type": "application/json" };
  const ask = async (u, o) => { const r = await fetch(u, { headers, ...o }), j = await r.json().catch(() => ({})); if (!r.ok) { const e = j.error || {}; throw new Error([r.status, e.code, e.error_user_msg || e.message].filter(Boolean).join(" ")); } return j; };
  try {
    const have = (await ask(url + "?fields=name,language,status,category,rejected_reason&limit=200")).data || [], done = [];
    for (const w of wanted()) {
      const h = have.find((x) => x.name === w.name && x.language === w.language);
      if (h) { done.push(`${w.name} ${w.language} ${h.status} ${h.category}${h.rejected_reason && h.rejected_reason !== "NONE" ? " " + h.rejected_reason : ""}`); continue; }
      try { const j = await ask(url, { method: "POST", body: JSON.stringify(w) }); done.push(`${w.name} ${w.language} handed in, ${j.status} ${j.category}`); } catch (e) { done.push(`${w.name} ${w.language} refused: ${e.message}`); }
    }
    const t = done.join(" | "); log("templates: " + t); return t;
  } catch (e) { const t = String(e?.message || e).split(token).join("***"); log("templates: " + t); return t; }
}
