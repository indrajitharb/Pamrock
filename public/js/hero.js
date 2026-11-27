/* Hero: pinned, scroll-driven 3D product carousel (minimal).
   Scrolling, the dots, arrow keys or clicking a side pouch rotates the carousel;
   the background colour, a few spices and the product name/price follow the front pouch. */
(function () {
  const M = window.Malhar;

  // Per-product colours: bg = page, fg = name + button, ink = small text, glow = soft halo behind the pouch.
  const FEATURED = [
    { slug: 'wayanad-black-pepper', bg: '#193F34', fg: '#ABFC79', ink: '#F7F3E2', glow: '#2A5A48', spice: 'pepper' },
    { slug: 'green-cardamom-8mm', bg: '#C8F5A6', fg: '#193F34', ink: '#193F34', glow: '#E4FFD0', spice: 'cardamom' },
    { slug: 'tellicherry-extra-bold', bg: '#141816', fg: '#E9C46A', ink: '#F3EBD6', glow: '#2A302B', spice: 'bold' },
    { slug: 'white-pepper', bg: '#F2652A', fg: '#FFF4E4', ink: '#FFF8EE', glow: '#FF8D5C', spice: 'white' },
    { slug: 'wayanad-robusta-coffee', bg: '#EADBC4', fg: '#3B2418', ink: '#3B2418', glow: '#F7EEE0', spice: 'coffee' }
  ];

  M.coffeeBean = (size = 50) => `<svg viewBox="0 0 50 36" width="${size}" height="${size * 0.72}" aria-hidden="true"><defs><radialGradient id="cb${size}" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#8a5a3c"/><stop offset=".55" stop-color="#4a2c1c"/><stop offset="1" stop-color="#24140c"/></radialGradient></defs><ellipse cx="25" cy="18" rx="23" ry="16" fill="url(#cb${size})"/><path d="M6 20C16 10 30 26 44 14" stroke="#1a0d07" stroke-width="3" fill="none" stroke-linecap="round"/><ellipse cx="17" cy="9" rx="8" ry="3" fill="#fff" opacity=".16"/></svg>`;

  // Just three small accents per product: [svg, left %, top %, parallax depth]
  const SPICE_SETS = {
    pepper: () => [[M.peppercorn(40), 16, 24, 1.2], [M.peppercorn(26), 82, 20, 0.7], [M.peppercorn(32), 78, 66, 1]],
    cardamom: () => [[M.cardamomPod(78), 14, 26, 1.2], [M.cardamomPod(54), 80, 20, 0.7], [M.cardamomPod(64), 78, 66, 1]],
    bold: () => [[M.peppercorn(46), 16, 24, 1.2], [M.peppercorn(28), 82, 20, 0.7], [M.peppercorn(34), 78, 66, 1]],
    white: () => [[M.peppercorn(40, '#d9c79c'), 16, 24, 1.2], [M.peppercorn(26, '#e6d8b4'), 82, 20, 0.7], [M.peppercorn(32, '#cdb88a'), 78, 66, 1]],
    coffee: () => [[M.coffeeBean(48), 16, 24, 1.2], [M.coffeeBean(30), 82, 20, 0.7], [M.coffeeBean(38), 78, 66, 1]]
  };

  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const mix = (a, b, t) => { const A = hex(a), B = hex(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')})`; };
  const smooth = (t) => t * t * (3 - 2 * t);

  M.initHero = function initHero(products) {
    const hero = document.querySelector('[data-hero]');
    if (!hero) return;
    const $ = (s) => hero.querySelector(s);
    const items = FEATURED.map((f) => ({ ...f, p: products.find((x) => x.slug === f.slug) })).filter((f) => f.p);
    const N = items.length;
    if (!N) return;
    const g = window.gsap, ST = window.ScrollTrigger;
    const motion = !M.reduced;

    // ---- build ----
    const orbit = $('[data-hero-orbit]');
    orbit.innerHTML = items.map((it, i) => {
      const v = it.p.variants.find((x) => x.inStock) || it.p.variants[0];
      return `<button class="orbit-item" data-k="${i}" aria-label="Show ${M.esc(it.p.name)}" tabindex="-1"><span class="oi-intro"><span class="oi-float" style="animation-delay:${-i * 0.7}s"><span class="oi-tilt">${M.pouch(it.p, { weight: v.label })}</span></span></span></button>`;
    }).join('');
    const els = [...orbit.children];
    $('[data-hero-spices]').innerHTML = items.map((it, i) => `<div class="spice-set" data-set="${i}">${SPICE_SETS[it.spice]().map(([svg, x, y, d]) => `<div class="hs" data-depth="${d}" style="left:${x}%;top:${y}%">${svg}</div>`).join('')}</div>`).join('');
    const sets = [...hero.querySelectorAll('.spice-set')];
    $('[data-hero-dots]').innerHTML = items.map((it, i) => `<button data-go="${i}" aria-label="${M.esc(it.p.name)}"></button>`).join('');

    let target = 0, current = 0, active = -1, px = 0, py = 0;
    let st = null;

    function setInfo(k, animate) {
      const p = items[k].p;
      const v = p.variants.find((x) => x.inStock) || p.variants[0];
      const fill = () => {
        $('[data-h-name]').textContent = p.name;
        $('[data-h-price]').textContent = M.fmt(p.fromPrice);
        $('[data-h-link]').href = '/product/' + p.slug;
        $('[data-h-add]').dataset.variant = v.label;
        hero.querySelectorAll('[data-go]').forEach((b) => { const on = Number(b.dataset.go) === k; b.classList.toggle('on', on); b.setAttribute('aria-current', on ? 'true' : 'false'); });
      };
      const parts = hero.querySelectorAll('[data-hero-swap] > *');
      if (!animate || !g || !motion) return fill();
      g.killTweensOf(parts);
      g.to(parts, {
        y: -12, opacity: 0, duration: 0.16, stagger: 0.03, ease: 'power2.in', onComplete: () => {
          fill();
          g.fromTo(parts, { y: 16, opacity: 0 }, { y: 0, opacity: 1, duration: 0.5, stagger: 0.05, ease: 'power3.out' });
        }
      });
    }

    function render(p) {
      const W = hero.clientWidth, H = hero.clientHeight;
      const mobile = W <= 720;
      const i0 = Math.max(0, Math.min(N - 1, Math.floor(p)));
      const i1 = Math.min(N - 1, i0 + 1);
      const t = smooth(Math.max(0, Math.min(1, p - i0)));
      const A = items[i0], B = items[i1];
      const bg = mix(A.bg, B.bg, t), fg = mix(A.fg, B.fg, t);
      const s = hero.style;
      s.setProperty('--h-bg', bg); s.setProperty('--h-fg', fg); s.setProperty('--h-ink', mix(A.ink, B.ink, t)); s.setProperty('--h-glow', mix(A.glow, B.glow, t));
      document.documentElement.style.setProperty('--hero-fg', fg);
      document.documentElement.style.setProperty('--hero-bg', bg);

      const R = W * (mobile ? 0.42 : 0.28);
      els.forEach((el, k) => {
        let d = k - p;
        d = ((((d + N / 2) % N) + N) % N) - N / 2;
        const th = (d * 2 * Math.PI) / N;
        const sx = Math.sin(th), cz = Math.cos(th);
        const depth = (cz + 1) / 2;
        const sc = 0.42 + 0.58 * Math.pow(depth, 1.5);
        const x = sx * R;
        const y = -(1 - cz) * H * (mobile ? 0.03 : 0.05);
        el.style.transform = `translate3d(calc(-50% + ${x.toFixed(1)}px), calc(-50% + ${y.toFixed(1)}px), 0) scale(${sc.toFixed(3)}) rotateY(${(-sx * 40).toFixed(1)}deg) rotateZ(${(sx * 6).toFixed(1)}deg)`;
        el.style.zIndex = Math.round(depth * 100);
        el.style.opacity = (depth > 0.55 ? 1 : 0.2 + (depth / 0.55) * 0.8).toFixed(3);
        el.style.filter = depth > 0.97 ? 'none' : `blur(${(Math.max(0, 0.7 - depth) * 4).toFixed(2)}px) brightness(${(0.75 + 0.25 * depth).toFixed(2)})`;
        el.classList.toggle('front', Math.abs(d) < 0.5);
        el.tabIndex = Math.abs(d) > 0.5 && Math.abs(d) < 1.5 ? 0 : -1;
      });

      sets.forEach((set, k) => {
        const d = p - k;
        const vis = Math.max(0, 1 - Math.abs(d) * 1.8);
        set.style.opacity = vis.toFixed(3);
        set.style.visibility = vis < 0.01 ? 'hidden' : 'visible';
        [...set.children].forEach((sp, j) => {
          const dep = Number(sp.dataset.depth);
          sp.style.transform = `translate(${(px * -26 * dep).toFixed(1)}px, ${(d * -140 * dep + py * -20 * dep).toFixed(1)}px) rotate(${(d * 80 * (j % 2 ? 1 : -1)).toFixed(1)}deg)`;
        });
      });

      const k = Math.round(p);
      if (k !== active) { const first = active === -1; active = k; setInfo(k, !first); }
    }

    const tick = () => { if (Math.abs(target - current) > 0.0005) { current += (target - current) * (motion ? 0.12 : 1); render(current); } };
    if (g) g.ticker.add(tick); else (function loop() { tick(); requestAnimationFrame(loop); })();
    render(0);

    function go(k) {
      k = Math.max(0, Math.min(N - 1, k));
      if (st) {
        const y = Math.min(st.end - 2, st.start + (st.end - st.start) * (N > 1 ? k / (N - 1) : 0) + 1);
        if (M.lenis) M.lenis.scrollTo(y, { duration: 1.1 }); else window.scrollTo({ top: y, behavior: motion ? 'smooth' : 'auto' });
      } else target = k;
    }

    if (g && ST) {
      const mm = g.matchMedia();
      mm.add({ big: '(min-width: 721px)', small: '(max-width: 720px)' }, (ctx) => {
        st = ST.create({
          trigger: hero, start: 'top top', end: () => '+=' + Math.round(innerHeight * (N - 1) * (ctx.conditions.small ? 0.7 : 0.85)),
          pin: true, anticipatePin: 1, invalidateOnRefresh: true,
          snap: N > 1 ? { snapTo: 1 / (N - 1), duration: { min: 0.25, max: 0.8 }, delay: 0.08, ease: 'power2.inOut' } : undefined,
          onUpdate: (self) => { target = self.progress * (N - 1); },
          onLeave: () => document.body.classList.remove('on-dark'),
          onEnterBack: () => document.body.classList.add('on-dark')
        });
        return () => { st = null; };
      });
    }

    hero.addEventListener('click', (e) => {
      const dot = e.target.closest('[data-go]');
      if (dot) return go(Number(dot.dataset.go));
      const item = e.target.closest('.orbit-item');
      if (item) {
        if (item.classList.contains('front')) location.href = '/product/' + items[Number(item.dataset.k)].slug;
        else go(Number(item.dataset.k));
        return;
      }
      const add = e.target.closest('[data-h-add]');
      if (add) M.addToCart(items[active].p, add.dataset.variant, 1, hero.querySelector('.orbit-item.front .oi-tilt'));
    });
    document.addEventListener('keydown', (e) => {
      if (!['ArrowRight', 'ArrowLeft'].includes(e.key) || e.target.closest('input, select, textarea')) return;
      const r = hero.getBoundingClientRect();
      if (r.bottom < innerHeight * 0.5 || r.top > innerHeight * 0.5) return;
      e.preventDefault();
      go(active + (e.key === 'ArrowRight' ? 1 : -1));
    });
    if (motion && matchMedia('(pointer:fine)').matches) {
      hero.addEventListener('pointermove', (e) => {
        px = e.clientX / innerWidth - 0.5; py = e.clientY / innerHeight - 0.5;
        const front = hero.querySelector('.orbit-item.front .oi-tilt');
        if (front) front.style.transform = `perspective(900px) rotateY(${(px * 18).toFixed(1)}deg) rotateX(${(-py * 12).toFixed(1)}deg)`;
        hero.querySelectorAll('.orbit-item:not(.front) .oi-tilt').forEach((t) => (t.style.transform = ''));
        render(current);
      });
      hero.addEventListener('pointerleave', () => { px = py = 0; hero.querySelectorAll('.oi-tilt').forEach((t) => (t.style.transform = '')); render(current); });
    }
    document.addEventListener('currency:change', () => setInfo(active, false));

    if (g && motion) {
      g.timeline({ defaults: { ease: 'expo.out' } })
        .from('.oi-intro', { y: () => innerHeight * 0.6, rotate: (i) => (i % 2 ? 20 : -20), opacity: 0, duration: 1.4, stagger: { each: 0.1, from: 'center' } }, 0.1)
        .from('.spice-set[data-set="0"] .hs > svg', { scale: 0, opacity: 0, duration: 0.9, stagger: 0.08, ease: 'back.out(2)' }, 0.6)
        .from('.hero-info, .hero-dots', { y: 20, opacity: 0, duration: 0.9, stagger: 0.1 }, 0.7);
    }
  };
})();
