// Vercel serverless entry point. vercel.json sends every /api/* request here;
// the pages themselves are served straight from /public by Vercel.
//
// GET /api/health reports whether the database is reachable, with a plain-English hint
// (never the secret values themselves) — handy right after setting things up in Vercel.
'use strict';
const { handle, init } = require('../lib/app');
const db = require('../lib/db');

function hint(e) {
  const m = String((e && e.message) || e);
  if (/No database configured/.test(m)) return 'TURSO_DATABASE_URL and TURSO_AUTH_TOKEN are not set for this environment. Add them in Vercel → Settings → Environment Variables (tick Production), then redeploy.';
  if (/Turso HTTP 40[13]/.test(m)) return 'Turso rejected the auth token. Create a new token for this database and update TURSO_AUTH_TOKEN, then redeploy.';
  if (/Turso HTTP 404/.test(m)) return 'Turso could not find that database. Check TURSO_DATABASE_URL (it looks like libsql://your-db-name.turso.io).';
  if (/fetch failed|ENOTFOUND|getaddrinfo|Invalid URL/i.test(m)) return 'Could not reach the database address in TURSO_DATABASE_URL. Check it is copied exactly.';
  return 'Database setup failed: ' + m.slice(0, 200);
}

function json(res, status, body) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
}

module.exports = async (req, res) => {
  const isHealth = (req.url || '').split('?')[0].replace(/\/+$/, '') === '/api/health';
  try {
    await init();
  } catch (e) {
    console.error('Database init failed:', e);
    return json(res, 503, {
      error: 'The store database is not available yet. Please try again shortly.',
      ...(isHealth ? { status: 'error', hint: hint(e), env: db.envInfo() } : {})
    });
  }
  if (isHealth) {
    const admins = await db.get('SELECT COUNT(*) AS n FROM admins');
    return json(res, 200, {
      status: 'ok', database: 'connected', env: db.envInfo(),
      admin: admins.n > 0 ? 'ready' : 'missing — set ADMIN_EMAIL and ADMIN_PASSWORD in Vercel, then redeploy'
    });
  }
  return handle(req, res);
};
