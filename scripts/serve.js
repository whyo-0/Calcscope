'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const portArg = process.argv.indexOf('--port');
const port = Number(portArg >= 0 ? process.argv[portArg + 1] : process.env.PORT || 8080);
const mimeTypes = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.ico': 'image/x-icon',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
  '.wasm': 'application/wasm'
};

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error(`Invalid HTTP server port: ${port}`);
}

const server = http.createServer((req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { Allow: 'GET, HEAD' });
    res.end();
    return;
  }

  let pathname;
  try {
    pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
  } catch {
    res.writeHead(400);
    res.end();
    return;
  }

  const filePath = path.resolve(root, `.${pathname}`);
  const relativePath = path.relative(root, filePath);
  if (relativePath.startsWith('..') || path.isAbsolute(relativePath)) {
    res.writeHead(403);
    res.end();
    return;
  }

  fs.stat(filePath, (statError, stat) => {
    if (statError) {
      res.writeHead(statError.code === 'ENOENT' ? 404 : 500);
      res.end();
      return;
    }

    const target = stat.isDirectory() ? path.join(filePath, 'index.html') : filePath;
    fs.readFile(target, (readError, contents) => {
      if (readError) {
        res.writeHead(readError.code === 'ENOENT' ? 404 : 500);
        res.end();
        return;
      }

      res.writeHead(200, {
        'Cache-Control': 'no-store',
        'Content-Length': contents.length,
        'Content-Type': mimeTypes[path.extname(target).toLowerCase()] || 'application/octet-stream'
      });
      res.end(req.method === 'HEAD' ? undefined : contents);
    });
  });
});

server.listen(port, '127.0.0.1', () => {
  console.log(`CalcScope serving ${root} at http://127.0.0.1:${port}/`);
});
