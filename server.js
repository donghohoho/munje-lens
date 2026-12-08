// Plain Node server for local runs and the Docker image. Vercel uses api/*.js directly.
import http from 'node:http';
import {readFile} from 'node:fs/promises';
import analyze from './api/analyze.js';
import health from './api/health.js';

const assets = {
  '/': ['index.html', 'text/html'], '/app.js': ['app.js', 'text/javascript'], '/vision.js': ['vision.js', 'text/javascript'],
  '/history.js': ['history.js', 'text/javascript'], '/style.css': ['style.css', 'text/css'],
};

function withHelpers(res) {
  res.status = code => { res.statusCode = code; return res; };
  res.json = value => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(value)); };
  return res;
}

http.createServer(async (req, res) => {
  const path = new URL(req.url, 'http://x').pathname;
  if (path === '/health') return health(req, withHelpers(res));
  if (path === '/api/analyze') {
    let size = 0; const chunks = [];
    for await (const chunk of req) { size += chunk.length; if (size > 3_600_000) { res.writeHead(413).end(); return; } chunks.push(chunk); }
    try { req.body = JSON.parse(Buffer.concat(chunks).toString() || '{}'); } catch { res.writeHead(400).end(); return; }
    return analyze(req, withHelpers(res));
  }
  const asset = Object.hasOwn(assets, path) && assets[path];
  if (!asset) { res.writeHead(404).end(); return; }
  res.setHeader('Content-Type', asset[1] + '; charset=utf-8');
  res.end(await readFile(new URL('./public/' + asset[0], import.meta.url)));
}).listen(Number(process.env.PORT || 3000), process.env.HOST || '127.0.0.1', () => console.log('listening on port ' + (process.env.PORT || 3000)));
