import { getGallery } from '../_lib/gallery.js';
import { send, fail, requireAdmin } from '../_lib/http.js';

export default async function handler(req, res) {
  try {
    requireAdmin(req);
    send(res, 200, { bilder: await getGallery() }, { 'Cache-Control': 'no-store' });
  } catch (err) { fail(res, err); }
}
