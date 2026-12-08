/* GET: alla bokningar, nyast först.
   POST { id, status: 'ny' | 'hanterad' }  eller  { id, taBort: true } */
import { allaBokningar, satStatus, taBortBokning } from '../_lib/bokningar.js';
import { send, fail, readJson, requireAdmin, requirePost } from '../_lib/http.js';

export default async function handler(req, res) {
  try {
    if (req.method === 'POST') {
      requirePost(req);
      await requireAdmin(req);
      const { id, status, taBort } = await readJson(req);
      if (taBort) { await taBortBokning(id); return send(res, 200, { ok: true }, { 'Cache-Control': 'no-store' }); }
      return send(res, 200, { bokning: await satStatus(id, status) }, { 'Cache-Control': 'no-store' });
    }
    await requireAdmin(req);
    send(res, 200, { bokningar: await allaBokningar() }, { 'Cache-Control': 'no-store' });
  } catch (err) { fail(res, err); }
}
