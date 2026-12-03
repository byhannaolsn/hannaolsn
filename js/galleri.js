/* ==========================================================================
   Galleri – hämtar bilderna och lägger dem i ett blandat rutnät.
   Källa: /api/galleri (bilder Hanna laddat upp + startbilderna hon inte tagit bort).
   Reserv: data/galleri-start.json om servern inte svarar (t.ex. lokalt).

   Ordningen blandas om en gång per dag (samma ordning hela dagen), så nya
   bilder hamnar utspridda i stället för först eller sist. Bilderna läggs
   sedan i den kolumn som är kortast just då, så liggande och stående varvas.
   ========================================================================== */
(() => {
  'use strict';

  const grid = document.querySelector('[data-galleri]');
  const empty = document.querySelector('[data-galleri-tom]');
  if (!grid) return;

  async function hamta() {
    try {
      const res = await fetch('/api/galleri', { headers: { accept: 'application/json' } });
      if (!res.ok) throw new Error(res.status);
      return (await res.json()).bilder;
    } catch {
      const res = await fetch('data/galleri-start.json');
      return (await res.json()).bilder;
    }
  }

  /* Blandning med dagens datum som frö – byts automatiskt varje dag */
  function blanda(lista) {
    const d = new Date();
    let fro = d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
    const slump = () => { fro = (fro * 1664525 + 1013904223) % 4294967296; return fro / 4294967296; };
    const a = [...lista];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(slump() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  const antalKolumner = () => (innerWidth < 600 ? 2 : innerWidth < 1100 ? 3 : 4);

  let bilder = [];
  let kolumner = 0;
  const kort = new Map();   // src → <figure>, återanvänds när kolumnerna byggs om

  function figur(b, i) {
    if (kort.has(b.src)) return kort.get(b.src);
    const fig = document.createElement('figure');
    fig.className = 'gl-item';
    fig.style.margin = '0';
    const img = new Image();
    img.src = b.src;
    img.alt = b.alt || 'Foto av by.hannaolsn';
    if (b.w && b.h) { img.width = b.w; img.height = b.h; }
    img.decoding = 'async';
    img.loading = i < 8 ? 'eager' : 'lazy';
    const visa = () => img.classList.add('is-loaded');
    img.addEventListener('load', visa, { once: true });
    img.addEventListener('error', () => fig.remove(), { once: true });
    if (img.complete && img.naturalWidth) visa();
    fig.append(img);
    kort.set(b.src, fig);
    return fig;
  }

  function lagg() {
    kolumner = antalKolumner();
    const kol = Array.from({ length: kolumner }, () => {
      const el = document.createElement('div');
      el.className = 'gl-col';
      return { el, hojd: 0 };
    });
    bilder.forEach((b, i) => {
      const kortast = kol.reduce((a, c) => (c.hojd < a.hojd ? c : a));
      kortast.el.append(figur(b, i));
      kortast.hojd += b.w && b.h ? b.h / b.w : 1.25;
    });
    grid.replaceChildren(...kol.map((k) => k.el));
  }

  function rita(lista) {
    grid.setAttribute('aria-busy', 'false');
    if (!lista.length) { empty.hidden = false; return; }
    bilder = blanda(lista);
    lagg();
    addEventListener('resize', () => { if (antalKolumner() !== kolumner) lagg(); });
  }

  hamta().then(rita).catch(() => rita([]));
})();
