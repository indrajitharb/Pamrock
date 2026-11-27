/* Home page: rendering + scroll choreography (GSAP ScrollTrigger + Lenis). */
(async function () {
  const M = window.Malhar;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  const products = await M.products().catch(() => []);
  const hero = products.find((p) => p.slug === 'wayanad-black-pepper') || products[0];

  // ---------------------------------------------------------- render ----
  // ticker
  const tick = ['Wayanad black pepper', 'Tellicherry extra bold', 'Green cardamom 8mm', 'White pepper', 'Wild long pepper', 'Robusta coffee', 'Hand-picked', 'Sun-dried', 'Export grade'];
  const tickHtml = tick.map((t) => `<span>${t}${M.peppercorn(26)}</span>`).join('');
  $('[data-ticker]').innerHTML = tickHtml + tickHtml;

  // range
  const track = $('[data-range-track]');
  track.innerHTML = products.map((p, i) => M.card(p, { idx: i })).join('') +
    `<div class="range-end"><span class="script" style="font-size:30px">nine pouches,</span><h3>One valley of flavour</h3><a class="btn btn-green" href="/shop">Shop everything</a></div>`;

  // story art, journey, anatomy, offer, why, export
  $('[data-sv-hills]').innerHTML = M.storyHills();
  if (hero) $('[data-sv-pouch]').innerHTML = M.pouch(hero, { weight: '250g', shadow: false });
  $('[data-sv-spices]').innerHTML = [[M.peppercorn(30), 22, 88, -10], [M.peppercorn(22), 30, 93, 0], [M.cardamomPod(64), 70, 89, 18], [M.peppercorn(18), 78, 95, 0], [M.peppercorn(24), 15, 95, 0]]
    .map(([svg, x, y, r]) => `<span style="left:${x}%;top:${y}%;transform:translate(-50%,-50%) rotate(${r}deg)">${svg}</span>`).join('');
  M.initJourney(hero);

  if (hero) {
    $('[data-flip-front]').innerHTML = M.pouch(hero, { weight: '250g', shadow: false });
    $('[data-flip-back]').innerHTML = M.pouchBack(hero);
  }
  const offerPicks = ['green-cardamom-8mm', 'wayanad-black-pepper', 'white-pepper'].map((s) => products.find((p) => p.slug === s)).filter(Boolean);
  $('[data-offer-visual]').insertAdjacentHTML('beforeend', offerPicks.map((p, i) => `<div class="op" data-op="${i}">${M.pouch(p, { weight: p.variants[1]?.label || p.variants[0].label })}</div>`).join(''));
  $('[data-why-photo]').innerHTML = M.whyScene();
  $('[data-export-art]').innerHTML = M.exportScene();

  // ------------------------------------------------------- behaviours ----
  // category chips
  $('[data-chips]').addEventListener('click', (e) => {
    const b = e.target.closest('[data-cat]'); if (!b) return;
    $$('[data-chips] button').forEach((x) => x.classList.toggle('on', x === b));
    const cat = b.dataset.cat;
    $$('.range-track .p-card').forEach((c) => {
      const p = products.find((x) => x.slug === c.dataset.slug);
      c.classList.toggle('is-hidden', cat !== 'all' && p?.category !== cat);
    });
    if (window.ScrollTrigger) window.ScrollTrigger.refresh();
    if (window.gsap && !M.reduced) window.gsap.from('.range-track .p-card:not(.is-hidden)', { y: 30, opacity: 0, stagger: 0.05, duration: 0.5, ease: 'power2.out' });
  });

  // copy code
  document.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-copy]'); if (!b) return;
    try { await navigator.clipboard.writeText(b.dataset.copy); b.textContent = 'Copied!'; } catch { b.textContent = b.dataset.copy; }
    setTimeout(() => (b.textContent = 'Copy'), 1600);
  });

  // enquiry form
  const form = $('[data-enquiry]');
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(form);
    const body = Object.fromEntries([...fd.entries()].filter(([k]) => k !== 'products'));
    body.products = fd.getAll('products');
    $$('.field', form).forEach((f) => { f.classList.remove('err'); const m = $('.msg', f); if (m) m.textContent = ''; });
    const btn = $('button', form); btn.disabled = true; btn.textContent = 'Sending…';
    try {
      await M.api('/api/enquiries', { method: 'POST', body });
      form.innerHTML = `<div class="empty-state"><span class="script" style="font-size:44px">thank you!</span><h3>Enquiry received</h3><p class="muted">We’ll get back to you within one working day with pricing, specs and sample options.</p></div>`;
    } catch (err) {
      const fields = err.data?.fields || {};
      for (const [k, msg] of Object.entries(fields)) { const f = form.elements[k]?.closest('.field'); if (f) { f.classList.add('err'); $('.msg', f).textContent = msg; } }
      M.toast(err.message, 'err');
      btn.disabled = false; btn.textContent = 'Send enquiry';
    }
  });

  // ---------------------------------------------------------- motion ----
  M.initMotion();
  M.initHero(products); // first, so its pin spacing is measured before later sections
  const g = window.gsap, ST = window.ScrollTrigger;
  const counters = $$('[data-count]');
  if (!g || !ST || M.reduced) { counters.forEach((c) => (c.textContent = c.dataset.count)); $$('.story-text .wi').forEach((w) => (w.style.opacity = 1)); return; }

  const mm = g.matchMedia();
  mm.add({ desktop: '(min-width: 1081px)', mobile: '(max-width: 1080px)' }, (ctx) => {
    const { desktop } = ctx.conditions;

    // Range: horizontal scroll on desktop
    if (desktop) {
      const dist = () => Math.max(0, track.scrollWidth - innerWidth);
      g.to(track, {
        x: () => -dist(), ease: 'none',
        scrollTrigger: {
          trigger: '[data-range-pin]', start: 'center center', end: () => '+=' + dist(), pin: '.range', scrub: 1, invalidateOnRefresh: true,
          onUpdate: (self) => {
            $('[data-range-bar]').style.width = (self.progress * 100).toFixed(1) + '%';
            const visible = $$('.range-track .p-card:not(.is-hidden)').length;
            $('[data-range-count]').textContent = String(Math.min(visible, 1 + Math.round(self.progress * (visible - 1)))).padStart(2, '0') + ' / ' + String(visible).padStart(2, '0');
          }
        }
      });
    }

    // Pouch anatomy: flip front → back with callouts
    const co = $$('[data-co]');
    const an = g.timeline({ scrollTrigger: { trigger: desktop ? '.anatomy' : '[data-anatomy]', start: desktop ? 'bottom bottom' : 'top 75%', end: desktop ? '+=160%' : 'bottom 30%', scrub: 1, pin: desktop ? '.anatomy' : false } });
    an.from(co.slice(0, 3), { x: -60, opacity: 0, stagger: 0.25, duration: 0.6 })
      .to('[data-flip]', { rotateY: 180, duration: 1.4, ease: 'power2.inOut' }, '+=0.2')
      .from(co.slice(3), { x: 60, opacity: 0, stagger: 0.25, duration: 0.6 }, '-=0.4')
      .to('[data-flip]', { rotateY: 360, duration: 1.4, ease: 'power2.inOut' }, '+=0.3');
  });

  // Ticker – direction follows scroll
  const tickTween = g.to('[data-ticker]', { xPercent: -50, ease: 'none', duration: 28, repeat: -1 });
  ST.create({ trigger: '.ticker', start: 'top bottom', end: 'bottom top', onUpdate: (self) => g.to(tickTween, { timeScale: self.direction * Math.min(4, 1 + Math.abs(self.getVelocity()) / 600), duration: 0.3, overwrite: true }) });

  // Range cards entrance + headlines
  g.set('.range-track > *', { transition: 'none' });
  g.from('.range-track > *', { y: 80, opacity: 0, rotate: 3, stagger: 0.07, duration: 1, ease: 'power3.out', clearProps: 'transform,transition', scrollTrigger: { trigger: '.range', start: 'top 70%' } });
  $$('.headline').forEach((h) => {
    g.from(h.querySelector('.hl-main'), { yPercent: 40, opacity: 0, duration: 1, ease: 'power4.out', scrollTrigger: { trigger: h, start: 'top 85%' } });
    g.from(h.querySelector('.hl-script'), { scale: 0.4, opacity: 0, rotate: -20, duration: 0.9, delay: 0.25, ease: 'back.out(2.2)', scrollTrigger: { trigger: h, start: 'top 85%' } });
  });

  // Story: words fill in as you read
  const words = M.split($('[data-story-text]'), 'words');
  g.to(words, { opacity: 1, stagger: 0.1, ease: 'none', scrollTrigger: { trigger: '[data-story-text]', start: 'top 80%', end: 'bottom 55%', scrub: true } });
  g.from('.story-note, .story-link', { y: 20, opacity: 0, stagger: 0.1, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: '.story-note', start: 'top 88%' } });
  // Story visual: arch unmasks, hill layers drift at different speeds, pouch rises into place
  g.from('[data-sv-arch]', { clipPath: 'inset(18% 10% 0% 10% round 260px 260px 28px 28px)', duration: 1.5, ease: 'expo.out', scrollTrigger: { trigger: '[data-story-visual]', start: 'top 82%' } });
  $$('.sv-layer').forEach((l) => g.fromTo(l, { y: Number(l.dataset.depth) * 70 }, { y: Number(l.dataset.depth) * -40, ease: 'none', scrollTrigger: { trigger: '[data-story-visual]', start: 'top bottom', end: 'bottom top', scrub: true } }));
  g.fromTo('[data-sv-pouch]', { y: 90, rotate: -4 }, { y: -10, rotate: 2, ease: 'none', scrollTrigger: { trigger: '[data-story-visual]', start: 'top bottom', end: 'bottom 30%', scrub: true } });
  g.from('[data-sv-spices] > span > svg', { scale: 0, opacity: 0, stagger: 0.08, duration: 0.8, ease: 'back.out(2.2)', scrollTrigger: { trigger: '[data-story-visual]', start: 'top 45%' } });
  g.from('[data-chip]', { y: 24, opacity: 0, duration: 0.9, stagger: 0.15, ease: 'power3.out', scrollTrigger: { trigger: '[data-story-visual]', start: 'top 60%' } });
  g.from('.sv-place', { y: -12, opacity: 0, duration: 0.8, ease: 'power3.out', scrollTrigger: { trigger: '[data-story-visual]', start: 'top 70%' } });
  g.from('.stat', { y: 30, opacity: 0, duration: 0.9, stagger: 0.08, ease: 'power3.out', scrollTrigger: { trigger: '.stats', start: 'top 90%' } });
  counters.forEach((c) => {
    const o = { v: 0 }, end = Number(c.dataset.count);
    if (end === 0) { g.from(c.parentElement, { scale: 2, opacity: 0, duration: 1, ease: 'back.out(2)', scrollTrigger: { trigger: c, start: 'top 85%' } }); c.textContent = '0'; return; }
    g.to(o, { v: end, duration: 1.8, ease: 'power3.out', scrollTrigger: { trigger: c, start: 'top 85%' }, onUpdate: () => (c.textContent = Math.round(o.v)) });
  });

  // Journey: header reveal (the stage itself is driven by journey.js)
  g.from('.jr-head > *', { y: 30, opacity: 0, stagger: 0.1, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: '.jr-head', start: 'top 85%' } });

  // Offer: pouches parallax at different speeds
  $$('[data-op]').forEach((p, i) => g.fromTo(p, { y: 120 + i * 60, rotate: [-16, 0, 14][i] }, { y: -60 - i * 30, rotate: [-6, 4, 6][i], ease: 'none', scrollTrigger: { trigger: '.offer', start: 'top bottom', end: 'bottom top', scrub: true } }));
  g.from('.splat', { scale: 0, rotate: -90, duration: 1.2, ease: 'back.out(1.6)', scrollTrigger: { trigger: '.offer', start: 'top 70%' } });

  // Why: cards & ticks
  g.from('[data-why] > *', { y: 70, opacity: 0, stagger: 0.12, duration: 1, ease: 'power3.out', scrollTrigger: { trigger: '[data-why]', start: 'top 80%' } });
  g.from('.why-us li', { x: -20, opacity: 0, stagger: 0.07, duration: 0.6, scrollTrigger: { trigger: '.why-us', start: 'top 70%' } });
  g.from('[data-why-pile] circle', { scale: 0, transformOrigin: 'center', stagger: { each: 0.004, from: 'random' }, duration: 0.5, ease: 'back.out(3)', scrollTrigger: { trigger: '[data-why-photo]', start: 'top 75%' } });

  // Export form
  g.from('[data-enquiry]', { y: 80, opacity: 0, duration: 1.1, ease: 'power3.out', scrollTrigger: { trigger: '[data-enquiry]', start: 'top 85%' } });

  // Footer giant word
  const fWord = $('.footer-giant span');
  if (fWord) {
    const fc = M.split(fWord);
    g.from(fc, { yPercent: 100, stagger: 0.05, duration: 1, ease: 'expo.out', scrollTrigger: { trigger: '.footer-giant', start: 'top 95%' } });
  }

  document.fonts?.ready.then(() => ST.refresh());
})();
