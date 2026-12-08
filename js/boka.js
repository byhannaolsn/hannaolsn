/* ==========================================================================
   Bokningsformulären (boka-*.html och kontakt.html)

   Formuläret skickas till /api/boka. Där sparas förfrågan (syns i admin under
   "Bokningar"), Hanna får ett aviseringsmejl och kunden ett bekräftelsemejl
   (mallen redigeras i admin under "Mejl").

   Finns inget API (t.ex. lokal statisk server) öppnas besökarens mejlprogram
   i stället, med allt ifyllt och adresserat till MAIL_TO.

   Märkning i HTML:en:
     <form data-booking data-typ="portratt|foretag|brollop|kontakt">
     data-label="…"  på varje fält = rubriken i mejlen/admin
     data-namn       på fältet med kundens namn (till "Hej {förnamn}!")
     data-who        på fältet som visas i ämnesraden (namn/företag)
   ========================================================================== */
(() => {
  const ENDPOINT = '/api/boka';
  const MAIL_TO = 'info@hannaolsn.se';

  document.querySelectorAll('[data-booking]').forEach((form) => {
    const card = form.closest('.bk-card');
    const done = card.querySelector('[data-done]');
    const error = form.querySelector('[data-error]');
    const errorDefault = error.innerHTML;
    const button = form.querySelector('[type="submit"]');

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
      error.innerHTML = errorDefault;

      const falt = collect(form);
      const who = form.querySelector('[data-who]')?.value.trim();
      const namn = form.querySelector('[data-namn]')?.value.trim() || who || '';
      const mejl = form.querySelector('input[type="email"]')?.value.trim() || '';

      button.disabled = true;
      let res;
      try {
        res = await fetch(ENDPOINT, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({
            typ: form.dataset.typ, namn, mejl, falt,
            falla: form.querySelector('[name="_falla"]')?.value || '',
          }),
        });
      } catch {
        res = null;   // nätverksfel
      }
      button.disabled = false;

      if (!res || res.status === 404 || res.status === 405 || res.status === 501) {
        // Inget API att prata med – fall tillbaka på mejlprogrammet.
        const subject = form.dataset.subject + (who ? ` – ${who}` : '');
        const body = `${falt.map((f) => `${f.etikett}:\n${f.varde}`).join('\n\n')}\n`;
        window.location.href = `mailto:${MAIL_TO}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
        done.querySelector('[data-mail-note]').hidden = false;
      } else if (!res.ok) {
        let msg = '';
        try { msg = (await res.json()).fel || ''; } catch { /* */ }
        if (res.status < 500 && msg) error.textContent = msg;
        error.hidden = false;
        return;
      }

      form.hidden = true;
      card.querySelector('.bk-card__head').hidden = true;
      done.hidden = false;
      done.focus();
    });
  });

  /** [{ etikett, varde }] för varje ifyllt fält, i formulärets ordning. */
  function collect(form) {
    const out = [];
    form.querySelectorAll('[data-label]').forEach((field) => {
      const values = [...field.querySelectorAll('input, select, textarea')]
        .filter((el) => (el.type !== 'radio' && el.type !== 'checkbox') || el.checked)
        .map((el) => el.value.trim())
        .filter(Boolean);
      if (values.length) out.push({ etikett: field.dataset.label, varde: values.join(' – ') });
    });
    return out;
  }
})();
