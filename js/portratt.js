/* ==========================================================================
   by.hannaolsn – Porträtt & portfolio ("Collaget")
   Bokstäver som tonar fram, rivna papperskanter, ord som tänds, klistermärken och foton
   som går att dra runt, bildvisare och fotoautomatens blixt.
   ========================================================================== */
(() => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Liten slumpgenerator med fast frö, så collaget ser likadant ut varje gång
  let seed = 7;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

  /* ---------- 1. Hero: bokstäverna tonar fram en i taget ---------- */
  document.querySelectorAll('[data-letters]').forEach((el) => {
    const text = el.textContent;
    el.textContent = '';
    [...text].forEach((c, i) => {
      const s = document.createElement('span');
      s.className = 'ch';
      s.style.setProperty('--i', i);
      s.textContent = c;
      el.appendChild(s);
    });
  });

  /* ---------- Rivna papperskanter: data-torn="2" = hur ojämnt (i %) ---------- */
  document.querySelectorAll('[data-torn]').forEach((el) => {
    const a = Number(el.dataset.torn) || 2;
    const pts = [];
    const edge = (from, to, fixed, horizontal) => {
      for (let t = from; from < to ? t <= to : t >= to; t += (from < to ? 1 : -1) * (3 + rand() * 4)) {
        const j = fixed === 0 ? rand() * a : 100 - rand() * a;
        pts.push(horizontal ? `${t.toFixed(1)}% ${j.toFixed(1)}%` : `${j.toFixed(1)}% ${t.toFixed(1)}%`);
      }
    };
    edge(0, 100, 0, true);     // överkant
    edge(0, 100, 100, false);  // höger
    edge(100, 0, 100, true);   // nederkant
    edge(100, 0, 0, false);    // vänster
    el.style.clipPath = `polygon(${pts.join(',')})`;
  });

  /* ---------- 2. Manifestet: dela upp i ord ---------- */
  const words = document.querySelector('[data-words]');
  let lit = [];
  if (words) {
    const wrap = (node) => {
      [...node.childNodes].forEach((n) => {
        if (n.nodeType === 3) {
          const frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
            const s = document.createElement('span');
            s.className = 'w';
            s.textContent = part;
            frag.appendChild(s);
          });
          n.replaceWith(frag);
        } else if (n.nodeType === 1 && !n.classList.contains('pill')) {
          wrap(n);
        }
      });
    };
    wrap(words);
    lit = [...words.querySelectorAll('.w, .pill')];
  }

  let ticking = false;
  function onScroll() {
    ticking = false;
    if (!words) return;
    const vh = window.innerHeight;
    const r = words.getBoundingClientRect();
    // 0 när texten kommer in nedifrån, 1 när den nått övre tredjedelen
    const p = Math.min(1, Math.max(0, (vh * .85 - r.top) / (r.height + vh * .3)));
    const n = reduce ? lit.length : Math.round(p * lit.length);
    lit.forEach((el, i) => el.classList.toggle('is-lit', i < n));
  }
  const requestTick = () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } };
  addEventListener('scroll', requestTick, { passive: true });
  addEventListener('resize', requestTick);
  onScroll();

  /* ---------- In-animationer ---------- */
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      e.target.classList.add('is-in');
      io.unobserve(e.target);
    });
  }, { threshold: .2 });
  document.querySelectorAll('[data-reveal], [data-shout]').forEach((el) => io.observe(el));
  document.querySelectorAll('.shout__lines span').forEach((s, i) => s.style.setProperty('--i', i));

  /* ---------- Dra runt: klistermärken (alltid) och foton (bara med mus) ---------- */
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
  if (fine) document.documentElement.classList.add('has-drag');
  let topZ = 40;

  document.querySelectorAll('[data-drag]').forEach((el) => {
    const isPrint = el.classList.contains('print');
    if (isPrint && !fine) return;
    let start = null;
    let moved = false;

    el.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      start = {
        x: e.clientX, y: e.clientY,
        dx: parseFloat(el.style.getPropertyValue('--dx')) || 0,
        dy: parseFloat(el.style.getPropertyValue('--dy')) || 0,
        id: e.pointerId,
      };
      moved = false;
      if (!isPrint) e.preventDefault();
    });
    el.addEventListener('pointermove', (e) => {
      if (!start || e.pointerId !== start.id) return;
      const mx = e.clientX - start.x;
      const my = e.clientY - start.y;
      if (!moved) {
        if (Math.hypot(mx, my) < 6) return;
        // Fånga pekaren först när man faktiskt drar – annars ska ett vanligt klick gå fram
        moved = true;
        el.setPointerCapture(e.pointerId);
        el.classList.add('is-grab');
        el.style.zIndex = ++topZ;
      }
      el.style.setProperty('--dx', (start.dx + mx).toFixed(1) + 'px');
      el.style.setProperty('--dy', (start.dy + my).toFixed(1) + 'px');
    });
    const end = (e) => {
      if (!start || e.pointerId !== start.id) return;
      start = null;
      el.classList.remove('is-grab');
      if (moved) {
        // Ett drag ska inte räknas som klick på bilden
        el.dataset.dragged = '';
        setTimeout(() => delete el.dataset.dragged, 0);
      }
    };
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
  });

  /* ---------- Bildvisare ---------- */
  const lb = document.querySelector('.lb');
  if (lb && typeof lb.showModal === 'function') {
    const shots = [...document.querySelectorAll('.print__btn img')];
    const lbImg = lb.querySelector('.lb__img');
    const lbNo = lb.querySelector('[data-lb-no]');
    let idx = 0;
    let opener = null;

    const show = (i) => {
      idx = (i + shots.length) % shots.length;
      const s = shots[idx];
      lbImg.src = s.currentSrc || s.src;
      lbImg.alt = s.alt;
      lbNo.textContent = `${idx + 1} / ${shots.length}`;
    };

    document.querySelectorAll('.print__btn').forEach((btn, i) => {
      btn.addEventListener('click', () => {
        if (btn.closest('.print').hasAttribute('data-dragged')) return;
        opener = btn;
        show(i);
        lb.showModal();
      });
    });
    lb.querySelectorAll('[data-lb-step]').forEach((b) => b.addEventListener('click', () => show(idx + Number(b.dataset.lbStep))));
    lb.querySelector('[data-lb-close]').addEventListener('click', () => lb.close());
    lb.addEventListener('click', (e) => { if (e.target === lb) lb.close(); });
    lb.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowRight') show(idx + 1);
      if (e.key === 'ArrowLeft') show(idx - 1);
    });
    lb.addEventListener('close', () => { if (opener) opener.focus(); });
  }

  /* ---------- Fotoautomaten: blixten går ruta för ruta ---------- */
  const booth = document.querySelector('[data-booth]');
  if (booth && !reduce) {
    const frames = [...booth.querySelectorAll('.booth__frame')];
    let k = 0, timer = 0;
    const tick = () => {
      const f = frames[k];
      f.classList.remove('is-flash');
      void f.offsetWidth; // starta om animationen
      f.classList.add('is-flash');
      k = (k + 1) % frames.length;
      // Kort paus mellan rutorna, längre efter sista – som en riktig fotoautomat
      timer = setTimeout(tick, k === 0 ? 2600 : 900);
    };
    new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { if (!timer) timer = setTimeout(tick, 400); }
      else { clearTimeout(timer); timer = 0; }
    }, { threshold: .4 }).observe(booth);
  }

  /* ---------- Filmen: loopen spelas bara när den syns, knappen startar hela filmen ---------- */
  const reel = document.querySelector('[data-reel]');
  if (reel) {
    const video = reel.querySelector('video');
    const play = reel.querySelector('.reel__play');
    let full = false;
    if (!reduce) {
      new IntersectionObserver(([e]) => {
        if (full) return;
        if (e.isIntersecting) video.play().catch(() => {});
        else video.pause();
      }, { threshold: .35 }).observe(video);
    }
    play.addEventListener('click', () => {
      full = true;
      reel.classList.add('is-full');
      video.removeAttribute('loop');
      video.loop = false;
      video.muted = false;
      video.controls = true;
      video.src = video.dataset.full;
      video.play().catch(() => {});
      video.focus();
    });
  }
})();
