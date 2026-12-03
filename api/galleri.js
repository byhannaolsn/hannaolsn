import { getGallery } from './_lib/gallery.js';
import { send, fail } from './_lib/http.js';

export default async function handler(req, res) {
  try {
    const bilder = (await getGallery()).map(({ src, w, h }) => ({ src, w, h }));
    send(res, 200, { bilder }, { 'Cache-Control': 'public, max-age=0, s-maxage=30, stale-while-revalidate=300' });
  } catch (err) { fail(res, err); }
}
