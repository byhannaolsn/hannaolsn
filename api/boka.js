/* Publikt: tar emot en bokning/förfrågan från formulären (js/boka.js). */
import { nyBokning } from './_lib/bokningar.js';
import { send, fail, fel, readJson } from './_lib/http.js';

// Enkel broms mot spam: max 5 förfrågningar per IP och 10 minuter (per serverinstans).
const senaste = new Map();
function broms(ip) {
  const nu = Date.now();
  const lista = (senaste.get(ip) || []).filter((t) => nu - t < 600_000);
  if (lista.length >= 5) throw fel(429, 'För många förfrågningar på kort tid. Försök igen om en stund eller mejla info@hannaolsn.se.');
  lista.push(nu);
  senaste.set(ip, lista);
  if (senaste.size > 5000) senaste.clear();
}

export default async function handler(req, res) {
  try {
    if (req.method !== 'POST') throw fel(405, 'Fel metod.');
    if (!/^application\/json/.test(req.headers['content-type'] || '')) throw fel(415, 'Ogiltig förfrågan.');
    const host = req.headers['x-forwarded-host'] || req.headers.host;
    const origin = req.headers.origin;
    if (origin && new URL(origin).host !== host) throw fel(403, 'Ogiltig förfrågan.');

    const data = await readJson(req, 60_000);
    // Honungsfälla: ett dolt fält som bara robotar fyller i. Låtsas att allt gick bra.
    if (data.falla) return send(res, 200, { ok: true }, { 'Cache-Control': 'no-store' });

    broms(String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '').split(',')[0].trim());
    const proto = req.headers['x-forwarded-proto'] || (/^localhost|^127\./.test(host) ? 'http' : 'https');
    await nyBokning(data, { sajt: host ? `${proto}://${host}` : '' });
    send(res, 200, { ok: true }, { 'Cache-Control': 'no-store' });
  } catch (err) { fail(res, err); }
}
