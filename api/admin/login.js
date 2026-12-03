import { send, fail, readJson, checkPassword, sessionCookie, requirePost } from '../_lib/http.js';

export default async function handler(req, res) {
  try {
    requirePost(req);
    const { losenord } = await readJson(req);
    if (!checkPassword(losenord)) {
      await new Promise((r) => setTimeout(r, 800)); // bromsar gissningar
      return send(res, 401, { fel: 'Fel lösenord.' }, { 'Cache-Control': 'no-store' });
    }
    send(res, 200, { ok: true }, { 'Set-Cookie': sessionCookie(req), 'Cache-Control': 'no-store' });
  } catch (err) { fail(res, err); }
}
