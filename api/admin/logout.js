import { send, fail, clearCookie, requirePost } from '../_lib/http.js';

export default async function handler(req, res) {
  try {
    requirePost(req);
    send(res, 200, { ok: true }, { 'Set-Cookie': clearCookie(req), 'Cache-Control': 'no-store' });
  } catch (err) { fail(res, err); }
}
