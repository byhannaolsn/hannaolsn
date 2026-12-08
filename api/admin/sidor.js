/* Utbytbara bilder och filmer på sidorna (admin-fliken "Sidor").
   GET                         → { platser, direktuppladdning }
   POST { id, varde }          → sparar en plats (varde: null = återställ originalet)
   POST { type: 'blob.generate-client-token', … }
                               → (från @vercel/blob/client) nyckel för att ladda upp en film
                                 direkt till Blob – filmer är för stora för en vanlig funktion.
   POST <videofil>  (bara lokalt, utan Blob) → sparar filmen i .local-blob/sidor/film/ */
import { medialista, sparaPlats, UPPLADDNING_PREFIX } from '../_lib/media.js';
import { putFile } from '../_lib/store.js';
import { send, fail, fel, readBody, readJson, requireAdmin, requirePost } from '../_lib/http.js';

const FILMTYPER = ['video/mp4', 'video/webm', 'video/quicktime'];
const MAX_FILM = 500 * 1024 * 1024;
const direkt = () => Boolean(process.env.BLOB_READ_WRITE_TOKEN);

const filnamn = (s) => String(s || 'film').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .toLowerCase().replace(/[^a-z0-9.]+/g, '-').replace(/^-|-$/g, '').slice(-60) || 'film.mp4';

export default async function handler(req, res) {
  try {
    if (req.method !== 'POST') {
      await requireAdmin(req);
      return send(res, 200, { platser: await medialista(), direktuppladdning: direkt() }, { 'Cache-Control': 'no-store' });
    }
    await requireAdmin(req);
    const typ = String(req.headers['content-type'] || '');

    // Lokal filmuppladdning (dev-server utan Blob-token)
    if (typ.startsWith('video/')) {
      requirePost(req);
      if (direkt()) throw fel(400, 'Filmer laddas upp direkt till lagringen.');
      if (!FILMTYPER.includes(typ.split(';')[0])) throw fel(415, 'Filmen måste vara MP4, WebM eller MOV.');
      const body = await readBody(req, MAX_FILM);
      const namn = new URL(req.url, 'http://x').searchParams.get('namn');
      const saved = await putFile(`${UPPLADDNING_PREFIX}film/${Date.now()}-${filnamn(namn)}`, body, typ);
      return send(res, 200, { url: saved.url }, { 'Cache-Control': 'no-store' });
    }

    const body = await readJson(req, 50_000);
    if (body.type === 'blob.generate-client-token' || body.type === 'blob.upload-completed') {
      const { handleUpload } = await import('@vercel/blob/client');
      const svar = await handleUpload({
        body, request: req,
        onBeforeGenerateToken: async (pathname) => {
          if (!pathname.startsWith(UPPLADDNING_PREFIX + 'film/')) throw fel(400, 'Ogiltig sökväg.');
          return { allowedContentTypes: FILMTYPER, maximumSizeInBytes: MAX_FILM, addRandomSuffix: true };
        },
      });
      return send(res, 200, svar, { 'Cache-Control': 'no-store' });
    }

    requirePost(req);
    const { id, varde } = body;
    if (typeof id !== 'string') throw fel(400, 'Ogiltigt id.');
    send(res, 200, { varde: await sparaPlats(id, varde ?? null) }, { 'Cache-Control': 'no-store' });
  } catch (err) { fail(res, err); }
}
