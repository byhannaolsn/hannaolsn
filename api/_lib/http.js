import crypto from 'node:crypto';
import { lasDok, sparaDok } from './data.js';

export function send(res, status, data, headers = {}) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  for (const [k, v] of Object.entries(headers)) res.setHeader(k, v);
  res.end(JSON.stringify(data));
}

export function fail(res, err) {
  const status = err.status || 500;
  if (status >= 500) console.error(err);
  send(res, status, { fel: status >= 500 && !err.status ? 'Något gick fel på servern.' : err.message }, { 'Cache-Control': 'no-store' });
}

export const fel = (status, text) => Object.assign(new Error(text), { status });

export async function readBody(req, limit) {
  const chunks = [];
  let size = 0;
  for await (const c of req) {
    size += c.length;
    if (size > limit) throw fel(413, 'Filen är för stor.');
    chunks.push(c);
  }
  return Buffer.concat(chunks);
}

export async function readJson(req, limit = 10_000) {
  try { return JSON.parse((await readBody(req, limit)).toString() || '{}'); }
  catch (e) { if (e.status) throw e; throw fel(400, 'Ogiltig förfrågan.'); }
}

/* ---------- Inloggning ----------
   Startlösenordet ligger i miljövariabeln ADMIN_PASSWORD (sätts i Vercel).
   Byter Hanna lösenord i panelen sparas en hash av det nya (krypterat) i
   lagringen, och då gäller bara det. Tas filen admin/losenord.enc bort gäller
   ADMIN_PASSWORD igen (nödutgång om lösenordet glöms bort).
   Inloggad = en signerad cookie som gäller i 30 dagar. Byts lösenordet
   blir alla gamla inloggningar ogiltiga. */
const COOKIE = 'ho_admin';
const MAX_AGE = 60 * 60 * 24 * 30;
const LOSEN_DOK = 'admin/losenord.enc';

let cache = { tid: 0, varde: null };
async function sparatLosen() {
  if (Date.now() - cache.tid < 30_000) return cache.varde;
  const dok = await lasDok(LOSEN_DOK);
  cache = { tid: Date.now(), varde: dok };
  return dok;
}

const scrypt = (pw, salt) => new Promise((ok, nej) =>
  crypto.scrypt(pw, salt, 32, { N: 16384, r: 8, p: 1 }, (e, k) => (e ? nej(e) : ok(k))));

const ejSatt = () => fel(503, 'ADMIN_PASSWORD är inte satt på servern.');

async function key() {
  const dok = await sparatLosen();
  const pw = process.env.ADMIN_PASSWORD;
  if (!dok && !pw) throw ejSatt();
  return crypto.createHash('sha256').update('hannaolsn-admin:' + (dok ? dok.hash : pw)).digest();
}
const sign = async (v) => crypto.createHmac('sha256', await key()).update(v).digest('base64url');

function safeEqual(a, b) {
  const ha = crypto.createHash('sha256').update(a).digest();
  const hb = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(ha, hb);
}

export async function checkPassword(pw) {
  if (typeof pw !== 'string' || !pw) return false;
  const dok = await sparatLosen();
  if (dok) {
    const hash = await scrypt(pw, Buffer.from(dok.salt, 'base64'));
    return safeEqual(hash.toString('base64'), dok.hash);
  }
  const real = process.env.ADMIN_PASSWORD;
  if (!real) throw ejSatt();
  return safeEqual(pw, real);
}

export async function setPassword(pw) {
  const salt = crypto.randomBytes(16);
  const hash = (await scrypt(pw, salt)).toString('base64');
  const dok = { salt: salt.toString('base64'), hash, andrad: Date.now() };
  await sparaDok(LOSEN_DOK, dok);
  cache = { tid: Date.now(), varde: dok };
}

const isLocal = (req) => /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(req.headers.host || '');

export async function sessionCookie(req) {
  const exp = String(Math.floor(Date.now() / 1000) + MAX_AGE);
  const secure = isLocal(req) ? '' : '; Secure';
  return `${COOKIE}=${exp}.${await sign(exp)}; Path=/; Max-Age=${MAX_AGE}; HttpOnly; SameSite=Strict${secure}`;
}
export function clearCookie(req) {
  const secure = isLocal(req) ? '' : '; Secure';
  return `${COOKIE}=; Path=/; Max-Age=0; HttpOnly; SameSite=Strict${secure}`;
}

export async function isLoggedIn(req) {
  const raw = (req.headers.cookie || '').split(/;\s*/).find((c) => c.startsWith(COOKIE + '='));
  if (!raw) return false;
  const [exp, sig] = raw.slice(COOKIE.length + 1).split('.');
  if (!exp || !sig || +exp < Date.now() / 1000) return false;
  return safeEqual(sig, await sign(exp));
}

export async function requireAdmin(req) {
  if (!(await isLoggedIn(req))) throw fel(401, 'Du är inte inloggad.');
}

/** Skrivande anrop måste komma från sidan själv (skydd mot CSRF utöver SameSite). */
export function requirePost(req) {
  if (req.method !== 'POST') throw fel(405, 'Fel metod.');
  if (req.headers['x-admin'] !== '1') throw fel(400, 'Ogiltig förfrågan.');
}
