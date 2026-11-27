/* Payment handoff — Razorpay Checkout when configured, otherwise a local demo gateway. */
(function () {
  const M = window.Malhar;

  function loadRazorpay() {
    if (window.Razorpay) return Promise.resolve();
    return new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = 'https://checkout.razorpay.com/v1/checkout.js';
      s.onload = resolve; s.onerror = () => reject(new Error('Could not load the payment window. Check your connection and try again.'));
      document.head.appendChild(s);
    });
  }

  const remember = (id, key) => {
    const list = M.LS.get('malhar.orders', []).filter((o) => o.id !== id);
    list.unshift({ id, key, at: Date.now() });
    M.LS.set('malhar.orders', list.slice(0, 10));
  };
  M.rememberOrder = remember;
  const done = (id, key) => { location.href = `/track?order=${encodeURIComponent(id)}&key=${encodeURIComponent(key)}&new=1`; };

  // Resolves when the customer has finished with the gateway (paid, failed or closed); then redirects to tracking.
  M.pay = async function pay({ orderId, accessKey, total, payment, customer }) {
    remember(orderId, accessKey);
    if (payment.mode === 'cod') return done(orderId, accessKey);

    if (payment.mode === 'razorpay') {
      await loadRazorpay();
      return new Promise((resolve) => {
        const rzp = new window.Razorpay({
          key: payment.key, order_id: payment.razorpayOrderId, amount: payment.amount, currency: payment.currency,
          name: 'Pamrock Coffee & Spices', description: `Pamrock order ${orderId}`, image: location.origin + '/img/pamrock-mark.svg',
          prefill: { name: customer?.name, email: customer?.email, contact: customer?.phone },
          notes: { malhar_order: orderId }, theme: { color: '#193F34' },
          handler: async (resp) => {
            try { await M.api('/api/payments/verify', { method: 'POST', body: { orderId, accessKey, ...resp } }); }
            catch (e) { M.toast(e.message, 'err'); }
            done(orderId, accessKey); resolve();
          },
          modal: { ondismiss: () => { done(orderId, accessKey); resolve(); } }
        });
        rzp.on('payment.failed', (r) => { M.api('/api/payments/failed', { method: 'POST', body: { orderId, accessKey, reason: r?.error?.description } }).catch(() => {}); });
        rzp.open();
      });
    }

    // Demo gateway (no keys configured) — clearly labelled, no card details collected.
    return new Promise((resolve) => {
      const wrap = document.createElement('div');
      wrap.className = 'gw';
      wrap.innerHTML = `<div class="gw-box" role="dialog" aria-modal="true" aria-label="Demo payment">
        <div class="gw-head"><span>Pamrock · Secure pay</span><strong>${M.inr(total)}</strong></div>
        <div class="gw-body">
          <div class="gw-note"><strong>Demo payment mode.</strong> Razorpay keys aren’t configured yet, so this simulates the gateway. No money moves and no card details are asked for.</div>
          <p class="small muted" style="margin:0">Order <strong>${M.esc(orderId)}</strong></p>
          <button class="btn btn-green btn-lg btn-block" data-ok>Simulate successful payment</button>
          <button class="btn btn-ghost btn-block" data-fail style="color:#c2361b">Simulate failed payment</button>
          <button class="link-btn center" data-close>Close — pay later</button>
        </div></div>`;
      document.body.appendChild(wrap);
      const finish = async (outcome) => {
        wrap.querySelectorAll('button').forEach((b) => (b.disabled = true));
        if (outcome) { try { await M.api('/api/payments/demo', { method: 'POST', body: { orderId, accessKey, outcome } }); } catch (e) { M.toast(e.message, 'err'); } }
        done(orderId, accessKey); resolve();
      };
      wrap.querySelector('[data-ok]').onclick = () => finish('success');
      wrap.querySelector('[data-fail]').onclick = () => finish('failure');
      wrap.querySelector('[data-close]').onclick = () => finish(null);
    });
  };
})();
