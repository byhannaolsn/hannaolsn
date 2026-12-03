/* ==========================================================================
   Admin – logga in, ladda upp och ta bort bilder i galleriet.
   Bilderna förminskas i webbläsaren (längsta sida 2560 px) innan de skickas,
   och servern gör om dem till WebP. Hanna kan alltså ladda upp originalfiler.
   ========================================================================== */
(() => {
  'use strict';

  const $ = (s) => document.querySelector(s);
  const MAX_SIDA = 2560;
  const MAX_BYTES = 4_300_000;   // Vercels gräns per anrop är 4,5 MB

  const vyer = { login: $('[data-login]'), panel: $('[data-panel]'), inloggad: $('[data-inloggad]') };
  const grid = $('[data-grid]');
  const ko = $('[data-ko]');
  const antal = $('[data-antal]');
  const panelFel = $('[data-panel-fel]');

  async function api(url, { method = 'GET', body, headers = {} } = {}) {
    const res = await fetch(url, {
      method, body, credentials: 'same-origin',
      headers: method === 'POST' ? { 'x-admin': '1', ...headers } : headers,
    });
    let data = {};
    try { data = await res.json(); } catch { /* tomt svar */ }
    if (res.status === 401 && url !== '/api/admin/login') { visa('login'); }
    if (!res.ok) throw new Error(data.fel || 'Något gick fel (' + res.status + ').');
    return data;
  }

  function visa(vy) {
    vyer.login.hidden = vy !== 'login';
    vyer.panel.hidden = vy !== 'panel';
    vyer.inloggad.hidden = vy !== 'panel';
    if (vy === 'login') $('#losenord').focus();
  }

  /* ---------- Inloggning ---------- */
  $('[data-login-form]').addEventListener('submit', async (e) => {
    e.preventDefault();
    const fel = $('[data-login-fel]');
    const knapp = e.target.querySelector('button');
    fel.hidden = true;
    knapp.disabled = true;
    try {
      await api('/api/admin/login', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ losenord: $('#losenord').value }),
      });
      $('#losenord').value = '';
      await startaPanel();
    } catch (err) {
      fel.textContent = err.message;
      fel.hidden = false;
    } finally {
      knapp.disabled = false;
    }
  });

  $('[data-logga-ut]').addEventListener('click', async () => {
    try { await api('/api/admin/logout', { method: 'POST' }); } catch { /* ignorera */ }
    grid.replaceChildren();
    visa('login');
  });

  /* ---------- Översikt ---------- */
  function kort(b) {
    const li = document.createElement('li');
    li.className = 'ad-card';
    const img = new Image();
    img.src = b.src;
    img.alt = '';
    img.loading = 'lazy';
    img.decoding = 'async';
    const tag = document.createElement('span');
    tag.className = 'ad-card__tag' + (b.typ === 'uppladdad' ? ' ad-card__tag--ny' : '');
    tag.textContent = b.typ === 'uppladdad'
      ? (b.datum ? new Date(b.datum).toLocaleDateString('sv-SE') : 'Ny')
      : 'Startbild';
    const del = document.createElement('button');
    del.type = 'button';
    del.className = 'ad-card__del';
    del.textContent = 'Ta bort';
    del.addEventListener('click', async () => {
      if (!confirm('Ta bort bilden från galleriet?')) return;
      del.disabled = true;
      panelFel.hidden = true;
      try {
        await api('/api/admin/ta-bort', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ id: b.id }),
        });
        li.remove();
        raknaOm();
      } catch (err) {
        del.disabled = false;
        panelFel.textContent = err.message;
        panelFel.hidden = false;
      }
    });
    li.append(img, tag, del);
    return li;
  }

  function raknaOm() { antal.textContent = '(' + grid.children.length + ')'; }

  async function laddaBilder() {
    panelFel.hidden = true;
    try {
      const { bilder } = await api('/api/admin/bilder');
      grid.replaceChildren(...bilder.map(kort));
      raknaOm();
    } catch (err) {
      panelFel.textContent = err.message;
      panelFel.hidden = false;
    }
  }

  async function startaPanel() {
    visa('panel');
    await laddaBilder();
  }

  /* ---------- Uppladdning ---------- */
  async function forbered(fil) {
    let bild;
    try {
      bild = await createImageBitmap(fil, { imageOrientation: 'from-image' });
    } catch {
      // Webbläsaren kan inte läsa formatet (t.ex. HEIC i Chrome). Skicka filen som den är
      // om den är liten nog – servern försöker då själv.
      if (fil.size <= MAX_BYTES) return fil;
      throw new Error('Formatet går inte att läsa här. Spara som JPG och försök igen.');
    }
    const skala = Math.min(1, MAX_SIDA / Math.max(bild.width, bild.height));
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(bild.width * skala);
    canvas.height = Math.round(bild.height * skala);
    canvas.getContext('2d').drawImage(bild, 0, 0, canvas.width, canvas.height);
    bild.close?.();

    const tillBlob = (typ, q) => new Promise((r) => canvas.toBlob(r, typ, q));
    let blob = await tillBlob('image/webp', 0.92);
    if (!blob || blob.type !== 'image/webp') blob = await tillBlob('image/jpeg', 0.92);   // Safari utan WebP-stöd
    if (blob.size > MAX_BYTES) blob = await tillBlob('image/jpeg', 0.8);
    if (blob.size > MAX_BYTES) throw new Error('Bilden är för stor.');
    return blob;
  }

  async function laddaUpp(fil) {
    const rad = document.createElement('li');
    const namn = document.createElement('span');
    const status = document.createElement('span');
    namn.textContent = fil.name;
    status.textContent = 'Förbereder…';
    rad.append(namn, status);
    ko.prepend(rad);
    try {
      const data = await forbered(fil);
      status.textContent = 'Laddar upp…';
      const { bild } = await api('/api/admin/ladda-upp?namn=' + encodeURIComponent(fil.name), {
        method: 'POST',
        headers: { 'content-type': data.type || 'application/octet-stream' },
        body: data,
      });
      bild.datum = Date.now();
      grid.prepend(kort(bild));
      raknaOm();
      status.textContent = 'Klar ✓';
      rad.className = 'is-klar';
    } catch (err) {
      status.textContent = err.message;
      rad.className = 'is-fel';
    }
  }

  async function hantera(filer) {
    const bilder = [...filer].filter((f) => f.type.startsWith('image/') || /\.(heic|heif)$/i.test(f.name));
    // Två åt gången så att det går fort utan att trycka på för hårt
    const kö = [...bilder];
    const arbetare = Array.from({ length: Math.min(2, kö.length) }, async () => {
      while (kö.length) await laddaUpp(kö.shift());
    });
    await Promise.all(arbetare);
  }

  const input = $('[data-filer]');
  input.addEventListener('change', () => { hantera(input.files); input.value = ''; });

  const drop = $('[data-drop]');
  ['dragenter', 'dragover'].forEach((t) => drop.addEventListener(t, (e) => { e.preventDefault(); drop.classList.add('is-over'); }));
  ['dragleave', 'drop'].forEach((t) => drop.addEventListener(t, () => drop.classList.remove('is-over')));
  drop.addEventListener('drop', (e) => { e.preventDefault(); hantera(e.dataTransfer.files); });

  /* ---------- Start ---------- */
  api('/api/admin/session')
    .then(({ inloggad }) => (inloggad ? startaPanel() : visa('login')))
    .catch(() => visa('login'));
})();
