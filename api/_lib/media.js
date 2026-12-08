/* Utbytbara bilder och filmer på sidorna.
   Platserna och deras startvärden: data/media-platser.json (genereras av
   verktyg/media-platser.mjs). Det Hanna bytt sparas som { id: värde } i sajt/media.json.

   Bild: { src, alt, fokus, w, h }
   Film: { kalla: 'fil', loop, full, poster, langd, titel, undertitel, beskrivning }
      eller { kalla: 'youtube' | 'vimeo', url, videoId, hash, poster, titel, undertitel, beskrivning } */
import start from '../../data/media-platser.json' with { type: 'json' };
import { lasDok, sparaDok } from './data.js';
import { listFiles, deleteFile } from './store.js';
import { fel } from './http.js';

const DOK = 'sajt/media.json';
export const UPPLADDNING_PREFIX = 'sidor/';
const platser = new Map(start.platser.map((p) => [p.id, p]));

export const hamtaMedia = async () => (await lasDok(DOK)) || {};

export async function medialista() {
  const bytt = await hamtaMedia();
  return start.platser.map((p) => ({ ...p, bytt: bytt[p.id] || null }));
}

/** Egna filer: från repot (assets/) eller uppladdade till sidor/ i lagringen. */
function egenFil(url, { kravs = false } = {}) {
  if (url == null || url === '') { if (kravs) throw fel(400, 'Fil saknas.'); return null; }
  if (typeof url !== 'string' || url.length > 500) throw fel(400, 'Ogiltig fil.');
  const ok = /^assets\/[\w./-]+$/.test(url)
    || /^\/\.local-blob\/sidor\/[\w./-]+$/.test(url)
    || /^https:\/\/[a-z0-9]+\.public\.blob\.vercel-storage\.com\/sidor\/[\w./%-]+$/i.test(url);
  if (!ok) throw fel(400, 'Filen måste vara uppladdad via admin.');
  return url;
}

const kort = (v, max) => (v == null ? null : String(v).trim().slice(0, max) || null);

/** Plockar ut video-id ur en YouTube- eller Vimeo-länk. */
export function tolkaLank(url) {
  const s = String(url || '').trim();
  let m = s.match(/(?:youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/);
  if (m) return { kalla: 'youtube', videoId: m[1], hash: null, url: s };
  m = s.match(/vimeo\.com\/(?:video\/)?(\d{6,12})(?:\/([0-9a-f]{6,20}))?(?:.*[?&]h=([0-9a-f]{6,20}))?/);
  if (m) return { kalla: 'vimeo', videoId: m[1], hash: m[2] || m[3] || null, url: s };
  throw fel(400, 'Länken känns inte igen. Klistra in en länk till en film på YouTube eller Vimeo.');
}

function rensa(plats, v) {
  if (!v || typeof v !== 'object') throw fel(400, 'Ogiltigt värde.');
  if (plats.typ === 'bild') {
    const fokus = v.fokus && /^\d{1,3}(\.\d+)?% \d{1,3}(\.\d+)?%$/.test(v.fokus) ? v.fokus : null;
    return {
      src: egenFil(v.src, { kravs: true }), alt: kort(v.alt, 300) ?? '', fokus,
      w: Number.isInteger(v.w) ? v.w : null, h: Number.isInteger(v.h) ? v.h : null,
    };
  }
  const text = { titel: kort(v.titel, 80), undertitel: kort(v.undertitel, 80), beskrivning: kort(v.beskrivning, 300) };
  if (v.kalla === 'fil') {
    return {
      kalla: 'fil', loop: egenFil(v.loop, { kravs: true }), full: egenFil(v.full), poster: egenFil(v.poster),
      langd: /^\d{1,3}:\d\d$/.test(v.langd || '') ? v.langd : null, ...text,
    };
  }
  if (v.kalla === 'lank') return { ...tolkaLank(v.url), poster: egenFil(v.poster), ...text };
  throw fel(400, 'Ogiltig filmkälla.');
}

const filerI = (v) => (v ? [v.src, v.loop, v.full, v.poster].filter((u) => u && !u.startsWith('assets/')) : []);

/** Sparar (eller återställer, om varde är null) en plats. Rensar bort uppladdade filer som inte används längre. */
export async function sparaPlats(id, varde) {
  const plats = platser.get(id);
  if (!plats) throw fel(404, 'Okänd plats.');
  const alla = await hamtaMedia();
  const gamla = filerI(alla[id]);
  if (varde == null) delete alla[id];
  else alla[id] = rensa(plats, varde);
  await sparaDok(DOK, alla);

  const anvanda = new Set(Object.values(alla).flatMap(filerI));
  const bort = gamla.filter((u) => !anvanda.has(u));
  if (bort.length) {
    const filer = await listFiles(UPPLADDNING_PREFIX);
    await Promise.all(filer.filter((f) => bort.includes(f.url)).map((f) => deleteFile(f.url).catch((e) => console.error(e))));
  }
  return alla[id] || null;
}
