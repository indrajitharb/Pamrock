// Database layer — one small async API, two back ends:
//   • Local:  a SQLite file in ./data (Node's built-in node:sqlite) — used by `node local-server.js` on your computer.
//   • Turso:  hosted SQLite (libSQL) over HTTPS — used on Vercel. Set TURSO_DATABASE_URL and TURSO_AUTH_TOKEN.
// Both speak the same SQL, so the app's queries don't change.
//
//   await db.get(sql, ...args)   → first row or undefined
//   await db.all(sql, ...args)   → array of rows
//   await db.run(sql, ...args)   → { changes, lastInsertRowid }
//   await db.exec(sql)           → run one or more statements (schema)
//   await db.tx(async () => {})  → transaction; db calls inside it join the transaction
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const { AsyncLocalStorage } = require('node:async_hooks');

const txStore = new AsyncLocalStorage();

// Split a multi-statement script; drop pragmas that only matter for the local file.
function splitStatements(sql) {
  return sql.split(/;\s*(?:\r?\n|$)/).map((s) => s.trim())
    .filter((s) => s && !/^PRAGMA\s+(journal_mode|foreign_keys)\b/i.test(s));
}

// ------------------------------------------------------------------ local ----
function localDb(file) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const { DatabaseSync } = require('node:sqlite');
  const d = new DatabaseSync(file);
  d.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  let chain = Promise.resolve();
  return {
    kind: 'sqlite',
    async get(sql, ...a) { return d.prepare(sql).get(...a); },
    async all(sql, ...a) { return d.prepare(sql).all(...a); },
    async run(sql, ...a) { const r = d.prepare(sql).run(...a); return { changes: Number(r.changes), lastInsertRowid: Number(r.lastInsertRowid) }; },
    async exec(sql) { d.exec(sql); },
    tx(fn) {
      if (txStore.getStore()) return fn();
      // One connection: run transactions one after another so BEGIN…COMMIT blocks never overlap.
      const run = async () => {
        d.exec('BEGIN IMMEDIATE');
        try { const r = await txStore.run(true, fn); d.exec('COMMIT'); return r; } catch (e) { d.exec('ROLLBACK'); throw e; }
      };
      const p = chain.then(run, run);
      chain = p.catch(() => {});
      return p;
    }
  };
}

// ------------------------------------------------------------------ turso ----
function tursoDb(url, token) {
  const base = url.replace(/^libsql:\/\//, 'https://').replace(/\/+$/, '');
  const encode = (v) => {
    if (v === null || v === undefined) return { type: 'null' };
    if (typeof v === 'boolean') return { type: 'integer', value: v ? '1' : '0' };
    if (typeof v === 'bigint') return { type: 'integer', value: v.toString() };
    if (typeof v === 'number') return Number.isInteger(v) ? { type: 'integer', value: String(v) } : { type: 'float', value: v };
    return { type: 'text', value: String(v) };
  };
  const decode = (c) => (c.type === 'null' ? null : c.type === 'integer' || c.type === 'float' ? Number(c.value)
    : c.type === 'blob' ? Buffer.from(c.base64, 'base64') : c.value);
  const stmt = (sql, args) => ({ type: 'execute', stmt: { sql, args: args.map(encode) } });
  const toRows = (r) => r.rows.map((row) => Object.fromEntries(r.cols.map((c, i) => [c.name, decode(row[i])])));

  async function pipeline(requests, baton = null, endpoint = base) {
    const res = await fetch(endpoint + '/v2/pipeline', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) },
      body: JSON.stringify({ baton, requests })
    });
    if (!res.ok) throw new Error(`Turso HTTP ${res.status}: ${(await res.text()).slice(0, 300)}`);
    const data = await res.json();
    for (const r of data.results) if (r.type === 'error') throw new Error('Turso: ' + (r.error?.message || 'query failed'));
    return data;
  }

  // A stream keeps one server-side connection open across requests (needed for transactions).
  function stream() {
    let baton = null, endpoint = base;
    return {
      async execute(sql, args) {
        const data = await pipeline([stmt(sql, args)], baton, endpoint);
        baton = data.baton;
        if (data.base_url) endpoint = data.base_url.replace(/\/+$/, '');
        return data.results[0].response.result;
      },
      async close() { if (baton) { try { await pipeline([{ type: 'close' }], baton, endpoint); } catch { /* stream expires anyway */ } } }
    };
  }

  async function execute(sql, args) {
    const s = txStore.getStore();
    if (s) return s.execute(sql, args);
    const data = await pipeline([stmt(sql, args), { type: 'close' }]);
    return data.results[0].response.result;
  }

  return {
    kind: 'turso',
    async get(sql, ...a) { return toRows(await execute(sql, a))[0]; },
    async all(sql, ...a) { return toRows(await execute(sql, a)); },
    async run(sql, ...a) {
      const r = await execute(sql, a);
      return { changes: r.affected_row_count, lastInsertRowid: r.last_insert_rowid == null ? null : Number(r.last_insert_rowid) };
    },
    async exec(sql) {
      const parts = splitStatements(sql);
      if (parts.length) await pipeline([...parts.map((p) => stmt(p, [])), { type: 'close' }]);
    },
    async tx(fn) {
      if (txStore.getStore()) return fn();
      const s = stream();
      await s.execute('BEGIN IMMEDIATE', []);
      try {
        const r = await txStore.run(s, fn);
        await s.execute('COMMIT', []);
        return r;
      } catch (e) {
        try { await s.execute('ROLLBACK', []); } catch { /* connection may already be gone */ }
        throw e;
      } finally { await s.close(); }
    }
  };
}

