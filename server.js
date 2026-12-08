// Plain Node server for local runs and the Docker image. Vercel uses api/*.js directly.
import http from 'node:http';
import {readFile} from 'node:fs/promises';
import analyze from './api/analyze.js';
import health from './api/health.js';
import {pathOf, readJson} from './lib/http.js';

const assets = {
  '/': ['index.html', 'text/html'], '/app.js': ['app.js', 'text/javascript'], '/vision.js': ['vision.js', 'text/javascript'],
  '/history.js': ['history.js', 'text/javascript'], '/upload.js': ['upload.js', 'text/javascript'], '/style.css': ['style.css', 'text/css'],
};

function withHelpers(res) {
  res.status = code => { res.statusCode = code; return res; };
  res.json = value => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(value)); };
  return res;
}

async function route(req, res) {
  const path = pathOf(req.url);
  if (path === '/health') return health(req, withHelpers(res));
  if (path === '/api/analyze') {
    if (req.method !== 'POST') { res.writeHead(405).end(); return; }
    const parsed = await readJson(req, 3_600_000);
    if (!parsed.ok) { res.writeHead(parsed.status, {Connection: 'close'}).end(); req.destroy(); return; }
    req.body = parsed.body;
    return analyze(req, withHelpers(res));
  }
  const asset = Object.hasOwn(assets, path) && assets[path];
  if (!asset) { res.writeHead(404).end(); return; }
  res.setHeader('Content-Type', asset[1] + '; charset=utf-8');
  res.end(await readFile(new URL('./public/' + asset[0], import.meta.url)));
}

const server = http.createServer((req, res) => {
  route(req, res).catch(() => { if (!res.headersSent) res.writeHead(500); res.end(); });
});
server.requestTimeout = 30_000;
server.headersTimeout = 10_000;
process.on('unhandledRejection', () => console.error('unhandled rejection'));
server.listen(Number(process.env.PORT || 3000), process.env.HOST || '127.0.0.1', () => console.log('listening on port ' + (process.env.PORT || 3000)));
