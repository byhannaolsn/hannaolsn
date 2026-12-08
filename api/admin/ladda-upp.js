/* ?mal=sidor → bilden sparas för en plats på sidorna (fliken Sidor), annars till galleriet.
   Tar emot en bild (rå fil i bodyn), gör om den till WebP och sparar den.
   Webbläsaren har redan förminskat bilden innan den skickas (se js/admin.js),
   så den håller sig under Vercels gräns på 4,5 MB per anrop. */
import sharp from 'sharp';
import { putFile } from '../_lib/store.js';
import { UPLOAD_PREFIX } from '../_lib/gallery.js';
import { UPPLADDNING_PREFIX } from '../_lib/media.js';
import { send, fail, readBody, requireAdmin, requirePost } from '../_lib/http.js';

const MAX_SIDA = 2560;   // längsta sidan i px
const KVALITET = 82;     // WebP-kvalitet

function slug(name) {
  return (name || 'bild')
    .replace(/\.[^.]+$/, '')
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
    .slice(0, 40) || 'bild';
}

export default async function handler(req, res) {
  try {
    requirePost(req);
    await requireAdmin(req);
    const input = await readBody(req, 4_400_000);
    if (!input.length) throw Object.assign(new Error('Ingen fil.'), { status: 400 });

    let out;
    try {
      out = await sharp(input, { failOn: 'error' })
        .rotate()
        .resize({ width: MAX_SIDA, height: MAX_SIDA, fit: 'inside', withoutEnlargement: true })
        .webp({ quality: KVALITET })
        .toBuffer({ resolveWithObject: true });
    } catch {
      throw Object.assign(new Error('Filen gick inte att läsa som en bild.'), { status: 415 });
    }

    const params = new URL(req.url, 'http://x').searchParams;
    const namn = params.get('namn');
    const sidor = params.get('mal') === 'sidor';
    const { width: w, height: h } = out.info;
    const pathname = `${sidor ? UPPLADDNING_PREFIX + 'bilder/' : UPLOAD_PREFIX}${Date.now()}-${w}x${h}-${slug(namn)}.webp`;
    const saved = await putFile(pathname, out.data, 'image/webp');
    send(res, 200, { bild: { id: sidor ? null : 'up:' + saved.url, src: saved.url, w, h, typ: 'uppladdad' } }, { 'Cache-Control': 'no-store' });
  } catch (err) { fail(res, err); }
}
