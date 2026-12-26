/* Local development only: node scripts/serve.mjs [port] [folder of CSV files to show in the demo] */
import { createServer } from 'node:http';
import { readFile, readdir } from 'node:fs/promises';
import { extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from './csv.mjs';

const root = fileURLToPath(new URL('../public', import.meta.url)), tests = fileURLToPath(new URL('../test', import.meta.url));
const port = Number(process.argv[2] || 5180), data = process.argv[3];
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp' };

createServer(async (req, res) => {
  try {
    let path = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
    if (path.endsWith('/')) path += 'index.html';
    if (path === '/_local/tables.json' && data) {
      const tables = {};
      for (const f of await readdir(data)) if (f.endsWith('.csv')) tables[f.slice(0, -4)] = parse(await readFile(join(data, f), 'utf8'));
      return res.writeHead(200, { 'Content-Type': types['.json'], 'Cache-Control': 'no-store' }).end(JSON.stringify(tables));
    }
    const base = path.startsWith('/_test/') ? tests : root;
    const file = resolve(join(base, path.replace(/^\/_test\//, '/')));
    if (!file.startsWith(base + sep)) return res.writeHead(403).end();
    const content = await readFile(file); // read first: a missing file must still be able to answer 404
    res.writeHead(200, { 'Content-Type': types[extname(file)] || 'application/octet-stream', 'Cache-Control': 'no-store' }).end(content);
  } catch { res.writeHead(404).end('Not found'); }
}).listen(port, '127.0.0.1', () => console.log(`Fit Quest on http://localhost:${port}/?demo`));
