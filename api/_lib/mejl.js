/* Mejlutskick via Resend (https://resend.com).
   Miljövariabler (Vercel → Settings → Environment Variables):
     RESEND_API_KEY  nyckeln från Resend
     MAIL_FROM       avsändare, t.ex.  by.hannaolsn <info@hannaolsn.se>
                     (domänen måste vara verifierad i Resend)
   Saknas RESEND_API_KEY skickas inget – mejlet skrivs bara ut i loggen.
   Bokningen sparas ändå och syns i admin. */

export const mejlAktivt = () => Boolean(process.env.RESEND_API_KEY);
const AVSANDARE = () => process.env.MAIL_FROM || 'by.hannaolsn <info@hannaolsn.se>';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/** Ren text → enkel HTML i sajtens färger. Tomrad = nytt stycke. */
export function tillHtml(text) {
  const stycken = String(text).trim().split(/\n\s*\n/).map((p) =>
    `<p style="margin:0 0 1em">${esc(p).replace(/\n/g, '<br>')}</p>`).join('');
  return `<!doctype html><html lang="sv"><body style="margin:0;background:#fcf2e6">
<div style="max-width:560px;margin:0 auto;padding:32px 24px;font-family:Helvetica,Arial,sans-serif;font-size:16px;line-height:1.55;color:#000">
${stycken}
<p style="margin:2em 0 0;font-size:13px;letter-spacing:.18em;text-transform:uppercase;color:#56151e">by.hannaolsn</p>
</div></body></html>`;
}

/** Skickar ett mejl. Returnerar 'skickat' | 'ej-konfigurerat'. Kastar vid fel. */
export async function skickaMejl({ till, amne, text, svaraTill }) {
  if (!mejlAktivt()) {
    console.log(`\n[mejl – skickas inte, RESEND_API_KEY saknas]\nTill: ${till}\nÄmne: ${amne}\n\n${text}\n`);
    return 'ej-konfigurerat';
  }
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: AVSANDARE(), to: [till], subject: amne, text, html: tillHtml(text),
      ...(svaraTill ? { reply_to: svaraTill } : {}),
    }),
  });
  if (!res.ok) {
    let msg = res.status;
    try { msg = (await res.json()).message || msg; } catch { /* */ }
    throw new Error('Mejlet kunde inte skickas: ' + msg);
  }
  return 'skickat';
}
