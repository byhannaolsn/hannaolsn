import { send, isLoggedIn } from '../_lib/http.js';

export default function handler(req, res) {
  let inloggad = false;
  try { inloggad = isLoggedIn(req); } catch { /* lösenord ej satt */ }
  send(res, 200, { inloggad }, { 'Cache-Control': 'no-store' });
}
