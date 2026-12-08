/* Lokal server för att testa galleri + admin utan Vercel.
   Kör:  npm run dev   → http://localhost:5180
   Lösenord: ADMIN_PASSWORD i .env.local (se .env.example).
   Uppladdade bilder hamnar i .local-blob/ (ignoreras av git). */
import http from 'node:http';
import { promises as fs, readFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const ROOT = process.cwd();
const PORT = Number(process.env.PORT || process.argv[2]) || 5180;

try {
  for (const line of readFileSync(path.join(ROOT, '.env.local'), 'utf8').split('\n')) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
    if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
} catch { /* ingen .env.local */ }

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript',
  '.json': 'application/json', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png',
  '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.mp4': 'video/mp4', '.ico': 'image/x-icon',
};

http.createServer(async (req, res) => {
  const { pathname } = new URL(req.url, 'http://localhost');
  try {
    if (pathname.startsWith('/api/')) {
      const file = path.join(ROOT, pathname + '.js');
      if (!file.startsWith(path.join(ROOT, 'api')) || pathname.includes('/_')) throw Object.assign(new Error(), { code: 'ENOENT' });
      await fs.access(file);
      const mod = await import(pathToFileURL(file).href);
      return await mod.default(req, res);
    }
    // Rena adresser som på Vercel (cleanUrls): /tjanster → tjanster.html, /x.html → 308 till /x
    const ren = pathname.match(/^(.*?)(?:\/index)?\.html$/);
    if (ren) { res.writeHead(308, { Location: (ren[1] || '/') + new URL(req.url, 'http://localhost').search }); return res.end(); }
    let file = path.join(ROOT, decodeURIComponent(pathname));
    if (!file.startsWith(ROOT)) { res.statusCode = 403; return res.end(); }
    const st = await fs.stat(file).catch(() => null);
    if (st?.isDirectory()) file = path.join(file, 'index.html');
    else if (!st && !path.extname(file)) file += '.html';
    const body = await fs.readFile(file);
    res.setHeader('Content-Type', TYPES[path.extname(file).toLowerCase()] || 'application/octet-stream');
    res.end(body);
  } catch (err) {
    if (err.code !== 'ENOENT') console.error(err);
    res.statusCode = err.code === 'ENOENT' ? 404 : 500;
    res.end(err.code === 'ENOENT' ? 'Hittades inte' : 'Serverfel');
  }
}).listen(PORT, () => console.log(`by.hannaolsn dev → http://localhost:${PORT}`));
