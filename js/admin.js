/* ==========================================================================
   Admin – Hannas inloggade läge (admin.html).
   Flikar: Bokningar · Galleri · Bilder & filmer · Priser · Mejl · Inställningar  (styrs av #hash)

   Galleri: bilderna förminskas i webbläsaren (längsta sida 2560 px) innan de
   skickas, och servern gör om dem till WebP. Originalfiler går alltså bra.
   ========================================================================== */
(() => {
  'use strict';

  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const h = (tag, attrs = {}, ...barn) => {
    const el = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs)) {
      if (k === 'class') el.className = v;
      else if (k === 'text') el.textContent = v;
      else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
      else if (v !== false && v != null) el.setAttribute(k, v === true ? '' : v);
    }
    el.append(...barn.filter((b) => b != null));
    return el;
  };
  const kr = (n) => n.toLocaleString('sv-SE');
  const datum = (t) => new Date(t).toLocaleString('sv-SE', { dateStyle: 'medium', timeStyle: 'short' });

  const vyer = { login: $('[data-login]'), panel: $('[data-panel]'), inloggad: $$('[data-inloggad]') };

  async function api(url, { method = 'GET', body, headers = {}, json } = {}) {
    if (json !== undefined) { body = JSON.stringify(json); headers = { 'content-type': 'application/json', ...headers }; }
    const res = await fetch(url, {
      method, body, credentials: 'same-origin',
      headers: method === 'POST' ? { 'x-admin': '1', ...headers } : headers,
    });
    let data = {};
    try { data = await res.json(); } catch { /* tomt svar */ }
    if (res.status === 401 && url !== '/api/admin/login') visa('login');
    if (!res.ok) throw new Error(data.fel || 'Något gick fel (' + res.status + ').');
    return data;
  }

  function meddela(el, text, fel = false) {
    el.textContent = text;
    el.classList.toggle('ad-msg--fel', fel);
    el.classList.toggle('ad-msg--ok', !fel);
    el.hidden = !text;
  }

  function visa(vy) {
    vyer.login.hidden = vy !== 'login';
    vyer.panel.hidden = vy !== 'panel';
    vyer.inloggad.forEach((el) => { el.hidden = vy !== 'panel'; });
    if (vy === 'login') $('#losenord').focus();
  }

  /* ---------- Flikar ---------- */
  const FLIKAR = ['bokningar', 'galleri', 'sidor', 'priser', 'mejl', 'installningar'];
  const laddat = new Set();
  const laddare = {
    bokningar: () => laddaBokningar(),
    galleri: () => laddaBilder(),
    sidor: () => laddaSidor(),
    priser: () => laddaPriser(),
    mejl: () => laddaMejl(),
    installningar: () => {},
  };

  function visaFlik() {
    const flik = FLIKAR.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'bokningar';
    $$('[data-flik]').forEach((s) => { s.hidden = s.dataset.flik !== flik; });
    $$('[data-flik-lank]').forEach((a) => a.toggleAttribute('aria-current', a.dataset.flikLank === flik));
    if (!laddat.has(flik)) { laddat.add(flik); laddare[flik](); }
  }
  window.addEventListener('hashchange', () => { if (!vyer.panel.hidden) visaFlik(); });

  async function startaPanel() {
    visa('panel');
    laddat.clear();
    visaFlik();
    if (!laddat.has('bokningar')) { laddat.add('bokningar'); laddaBokningar(); }   // för märket med antal nya
    if (!laddat.has('mejl')) { laddat.add('mejl'); laddaMejl(); }                 // för varningen om mejl
  }

  /* ---------- Inloggning ---------- */
  $('[data-login-form]').addEventListener('submit', async (e) => {
    e.preventDefault();
    const fel = $('[data-login-fel]');
    const knapp = e.target.querySelector('button');
    fel.hidden = true;
    knapp.disabled = true;
    try {
      await api('/api/admin/login', { method: 'POST', json: { losenord: $('#losenord').value } });
      $('#losenord').value = '';
      await startaPanel();
    } catch (err) {
      meddela(fel, err.message, true);
    } finally {
      knapp.disabled = false;
    }
  });

  $('[data-logga-ut]').addEventListener('click', async () => {
    try { await api('/api/admin/session', { method: 'POST', json: { atgard: 'logga-ut' } }); } catch { /* ignorera */ }
    $('[data-grid]').replaceChildren();
    $('[data-bok-lista]').replaceChildren();
    visa('login');
  });

  /* ==================================================================
     BOKNINGAR
     ================================================================== */
  const TYPNAMN = { portratt: 'Porträtt', foretag: 'Företag', brollop: 'Bröllop', kontakt: 'Kontakt' };
  let bokningar = [];
  let bokFilter = 'ny';
  const bokLista = $('[data-bok-lista]');
  const bokFel = $('[data-bok-fel]');

  async function laddaBokningar() {
    bokFel.hidden = true;
    try {
      ({ bokningar } = await api('/api/admin/bokningar'));
      ritaBokningar();
    } catch (err) { meddela(bokFel, err.message, true); }
  }

  function ritaBokningar() {
    const nya = bokningar.filter((b) => b.status === 'ny').length;
    const badge = $('[data-ny-antal]');
    badge.textContent = nya;
    badge.hidden = !nya;
    $('[data-bok-filter="ny"]').textContent = `Nya (${nya})`;
    $('[data-bok-filter="alla"]').textContent = `Alla (${bokningar.length})`;
    const synliga = bokFilter === 'ny' ? bokningar.filter((b) => b.status === 'ny') : bokningar;
    bokLista.replaceChildren(...synliga.map(bokKort));
    $('[data-bok-tom]').hidden = synliga.length > 0;
    $('[data-bok-antal]').textContent = '';
  }

  $$('[data-bok-filter]').forEach((b) => b.addEventListener('click', () => {
    bokFilter = b.dataset.bokFilter;
    $$('[data-bok-filter]').forEach((x) => x.classList.toggle('is-on', x === b));
    ritaBokningar();
  }));

  const MEJLSTATUS = {
    skickat: 'skickat ✓', 'ej-konfigurerat': 'inte skickat (mejl ej kopplat)', avstangt: 'avstängt',
  };
  const mejlText = (s) => (s ? MEJLSTATUS[s] || s : '–');

  function bokKort(b) {
    const hanterad = b.status === 'hanterad';
    const svara = `mailto:${encodeURIComponent(b.mejl)}?subject=${encodeURIComponent('Sv: din förfrågan hos by.hannaolsn')}`;
    const knapp = (text, fn, cls = 'ad-btn ad-btn--sm') => h('button', { type: 'button', class: cls, text, onclick: fn });

    async function andra(json, efter) {
      bokFel.hidden = true;
      try { await api('/api/admin/bokningar', { method: 'POST', json }); efter(); ritaBokningar(); }
      catch (err) { meddela(bokFel, err.message, true); }
    }

    return h('li', { class: 'ad-bokk' + (hanterad ? ' is-hanterad' : '') },
      h('details', {},
        h('summary', {},
          h('span', { class: 'ad-bokk__dot', title: hanterad ? 'Hanterad' : 'Ny' }),
          h('span', { class: 'ad-tag ad-tag--' + b.typ, text: TYPNAMN[b.typ] || b.typ }),
          h('span', { class: 'ad-bokk__namn', text: b.namn || b.mejl }),
          h('span', { class: 'ad-bokk__tid', text: datum(b.mottagen) })),
        h('div', { class: 'ad-bokk__body' },
          h('dl', { class: 'ad-dl' }, ...b.falt.map((f) => h('div', {}, h('dt', { text: f.etikett }), h('dd', { text: f.varde })))),
          h('p', { class: 'ad-hint', text: `Aviseringsmejl till dig: ${mejlText(b.mejlstatus?.hanna)} · Bekräftelse till kunden: ${mejlText(b.mejlstatus?.kund)}` }),
          h('div', { class: 'ad-row' },
            h('a', { class: 'ad-btn ad-btn--sm', href: svara, text: 'Svara via mejl' }),
            knapp(hanterad ? 'Markera som ny' : 'Markera som hanterad', () =>
              andra({ id: b.id, status: hanterad ? 'ny' : 'hanterad' }, () => { b.status = hanterad ? 'ny' : 'hanterad'; }), 'ad-btn ad-btn--sm ad-btn--ghost'),
            knapp('Ta bort', () => {
              if (!confirm(`Ta bort förfrågan från ${b.namn || b.mejl}? Den går inte att få tillbaka.`)) return;
              andra({ id: b.id, taBort: true }, () => { bokningar = bokningar.filter((x) => x !== b); });
            }, 'ad-link ad-link--fara')))));
  }

  /* ==================================================================
     GALLERI
     ================================================================== */
  const MAX_SIDA = 2560;
  const MAX_BYTES = 4_300_000;   // Vercels gräns per anrop är 4,5 MB
  const grid = $('[data-grid]');
  const ko = $('[data-ko]');
  const antal = $('[data-antal]');
  const panelFel = $('[data-panel-fel]');

  function kort(b) {
    const li = h('li', { class: 'ad-card' });
    const img = h('img', { src: b.src, alt: '', loading: 'lazy', decoding: 'async' });
    const tag = h('span', {
      class: 'ad-card__tag' + (b.typ === 'uppladdad' ? ' ad-card__tag--ny' : ''),
      text: b.typ === 'uppladdad' ? (b.datum ? new Date(b.datum).toLocaleDateString('sv-SE') : 'Ny') : 'Startbild',
    });
    const del = h('button', { type: 'button', class: 'ad-card__del', text: 'Ta bort' });
    del.addEventListener('click', async () => {
      if (!confirm('Ta bort bilden från galleriet?')) return;
      del.disabled = true;
      panelFel.hidden = true;
      try {
        await api('/api/admin/bilder', { method: 'POST', json: { id: b.id } });
        li.remove();
        raknaOm();
      } catch (err) {
        del.disabled = false;
        meddela(panelFel, err.message, true);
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
    } catch (err) { meddela(panelFel, err.message, true); }
  }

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
    const status = h('span', { text: 'Förbereder…' });
    const rad = h('li', {}, h('span', { text: fil.name }), status);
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
    await Promise.all(Array.from({ length: Math.min(2, kö.length) }, async () => {
      while (kö.length) await laddaUpp(kö.shift());
    }));
  }

  const input = $('[data-filer]');
  input.addEventListener('change', () => { hantera(input.files); input.value = ''; });
  const drop = $('[data-drop]');
  ['dragenter', 'dragover'].forEach((t) => drop.addEventListener(t, (e) => { e.preventDefault(); drop.classList.add('is-over'); }));
  ['dragleave', 'drop'].forEach((t) => drop.addEventListener(t, () => drop.classList.remove('is-over')));
  drop.addEventListener('drop', (e) => { e.preventDefault(); hantera(e.dataTransfer.files); });

  /* ==================================================================
     BILDER & FILMER PÅ SIDORNA
     ================================================================== */
  let platser = [];
  let direktuppladdning = false;
  let valdSida = 'index.html';
  const sidFel = $('[data-sid-fel]');
  const sidInnehall = $('[data-sid-innehall]');

  async function laddaSidor() {
    sidFel.hidden = true;
    try {
      ({ platser, direktuppladdning } = await api('/api/admin/sidor'));
      const sidor = [...new Map(platser.map((p) => [p.sida, p.sidnamn])).entries()];
      $('[data-sid-flikar]').replaceChildren(...sidor.map(([sida, namn]) => h('button', {
        type: 'button', 'data-sida': sida, onclick: () => { valdSida = sida; ritaSidor(); },
      }, namn, h('span', { class: 'ad-seg__antal', text: antalBytta(sida) }))));
      ritaSidor();
    } catch (err) { meddela(sidFel, err.message, true); }
  }

  function antalBytta(sida) {
    const n = platser.filter((p) => p.sida === sida && p.bytt).length;
    return n ? ` · ${n} bytt${n > 1 ? 'a' : ''}` : '';
  }

  const url = (src) => (src && !/^(https?:)?\/\//.test(src) && !src.startsWith('/') ? '/' + src : src);
  const filmBild = (p) => {
    const b = p.bytt;
    if (b?.poster) return url(b.poster);
    if (b?.kalla === 'youtube') return `https://i.ytimg.com/vi/${b.videoId}/hqdefault.jpg`;
    if (b?.kalla) return null;
    return url(p.poster);
  };
  const filmStatus = (p) => (!p.bytt ? 'Original'
    : p.bytt.kalla === 'fil' ? 'Egen fil' : p.bytt.kalla === 'youtube' ? 'YouTube-länk' : 'Vimeo-länk');

  function ritaSidor() {
    $$('[data-sid-flikar] button').forEach((b) => {
      b.classList.toggle('is-on', b.dataset.sida === valdSida);
      b.querySelector('.ad-seg__antal').textContent = antalBytta(b.dataset.sida);
    });
    const pa = platser.filter((p) => p.sida === valdSida);
    const delar = [];

    const filmer = pa.filter((p) => p.typ === 'film');
    if (filmer.length) {
      delar.push(h('h2', { class: 'ad-h2 ad-sid__rubrik', text: 'Film' }), h('ul', { class: 'ad-filmer' }, ...filmer.map((p) => {
        const bild = filmBild(p);
        return h('li', { class: 'ad-film' + (p.bytt ? ' is-bytt' : '') },
          h('div', { class: 'ad-film__bild' },
            bild ? h('img', { src: bild, alt: '', loading: 'lazy' })
              : (p.bytt?.kalla === 'fil' || !p.bytt) ? h('video', { src: url(p.bytt?.loop || p.loop) + '#t=0.5', muted: true, preload: 'metadata' }) : null,
            h('span', { class: 'ad-card__tag' + (p.bytt ? ' ad-card__tag--ny' : ''), text: filmStatus(p) })),
          h('div', { class: 'ad-film__info' },
            h('p', { class: 'ad-film__titel', text: (p.bytt?.titel ?? p.titel) || p.sektion }),
            h('p', { class: 'ad-hint', text: (p.bytt?.beskrivning ?? p.beskrivning) || '' }),
            h('div', { class: 'ad-row' }, h('button', { type: 'button', class: 'ad-btn ad-btn--sm', text: 'Byt film', onclick: () => oppnaFilm(p) }))));
      })));
    }

    const grupper = new Map();
    pa.filter((p) => p.typ === 'bild').forEach((p) => {
      if (!grupper.has(p.sektion)) grupper.set(p.sektion, []);
      grupper.get(p.sektion).push(p);
    });
    for (const [sektion, lista] of grupper) {
      delar.push(h('h2', { class: 'ad-h2 ad-sid__rubrik', text: sektion }), h('ul', { class: 'ad-grid ad-grid--sid' }, ...lista.map((p) =>
        h('li', { class: 'ad-card ad-card--sid' + (p.bytt ? ' is-bytt' : '') },
          h('img', { src: url(p.bytt?.src || p.src), alt: '', loading: 'lazy', decoding: 'async', style: `object-position: ${p.bytt?.fokus || p.fokus || '50% 50%'}` }),
          p.bytt ? h('span', { class: 'ad-card__tag ad-card__tag--ny', text: 'Bytt' }) : null,
          h('button', { type: 'button', class: 'ad-card__del', text: 'Byt', onclick: () => oppnaBild(p) })))));
    }
    sidInnehall.replaceChildren(...delar);
  }

  async function sparaPlats(id, varde) {
    const r = await api('/api/admin/sidor', { method: 'POST', json: { id, varde } });
    const p = platser.find((x) => x.id === id);
    p.bytt = r.varde;
    ritaSidor();
  }

  async function laddaUppSidbild(fil) {
    const data = await forbered(fil);
    const { bild } = await api('/api/admin/ladda-upp?mal=sidor&namn=' + encodeURIComponent(fil.name), {
      method: 'POST', headers: { 'content-type': data.type || 'application/octet-stream' }, body: data,
    });
    return bild;
  }

  /* ---------- Dialog: byt bild ---------- */
  const dlgBild = $('[data-dlg-bild]');
  const db = {
    form: $('[data-dlg-bild-form]'), plats: $('[data-dlg-plats]'), nu: $('[data-dlg-nu]'), ny: $('[data-dlg-ny]'),
    fil: $('[data-dlg-fil]'), val: $('[data-dlg-val]'), alt: $('[data-dlg-alt]'), msg: $('[data-dlg-msg]'),
    yta: $('[data-fokus-yta]'), prick: $('[data-fokus-prick]'), spara: $('[data-dlg-spara]'), aterstall: $('[data-dlg-aterstall]'),
  };
  let bildPlats = null;
  let bildFil = null;
  let bildFokus = null;

  function oppnaBild(p) {
    bildPlats = p; bildFil = null; bildFokus = null;
    db.plats.textContent = `${p.sidnamn} · ${p.sektion}`;
    db.nu.src = url(p.bytt?.src || p.src);
    db.nu.style.objectPosition = p.bytt?.fokus || p.fokus || '50% 50%';
    db.ny.hidden = true; db.ny.removeAttribute('src');
    db.prick.hidden = true;
    db.val.classList.remove('is-liten');
    db.alt.value = p.bytt?.alt ?? p.alt ?? '';
    db.aterstall.hidden = !p.bytt;
    db.msg.hidden = true;
    dlgBild.showModal();
  }

  db.fil.addEventListener('change', () => {
    const f = db.fil.files[0];
    db.fil.value = '';
    if (!f) return;
    bildFil = f;
    bildFokus = '50% 50%';
    db.ny.src = URL.createObjectURL(f);
    db.ny.hidden = false;
    db.val.classList.add('is-liten');
    satFokus(50, 50);
  });

  function satFokus(x, y) {
    bildFokus = `${Math.round(x)}% ${Math.round(y)}%`;
    db.prick.hidden = false;
    db.prick.style.left = x + '%';
    db.prick.style.top = y + '%';
    db.nu.style.objectPosition = bildFokus;
  }
  db.ny.addEventListener('click', (e) => {
    const r = db.ny.getBoundingClientRect();
    satFokus(((e.clientX - r.left) / r.width) * 100, ((e.clientY - r.top) / r.height) * 100);
  });
  // Förhandsvisa beskärningen: "Nu"-rutan visar den nya bilden med vald fokus
  db.ny.addEventListener('load', () => { db.nu.src = db.ny.src; });

  db.form.addEventListener('submit', async (e) => {
    if (e.submitter?.value !== 'spara') return;
    e.preventDefault();
    const p = bildPlats;
    db.spara.disabled = true;
    try {
      let varde;
      if (bildFil) {
        meddela(db.msg, 'Laddar upp…');
        const b = await laddaUppSidbild(bildFil);
        varde = { src: b.src, w: b.w, h: b.h, fokus: bildFokus, alt: db.alt.value };
      } else if (p.bytt) {
        varde = { ...p.bytt, alt: db.alt.value };
      } else {
        varde = { src: p.src, fokus: p.fokus, alt: db.alt.value };   // bara ny beskrivning
      }
      await sparaPlats(p.id, varde);
      dlgBild.close();
    } catch (err) { meddela(db.msg, err.message, true); }
    db.spara.disabled = false;
  });

  db.aterstall.addEventListener('click', async () => {
    if (!confirm('Återställa originalbilden på den här platsen?')) return;
    try { await sparaPlats(bildPlats.id, null); dlgBild.close(); }
    catch (err) { meddela(db.msg, err.message, true); }
  });

  /* ---------- Dialog: byt film ---------- */
  const dlgFilm = $('[data-dlg-film]');
  const df = {
    form: $('[data-dlg-film-form]'), plats: $('[data-film-plats]'), loop: $('[data-film-loop]'), full: $('[data-film-full]'),
    url: $('[data-film-url]'), poster: $('[data-film-poster]'), titel: $('[data-film-titel]'), undertitel: $('[data-film-undertitel]'),
    beskrivning: $('[data-film-beskrivning]'), ko: $('[data-film-ko]'), msg: $('[data-film-msg]'),
    spara: $('[data-film-spara]'), aterstall: $('[data-film-aterstall]'),
  };
  let filmPlats = null;
  let filmKalla = 'fil';

  function visaKalla(k) {
    filmKalla = k;
    $$('[data-film-kalla]').forEach((b) => b.classList.toggle('is-on', b.dataset.filmKalla === k));
    $$('[data-film-del]').forEach((d) => { d.hidden = d.dataset.filmDel !== k; });
  }
  $$('[data-film-kalla]').forEach((b) => b.addEventListener('click', () => visaKalla(b.dataset.filmKalla)));

  function oppnaFilm(p) {
    filmPlats = p;
    const b = p.bytt || {};
    const reel = p.titel !== null || p.full !== null;   // reel = film med knapp och rubrik (inte startsidans)
    $$('[data-film-bara-reel]', dlgFilm).forEach((el) => { el.hidden = !reel; });
    df.plats.textContent = `${p.sidnamn} · ${p.sektion}`;
    [df.loop, df.full, df.poster].forEach((i) => { i.value = ''; });
    df.url.value = b.url || '';
    df.titel.value = b.titel ?? p.titel ?? '';
    df.undertitel.value = b.undertitel ?? p.undertitel ?? '';
    df.beskrivning.value = b.beskrivning ?? p.beskrivning ?? '';
    df.ko.replaceChildren();
    df.msg.hidden = true;
    df.aterstall.hidden = !p.bytt;
    visaKalla(b.kalla === 'youtube' || b.kalla === 'vimeo' ? 'lank' : 'fil');
    dlgFilm.showModal();
  }

  const mb = (n) => (n / 1024 / 1024).toLocaleString('sv-SE', { maximumFractionDigits: 1 }) + ' MB';

  function langd(fil) {
    return new Promise((ok) => {
      const v = document.createElement('video');
      v.preload = 'metadata';
      v.onloadedmetadata = () => {
        const s = Math.round(v.duration);
        URL.revokeObjectURL(v.src);
        ok(Number.isFinite(s) ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` : null);
      };
      v.onerror = () => ok(null);
      v.src = URL.createObjectURL(fil);
    });
  }

  let blobKlient;
  async function laddaUppFilm(fil, rad) {
    const status = rad.lastChild;
    const namn = fil.name.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9.]+/g, '-').slice(-60);
    if (direktuppladdning) {
      // Filmen går direkt från webbläsaren till Vercel Blob (för stor för en vanlig serverfunktion).
      blobKlient ||= await import('https://esm.sh/@vercel/blob@2.9.0/client');
      const r = await blobKlient.upload(`sidor/film/${Date.now()}-${namn}`, fil, {
        access: 'public', handleUploadUrl: '/api/admin/sidor', headers: { 'x-admin': '1' },
        multipart: fil.size > 20 * 1024 * 1024, contentType: fil.type || 'video/mp4',
        onUploadProgress: ({ percentage }) => { status.textContent = `Laddar upp… ${Math.round(percentage)} %`; },
      });
      return r.url;
    }
    const { url } = await api('/api/admin/sidor?namn=' + encodeURIComponent(namn), {
      method: 'POST', headers: { 'content-type': fil.type || 'video/mp4' }, body: fil,
    });
    return url;
  }

  async function steg(text, fn) {
    const status = h('span', { text: 'Väntar…' });
    const rad = h('li', {}, h('span', { text }), status);
    df.ko.append(rad);
    try {
      status.textContent = 'Laddar upp…';
      const r = await fn(rad);
      status.textContent = 'Klar ✓';
      rad.className = 'is-klar';
      return r;
    } catch (err) {
      status.textContent = err.message;
      rad.className = 'is-fel';
      throw err;
    }
  }

  df.form.addEventListener('submit', async (e) => {
    if (e.submitter?.value !== 'spara') return;
    e.preventDefault();
    const p = filmPlats;
    const b = p.bytt || {};
    const loopFil = df.loop.files[0];
    const fullFil = df.full.files[0];
    const posterFil = df.poster.files[0];
    const text = { titel: df.titel.value, undertitel: df.undertitel.value, beskrivning: df.beskrivning.value };
    df.msg.hidden = true;

    if (filmKalla === 'fil' && !loopFil && b.kalla !== 'fil') return meddela(df.msg, 'Välj en filmfil för loopen.', true);
    if (filmKalla === 'lank' && !df.url.value.trim()) return meddela(df.msg, 'Klistra in en länk.', true);
    if (loopFil && loopFil.size > 25 * 1024 * 1024
      && !confirm(`Loopen är ${mb(loopFil.size)}. Den laddas för varje besökare som ser sidan, så den kan bli seg på mobilen. Ladda upp ändå?`)) return;

    df.spara.disabled = true;
    df.ko.replaceChildren();
    try {
      const poster = posterFil ? (await steg('Omslagsbild', () => laddaUppSidbild(posterFil))).src : (b.poster || null);
      let varde;
      if (filmKalla === 'fil') {
        const loop = loopFil ? await steg(`Loop (${mb(loopFil.size)})`, (rad) => laddaUppFilm(loopFil, rad)) : b.loop;
        const full = fullFil ? await steg(`Hela filmen (${mb(fullFil.size)})`, (rad) => laddaUppFilm(fullFil, rad))
          : (loopFil ? null : b.full || null);
        const tid = fullFil ? await langd(fullFil) : loopFil ? await langd(loopFil) : b.langd;
        varde = { kalla: 'fil', loop, full, poster, langd: tid, ...text };
      } else {
        varde = { kalla: 'lank', url: df.url.value.trim(), poster, ...text };
      }
      await sparaPlats(p.id, varde);
      dlgFilm.close();
    } catch (err) { meddela(df.msg, err.message, true); }
    df.spara.disabled = false;
  });

  df.aterstall.addEventListener('click', async () => {
    if (!confirm('Återställa originalfilmen på den här platsen?')) return;
    try { await sparaPlats(filmPlats.id, null); dlgFilm.close(); }
    catch (err) { meddela(df.msg, err.message, true); }
  });

  /* ==================================================================
     PRISER
     ================================================================== */
  const prisBox = $('[data-priser]');
  const prisMsg = $('[data-priser-msg]');

  function ritaPriser(grupper) {
    prisBox.replaceChildren(...grupper.map((g) => h('fieldset', { class: 'ad-box ad-prisgrupp' },
      h('legend', { class: 'ad-h2', text: g.namn }),
      ...g.priser.map((p) => {
        const inp = h('input', {
          type: 'number', inputmode: 'numeric', min: '0', step: '1', required: true,
          name: p.id, value: String(p.belopp), id: 'pris-' + p.id,
        });
        const start = h('span', { class: 'ad-pris__start' });
        const uppdatera = () => {
          const v = Number(inp.value);
          start.textContent = v !== p.start ? `Ursprungligen ${kr(p.start)} ${p.enhet}` : '';
          inp.closest('.ad-pris')?.classList.toggle('is-andrad', v !== p.belopp);
        };
        inp.addEventListener('input', uppdatera);
        const rad = h('div', { class: 'ad-pris' },
          h('label', { for: 'pris-' + p.id, class: 'ad-pris__namn', text: p.namn }),
          h('span', { class: 'ad-pris__inp' }, inp, h('span', { text: p.enhet })),
          start);
        queueMicrotask(uppdatera);
        return rad;
      }))));
  }

  async function laddaPriser() {
    prisMsg.hidden = true;
    try { ritaPriser((await api('/api/admin/priser')).grupper); }
    catch (err) { meddela(prisMsg, err.message, true); }
  }

  $('[data-priser-form]').addEventListener('submit', async (e) => {
    e.preventDefault();
    const knapp = e.submitter || e.target.querySelector('[type=submit]');
    const priser = Object.fromEntries($$('input[type=number]', prisBox).map((i) => [i.name, Number(i.value)]));
    knapp.disabled = true;
    try {
      ritaPriser((await api('/api/admin/priser', { method: 'POST', json: { priser } })).grupper);
      meddela(prisMsg, 'Sparat! De nya priserna syns på sajten inom ungefär en minut.');
    } catch (err) { meddela(prisMsg, err.message, true); }
    knapp.disabled = false;
  });

  /* ==================================================================
     MEJL
     ================================================================== */
  let mejl = null;        // svaret från /api/admin/mejl
  let mallTyp = 'portratt';
  const mejlMsg = $('[data-mejl-msg]');
  const f = {
    aktiv: $('[data-mall-aktiv]'), amne: $('[data-mall-amne]'), text: $('[data-mall-text]'),
    prevAmne: $('[data-prev-amne]'), prevText: $('[data-prev-text]'),
  };

  function fyllI(s, ex) {
    const fornamn = ex.namn.split(/\s+/)[0];
    const svar = ex.falt.map((x) => `${x.etikett}:\n${x.varde}`).join('\n\n');
    return s.replace(/\{förnamn\}/g, fornamn).replace(/\{namn\}/g, ex.namn).replace(/\{svar\}/g, svar);
  }

  function forhandsvisa() {
    if (!mejl) return;
    f.prevAmne.textContent = fyllI(f.amne.value, mejl.exempel) || '(ingen ämnesrad)';
    f.prevText.replaceChildren(...fyllI(f.text.value, mejl.exempel).trim().split(/\n\s*\n/).map((p) => {
      const el = h('p');
      p.split('\n').forEach((rad, i) => { if (i) el.append(h('br')); el.append(rad); });
      return el;
    }));
    $('.ad-preview').classList.toggle('is-av', !f.aktiv.checked);
  }

  /** Sparar det som står i fälten till den valda mallen (i minnet). */
  function lasFalt() {
    if (!mejl) return;
    mejl.installningar.mallar[mallTyp] = { aktiv: f.aktiv.checked, amne: f.amne.value, text: f.text.value };
  }

  function visaMall(typ) {
    lasFalt();
    mallTyp = typ;
    const m = mejl.installningar.mallar[typ];
    f.aktiv.checked = m.aktiv !== false;
    f.amne.value = m.amne;
    f.text.value = m.text;
    $$('[data-mall-flikar] button').forEach((b) => b.classList.toggle('is-on', b.dataset.typ === typ));
    forhandsvisa();
  }

  async function laddaMejl() {
    try {
      mejl = await api('/api/admin/mejl');
      $('[data-mejl-varning]').hidden = mejl.mejlAktivt;
      $('[data-avisering]').value = mejl.installningar.aviseringTill;
      $('[data-mall-flikar]').replaceChildren(...Object.entries(mejl.typer).map(([typ, namn]) =>
        h('button', { type: 'button', 'data-typ': typ, text: namn, onclick: () => visaMall(typ) })));
      $('[data-platshallare]').replaceChildren(...Object.entries(mejl.platshallare).map(([kod, beskr]) =>
        h('button', { type: 'button', class: 'ad-chip', title: beskr, text: kod, onclick: () => infoga(kod) })));
      const forst = mallTyp;
      mallTyp = forst;
      const m = mejl.installningar.mallar[forst];
      f.aktiv.checked = m.aktiv !== false; f.amne.value = m.amne; f.text.value = m.text;
      $$('[data-mall-flikar] button').forEach((b) => b.classList.toggle('is-on', b.dataset.typ === forst));
      forhandsvisa();
    } catch (err) { meddela(mejlMsg, err.message, true); }
  }

  function infoga(kod) {
    const el = document.activeElement === f.amne ? f.amne : f.text;
    const [a, b] = [el.selectionStart ?? el.value.length, el.selectionEnd ?? el.value.length];
    el.value = el.value.slice(0, a) + kod + el.value.slice(b);
    el.focus();
    el.setSelectionRange(a + kod.length, a + kod.length);
    forhandsvisa();
  }

  [f.aktiv, f.amne, f.text].forEach((el) => el.addEventListener('input', forhandsvisa));

  $('[data-mall-aterstall]').addEventListener('click', () => {
    if (!confirm('Ersätt texten med standardtexten? (Inget sparas förrän du trycker Spara.)')) return;
    const s = mejl.standard[mallTyp];
    f.amne.value = s.amne; f.text.value = s.text;
    forhandsvisa();
  });

  $('[data-mall-test]').addEventListener('click', async (e) => {
    const knapp = e.currentTarget;
    knapp.disabled = true;
    try {
      const r = await api('/api/admin/mejl', { method: 'POST', json: { test: mallTyp, mall: { amne: f.amne.value, text: f.text.value } } });
      meddela(mejlMsg, r.status === 'skickat'
        ? `Testmejl skickat till ${r.till}.`
        : 'Mejlen är inte kopplade än, så inget testmejl kunde skickas (se README).', r.status !== 'skickat');
    } catch (err) { meddela(mejlMsg, err.message, true); }
    knapp.disabled = false;
  });

  $('[data-mejl-form]').addEventListener('submit', async (e) => {
    e.preventDefault();
    lasFalt();
    const knapp = e.submitter || e.target.querySelector('[type=submit]');
    knapp.disabled = true;
    try {
      const installningar = { aviseringTill: $('[data-avisering]').value, mallar: mejl.installningar.mallar };
      const r = await api('/api/admin/mejl', { method: 'POST', json: { installningar } });
      mejl.installningar = r.installningar;
      meddela(mejlMsg, 'Sparat!');
    } catch (err) { meddela(mejlMsg, err.message, true); }
    knapp.disabled = false;
  });

  /* ==================================================================
     INSTÄLLNINGAR – byt lösenord
     ================================================================== */
  $('[data-losen-form]').addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.target;
    const msg = $('[data-losen-msg]');
    const { nuvarande, nytt, igen } = Object.fromEntries(new FormData(form));
    if (nytt !== igen) return meddela(msg, 'De två nya lösenorden är inte likadana.', true);
    const knapp = form.querySelector('[type=submit]');
    knapp.disabled = true;
    try {
      await api('/api/admin/session', { method: 'POST', json: { atgard: 'byt-losenord', nuvarande, nytt } });
      form.reset();
      meddela(msg, 'Lösenordet är bytt!');
    } catch (err) { meddela(msg, err.message, true); }
    knapp.disabled = false;
  });

  /* ---------- Start ---------- */
  api('/api/admin/session')
    .then(({ inloggad }) => (inloggad ? startaPanel() : visa('login')))
    .catch(() => visa('login'));
})();
