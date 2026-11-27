// Vercel serverless entry point. vercel.json sends every /api/* request here;
// the pages themselves are served straight from /public by Vercel.
'use strict';
const { handle, init } = require('../lib/app');

module.exports = async (req, res) => {
  try {
    await init();
  } catch (e) {
    console.error(e);
    res.statusCode = 503;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    return res.end(JSON.stringify({ error: 'The store database is not available yet. Please try again shortly.' }));
  }
  return handle(req, res);
};
