/* ==========================================================================
   Innehåll från admin-panelen: priser och utbytta bilder/filmer.
   HTML:en innehåller alltid originalet (så sidan fungerar utan JS). Det här
   skriptet hämtar /api/innehall och byter bara ut det Hanna har ändrat.

   PRISER   data-pris="id"  (+ data-pris-format="rak" → "2500" utan mellanrum)
            <meta … data-pris-mall="Från {id} kr">
            Id:n och startvärden: data/priser-start.json
   MEDIA    data-media="id" på <img> och <video>
            Platserna: data/media-platser.json (verktyg/media-platser.mjs)
   ========================================================================== */
(() => {
  'use strict';
  const fmt = (n, rak) => (rak ? String(n) : n.toLocaleString('sv-SE').replace(/\s/g, '\u00a0'));

  fetch('/api/innehall', { headers: { Accept: 'application/json' } })
    .then((r) => (r.ok ? r.json() : null))
    .then((data) => {
      if (!data) return;
      if (data.priser) priser(data.priser);
      if (data.media) media(data.media);
    })
    .catch(() => { /* ingen server (t.ex. lokal statisk server) – originalet gäller */ });

  /* ---------- Priser ---------- */
  function priser(p) {
    document.querySelectorAll('[data-pris]').forEach((el) => {
      const n = p[el.dataset.pris];
      if (typeof n === 'number') el.textContent = fmt(n, el.dataset.prisFormat === 'rak');
    });
    document.querySelectorAll('[data-pris-mall]').forEach((el) => {
      const text = el.dataset.prisMall.replace(/\{([a-z0-9-]+)\}/g, (m, id) =>
        typeof p[id] === 'number' ? fmt(p[id]).replace(/\u00a0/g, ' ') : m);
      if (el.tagName === 'META') el.setAttribute('content', text); else el.textContent = text;
    });
  }

  /* ---------- Bilder och filmer ---------- */
  function media(m) {
    document.querySelectorAll('[data-media]').forEach((el) => {
      const v = m[el.dataset.media];
      if (!v) return;
      if (el.tagName === 'IMG') bild(el, v);
      else if (el.tagName === 'VIDEO') (v.kalla === 'fil' ? filmFil : filmLank)(el, v);
    });
  }

  function bild(img, v) {
    // Ladda den nya bilden först, så att den gamla ligger kvar tills den nya är klar.
    const ny = new Image();
    ny.src = v.src;
    const byt = () => {
      img.removeAttribute('srcset');
      if (v.w && v.h) { img.width = v.w; img.height = v.h; }
      img.src = v.src;
      img.alt = v.alt ?? img.alt;
      img.style.objectPosition = v.fokus || '50% 50%';
    };
    (ny.decode ? ny.decode() : Promise.resolve()).then(byt, byt);
  }

  function text(video, v) {
    const ram = video.closest('[data-reel]');
    if (v.beskrivning) video.setAttribute('aria-label', v.beskrivning);
    if (!ram) return;
    const cap = ram.querySelector('.reel__cap');
    if (cap && (v.titel || v.undertitel)) {
      cap.replaceChildren();
      if (v.titel) { const b = document.createElement('b'); b.textContent = v.titel; cap.append(b); }
      if (v.titel && v.undertitel) cap.append(' · ');
      if (v.undertitel) cap.append(v.undertitel);
    }
  }

  function filmFil(video, v) {
    text(video, v);
    if (v.poster) video.poster = v.poster; else video.removeAttribute('poster');
    video.dataset.full = v.full || v.loop;
    const source = video.querySelector('source') || video.appendChild(document.createElement('source'));
    source.src = v.loop;
    source.type = /\.webm$/i.test(v.loop) ? 'video/webm' : 'video/mp4';
    video.load();
    const small = video.closest('[data-reel]')?.querySelector('.reel__play small');
    if (small) small.textContent = (v.full ? 'Med ljud' : '') + (v.full && v.langd ? ' · ' : '') + (v.langd || '');
  }

  /* YouTube/Vimeo: ingen ljudlös autoloop – en bild med play-knapp, filmen laddas vid klick. */
  function filmLank(video, v) {
    stil();
    text(video, v);
    const ram = video.closest('[data-reel]') || video.closest('[data-film]');
    const src = v.kalla === 'youtube'
      ? `https://www.youtube-nocookie.com/embed/${v.videoId}?autoplay=1&rel=0&playsinline=1`
      : `https://player.vimeo.com/video/${v.videoId}?autoplay=1${v.hash ? '&h=' + v.hash : ''}`;
    const poster = v.poster || (v.kalla === 'youtube' ? `https://i.ytimg.com/vi/${v.videoId}/hqdefault.jpg` : '');

    const knapp = document.createElement('button');
    knapp.type = 'button';
    knapp.className = 'ho-embed';
    knapp.setAttribute('aria-label', 'Spela filmen' + (v.beskrivning ? ': ' + v.beskrivning : ''));
    if (poster) knapp.style.backgroundImage = `url("${poster}")`;
    knapp.innerHTML = '<span class="ho-embed__play" aria-hidden="true"></span>';
    knapp.addEventListener('click', () => {
      const f = document.createElement('iframe');
      f.className = 'ho-embed';
      f.src = src;
      f.title = v.beskrivning || 'Film';
      f.allow = 'autoplay; fullscreen; picture-in-picture; encrypted-media';
      f.allowFullscreen = true;
      knapp.replaceWith(f);
    });

    // Töm videon så att den inte laddar originalfilmen i bakgrunden, och göm reglagen.
    video.querySelectorAll('source').forEach((s) => s.remove());
    video.removeAttribute('src');
    video.load();
    video.replaceWith(knapp);
    ram?.querySelectorAll('.reel__play, .reel__rec, .film__ui, .film__progress, .film__vignette')
      .forEach((el) => { el.hidden = true; el.style.display = 'none'; });
  }

  let stilKlar = false;
  function stil() {
    if (stilKlar) return;
    stilKlar = true;
    const s = document.createElement('style');
    s.textContent = `
      .ho-embed { position: absolute; inset: 0; width: 100%; height: 100%; border: 0; padding: 0; margin: 0;
        border-radius: inherit; background: #000 center / cover no-repeat; cursor: pointer; display: grid; place-items: center; }
      .ho-embed__play { width: clamp(56px, 8vw, 88px); aspect-ratio: 1; border-radius: 50%; background: #fcf2e6;
        box-shadow: 0 6px 24px rgba(0,0,0,.35); position: relative; transition: transform .2s; }
      .ho-embed__play::after { content: ""; position: absolute; left: 54%; top: 50%; transform: translate(-50%, -50%);
        border-style: solid; border-width: .9em 0 .9em 1.5em; border-color: transparent transparent transparent #56151e; font-size: clamp(12px, 1.6vw, 18px); }
      button.ho-embed:hover .ho-embed__play, button.ho-embed:focus-visible .ho-embed__play { transform: scale(1.08); }`;
    document.head.append(s);
  }
})();
