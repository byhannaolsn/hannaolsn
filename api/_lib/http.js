import crypto from 'node:crypto';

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

export async function readBody(req, limit) {
  const chunks = [];
  let size = 0;
  for await (const c of req) {
    size += c.length;
    if (size > limit) throw Object.assign(new Error('Filen är för stor.'), { status: 413 });
    chunks.push(c);
  }
  return Buffer.concat(chunks);
}

export async function readJson(req) {
  try { return JSON.parse((await readBody(req, 10_000)).toString() || '{}'); }
  catch (e) { if (e.status) throw e; throw Object.assign(new Error('Ogiltig förfrågan.'), { status: 400 }); }
}

/* ---------- Inloggning ----------
   Lösenordet ligger i miljövariabeln ADMIN_PASSWORD (sätts i Vercel).
   Inloggad = en signerad cookie som gäller i 30 dagar. Byts lösenordet
   blir alla gamla inloggningar ogiltiga. */
const COOKIE = 'ho_admin';
const MAX_AGE = 60 * 60 * 24 * 30;

function key() {
  const pw = process.env.ADMIN_PASSWORD;
  if (!pw) throw Object.assign(new Error('ADMIN_PASSWORD är inte satt på servern.'), { status: 503 });
  return crypto.createHash('sha256').update('hannaolsn-admin:' + pw).digest();
}
const sign = (v) => crypto.createHmac('sha256', key()).update(v).digest('base64url');

function safeEqual(a, b) {
  const ha = crypto.createHash('sha256').update(a).digest();
  const hb = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(ha, hb);
}

export function checkPassword(pw) {
  const real = process.env.ADMIN_PASSWORD;
  if (!real) throw Object.assign(new Error('ADMIN_PASSWORD är inte satt på servern.'), { status: 503 });
  return typeof pw === 'string' && safeEqual(pw, real);
}

const isLocal = (req) => /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(req.headers.host || '');

export function sessionCookie(req) {
  const exp = String(Math.floor(Date.now() / 1000) + MAX_AGE);
  const secure = isLocal(req) ? '' : '; Secure';
  return `${COOKIE}=${exp}.${sign(exp)}; Path=/; Max-Age=${MAX_AGE}; HttpOnly; SameSite=Strict${secure}`;
}
export function clearCookie(req) {
  const secure = isLocal(req) ? '' : '; Secure';
  return `${COOKIE}=; Path=/; Max-Age=0; HttpOnly; SameSite=Strict${secure}`;
}

export function isLoggedIn(req) {
  const raw = (req.headers.cookie || '').split(/;\s*/).find((c) => c.startsWith(COOKIE + '='));
  if (!raw) return false;
  const [exp, sig] = raw.slice(COOKIE.length + 1).split('.');
  if (!exp || !sig || +exp < Date.now() / 1000) return false;
  return safeEqual(sig, sign(exp));
}

export function requireAdmin(req) {
  if (!isLoggedIn(req)) throw Object.assign(new Error('Du är inte inloggad.'), { status: 401 });
}

/** Skrivande anrop måste komma från sidan själv (skydd mot CSRF utöver SameSite). */
export function requirePost(req) {
  if (req.method !== 'POST') throw Object.assign(new Error('Fel metod.'), { status: 405 });
  if (req.headers['x-admin'] !== '1') throw Object.assign(new Error('Ogiltig förfrågan.'), { status: 400 });
}
