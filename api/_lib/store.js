/* Bildlagring.
   På Vercel: Vercel Blob (kräver BLOB_READ_WRITE_TOKEN, sätts när en Blob-store kopplas till projektet).
   Lokalt utan token: mappen .local-blob/ (används bara av dev-server.mjs). */
import { promises as fs } from 'node:fs';
import path from 'node:path';

const LOCAL_DIR = path.join(process.cwd(), '.local-blob');
const useBlob = () => Boolean(process.env.BLOB_READ_WRITE_TOKEN);
const onVercel = () => Boolean(process.env.VERCEL);

function assertReady() {
  if (!useBlob() && onVercel()) {
    const err = new Error('Bildlagringen är inte kopplad (BLOB_READ_WRITE_TOKEN saknas).');
    err.status = 503;
    throw err;
  }
}

/** Alla filer under prefix: [{ pathname, url, uploadedAt }] */
export async function listFiles(prefix) {
  assertReady();
  if (useBlob()) {
    const { list } = await import('@vercel/blob');
    const out = [];
    let cursor;
    do {
      const r = await list({ prefix, cursor, limit: 1000 });
      out.push(...r.blobs.map((b) => ({ pathname: b.pathname, url: b.url, uploadedAt: new Date(b.uploadedAt).getTime() })));
      cursor = r.hasMore ? r.cursor : undefined;
    } while (cursor);
    return out;
  }
  const out = [];
  async function walk(dir) {
    let entries = [];
    try { entries = await fs.readdir(dir, { withFileTypes: true }); } catch { return; }
    for (const e of entries) {
      const full = path.join(dir, e.name);
      if (e.isDirectory()) await walk(full);
      else {
        const pathname = path.relative(LOCAL_DIR, full).split(path.sep).join('/');
        if (pathname.startsWith(prefix)) {
          const st = await fs.stat(full);
          out.push({ pathname, url: '/.local-blob/' + pathname, uploadedAt: st.mtimeMs });
        }
      }
    }
  }
  await walk(LOCAL_DIR);
  return out;
}

/** Läser en fil direkt från lagringen (förbi CDN-cachen). null om den inte finns. */
export async function readFile(pathname) {
  assertReady();
  if (useBlob()) {
    const { get } = await import('@vercel/blob');
    let r;
    try { r = await get(pathname, { access: 'public', useCache: false }); }
    catch (err) { if (err?.constructor?.name === 'BlobNotFoundError') return null; throw err; }
    if (!r || r.statusCode !== 200) return null;
    return Buffer.from(await new Response(r.stream).arrayBuffer());
  }
  try { return await fs.readFile(path.join(LOCAL_DIR, pathname)); }
  catch (err) { if (err.code === 'ENOENT') return null; throw err; }
}

export async function putFile(pathname, body, contentType, { maxAge } = {}) {
  assertReady();
  if (useBlob()) {
    const { put } = await import('@vercel/blob');
    const r = await put(pathname, body, {
      access: 'public', contentType, addRandomSuffix: false, allowOverwrite: true,
      ...(maxAge ? { cacheControlMaxAge: maxAge } : {}),
    });
    return { pathname: r.pathname, url: r.url };
  }
  const full = path.join(LOCAL_DIR, pathname);
  await fs.mkdir(path.dirname(full), { recursive: true });
  await fs.writeFile(full, body);
  return { pathname, url: '/.local-blob/' + pathname };
}

export async function deleteFile(urlOrPathname) {
  assertReady();
  if (useBlob()) {
    const { del } = await import('@vercel/blob');
    return del(urlOrPathname);
  }
  const pathname = urlOrPathname.replace(/^\/\.local-blob\//, '');
  await fs.rm(path.join(LOCAL_DIR, pathname), { force: true });
}
