/* Publikt: det Hanna ändrat i admin – priser och utbytta bilder/filmer.
   Används av js/innehall.js på sajten. */
import { hamtaPriser } from './_lib/priser.js';
import { hamtaMedia } from './_lib/media.js';
import { send, fail } from './_lib/http.js';

export default async function handler(req, res) {
  try {
    const [priser, media] = await Promise.all([hamtaPriser(), hamtaMedia()]);
    send(res, 200, { priser, media }, {
      // Webbläsaren frågar alltid på nytt; Vercels CDN cachar i 60 s.
      'Cache-Control': 'public, max-age=0, must-revalidate',
      'Vercel-CDN-Cache-Control': 'max-age=60, stale-while-revalidate=600',
    });
  } catch (err) { fail(res, err); }
}
