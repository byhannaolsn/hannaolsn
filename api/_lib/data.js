/* Små JSON-dokument i samma lagring som bilderna (Vercel Blob / .local-blob lokalt).

   Blob-storen är publik, så allt som är känsligt (bokningar med kunduppgifter,
   lösenordet) sparas KRYPTERAT (AES-256-GCM). Nyckeln härleds ur
   DATA_SECRET om den finns, annars ur BLOB_READ_WRITE_TOKEN. Byts den nyckeln
   går gamla bokningar inte längre att läsa – byt den alltså inte i onödan. */
import crypto from 'node:crypto';
import { readFile, putFile, listFiles, deleteFile } from './store.js';

function nyckel() {
  const hemlighet = process.env.DATA_SECRET || process.env.BLOB_READ_WRITE_TOKEN || 'lokal-utveckling';
  return crypto.createHash('sha256').update('hannaolsn-data:' + hemlighet).digest();
}

function kryptera(obj) {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', nyckel(), iv);
  const data = Buffer.concat([c.update(JSON.stringify(obj), 'utf8'), c.final()]);
  return Buffer.concat([Buffer.from('HO1'), iv, c.getAuthTag(), data]);
}

function dekryptera(buf) {
  if (buf.subarray(0, 3).toString() !== 'HO1') throw new Error('Okänt format.');
  const iv = buf.subarray(3, 15);
  const tag = buf.subarray(15, 31);
  const d = crypto.createDecipheriv('aes-256-gcm', nyckel(), iv);
  d.setAuthTag(tag);
  return JSON.parse(Buffer.concat([d.update(buf.subarray(31)), d.final()]).toString('utf8'));
}

/** Läser ett dokument. null om det inte finns. */
export async function lasDok(pathname) {
  const buf = await readFile(pathname);
  if (!buf) return null;
  return pathname.endsWith('.enc') ? dekryptera(buf) : JSON.parse(buf.toString('utf8'));
}

/** Sparar ett dokument. Slutar namnet på .enc krypteras det. */
export async function sparaDok(pathname, data) {
  const krypt = pathname.endsWith('.enc');
  const body = krypt ? kryptera(data) : Buffer.from(JSON.stringify(data));
  await putFile(pathname, body, krypt ? 'application/octet-stream' : 'application/json', { maxAge: 60 });
}

export async function listaDok(prefix) {
  return listFiles(prefix);
}

export async function taBortDok(pathname) {
  const fil = (await listFiles(pathname)).find((f) => f.pathname === pathname);
  if (fil) await deleteFile(fil.url);
}
