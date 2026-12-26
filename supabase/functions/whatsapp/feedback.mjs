// Customer feedback: the owner writes to the customer from the staff app (staff/feedback-chat.js), over GLO DIGITAL's own number.
// The first message is always one of these wordings that Meta has approved (templates.mjs hands them in); after the customer has answered, free words for 24 hours.
// The same texts stand in staff/feedback-words.js, so the owner reads exactly what goes out (tests/whatsapp-feedback.mjs compares them).
// Only feedback_gift names the discount: Meta most likely counts that one as marketing, which costs more. The others stay without it.
export const FEED = {
  feedback_sorry: {
    en: "Hello, this is GLO DIGITAL. Thank you for coming to us and for your rating of order {{1}}.\n\nSomething could have been better, and we are sorry about that. What was the reason, and how can we improve?\n\nA short reply here is enough.",
    ta: "வணக்கம், GLO DIGITAL இலிருந்து பேசுகிறோம். எங்களிடம் வந்ததற்கும், ஆர்டர் {{1}}-க்கு மதிப்பீடு தந்ததற்கும் நன்றி.\n\nஎங்களிடம் ஏதோ குறை இருந்திருக்கிறது, அதற்கு வருந்துகிறோம். என்ன காரணம்? நாங்கள் எப்படி மேம்படுத்தலாம்?\n\nஇங்கேயே சுருக்கமாகப் பதில் எழுதினால் போதும்." },
  feedback_read: {
    en: "Hello, this is GLO DIGITAL. Thank you for coming to us and for your rating of order {{1}}.\n\nWe have read what you told us. We are sorry about it and want to put it right. Is there anything else we should know?\n\nA short reply here is enough.",
    ta: "வணக்கம், GLO DIGITAL இலிருந்து பேசுகிறோம். எங்களிடம் வந்ததற்கும், ஆர்டர் {{1}}-க்கு மதிப்பீடு தந்ததற்கும் நன்றி.\n\nநீங்கள் சொன்னதைப் படித்தோம். அதற்கு வருந்துகிறோம், சரிசெய்ய விரும்புகிறோம். வேறு ஏதாவது சொல்ல வேண்டுமா?\n\nஇங்கேயே சுருக்கமாகப் பதில் எழுதினால் போதும்." },
  feedback_thanks: {
    en: "Hello, this is GLO DIGITAL. Thank you very much for coming to us and for your kind rating of order {{1}}. It means a lot to our team.",
    ta: "வணக்கம், GLO DIGITAL இலிருந்து பேசுகிறோம். எங்களிடம் வந்ததற்கும், ஆர்டர் {{1}}-க்கு நல்ல மதிப்பீடு தந்ததற்கும் மிக்க நன்றி. எங்கள் குழுவுக்கு மிகுந்த மகிழ்ச்சி." },
  feedback_gift: {
    en: "Hello, this is GLO DIGITAL. Thank you very much for coming to us and for your kind rating of order {{1}}. It means a lot to our team.\n\nAs a thank you, you have {{2}}% off your next photos, prints or frames (up to Rs. {{3}}) until {{4}}. Just tell us your phone number at the counter.",
    ta: "வணக்கம், GLO DIGITAL இலிருந்து பேசுகிறோம். எங்களிடம் வந்ததற்கும், ஆர்டர் {{1}}-க்கு நல்ல மதிப்பீடு தந்ததற்கும் மிக்க நன்றி. எங்கள் குழுவுக்கு மிகுந்த மகிழ்ச்சி.\n\nநன்றியாக, உங்கள் அடுத்த புகைப்படம், பிரிண்ட் அல்லது ஃப்ரேமுக்கு {{2}}% தள்ளுபடி (அதிகபட்சம் ரூ. {{3}}), {{4}} வரை. கவுண்டரில் உங்கள் போன் எண்ணைச் சொன்னால் போதும்." },
};
const V = ["GD-0001", "10", "500", "25 Jan 2027"];
/* what templates.mjs hands in */
export const feedWanted = () => Object.entries(FEED).flatMap(([name, T]) => ["en", "ta"].map((language) => ({ name, language, category: name === "feedback_gift" ? "MARKETING" : "UTILITY",
  components: [{ type: "BODY", text: T[language], example: { body_text: [V.slice(0, name === "feedback_gift" ? 4 : 1)] } }] })));
const today = (now) => new Date(now + 198e5).toISOString().slice(0, 10);   // Colombo
const day = (k) => new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", day: "numeric", month: "short", year: "numeric" }).format(new Date(k + "T00:00:00Z")).replace("Sept", "Sep");
/* r = one line of _sl_fb(): which wording fits, and its values */
export function feedMsg(r, now = Date.now()) {
  const no = String(r?.no || "").trim(), v = r?.vch || {}, s = +r?.stars; if (!no || !(s >= 1 && s <= 5)) return null;
  if (s <= 3) return [r.comment || (r.tags || []).length ? "feedback_read" : "feedback_sorry", [no]];
  const gift = !v.used && +v.pct > 0 && +v.cap > 0 && /^\d{4}-\d\d-\d\d$/.test(v.until || "") && v.until >= today(now);
  return gift ? ["feedback_gift", [no, String(+v.pct), String(+v.cap), day(v.until)]] : ["feedback_thanks", [no]];
}
/* op "feedback". a = { token: the phone's secret, fb: which feedback, lang, id: made on the phone, body: free words, or file: a photo to open } */
export const feedback = ({ d, out, T, fill, file }) => async (a) => {
  const fb = String(a.fb || ""), p = a.token && fb && await d.feed(String(a.token), fb); if (!p) return { status: 403, error: "rights" };
  if (a.file) return file(a.file, p.to);
  if (p.r.noWa) return { status: 400, error: "phone" };   // the bill says this customer has no WhatsApp
  const name = p.r.name || "", ref = "feedback:" + fb + ":";
  if (a.body !== undefined) {
    const body = String(a.body || "").trim(), id = String(a.id || ""); if (!body || body.length > 4096 || !/^[a-z0-9]{8,40}$/.test(id)) return { status: 400, error: "text" };
    if (!p.open) return { status: 409, error: "closed" };
    return out(p.to, p.sid, body, { type: "text", text: { body, preview_url: false } }, { ref: ref + id, name });
  }
  const m = feedMsg(p.r), lang = a.lang === "ta" ? "ta" : "en"; if (!m) return { status: 400, error: "text" };
  return out(p.to, p.sid, fill(FEED[m[0]][lang], m[1]), T(m[0], lang, m[1]), { ref: ref + "first", again: a.again === true, name });
};
