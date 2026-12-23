// Serve the project below a repository path, as GitHub Pages does for project sites.
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { readFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const prefix = '/nourishrelay/';
const types = { '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8',
  '.css':'text/css; charset=utf-8', '.svg':'image/svg+xml', '.jpg':'image/jpeg', '.png':'image/png' };
const missing = [];
const server = http.createServer(async (req,res) => {
  try {
    const pathname = decodeURIComponent(new URL(req.url,'http://localhost').pathname);
    if (!pathname.startsWith(prefix)) throw Error('Outside project path');
    const relative = pathname.slice(prefix.length) || 'index.html';
    if (!/^(index\.html|src\/|public\/)/.test(relative) || relative.includes('..')) throw Error('Invalid path');
    const file = path.resolve(root,relative);
    if (!file.startsWith(root + path.sep)) throw Error('Invalid path');
    const data = await readFile(file);
    res.writeHead(200,{'Content-Type':types[path.extname(file)] || 'application/octet-stream'}).end(data);
  } catch {
    missing.push(req.url); res.writeHead(404).end('Not found');
  }
});
await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
const url = 'http://127.0.0.1:' + server.address().port + prefix;
const child = spawn(process.execPath,['tests/browser-smoke.mjs'], {
  cwd:root, stdio:'inherit', env:{...process.env, TEST_URL:url}
});
child.on('exit', code => {
  server.close();
  if (missing.length) console.error('Missing deployment assets:', [...new Set(missing)]);
  process.exitCode = code || (missing.length ? 1 : 0);
});
child.on('error', error => { console.error(error); server.close(); process.exitCode = 1; });
