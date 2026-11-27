# Pamrock Coffee & Spices — online store

Online store for **Pamrock Coffee & Spices** — single-origin pepper, cardamom and coffee from Wayanad, Kerala, sold in stand-up pouches and shipped worldwide.

Everything is in this folder, with **no npm packages to install**. It runs on Node.js 22.13 or newer and uses Node's built-in SQLite database.

```bash
node server.js
```

- Store → http://localhost:4600
- Admin → http://localhost:4600/admin. The first run creates the admin login and writes it to `data/admin-credentials.txt`. Sign in, change the password under **Settings**, and the file is deleted.

## What's included

**Storefront**
- Scroll-animated home page (GSAP ScrollTrigger + Lenis smooth scroll). It has:
  - a pinned hero where the pouch, peppercorns and cardamom fly apart as you scroll
  - a horizontal product rail
  - story text that fills in word by word, with parallax Wayanad hills
  - a "vine to pouch" journey whose path draws as you scroll
  - a 3D pouch that flips front to back with feature callouts
  - an offer band, a comparison section, a bulk export enquiry form and FAQs
- Every product is drawn as a branded stand-up pouch (pure SVG, `public/js/pouch.js`). Each pouch has its own colours and a window showing what's inside: peppercorns, cardamom pods, coffee and so on. Colours can be edited in the admin.
- Shop page with filters and sorting. Product pages have pack sizes, a 3D tilt, a front/back view and related products.
- Cart drawer with a free-shipping meter and a fly-to-cart animation.
- Prices can be shown in INR, USD, EUR, GBP, AED or SGD. Customers are always charged in INR.

**Checkout and payments**
- The server prices every order itself; it never trusts prices sent from the browser. It also checks stock, applies coupons and adds shipping by country and weight.
- Online payment through **Razorpay** (UPI, cards, net banking, wallets, international cards). Payments are confirmed by signature check and by webhook.
- **Cash on delivery** for India, up to `COD_LIMIT`.
- When no Razorpay keys are set, a clearly labelled **demo gateway** stands in so you can test the whole flow.

**Order tracking**
- After checkout, customers get a private tracking link. They can also look up an order by order ID plus email or phone.
- The tracking page shows a live progress bar, a timeline, the courier and AWB number, and a link to the courier's own tracking. If a payment failed, the customer can retry it.

**Admin** (`/admin`)
- Dashboard: revenue, orders, average order value, orders to ship, COD still to collect, a daily revenue chart, top products, low stock, sales by country and recent orders.
- Orders: filter by status, search, filter by date, export CSV. Update status with notes for the customer, add courier and AWB, mark as shipped, set payment status, add internal notes, print an invoice or packing slip, copy the customer's tracking link. Cancelled and refunded orders go back into stock automatically.
- Products: add or edit products, pack sizes, prices, MRP and stock, with a live pouch preview and colour pickers.
- Customers, export enquiries (lead status and notes), coupons, newsletter subscribers (CSV) and settings (change password).

## Business details & policy pages

Your address, phone, email, GSTIN, FSSAI number and grievance officer are set **once** in `M.BUSINESS` at the top of `public/js/store.js`. They appear on the policy pages (`/terms`, `/privacy`, `/refund-policy`, `/shipping-policy`), the `/contact` page and the footer. Replace the placeholder values before going live, and have the policy text reviewed for your business.

## Selling outside India

The store is **India only** right now: checkout accepts Indian addresses only, prices show in ₹ only, and the site copy and policies describe India-wide delivery. To sell abroad again, set `SHIP_INTERNATIONAL=1` in `.env` and restart. Countries and rates are in `server.js` (`ALL_COUNTRIES`, `SHIP`). Also update the FAQ, the "To your door" step and the Shipping / Refund policy text, which currently say India only.

## Going live checklist

1. `cp .env.example .env` and fill it in: Razorpay keys, `SECURE_COOKIES=1`, `DISABLE_DEMO_PAYMENTS=1`.
2. In the Razorpay dashboard, add a webhook to `https://<your-domain>/api/payments/webhook` for the `payment.captured` and `order.paid` events. Put its secret in `RAZORPAY_WEBHOOK_SECRET`.
3. Delete `data/pamrock.db*` to clear the test orders. A fresh database is seeded on the next start.
4. Review the placeholder content before launch:
   - product prices and stock in `catalog.js` (or the admin)
   - the contact email `hello@pamrock.in`
   - shipping rates (`SHIP` in `server.js`)
   - the homepage stats and copy in `public/index.html`
5. Host it on any server or VPS that runs Node 22.13+, for example Render, Railway, Fly.io, a DigitalOcean droplet or AWS Lightsail. It needs a **persistent disk** for the `data/` folder, so serverless hosts such as Vercel are not a fit as-is. Put it behind HTTPS.
6. Back up `data/pamrock.db` regularly.

## Files

```
server.js            HTTP server, API, SQLite schema, payments, admin auth
catalog.js           Seed products (used only when the database is empty)
public/index.html    Home page            public/js/home.js     home scroll choreography
public/shop.html     Shop                 public/js/product.js  product page
public/checkout.html Checkout             public/js/checkout.js
public/track.html    Order tracking       public/js/track.js
public/js/store.js   Cart, currency, header/footer, cart drawer (shared)
public/js/pouch.js   Stand-up pouch + spice SVG renderer
public/js/art.js     Illustrations (hills, vines, journey, export scene)
public/js/pay.js     Razorpay / demo gateway hand-off
public/admin/        Admin single-page app
data/                SQLite database (created on first run, git-ignored)
```

## Ideas for next steps

- Order emails and WhatsApp updates (for example Resend, AWS SES, or the WhatsApp Business API) sent when an order's status changes.
- Courier API integration (Shiprocket, Delhivery) to create AWBs and pull tracking updates automatically.
- Real product photography alongside the illustrated pouches.
- Customer accounts and reviews.
