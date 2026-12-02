/* ==========================================================================
   by.hannaolsn – tjänstesidan: "Välj din Hanna"
   Laddas FÖRE main.js, så att platshållaravatarerna hinner registreras
   som data-fallback innan main.js kollar efter saknade bilder.
   ========================================================================== */
(() => {
  'use strict';

  const root = document.querySelector('[data-avatar-select]');
  if (!root) return;

  /* Ordningen här = ordningen pilarna bläddrar i. `ord` = det stora ordet bakom avataren. */
  const AVATARS = [
    { key: 'portratt',     ord: 'Porträtt' },
    { key: 'kommersiellt', ord: 'Företag' },
    { key: 'brollop',      ord: 'Bröllop' },
  ];
  const keys = AVATARS.map((a) => a.key);

  /* ------------------------------------------------------------------------
     PLATSHÅLLARAVATARER – en siluett med olika rekvisita per tjänst.
     Försvinner av sig själva när assets/img/tjanster/avatar-NYCKEL.webp finns.
     ------------------------------------------------------------------------ */
  const SANS = 'Helvetica Neue,Helvetica,Arial,sans-serif';
  // Helfigur, 600×1500, fötterna i nederkant (där platån är)
  const body = (fill, legs) => `
    <g fill="${fill}">
      <ellipse cx="300" cy="190" rx="92" ry="110"/>
      <path d="M210 200c-10-120 50-160 90-160s100 40 90 160c20 60 25 120 10 170l-40-30H240l-40 30c-15-50-10-110 10-170z"/>
      <path d="M270 290h60v70h-60z"/>
      <path d="M180 380c20-25 70-35 120-35s100 10 120 35l30 330-60 10-20-220-10 300H220l-10-300-20 220-60-10z"/>
      <path d="M215 760h80l-5 640h-60zM305 760h80l-15 640h-60z" fill="${legs}"/>
      <path d="M220 1400h75v40c0 20-15 30-40 30h-50c-15 0-20-15-10-25zM310 1400h70l25 45c5 15-5 25-20 25h-55c-15 0-20-10-20-25z"/>
    </g>`;
  const PROPS = {
    portratt: `
      <rect x="235" y="470" width="130" height="90" rx="14" fill="#111"/>
      <circle cx="300" cy="515" r="34" fill="#2b2b2b" stroke="#bdbdbd" stroke-width="7"/>
      <circle cx="300" cy="515" r="15" fill="#4d6b8a"/>
      <path d="M240 490 215 380M360 490l25-110" stroke="#111" stroke-width="8" fill="none"/>`,
    kommersiellt: `
      <path d="M300 350 270 470 300 700 330 470z" fill="#fcf2e6"/>
      <path d="M300 360 282 395 300 420 318 395z" fill="#afd825"/>
      <path d="M190 375 300 720 230 760H190zM410 375 300 720l70 40h40z" fill="#0e0e0e"/>
      <rect x="390" y="560" width="120" height="85" rx="6" fill="#c9c9c9" transform="rotate(-10 450 600)"/>
      <rect x="240" y="165" width="50" height="34" rx="9" fill="none" stroke="#afd825" stroke-width="7"/>
      <rect x="310" y="165" width="50" height="34" rx="9" fill="none" stroke="#afd825" stroke-width="7"/>
      <path d="M290 182h20" stroke="#afd825" stroke-width="6"/>`,
    brollop: `
      <g transform="translate(300 620)">
        <path d="M-15 20 0 140 15 20z" fill="#5b7a3a"/>
        <circle cx="-38" cy="0" r="30" fill="#fff"/><circle cx="0" cy="-20" r="32" fill="#f6dede"/>
        <circle cx="38" cy="0" r="30" fill="#fff"/><circle cx="-12" cy="25" r="27" fill="#f3c9c9"/>
        <circle cx="20" cy="28" r="26" fill="#fff"/>
      </g>
      <path d="M205 120c35-70 155-70 190 0-30-18-60-25-95-25s-65 7-95 25z" fill="#fff" opacity=".9"/>
      <circle cx="235" cy="105" r="13" fill="#f3c9c9"/><circle cx="258" cy="88" r="10" fill="#fff"/>`,
  };
  const FILL = { portratt: '#2a0a0f', kommersiellt: '#141a0b', brollop: '#56151e' };
  const LEGS = { portratt: '#1a0507', kommersiellt: '#0e0e0e', brollop: '#3d0e15' };

  function avatarPlaceholder(key) {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 1500">
      ${body(FILL[key], LEGS[key])}${PROPS[key]}
      <text x="300" y="1060" text-anchor="middle" font-family="${SANS}" font-size="24" letter-spacing="2" fill="#fcf2e6" opacity=".6">avatar-${key}.webp</text></svg>`;
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }
  document.querySelectorAll('img[data-avatar-src]').forEach((img) => {
    img.dataset.fallback = avatarPlaceholder(img.dataset.avatarSrc);
  });

  /* ------------------------------------------------------------------------
     BYTE AV AVATAR
     ------------------------------------------------------------------------ */
  const stage = root.querySelector('[data-stage]');
  const word = root.querySelector('[data-stage-word]');
  const tabs = [...root.querySelectorAll('[data-avatar-tab]')];
  const imgs = [...root.querySelectorAll('[data-avatar-img]')];
  const cards = [...root.querySelectorAll('[data-avatar-card]')];
  const details = [...document.querySelectorAll('[data-avatar-detail]')];
  const propSets = [...root.querySelectorAll('[data-props]')];
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');

  let current = keys[0];
  let swapTimer;

  const restart = (el, cls) => { el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); };

  function select(key, { animate = true, focusTab = false } = {}) {
    if (!keys.includes(key)) return;
    const animateNow = animate && !reduced.matches;
    const prev = current;
    current = key;

    tabs.forEach((t) => {
      const on = t.dataset.avatarTab === key;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      if (on && focusTab) t.focus();
    });
    cards.forEach((c) => { c.hidden = c.dataset.avatarCard !== key; });
    details.forEach((d) => { d.hidden = d.dataset.avatarDetail !== key; });
    propSets.forEach((p) => p.classList.toggle('is-active', p.dataset.props === key));

    root.dataset.theme = key;
    if (word) word.textContent = AVATARS.find((a) => a.key === key).ord;

    const activeCard = cards.find((c) => c.dataset.avatarCard === key);
    const activeDetail = details.find((d) => d.dataset.avatarDetail === key);
    const nextImg = imgs.find((i) => i.dataset.avatarImg === key);
    const prevImg = imgs.find((i) => i.dataset.avatarImg === prev);

    clearTimeout(swapTimer);
    imgs.forEach((i) => i.classList.remove('is-leaving', 'is-entering'));

    if (!animateNow || prev === key) {
      imgs.forEach((i) => i.classList.toggle('is-active', i === nextImg));
      activeCard.classList.add('is-in');
      return;
    }

    // 1. gamla avataren "teleporteras" bort, 2. blixt, 3. nya poppar in
    prevImg.classList.add('is-leaving');
    restart(stage, 'is-swapping');
    if (word) restart(word, 'is-in');
    restart(activeCard, 'is-in');
    restart(activeDetail, 'is-in');
    swapTimer = setTimeout(() => {
      imgs.forEach((i) => i.classList.remove('is-active', 'is-leaving'));
      nextImg.classList.add('is-active', 'is-entering');
    }, 230);
  }

  const step = (dir) => {
    const i = keys.indexOf(current);
    const next = keys[(i + dir + keys.length) % keys.length];
    select(next);
    history.replaceState(null, '', '#' + next);
  };

  tabs.forEach((t) => {
    t.addEventListener('click', () => {
      select(t.dataset.avatarTab);
      history.replaceState(null, '', '#' + t.dataset.avatarTab);
    });
    // Piltangenter mellan flikarna (vanligt mönster för tablist)
    t.addEventListener('keydown', (e) => {
      const dir = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
      if (!dir) return;
      e.preventDefault();
      const i = keys.indexOf(current);
      const next = keys[(i + dir + keys.length) % keys.length];
      select(next, { focusTab: true });
      history.replaceState(null, '', '#' + next);
    });
  });
  root.querySelectorAll('[data-step]').forEach((b) =>
    b.addEventListener('click', () => step(Number(b.dataset.step))));

  // Svep på scenen (mobil)
  let startX = null, startY = null;
  stage.addEventListener('pointerdown', (e) => { startX = e.clientX; startY = e.clientY; });
  stage.addEventListener('pointerup', (e) => {
    if (startX === null) return;
    const dx = e.clientX - startX, dy = e.clientY - startY;
    startX = null;
    if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.4) step(dx < 0 ? 1 : -1);
  });
  stage.addEventListener('pointercancel', () => { startX = null; });

  /* ------------------------------------------------------------------------
     #portratt / #kommersiellt / #brollop i adressen (från menyn eller
     startsidans tjänstekort) väljer avataren och scrollar till scenen.
     ------------------------------------------------------------------------ */
  const fromHash = () => location.hash.slice(1);
  function openFromHash(animate) {
    const key = fromHash();
    if (!keys.includes(key)) return false;
    select(key, { animate });
    root.scrollIntoView({ behavior: animate && !reduced.matches ? 'smooth' : 'auto', block: 'start' });
    return true;
  }
  if (!openFromHash(false)) select(current, { animate: false });
  window.addEventListener('hashchange', () => openFromHash(true));
})();