// --------------------------------------------------------------- selector ----
// Finds the Turso settings, including prefixed names that Vercel's Storage integration may add
// (e.g. STORAGE_TURSO_DATABASE_URL).
function tursoEnv() {
  const env = process.env;
  const pick = (exact, suffix) => {
    for (const k of exact) if (env[k]) return { key: k, value: env[k] };
    const k = Object.keys(env).find((n) => n.endsWith(suffix) && env[n]);
    return k ? { key: k, value: env[k] } : null;
  };
  const url = pick(['TURSO_DATABASE_URL', 'LIBSQL_URL'], 'TURSO_DATABASE_URL')
    || (() => { const k = Object.keys(env).find((n) => /^libsql:\/\//.test(env[n] || '')); return k ? { key: k, value: env[k] } : null; })();
  let token = pick(['TURSO_AUTH_TOKEN', 'LIBSQL_AUTH_TOKEN'], 'TURSO_AUTH_TOKEN');
  if (!token && url) { const prefix = url.key.replace(/(TURSO_)?DATABASE_URL$|URL$/, ''); token = pick([prefix + 'TURSO_AUTH_TOKEN', prefix + 'AUTH_TOKEN'], 'AUTH_TOKEN'); }
  return { url: url && url.value, token: (token && token.value) || '', urlKey: url && url.key, tokenKey: token && token.key };
}

let instance;
function current() {
  if (instance) return instance;
  const { url, token } = tursoEnv();
  if (url) {
    instance = tursoDb(url, token);
  } else {
    if (process.env.VERCEL) throw new Error('No database configured. Add TURSO_DATABASE_URL and TURSO_AUTH_TOKEN in Vercel → Project → Settings → Environment Variables (or connect Turso from Vercel → Storage), then redeploy.');
    const dir = process.env.DATA_DIR || path.join(__dirname, '..', 'data');
    instance = localDb(path.join(dir, 'pamrock.db'));
  }
  return instance;
}

module.exports = {
  get kind() { return current().kind; },
  get: (...a) => current().get(...a),
  all: (...a) => current().all(...a),
  run: (...a) => current().run(...a),
  exec: (sql) => current().exec(sql),
  tx: (fn) => current().tx(fn),
  _splitStatements: splitStatements,
  // names only (never values) of the settings in use — for the health check
  envInfo: () => { const t = tursoEnv(); return { urlVar: t.urlKey || null, tokenVar: t.tokenKey || null, related: Object.keys(process.env).filter((k) => /TURSO|LIBSQL/i.test(k)).sort() }; }
};
