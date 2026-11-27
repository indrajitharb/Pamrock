/* Malhar admin — single-page app (hash routes). */
(function () {
  const M = window.Malhar;
  const app = document.getElementById('app');
  const esc = M.esc;
  const inr = (n) => '₹' + Math.round(n || 0).toLocaleString('en-IN');
  const when = (iso) => new Date(iso).toLocaleString(undefined, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
  const date = (iso) => new Date(iso).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });
  const STATUS = {
    pending_payment: 'Awaiting payment', payment_failed: 'Payment failed', confirmed: 'Confirmed', processing: 'Processing', packed: 'Packed',
    shipped: 'Shipped', out_for_delivery: 'Out for delivery', delivered: 'Delivered', cancelled: 'Cancelled', refunded: 'Refunded'
  };
  const PAY = { pending: 'Unpaid', paid: 'Paid', cod_pending: 'COD due', failed: 'Failed', refunded: 'Refunded' };
  const COURIERS = ['India Post Speed Post', 'Blue Dart', 'DTDC', 'Delhivery', 'Ekart', 'Xpressbees', 'DHL Express', 'FedEx', 'Aramex', 'UPS', 'Other'];
  const pill = (s) => `<span class="pill s-${s}">${esc(STATUS[s] || s)}</span>`;
  const ppill = (s) => `<span class="pill p-${s}">${esc(PAY[s] || s)}</span>`;
  let me = null;
  let badge = { toShip: 0, enquiries: 0 };

  async function api(path, opts = {}) {
    const res = await fetch(path, { method: opts.method || 'GET', headers: opts.body ? { 'Content-Type': 'application/json' } : {}, body: opts.body ? JSON.stringify(opts.body) : undefined, credentials: 'same-origin' });
    const data = await res.json().catch(() => ({}));
    if (res.status === 401 && !path.endsWith('/login')) { me = null; renderLogin(data.error); throw new Error(data.error); }
    if (!res.ok) throw new Error(data.error || 'Request failed');
    return data;
  }
  function toast(msg, bad) {
    const t = document.createElement('div'); t.className = 'toast' + (bad ? ' bad' : ''); t.textContent = msg;
    document.body.appendChild(t); setTimeout(() => t.remove(), 2600);
  }

  // ------------------------------------------------------------ login ----
  function renderLogin(msg) {
    app.innerHTML = `<div class="login"><form data-login>
      <div style="display:flex;align-items:center;gap:12px"><svg viewBox="0 0 48 48" width="48" height="48"><rect width="48" height="48" rx="12" fill="#193F34"/>${M.mark('#ABFC79', '#193F34', { x: 14.5, y: 7, height: 34 })}</svg>
      <div><div class="disp" style="font-size:30px;color:var(--green);line-height:.9">Pamrock admin</div><span class="script">Coffee &amp; Spices</span></div></div>
      ${msg && msg !== 'Please sign in.' ? `<div class="err">${esc(msg)}</div>` : ''}
      <div class="field"><label for="em">Email</label><input id="em" name="email" type="email" autocomplete="username" required></div>
      <div class="field"><label for="pw">Password</label><input id="pw" name="password" type="password" autocomplete="current-password" required></div>
      <button class="btn" style="justify-content:center;padding:13px">Sign in</button>
      <a href="/" class="small muted" style="text-align:center">← Back to store</a>
    </form></div>`;
    app.querySelector('[data-login]').addEventListener('submit', async (e) => {
      e.preventDefault();
      const f = e.target; const b = f.querySelector('button'); b.disabled = true;
      try { const r = await api('/api/admin/login', { method: 'POST', body: { email: f.email.value, password: f.password.value } }); me = r.admin; route(); }
      catch (err) { renderLogin(err.message); }
    });
  }

  // ------------------------------------------------------------ shell ----
  const NAV = [
    ['dashboard', '◉', 'Dashboard'], ['orders', '▤', 'Orders', 'toShip'], ['products', '◫', 'Products'], ['customers', '☺', 'Customers'],
    ['enquiries', '✉', 'Enquiries', 'enquiries'], ['coupons', '%', 'Coupons'], ['subscribers', '★', 'Subscribers'], ['settings', '⚙', 'Settings']
  ];
  function shell(active, title, sub, body, actions = '') {
    app.innerHTML = `<div class="shell" data-shell>
      <aside class="side">
        <a class="brand" href="#/dashboard"><svg viewBox="0 0 48 48"><rect width="48" height="48" rx="12" fill="#0F2A22"/>${M.mark('#ABFC79', '#0F2A22', { x: 14.5, y: 7, height: 34 })}</svg><span><b>Pamrock</b><small>Admin</small></span></a>
        <nav>${NAV.map(([k, ic, l, b]) => `<a href="#/${k}" class="${active === k ? 'on' : ''}"><span class="ic">${ic}</span>${l}${b && badge[b] ? `<span class="count">${badge[b]}</span>` : ''}</a>`).join('')}</nav>
        <div class="foot"><span class="muted" style="color:rgba(247,243,226,.5)">${esc(me?.email || '')}</span><a href="/" target="_blank">View store ↗</a><button data-logout>Sign out</button></div>
      </aside>
      <div>
        <div class="mobile-top"><button data-menu aria-label="Menu">☰</button><span class="disp" style="font-size:22px">Pamrock admin</span><span></span></div>
        <main class="main"><div class="topbar"><div><h1 class="disp">${title}</h1>${sub ? `<div class="sub">${sub}</div>` : ''}</div><div style="display:flex;gap:8px;flex-wrap:wrap" class="no-print">${actions}</div></div><div data-body>${body}</div></main>
      </div></div>`;
    app.querySelector('[data-logout]').onclick = async () => { await api('/api/admin/logout', { method: 'POST', body: {} }).catch(() => {}); me = null; renderLogin(); };
    app.querySelector('[data-menu]').onclick = () => app.querySelector('[data-shell]').classList.toggle('menu');
    return app.querySelector('[data-body]');
  }
  async function refreshBadges() {
    try { const s = await api('/api/admin/stats?days=30'); badge = { toShip: s.toShip, enquiries: s.newEnquiries }; return s; } catch { return null; }
  }

  // --------------------------------------------------------- dashboard ----
  function barChart(series, days) {
    const map = Object.fromEntries(series.map((d) => [d.day, d]));
    const pts = [];
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(Date.now() - i * 864e5).toISOString().slice(0, 10);
      pts.push({ day: d, revenue: map[d]?.revenue || 0, orders: map[d]?.orders || 0 });
    }
    const W = 760, H = 240, padL = 52, padB = 26, padT = 10;
    const max = Math.max(1000, ...pts.map((p) => p.revenue));
    const nice = Math.pow(10, Math.floor(Math.log10(max)));
    const top = Math.ceil(max / nice) * nice;
    const bw = (W - padL) / pts.length;
    const y = (v) => padT + (H - padT - padB) * (1 - v / top);
    const ticks = [0, top / 2, top];
    const r = Math.min(4, bw / 2 - 1);
    let bars = '';
    pts.forEach((p, i) => {
      const x = padL + i * bw + 1, w = Math.max(1, bw - 2), yy = y(p.revenue), h = H - padB - yy;
      if (p.revenue > 0) bars += `<path class="bar" data-i="${i}" d="M${x} ${H - padB}V${yy + r}Q${x} ${yy} ${x + r} ${yy}H${x + w - r}Q${x + w} ${yy} ${x + w} ${yy + r}V${H - padB}Z"/>`;
      bars += `<rect class="hit" data-i="${i}" x="${padL + i * bw}" y="${padT}" width="${bw}" height="${H - padT - padB}"/>`;
    });
    const labels = pts.map((p, i) => (i % Math.ceil(pts.length / 7) === 0 || i === pts.length - 1) ? `<text x="${padL + i * bw + bw / 2}" y="${H - 6}" text-anchor="middle">${new Date(p.day).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}</text>` : '').join('');
    const html = `<div class="chart" data-chart><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="Daily revenue for the last ${days} days">
      <g class="grid">${ticks.map((t) => `<line x1="${padL}" x2="${W}" y1="${y(t)}" y2="${y(t)}"/>`).join('')}</g>
      <g class="axis">${ticks.map((t) => `<text x="${padL - 8}" y="${y(t) + 4}" text-anchor="end">${t >= 1000 ? '₹' + (t / 1000).toFixed(t % 1000 ? 1 : 0) + 'k' : '₹' + t}</text>`).join('')}${labels}</g>
      <line x1="${padL}" x2="${W}" y1="${H - padB}" y2="${H - padB}" stroke="#193F34" stroke-opacity=".35"/>
      ${bars}</svg><div class="tip" data-tip></div>
      <details style="margin-top:8px"><summary class="small muted" style="cursor:pointer">View as table</summary><table style="margin-top:8px"><thead><tr><th>Day</th><th>Orders</th><th>Revenue</th></tr></thead><tbody>${pts.filter((p) => p.orders).map((p) => `<tr><td>${date(p.day)}</td><td>${p.orders}</td><td>${inr(p.revenue)}</td></tr>`).join('') || '<tr><td colspan="3" class="muted">No sales yet</td></tr>'}</tbody></table></details></div>`;
    return { html, bind(root) {
      const c = root.querySelector('[data-chart]'); if (!c) return;
      const tip = c.querySelector('[data-tip]'), svg = c.querySelector('svg');
      c.querySelectorAll('.hit').forEach((h) => {
        h.addEventListener('pointerenter', () => {
          const p = pts[h.dataset.i];
          c.querySelectorAll('.bar').forEach((b) => b.classList.toggle('hl', b.dataset.i === h.dataset.i));
          const sr = svg.getBoundingClientRect(), hr = h.getBoundingClientRect(), cr = c.getBoundingClientRect();
          const bar = c.querySelector(`.bar[data-i="${h.dataset.i}"]`);
          const topY = bar ? bar.getBoundingClientRect().top : sr.bottom - 26;
          tip.innerHTML = `<b>${inr(p.revenue)}</b>${p.orders} order${p.orders === 1 ? '' : 's'} · ${date(p.day)}`;
          tip.style.left = (hr.left - cr.left + hr.width / 2) + 'px'; tip.style.top = (topY - cr.top - 4) + 'px'; tip.style.opacity = 1;
        });
        h.addEventListener('pointerleave', () => { tip.style.opacity = 0; c.querySelectorAll('.bar').forEach((b) => b.classList.remove('hl')); });
      });
    } };
  }

  async function dashboard() {
    const days = Number(sessionStorage.getItem('malhar.days') || 30);
    const s = await api('/api/admin/stats?days=' + days);
    badge = { toShip: s.toShip, enquiries: s.newEnquiries };
    const delta = (cur, prev) => { if (!prev) return cur ? '<span class="delta up">new</span>' : ''; const d = Math.round(((cur - prev) / prev) * 100); return `<span class="delta ${d >= 0 ? 'up' : 'down'}">${d >= 0 ? '▲' : '▼'} ${Math.abs(d)}% vs prev.</span>`; };
    const chart = barChart(s.series, days);
    const maxTop = Math.max(1, ...s.top.map((t) => t.revenue));
    const body = shell('dashboard', 'Dashboard', `Last ${days} days · ${new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}`, `
      <div class="grid kpis">
        <div class="kpi hero"><span>Revenue</span><strong class="mono">${inr(s.revenue)}</strong>${delta(s.revenue, s.prevRevenue)}</div>
        <div class="kpi"><span>Orders</span><strong class="mono">${s.orders}</strong>${delta(s.orders, s.prevOrders)}</div>
        <div class="kpi"><span>Avg. order</span><strong class="mono">${inr(s.aov)}</strong></div>
        <a class="kpi" href="#/orders?status=to_ship" style="text-decoration:none"><span>To ship</span><strong class="mono" style="color:${s.toShip ? 'var(--orange)' : 'var(--green)'}">${s.toShip}</strong><span class="small muted" style="text-transform:none;letter-spacing:0">confirmed · processing · packed →</span></a>
        <div class="kpi"><span>COD to collect</span><strong class="mono">${inr(s.codToCollect)}</strong></div>
        <a class="kpi" href="#/enquiries" style="text-decoration:none"><span>New enquiries</span><strong class="mono">${s.newEnquiries}</strong></a>
      </div>
      <div class="grid two">
        <div class="card"><h3>Revenue per day <span class="small" style="text-transform:none;letter-spacing:0;font-weight:600">${inr(s.revenue)} total</span></h3>${chart.html}</div>
        <div class="card"><h3>Orders by status</h3>${Object.keys(STATUS).filter((k) => s.byStatus[k]).map((k) => `<a href="#/orders?status=${k}" class="list-row" style="text-decoration:none">${pill(k)}<span class="grow"></span><strong class="mono">${s.byStatus[k]}</strong></a>`).join('') || '<p class="muted">No orders yet. They’ll show up here the moment someone checks out.</p>'}</div>
      </div>
      <div class="grid three" style="margin-top:16px">
        <div class="card"><h3>Top products</h3>${s.top.map((t) => `<div class="list-row"><div class="grow"><strong>${esc(t.name)}</strong> <span class="small muted">· ${t.qty} pouches · ${(t.grams / 1000).toFixed(1)} kg</span><div class="mini-bar"><span style="width:${(t.revenue / maxTop) * 100}%"></span></div></div><strong class="mono">${inr(t.revenue)}</strong></div>`).join('') || '<p class="muted">No sales yet.</p>'}</div>
        <div class="card"><h3>Low stock <a href="#/products" class="small" style="letter-spacing:0;text-transform:none">Manage →</a></h3>${s.lowStock.map((l) => `<div class="list-row"><div class="grow"><strong>${esc(l.name)}</strong> <span class="muted small">${esc(l.variant)}</span></div><span class="pill ${l.stock === 0 ? 's-cancelled' : 's-pending_payment'}">${l.stock === 0 ? 'Sold out' : l.stock + ' left'}</span></div>`).join('') || '<p class="muted">All pack sizes have more than 10 in stock.</p>'}</div>
        <div class="card"><h3>Sales by country</h3>${s.byCountry.map((c) => `<div class="list-row"><div class="grow"><strong>${esc(c.name)}</strong> <span class="small muted">· ${c.orders} orders</span></div><strong class="mono">${inr(c.revenue)}</strong></div>`).join('') || '<p class="muted">No sales yet.</p>'}</div>
      </div>
      <div class="card" style="margin-top:16px"><h3>Recent orders <a href="#/orders" class="small" style="letter-spacing:0;text-transform:none">All orders →</a></h3>
        ${s.recent.length ? `<div style="overflow-x:auto"><table><thead><tr><th>Order</th><th>Customer</th><th>Placed</th><th>Status</th><th>Payment</th><th style="text-align:right">Total</th></tr></thead><tbody>${s.recent.map((o) => `<tr class="click" data-href="#/orders/${o.id}"><td><strong>${o.id}</strong></td><td>${esc(o.customerName)} <span class="muted small">${o.country}</span></td><td>${when(o.createdAt)}</td><td>${pill(o.status)}</td><td>${ppill(o.paymentStatus)}</td><td style="text-align:right" class="mono"><strong>${inr(o.total)}</strong></td></tr>`).join('')}</tbody></table></div>` : '<p class="muted">No orders yet.</p>'}
      </div>`,
    `<select class="input" data-days>${[7, 30, 90].map((d) => `<option value="${d}" ${d === days ? 'selected' : ''}>Last ${d} days</option>`).join('')}</select><a class="btn ghost" href="#/orders">Orders</a>`);
    chart.bind(body);
    app.querySelector('[data-days]').onchange = (e) => { sessionStorage.setItem('malhar.days', e.target.value); dashboard(); };
  }

  // ------------------------------------------------------------ orders ----
  async function orders(params) {
    const status = params.get('status') || '';
    const qs = new URLSearchParams();
    for (const k of ['status', 'q', 'from', 'to', 'page', 'payment']) if (params.get(k)) qs.set(k, params.get(k));
    const r = await api('/api/admin/orders?' + qs);
    const c = r.counts;
    const sum = (...ks) => ks.reduce((s, k) => s + (c[k] || 0), 0);
    const tabs = [['', 'All', r.total && !status ? r.total : sum(...Object.keys(STATUS))], ['to_ship', 'To ship', sum('confirmed', 'processing', 'packed')], ['pending_payment', 'Awaiting payment', sum('pending_payment')], ['shipped', 'Shipped', sum('shipped')], ['out_for_delivery', 'Out for delivery', sum('out_for_delivery')], ['delivered', 'Delivered', sum('delivered')], ['payment_failed', 'Failed', sum('payment_failed')], ['cancelled', 'Cancelled', sum('cancelled')], ['refunded', 'Refunded', sum('refunded')]];
    const csv = '/api/admin/orders.csv?' + qs;
    const body = shell('orders', 'Orders', `${r.total} order${r.total === 1 ? '' : 's'}${status ? ' · ' + (tabs.find((t) => t[0] === status)?.[1] || status) : ''}`, `
      <div class="tabs">${tabs.map(([k, l, n]) => `<button data-status="${k}" class="${k === status ? 'on' : ''}">${l}<b>${n}</b></button>`).join('')}</div>
      <form class="filters" data-filters>
        <input name="q" placeholder="Search ID, name, email, phone, AWB…" value="${esc(params.get('q') || '')}" style="flex:1;min-width:220px">
        <label class="small muted">From <input type="date" name="from" value="${esc(params.get('from') || '')}"></label>
        <label class="small muted">To <input type="date" name="to" value="${esc(params.get('to') || '')}"></label>
        <select name="payment"><option value="">Any payment</option>${Object.entries(PAY).map(([k, l]) => `<option value="${k}" ${params.get('payment') === k ? 'selected' : ''}>${l}</option>`).join('')}</select>
        <button class="btn sm">Filter</button>
      </form>
      <div class="table-wrap">${r.orders.length ? `<table><thead><tr><th>Order</th><th>Placed</th><th>Customer</th><th>Ship to</th><th>Items</th><th>Status</th><th>Payment</th><th style="text-align:right">Total</th></tr></thead><tbody>
        ${r.orders.map((o) => `<tr class="click" data-href="#/orders/${o.id}"><td><strong>${o.id}</strong>${o.trackingNumber ? `<div class="small muted">AWB ${esc(o.trackingNumber)}</div>` : ''}</td><td>${when(o.createdAt)}</td><td><strong>${esc(o.customerName)}</strong><div class="small muted">${esc(o.email)}</div></td><td>${esc(o.city)}, ${o.country}</td><td>${o.itemCount}</td><td>${pill(o.status)}</td><td>${ppill(o.paymentStatus)}<div class="small muted">${o.paymentMethod === 'cod' ? 'COD' : 'Online'}</div></td><td style="text-align:right" class="mono"><strong>${inr(o.total)}</strong></td></tr>`).join('')}
      </tbody></table>
      <div class="pager"><span class="muted small">Page ${r.page} of ${r.pages}</span><span style="display:flex;gap:6px"><button class="btn ghost sm" data-page="${r.page - 1}" ${r.page <= 1 ? 'disabled' : ''}>← Prev</button><button class="btn ghost sm" data-page="${r.page + 1}" ${r.page >= r.pages ? 'disabled' : ''}>Next →</button></span></div>`
        : '<div class="empty">No orders match these filters.</div>'}</div>`,
    `<a class="btn ghost" href="${csv}" download>⬇ Export CSV</a>`);
    const go = (patch) => { const p = new URLSearchParams(params); for (const [k, v] of Object.entries(patch)) v ? p.set(k, v) : p.delete(k); location.hash = '#/orders' + (p.toString() ? '?' + p : ''); };
    body.querySelectorAll('[data-status]').forEach((b) => (b.onclick = () => go({ status: b.dataset.status, page: '' })));
    body.querySelectorAll('[data-page]').forEach((b) => (b.onclick = () => go({ page: b.dataset.page })));
    body.querySelector('[data-filters]').onsubmit = (e) => { e.preventDefault(); const f = e.target; go({ q: f.q.value.trim(), from: f.from.value, to: f.to.value, payment: f.payment.value, page: '' }); };
  }

  async function orderDetail(id) {
    const o = await api('/api/admin/orders/' + encodeURIComponent(id));
    const a = o.address;
    const trackLink = `${location.origin}/track?order=${encodeURIComponent(o.id)}&key=${o.accessKey}`;
    const addrText = [o.customerName, a.line1, a.line2, `${a.city}${a.state ? ', ' + a.state : ''} ${a.postalCode}`, a.countryName, o.phone].filter(Boolean).join('\n');
    const NEXT = { pending_payment: 'confirmed', confirmed: 'processing', processing: 'packed', packed: 'shipped', shipped: 'out_for_delivery', out_for_delivery: 'delivered' };
    const next = NEXT[o.status];
    const body = shell('orders', o.id, `Placed ${when(o.createdAt)} · ${pill(o.status)} ${ppill(o.paymentStatus)}`, `
      <div class="od">
        <div class="grid">
          <div class="card"><h3>Update status</h3>
            <form data-status-form class="grid" style="gap:12px">
              <div class="fgrid">
                <div class="field"><label>New status</label><select name="status">${Object.entries(STATUS).map(([k, l]) => `<option value="${k}" ${k === (next || o.status) ? 'selected' : ''}>${l}${k === o.status ? ' (current)' : ''}</option>`).join('')}</select></div>
                <div class="field"><label>Payment</label><select name="paymentStatus">${Object.entries(PAY).map(([k, l]) => `<option value="${k}" ${k === o.paymentStatus ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
                <div class="field full"><label>Note to customer (optional — a friendly default is used if empty)</label><input name="note" placeholder="e.g. Packed with a sample of our new green pepper!"></div>
              </div>
              <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap">
                <label class="check"><input type="checkbox" name="notify" checked> Show on customer tracking page</label>
                <button class="btn">Save update</button>
              </div>
              ${next ? `<p class="small muted" style="margin:0">Next step: <strong>${STATUS[next]}</strong>. Cancelling or refunding returns items to stock automatically.</p>` : ''}
            </form>
          </div>
          <div class="card"><h3>Shipping &amp; tracking</h3>
            <form data-ship-form class="fgrid">
              <div class="field"><label>Courier</label><select name="courier"><option value="">Choose courier</option>${COURIERS.map((c) => `<option ${c === o.courier ? 'selected' : ''}>${c}</option>`).join('')}</select></div>
              <div class="field"><label>Tracking / AWB number</label><input name="trackingNumber" value="${esc(o.trackingNumber || '')}"></div>
              <div class="field full"><label>Courier tracking URL (optional)</label><input name="trackingUrl" type="url" placeholder="https://…" value="${esc(o.trackingUrl || '')}"></div>
              <div class="full" style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn ghost" data-save-ship>Save tracking</button>${['confirmed', 'processing', 'packed'].includes(o.status) ? '<button class="btn orange" data-ship-now>Save &amp; mark shipped</button>' : ''}</div>
            </form>
          </div>
          <div class="card"><h3>Items <span>${o.items.reduce((s, i) => s + i.qty, 0)} pouches · ${(o.items.reduce((s, i) => s + i.grams * i.qty, 0) / 1000).toFixed(2)} kg</span></h3>
            ${o.items.map((i) => `<div class="item-row"><div class="thumb">${M.pouch({ ...i, variants: [] }, { weight: i.variant, shadow: false })}</div><div style="flex:1"><strong>${esc(i.name)}</strong><div class="small muted">${esc(i.variant)} · ${inr(i.unitPrice)} × ${i.qty}</div></div><strong class="mono">${inr(i.lineTotal)}</strong></div>`).join('')}
            <div class="totals"><div><span class="muted">Subtotal</span><span>${inr(o.subtotal)}</span></div>${o.discount ? `<div><span class="muted">Discount ${o.coupon ? '(' + esc(o.coupon) + ')' : ''}</span><span>−${inr(o.discount)}</span></div>` : ''}<div><span class="muted">Shipping</span><span>${o.shipping ? inr(o.shipping) : 'Free'}</span></div><div class="t"><span>Total</span><span>${inr(o.total)}</span></div></div>
          </div>
        </div>
        <div class="grid">
          <div class="card"><h3>Customer <a href="#/customers?q=${encodeURIComponent(o.email)}" class="small" style="letter-spacing:0;text-transform:none">History →</a></h3>
            <dl class="kv"><dt>Name</dt><dd>${esc(o.customerName)}</dd><dt>Email</dt><dd><a href="mailto:${esc(o.email)}?subject=${encodeURIComponent('Your Pamrock order ' + o.id)}">${esc(o.email)}</a></dd><dt>Phone</dt><dd><a href="tel:${esc(o.phone)}">${esc(o.phone)}</a> · <a href="https://wa.me/${esc(o.phone.replace(/\D/g, ''))}" target="_blank" rel="noopener">WhatsApp</a></dd></dl>
            <h3 style="margin-top:18px">Ship to <button class="btn ghost sm" data-copy-addr style="letter-spacing:0;text-transform:none">Copy</button></h3>
            <p style="margin:0;white-space:pre-line;font-weight:600">${esc(addrText)}</p>
            ${o.notes ? `<p style="margin:12px 0 0;padding:10px 12px;background:#fff7d6;border-radius:10px"><strong>Note:</strong> ${esc(o.notes)}</p>` : ''}
          </div>
          <div class="card"><h3>Payment</h3><dl class="kv"><dt>Method</dt><dd>${o.paymentMethod === 'cod' ? 'Cash on delivery' : 'Online (Razorpay)'}</dd><dt>Status</dt><dd>${ppill(o.paymentStatus)}</dd>${o.rzpOrderId ? `<dt>Gateway order</dt><dd class="small">${esc(o.rzpOrderId)}</dd>` : ''}${o.rzpPaymentId ? `<dt>Payment ID</dt><dd class="small">${esc(o.rzpPaymentId)}</dd>` : ''}<dt>Shown in</dt><dd>${esc(o.displayCurrency)}</dd></dl></div>
          <div class="card"><h3>Timeline</h3><ul class="timeline">${[...o.events].reverse().map((e) => `<li><strong>${esc(e.label)}</strong>${e.public ? '' : '<span class="private">Internal</span>'}<div class="meta">${when(e.at)} · ${esc(e.actor)}</div>${e.note ? `<div>${esc(e.note)}</div>` : ''}</li>`).join('')}</ul>
            <form data-note-form style="display:flex;gap:8px;margin-top:6px"><input class="input" name="note" placeholder="Add an internal note…" style="flex:1"><button class="btn sm">Add</button></form>
          </div>
          <div class="card"><h3>Documents</h3><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn ghost" data-print="invoice">🧾 Invoice</button><button class="btn ghost" data-print="slip">📦 Packing slip</button><button class="btn ghost" data-copy-link>🔗 Copy tracking link</button></div></div>
        </div>
      </div>`,
    `<a class="btn ghost" href="#/orders">← All orders</a>`);

    const patch = async (data, msg) => {
      try { await api('/api/admin/orders/' + encodeURIComponent(o.id), { method: 'PATCH', body: data }); toast(msg); await refreshBadges(); orderDetail(o.id); }
      catch (e) { toast(e.message, true); }
    };
    body.querySelector('[data-status-form]').onsubmit = (e) => {
      e.preventDefault(); const f = e.target;
      const data = { notify: f.notify.checked };
      if (f.status.value !== o.status) data.status = f.status.value;
      if (f.paymentStatus.value !== o.paymentStatus) data.paymentStatus = f.paymentStatus.value;
      if (f.note.value.trim()) data.note = f.note.value.trim();
      if (data.status === 'cancelled' && !confirm(`Cancel ${o.id}? Items go back into stock.`)) return;
      if (data.status === 'refunded' && !confirm(`Mark ${o.id} as refunded? Issue the actual refund from your Razorpay dashboard.`)) return;
      if (!data.status && !data.paymentStatus && !data.note) return toast('Nothing changed.');
      patch(data, 'Order updated');
    };
    const shipForm = body.querySelector('[data-ship-form]');
    const shipData = () => ({ courier: shipForm.courier.value, trackingNumber: shipForm.trackingNumber.value.trim(), trackingUrl: shipForm.trackingUrl.value.trim() });
    shipForm.onsubmit = (e) => e.preventDefault();
    body.querySelector('[data-save-ship]').onclick = () => patch(shipData(), 'Tracking saved');
    const shipNow = body.querySelector('[data-ship-now]');
    if (shipNow) shipNow.onclick = () => { const d = shipData(); if (!d.trackingNumber) return toast('Add a tracking number first.', true); patch({ ...d, status: 'shipped' }, 'Marked as shipped'); };
    body.querySelector('[data-note-form]').onsubmit = (e) => { e.preventDefault(); const n = e.target.note.value.trim(); if (n) patch({ note: n, publicNote: false }, 'Note added'); };
    body.querySelector('[data-copy-addr]').onclick = () => navigator.clipboard.writeText(addrText).then(() => toast('Address copied'));
    body.querySelector('[data-copy-link]').onclick = () => navigator.clipboard.writeText(trackLink).then(() => toast('Tracking link copied — share it with the customer'));
    body.querySelectorAll('[data-print]').forEach((b) => (b.onclick = () => printDoc(o, b.dataset.print)));
  }

  function printDoc(o, kind) {
    const a = o.address;
    const w = window.open('', '_blank');
    if (!w) return toast('Allow pop-ups to print.', true);
    const rows = o.items.map((i) => `<tr><td>${esc(i.name)} — ${esc(i.variant)}</td><td>${i.qty}</td>${kind === 'invoice' ? `<td>${inr(i.unitPrice)}</td><td style="text-align:right">${inr(i.lineTotal)}</td>` : `<td>${(i.grams * i.qty / 1000).toFixed(2)} kg</td><td>☐</td>`}</tr>`).join('');
    w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${kind === 'invoice' ? 'Invoice' : 'Packing slip'} ${o.id}</title>
      <style>body{font:14px/1.5 system-ui,sans-serif;color:#10251E;margin:40px}h1{font-size:28px;margin:0;color:#193F34}table{width:100%;border-collapse:collapse;margin-top:20px}th,td{padding:8px;border-bottom:1px solid #ddd;text-align:left}.top{display:flex;justify-content:space-between;gap:20px}.tot td{border:0;padding:4px 8px}.box{border:1px solid #ccc;border-radius:8px;padding:12px;margin-top:16px}</style></head><body>
      <div class="top"><div><h1>Pamrock Coffee &amp; Spices</h1><div>Wayanad, Kerala, India · hello@pamrock.in</div></div><div style="text-align:right"><h1>${kind === 'invoice' ? 'INVOICE' : 'PACKING SLIP'}</h1><div><strong>${o.id}</strong></div><div>${date(o.createdAt)}</div></div></div>
      <div class="box"><strong>${kind === 'invoice' ? 'Bill / ship to' : 'Ship to'}</strong><br>${esc(o.customerName)}<br>${esc(a.line1)}${a.line2 ? '<br>' + esc(a.line2) : ''}<br>${esc(a.city)}${a.state ? ', ' + esc(a.state) : ''} ${esc(a.postalCode)}<br>${esc(a.countryName)}<br>${esc(o.phone)} · ${esc(o.email)}</div>
      <table><thead><tr><th>Item</th><th>Qty</th>${kind === 'invoice' ? '<th>Unit</th><th style="text-align:right">Amount</th>' : '<th>Weight</th><th>Packed</th>'}</tr></thead><tbody>${rows}</tbody></table>
      ${kind === 'invoice' ? `<table class="tot" style="width:280px;margin-left:auto"><tr><td>Subtotal</td><td style="text-align:right">${inr(o.subtotal)}</td></tr>${o.discount ? `<tr><td>Discount</td><td style="text-align:right">−${inr(o.discount)}</td></tr>` : ''}<tr><td>Shipping</td><td style="text-align:right">${inr(o.shipping)}</td></tr><tr><td><strong>Total (INR, incl. GST)</strong></td><td style="text-align:right"><strong>${inr(o.total)}</strong></td></tr></table><p>Payment: ${o.paymentMethod === 'cod' ? 'Cash on delivery' : 'Online'} — ${esc(PAY[o.paymentStatus] || o.paymentStatus)}</p>` : `<p>${o.notes ? '<strong>Customer note:</strong> ' + esc(o.notes) : ''}</p><p>Thank you for choosing Pamrock — from our hills to your kitchen. 🌿</p>`}
      <script>window.onload=()=>window.print()<\/script></body></html>`);
    w.document.close();
  }

  // ---------------------------------------------------------- products ----
  async function products() {
    const list = await api('/api/admin/products');
    const body = shell('products', 'Products', `${list.length} products · ${list.filter((p) => p.active).length} live`, `
      <div class="table-wrap"><table><thead><tr><th></th><th>Product</th><th>Category</th><th>Pack sizes · price · stock</th><th>Status</th><th></th></tr></thead><tbody>
      ${list.map((p) => `<tr><td style="width:60px"><div class="thumb" style="width:44px">${M.pouch(p, { weight: p.variants[0]?.label, shadow: false })}</div></td>
        <td><strong>${esc(p.name)}</strong><div class="small muted">${esc(p.variant)}</div></td><td style="text-transform:capitalize">${esc(p.category)}</td>
        <td>${p.variants.map((v) => `<div class="small"><strong>${esc(v.label)}</strong> · ${inr(v.price)} · <span style="color:${v.stock === 0 ? 'var(--bad)' : v.stock <= 10 ? 'var(--warn)' : 'inherit'};font-weight:700">${v.stock} in stock</span></div>`).join('')}</td>
        <td>${p.active ? '<span class="pill s-delivered">Live</span>' : '<span class="pill">Hidden</span>'}</td>
        <td style="text-align:right;white-space:nowrap"><a class="btn ghost sm" href="/product/${p.slug}" target="_blank">View</a> <button class="btn sm" data-edit="${p.id}">Edit</button></td></tr>`).join('')}
      </tbody></table></div>`,
    `<button class="btn orange" data-new>+ Add product</button>`);
    body.querySelectorAll('[data-edit]').forEach((b) => (b.onclick = () => productEditor(list.find((p) => p.id === Number(b.dataset.edit)))));
    app.querySelector('[data-new]').onclick = () => productEditor(null);
  }

  function productEditor(p) {
    const isNew = !p;
    p = p || { name: '', slug: '', variant: '', category: 'pepper', badge: '', heat: 3, short: '', description: '', origin: 'Wayanad, Kerala', notes: [], uses: '', active: true, sort: 50, theme: { pouch: '#193F34', ink: '#ABFC79', accent: '#F2652A', fill: 'pepper' }, variants: [{ label: '100g', grams: 100, price: 200, mrp: 250, stock: 50 }] };
    const d = document.createElement('div');
    d.className = 'drawer';
    const FILLS = ['pepper', 'pepper-bold', 'white-pepper', 'green-pepper', 'crushed', 'cardamom', 'long-pepper', 'coffee'];
    d.innerHTML = `<div class="drawer-panel"><form data-pform class="grid" style="gap:16px">
      <div style="display:flex;justify-content:space-between;align-items:center"><h2 class="disp" style="font-size:34px;color:var(--green)">${isNew ? 'New product' : 'Edit product'}</h2><button type="button" class="btn ghost sm" data-close>Close ✕</button></div>
      <div class="grid" style="grid-template-columns:1fr 200px;gap:16px;align-items:start">
        <div class="card fgrid">
          <div class="field full"><label>Name</label><input name="name" required value="${esc(p.name)}"></div>
          <div class="field"><label>Subtitle / grade</label><input name="variant" value="${esc(p.variant)}" placeholder="Whole · Bold 5mm+"></div>
          <div class="field"><label>URL slug</label><input name="slug" value="${esc(p.slug)}" placeholder="auto from name"></div>
          <div class="field"><label>Category</label><select name="category">${['pepper', 'cardamom', 'coffee', 'other'].map((c) => `<option ${c === p.category ? 'selected' : ''}>${c}</option>`).join('')}</select></div>
          <div class="field"><label>Badge (optional)</label><input name="badge" value="${esc(p.badge || '')}" placeholder="Bestseller, New…"></div>
          <div class="field"><label>Heat (0–5)</label><input name="heat" type="number" min="0" max="5" value="${p.heat}"></div>
          <div class="field"><label>Sort order</label><input name="sort" type="number" value="${p.sort}"></div>
          <div class="field full"><label>Short description</label><input name="short" value="${esc(p.short)}"></div>
          <div class="field full"><label>Full description</label><textarea name="description">${esc(p.description)}</textarea></div>
          <div class="field"><label>Origin</label><input name="origin" value="${esc(p.origin)}"></div>
          <div class="field"><label>Tasting notes (comma separated)</label><input name="notes" value="${esc(p.notes.join(', '))}"></div>
          <div class="field full"><label>Best for</label><input name="uses" value="${esc(p.uses)}"></div>
          <label class="check full"><input type="checkbox" name="active" ${p.active ? 'checked' : ''}> Live on the store</label>
        </div>
        <div class="card"><h3>Pouch</h3><div class="preview-pouch" data-preview></div>
          <div class="grid" style="gap:8px;margin-top:12px">
            <label class="swatch small"><input type="color" name="pouch" value="${p.theme.pouch}"> Pouch</label>
            <label class="swatch small"><input type="color" name="ink" value="${p.theme.ink}"> Label ink</label>
            <label class="swatch small"><input type="color" name="accent" value="${p.theme.accent}"> Badge</label>
            <div class="field"><label>Window shows</label><select name="fill">${FILLS.map((f) => `<option ${f === p.theme.fill ? 'selected' : ''}>${f}</option>`).join('')}</select></div>
          </div></div>
      </div>
      <div class="card"><h3>Pack sizes &amp; stock <button type="button" class="btn ghost sm" data-addv style="letter-spacing:0;text-transform:none">+ Add size</button></h3>
        <table class="variants-table"><thead><tr><th>Label</th><th>Grams</th><th>Price ₹</th><th>MRP ₹</th><th>Stock</th><th></th></tr></thead><tbody data-vrows></tbody></table></div>
      <div class="err" data-perr hidden></div>
      <div style="display:flex;gap:10px;justify-content:flex-end"><button type="button" class="btn ghost" data-close>Cancel</button><button class="btn orange">${isNew ? 'Create product' : 'Save changes'}</button></div>
    </form></div>`;
    document.body.appendChild(d);
    const f = d.querySelector('[data-pform]');
    const vrow = (v) => `<tr><td><input data-k="label" value="${esc(v.label)}"></td><td><input data-k="grams" type="number" value="${v.grams}"></td><td><input data-k="price" type="number" value="${v.price}"></td><td><input data-k="mrp" type="number" value="${v.mrp || ''}"></td><td><input data-k="stock" type="number" value="${v.stock}"></td><td><button type="button" class="btn danger sm" data-rmv>✕</button></td></tr>`;
    const rows = d.querySelector('[data-vrows]');
    rows.innerHTML = p.variants.map(vrow).join('');
    const collect = () => ({
      name: f.name.value, variant: f.variant.value, slug: f.slug.value || f.name.value, category: f.category.value, badge: f.badge.value, heat: Number(f.heat.value), sort: Number(f.sort.value),
      short: f.short.value, description: f.description.value, origin: f.origin.value, notes: f.notes.value.split(',').map((s) => s.trim()).filter(Boolean), uses: f.uses.value, active: f.active.checked,
      theme: { pouch: f.pouch.value, ink: f.ink.value, accent: f.accent.value, fill: f.fill.value },
      variants: [...rows.querySelectorAll('tr')].map((tr) => Object.fromEntries([...tr.querySelectorAll('[data-k]')].map((i) => [i.dataset.k, i.dataset.k === 'label' ? i.value : Number(i.value)])))
    });
    const preview = () => { const c = collect(); d.querySelector('[data-preview]').innerHTML = M.pouch(c, { weight: c.variants[0]?.label }); };
    preview();
    f.addEventListener('input', preview);
    d.addEventListener('click', (e) => {
      if (e.target === d || e.target.closest('[data-close]')) d.remove();
      if (e.target.closest('[data-addv]')) { rows.insertAdjacentHTML('beforeend', vrow({ label: '', grams: 100, price: 0, mrp: '', stock: 0 })); }
      if (e.target.closest('[data-rmv]')) { e.target.closest('tr').remove(); preview(); }
    });
    f.onsubmit = async (e) => {
      e.preventDefault();
      try {
        await api(isNew ? '/api/admin/products' : '/api/admin/products/' + p.id, { method: isNew ? 'POST' : 'PUT', body: collect() });
        d.remove(); toast(isNew ? 'Product created' : 'Product saved'); products();
      } catch (err) { const el = d.querySelector('[data-perr]'); el.hidden = false; el.textContent = err.message; }
    };
  }

  // --------------------------------------------------------- customers ----
  async function customers(params) {
    const q = params.get('q') || '';
    const list = await api('/api/admin/customers?q=' + encodeURIComponent(q));
    const body = shell('customers', 'Customers', `${list.length} customer${list.length === 1 ? '' : 's'}`, `
      <form class="filters" data-cf><input name="q" placeholder="Search name or email" value="${esc(q)}" style="flex:1;max-width:360px"><button class="btn sm">Search</button></form>
      <div class="table-wrap">${list.length ? `<table><thead><tr><th>Customer</th><th>Location</th><th>Orders</th><th>Total spent</th><th>First order</th><th>Last order</th></tr></thead><tbody>
        ${list.map((c) => `<tr class="click" data-href="#/orders?q=${encodeURIComponent(c.email)}"><td><strong>${esc(c.name)}</strong><div class="small muted">${esc(c.email)} · ${esc(c.phone)}</div></td><td>${esc(c.city)}, ${esc(c.country)}</td><td>${c.orders}</td><td class="mono"><strong>${inr(c.spent)}</strong></td><td>${date(c.firstOrder)}</td><td>${date(c.lastOrder)}</td></tr>`).join('')}
      </tbody></table>` : '<div class="empty">No customers yet.</div>'}</div>`);
    body.querySelector('[data-cf]').onsubmit = (e) => { e.preventDefault(); location.hash = '#/customers?q=' + encodeURIComponent(e.target.q.value.trim()); };
  }

  // --------------------------------------------------------- enquiries ----
  async function enquiries() {
    const list = await api('/api/admin/enquiries');
    const ST = ['new', 'contacted', 'quoted', 'won', 'lost'];
    const body = shell('enquiries', 'Enquiries', 'Contact-page messages and bulk / export leads from the website', list.length ? `<div class="grid">${list.map((e) => `
      <div class="card" data-enq="${e.id}">
        <div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap;align-items:flex-start">
          <div><span class="pill ${e.kind === 'contact' ? 's-confirmed' : 's-shipped'}" style="margin-right:8px">${e.kind === 'contact' ? 'Contact' : 'Export / bulk'}</span><strong style="font-size:17px">${esc(e.name)}</strong>${e.company ? ` · ${esc(e.company)}` : ''}<div class="small muted">${when(e.created_at)} · ${esc(e.country || 'Country not given')}</div></div>
          <div style="display:flex;gap:8px;align-items:center"><select class="input" data-est>${ST.map((s) => `<option ${s === e.status ? 'selected' : ''}>${s}</option>`).join('')}</select>
          <a class="btn sm" href="mailto:${esc(e.email)}?subject=${encodeURIComponent('Pamrock Coffee & Spices — your message')}">Reply</a></div>
        </div>
        <dl class="kv" style="margin-top:12px"><dt>Email</dt><dd>${esc(e.email)}</dd>${e.phone ? `<dt>Phone</dt><dd>${esc(e.phone)} · <a href="https://wa.me/${esc(e.phone.replace(/\D/g, ''))}" target="_blank" rel="noopener">WhatsApp</a></dd>` : ''}${e.kind === 'contact' ? '' : `<dt>Products</dt><dd>${esc(e.products || '—')}</dd><dt>Quantity</dt><dd>${esc(e.quantity || '—')}</dd>`}</dl>
        ${e.message ? `<p style="background:var(--bg);padding:12px;border-radius:12px;margin:12px 0 0;white-space:pre-line">${esc(e.message)}</p>` : ''}
        <div style="display:flex;gap:8px;margin-top:12px"><input class="input" data-enote placeholder="Internal note" value="${esc(e.admin_note || '')}" style="flex:1"><button class="btn ghost sm" data-esave>Save note</button></div>
      </div>`).join('')}</div>` : '<div class="card empty">No enquiries yet. The bulk enquiry form on the homepage sends them here.</div>');
    body.querySelectorAll('[data-enq]').forEach((c) => {
      const id = c.dataset.enq;
      c.querySelector('[data-est]').onchange = async (e) => { await api('/api/admin/enquiries/' + id, { method: 'PATCH', body: { status: e.target.value } }); toast('Status updated'); refreshBadges(); };
      c.querySelector('[data-esave]').onclick = async () => { await api('/api/admin/enquiries/' + id, { method: 'PATCH', body: { adminNote: c.querySelector('[data-enote]').value } }); toast('Note saved'); };
    });
  }

  // ----------------------------------------------------------- coupons ----
  async function coupons() {
    const list = await api('/api/admin/coupons');
    const body = shell('coupons', 'Coupons', 'Discount codes customers can enter at checkout', `
      <div class="grid two" style="align-items:start">
        <div class="table-wrap">${list.length ? `<table><thead><tr><th>Code</th><th>Discount</th><th>Min. order</th><th>Used</th><th>Status</th><th></th></tr></thead><tbody>
          ${list.map((c) => `<tr><td><strong>${esc(c.code)}</strong><div class="small muted">${esc(c.description || '')}</div></td><td>${c.type === 'percent' ? c.value + '%' : inr(c.value)}</td><td>${c.min_subtotal ? inr(c.min_subtotal) : '—'}</td><td>${c.uses}${c.max_uses ? ' / ' + c.max_uses : ''}</td>
          <td><label class="check"><input type="checkbox" data-toggle="${esc(c.code)}" ${c.active ? 'checked' : ''}> ${c.active ? 'Active' : 'Paused'}</label></td><td><button class="btn danger sm" data-del="${esc(c.code)}">Delete</button></td></tr>`).join('')}
        </tbody></table>` : '<div class="empty">No coupons yet.</div>'}</div>
        <form class="card fgrid" data-newc><h3 class="full">New coupon</h3>
          <div class="field"><label>Code</label><input name="code" required placeholder="DIWALI15" style="text-transform:uppercase"></div>
          <div class="field"><label>Type</label><select name="type"><option value="percent">% off</option><option value="flat">₹ off</option></select></div>
          <div class="field"><label>Value</label><input name="value" type="number" min="1" required></div>
          <div class="field"><label>Min. order ₹</label><input name="minSubtotal" type="number" min="0" value="0"></div>
          <div class="field"><label>Max uses (blank = unlimited)</label><input name="maxUses" type="number" min="1"></div>
          <div class="field"><label>Description</label><input name="description" placeholder="Shown at checkout"></div>
          <button class="btn orange full">Create coupon</button>
        </form>
      </div>`);
    body.querySelectorAll('[data-toggle]').forEach((t) => (t.onchange = async () => { await api('/api/admin/coupons/' + encodeURIComponent(t.dataset.toggle), { method: 'PATCH', body: { active: t.checked } }); coupons(); }));
    body.querySelectorAll('[data-del]').forEach((b) => (b.onclick = async () => { if (!confirm(`Delete coupon ${b.dataset.del}?`)) return; await api('/api/admin/coupons/' + encodeURIComponent(b.dataset.del), { method: 'DELETE' }); toast('Coupon deleted'); coupons(); }));
    body.querySelector('[data-newc]').onsubmit = async (e) => {
      e.preventDefault(); const f = e.target;
      try { await api('/api/admin/coupons', { method: 'POST', body: { code: f.code.value, type: f.type.value, value: f.value.value, minSubtotal: f.minSubtotal.value, maxUses: f.maxUses.value, description: f.description.value } }); toast('Coupon created'); coupons(); }
      catch (err) { toast(err.message, true); }
    };
  }

  // ------------------------------------------------------- subscribers ----
  async function subscribers() {
    const list = await api('/api/admin/subscribers');
    const body = shell('subscribers', 'Subscribers', `${list.length} people on the harvest letter`, `<div class="table-wrap">${list.length ? `<table><thead><tr><th>Email</th><th>Joined</th></tr></thead><tbody>${list.map((s) => `<tr><td>${esc(s.email)}</td><td>${date(s.created_at)}</td></tr>`).join('')}</tbody></table>` : '<div class="empty">No subscribers yet.</div>'}</div>`,
      list.length ? '<button class="btn ghost" data-csv>⬇ Export CSV</button>' : '');
    const b = app.querySelector('[data-csv]');
    if (b) b.onclick = () => {
      const blob = new Blob(['email,joined\n' + list.map((s) => `${s.email},${s.created_at}`).join('\n')], { type: 'text/csv' });
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'malhar-subscribers.csv'; a.click();
    };
  }

  // ---------------------------------------------------------- settings ----
  async function settings() {
    const cfg = await M.api('/api/config');
    const body = shell('settings', 'Settings', 'Account and store configuration', `
      <div class="grid two" style="align-items:start">
        <form class="card grid" data-pw style="gap:12px"><h3>Change password</h3>
          <div class="field"><label>Current password</label><input name="current" type="password" autocomplete="current-password" required></div>
          <div class="field"><label>New password (10+ characters)</label><input name="next" type="password" autocomplete="new-password" minlength="10" required></div>
          <button class="btn">Update password</button></form>
        <div class="card"><h3>Payments</h3>
          <p>${cfg.payments.razorpay ? '<span class="pill s-delivered">Razorpay connected</span>' : '<span class="pill s-pending_payment">Demo mode</span>'}</p>
          <p class="muted">${cfg.payments.razorpay ? 'Online payments are live through Razorpay. Refunds are issued from your Razorpay dashboard — then mark the order Refunded here.' : 'Customers see a simulated gateway. To accept real payments, add <code>RAZORPAY_KEY_ID</code> and <code>RAZORPAY_KEY_SECRET</code> to the server’s <code>.env</code> file and restart it.'}</p>
          <h3 style="margin-top:20px">Shipping rules</h3>
          <dl class="kv"><dt>India</dt><dd>${inr(cfg.shipping.IN.flat)} · free over ${inr(cfg.shipping.IN.freeOver)}</dd>${cfg.international ? `<dt>Gulf</dt><dd>${inr(cfg.shipping.GCC.base)} first 500g + ${inr(cfg.shipping.GCC.perHalfKg)}/500g</dd><dt>Asia</dt><dd>${inr(cfg.shipping.ASIA.base)} + ${inr(cfg.shipping.ASIA.perHalfKg)}/500g</dd><dt>Rest of world</dt><dd>${inr(cfg.shipping.ROW.base)} + ${inr(cfg.shipping.ROW.perHalfKg)}/500g</dd>` : '<dt>International</dt><dd>Off — India only (set <code>SHIP_INTERNATIONAL=1</code> in <code>.env</code> to turn on)</dd>'}<dt>COD limit</dt><dd>${inr(cfg.codLimit)} (India)</dd></dl>
          <p class="small muted">Edit these in <code>lib/app.js</code> (SHIP and ALL_COUNTRIES).</p>
        </div>
      </div>`);
    body.querySelector('[data-pw]').onsubmit = async (e) => {
      e.preventDefault(); const f = e.target;
      try { await api('/api/admin/password', { method: 'POST', body: { current: f.current.value, next: f.next.value } }); f.reset(); toast('Password updated'); }
      catch (err) { toast(err.message, true); }
    };
  }

  // ------------------------------------------------------------ router ----
  async function route() {
    if (!me) {
      try { me = await api('/api/admin/me'); } catch { return; }
      await refreshBadges();
    }
    const [path, query] = (location.hash.slice(2) || 'dashboard').split('?');
    const params = new URLSearchParams(query || '');
    const [section, id] = path.split('/');
    window.scrollTo(0, 0);
    try {
      if (section === 'orders' && id) await orderDetail(decodeURIComponent(id));
      else if (section === 'orders') await orders(params);
      else if (section === 'products') await products();
      else if (section === 'customers') await customers(params);
      else if (section === 'enquiries') await enquiries();
      else if (section === 'coupons') await coupons();
      else if (section === 'subscribers') await subscribers();
      else if (section === 'settings') await settings();
      else await dashboard();
    } catch (e) { if (me) toast(e.message, true); }
  }
  app.addEventListener('click', (e) => { const r = e.target.closest('tr[data-href]'); if (r && !e.target.closest('a,button,input,select')) location.hash = r.dataset.href; });
  addEventListener('hashchange', route);
  route();
})();
