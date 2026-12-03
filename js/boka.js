/* ==========================================================================
   Bokningsformulären (boka-*.html och kontakt.html)

   Hur formuläret skickas:
   - FORM_ENDPOINT tom  → besökarens mejlprogram öppnas med allt ifyllt,
                          adresserat till MAIL_TO. Fungerar direkt men kräver
                          att besökaren trycker "skicka" i sitt mejlprogram.
   - FORM_ENDPOINT satt → formuläret skickas i bakgrunden (t.ex. Formspree
                          eller Web3Forms) och tack-rutan visas direkt.
   ========================================================================== */
(() => {
  const FORM_ENDPOINT = '';
  const MAIL_TO = 'info@hannaolsn.se';

  document.querySelectorAll('[data-booking]').forEach((form) => {
    const card = form.closest('.bk-card');
    const done = card.querySelector('[data-done]');
    const error = form.querySelector('[data-error]');

    // Fritextrutan under "Var hörde du talas om mig?" visas för vissa svar
    const more = form.querySelector('[data-ref-more]');
    if (more) {
      form.addEventListener('change', (e) => {
        if (e.target.name !== 'hittade') return;
        const show = e.target.hasAttribute('data-more');
        more.hidden = !show;
        if (!show) more.querySelector('input').value = '';
      });
    }

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!form.reportValidity()) return;
      error.hidden = true;

      const lines = collect(form);
      const who = form.querySelector('[data-who]')?.value.trim();
      const subject = form.dataset.subject + (who ? ` – ${who}` : '');

      if (FORM_ENDPOINT) {
        const data = new FormData(form);
        data.append('_subject', subject);
        try {
          const res = await fetch(FORM_ENDPOINT, { method: 'POST', body: data, headers: { Accept: 'application/json' } });
          if (!res.ok) throw new Error(res.status);
        } catch {
          error.hidden = false;
          return;
        }
      } else {
        const body = `${lines.join('\n\n')}\n`;
        window.location.href = `mailto:${MAIL_TO}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
        done.querySelector('[data-mail-note]').hidden = false;
      }

      form.hidden = true;
      card.querySelector('.bk-card__head').hidden = true;
      done.hidden = false;
      done.focus();
    });
  });

  /** "Etikett: svar" för varje ifyllt fält, i formulärets ordning. */
  function collect(form) {
    const out = [];
    const seen = new Set();
    form.querySelectorAll('[data-label]').forEach((field) => {
      if (seen.has(field)) return;
      seen.add(field);
      const values = [...field.querySelectorAll('input, select, textarea')]
        .filter((el) => el.type !== 'radio' || el.checked)
        .map((el) => el.value.trim())
        .filter(Boolean);
      if (values.length) out.push(`${field.dataset.label}:\n${values.join(' – ')}`);
    });
    return out;
  }
})();
