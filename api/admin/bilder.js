/* Galleriet i admin.  GET: alla bilder.  POST { id }: tar bort en bild. */
import { getGallery, removeImage } from '../_lib/gallery.js';
import { send, fail, fel, readJson, requireAdmin, requirePost } from '../_lib/http.js';

export default async function handler(req, res) {
  try {
    if (req.method === 'POST') {
      requirePost(req);
      await requireAdmin(req);
      const { id } = await readJson(req);
      if (typeof id !== 'string') throw fel(400, 'Ogiltigt id.');
      await removeImage(id);
      return send(res, 200, { ok: true }, { 'Cache-Control': 'no-store' });
    }
    await requireAdmin(req);
    send(res, 200, { bilder: await getGallery() }, { 'Cache-Control': 'no-store' });
  } catch (err) { fail(res, err); }
}
