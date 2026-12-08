/* GET: prislistan för admin.  POST { priser: { id: belopp } }: sparar ändringar. */
import { prislista, sparaPriser } from '../_lib/priser.js';
import { send, fail, readJson, requireAdmin, requirePost } from '../_lib/http.js';

export default async function handler(req, res) {
  try {
    if (req.method === 'POST') {
      requirePost(req);
      await requireAdmin(req);
      const { priser } = await readJson(req);
      await sparaPriser(priser);
    } else {
      await requireAdmin(req);
    }
    send(res, 200, { grupper: await prislista() }, { 'Cache-Control': 'no-store' });
  } catch (err) { fail(res, err); }
}
