/* Shared storefront runtime: API, currency, cart, header/footer, cart drawer, smooth scroll. */
(function () {
  const M = (window.Malhar = window.Malhar || {});

  // ------------------------------------------------- business details ----
  // EDIT THESE before going live. They appear on the Contact, Terms, Privacy, Refund and
  // Shipping pages and in the footer. Leave gstin / fssai empty to hide them.
  M.BUSINESS = {
    name: 'Pamrock Coffee & Spices',
    legalName: 'Pamrock Coffee & Spices',            // registered business name (as on GST / PAN)
    address: ['[Building / house name, street]', '[Village / town], Wayanad, Kerala [PIN]', 'India'],
    phone: '+91 00000 00000',
    whatsapp: '',                                    // e.g. '+91 98xxx xxxxx' — leave empty to hide
    email: 'hello@pamrock.in',
    hours: 'Monday – Saturday, 9:30 am – 6:00 pm IST',
    gstin: '',                                       // e.g. '32ABCDE1234F1Z5'
    fssai: '',                                       // 14-digit FSSAI licence / registration number
    grievanceOfficer: '[Name of grievance officer]',
    grievanceEmail: 'hello@pamrock.in',
    jurisdiction: 'Wayanad, Kerala'
  };
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  M.esc = esc;
  const LS = {
    get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* private mode */ } }
  };
  M.LS = LS;

  // ---------------------------------------------------------------- api --
  M.api = async function api(path, { method = 'GET', body } = {}) {
    const res = await fetch(path, {
      method, headers: body ? { 'Content-Type': 'application/json' } : {}, body: body ? JSON.stringify(body) : undefined, credentials: 'same-origin'
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) { const e = new Error(data.error || 'Request failed'); e.status = res.status; e.data = data; throw e; }
    return data;
  };
  let configP, productsP;
  M.config = () => (configP ||= M.api('/api/config'));
  M.products = () => (productsP ||= M.api('/api/products'));
  M.product = async (slug) => (await M.products()).find((p) => p.slug === slug);

  // ----------------------------------------------------------- currency --
  M.currency = LS.get('malhar.currency', 'INR');
  const FALLBACK = { INR: { symbol: '₹', rate: 1 } };
  let rates = FALLBACK;
  M.config().then((c) => { rates = c.currencies; if (!rates[M.currency]) M.currency = 'INR'; document.dispatchEvent(new Event('currency:change')); }).catch(() => {});
  M.fmt = function fmt(inr, { exact = false } = {}) {
    const cur = rates[M.currency] ? M.currency : 'INR';
    const { symbol, rate } = rates[cur];
    const v = inr * rate;
    if (cur === 'INR') return symbol + Math.round(v).toLocaleString('en-IN');
    return (exact ? '≈ ' : '') + symbol + v.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };
  M.inr = (n) => '₹' + Math.round(n).toLocaleString('en-IN');
  M.setCurrency = (c) => { M.currency = c; LS.set('malhar.currency', c); document.dispatchEvent(new Event('currency:change')); };

  // --------------------------------------------------------------- cart --
  const cart = {
    items: LS.get('malhar.cart', []),
    save() { LS.set('malhar.cart', this.items); document.dispatchEvent(new CustomEvent('cart:change')); },
    count() { return this.items.reduce((s, i) => s + i.qty, 0); },
    add(slug, variant, qty = 1) {
      const it = this.items.find((i) => i.slug === slug && i.variant === variant);
      if (it) it.qty = Math.min(50, it.qty + qty); else this.items.push({ slug, variant, qty });
      this.save();
    },
    setQty(slug, variant, qty) {
      const it = this.items.find((i) => i.slug === slug && i.variant === variant);
      if (!it) return;
      if (qty <= 0) this.items = this.items.filter((i) => i !== it); else it.qty = Math.min(50, qty);
      this.save();
    },
    clear() { this.items = []; this.save(); },
    async detailed() {
      const products = await M.products();
      return this.items.map((i) => {
        const p = products.find((x) => x.slug === i.slug);
        const v = p?.variants.find((x) => x.label === i.variant);
        return p && v ? { ...i, product: p, price: v.price, mrp: v.mrp, lineTotal: v.price * i.qty, inStock: v.inStock } : null;
      }).filter(Boolean);
    }
  };
  window.addEventListener('storage', (e) => { if (e.key === 'malhar.cart') { cart.items = LS.get('malhar.cart', []); document.dispatchEvent(new CustomEvent('cart:change')); } });
  M.cart = cart;

  // -------------------------------------------------------------- toast --
  M.toast = function toast(msg, kind = 'ok') {
    let wrap = document.querySelector('.toasts');
    if (!wrap) { wrap = document.createElement('div'); wrap.className = 'toasts'; wrap.setAttribute('aria-live', 'polite'); document.body.appendChild(wrap); }
    const t = document.createElement('div');
    t.className = `toast toast-${kind}`; t.textContent = msg;
    wrap.appendChild(t);
    requestAnimationFrame(() => t.classList.add('in'));
    setTimeout(() => { t.classList.remove('in'); setTimeout(() => t.remove(), 400); }, 2800);
  };

  // ------------------------------------------------------------- chrome --
  const BADGE = (h = 34) => {
    const svg = M.mark('__FG__', '__BG__', { x: 14.5, y: 7, height: 34 })
      .replace(/fill="__FG__"/g, 'style="fill:var(--logo-bg)"').replace(/fill="__BG__"/g, 'fill="currentColor"');
    return `<svg class="logo-badge" viewBox="0 0 48 48" width="${h}" height="${h}" aria-hidden="true"><rect width="48" height="48" rx="13" fill="currentColor"/>${svg}</svg>`;
  };
  M.logoBadge = BADGE;
  const LOGO = () => `<a href="/" class="logo" aria-label="Pamrock Coffee & Spices — home">${BADGE(34)}<svg class="logo-word" viewBox="0 0 463 111" aria-hidden="true">${M.wordmark('currentColor', { width: 463 })}</svg></a>`;

  function header() {
    const el = document.querySelector('[data-site-header]');
    if (!el) return;
    const path = location.pathname;
    const link = (href, label) => `<a href="${href}" class="${path === href ? 'active' : ''}">${label}</a>`;
    el.className = 'site-header';
    el.innerHTML = `<div class="header-inner">
      ${LOGO()}
      <nav class="main-nav" aria-label="Main">${link('/shop', 'Shop')}${link('/#story', 'Story')}${link('/track', 'Track order')}${link('/contact', 'Contact')}</nav>
      <div class="header-actions">
        <button class="cart-btn" data-open-cart aria-label="Open cart">Cart <span class="cart-count" data-cart-count>0</span></button>
        <button class="menu-btn" data-menu aria-label="Menu" aria-expanded="false"><span></span><span></span></button>
      </div>
    </div>
    <div class="mobile-nav" data-mobile-nav>${link('/shop', 'Shop')}${link('/#story', 'Our story')}${link('/#journey', 'Farm to world')}${link('/track', 'Track your order')}${link('/contact', 'Contact')}</div>`;
    const mb = el.querySelector('[data-menu]');
    mb.addEventListener('click', () => { const open = el.classList.toggle('nav-open'); mb.setAttribute('aria-expanded', open); });
    el.querySelectorAll('[data-mobile-nav] a').forEach((a) => a.addEventListener('click', () => el.classList.remove('nav-open')));
    const onScroll = () => el.classList.toggle('scrolled', scrollY > 20);
    addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  function footer() {
    const el = document.querySelector('[data-site-footer]');
    if (!el) return;
    el.className = 'site-footer';
    const year = new Date().getFullYear();
    el.innerHTML = `<div class="ft-wrap">
      <div class="ft-top">
        <div class="ft-brand">
          <a href="/" class="ft-logo" aria-label="Pamrock Coffee & Spices — home">${BADGE(46)}<svg class="ft-word" viewBox="0 0 463 111" aria-hidden="true">${M.wordmark('currentColor', { width: 463 })}</svg></a>
          <p>Single-origin pepper, cardamom and coffee from the hills of Wayanad, Kerala — packed fresh in stand-up pouches and delivered to kitchens across India.</p>
          <form class="ft-news" data-subscribe>
            <label for="news-email" class="sr-only">Email address</label>
            <input id="news-email" type="email" required placeholder="Your email for harvest news" autocomplete="email">
            <button class="btn btn-lime btn-sm">Subscribe</button>
          </form>
          <span class="ft-note">New lots, recipes and first dibs on limited grades. No spam.</span>
        </div>
        <nav class="ft-cols" aria-label="Footer">
          <div><h4>Shop</h4><a href="/shop?c=pepper">Pepper</a><a href="/shop?c=cardamom">Cardamom</a><a href="/shop?c=coffee">Coffee</a><a href="/shop">All products</a></div>
          <div><h4>Help</h4><a href="/track">Track an order</a><a href="/shipping-policy">Shipping policy</a><a href="/refund-policy">Returns &amp; refunds</a><a href="/#faq">FAQs</a><a href="/contact">Contact us</a></div>
          <div><h4>Pamrock</h4><a href="/#story">Our story</a><a href="/#journey">Farm to world</a><p><span data-biz="addressLine"></span></p><a href="tel:${M.BUSINESS.phone.replace(/[^\d+]/g, '')}">${esc(M.BUSINESS.phone)}</a><a href="mailto:${esc(M.BUSINESS.email)}">${esc(M.BUSINESS.email)}</a></div>
        </nav>
      </div>
      <div class="ft-legal">
        <nav aria-label="Policies"><a href="/terms">Terms &amp; Conditions</a><a href="/privacy">Privacy Policy</a><a href="/refund-policy">Refund &amp; Cancellation</a><a href="/shipping-policy">Shipping Policy</a><a href="/contact">Contact</a></nav>
        <span class="ft-reg">${M.BUSINESS.gstin ? `GSTIN ${esc(M.BUSINESS.gstin)}` : ''}${M.BUSINESS.gstin && M.BUSINESS.fssai ? ' · ' : ''}${M.BUSINESS.fssai ? `FSSAI Lic. No. ${esc(M.BUSINESS.fssai)}` : ''}</span>
      </div>
      <div class="ft-bottom">
        <span>© ${year} ${esc(M.BUSINESS.legalName)} · Made for the world with ♥ in Wayanad</span>
        <div class="ft-bottom-right">
          <label class="footer-currency" data-currency-wrap hidden>Prices in <select data-currency aria-label="Currency"></select></label>
          <span>Secure payments by Razorpay</span>
        </div>
      </div>
    </div>`;
  }

  // Currency picker appears only when the store sells in more than one currency
  function currencyPicker() {
    M.config().then((c) => {
      const keys = Object.keys(c.currencies || {});
      const wrap = document.querySelector('[data-currency-wrap]');
      if (!wrap || keys.length < 2) return;
      wrap.querySelector('select').innerHTML = keys.map((k) => `<option ${k === M.currency ? 'selected' : ''}>${k}</option>`).join('');
      wrap.hidden = false;
    }).catch(() => {});
  }
  document.addEventListener('change', (e) => { const sel = e.target.closest('[data-currency]'); if (sel) M.setCurrency(sel.value); });

  // Subscribe forms anywhere on the page
  document.addEventListener('submit', async (e) => {
    const f = e.target.closest('[data-subscribe]');
    if (!f) return;
    e.preventDefault();
    const input = f.querySelector('input[type=email]');
    const btn = f.querySelector('button');
    btn.disabled = true;
    try { await M.api('/api/subscribe', { method: 'POST', body: { email: input.value } }); input.value = ''; M.toast('You’re on the list — welcome to the harvest!'); }
    catch (err) { M.toast(err.message, 'err'); }
    btn.disabled = false;
  });

  // -------------------------------------------------------- cart drawer --
  function drawer() {
    const d = document.createElement('aside');
    d.className = 'cart-drawer';
    d.setAttribute('aria-label', 'Your cart');
    d.setAttribute('aria-hidden', 'true');
    d.innerHTML = `<div class="cart-scrim" data-close-cart></div>
      <div class="cart-panel" role="dialog" aria-modal="true" aria-labelledby="cart-title" tabindex="-1">
        <div class="cart-head"><h3 id="cart-title">Your basket <span data-cart-count></span></h3><button class="icon-btn" data-close-cart aria-label="Close cart">✕</button></div>
        <div class="ship-meter" data-ship-meter></div>
        <div class="cart-items" data-cart-items></div>
        <div class="cart-foot" data-cart-foot></div>
      </div>`;
    document.body.appendChild(d);
    d.addEventListener('click', (e) => {
      if (e.target.closest('[data-close-cart]')) closeCart();
      const b = e.target.closest('[data-qty]');
      if (b) { const it = cart.items.find((i) => i.slug === b.dataset.slug && i.variant === b.dataset.variant); if (it) cart.setQty(it.slug, it.variant, it.qty + Number(b.dataset.qty)); }
      const rm = e.target.closest('[data-remove]');
      if (rm) cart.setQty(rm.dataset.slug, rm.dataset.variant, 0);
    });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeCart(); });
  }
  M.openCart = function openCart() {
    const d = document.querySelector('.cart-drawer');
    d.classList.add('open'); d.setAttribute('aria-hidden', 'false');
    document.documentElement.classList.add('no-scroll'); M.lenis?.stop();
    renderDrawer(); setTimeout(() => d.querySelector('.cart-panel').focus(), 50);
  };
  function closeCart() {
    const d = document.querySelector('.cart-drawer');
    if (!d?.classList.contains('open')) return;
    d.classList.remove('open'); d.setAttribute('aria-hidden', 'true');
    document.documentElement.classList.remove('no-scroll'); M.lenis?.start();
  }
  M.closeCart = closeCart;
  document.addEventListener('click', (e) => { if (e.target.closest('[data-open-cart]')) { e.preventDefault(); M.openCart(); } });

  async function renderDrawer() {
    const d = document.querySelector('.cart-drawer');
    if (!d) return;
    const items = await cart.detailed();
    const sub = items.reduce((s, i) => s + i.lineTotal, 0);
    const box = d.querySelector('[data-cart-items]');
    const foot = d.querySelector('[data-cart-foot]');
    const meter = d.querySelector('[data-ship-meter]');
    if (!items.length) {
      box.innerHTML = `<div class="cart-empty"><div class="cart-empty-art">${M.peppercorn(54)}${M.cardamomPod(70)}${M.peppercorn(40)}</div><p class="script">Your basket is empty</p><p class="muted">Fill it with something from the hills.</p><a class="btn btn-green" href="/shop">Shop the harvest</a></div>`;
      foot.innerHTML = ''; meter.innerHTML = ''; return;
    }
    const left = 999 - sub;
    meter.innerHTML = `<p>${left > 0 ? `Add <strong>${M.fmt(left)}</strong> for free shipping in India` : '🎉 You’ve unlocked <strong>free shipping</strong> in India'}</p><div class="meter"><span style="width:${Math.min(100, (sub / 999) * 100)}%"></span></div>`;
    box.innerHTML = items.map((i) => `<div class="cart-line">
        <a class="cart-thumb" href="/product/${i.slug}" style="--pc:${i.product.theme.pouch}">${M.pouch(i.product, { weight: i.variant, shadow: false })}</a>
        <div class="cart-info"><a href="/product/${i.slug}"><strong>${esc(i.product.name)}</strong></a><span class="muted">${esc(i.variant)} · ${M.fmt(i.price)}</span>
          <div class="stepper"><button data-qty="-1" data-slug="${i.slug}" data-variant="${esc(i.variant)}" aria-label="Decrease">−</button><span>${i.qty}</span><button data-qty="1" data-slug="${i.slug}" data-variant="${esc(i.variant)}" aria-label="Increase">+</button></div>
        </div>
        <div class="cart-right"><strong>${M.fmt(i.lineTotal)}</strong><button class="link-btn" data-remove data-slug="${i.slug}" data-variant="${esc(i.variant)}">Remove</button></div>
      </div>`).join('');
    foot.innerHTML = `<div class="row"><span>Subtotal</span><strong>${M.fmt(sub)}</strong></div>
      <p class="muted small">Shipping &amp; discounts calculated at checkout.${M.currency !== 'INR' ? ' Charged in INR.' : ''}</p>
      <a class="btn btn-orange btn-block" href="/checkout">Checkout · ${M.fmt(sub)}</a>
      <button class="link-btn center" data-close-cart>Continue shopping</button>`;
  }
  function updateCount() {
    document.querySelectorAll('[data-cart-count]').forEach((el) => {
      const n = cart.count();
      el.textContent = el.closest('.cart-btn') ? n : n ? `(${n})` : '';
      if (el.closest('.cart-btn')) { el.classList.toggle('has', n > 0); el.classList.remove('bump'); void el.offsetWidth; el.classList.add('bump'); }
    });
  }
  document.addEventListener('cart:change', () => { updateCount(); renderDrawer(); });
  document.addEventListener('currency:change', () => { renderDrawer(); document.querySelectorAll('[data-currency]').forEach((s) => (s.value = M.currency)); });

  // Add-to-cart with a little pouch flying into the basket
  M.addToCart = function addToCart(product, variant, qty = 1, fromEl) {
    cart.add(product.slug, variant, qty);
    const target = document.querySelector('.cart-btn');
    if (fromEl && target && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const a = fromEl.getBoundingClientRect(), b = target.getBoundingClientRect();
      const fly = document.createElement('div');
      fly.className = 'fly-pouch';
      fly.innerHTML = M.pouch(product, { weight: variant, shadow: false });
      const w = Math.min(120, a.width);
      Object.assign(fly.style, { left: a.left + a.width / 2 - w / 2 + 'px', top: a.top + a.height / 2 - w * 0.7 + 'px', width: w + 'px' });
      document.body.appendChild(fly);
      const dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + a.height / 2);
      fly.animate([
        { transform: 'translate(0,0) scale(1) rotate(0)', opacity: 1 },
        { transform: `translate(${dx * 0.5}px, ${dy * 0.5 - 120}px) scale(.6) rotate(-14deg)`, opacity: 1, offset: 0.5 },
        { transform: `translate(${dx}px, ${dy}px) scale(.12) rotate(10deg)`, opacity: 0.2 }
      ], { duration: 800, easing: 'cubic-bezier(.5,0,.3,1)' }).onfinish = () => fly.remove();
    }
    M.toast(`${product.name} (${variant}) added to your basket`);
  };

  // Product card markup used on home + shop
  M.card = function card(p, { idx = 0 } = {}) {
    const v = p.variants.find((x) => x.inStock) || p.variants[0];
    const anyStock = p.variants.some((x) => x.inStock);
    return `<article class="p-card" style="--pc:${p.theme.pouch};--pi:${p.theme.ink};--pa:${p.theme.accent}" data-slug="${p.slug}">
      ${p.badge ? `<span class="p-badge">${esc(p.badge)}</span>` : ''}
      <a href="/product/${p.slug}" class="p-visual" aria-label="${esc(p.name)}"><div class="p-pouch">${M.pouch(p, { weight: v.label })}</div></a>
      <div class="p-body">
        <h3><a href="/product/${p.slug}">${esc(p.name)}</a></h3>
        <p class="p-variant">${esc(p.variant)}</p>
        <ul class="p-notes">${p.notes.slice(0, 3).map((n) => `<li>${esc(n)}</li>`).join('')}</ul>
        <div class="p-sizes" role="radiogroup" aria-label="Pack size">${p.variants.map((x) => `<button type="button" role="radio" aria-checked="${x === v}" class="${x === v ? 'on' : ''}" data-size="${esc(x.label)}" ${x.inStock ? '' : 'disabled'}>${esc(x.label)}</button>`).join('')}</div>
        <div class="p-buy">
          <div class="p-price"><strong data-price>${M.fmt(v.price)}</strong>${v.mrp ? `<s data-mrp>${M.fmt(v.mrp)}</s>` : ''}</div>
          <button class="btn btn-lime btn-sm" data-add ${anyStock ? '' : 'disabled'}>${anyStock ? 'Add <span aria-hidden="true">+</span>' : 'Sold out'}</button>
        </div>
      </div>
    </article>`;
  };
  // Delegate card interactions
  document.addEventListener('click', async (e) => {
    const cardEl = e.target.closest('.p-card');
    if (!cardEl) return;
    const p = await M.product(cardEl.dataset.slug);
    if (!p) return;
    const size = e.target.closest('[data-size]');
    if (size) {
      cardEl.querySelectorAll('[data-size]').forEach((b) => { b.classList.toggle('on', b === size); b.setAttribute('aria-checked', b === size); });
      const v = p.variants.find((x) => x.label === size.dataset.size);
      cardEl.querySelector('[data-price]').textContent = M.fmt(v.price);
      const mrp = cardEl.querySelector('[data-mrp]'); if (mrp) mrp.textContent = v.mrp ? M.fmt(v.mrp) : '';
      cardEl.querySelector('.p-pouch').innerHTML = M.pouch(p, { weight: v.label });
    }
    if (e.target.closest('[data-add]')) {
      const label = cardEl.querySelector('[data-size].on')?.dataset.size || p.variants[0].label;
      M.addToCart(p, label, 1, cardEl.querySelector('.p-pouch'));
    }
  });
  document.addEventListener('currency:change', async () => {
    const cards = document.querySelectorAll('.p-card');
    if (!cards.length) return;
    const products = await M.products();
    cards.forEach((c) => {
      const p = products.find((x) => x.slug === c.dataset.slug); if (!p) return;
      const v = p.variants.find((x) => x.label === c.querySelector('[data-size].on')?.dataset.size) || p.variants[0];
      c.querySelector('[data-price]').textContent = M.fmt(v.price);
      const mrp = c.querySelector('[data-mrp]'); if (mrp && v.mrp) mrp.textContent = M.fmt(v.mrp);
    });
  });

  // ------------------------------------------------ smooth scroll + reveal --
  M.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  M.initMotion = function initMotion() {
    const g = window.gsap;
    if (g && window.ScrollTrigger) g.registerPlugin(window.ScrollTrigger);
    if (!M.reduced && window.Lenis) {
      const lenis = new window.Lenis({ lerp: 0.11, smoothWheel: true });
      M.lenis = lenis;
      if (g && window.ScrollTrigger) {
        lenis.on('scroll', window.ScrollTrigger.update);
        g.ticker.add((t) => lenis.raf(t * 1000));
        g.ticker.lagSmoothing(0);
      } else {
        const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); }; requestAnimationFrame(raf);
      }
      document.addEventListener('click', (e) => {
        const a = e.target.closest('a[href*="#"]');
        if (!a) return;
        const url = new URL(a.href);
        if (url.pathname !== location.pathname || !url.hash) return;
        const t = document.querySelector(url.hash);
        if (t) { e.preventDefault(); lenis.scrollTo(t, { offset: -70 }); history.replaceState(null, '', url.hash); }
      });
    }
    if (!g || M.reduced) return;
    g.utils.toArray('[data-reveal]').forEach((el) => {
      const kids = el.dataset.reveal === 'stagger' ? el.children : [el];
      g.from(kids, { y: 46, opacity: 0, duration: 0.9, ease: 'power3.out', stagger: 0.08, scrollTrigger: { trigger: el, start: 'top 86%' } });
    });
  };
  // Splits text into word/char spans for animation
  M.split = function split(el, mode = 'chars') {
    const text = el.textContent;
    el.setAttribute('aria-label', text);
    el.innerHTML = text.split(/(\s+)/).map((w) => {
      if (/^\s+$/.test(w)) return ' ';
      if (mode === 'words') return `<span class="w" aria-hidden="true"><span class="wi">${esc(w)}</span></span>`;
      return `<span class="w" aria-hidden="true">${[...w].map((c) => `<span class="c">${esc(c)}</span>`).join('')}</span>`;
    }).join('');
    return el.querySelectorAll(mode === 'words' ? '.wi' : '.c');
  };

  // ---------------------------------------------------------------- boot --
  if ('scrollRestoration' in history && !location.hash) history.scrollRestoration = 'manual';
  // Finish animations on time even when frames are throttled (background tabs, low-power phones).
  if (window.gsap) window.gsap.ticker.lagSmoothing(0);
  function fillBusiness() {
    const B = M.BUSINESS;
    const tel = (n) => n.replace(/[^\d+]/g, '');
    const map = {
      name: esc(B.name), legalName: esc(B.legalName), email: `<a href="mailto:${esc(B.email)}">${esc(B.email)}</a>`,
      phone: `<a href="tel:${tel(B.phone)}">${esc(B.phone)}</a>`, hours: esc(B.hours), jurisdiction: esc(B.jurisdiction),
      address: B.address.map(esc).join('<br>'), addressLine: B.address.map(esc).join(', '),
      whatsapp: B.whatsapp ? `<a href="https://wa.me/${tel(B.whatsapp).replace('+', '')}" target="_blank" rel="noopener">${esc(B.whatsapp)}</a>` : '',
      gstin: esc(B.gstin || 'Applied for'), fssai: esc(B.fssai || 'Applied for'),
      grievanceOfficer: esc(B.grievanceOfficer), grievanceEmail: `<a href="mailto:${esc(B.grievanceEmail)}">${esc(B.grievanceEmail)}</a>`
    };
    document.querySelectorAll('[data-biz]').forEach((el) => { el.innerHTML = map[el.dataset.biz] ?? ''; });
    document.querySelectorAll('[data-biz-if]').forEach((el) => { if (!B[el.dataset.bizIf]) el.remove(); });
  }
  M.fillBusiness = fillBusiness;
  function boot() { header(); footer(); currencyPicker(); drawer(); updateCount(); fillBusiness(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
