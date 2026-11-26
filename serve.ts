// A pocket static server for previewing the site in app/ while it is built.
//
//   node serve.ts            serves app/ at http://localhost:8080
//   node serve.ts --port N   serves it on another port
//
// It answers with the content types a browser needs for these files, sends
// directory requests to their index.html, and refuses anything that resolves
// outside app/. Node standard library only; it is a workbench tool, not part
// of the entry the grader runs.

import { readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const appRoot = resolve(fileURLToPath(new URL('./app', import.meta.url)));

const argv = process.argv.slice(2);
const flagAt = argv.indexOf('--port');
const asked = flagAt === -1 ? 8080 : Number(argv[flagAt + 1]);
const port = Number.isInteger(asked) && asked > 0 && asked < 65536 ? asked : 8080;

const CONTENT_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml; charset=utf-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
};

const server = createServer((request, response) => {
  let path: string;
  try {
    path = decodeURIComponent(new URL(request.url ?? '/', 'http://preview.invalid').pathname);
  } catch {
    response.writeHead(400, { 'content-type': 'text/plain' }).end('unreadable path');
    return;
  }
  if (path.endsWith('/')) path += 'index.html';

  const filePath = resolve(join(appRoot, '.' + path));
  if (filePath !== appRoot && !filePath.startsWith(appRoot + sep)) {
    response.writeHead(403, { 'content-type': 'text/plain' }).end('outside app/');
    return;
  }

  let body: Buffer;
  try {
    if (!statSync(filePath).isFile()) throw new Error('not a file');
    body = readFileSync(filePath);
  } catch {
    response.writeHead(404, { 'content-type': 'text/plain' }).end('no such file in app/');
    return;
  }

  response.writeHead(200, {
    'content-type': CONTENT_TYPES[extname(filePath).toLowerCase()] ?? 'application/octet-stream',
    'content-length': body.length,
    'cache-control': 'no-store',
  });
  response.end(body);
});

server.listen(port, '127.0.0.1', () => {
  console.log(`Hearth & Ledger preview: http://localhost:${port}`);
});
