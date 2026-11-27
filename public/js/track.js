/* Order tracking — lookup by order ID + email/phone, or via the private link from checkout. */
(async function () {
  const M = window.Malhar;
  const $ = (s, r = document) => r.querySelector(s);
  const root = $('[data-track]');
  const q = new URLSearchParams(location.search);
  const ROAD = [['confirmed', 'Confirmed'], ['packed', 'Packed'], ['shipped', 'Shipped'], ['out_for_delivery', 'Out for delivery'], ['delivered', 'Delivered']];
  const ROAD_POS = { pending_payment: -1, payment_failed: -1, confirmed: 0, processing: 0.5, packed: 1, shipped: 2, out_for_delivery: 3, delivered: 4 };
  const when = (iso) => new Date(iso).toLocaleString(undefined, { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' });

  function lookupForm(msg) {
    const recent = M.LS.get('malhar.orders', []);
    root.innerHTML = `<div class="page-head"><nav class="crumbs"><a href="/">Home</a> / Track order</nav>
      <h1 class="headline"><span class="hl-main">Track your order</span><span class="hl-script">where are my spices?</span></h1></div>
      <div class="track-wrap">
        <form class="form-card" data-lookup novalidate>
          <h3>Find an order</h3>
          <p class="muted" style="margin:0 0 18px">Enter the order ID from your confirmation (e.g. MLH-261127-AB12) and the email or phone you used at checkout.</p>
          ${msg ? `<div class="form-error">${M.esc(msg)}</div>` : ''}
          <div class="fgrid">
            <div class="field full"><label for="oid">Order ID</label><input id="oid" name="orderId" required placeholder="MLH-…" style="text-transform:uppercase" value="${M.esc(q.get('order') || '')}"></div>
            <div class="field full"><label for="contact">Email or phone</label><input id="contact" name="contact" required autocomplete="email"></div>
          </div>
          <button class="btn btn-green btn-lg btn-block" style="margin-top:16px">Track order</button>
        </form>
        <div>
          ${recent.length ? `<div class="co-section"><h2 style="font-size:24px">Orders on this device</h2>${recent.map((o) => `<a class="pay-opt" style="margin-bottom:8px" href="/track?order=${encodeURIComponent(o.id)}&key=${encodeURIComponent(o.key)}"><div><strong>${M.esc(o.id)}</strong><span>Placed ${new Date(o.at).toLocaleDateString()}</span></div><span style="margin-left:auto">→</span></a>`).join('')}</div>` : ''}
          <div class="track-hero"><h2>Fresh from Wayanad</h2><p style="opacity:.8">Orders are packed within 1–2 working days. You’ll see every step here — packed, shipped with the courier’s tracking number, and delivered.</p><div style="width:90px;margin-top:20px">${M.van()}</div></div>
        </div>
      </div>`;
    $('[data-lookup]').addEventListener('submit', async (e) => {
      e.preventDefault();
      const f = e.target; const btn = $('button', f); btn.disabled = true;
      try {
        const order = await M.api('/api/track', { method: 'POST', body: { orderId: f.orderId.value.trim(), contact: f.contact.value.trim() } });
        M.rememberOrder(order.id, order.accessKey);
        history.replaceState(null, '', `/track?order=${encodeURIComponent(order.id)}&key=${encodeURIComponent(order.accessKey)}`);
        show(order, false);
      } catch (err) { lookupForm(err.message); }
    });
  }

  function show(o, isNew) {
    const pos = ROAD_POS[o.status] ?? -1;
    const bad = ['cancelled', 'refunded', 'payment_failed'].includes(o.status);
    const needsPay = o.paymentMethod === 'online' && ['pending', 'failed'].includes(o.paymentStatus) && !['cancelled', 'refunded'].includes(o.status);
    const pct = pos < 0 ? 0 : (pos / 4) * 100;
    const headline = isNew && !needsPay ? `<div class="success-burst"><span class="script">thank you, ${M.esc(o.customerName.split(' ')[0])}!</span><h1 class="headline center" style="margin:6px 0 0"><span class="hl-main" style="font-size:clamp(40px,6vw,80px)">Order confirmed</span></h1><p class="muted">We’ve got it from here. Bookmark this page to follow your spices home.</p></div>` : '';
    root.innerHTML = `<div class="page-head" style="padding-bottom:10px"><nav class="crumbs"><a href="/">Home</a> / <a href="/track">Track order</a> / ${M.esc(o.id)}</nav></div>
      ${headline}
      <div class="track-wrap">
        <div>
          <div class="track-hero">
            <span class="oid">${M.esc(o.id)}</span>
            <h2 style="margin-top:6px">${M.esc(o.statusLabel)}</h2>
            <p style="opacity:.75;margin:6px 0 0">Placed ${when(o.createdAt)} · ${o.items.reduce((s, i) => s + i.qty, 0)} item(s) · ${M.inr(o.total)}</p>
            ${bad ? '' : `<div class="progress-road"><div class="road"><span data-road></span></div><div class="van" data-van>${M.van()}</div></div>
            <div class="road-labels">${ROAD.map(([k, l], i) => `<span class="${pos >= i ? 'on' : ''}">${l}</span>`).join('')}</div>`}
            ${o.trackingNumber ? `<div style="margin-top:22px;padding:14px 16px;border-radius:14px;background:rgba(171,252,121,.1)"><strong style="color:var(--lime)">${M.esc(o.courier || 'Courier')}</strong> · ${M.esc(o.trackingNumber)} ${o.trackingUrl ? `<a class="btn btn-lime btn-sm" style="margin-left:8px" href="${M.esc(o.trackingUrl)}" target="_blank" rel="noopener">Courier tracking ↗</a>` : ''}</div>` : ''}
            ${needsPay ? `<div style="margin-top:22px"><p style="margin:0 0 10px">${o.paymentStatus === 'failed' ? 'Your payment didn’t go through.' : 'This order is waiting for payment.'} Your pouches are reserved — complete payment to confirm.</p><button class="btn btn-orange btn-lg" data-retry>Complete payment · ${M.inr(o.total)}</button></div>` : ''}
            ${o.paymentMethod === 'cod' && o.paymentStatus === 'cod_pending' ? `<p style="margin:18px 0 0;opacity:.85">💵 Cash on delivery — please keep ${M.inr(o.total)} ready.</p>` : ''}
          </div>
          <div class="co-section" style="margin-top:18px">
            <h2 style="font-size:24px">In this parcel</h2>
            ${o.items.map((i) => `<div class="cart-line"><div class="cart-thumb" style="--pc:${i.theme?.pouch || '#193F34'}">${M.pouch({ ...i, variants: [] }, { weight: i.variant, shadow: false })}</div><div class="cart-info"><strong>${M.esc(i.name)}</strong><span class="muted">${M.esc(i.variant)} × ${i.qty}</span></div><div class="cart-right"><strong>${M.inr(i.lineTotal)}</strong></div></div>`).join('')}
            <div class="sum-rows" style="color:var(--ink)">
              <div><span>Subtotal</span><span>${M.inr(o.subtotal)}</span></div>
              ${o.discount ? `<div><span>Discount ${o.coupon ? '(' + M.esc(o.coupon) + ')' : ''}</span><span>−${M.inr(o.discount)}</span></div>` : ''}
              <div><span>Shipping</span><span>${o.shipping ? M.inr(o.shipping) : 'Free'}</span></div>
              <div style="font-weight:800;font-size:19px;color:var(--green)"><span>Total</span><span>${M.inr(o.total)}</span></div>
              <div class="small muted"><span>Payment</span><span>${o.paymentMethod === 'cod' ? 'Cash on delivery' : 'Online'} · ${M.esc(o.paymentStatus.replace('_', ' '))}</span></div>
            </div>
          </div>
        </div>
        <div class="co-section">
          <h2 style="font-size:24px">Order timeline</h2>
          <ol class="timeline">${[...o.events].reverse().map((e) => `<li class="${['cancelled', 'refunded', 'payment_failed'].includes(e.status) ? 'bad' : ''}"><strong>${M.esc(e.label)}</strong><time>${when(e.at)}</time>${e.note ? `<p>${M.esc(e.note)}</p>` : ''}</li>`).join('')}</ol>
          <p class="small muted" style="margin-top:10px">Questions about this order? Email <a href="mailto:hello@pamrock.in?subject=${encodeURIComponent('Order ' + o.id)}" style="text-decoration:underline">hello@pamrock.in</a> with your order ID.</p>
        </div>
      </div>`;
    if (!bad) requestAnimationFrame(() => setTimeout(() => {
      const road = $('[data-road]'), van = $('[data-van]');
      if (road) road.style.width = pct + '%';
      if (van) van.style.left = pct + '%';
    }, 120));
    const retry = $('[data-retry]');
    if (retry) retry.addEventListener('click', async () => {
      retry.disabled = true;
      try {
        const payment = await M.api('/api/payments/retry', { method: 'POST', body: { orderId: o.id, accessKey: q.get('key') || o.accessKey } });
        await M.pay({ orderId: o.id, accessKey: q.get('key') || o.accessKey, total: o.total, payment, customer: { name: o.customerName } });
      } catch (e) { M.toast(e.message, 'err'); retry.disabled = false; }
    });
    if (window.gsap && !M.reduced) {
      gsap.from('.success-burst > *', { y: 30, opacity: 0, scale: 0.9, stagger: 0.1, duration: 0.9, ease: 'back.out(2)' });
      gsap.from('.track-wrap > * > *', { y: 30, opacity: 0, stagger: 0.05, duration: 0.6, ease: 'power3.out', delay: 0.1, clearProps: 'all' });
      gsap.from('.timeline li', { x: -16, opacity: 0, stagger: 0.04, duration: 0.5, ease: 'power2.out', delay: 0.3, clearProps: 'all' });
    }
  }

  if (q.get('order') && q.get('key')) {
    try {
      const o = await M.api('/api/track', { method: 'POST', body: { orderId: q.get('order'), accessKey: q.get('key') } });
      show(o, q.get('new') === '1');
    } catch (e) { lookupForm(e.message); }
  } else lookupForm();
})();
