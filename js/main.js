/* ==========================================================================
   by.hannaolsn – landningssida
   ========================================================================== */
(() => {
  'use strict';

  /* ------------------------------------------------------------------------
     HERO-BILDER
     Varje bild behöver tre filer i assets/img/hero/:
       NN-bakgrund.webp  – hela fotot
       NN-person.webp    – samma foto, samma storlek, bakgrunden borttagen
       NN-miniatyr.webp  – liten stående version till raden
     alt   = beskrivning för skärmläsare (skriv om när riktiga bilder finns)
     focus = vilken del av bilden som ska hållas i bild när den beskärs
             på smala skärmar, t.ex. '50% 30%' (vågrätt, lodrätt)
     Lägg till/ta bort rader för att ändra antalet bilder.

     Valfritt per bild:
     urklipp: false  – visa inte person-lagret; namnet ligger då framför
                       hela bilden (för bilder där personen täcker namnet)
     dampa:   0–1    – mörkar bakgrunden i ett mjukt band bakom namnet,
                       men inte personen (för röriga bakgrunder). 0.3 = lagom
     namnHojd: '26%' – flyttar namnet upp/ner för just den bilden
                       (standard 31 % på dator, 30 % på mobil)
     rubrik:  'mork' eller 'ljus' – tvingar färgen på raden "Foto- och
                       videograf i Skåne". Utan den väljs färgen automatiskt
                       efter hur ljus bilden är bakom texten.
     kontur:  'svart' eller 'vit' – tvingar färgen på ramen runt namnet
                       "by.hannaolsn". Utan den väljs den som syns bäst
                       mot bilden bakom namnet (svart mot ljust, vit mot mörkt).

     Tips: lägg till ?bild=12 i adressen för att öppna en viss bild
     utan automatiskt bildbyte – praktiskt när man provar inställningar.
     ------------------------------------------------------------------------ */
  const HERO_SLIDES = [
    { id: '01', alt: 'Dansare i vitt framför ett gyllene draperi',          focus: '49% 40%' },
    { id: '02', alt: 'Brudpar som håller varandras händer en kväll',        focus: '50% 35%' },
    { id: '03', alt: 'Man i kamelfärgad kappa i skarpt ljus och skugga',    focus: '64% 35%' },
    { id: '04', alt: 'Två dansare med armarna uppsträckta mot vit bakgrund', focus: '51% 40%', dampa: 0.25 },
    { id: '05', alt: 'Man som håller tal med papper i handen, svartvitt', focus: '49% 35%' },
    { id: '06', alt: 'Brudpar går ut genom kyrkan mellan gästerna',         focus: '51% 50%', dampa: 0.6 },
    { id: '13', alt: 'Kvinna i mörkgrön kostym mot ljus bakgrund',          focus: '48% 35%' },
    { id: '08', alt: 'Brudpar som dansar i en dörröppning',                 focus: '54% 40%', dampa: 0.2 },
    { id: '09', alt: 'Kvinna med lockigt hår i svart topp mot grå bakgrund', focus: '50% 35%' },
    { id: '10', alt: 'Kvinna med långt lockigt hår och handen mot kinden', focus: '53% 35%' },
    { id: '11', alt: 'Brudpar på stolar i en trädgård som hälsar på sin golden retriever', focus: '60% 35%' },
    { id: '12', alt: 'Dansgrupp på fem personer i en studio',               focus: '48% 40%', urklipp: false, dampa: 0.2 },
    { id: '07', alt: 'Man i väst med sin skugga på väggen bakom sig',       focus: '51% 30%' },
    { id: '14', alt: 'Person i turkos på en äng i högt gräs',               focus: '49% 50%' },
  ];
  const HERO_START = 11;         // vilken bild som visas först (0 = första). 11 = bild 12, dansgruppen.
  const HERO_AUTOPLAY_MS = 6000; // automatiskt byte var 6:e sekund. 0 = av.
  const HERO_DIR = 'assets/img/hero/';

  const pathsFor = (s) => ({
    bg:     s.bg     || `${HERO_DIR}${s.id}-bakgrund.webp`,
    person: s.person || `${HERO_DIR}${s.id}-person.webp`,
    thumb:  s.thumb  || `${HERO_DIR}${s.id}-miniatyr.webp`,
  });

  /* ------------------------------------------------------------------------
     PLATSHÅLLARE – visas automatiskt när en bildfil saknas, med filnamnet
     utskrivet. Lägg in rätt fil med rätt namn så försvinner de av sig själva.
     ------------------------------------------------------------------------ */
  const missing = new Set();
  const TINTS = ['#6d1b25', '#2a2627', '#4a3f3a', '#1d2430', '#8c1f2b', '#3b3f45', '#7b7b7b', '#1a1716', '#a5333b'];
  const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const svgURI = (svg) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  const SANS = 'Helvetica Neue,Helvetica,Arial,sans-serif';

  function placeholder(kind, label, i = 0) {
    const tint = TINTS[i % TINTS.length];
    const L = esc(label);
    switch (kind) {
      case 'bg':
        return svgURI(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 2400 1600" preserveAspectRatio="xMidYMid slice">
          <defs><radialGradient id="g" cx="50%" cy="35%" r="80%"><stop offset="0" stop-color="${tint}"/><stop offset="1" stop-color="#2a0a0f"/></radialGradient></defs>
          <rect width="2400" height="1600" fill="url(#g)"/>
          <text x="1200" y="1080" text-anchor="middle" font-family="${SANS}" font-size="34" letter-spacing="4" fill="#fcf2e6" opacity=".55">${L}</text></svg>`);
      case 'person':
        return svgURI(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 2400 1600" preserveAspectRatio="xMidYMid slice">
          <g fill="#140507" opacity=".92">
            <ellipse cx="1200" cy="560" rx="150" ry="185"/>
            <path d="M1130 700h140v170h-140z"/>
            <path d="M760 1600C780 1180 930 900 1200 880c270 20 420 300 440 720z"/>
          </g>
          <text x="1200" y="1300" text-anchor="middle" font-family="${SANS}" font-size="34" letter-spacing="4" fill="#fcf2e6" opacity=".55">${L}</text></svg>`);
      case 'thumb':
        return svgURI(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 640">
          <rect width="480" height="640" fill="${tint}"/>
          <text x="240" y="370" text-anchor="middle" font-family="${SANS}" font-weight="700" font-size="120" fill="#fcf2e6" opacity=".8">${L}</text></svg>`);
      case 'cutout': // stående urklipp, transparent bakgrund
        return svgURI(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 1500">
          <g fill="#3d0e15">
            <ellipse cx="600" cy="520" rx="170" ry="205"/>
            <path d="M530 690h140v140H530z"/>
            <path d="M180 1500C200 1060 380 820 600 810c220 10 400 250 420 690z"/>
          </g>
          <text x="600" y="1260" text-anchor="middle" font-family="${SANS}" font-size="44" letter-spacing="4" fill="#fcf2e6" opacity=".7">${L}</text></svg>`);
      case 'logo':
        return svgURI(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 96 48">
          <text x="48" y="38" text-anchor="middle" font-family="Arial Black,Arial,sans-serif" font-weight="900" font-size="38" letter-spacing="-3" fill="#fcf2e6">HO</text></svg>`);
      default: // 'photo'
        return svgURI(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 1800" preserveAspectRatio="xMidYMid slice">
          <rect width="1200" height="1800" fill="#e6d9c8"/>
          <path d="M0 1800 1200 0" stroke="#56151e" stroke-opacity=".12" stroke-width="3"/>
          <text x="600" y="910" text-anchor="middle" font-family="${SANS}" font-size="44" letter-spacing="4" fill="#56151e">${L}</text></svg>`);
    }
  }

  /** Byt till platshållare om filen inte finns. */
  function guardImage(img, fallback) {
    const swap = () => {
      if (img.dataset.fallbackUsed) return;
      img.dataset.fallbackUsed = '1';
      missing.add(img.getAttribute('src'));
      img.src = fallback;
    };
    if (img.complete && img.naturalWidth === 0 && img.getAttribute('src')) swap();
    else img.addEventListener('error', swap, { once: true });
  }

  document.querySelectorAll('img[data-fallback]').forEach((img) => guardImage(img, img.dataset.fallback));

  // Årtal i sidfoten
  document.querySelectorAll('[data-year]').forEach((el) => { el.textContent = new Date().getFullYear(); });
  document.querySelectorAll('img[data-ph-kind]').forEach((img) =>
    guardImage(img, placeholder(img.dataset.phKind, img.dataset.phLabel || '')));

  /** Ladda en bild i ett <img>, med platshållare om filen saknas. Löses när något visas. */
  function loadInto(img, src, fallback) {
    return new Promise((resolve) => {
      if (img.dataset.want === src && img.complete && img.naturalWidth > 0) return resolve();
      img.dataset.want = src;
      img.onload = () => resolve();
      img.onerror = () => {
        if (img.src === fallback) return resolve();
        missing.add(src);
        img.src = fallback;
      };
      img.src = src;
    });
  }

  /* ------------------------------------------------------------------------
     HERO – bildbyte via miniatyrerna
     ------------------------------------------------------------------------ */
  const hero = document.querySelector('.hero');
  if (hero && HERO_SLIDES.length) {
    const bgImgs = [...hero.querySelectorAll('[data-hero-bg] img')];
    const personImgs = [...hero.querySelectorAll('[data-hero-person] img')];
    const thumbsEl = hero.querySelector('[data-hero-thumbs]');
    const captionEl = hero.querySelector('[data-hero-caption]');

    const N = HERO_SLIDES.length;
    const narrow = window.matchMedia('(max-width: 760px)');
    const eyebrowEl = hero.querySelector('.hero__eyebrow');

    /* Hur ljus är bakgrundsbilden precis bakom raden ovanför namnet?
       Räknar om textens position till bildens pixlar (bilden är beskuren
       med object-fit: cover och fokuspunkten) och tar medelljusheten. */
    const probe = document.createElement('canvas');
    probe.width = 48; probe.height = 8;
    const probeCtx = probe.getContext('2d', { willReadFrequently: true });
    function brightnessBehind(img, el, focus, dim) {
      try {
        const iw = img.naturalWidth, ih = img.naturalHeight;
        if (!iw || !el) return 0;
        const H = hero.getBoundingClientRect();
        const r = el.getBoundingClientRect();
        const scale = Math.max(H.width / iw, H.height / ih);
        const [fx, fy] = (focus || '50% 50%').split(' ').map((v) => parseFloat(v) / 100);
        const offX = (H.width - iw * scale) * fx;
        const offY = (H.height - ih * scale) * fy;
        const sx = (r.left - H.left - offX) / scale;
        const sy = (r.top - H.top - offY) / scale;
        probeCtx.drawImage(img, sx, sy, r.width / scale, r.height / scale, 0, 0, probe.width, probe.height);
        const d = probeCtx.getImageData(0, 0, probe.width, probe.height).data;
        let sum = 0;
        for (let k = 0; k < d.length; k += 4) sum += (0.2126 * d[k] + 0.7152 * d[k + 1] + 0.0722 * d[k + 2]) / 255;
        // Mörkningen bakom namnet (dampa) gör det lite mörkare även här
        return (sum / (d.length / 4)) * (1 - (dim || 0) * 0.5);
      } catch { return 0; }
    }
    function setEyebrowTone(s, bg) {
      const light = s.rubrik ? s.rubrik === 'mork' : brightnessBehind(bg, eyebrowEl, s.focus, s.dampa) > 0.45;
      hero.classList.toggle('hero--ljus-rubrik', light);
      // Ramen runt namnet: svart mot ljus bakgrund, vit mot mörk
      const svart = s.kontur ? s.kontur === 'svart'
        : brightnessBehind(bg, hero.querySelector('.hero__name'), s.focus, s.dampa) > 0.5;
      hero.classList.toggle('hero--svart-kontur', svart);
    }
    let current = -1;     // vilken bild (0..N-1) som visas
    let activeInst = -1;  // vilken miniatyr i raden (0..3N-1) som är förstorad
    let front = 0;        // vilket av de två <img>-paren som syns just nu
    let request = 0;      // skyddar mot snabba dubbelklick

    // Automatiskt bildbyte. Pausar när man håller muspekaren över eller
    // tabbar in i miniatyrraden, när fliken inte syns, och är av helt för
    // den som valt "minska rörelse" i sitt operativsystem.
    const forced = parseInt(new URLSearchParams(location.search).get('bild'), 10);
    const hasForced = forced >= 1 && forced <= N;
    const autoplay = !hasForced && HERO_AUTOPLAY_MS > 0 && !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let autoTimer = null;
    let autoPaused = false;
    function scheduleNext() {
      clearTimeout(autoTimer);
      if (!autoplay || autoPaused || document.hidden) return;
      autoTimer = setTimeout(() => {
        const inst = activeInst + 1;
        show(inst % N, { inst });
      }, HERO_AUTOPLAY_MS);
    }

    /* Miniatyrraden byggs i tre set: [kopia][original][kopia].
       Originalet ligger i mitten och är det man tabbar till; kopiorna
       finns för att raden ska nå kant till kant på alla skärmbredder
       och för att den ska kunna "snurra runt" utan synligt hopp. */
    const all = [];      // alla 3N knappar
    const primary = [];  // de N knapparna i mittensetet
    for (let set = 0; set < 3; set++) {
      HERO_SLIDES.forEach((s, i) => {
        const k = set * N + i;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'thumb';
        if (set === 1) {
          btn.setAttribute('aria-pressed', 'false');
          btn.setAttribute('aria-label', `Visa bild ${i + 1}: ${s.alt}`);
          primary.push(btn);
        } else {
          btn.tabIndex = -1;
          btn.setAttribute('aria-hidden', 'true');
        }
        const img = document.createElement('img');
        img.alt = '';
        img.decoding = 'async';
        loadInto(img, pathsFor(s).thumb, placeholder('thumb', s.id, i));
        btn.append(img);
        btn.addEventListener('click', () => show(i, { inst: k }));
        thumbsEl.append(btn);
        all.push(btn);
      });
    }

    // Var miniatyr k hamnar när storleksanimationen är klar (räknas ut i förväg
    // så att raden kan glida dit i ett enda svep).
    function targetScroll(k, prev = -1) {
      const cs = getComputedStyle(thumbsEl);
      const gap = parseFloat(cs.columnGap) || 0;
      const padL = parseFloat(cs.paddingLeft) || 0;
      const ref = all.find((b, j) => j !== k && j !== prev) || all[0];
      const t = ref.offsetWidth;
      const activeW = t * 1.45;
      return padL + k * (t + gap) + activeW / 2 - thumbsEl.clientWidth / 2;
    }

    let normTimer = null;
    function selectThumb(k, smooth) {
      const prev = activeInst;
      activeInst = k;
      all.forEach((b, j) => b.classList.toggle('is-active', j === k));
      primary.forEach((b, j) => b.setAttribute('aria-pressed', String(j === k % N)));
      thumbsEl.scrollTo({ left: targetScroll(k, prev), behavior: smooth ? 'smooth' : 'instant' });

      // Om vi hamnat i ett kopieset: hoppa osynligt tillbaka till mittensetet
      clearTimeout(normTimer);
      if (k >= N && k < 2 * N) return;
      normTimer = setTimeout(() => {
        const mid = N + (k % N);
        thumbsEl.classList.add('is-jumping');
        activeInst = mid;
        all.forEach((b, j) => b.classList.toggle('is-active', j === mid));
        thumbsEl.scrollTo({ left: targetScroll(mid), behavior: 'instant' });
        void thumbsEl.offsetWidth; // tvinga omritning innan animationerna slås på igen
        thumbsEl.classList.remove('is-jumping');
      }, smooth ? 900 : 0);
    }

    /* Luft mellan namnet och bildremmen. Namnet skalar med skärmbredden
       men bildremmen med höjden, så på breda, låga skärmar kan "y":et
       hamna precis ovanför miniatyrerna. Då lyfts namnet så mycket som
       behövs (dock aldrig högre än 16 % från toppen, under menyn). */
    const brandEl = hero.querySelector('.hero__brand');
    const nameEl = hero.querySelector('.hero__name');
    function fitBrand() {
      const H = hero.clientHeight;
      const custom = hero.style.getPropertyValue('--name-top');
      const basePct = custom ? parseFloat(custom) : (narrow.matches ? 30 : 31);
      const baseTop = H * basePct / 100;
      const fs = parseFloat(getComputedStyle(nameEl).fontSize) || 0;
      const gap = Math.max(24, fs * 0.22);
      const nameBottom = baseTop + nameEl.offsetTop + nameEl.offsetHeight;
      // Aldrig så högt att raden ovanför namnet kryper upp under menyn
      const header = document.querySelector('.site-header');
      const minTop = Math.max(H * 0.16, header ? header.getBoundingClientRect().bottom - hero.getBoundingClientRect().top + 16 : 0);
      const maxLift = Math.max(0, baseTop - minTop);
      const lift = Math.min(maxLift, Math.max(0, nameBottom + gap - thumbsEl.offsetTop));
      hero.style.setProperty('--brand-lift', `${Math.round(lift)}px`);
    }
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitBrand);

    let toneTimer = null;
    window.addEventListener('resize', () => {
      if (activeInst >= 0) thumbsEl.scrollTo({ left: targetScroll(activeInst), behavior: 'instant' });
      // Beskärningen ändras med fönstret, så räkna om färgen på raden
      clearTimeout(toneTimer);
      toneTimer = setTimeout(() => { fitBrand(); if (current >= 0) setEyebrowTone(HERO_SLIDES[current], bgImgs[front]); }, 150);
    });

    async function show(i, { initial = false, inst = N + i } = {}) {
      clearTimeout(autoTimer);
      selectThumb(inst, !initial);
      if (i === current) { scheduleNext(); return; }
      current = i;
      const ticket = ++request;
      const s = HERO_SLIDES[i];
      const p = pathsFor(s);

      const back = initial ? front : 1 - front;
      const bg = bgImgs[back];
      const person = personImgs[back];
      bg.style.setProperty('--focus', s.focus || '50% 50%');
      person.style.setProperty('--focus', s.focus || '50% 50%');

      // Ladda båda lagren innan vi tonar över, så personen alltid ligger rätt
      // På mobil fyller personen nästan hela bredden och skulle dölja namnet,
      // så där visas aldrig urklippet (och PNG-filen laddas inte ens).
      const useCutout = s.urklipp !== false && !narrow.matches;
      await Promise.all([
        loadInto(bg, p.bg, placeholder('bg', `${s.id}-bakgrund.webp`, i)),
        useCutout && loadInto(person, p.person, placeholder('person', `${s.id}-person.webp`, i)),
      ]);
      if (ticket !== request) return;

      bg.alt = s.alt;
      bgImgs[1 - back].alt = '';
      hero.style.setProperty('--dim', String(s.dampa || 0));
      if (s.namnHojd) hero.style.setProperty('--name-top', s.namnHojd);
      else hero.style.removeProperty('--name-top');
      fitBrand();
      setEyebrowTone(s, bg);
      bg.classList.add('is-active');
      person.classList.toggle('is-active', useCutout);
      if (!initial) {
        bgImgs[front].classList.remove('is-active');
        personImgs[front].classList.remove('is-active');
      }
      front = back;
      if (!initial && captionEl && !autoplay) captionEl.textContent = `Visar bild ${i + 1} av ${N}: ${s.alt}`;
      scheduleNext();
    }

    const pause = () => { autoPaused = true; clearTimeout(autoTimer); };
    const resume = () => { autoPaused = false; scheduleNext(); };
    thumbsEl.addEventListener('mouseenter', pause);
    const keyboardFocusInside = () => thumbsEl.contains(document.activeElement) && document.activeElement.matches(':focus-visible');
    thumbsEl.addEventListener('mouseleave', () => { if (!keyboardFocusInside()) resume(); });
    thumbsEl.addEventListener('focusin', (e) => { if (e.target.matches(':focus-visible')) pause(); });
    thumbsEl.addEventListener('focusout', (e) => { if (!thumbsEl.contains(e.relatedTarget) && !thumbsEl.matches(':hover')) resume(); });
    document.addEventListener('visibilitychange', scheduleNext);

    // Piltangenter flyttar mellan miniatyrerna (och snurrar runt i slutet)
    thumbsEl.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      if (primary.indexOf(document.activeElement) < 0) return;
      e.preventDefault();
      const inst = activeInst + (e.key === 'ArrowRight' ? 1 : -1);
      const next = ((inst % N) + N) % N;
      primary[next].focus({ preventScroll: true });
      show(next, { inst });
    });

    show(hasForced ? forced - 1 : Math.min(HERO_START, N - 1), { initial: true });

    // Förladda övriga bilder i lugn och ro så att bytena går snabbt
    const preload = () => {
      if (navigator.connection && navigator.connection.saveData) return;
      HERO_SLIDES.forEach((s) => {
        const p = pathsFor(s);
        new Image().src = p.bg;
        new Image().src = p.person;
      });
    };
    window.addEventListener('load', () =>
      ('requestIdleCallback' in window ? requestIdleCallback(preload) : setTimeout(preload, 1500)));
  }

  /* ------------------------------------------------------------------------
     OMDÖMEN – bläddra med pilarna
     ------------------------------------------------------------------------ */
  const reviews = document.querySelector('[data-testimonials]');
  if (reviews) {
    const items = [...reviews.querySelectorAll('.testimonial')];
    const pics = [...reviews.querySelectorAll('.testimonials__media > img:not(.star)')];
    const countEl = reviews.querySelector('[data-count]');
    const pad = (n) => String(n).padStart(2, '0');
    let current = 0;
    reviews.querySelector('[data-total]').textContent = pad(items.length);

    const go = (i) => {
      current = (i + items.length) % items.length;
      items.forEach((el, k) => el.classList.toggle('is-active', k === current));
      pics.forEach((el, k) => el.classList.toggle('is-active', k === current));
      countEl.textContent = pad(current + 1);
    };
    reviews.querySelectorAll('[data-dir]').forEach((btn) =>
      btn.addEventListener('click', () => go(current + Number(btn.dataset.dir))));
  }

  /* ------------------------------------------------------------------------
     FILM – tyst loop som spelar när den syns, ramen växer med scrollen
     ------------------------------------------------------------------------ */
  const film = document.querySelector('[data-film]');
  if (film) {
    const video = film.querySelector('video');
    const frame = film.querySelector('.film__frame');
    const btn = film.querySelector('[data-film-toggle]');
    const btnText = btn.querySelector('.film__toggle-text');
    const timeEl = film.querySelector('[data-film-time]');
    const bar = film.querySelector('[data-film-progress]');
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let userPaused = reduced; // vid minskad rörelse startar den aldrig av sig själv
    let inView = false;

    video.muted = true;

    const setState = (playing) => {
      film.classList.toggle('is-playing', playing);
      btn.setAttribute('aria-pressed', String(playing));
      btnText.textContent = playing ? 'Pausa' : 'Spela';
    };
    video.addEventListener('play', () => setState(true));
    video.addEventListener('pause', () => setState(false));

    const tryPlay = () => { video.play().catch(() => setState(false)); };

    btn.addEventListener('click', () => {
      if (video.paused) { userPaused = false; tryPlay(); }
      else { userPaused = true; video.pause(); }
    });

    // Tidkod och förloppsstreck
    const fmt = (s) => String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(Math.floor(s % 60)).padStart(2, '0');
    video.addEventListener('timeupdate', () => {
      timeEl.textContent = fmt(video.currentTime);
      if (video.duration) bar.style.transform = `scaleX(${video.currentTime / video.duration})`;
    });

    // Spela bara när filmen syns
    new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      if (inView && !userPaused) tryPlay();
      else if (!inView) video.pause();
    }, { threshold: 0.35 }).observe(frame);

    // Ramen växer från kort till full bredd medan den scrollar mot mitten av skärmen
    if (!reduced) {
      let ticking = false;
      const update = () => {
        ticking = false;
        const r = film.querySelector('.film__stage').getBoundingClientRect();
        const vh = window.innerHeight;
        // 0 när scenens överkant är 15 % upp på skärmen, 1 när den nått 10 % från toppen
        const p = Math.min(1, Math.max(0, (vh * 0.85 - r.top) / (vh * 0.75)));
        film.style.setProperty('--p', (p * p * (3 - 2 * p)).toFixed(4));
      };
      const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
      window.addEventListener('scroll', onScroll, { passive: true });
      window.addEventListener('resize', onScroll);
      update();
    }
  }

  /* ------------------------------------------------------------------------
     OM HANNA – fun facts. Hovra (mus) öppnar fönstret tillfälligt,
     klick/tryck låser det öppet. Esc, ×-knappen eller klick utanför stänger.
     ------------------------------------------------------------------------ */
  const about = document.querySelector('[data-about]');
  if (about) {
    const facts = [...about.querySelectorAll('.fact')];
    const canHover = window.matchMedia('(hover: hover) and (pointer: fine)');
    let openFact = null;
    let pinned = false;
    let closeTimer = null;

    const setState = (fact, open) => {
      fact.classList.toggle('is-open', open);
      fact.querySelector('.fact__btn').setAttribute('aria-expanded', String(open));
      fact.querySelector('.fact__pop').hidden = !open;
    };
    const open = (fact, pin) => {
      clearTimeout(closeTimer);
      if (openFact && openFact !== fact) setState(openFact, false);
      if (openFact !== fact) setState(fact, true);
      openFact = fact;
      pinned = pin;
    };
    const close = (returnFocus) => {
      clearTimeout(closeTimer);
      if (!openFact) return;
      const f = openFact;
      setState(f, false);
      openFact = null;
      pinned = false;
      if (returnFocus) f.querySelector('.fact__btn').focus();
    };

    facts.forEach((f) => {
      f.querySelector('.fact__btn').addEventListener('click', () => {
        if (openFact === f && pinned) close();
        else open(f, true);
      });
      f.querySelector('.fact__close').addEventListener('click', () => close(true));
      f.addEventListener('mouseenter', () => {
        if (canHover.matches) open(f, openFact === f && pinned);
      });
      f.addEventListener('mouseleave', () => {
        if (canHover.matches && !pinned && openFact === f) closeTimer = setTimeout(() => close(), 200);
      });
    });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && openFact) close(true); });
    document.addEventListener('click', (e) => { if (openFact && !openFact.contains(e.target)) close(); });
  }

  /* ------------------------------------------------------------------------
     MOBILMENY
     ------------------------------------------------------------------------ */
  const toggle = document.querySelector('.nav__toggle');
  const menu = document.getElementById('mobilmeny');
  if (toggle && menu) {
    const close = () => {
      menu.hidden = true;
      toggle.setAttribute('aria-expanded', 'false');
      document.body.style.overflow = '';
      toggle.focus();
    };
    toggle.addEventListener('click', () => {
      menu.hidden = false;
      toggle.setAttribute('aria-expanded', 'true');
      document.body.style.overflow = 'hidden';
      menu.querySelector('a').focus();
    });
    menu.querySelector('.mobile-menu__close').addEventListener('click', close);
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !menu.hidden) close(); });
  }

  /* ------------------------------------------------------------------------
     Utvecklarhjälp: lista saknade filer i konsolen
     ------------------------------------------------------------------------ */
  window.addEventListener('load', () => {
    setTimeout(() => {
      if (missing.size) console.info('[by.hannaolsn] Saknade bildfiler (visas som platshållare):\n' + [...missing].map((m) => '  • ' + m).join('\n'));
    }, 500);
  });
})();
