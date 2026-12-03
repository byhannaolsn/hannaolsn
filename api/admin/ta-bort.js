import { removeImage } from '../_lib/gallery.js';
import { send, fail, readJson, requireAdmin, requirePost } from '../_lib/http.js';

export default async function handler(req, res) {
  try {
    requirePost(req);
    requireAdmin(req);
    const { id } = await readJson(req);
    if (typeof id !== 'string') throw Object.assign(new Error('Ogiltigt id.'), { status: 400 });
    await removeImage(id);
    send(res, 200, { ok: true }, { 'Cache-Control': 'no-store' });
  } catch (err) { fail(res, err); }
}
