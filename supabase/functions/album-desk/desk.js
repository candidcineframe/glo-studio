/* album-desk, the rules (28 Dec 2026): what the customer's page may ask. index.ts hands in the database, Google and the clock; tests/album-desk.mjs and the test copy hand in made-up ones.
   sql(act, args, ip)  album_do() in setup-album-desk.sql: accounts, sign-in, orders, messages. It checks the sign-in every time
   google(op, args, origin)  the job folders of office-google/core.js, nothing else of the office account
   The customer's browser sends each file straight to Google with a one-time address, so no file passes through our server or the database. */
const OPEN = ['prices', 'join', 'in', 'out', 'list', 'me', 'order', 'see', 'say'];
export const FILES = 5000, ONE = 50e9, ALL = 300e9, SPARE = 30e9;
const KINDS = /\.(jpe?g|png|webp|heic|heif|gif|tiff?|bmp|psd|psb|ai|eps|svg|indd|idml|pdf|dng|cr2|cr3|crw|nef|nrw|arw|srf|sr2|raf|orf|rw2|pef|raw|3fr|iiq|xmp|mp4|mov|m4v|avi|mts|m2ts|mxf|mkv|wmv|braw|r3d|crm|mp3|wav|m4a|aac|aif|aiff|srt|xml|fcpxml|lrf|insv|zip|rar|7z|txt|docx?|xlsx?|csv)$/i;
export const okFile = n => KINDS.test(n);
const err = code => Object.assign(new Error(code), { code });

export function make({ sql, google, now = () => Date.now() }) {
  const memo = new Map(); let room = null;
  const ask = async (act, args, ip) => { const r = await sql(act, args, ip); if (!r || r.error) throw err(r && r.error || 'busy'); return r; };
  /* how much is in the folder now, page by page */
  async function have(folder) { const L = []; let page = ''; do { const r = await google('jobs.list', { folder, page }); L.push(...r.files); page = r.nextPageToken || ''; } while (page); return L.map(f => ({ name: f.name, size: +f.size || 0 })); }
  const sum = L => L.reduce((s, f) => s + f.size, 0);
  async function space() { if (!room || room.at < now() - 60000) room = { at: now(), ...await google('jobs.room', {}) }; return room.limit ? room.limit - room.used : Infinity; }

  async function run(op, a, { ip = '', origin = '' } = {}) {
    a = a && typeof a === 'object' && !Array.isArray(a) ? a : {};
    if (OPEN.includes(op)) return ask(op, a, ip);
    /* before the first file: the folder of the order, and what is already in it, so a broken upload goes on where it stopped */
    if (op === 'open') {
      const w = await ask('where', a, ip); let folder = w.folder;
      if (!folder) {
        const f = await google('jobs.folder', { job: w.name.replace(/[\\/:*?"<>|]+/g, ' ').replace(/ +/g, ' '), kind: 'received', at: w.at });
        /* the designer opens it with the link, like the other job folders. Only GLO Books shows that link */
        await google('jobs.share', { folder: f.id, on: true });
        await ask('folder', { t: a.t, job: a.job, folder: f.id, link: f.link, at: f.job }, ip); folder = f.id;
      }
      const L = await have(folder); memo.set(folder, { n: L.length, bytes: sum(L), at: now() });
      return { have: L };
    }
    if (op === 'file') {
      const name = String(a.name || '').replace(/[\\/\r\n]+/g, ' ').trim().slice(-200), size = +a.size;
      if (!name || !okFile(name)) throw err('kind');
      if (!(size > 0) || size > ONE) throw err('size');
      const w = await ask('where', a, ip); if (!w.folder) throw err('bad');
      let m = memo.get(w.folder); if (!m || m.at < now() - 6e5) { const L = await have(w.folder); m = { n: L.length, bytes: sum(L), at: now() }; memo.set(w.folder, m); }
      if (m.n + 1 > FILES || m.bytes + size > ALL) throw err('full');
      if (await space() - size < SPARE) throw err('room');
      const u = await google('jobs.upload', { folder: w.folder, name, size, type: a.type }, origin); m.n++; m.bytes += size;
      return { url: u.url };
    }
    if (op === 'sent') { const w = await ask('where', a, ip); if (!w.folder) throw err('bad'); const L = await have(w.folder); return ask('sent', { t: a.t, job: a.job, n: L.length, bytes: sum(L) }, ip); }
    throw err('bad');
  }
  return { run };
}
