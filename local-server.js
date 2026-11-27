// Pamrock Coffee & Spices — run the store locally. (Not used on Vercel — named so Vercel does not auto-detect it.)
//
//   node local-server.js      → http://localhost:4600
//
// Uses a local SQLite database in ./data. On Vercel the same app runs from api/index.js instead.
'use strict';
const http = require('node:http');
const { handle, init, status } = require('./lib/app');

const PORT = Number(process.env.PORT || 4600);

init().then(() => {
  http.createServer(handle).listen(PORT, () => {
    const s = status();
    console.log('\n  Pamrock Coffee & Spices');
    console.log(`  Store  → http://localhost:${PORT}`);
    console.log(`  Admin  → http://localhost:${PORT}/admin`);
    console.log(`  Database: ${s.database === 'turso' ? 'Turso (TURSO_DATABASE_URL)' : 'local file data/pamrock.db'}`);
    console.log(`  Payments: ${s.razorpay ? 'Razorpay' : s.demo ? 'DEMO gateway (set RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET to go live)' : 'cash on delivery only'}\n`);
  });
}).catch((e) => { console.error('Could not start:', e.message); process.exit(1); });
