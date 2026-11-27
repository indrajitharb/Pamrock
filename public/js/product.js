/* Product detail page */
(async function () {
  const M = window.Malhar;
  const $ = (s, r = document) => r.querySelector(s);
  const slug = location.pathname.split('/').filter(Boolean)[1] || new URLSearchParams(location.search).get('slug');
  const box = $('[data-pdp]');
  let p;
  try { p = await M.api('/api/products/' + encodeURIComponent(slug)); }
  catch {
    box.innerHTML = `<div class="empty-state" style="grid-column:1/-1"><span class="script" style="font-size:44px">oh no!</span><h2>We couldn’t find that spice</h2><p class="muted">It may have sold out for the season.</p><a class="btn btn-green" href="/shop">Back to the shop</a></div>`;
    $('.related').remove(); M.initMotion(); return;
  }
  document.title = `${p.name} — Pamrock Coffee & Spices`;
  $('[data-crumbs]').insertAdjacentHTML('beforeend', ` / <span>${M.esc(p.name)}</span>`);

  let variant = p.variants.find((v) => v.inStock) || p.variants[0];
  let qty = 1;
  let view = 'front';
  const catLabel = { pepper: 'Pepper', cardamom: 'Cardamom', coffee: 'Coffee' }[p.category] || p.category;

  box.style.setProperty('--pc', p.theme.pouch);
  box.innerHTML = `
    <div class="pdp-visual" data-visual>
      <div class="pdp-spices" aria-hidden="true">
        <div style="left:12%;top:16%">${M.peppercorn(46)}</div><div style="right:14%;top:24%">${p.category === 'cardamom' ? M.cardamomPod(90) : M.peppercorn(34)}</div>
        <div style="left:8%;bottom:20%;transform:rotate(-30deg)">${M.pepperLeaf(110, '#2F7D4F')}</div><div style="right:10%;bottom:16%">${p.category === 'cardamom' ? M.cardamomPod(70) : M.peppercorn(56)}</div>
      </div>
      <div class="pdp-pouch" data-pouch></div>
      <div class="pdp-views"><button class="on" data-view="front">Front</button><button data-view="back">Back</button></div>
    </div>
    <div class="pdp-info">
      <span class="eyebrow">${M.esc(catLabel)} · ${M.esc(p.origin || 'Wayanad')}</span>
      <h1>${M.esc(p.name)}</h1>
      <span class="sub">${M.esc(p.variant)}</span>
      <p class="lede" style="margin:0">${M.esc(p.short)}</p>
      <div class="pdp-price" data-price></div>
      ${p.heat ? `<div style="display:flex;align-items:center;gap:12px"><span class="small muted" style="font-weight:700;letter-spacing:.1em;text-transform:uppercase">Heat</span><div class="heat">${[1, 2, 3, 4, 5].map((i) => `<i class="${i <= p.heat ? 'on' : ''}"></i>`).join('')}</div></div>` : ''}
      <div class="opt-label">Pack size</div>
      <div class="sizes" data-sizes>${p.variants.map((v) => `<button type="button" data-v="${M.esc(v.label)}" ${v.inStock ? '' : 'disabled'}>${M.esc(v.label)}<small data-vp="${M.esc(v.label)}">${M.fmt(v.price)}</small></button>`).join('')}</div>
      <p class="small" data-stock style="margin:10px 0 0"></p>
      <div class="buy-row">
        <div class="stepper"><button data-q="-1" aria-label="Decrease quantity">−</button><span data-qty>1</span><button data-q="1" aria-label="Increase quantity">+</button></div>
        <button class="btn btn-green btn-lg" data-add>Add to basket</button>
        <button class="btn btn-orange btn-lg" data-buy>Buy now</button>
      </div>
      <div class="trust"><span>🌿 Single origin</span><span>🔒 Secure checkout</span><span>📦 Ships in 1–2 days</span><span>🌍 Worldwide delivery</span></div>
      <div class="facts">
        <div class="fact"><span>Tasting notes</span><strong>${p.notes.map(M.esc).join(' · ')}</strong></div>
        <div class="fact"><span>Origin</span><strong>${M.esc(p.origin)}</strong></div>
        <div class="fact"><span>Best for</span><strong>${M.esc(p.uses)}</strong></div>
        <div class="fact"><span>Packaging</span><strong>Nitrogen-flushed zip-lock stand-up pouch</strong></div>
      </div>
      <div class="tabs">
        <div class="tab-btns" role="tablist"><button class="on" data-tab="0">About</button><button data-tab="1">Storage</button><button data-tab="2">Shipping</button></div>
        <div class="tab-panel" data-panel>${M.esc(p.description)}</div>
      </div>
    </div>`;

  const panels = [
    M.esc(p.description),
    'Keep the pouch zipped and away from heat, steam and sunlight. Whole spices stay at their best for 12+ months; ground spices for 6 months. Grind just before cooking for the most aroma.',
    'Packed within 1–2 working days. India: ₹79, free over ₹999, delivered in 2–6 days. International express from ₹1,100 (Gulf), ₹1,300 (Asia) or ₹1,900 (UK, EU, US, Canada, Australia), delivered in 5–12 working days. Cash on delivery available in India.'
  ];

  function render() {
    $('[data-pouch]').innerHTML = view === 'front' ? M.pouch(p, { weight: variant.label }) : M.pouchBack(p);
    const save = variant.mrp ? Math.round((1 - variant.price / variant.mrp) * 100) : 0;
    $('[data-price]').innerHTML = `<strong>${M.fmt(variant.price * qty)}</strong>${variant.mrp ? `<s>${M.fmt(variant.mrp * qty)}</s><span class="save">Save ${save}%</span>` : ''}${M.currency !== 'INR' ? '<span class="small muted">charged in INR</span>' : ''}`;
    document.querySelectorAll('[data-v]').forEach((b) => b.classList.toggle('on', b.dataset.v === variant.label));
    document.querySelectorAll('[data-vp]').forEach((s) => { const v = p.variants.find((x) => x.label === s.dataset.vp); s.textContent = M.fmt(v.price); });
    $('[data-qty]').textContent = qty;
    $('[data-stock]').innerHTML = !variant.inStock ? '<span style="color:#c2361b;font-weight:700">Sold out — back next harvest</span>' : variant.lowStock ? '<span style="color:var(--orange);font-weight:700">● Only a few left in this size</span>' : '<span style="color:var(--green-mid);font-weight:700">● In stock, ready to ship</span>';
    $('[data-add]').disabled = $('[data-buy]').disabled = !variant.inStock;
  }
  render();

  box.addEventListener('click', (e) => {
    const v = e.target.closest('[data-v]');
    if (v) { variant = p.variants.find((x) => x.label === v.dataset.v); render(); if (window.gsap && !M.reduced) window.gsap.fromTo('[data-pouch]', { scale: 0.92, rotate: -4 }, { scale: 1, rotate: 0, duration: 0.6, ease: 'back.out(2)' }); }
    const q = e.target.closest('[data-q]');
    if (q) { qty = Math.max(1, Math.min(50, qty + Number(q.dataset.q))); render(); }
    const vw = e.target.closest('[data-view]');
    if (vw) {
      view = vw.dataset.view;
      document.querySelectorAll('[data-view]').forEach((b) => b.classList.toggle('on', b === vw));
      if (window.gsap && !M.reduced) window.gsap.timeline().to('[data-pouch]', { rotateY: 90, duration: 0.25, ease: 'power2.in', onComplete: render }).to('[data-pouch]', { rotateY: 0, duration: 0.35, ease: 'power2.out' });
      else render();
    }
    const t = e.target.closest('[data-tab]');
    if (t) { document.querySelectorAll('[data-tab]').forEach((b) => b.classList.toggle('on', b === t)); $('[data-panel]').textContent = ''; $('[data-panel]').innerHTML = panels[t.dataset.tab]; }
    if (e.target.closest('[data-add]')) M.addToCart(p, variant.label, qty, $('[data-pouch]'));
    if (e.target.closest('[data-buy]')) { M.cart.add(p.slug, variant.label, qty); location.href = '/checkout'; }
  });
  document.addEventListener('currency:change', render);

  // 3D tilt
  const vis = $('[data-visual]'), pouchEl = $('[data-pouch]');
  if (!M.reduced && matchMedia('(pointer:fine)').matches) {
    vis.addEventListener('pointermove', (e) => {
      const r = vis.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
      pouchEl.style.transform = `perspective(900px) rotateY(${x * 22}deg) rotateX(${-y * 14}deg) translateZ(20px)`;
    });
    vis.addEventListener('pointerleave', () => (pouchEl.style.transform = ''));
  }

  // related
  const all = await M.products();
  const related = all.filter((x) => x.slug !== p.slug).sort((a, b) => (b.category === p.category) - (a.category === p.category)).slice(0, 4);
  $('[data-related]').innerHTML = related.map((x) => M.card(x)).join('');

  M.initMotion();
  const g = window.gsap;
  if (g && !M.reduced) {
    g.from('[data-pouch]', { y: 120, rotate: -14, opacity: 0, duration: 1.3, ease: 'expo.out' });
    g.from('.pdp-spices > *', { scale: 0, opacity: 0, stagger: 0.08, duration: 0.9, delay: 0.3, ease: 'back.out(2)' });
    g.from('.pdp-info > *', { y: 30, opacity: 0, stagger: 0.05, duration: 0.8, ease: 'power3.out' });
    g.utils.toArray('.pdp-spices > *').forEach((s, i) => g.to(s, { y: i % 2 ? 12 : -12, duration: 2.5 + i * 0.4, yoyo: true, repeat: -1, ease: 'sine.inOut' }));
    g.from('[data-related] > *', { y: 60, opacity: 0, stagger: 0.1, duration: 0.9, ease: 'power3.out', scrollTrigger: { trigger: '[data-related]', start: 'top 85%' } });
  }
})();
