/* Checkout: address, live quote (shipping + coupon, priced by the server), payment handoff. */
(async function () {
  const M = window.Malhar;
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const root = $('[data-checkout]');
  const STATES = ['Andaman and Nicobar Islands', 'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chandigarh', 'Chhattisgarh', 'Dadra and Nagar Haveli and Daman and Diu', 'Delhi', 'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jammu and Kashmir', 'Jharkhand', 'Karnataka', 'Kerala', 'Ladakh', 'Lakshadweep', 'Madhya Pradesh', 'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Puducherry', 'Punjab', 'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh', 'Uttarakhand', 'West Bengal'];

  const [config] = await Promise.all([M.config(), M.products()]);
  let coupon = '';
  let quote = null;

  if (!M.cart.items.length) {
    root.innerHTML = `<div class="empty-state"><div style="display:flex;justify-content:center;gap:8px;margin-bottom:10px">${M.peppercorn(60)}${M.cardamomPod(90)}</div><span class="script" style="font-size:40px">your basket is empty</span><p class="muted">Add a pouch or two and come back.</p><a class="btn btn-green btn-lg" href="/shop">Shop the harvest</a></div>`;
    return;
  }

  const onlineOk = Boolean(config.payments.razorpay || config.payments.demo);
  const countryOpts = config.countries.map((c) => `<option value="${c.code}" ${c.code === 'IN' ? 'selected' : ''}>${M.esc(c.name)}</option>`).join('');
  root.innerHTML = `<form class="checkout" data-form novalidate>
    <div>
      <div class="form-error" data-error hidden></div>
      <section class="co-section">
        <h2><b>1</b> Contact</h2>
        <div class="fgrid">
          <div class="field full"><label for="name">Full name</label><input id="name" name="name" autocomplete="name" required><span class="msg"></span></div>
          <div class="field"><label for="email">Email</label><input id="email" name="email" type="email" autocomplete="email" required><span class="msg"></span></div>
          <div class="field"><label for="phone">${config.countries.length > 1 ? 'Phone (with country code)' : 'Mobile number'}</label><input id="phone" name="phone" type="tel" autocomplete="tel" placeholder="+91 98xxx xxxxx" required><span class="msg"></span></div>
        </div>
      </section>
      <section class="co-section">
        <h2><b>2</b> Delivery address</h2>
        <div class="fgrid">
          ${config.countries.length > 1 ? `<div class="field full"><label for="country">Country</label><select id="country" name="country" autocomplete="country">${countryOpts}</select><span class="msg"></span></div>` : `<div class="field full"><label>Country</label><div class="fixed-country"><strong>India</strong><span>We currently deliver within India only</span></div><input type="hidden" name="country" value="IN"></div>`}
          <div class="field full"><label for="line1">Street address</label><input id="line1" name="line1" autocomplete="address-line1" placeholder="House / flat, street" required><span class="msg"></span></div>
          <div class="field full"><label for="line2">Apartment, landmark (optional)</label><input id="line2" name="line2" autocomplete="address-line2"><span class="msg"></span></div>
          <div class="field"><label for="city">City / town</label><input id="city" name="city" autocomplete="address-level2" required><span class="msg"></span></div>
          <div class="field" data-state-field><label for="state">State</label><span data-state-input></span><span class="msg"></span></div>
          <div class="field"><label for="postalCode" data-pin-label>PIN code</label><input id="postalCode" name="postalCode" autocomplete="postal-code" required><span class="msg"></span></div>
          <div class="field full"><label for="notes">Delivery notes (optional)</label><input id="notes" name="notes" placeholder="Gate code, preferred time, gift message…"><span class="msg"></span></div>
        </div>
      </section>
      <section class="co-section">
        <h2><b>3</b> Payment</h2>
        <div class="pay-opts">
          <label class="pay-opt" data-online ${onlineOk ? '' : 'hidden'}><input type="radio" name="pay" value="online" ${onlineOk ? 'checked' : ''}><div><strong>Pay online</strong><span>UPI, cards, net banking &amp; wallets${config.international ? ' · international cards accepted' : ''}</span></div><div class="pay-logos"><em>UPI</em><em>VISA</em><em>MC</em><em>RuPay</em></div></label>
          <label class="pay-opt" data-cod><input type="radio" name="pay" value="cod" ${onlineOk ? '' : 'checked'}><div><strong>Cash on delivery</strong><span data-cod-note>India only · up to ${M.inr(config.codLimit)}</span></div></label>
        </div>
        ${config.payments.demo ? '<p class="small muted" style="margin:12px 0 0">⚙️ Store is in <strong>demo payment mode</strong> until a payment gateway is connected.</p>' : ''}${onlineOk ? '' : '<p class="small muted" style="margin:12px 0 0">Online payment (UPI, cards) is coming soon. For now, pay in cash when your order arrives.</p>'}
      </section>
    </div>
    <aside class="summary" aria-label="Order summary">
      <h2>Your order</h2>
      <div data-lines></div>
      <div class="coupon-row"><input data-coupon placeholder="Discount code" aria-label="Discount code"><button type="button" class="btn btn-lime btn-sm" data-apply>Apply</button></div>
      <div class="coupon-msg" data-coupon-msg></div>
      <div class="sum-rows" data-rows></div>
      <button class="btn btn-orange btn-lg btn-block" style="margin-top:18px" data-place>Place order</button>
      <div class="secure-note">🔒 Secure checkout · prices in INR incl. GST</div>
      <p class="co-consent">By placing your order you agree to our <a href="/terms" target="_blank">Terms</a>, <a href="/refund-policy" target="_blank">Refund &amp; Cancellation</a> and <a href="/shipping-policy" target="_blank">Shipping</a> policies.</p>
    </aside>
  </form>`;

  const form = $('[data-form]');
  function stateInput() {
    const c = form.country.value;
    const holder = $('[data-state-input]');
    const cur = form.state?.value || '';
    holder.innerHTML = c === 'IN'
      ? `<select id="state" name="state" autocomplete="address-level1"><option value="">Choose state</option>${STATES.map((s) => `<option ${s === cur ? 'selected' : ''}>${s}</option>`).join('')}</select>`
      : `<input id="state" name="state" autocomplete="address-level1" value="${M.esc(cur)}" placeholder="State / province / emirate">`;
    $('[data-pin-label]').textContent = c === 'IN' ? 'PIN code' : 'Postal / ZIP code';
    $('[data-state-field] label').textContent = c === 'IN' ? 'State' : 'State / region (optional)';
  }
  stateInput();

  async function refresh() {
    const country = form.country.value;
    try {
      quote = await M.api('/api/cart/quote', { method: 'POST', body: { items: M.cart.items, country, coupon } });
      $('[data-place]').disabled = false;
    } catch (e) {
      if (e.data?.couponError) { coupon = ''; $('[data-coupon-msg]').className = 'coupon-msg err'; $('[data-coupon-msg]').textContent = e.message; return refresh(); }
      showError(e.message); $('[data-place]').disabled = true; return;
    }
    const codOk = country === 'IN' && quote.total <= config.codLimit;
    const codEl = $('[data-cod]');
    codEl.classList.toggle('disabled', !codOk);
    if (!codOk && form.pay.value === 'cod' && onlineOk) form.querySelector('input[value=online]').checked = true;
    if (!codOk && !onlineOk) { showError(`Orders over ${M.inr(config.codLimit)} can’t be paid in cash yet — please contact us to complete a larger order.`); $('[data-place]').disabled = true; return; }
    $('[data-cod-note]').textContent = country !== 'IN' ? 'Available for Indian addresses only' : `India only · up to ${M.inr(config.codLimit)}`;
    $('[data-lines]').innerHTML = quote.items.map((i) => `<div class="sum-line"><div class="sum-thumb">${M.pouch({ ...i, variants: [] }, { weight: i.variant, shadow: false })}<b>${i.qty}</b></div><div><strong>${M.esc(i.name)}</strong><br><span style="opacity:.7">${M.esc(i.variant)} · ${M.fmt(i.unitPrice)}</span></div><strong>${M.fmt(i.lineTotal)}</strong></div>`).join('');
    const ship = quote.shipping === 0 ? '<span style="color:var(--lime)">Free</span>' : M.fmt(quote.shipping);
    $('[data-rows]').innerHTML = `<div><span>Subtotal</span><span>${M.fmt(quote.subtotal)}</span></div>
      ${quote.discount ? `<div><span>Discount (${M.esc(quote.coupon)})</span><span>−${M.fmt(quote.discount)}</span></div>` : ''}
      <div><span>Shipping · ${(quote.grams / 1000).toFixed(2)} kg</span><span>${ship}</span></div>
      <div class="total"><span>Total</span><span>${M.fmt(quote.total)}</span></div>
      ${M.currency !== 'INR' ? `<div class="small" style="opacity:.7"><span>You’ll be charged</span><span>${M.inr(quote.total)}</span></div>` : ''}`;
    if (quote.coupon) { $('[data-coupon-msg]').className = 'coupon-msg ok'; $('[data-coupon-msg]').textContent = `✓ ${quote.coupon} applied${quote.couponDescription ? ' — ' + quote.couponDescription : ''}`; }
    $('[data-place]').textContent = `${form.pay.value === 'cod' ? 'Place order' : 'Pay'} · ${M.inr(quote.total)}`;
    if (quote.warnings?.length) M.toast(quote.warnings.join(' '), 'err');
  }
  function showError(msg) { const e = $('[data-error]'); e.hidden = !msg; e.textContent = msg || ''; if (msg) e.scrollIntoView({ behavior: 'smooth', block: 'center' }); }

  form.country.addEventListener('change', () => { stateInput(); refresh(); });
  form.addEventListener('change', (e) => { if (e.target.name === 'pay') refresh(); });
  $('[data-apply]').addEventListener('click', () => { coupon = $('[data-coupon]').value.trim(); $('[data-coupon-msg]').textContent = ''; refresh(); });
  $('[data-coupon]').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); $('[data-apply]').click(); } });
  document.addEventListener('currency:change', refresh);
  let placing = false;
  document.addEventListener('cart:change', () => { if (placing) return; if (!M.cart.items.length) location.reload(); else refresh(); });
  await refresh();

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    showError('');
    $$('.field', form).forEach((f) => { f.classList.remove('err'); const m = $('.msg', f); if (m) m.textContent = ''; });
    const btn = $('[data-place]');
    btn.disabled = true; const label = btn.textContent; btn.textContent = 'Placing order…';
    const customer = Object.fromEntries(['name', 'email', 'phone', 'line1', 'line2', 'city', 'state', 'postalCode', 'country', 'notes'].map((k) => [k, form.elements[k]?.value || '']));
    try {
      const res = await M.api('/api/orders', { method: 'POST', body: { customer, items: M.cart.items, coupon, paymentMethod: form.pay.value, currency: M.currency } });
      placing = true;
      M.cart.clear();
      btn.textContent = res.payment.mode === 'cod' ? 'Order placed!' : 'Opening payment…';
      await M.pay({ orderId: res.order.id, accessKey: res.accessKey, total: res.order.total, payment: res.payment, customer: res.customer });
    } catch (err) {
      const fields = err.data?.fields || {};
      let first;
      for (const [k, msg] of Object.entries(fields)) {
        const f = form.elements[k]?.closest('.field');
        if (f) { f.classList.add('err'); $('.msg', f).textContent = msg; first ||= form.elements[k]; }
      }
      showError(err.message);
      if (first) first.focus();
      btn.disabled = false; btn.textContent = label;
    }
  });

  if (window.gsap && !M.reduced) gsap.from('.co-section, .summary', { y: 40, opacity: 0, stagger: 0.08, duration: 0.8, ease: 'power3.out' });
})();
