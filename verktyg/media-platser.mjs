/* Märker upp alla bilder och filmer Hanna ska kunna byta i admin (fliken "Sidor")
   och skriver listan till data/media-platser.json.

   Kör:  node verktyg/media-platser.mjs

   - Bilder: <img> vars src ligger i någon av BILDMAPPAR får data-media="<sida>-<nr>".
     Dekor (stjärnor, stickers, nålar, loggan, urklippta avatarer) hoppas över.
   - Filmer: <video> i [data-reel] eller [data-film] får data-media="<sida>-film".
   - Redan märkta element behåller sitt id, så det är ofarligt att köra igen
     efter att du lagt till nya bilder. Byten Hanna gjort är kopplade till id:t. */
import fs from 'node:fs';

const SIDOR = {
  'index.html': 'Startsidan',
  'tjanster.html': 'Tjänster',
  'portratt.html': 'Porträtt',
  'foretag.html': 'Företag',
  'brollop.html': 'Bröllop',
  'bakom-kameran.html': 'Bakom kameran',
};
const BILDMAPPAR = /^assets\/img\/(portratt|foretag|brollop|tjanster|omdomen|bakom-kameran)\//;
const HOPPA_OVER = /\b(stk|pin|star|lb__img|stage__avatar)\b/;
const HOPPA_OVER_SRC = /avatar-/;

const attr = (tag, namn) => (tag.match(new RegExp(`\\s${namn}="([^"]*)"`)) || [])[1];
const avkoda = (s) => (s || '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&nbsp;/g, ' ');

function sektioner(html) {
  // Kommentarerna "<!-- ============ 3. GALLERI – … ============" delar in sidan.
  const ut = [];
  const re = /<!--\s*=+\s*(?:\d+\.\s*)?([^=\n]+?)\s*=+/g;
  let m;
  while ((m = re.exec(html))) ut.push({ pos: m.index, namn: m[1].trim().replace(/\s+/g, ' ') });
  return (pos) => {
    let namn = 'Övrigt';
    for (const s of ut) { if (s.pos < pos) namn = s.namn; else break; }
    return namn.charAt(0) + namn.slice(1).toLowerCase();
  };
}

const platser = [];
for (const [fil, sidnamn] of Object.entries(SIDOR)) {
  const sida = fil.replace('.html', '').replace('index', 'start');
  let html = fs.readFileSync(fil, 'utf8');
  const sektion = sektioner(html);

  const befintliga = [...html.matchAll(/data-media="([^"]+)"/g)].map((m) => m[1]);
  let nr = Math.max(0, ...befintliga.map((id) => Number((id.match(/-(\d+)$/) || [])[1]) || 0));

  // Bilder
  html = html.replace(/<img\b[^>]*>/g, (tag, pos) => {
    const src = attr(tag, 'src');
    const cls = attr(tag, 'class') || '';
    if (!src || !BILDMAPPAR.test(src) || HOPPA_OVER.test(cls) || HOPPA_OVER_SRC.test(src)) return tag;
    let id = attr(tag, 'data-media');
    let ny = tag;
    if (!id) {
      id = `${sida}-${String(++nr).padStart(2, '0')}`;
      ny = tag.replace(/^<img\b/, `<img data-media="${id}"`);
    }
    platser.push({
      id, typ: 'bild', sida: fil, sidnamn, sektion: sektion(pos),
      src, alt: avkoda(attr(tag, 'alt')),
      fokus: ((attr(tag, 'style') || '').match(/object-position:\s*([^;"]+)/) || [])[1]?.trim() || null,
    });
    return ny;
  });

  // Filmer
  const sektionF = sektioner(html);
  html = html.replace(/<video\b[^>]*>[\s\S]*?<\/video>/g, (blk, pos) => {
    const tag = blk.match(/^<video\b[^>]*>/)[0];
    let id = attr(tag, 'data-media');
    let ny = blk;
    if (!id) {
      id = `${sida}-film`;
      ny = blk.replace(/^<video\b/, `<video data-media="${id}"`);
    }
    const loop = (attr(blk.match(/<source\b[^>]*>/)?.[0] || '', 'src') || '').replace(/#.*$/, '');
    const efter = html.slice(pos, pos + 1500);
    platser.push({
      id, typ: 'film', sida: fil, sidnamn, sektion: sektionF(pos),
      loop, full: attr(tag, 'data-full') || null, poster: attr(tag, 'poster') || null,
      beskrivning: avkoda(attr(tag, 'aria-label')),
      titel: avkoda((efter.match(/class="reel__cap"><b>([^<]*)<\/b>/) || [])[1] || '') || null,
      undertitel: avkoda((efter.match(/class="reel__cap"><b>[^<]*<\/b>\s*·\s*([^<]*)</) || [])[1] || '').trim() || null,
      langd: (efter.match(/<small>(?:Med ljud · )?(\d+:\d\d)<\/small>/) || [])[1] || null,
    });
    return ny;
  });

  fs.writeFileSync(fil, html);
}

fs.writeFileSync('data/media-platser.json', JSON.stringify({
  _info: 'Genereras av verktyg/media-platser.mjs – ändra inte för hand. Startvärden för varje plats Hanna kan byta i admin (Sidor).',
  platser,
}, null, 1) + '\n');
console.log(`${platser.length} platser (${platser.filter((p) => p.typ === 'film').length} filmer)`);
for (const [fil] of Object.entries(SIDOR)) console.log(' ', fil, platser.filter((p) => p.sida === fil).length);
