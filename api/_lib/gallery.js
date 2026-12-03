/* Galleriets innehåll =
     1. bilder Hanna laddat upp   (Blob: galleri/bilder/<tid>-<b>x<h>-<namn>.webp), nyast först
     2. startbilderna i data/galleri-start.json, utom de hon tagit bort
        (en borttagen startbild markeras med en tom fil: galleri/dolda/<id>) */
import startData from '../../data/galleri-start.json' with { type: 'json' };
import { listFiles, putFile, deleteFile } from './store.js';

export const UPLOAD_PREFIX = 'galleri/bilder/';
const HIDDEN_PREFIX = 'galleri/dolda/';

const b64 = (s) => Buffer.from(s).toString('base64url');

const startImages = async () => startData.bilder;

export async function getGallery() {
  const [files, start] = await Promise.all([listFiles('galleri/'), startImages()]);
  const hidden = new Set(files.filter((f) => f.pathname.startsWith(HIDDEN_PREFIX)).map((f) => f.pathname.slice(HIDDEN_PREFIX.length)));

  const uploads = files
    .filter((f) => f.pathname.startsWith(UPLOAD_PREFIX))
    .sort((a, b) => b.uploadedAt - a.uploadedAt)
    .map((f) => {
      const m = f.pathname.match(/-(\d+)x(\d+)-[^/]*$/);
      return { id: 'up:' + f.url, src: f.url, w: m ? +m[1] : undefined, h: m ? +m[2] : undefined, typ: 'uppladdad', datum: f.uploadedAt };
    });

  const starts = start
    .filter((b) => !hidden.has(b64(b.src)))
    .map((b) => ({ id: 'start:' + b.src, src: '/' + b.src, w: b.w, h: b.h, typ: 'start' }));

  return [...uploads, ...starts];
}

export async function removeImage(id) {
  if (id.startsWith('up:')) {
    const url = id.slice(3);
    const files = await listFiles(UPLOAD_PREFIX);
    if (!files.some((f) => f.url === url)) throw Object.assign(new Error('Bilden finns inte.'), { status: 404 });
    await deleteFile(url);
    return;
  }
  if (id.startsWith('start:')) {
    const src = id.slice(6);
    const start = await startImages();
    if (!start.some((b) => b.src === src)) throw Object.assign(new Error('Bilden finns inte.'), { status: 404 });
    await putFile(HIDDEN_PREFIX + b64(src), Buffer.from(''), 'text/plain');
    return;
  }
  throw Object.assign(new Error('Okänt id.'), { status: 400 });
}

