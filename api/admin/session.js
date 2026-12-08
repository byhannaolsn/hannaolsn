/* GET:  { inloggad }
   POST { atgard: 'logga-ut' }                               loggar ut
   POST { atgard: 'byt-losenord', nuvarande, nytt }           byter lösenord
   (Samlat i en fil – Vercels gratisplan tillåter max 12 funktioner.) */
import {
  send, fail, fel, readJson, isLoggedIn, requireAdmin, requirePost,
  checkPassword, setPassword, sessionCookie, clearCookie,
} from '../_lib/http.js';

export default async function handler(req, res) {
  try {
    if (req.method !== 'POST') {
      let inloggad = false;
      try { inloggad = await isLoggedIn(req); } catch { /* lösenord ej satt */ }
      return send(res, 200, { inloggad }, { 'Cache-Control': 'no-store' });
    }
    requirePost(req);
    const { atgard, nuvarande, nytt } = await readJson(req);

    if (atgard === 'logga-ut') {
      return send(res, 200, { ok: true }, { 'Set-Cookie': clearCookie(req), 'Cache-Control': 'no-store' });
    }
    if (atgard === 'byt-losenord') {
      await requireAdmin(req);
      if (!(await checkPassword(nuvarande))) {
        await new Promise((r) => setTimeout(r, 800));
        throw fel(400, 'Nuvarande lösenord stämmer inte.');
      }
      if (typeof nytt !== 'string' || nytt.length < 8) throw fel(400, 'Det nya lösenordet måste ha minst 8 tecken.');
      if (nytt.length > 200) throw fel(400, 'Lösenordet är för långt.');
      await setPassword(nytt);
      // Alla andra inloggningar blir ogiltiga – den här enheten får en ny cookie.
      return send(res, 200, { ok: true }, { 'Set-Cookie': await sessionCookie(req), 'Cache-Control': 'no-store' });
    }
    throw fel(400, 'Okänd åtgärd.');
  } catch (err) { fail(res, err); }
}
